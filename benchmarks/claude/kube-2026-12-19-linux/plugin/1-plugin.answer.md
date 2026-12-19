# Decision memo: six-replica API on Kubernetes v1.32

**Recommendation:** Don't approve the design as proposed. Four parts of it conflict with the documentation: the PDB/rollout pairing, Secrets in Git protected only by base64, default-allow networking, and relying on whatever reclaim policy the storage gets by default. Fix those, then check the remaining limits against the real application and cluster.

All paths are relative to `docs/`. Each point is labelled as one of: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs.

---

### 1. Does `minAvailable: 5` guarantee five available replicas?

No, not in any of the three cases.

- **Node failure:** This is an involuntary disruption (`concepts/workloads/pods/disruptions.md:26-38`). PDBs "cannot be prevented" these, though the lost Pods do count against the budget **[G]** (`disruptions.md:133-134`). A failed node holding one or two replicas leaves you with four or five.
- **Node drain:** `kubectl drain` goes through the Eviction API, which respects the PDB and retries rejected evictions until a timeout (`disruptions.md:107-121`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time. If any replica is already unavailable, the drain blocks (example in `disruptions.md:190-195`). The default unhealthy-pod policy waits for Pods to become healthy; `AlwaysAllow` is recommended (`disruptions.md:141-144`) **[C]**. Two bypasses exist: deleting Pods or Deployments directly skips the PDB (`disruptions.md:62-65`), and setting `minAvailable` equal to the replica count would block drains entirely (`tasks/run-application/configure-pdb.md:157-161`).
- **Rolling update:** Rollouts "are not limited by PDBs" (`disruptions.md:136-139`). With `maxUnavailable: 2`, the Deployment may drop to 4 available Pods (`concepts/workloads/controllers/deployment.md:1191-1199`). That directly contradicts the intent of the PDB.

**Recommended rollout config [C]:** `maxUnavailable: 0` with `maxSurge: 1` (or more). This keeps at least 6 desired Pods available during updates. `maxUnavailable` can't be 0 if `maxSurge` is also 0 (`deployment.md:1191-1195`). Also set the PDB's unhealthy-pod eviction policy to `AlwaysAllow`, and confirm there is spare capacity for the surge Pods **[N]**.

### 2. Spreading replicas across zones

Use `topologySpreadConstraints` with:
- `topologyKey` set to the zone node label. Nodes that share the same label value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:120-125`).
- `maxSkew: 1`, which allows 2/2/2 or a temporary 3/2/1-style imbalance.
- `labelSelector` matching the app's Pods (`:127-129`).

How the two `whenUnsatisfiable` modes differ (`:84-93`, `:126-128`):
- **`DoNotSchedule`** (the default): `maxSkew` is a hard limit against the global minimum. A Pod that would break it stays Pending.
- **`ScheduleAnyway`**: only prefers placements that reduce skew.

**If a zone becomes unavailable [N/G]:**
- With `DoNotSchedule`, replacement Pods may stay Pending instead of piling into the surviving zones. With `ScheduleAnyway`, they get scheduled but skew may grow.
- Zones are discovered only from existing nodes, so a zone scaled to zero nodes isn't counted (`:615-623`).
- Constraints aren't re-checked when Pods are removed, so scale-down can leave Pods imbalanced (`:607-611`).

A sensible choice is `DoNotSchedule` with `minDomains: 3` (`:96-118`), but whether that is acceptable during a zone outage must be tested **[N]**.

### 3. Probes for slow startup

Behaviour of each probe (`concepts/workloads/pods/pod-lifecycle.md:480-497`) **[G]**:

| Probe | What failure does | Other notes |
|---|---|---|
| startupProbe | Kills the container, which then follows its restart policy | While it is defined, all other probes are disabled until it succeeds |
| readinessProbe | Removes the Pod IP from Service endpoints (stops traffic) | Readiness starts as `Failure` before the initial delay |
| livenessProbe | Kills and restarts the container | — |

Configuration **[C]**:
- **Startup probe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-318`). The docs' example (30 × 10 = 300 s) kills the container after 300 s if startup never succeeds. Once it succeeds, the liveness probe takes over (`:322-348`).
- **Readiness probe:** with one defined, the Pod starts without traffic and gets traffic only once the probe passes (`pod-lifecycle.md:513-518`).
- **Liveness probe:** use the same cheap endpoint as readiness but with a higher `failureThreshold`, so the Pod goes not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).

The real worst-case startup time must be measured **[N]**.

### 4. Termination order and the 30-second grace period

Sequence (`pod-lifecycle.md:565-640`) **[G]**:
1. The Pod is marked Terminating and the grace-period clock starts.
2. The `preStop` hook runs. It consumes the same grace period, with only a one-off 2-second extension if it overruns. If it needs more time, raise `terminationGracePeriodSeconds` (`:591-601`).
3. SIGTERM (or the image's STOPSIGNAL) is sent. Across containers, the order is arbitrary.
4. When the grace period expires, SIGKILL is sent.

Endpoints in parallel: at the same moment, the control plane removes the Pod from regular Service traffic. Terminating endpoints stay in EndpointSlices with `ready=false`, and `serving` shows actual readiness for draining (`:613-632`; `concepts/services-networking/endpoint-slices.md:88-89`, `:104-106`). Evictions honour this same grace period (`disruptions.md:146-148`).

**Is 30 seconds enough?** No, it is not guaranteed. 30 s is only the default (`pod-lifecycle.md:591-594`), and nothing in the docs ties it to request length. Set the grace period above the longest request plus the `preStop` duration **[C]**, and verify that against measured request times **[N]**.

### 5. CPU, memory, and how missing requests affect HPA

- **CPU limits** are enforced by throttling: a hard cap on CPU use **[G]** (`concepts/configuration/manage-resources-containers.md:43-46`).
- **Memory limits** are enforced reactively with OOM kills when the kernel detects memory pressure **[G]** (`:48-54`).
- If you set a limit with no request, the limit is copied into the request (`:63-67`).
- CPU limits can interfere with autoscaling, and a memory limit higher than the request exposes the node to OOM risk (`concepts/security/security-checklist.md:143-152`).
- **HPA utilization** is measured as a percentage of the request. If any container lacks a CPU request, utilization is undefined and the HPA "will not take any action" for that metric **[G]** (`tasks/run-application/horizontal-pod-autoscale.md:89-102`, `:271-274`).

**Configuration [C]:** set CPU requests on every container.

### 6. HPA behaviour with missing metrics and not-yet-ready Pods

- **Missing metrics:** Pods without metrics are set aside, then assumed to be at 100% of the target on scale-down and 0% on scale-up (`horizontal-pod-autoscale.md:160-161`, `:183-186`).
- **Not-yet-ready Pods:** they are treated as 0% on scale-up. "Not yet ready" is governed by two settings: `initial-readiness-delay` (default 30 s) and `cpu-initialization-period` (default 5 min) (`:167-178`, `:188-191`).
- **Why scaling can differ from the raw ratio:** the controller recalculates the ratio after these adjustments. If the new ratio reverses direction or falls within the tolerance (0.1 by default), it doesn't scale. The status still reports the original average (`:141-147`, `:193-202`).
- **Default behaviour:** scale-down uses a 300-second stabilization window. Scale-up has no window and adds the larger of 100% or 4 Pods every 15 s (`:461-486`).

Slow startup combined with these rules means scale-up will lag **[N: must be measured]**.

### 7. Least-privilege networking

- **Isolation:** a Pod becomes isolated for ingress or egress only when a policy selecting it lists that direction in `policyTypes`. Allowed traffic is then the additive union of the policies, and replies are allowed implicitly. Ingress isolation still permits traffic from the Pod's own node (`concepts/services-networking/network-policies.md:59-73`).
- **Additive, no conflicts:** policies only add allowed traffic; evaluation order doesn't matter (`:76-78`).
- **Both ends must allow it:** a connection needs the source's egress and the destination's ingress to both permit it (`:80-81`).

**Plan [C]:**
1. Add a default-deny policy for all ingress and egress (`:256-262`).
2. Add explicit rules: allow ingress from the Service's clients, allow egress to the database port, and allow egress to DNS. The multi-tenancy guidance pairs default deny with DNS access (`concepts/security/multi-tenancy.md:215-221`).

**Prerequisite [P]:** without a CNI plugin that supports NetworkPolicy, the policies are silently ignored (`multi-tenancy.md:231-234`).

### 8. Is base64 enough for Secrets?

No. Base64 is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default, and anyone with API or etcd access can read them (`secret.md:35-38`).

Required steps (`secret.md:42-47`):
- Enable encryption at rest **[P]** (`tasks/administer-cluster/encrypt-data.md:12-17`).
- Grant least-privilege RBAC access to Secrets.
- Restrict Secret access to specific containers.

**Why Pod-creation rights matter:** anyone who can create Pods, or Deployments, in a namespace can read every Secret in that namespace and use any ServiceAccount there (`secret.md:38-40`; `concepts/security/rbac-good-practices.md:102-108`).

Committing base64 Secrets to Git puts the plaintext in the repository. How to manage Secrets outside Git is **[N]** in these docs.

### 9. Changing the StorageClass reclaim policy

- **Effect on existing PVs:** `reclaimPolicy` is applied when a dynamic PV is created, and the default is `Delete` (`concepts/storage/storage-classes.md:34-36`, `:128-135`). Changing the class doesn't update existing PVs; you must edit or patch them (`concepts/storage/persistent-volumes.md:203-210`). That "doesn't update" point is my inference from the creation-time wording, not something the docs state directly.
- **Retain:** after the PVC is deleted, the PV is "released" and the data stays. Reclaiming it is a manual job (`persistent-volumes.md:186-200`).
- **Delete:** removes both the PV and the underlying storage asset (`:203-206`).
- **Deleting or scaling down a StatefulSet** doesn't delete its volumes. Deleting the PVCs can, depending on the reclaim policy (`tutorials/stateful-application/cassandra.md:241-247`).
- **StatefulSet PVC retention policy:** `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`, default `Retain`) is gated by a feature gate. It applies only when the StatefulSet is deleted or scaled down, not when a Pod is replaced after node failure (`concepts/workloads/controllers/statefulset.md:389-424`).

**Configuration [C]:** use `Retain` for database volumes and patch any existing PVs.

### 10. Prioritized rollout and validation checklist

1. Move Secrets out of Git. Enable encryption at rest and confirm it is working (`encrypt-data.md:585-588`). Tighten RBAC, including who can create workloads.
2. Set the reclaim policy to `Retain` for the database storage and patch existing PVs.
3. Set `maxUnavailable: 0`, `maxSurge: ≥1`, and the PDB to `minAvailable: 5` with `AlwaysAllow`. Run a test drain one node at a time.
4. Add a zone spread constraint (`maxSkew: 1`, zone key) and run a simulated zone-loss drill.
5. Add startup, readiness, and liveness probes sized to measured startup time.
6. Add a `preStop` hook and a grace period longer than the longest request; confirm endpoints drain.
7. Set CPU requests, set memory limit equal to the request, and treat CPU limits with caution. Confirm the HPA reports utilization.
8. Confirm NetworkPolicy support in the CNI, then apply default deny plus explicit DNS, database, and ingress rules. Test both ends of each connection.

**Limits these documents don't guarantee, which need validation [N]:**
- Actual worst-case startup and request duration: probe thresholds and the grace period depend on them.
- Spare cluster or zone capacity for surge Pods and rescheduling after a zone outage. Spread constraints can leave Pods Pending, and zones with no nodes are invisible to the scheduler.
- Whether the CNI enforces NetworkPolicy, and whether your load balancer honours terminating or `serving` endpoints.
- How the database handles connection churn and failover during disruptions (not covered at all).
- How fast the HPA responds given slow readiness and the 300-second scale-down window.