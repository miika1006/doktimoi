# Decision memo: six-replica API on Kubernetes v1.32

**Verdict:** Do not approve the design as written. Four parts of it work against each other or leave gaps: the PDB versus the rollout settings, the 30-second grace period for long requests, Secrets kept in Git, and default-allow networking. Storage also needs a deliberate reclaim policy. All paths below are relative to `docs/`.

Each answer separates four kinds of statement: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** something the docs do not establish.

---

### 1. Does the PDB guarantee five replicas?

No. It covers only one of the three cases.

- **Node failure:** A node failure is an involuntary disruption. "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:130-131`) **[G]**. With two Pods per zone, one failed node can leave four or fewer available.
- **Node drain:** A drain uses the Eviction API. The PDB limits how many Pods are down at once, and `kubectl drain` retries rejected evictions (`disruptions.md:99-121`) **[G]**. With six replicas and `minAvailable: 5`, it allows one eviction at a time. If one Pod is already unavailable, the drain stalls. A budget that allows zero voluntary evictions means "the drain never completes" (`tasks/run-application/configure-pdb.md:157-161`). This only works if operators drain through tooling that calls the Eviction API rather than deleting Pods directly (`disruptions.md:107-109`) **[P]**.
- **Rolling update:** Deployments "are not limited by PDBs when doing rolling upgrades", although those Pods still count against the budget (`disruptions.md:133-136`) **[G]**. `maxUnavailable: 2` lets availability fall to four (`concepts/workloads/controllers/deployment.md:1191-1199`). That directly conflicts with `minAvailable: 5`.
- **Recommendation [C]:** Use `maxUnavailable: 0` with `maxSurge: 1`. Both cannot be 0 at the same time (`deployment.md:1191-1194`; `reference/kubernetes-api/workload-resources/deployment-v1.md:101`). Also set the PDB's unhealthy Pod eviction policy to `AlwaysAllow` so misbehaving Pods don't block drains (`disruptions.md:138-141`).

### 2. Spreading replicas across zones

- **`maxSkew`** is the largest allowed difference between the number of matching Pods in a domain and the global minimum. **`topologyKey`** is a node label; nodes with the same value form one domain, such as a zone (`concepts/scheduling-eviction/topology-spread-constraints.md:80-117`) **[G]**.
- **`DoNotSchedule`** (the default) leaves a Pod unscheduled if placing it would break the constraint. **`ScheduleAnyway`** still schedules the Pod but prefers placements that lower the skew (`topology-spread-constraints.md:122-126`). That preference is weighed together with other scoring factors (`topology-spread-constraints.md:350-354`).
- **Recommendation [C]:** Use the zone label as `topologyKey`, `maxSkew: 1`, and `DoNotSchedule`. Add `minDomains: 3` if you would rather leave Pods Pending than pack them into the remaining zones; `minDomains` only works with `DoNotSchedule` (`topology-spread-constraints.md:96-112`).
- **When a zone is unavailable:** The scheduler only learns about zones from existing nodes. A zone scaled down to zero nodes is not considered at all (`topology-spread-constraints.md:614-619`) **[N]**. With `DoNotSchedule`, replacement Pods can stay Pending. Constraints are also not re-enforced when Pods are removed; rebalancing needs a tool such as the Descheduler (`topology-spread-constraints.md:607-611`).

### 3. Probes for slow startup

- **Startup probe [C]:** Use the same check as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-340`).
- **When the other probes begin [G]:** "All other probes are disabled if a startup probe is provided, until it succeeds." If the startup probe fails, the container is killed and its restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:476-500`).
- **When traffic stops [G]:** A failed readiness probe removes the Pod's IP from Service endpoints. Readiness defaults to `Failure` before the initial delay (`pod-lifecycle.md:486-491`; `configure-liveness-readiness-startup-probes.md:23-29`).
- **When a container restarts [G]:** A failed liveness probe kills the container (`pod-lifecycle.md:480-484`).
- **[N]** Liveness should check only for deadlock, not for database health. The docs do not cover dependency-aware probe design.

### 4. Termination order

This is what happens in order:

1. The Pod is marked Terminating. The grace-period clock starts at that point and the `preStop` hook runs within it (`pod-lifecycle.md:580-594`).
2. If `preStop` is still running when the grace period ends, the kubelet grants a one-off 2-second extension. A hook that needs longer requires a larger `terminationGracePeriodSeconds` (`pod-lifecycle.md:596-601`).
3. After `preStop`, TERM is sent to process 1 in each container, in arbitrary order (`pod-lifecycle.md:603-610`).
4. When the grace period expires, `SIGKILL` goes to any processes still running (`pod-lifecycle.md:635-640`).
5. In parallel, the endpoints for the Pod stay in EndpointSlices but are marked terminating with `ready=false`. Load balancers stop sending regular traffic to them; the `serving` condition supports draining (`pod-lifecycle.md:612-632`).

**Is 30 seconds enough?** It is only the default (`pod-lifecycle.md:594`). It is not a guarantee that requests finish, and long requests may be killed **[N]**. Set the grace period to at least the `preStop` time plus the longest request time, and measure that in testing.

### 5. Resources and HPA

- **CPU limit [G]:** Enforced by throttling, as a hard limit (`concepts/configuration/manage-resources-containers.md:43-46`).
- **Memory limit [G]:** Enforced reactively by OOM kills, and only under memory pressure (`manage-resources-containers.md:48-53`).
- **Requests [G]:** A container may use more than its request (`manage-resources-containers.md:29-31`). If only a limit is set, the limit is copied into the request (`manage-resources-containers.md:63-66`).
- **HPA dependency [P]:** Utilization-based HPA computes usage against requests, so "resource requests like `cpu` and `memory` should be specified" (`tasks/run-application/horizontal-pod-autoscale.md:257-262`). Without a CPU request, utilization has no meaningful denominator. That last point is my inference; the docs only give the "should".

### 6. HPA behaviour

- **Missing metrics and not-ready Pods [G]:** Pods without metrics are set aside. For CPU, Pods that are not yet ready are also set aside. Pods that are being deleted are ignored, and failed Pods are discarded (`horizontal-pod-autoscale.md:154-165`).
- **Conservative recalculation [G]:** Pods with missing metrics are then assumed to use 100% of the target when scaling down and 0% when scaling up. Not-ready Pods count as 0% on scale-up. If the recalculated ratio reverses direction or falls within tolerance, nothing happens (`horizontal-pod-autoscale.md:183-197`). The default tolerance is 0.1 (`horizontal-pod-autoscale.md:146-148`).
- **Slow startup [G]:** The readiness-delay settings matter here: `--horizontal-pod-autoscaler-initial-readiness-delay` defaults to 30s and `--horizontal-pod-autoscaler-cpu-initialization-period` to 5 minutes (`horizontal-pod-autoscale.md:167-179`).
- **Downscale stabilization [G]:** 300 seconds by default. Scale-up has no stabilization window, but is capped at 4 Pods or 100% per 15 seconds (`horizontal-pod-autoscale.md:480-486`).
- **Status reporting [G]:** The HPA status shows the original utilization, not the adjusted value (`horizontal-pod-autoscale.md:199-202`).

### 7. Least-privilege networking

- **Isolation [G]:** Pods are non-isolated by default. A policy that selects a Pod and lists `Ingress` or `Egress` in `policyTypes` isolates that direction. Reply traffic is implicitly allowed (`concepts/services-networking/network-policies.md:51-73`).
- **`policyTypes` [P]:** An egress-only or deny-egress policy must state `Egress` explicitly (`reference/kubernetes-api/policy-resources/network-policy-v1.md:67`).
- **Additive policies [G]:** Policies are additive; there are no deny rules. Both the source Pod's egress policy and the destination Pod's ingress policy must allow a connection (`network-policies.md:75-81`).
- **Plan [C]:**
  - Start with a namespace default-deny for both directions (`network-policies.md:256-262`).
  - Allow ingress from the ingress or load-balancer path only.
  - Allow egress to the database, and add matching ingress on the database side.
  - Allow DNS egress.
- **DNS [N]:** The searches did not find a DNS-specific policy example. Allowing DNS is my inference from egress isolation.
- **CNI support [P]:** "Creating a NetworkPolicy resource without a controller that implements it will have no effect" (`network-policies.md:47-49`).

### 8. Secrets

- **Base64 is not protection [G]:** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them (`concepts/configuration/secret.md:36-38`). Base64 Secrets committed to Git are effectively plaintext. That is my inference; the docs show base64 used in Secret data but do not call it protection.
- **Pod creation is a read path [G]:** Anyone who can create a Pod, or indirectly a Deployment, in a namespace can read every Secret in that namespace (`secret.md:38-41`).
- **Required steps [G]:** Enable encryption at rest, apply least-privilege RBAC, restrict access to specific containers, and consider an external secret store (`secret.md:43-48`; `tasks/administer-cluster/securing-a-cluster.md:253-265`).
- **Encryption config [P]:** The encryption configuration file holds key material and must be locked down on control-plane hosts (`tasks/administer-cluster/encrypt-data.md:417-422`).
- **RBAC [C]:** Restrict `create` on Pods and workloads, not just `get` on Secrets.

### 9. Storage reclaim

- **Effect on existing PVs:** Dynamically provisioned PVs take the StorageClass's reclaim policy (default `Delete`). If the class wasn't configured as intended, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`; `concepts/storage/storage-classes.md:128-135`). So changing the class later does not protect existing volumes. That is my inference; you need to patch each existing PV.
- **Retain [G]:** Deleting the PVC leaves the PV "released" with its data. Reclaiming it takes manual steps (`persistent-volumes.md:187-199`).
- **Delete [G]:** Removes both the PV and the external storage asset (`persistent-volumes.md:203-206`).
- **StatefulSet deletion and scaling [G]:** Deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:53-55`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) needs the `StatefulSetAutoDeletePVC` feature gate (`statefulset.md:387-424`).
- **The key distinction:** Deleting a PVC directly is what triggers the reclaim policy (`persistent-volumes.md:180-184`). StatefulSet deletion or scale-down only deletes PVCs if the retention policy says `Delete`.
- **Recommendation [C]:** Use `Retain` for database data.

### 10. Prioritized rollout and validation checklist

1. Move Secrets out of Git. Enable encryption at rest and verify it. Tighten RBAC on Pod and workload creation.
2. Set `Retain` on the database StorageClass and patch existing PVs. Confirm backups exist.
3. Set Deployment `maxUnavailable: 0`, `maxSurge: 1`. Keep the PDB with `AlwaysAllow`. Test a drain on each zone's nodes.
4. Add zone topology spread (`maxSkew: 1`, `DoNotSchedule`), keep every zone at one or more nodes, and add `minDomains: 3` if you prefer Pending Pods to bunching.
5. Configure startup, readiness, and liveness probes, and measure startup times to size the startup probe.
6. Add `preStop`, set the grace period from measured request durations, and test draining under load.
7. Set CPU and memory requests and limits, then load-test the HPA, including the 300s stabilization window.
8. Confirm the CNI enforces NetworkPolicy. Apply default-deny, then add allow rules for app, database, and DNS traffic, and test both ends.

**Limits the docs don't guarantee:**
- Whether the longest requests finish within the grace period.
- The real worst-case startup time, needed to size `failureThreshold × periodSeconds`.
- Whether the CNI actually enforces NetworkPolicy, and that DNS still works after default-deny.
- Five available replicas during node or zone failures.
- Zone awareness in the node autoscaler.
- Whether the database tolerates connection loss during rollouts.