# Decision memo: API Deployment on Kubernetes v1.32

**Verdict: Do not approve as proposed.** The PDB will not stop a rollout with `maxUnavailable: 2` from going below five available replicas. A 30-second grace period is not shown to be enough for long requests. Base64 is not protection. Default-allow networking and the default `Delete` storage reclaim policy need explicit fixes. The citations below are paths under `docs/` with line ranges. Each point is labeled as a **Guarantee** (the docs state it as behavior), **Config** (a choice the team makes), **Prereq** (something that must be in place first) or **Not established** (the docs don't settle it).

### 1. Does the PDB keep five replicas available?
No, not in all three cases.
- **Node failure:** **Guarantee.** PDBs cannot prevent involuntary disruptions, though those disruptions count against the budget (`concepts/workloads/pods/disruptions.md:129-131`). A node can fail while the app is already at its minimum, which takes it below `minAvailable` (`tasks/run-application/configure-pdb.md:148-155`).
- **Node drain:** **Guarantee, with a prereq.** The budget is respected only when the tool uses the Eviction API. `kubectl drain` does, and it retries rejected evictions until a timeout (`disruptions.md:107-116`). With 6 intended replicas and `minAvailable: 5`, only one Pod can be evicted at a time (`disruptions.md:118-121`). A drain can block if replacement Pods can't be scheduled (`disruptions.md:206-215`). The docs recommend `AlwaysAllow` for unhealthy Pod eviction (`disruptions.md:138-141`).
- **Rolling update:** **Guarantee that the PDB does not apply.** Deployments are not limited by PDBs during rolling upgrades. The workload's own update strategy controls this (`disruptions.md:133-136`). So `maxUnavailable: 2` allows only 4 available Pods.
- **Recommendation (Config):** use `maxUnavailable: 0` with `maxSurge: 1`. `maxUnavailable` may be 0 as long as `maxSurge` is not 0. Percentages round down, and the default is 25% (`concepts/workloads/controllers/deployment.md:1191-1199`). Keep spare capacity for the surge Pod (`tutorials/stateful-application/zookeeper.md:1151-1153`).

### 2. Spreading replicas across zones
- Use `topologySpreadConstraints` (`concepts/scheduling-eviction/topology-spread-constraints.md:50-74`).
- **topologyKey:** a node label. Nodes with the same value for that label form one domain (`:117-122`). Use the zone label, which appears in `concepts/scheduling-eviction/pod-priority-preemption.md:273`.
- **maxSkew:** the largest allowed difference between a domain's matching Pods and the global minimum. Under `ScheduleAnyway` it only acts as a scoring preference (`:83-93`).
- **DoNotSchedule vs ScheduleAnyway:** `DoNotSchedule` is the default and leaves the Pod Pending if the constraint can't be met. `ScheduleAnyway` places the Pod anyway but prefers placements that lower skew (`:124-126`, `:292-295`). The scheduler won't make an existing imbalance worse (`reference/kubernetes-api/workload-resources/pod-v1.md:230-233`).
- **Recommendation (Config):** `maxSkew: 1`, zone key, `DoNotSchedule`. Optionally set `minDomains: 3`; when fewer domains are eligible, the global minimum is treated as 0 (`:95-116`).
- **When a zone is unavailable:**
  - Replacement Pods may stay Pending under `DoNotSchedule`.
  - Constraints are not re-checked when Pods are removed, so a scale-down can leave the spread uneven.
  - Zones are discovered only from existing nodes, so a node pool scaled to zero is invisible to the scheduler (`:607-623`).
  - **Not established:** whether the remaining two zones have enough capacity.

### 3. Probes for slow startup
- **Config:** add a `startupProbe` where `failureThreshold × periodSeconds` covers the worst-case startup time. For example, 30×10 gives 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **When the other probes begin:** liveness and readiness probes don't start until the startup probe succeeds. Their `initialDelaySeconds` also starts counting only then (`:31-35`, `:398-402`).
- **When a container restarts:** if the startup probe never succeeds, the container is killed after the threshold and handled by `restartPolicy`. After startup, the liveness probe takes over to detect deadlocks (`:343-347`).
- **When traffic stops:** a failed readiness probe marks the Pod unready, and it gets no Service traffic (`:220-226`). Using readiness and liveness together keeps traffic off unready containers and restarts failed ones (`:383-388`).

### 4. Termination order
- **Guarantee — the sequence:**
  1. The Pod is marked Terminating and the grace-period clock starts.
  2. The `preStop` hook runs. If it is still running when the grace period ends, the kubelet adds a one-off 2 s extension.
  3. SIGTERM is sent to PID 1 in each container, in arbitrary order.
  4. When the grace period expires, SIGKILL goes to any remaining processes (`concepts/workloads/pods/pod-lifecycle.md:559-640`).
- `preStop` runs inside the same grace period. If it needs longer, you must raise `terminationGracePeriodSeconds` (`:591-600`).
- **Endpoints:** at the same time, the control plane evaluates whether to remove the Pod from EndpointSlices. Terminating endpoints stay listed with `ready=false`, so load balancers stop sending regular traffic. The `serving` condition still shows actual readiness, which supports connection draining (same file `:612-633`; `concepts/services-networking/endpoint-slices.md:102-117`).
- **Is 30 s enough?** **Not established.** 30 s is only the default (`pod-lifecycle.md:591-594`). Size the grace period to measured request length plus `preStop` time.
- Eviction during a drain also honors the grace period (`disruptions.md:143-145`).

### 5. CPU and memory resources
- **Guarantee — CPU limits:** enforced by throttling. A container cannot use more CPU than its limit.
- **Guarantee — memory limits:** enforced reactively by kernel OOM kills, only under memory pressure. A container may briefly exceed its limit (`concepts/configuration/manage-resources-containers.md:36-57`).
- CPU limits can interfere with autoscaling. A memory limit above the request can expose the whole node to OOM (`concepts/security/security-checklist.md:143-152`).
- **HPA and missing CPU requests:** utilization is a percentage of the container's request. If any container in the Pod has no CPU request, utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **Config:** set CPU and memory requests on every container, including sidecars.

### 6. HPA with missing metrics and not-ready Pods
- **Missing metrics:** the HPA assumes those Pods use 100% of the target when scaling down and 0% when scaling up.
- **Not-yet-ready Pods:** for a scale-up they are counted as 0%.
- The ratio is then recalculated. If it reverses direction or falls within tolerance, the HPA does nothing. The status still reports the original, unadjusted average (`horizontal-pod-autoscale.md:180-202`).
- **Default downscale stabilization:** 300 s. Scale-up has no window and is capped at the larger of 100% or 4 Pods per 15 s (`:457-486`).
- So actual scaling can differ from the raw ratio.
- **Prereq:** the metrics API, usually Metrics Server, must be deployed separately (`:112-117`).

### 7. Least-privilege networking
- **Ingress and egress isolation:** each is set separately. A Pod becomes isolated for a direction once any policy selecting it lists that direction in `policyTypes`. Reply traffic is implicitly allowed, and the `ingress`/`egress` lists combine additively (`concepts/services-networking/network-policies.md:53-73`).
- **Additive policies:** they never conflict. The allowed set is the union of all matching policies (`:74-77`).
- **Both ends:** the source Pod's egress and the destination Pod's ingress must both allow a connection (`:79-81`).
- **Config:** start with namespace default-deny for ingress and egress (`:256-262`). Then allow:
  - Service/ingress sources → API port
  - API → database
  - database ingress from the API
- **DNS:** **not established here.** My searches found no DNS-specific guidance. By inference, once egress is isolated, DNS lookups need an explicit egress allow rule; test this.
- **CNI support:** **Prereq.** A NetworkPolicy has no effect without a network plugin that implements it (`:47-49`). Behavior is only defined for TCP, UDP and SCTP (`:266-279`).

### 8. Secrets
- **Base64 is not protection.** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them (`concepts/configuration/secret.md:35-40`). Base64 is just encoding (`tasks/administer-cluster/encrypt-data.md:585-588`). Keeping these values in Git therefore exposes them.
- **Encryption at rest:** configure `EncryptionConfiguration` (a KMS provider is an option) and verify with `etcdctl` (`tasks/administer-cluster/kms-provider.md:341-344`; `encrypt-data.md:542-544`).
- **RBAC:** grant least-privilege access to Secrets (`secret.md:45-47`).
- **Why Pod-create permission matters:** anyone who can create a Pod, or indirectly a Deployment, in a namespace can read every Secret in it (`secret.md:38-40`). Workload-create permission also grants the namespace's ServiceAccounts' access. Namespace boundaries are weak, so enforce the Baseline or Restricted Pod Security Standard (`concepts/security/rbac-good-practices.md:102-120`).

### 9. StorageClass reclaim policy
- **Existing PVs:** dynamically provisioned PVs take the class's `reclaimPolicy` when they are created. The default is `Delete` (`concepts/storage/storage-classes.md:128-135`). After that, a PV "must be edited or patched" to change it (`concepts/storage/persistent-volumes.md:203-210`).
  - **Inference:** changing the StorageClass does not rewrite existing PVs. The docs don't say this explicitly.
- **Retain:** after the PVC is deleted, the PV is "Released" and the data stays. Reclaiming it is manual (`persistent-volumes.md:187-199`).
- **Delete:** removes both the PV and the external storage asset (`:203-206`).
- **StatefulSet deletion or scale-down:**
  - Deleting or scaling down a StatefulSet does not delete its volumes (`concepts/workloads/controllers/statefulset.md:49-64`).
  - The optional `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`, default `Retain`) controls PVC deletion. It requires the `StatefulSetAutoDeletePVC` feature gate and applies only to deletion or scale-down, not to node-failure replacement (`:391-424`).
- **PVC deletion is a separate event:** it triggers the PV's reclaim policy.
- **Recommendation (Config):** use `Retain` for database data.

### 10. Prioritized rollout checklist
1. Turn on encryption at rest and verify it with `etcdctl`. Remove base64 Secrets from Git. Restrict Secret access and Pod/Deployment creation with RBAC. Enforce Pod Security.
2. Set the database StorageClass to `reclaimPolicy: Retain`, and patch any existing PVs.
3. Set CPU and memory requests on all containers. Decide on CPU limits deliberately. Confirm Metrics Server is running.
4. Set `maxUnavailable: 0` and `maxSurge: 1`. Keep the PDB at `minAvailable: 5` (or `maxUnavailable: 1`) with `AlwaysAllow` unhealthy eviction. Reserve spare capacity.
5. Add zone topology spread with `maxSkew: 1` and `DoNotSchedule`.
6. Add a startup probe sized to worst-case startup, plus readiness and liveness probes.
7. Add a `preStop` hook and raise `terminationGracePeriodSeconds` to cover drain time.
8. Confirm the CNI enforces NetworkPolicy. Apply default-deny, then allow rules including DNS. Test both ends of each connection.
9. Validate in staging: drain a node, run a rollout, and simulate a zone outage.

**Limits that still need application or cluster validation:**
- Actual worst-case startup and request durations, compared with the probe thresholds and grace period (`pod-lifecycle.md:591-600`).
- Capacity in two zones to hold 6–7 Pods. Otherwise Pods stay Pending or drains block (`topology-spread-constraints.md:292-295`; `disruptions.md:206-215`).
- Node failure can still drop the app below five replicas (`configure-pdb.md:148-155`).
- CNI enforcement and DNS egress behavior (`network-policies.md:47-49`, `:266-279`).
- Database consistency during Pod churn.
- Whether the HPA's dampened behavior is fast enough for real traffic.