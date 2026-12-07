# Decision memo: production readiness of the six-replica API design

**Basis:** only the Kubernetes v1.32 docs in `docs/`. Citations are `path:lines`.
**Verdict:** Not ready to approve as proposed. Five items need changing: the rollout settings, the probes, termination handling, Secrets, and networking. The storage plan needs explicit reclaim settings.

---

### 1. Does the PDB keep five replicas available?

With 6 replicas and `minAvailable: 5`, the Eviction API lets only one Pod be disrupted at a time (`concepts/workloads/pods/disruptions.md:92-131`).

- **Node failure: not protected.** Node failure is an involuntary disruption. A PDB cannot prevent it, though it counts against the budget (`disruptions.md:21-65`, `:128-131`). The docs say plainly that a budget "does not truly guarantee" the count stays up (`tasks/run-application/configure-pdb.md:148-156`).
- **Node drain: protected.** `kubectl drain` uses the Eviction API. It retries rejected evictions until it succeeds or reaches its timeout (`disruptions.md:107-117`). Deleting Pods or Deployments directly skips the PDB (`disruptions.md:61-65`).
- **Rolling update: not protected.** Deployments are not limited by PDBs during rolling updates (`disruptions.md:133-137`). `maxUnavailable: 2` lets availability drop to 4 (`reference/kubernetes-api/workload-resources/deployment-v1.md:105-107`).

**Recommendation:**
- Rollout: use `maxUnavailable: 0` and `maxSurge: 1`. Surge cannot be 0 when maxUnavailable is 0 (`concepts/workloads/controllers/deployment.md:1201-1206`).
- PDB: prefer `maxUnavailable: 1`. Unlike `minAvailable`, it adjusts when the replica count changes (`configure-pdb.md:172-176`), which matters because the HPA changes the count.
- Eviction policy: set the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:139-142`).
- Capacity: plan for extra Pods during rollouts. Terminating Pods are not counted as available, so usage can exceed `replicas + maxSurge` (`deployment.md:327-332`).

### 2. Spreading replicas across zones

Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`.

- **topologyKey:** nodes that share the same value for this label form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:116-121`).
- **maxSkew with `DoNotSchedule`:** the largest allowed gap between a domain's Pod count and the global minimum (`topology-spread-constraints.md:76-93`). If the constraint can't be met, the Pod stays Pending (`topology-spread-constraints.md:291-295`).
- **`ScheduleAnyway`:** the scheduler always places the Pod. It only prefers domains that reduce skew, and that preference is weighed against other scoring (`topology-spread-constraints.md:350-354`, `reference/kubernetes-api/workload-resources/pod-v1.md:227-232`).

**When a zone is unavailable:**
- Its two Pods are lost involuntarily, leaving 4 available. That is below the target of 5 (see Q1).
- **My inference, not stated by the docs:** with `DoNotSchedule`, replacements may stay Pending. A zone still counted as eligible with 0 Pods keeps the global minimum at 0, so any placement elsewhere breaks the skew limit (`:76-93`).
- Spread is not maintained after Pods are removed. Domains are discovered only from nodes that exist, so a node pool scaled to zero disappears from the calculation (`topology-spread-constraints.md:605-623`).
- **Recommendation:** use `ScheduleAnyway` for zones (or accept Pending Pods during an outage), plus a hostname-level constraint.

### 3. Probes for slow startup

**Probe roles:**
- **Startup probe:** disables the liveness and readiness probes until it succeeds once. If it fails, the container is killed (`concepts/workloads/pods/pod-lifecycle.md:474-500`).
- **Readiness probe:** when it fails, the Pod's IP is removed from all matching Service endpoints. This is when traffic stops (`pod-lifecycle.md:486-491`).
- **Liveness probe:** when it fails, the container is killed and restarted according to its restart policy (`pod-lifecycle.md:480-484`).

**Sizing:** set the startup probe's `failureThreshold × periodSeconds` to cover the worst-case startup time. The docs' example is 30×10 = 300 s. After that, liveness takes over (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).

**Liveness design:** only check for unrecoverable failures, such as a deadlock. Use a higher `failureThreshold` than readiness, so a Pod is marked not-ready before it is killed. A badly tuned liveness probe can restart containers under load and cause cascading failures (`configure-liveness-readiness-startup-probes.md:16-48`).

### 4. Termination order, and whether 30 seconds is enough

1. The Pod is marked Terminating, and the grace-period clock starts **before** the preStop hook runs (`pod-v1.md:1700-1702`).
2. The preStop hook runs. If it's still running when the grace period ends, the kubelet adds a one-time 2-second extension (`pod-lifecycle.md:584-610`).
3. TERM (SIGTERM) is sent to process 1 in each container. Containers receive it in arbitrary order (`pod-lifecycle.md:604-610`).
4. When the grace period expires, KILL is sent to any remaining processes (`pod-lifecycle.md:559-578`).

**Endpoints during termination:** at the same time, the control plane keeps terminating endpoints in EndpointSlices with `ready=false`, so load balancers stop sending them regular traffic. `serving` shows the Pod's actual readiness (`pod-lifecycle.md:612-634`, `concepts/services-networking/endpoint-slices.md:86-117`).

**30 seconds is only the default, not a guarantee.** The docs say to set the grace period "longer than the expected cleanup time" (`pod-v1.md:277-279`), and to raise it if preStop needs more time (`pod-lifecycle.md:599-602`). Set it from the measured length of the longest request plus the preStop delay.

### 5. CPU and memory requests and limits

- **CPU limits** are enforced by throttling (`concepts/configuration/manage-resources-containers.md:42-46`).
- **Memory limits** are enforced reactively: the kernel may OOM-kill the container under memory pressure (`manage-resources-containers.md:48-54`).
- If only a limit is set, its value is copied into the request (`manage-resources-containers.md:63-67`).
- CPU limits can affect autoscaling, and a memory limit above the request exposes the node to OOM (`concepts/security/security-checklist.md:142-152`).
- **HPA dependency:** utilization is a percentage of the request. If any container lacks a CPU request, utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).

**Required:** set CPU requests on every container.

### 6. HPA behaviour

- **Not-yet-ready Pods:** the HPA uses heuristics, controlled by the `initial-readiness-delay` (30 s) and `cpu-initialization-period` (5 min) settings.
- **Missing metrics:** these Pods are assumed to use 100% of the target when scaling down and 0% when scaling up.
- **Not-yet-ready Pods during scale-up:** assumed to use 0%.
- **Result:** if the adjusted ratio reverses the scaling direction or falls within tolerance, nothing happens. HPA status still reports the unadjusted utilization (`horizontal-pod-autoscale.md:167-202`).
- **Downscale stabilization:** the default window is 300 s. The HPA uses the highest recommendation from that window. Scale-up has no window but is rate-limited by policies (`horizontal-pod-autoscale.md:433-497`, `reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:96-131`).
- **Why scaling differs from the raw ratio:** the adjustments above, the tolerance, the stabilization window, and the rate policies all modify it.
- **Prerequisite:** Metrics Server must be deployed separately (`horizontal-pod-autoscale.md:112-117`).

### 7. Replacing default-allow networking with least privilege

**How isolation works:**
- Pods accept all traffic in both directions until a policy selects them with that direction in `policyTypes` (`concepts/services-networking/network-policies.md:51-73`).
- Policies only add allowances; the result is their union (`network-policies.md:75-77`).
- A connection needs both the source's egress rules and the destination's ingress rules to allow it (`network-policies.md:79-81`).

**Plan:**
1. Add default-deny ingress and default-deny egress policies (`network-policies.md:214-242`).
2. Allow ingress to the API from the client's ingress source only.
3. Allow egress from the API to the database on the database port.
4. Allow egress to DNS. The cluster DNS service is `kube-dns` on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:158-174`). The NetworkPolicy docs give no DNS example, so treat this rule as a design decision.
5. If the database runs as Pods, allow ingress on the database side as well.

**Prerequisite:** policies have no effect unless the network plugin enforces them (`network-policies.md:45-49`). Only TCP, UDP and SCTP behaviour is defined; ICMP behaviour varies by plugin. Whether source-IP rewriting happens before or after policy checks is not defined (`network-policies.md:264-279`, `:195-199`).

### 8. Secrets: base64 is not enough

- By default, Secrets are stored unencrypted in etcd.
- Anyone with API or etcd access can read them.
- Anyone who can create Pods, or indirectly Deployments, in a namespace can read every Secret in it.

The docs require at least these steps (`concepts/configuration/secret.md:35-52`):
1. Enable encryption at rest.
2. Grant least-privilege RBAC.
3. Restrict Secret access to specific containers.
4. Consider an external secret store.

**Further notes:**
- **Encryption at rest:** protects etcd backups (`tasks/administer-cluster/securing-a-cluster.md:251-265`). Having it configured doesn't prove existing data was migrated (`tasks/administer-cluster/encrypt-data.md:53-73`).
- **RBAC:** the built-in `edit` role can read Secrets and run Pods as any ServiceAccount (`reference/access-authn-authz/rbac.md:667-686`).
- **Git:** committing base64 Secrets to Git puts them outside every one of these controls. The docs don't address Git workflows; this point is my inference.

### 9. Storage reclaim policy

- **Defaults:** dynamically provisioned PVs take their reclaim policy from the StorageClass, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`).
- **`Delete`:** removes both the PV and the external storage asset.
- **`Retain`:** leaves the PV in a Released state. An administrator must clean it up or delete it manually (`concepts/storage/persistent-volumes.md:178-210`).
- **Existing PVs:** to change their policy, edit or patch each PV (`persistent-volumes.md:203-210`). That a StorageClass edit doesn't change existing PVs is implied by "inherit…otherwise…patched", not stated outright. The linked task page is not in this corpus; an exact search for `kubectl patch pv` found nothing.
- **StatefulSets:** deleting or scaling down a StatefulSet does not delete its PVCs by default (`concepts/workloads/controllers/statefulset.md:47-54`). That is controlled by `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`), and it never applies to replacements after node failure (`statefulset.md:387-421`).
- **Deleting a PVC:** may delete the volume, depending on the reclaim policy (`tutorials/stateful-application/cassandra.md:239-247`).

**Recommendation:** use `Retain` for database data.

### 10. Prioritized rollout and validation checklist

1. **Secrets:** remove base64 Secrets from Git. Enable encryption at rest and verify that existing data was migrated. Tighten RBAC, including Pod-creation rights (Q8).
2. **Resources:** set CPU and memory requests. Decide on CPU limits deliberately (Q5).
3. **Probes:** add a startup probe sized to the worst-case startup time, plus separate readiness and liveness probes (Q3).
4. **Rollout and PDB:** `maxUnavailable: 0` and `maxSurge: 1`. PDB `maxUnavailable: 1` with `AlwaysAllow` (Q1).
5. **Termination:** set the preStop delay and a grace period measured from real request length (Q4).
6. **Spread:** zone and hostname constraints; test a drain and a simulated zone loss (Q2).
7. **NetworkPolicy:** default deny, then explicit allows for clients, the database and DNS. Confirm the CNI enforces them (Q7).
8. **Storage:** set `Retain`, and audit existing PVs (Q9).
9. **HPA:** confirm Metrics Server is running, then load-test scaling, including the stabilization delay (Q6).

**Limits the docs do not guarantee (need application or cluster validation):**
- Keeping five replicas through node or zone failure (`configure-pdb.md:148-156`).
- That requests finish within the grace period (`pod-v1.md:277-279`).
- That the CNI enforces NetworkPolicy and how it handles DNS and SNAT (`network-policies.md:45-49`, `:195-199`).
- That the startup probe window matches real startup time (`configure-liveness-readiness-startup-probes.md:311-318`).
- That topology spread survives scale-down or autoscaled zones (`topology-spread-constraints.md:605-623`).
- The database's own quorum and consistency, which these docs don't cover.