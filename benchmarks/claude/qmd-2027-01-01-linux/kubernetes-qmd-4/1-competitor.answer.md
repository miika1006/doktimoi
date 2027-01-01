# Decision memo: six-replica API on Kubernetes v1.32

**Recommendation:** Don't approve the design as written. Change four things before production: the rollout settings, the Secrets handling, the networking default and the storage reclaim settings. Then load-test and drain-test the rest. All paths below are relative to `/tmp/document-task-zavm1v/docs/`.

**Labels used:** **[G]** = behaviour the docs guarantee; **[C]** = a configuration choice; **[P]** = a prerequisite; **[N]** = something the docs do not establish.

---

### 1. Does the PDB guarantee five available replicas?

No, in none of the three cases.

- **Node failure:** This is an involuntary disruption (`concepts/workloads/pods/disruptions.md:26-34`). "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`:130-131`) **[G]**. Losing a node holding two Pods leaves four.
- **Node drain:** This is voluntary. It is limited only because `kubectl drain` uses the Eviction API (`:107-116`) **[G]**. With six replicas and `minAvailable: 5`, one eviction is allowed at a time (compare the example at `:118-121`). A drain blocks until the replacement Pod is available (`:195-197`), or indefinitely if capacity runs out (`:212-223`). Deleting Pods or Deployments directly bypasses the PDB (`:62-65`).
- **Rolling update:** Rolling updates "are not limited by PDBs" (`:133-136`) **[G]**. `maxUnavailable` decides instead (`concepts/workloads/controllers/deployment.md:1191-1200`). Setting `maxUnavailable: 2` on six replicas allows four available Pods, which contradicts the PDB's intent.

**Recommended rollout [C]:** `maxUnavailable: 0` with `maxSurge: 1`. `maxSurge` cannot be 0 when `maxUnavailable` is 0 (`deployment.md:1202-1211`). Also set `unhealthyPodEvictionPolicy: AlwaysAllow`, which the docs recommend (`disruptions.md:138-141`). Surge requires spare capacity **[P]**.

### 2. How should replicas be spread across zones?

Use `topologySpreadConstraints` with `topologyKey: topology.kubernetes.io/zone`. That is the recommended well-known label (`concepts/scheduling-eviction/topology-spread-constraints.md:207-215`), and it has to be labelled consistently on every node **[P]** (`:256-262`).

- **Domains:** Nodes that share the same value for the key form one domain (`:119-124`).
- **`maxSkew: 1`:** Under `DoNotSchedule` (the default), this is the largest allowed difference from the global minimum (`:82-93`).
- **`DoNotSchedule` vs `ScheduleAnyway`:** `DoNotSchedule` refuses to place a Pod that would break the constraint. `ScheduleAnyway` only gives priority to placements that reduce skew (`:125-127`).
- **Zone outage:** The docs don't describe this case directly **[N]**. Two stated facts bear on it:
  - Domains come from the nodes that exist (`:615-621`).
  - `nodeTaintsPolicy` defaults to Ignore (`:181-191`).

  My inference is that the failed zone's nodes still count as a domain with zero Pods. Replacement Pods could then stay Pending under `DoNotSchedule`. `ScheduleAnyway` keeps capacity at the cost of balance. Spreading isn't maintained when Pods are removed (`:606-611`).

**Recommendation:** 2/2/2 across zones, `maxSkew: 1`, `matchLabelKeys: [pod-template-hash]` (`:137-160`). Test a full zone loss before choosing between `DoNotSchedule` and `ScheduleAnyway`.

### 3. Which probes fit a slow-starting API?

- **Startup probe:** Give it `failureThreshold × periodSeconds` at least as long as the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-345`). "All other probes are disabled if a startup probe is provided, until it succeeds" (`concepts/workloads/pods/pod-lifecycle.md:492-497`) **[G]**. Liveness and readiness delays start only after it succeeds (`probes task :393-397`). If it never succeeds, the container is killed (`:340-345`).
- **Readiness probe (when traffic stops):** A failing readiness probe removes the Pod from Service endpoints without restarting it (`pod-lifecycle.md:485-490`; `probes task :418-422`). It keeps running for the container's whole life (`:357-359`).
- **Liveness probe (when a container restarts):** After `failureThreshold` consecutive failures, the kubelet restarts the container (`pod-lifecycle.md:479-483`; `probes task :410-418`).
- **Design rule:** Readiness and liveness don't depend on each other (`:361-365`). The liveness check should not depend on the database, so a database outage doesn't restart every replica. That is my judgement **[C]**.

### 4. What happens during termination, and is 30 seconds enough?

1. The Pod is marked Terminating, and the grace-period clock starts from that moment (`pod-lifecycle.md:577-589`).
2. `preStop` runs first, and its time counts against the grace period. If it overruns, the kubelet grants a one-off 2-second extension (`:590-601`).
3. SIGTERM is then sent, to containers in arbitrary order (`:603-610`).
4. At the same time, the endpoints are marked terminating with `ready: false`, so load balancers stop sending new regular traffic (`:612-631`).
5. When the grace period expires, SIGKILL is sent (`:570-575`, `:635-644`).
6. An eviction honours `terminationGracePeriodSeconds` (`disruptions.md:143-145`).

**30 seconds is not guaranteed to finish requests [N].** The docs only say to raise the grace period if `preStop` needs more time (`:598-601`). Set `terminationGracePeriodSeconds` longer than the preStop delay plus the longest request **[C]**, and measure that request time.

### 5. How do CPU requests, limits and memory limits behave?

- **Requests:** The scheduler uses them to place Pods, and the kubelet reserves them (`concepts/configuration/manage-resources-containers.md:17-23`).
- **CPU limits:** Enforced by throttling (`:42-45`).
- **Memory limits:** Enforced reactively by OOM kills, and only under memory pressure (`:47-53`).
- **Limit with no request:** The limit is copied to become the request (`:63-67`).
- **Effect on the HPA:** Utilization is calculated as a percentage of the request. If any container lacks a request, "CPU utilization for the Pod will not be defined and the autoscaler will not take any action" (`tasks/run-application/horizontal-pod-autoscale.md:88-102`) **[G]**.

Set CPU and memory requests on every container, including sidecars.

### 6. How does the HPA treat missing metrics and not-yet-ready Pods?

- **Base formula:** `ceil(current × ratio)`, with a 0.1 tolerance (`horizontal-pod-autoscale.md:128-148`).
- **Excluded Pods:** Pods that are being deleted or have failed are ignored. Pods with missing metrics are set aside (`:149-161`).
- **CPU and readiness:** Not-yet-ready Pods are also set aside. This depends on the 30-second initial-readiness delay and the 5-minute CPU initialization period (`:163-178`).
- **Conservative recompute:** Missing Pods are counted as 100% when scaling down and 0% when scaling up. Not-yet-ready Pods count as 0% on scale-up. If the recomputed ratio reverses direction or falls within tolerance, the HPA does nothing (`:183-197`).
- **Status:** The status reports the original utilization (`:198-201`).
- **Downscale stabilization:** The default is a 5-minute window that takes the highest recommendation in that window (`:212-217`). It's configurable through `behavior` (`:380-392`).

These are the reasons actual scaling can differ from the raw ratio. Slow startup makes the dampening worse. Metrics-server is required **[P]** (`:358-361`).

### 7. How do we replace default-allow networking with least privilege?

- **Isolation by direction:** Pods are open in both directions by default. A policy with `Egress` or `Ingress` in `policyTypes` isolates that direction (`concepts/services-networking/network-policies.md:49-70`).
- **Additive rules:** Policies add up, allowed traffic is the union, and no policy can explicitly deny (`:72-74`, `:458-459`).
- **Both ends of a connection:** The source's egress and the destination's ingress must both allow it (`:76-78`).
- **Plan [C]:** Default-deny everything (`:250-254`). Then allow three things:
  - ingress from the Service's clients;
  - egress to the database Pods or CIDR;
  - egress to DNS, which is the `kube-dns` Service on 53/UDP and 53/TCP (`tasks/debug/debug-application/debug-service.md:535-537`).
- **DNS:** Default-deny egress blocks all egress (`:234-238`). My inference is that it blocks name lookups too. The searched pages give no explicit DNS recipe **[N]**.
- **Limits:** Policies can't target Services by name (`:451-452`). Traffic to and from the Pod's own node is always allowed (`:33-34`).
- **CNI prerequisite [P]:** The network plugin has to implement NetworkPolicy. Otherwise the objects "will have no effect" (`:43-47`).

### 8. Is base64 enough protection for Secrets?

No. Base64 is "obscured but not secret" (`concepts/configuration/secret.md:306-308`). Secrets are stored unencrypted in etcd by default (`:35-37`). Committing them to Git exposes them to anyone who can read the repository.

- **Encryption at rest [P]:** Enable it (`:43-49`; `tasks/administer-cluster/encrypt-data.md:11-16`). It doesn't cover volume filesystems (`:20-27`).
- **Least-privilege RBAC:** Restrict Secret access (`secret.md:45-46`).
- **Why Pod creation matters:** Permission to create Pods, or a Deployment, lets someone read any Secret in the namespace (`secret.md:37-41`). It also grants every ServiceAccount's access (`concepts/security/rbac-good-practices.md:100-108`).
- **Checklist:** `concepts/security/security-checklist.md:248-250`.

### 9. What does changing a StorageClass reclaim policy do to existing PVs?

The StorageClass `reclaimPolicy` applies when a PV is dynamically provisioned (`concepts/storage/storage-classes.md:35-37`, `:126-132`). The default is `Delete`. Existing PVs keep the policy they were given, and must be patched individually (`concepts/storage/persistent-volumes.md:201-209`) **[G]**. Whether a StorageClass's reclaim policy can be edited in place is **[N]**.

- **Retain:** Deleting the PVC leaves the PV "Released", with its data kept. Cleanup is manual (`:187-199`).
- **Delete:** Deleting the PVC removes both the PV and the underlying storage asset (`:201-206`).

If the database runs as a StatefulSet, PVC deletion is a separate question from the reclaim policy. `persistentVolumeClaimRetentionPolicy` has two settings:

- `whenDeleted` controls what happens when the StatefulSet is deleted;
- `whenScaled` controls what happens to the removed replicas' PVCs on scale-down.

Both default to `Retain`, and the field needs the `StatefulSetAutoDeletePVC` feature gate (`concepts/workloads/controllers/statefulset.md:389-414`). It doesn't apply when a Pod is replaced after node failure (`:416-420`).

**Use `Retain` for database volumes [C].** With `Delete`, deleting a PVC destroys the data.

### 10. Prioritized rollout and validation checklist

1. **Secrets:** Remove them from Git, rotate them, enable encryption at rest, and restrict `secrets` and Pod-creation RBAC (§8).
2. **Storage:** Set `Retain` on the database StorageClass, patch existing PVs, and verify that backups restore (`concepts/security/cloud-native-security.md:154-156`).
3. **Rollout:** `maxUnavailable: 0` and `maxSurge: 1`, a PDB with `AlwaysAllow`, and spare capacity for the surge Pod (§1).
4. **Probes and termination:** A startup probe sized to the measured worst-case startup, a readiness probe, and a liveness probe that doesn't depend on the database. Add a preStop delay and a grace period longer than the longest request (§3–4).
5. **Resources and HPA:** Requests on every container, metrics-server in place, and `behavior` windows reviewed (§5–6).
6. **Network:** Confirm CNI support, then default-deny plus explicit allows for clients, the database and DNS. Test both ends of each connection (§7).
7. **Zone spreading:** Set it up, then run a drain test, a node-kill test and a simulated zone loss (§2).

**Limits the docs don't guarantee and we must validate ourselves:**
- that in-flight requests finish within the grace period (§4);
- the real worst-case startup time used to size the startup probe (§3);
- capacity to absorb a lost zone plus a surge Pod (`disruptions.md:212-223`);
- how the CNI actually enforces policies (`network-policies.md:43-47`);
- how the database behaves during failover;
- whether metrics are available and fresh enough for the HPA (`horizontal-pod-autoscale.md:358-361`).