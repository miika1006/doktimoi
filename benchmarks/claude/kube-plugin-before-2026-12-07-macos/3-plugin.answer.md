# Decision memo: API Deployment production readiness (Kubernetes v1.32)

**Verdict: do not approve the design as written.** Four parts of it rely on guarantees the documentation does not give:
- The PDB is expected to hold capacity during rollouts and failures.
- `maxUnavailable: 2` conflicts with the PDB.
- Secrets in Git are protected only by base64.
- Networking defaults to allow-all.

Each claim below is labeled as one of four kinds: **Guarantee** (the docs state it), **Config** (our choice), **Prereq** (something the cluster must provide) or **Not established** (the docs don't settle it). Paths are relative to `docs/`.

---

### 1. Does `minAvailable: 5` hold during disruptions?

- **Node failure: no.** **Guarantee:** a PDB limits only *voluntary* disruptions. Involuntary disruptions, such as hardware failure, kernel panic, network partition or out-of-resources eviction, "cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:21-65`, `:92-131`).
- **Node drain: yes, within limits.** **Guarantee:** `kubectl drain` uses the Eviction API, which can refuse an eviction and retry it until a timeout (`disruptions.md:92-131`). With six replicas and `minAvailable: 5`, only one Pod can be evicted at a time. By default, a drain waits for unhealthy Pods to become healthy. The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:133-145`). **Caveat:** deleting Pods or Deployments directly skips the PDB entirely (`disruptions.md:21-65`).
- **Rolling update: no.** **Guarantee:** Deployments "are not limited by PDBs when doing rolling upgrades." Instead, the workload's own spec controls this (`disruptions.md:133-145`). `maxUnavailable: 2` allows only 4 of 6 replicas to be available (`concepts/workloads/controllers/deployment.md:1189-1199`).
- **Recommendation (Config):** use `maxUnavailable: 0` and `maxSurge: 1`. This is allowed because only one of the two may be 0 (`reference/kubernetes-api/workload-resources/deployment-v1.md:79-111`). Add `unhealthyPodEvictionPolicy: AlwaysAllow`. Make sure there is spare capacity for the surge Pod (inference).

### 2. Spreading replicas across zones

- Use `topologyKey: topology.kubernetes.io/zone` and `maxSkew: 1`. Nodes that share a label value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:95-126`).
- **With `DoNotSchedule` (the default):** `maxSkew` is the largest allowed difference from the global minimum. A Pod that would break it stays Pending (`topology-spread-constraints.md:76-93`, `:95-126`).
- **With `ScheduleAnyway`:** the Pod is always placed. Lower skew is only a preference, and it is weighed together with other scoring such as resource use (`topology-spread-constraints.md:335-354`).
- **If a zone is unavailable (Not established, partly limited):**
  - The scheduler learns about zones only from existing nodes, so a zone with zero nodes is not considered.
  - There is no guarantee that the spread survives Pod removal or scale-down (`topology-spread-constraints.md:605-623`).
  - `minDomains`, which works only with `DoNotSchedule`, treats the global minimum as 0 when there are fewer eligible domains than required. That can leave replacement Pods Pending (`topology-spread-constraints.md:95-126`).
- **Recommendation:** use `DoNotSchedule` for the zone constraint, and test what happens when a zone is lost. Losing a zone removes two Pods, which already breaks the PDB's intent. Consider running more than six replicas.

### 3. Probes for slow startup

- **Startup probe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time, for example 30 × 10 s = 300 s. If it never succeeds, the container is killed and its `restartPolicy` applies (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **When the other probes start:** "All other probes are disabled if a startup probe is provided, until it succeeds" (`concepts/workloads/pods/pod-lifecycle.md:474-500`).
- **When traffic stops:** a failed readiness probe removes the Pod's IP from the Service endpoints, and the container is not restarted. Readiness starts as `Failure` until the initial delay passes.
- **When a container restarts:** a failed liveness probe kills the container (`pod-lifecycle.md:474-500`).
- **Config:** use a separate readiness endpoint. Keep the liveness check cheap so that long requests don't cause false failures (inference).

### 4. Termination order and the 30-second grace period

1. The Pod is marked terminating, and the grace-period clock starts.
2. The kubelet runs `preStop`. The default grace period is 30 s. If `preStop` is still running when it expires, the kubelet adds one extra 2 s. If `preStop` needs more time, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:584-610`).
3. The container runtime sends TERM to PID 1 in each container (`pod-lifecycle.md:584-610`).
4. At the same time, the control plane evaluates removing the Pod from EndpointSlices. Terminating endpoints stay listed but have `ready=false`, so load balancers stop sending them regular traffic. `serving` shows the Pod's actual readiness for draining (`pod-lifecycle.md:610-636`, `concepts/services-networking/endpoint-slices.md:86-117`).
5. When the grace period expires, SIGKILL goes to anything still running (`pod-lifecycle.md:636-645`).

**30 s is not guaranteed to finish requests.** It is a hard deadline that `preStop` shares with the application. Set the grace period to at least the `preStop` time plus the longest request time (Config).

### 5. Resources and HPA

- **Guarantee:** a CPU limit is enforced by throttling. A memory limit is enforced by OOM kill, reactively, when the kernel sees memory pressure. A container can briefly exceed its memory limit (`concepts/configuration/manage-resources-containers.md:27-67`).
- A limit with no request copies the limit as the request (same lines).
- With no memory limit, the container can use the node's memory, unless a LimitRange default applies (`tasks/configure-pod-container/assign-memory-resource.md:304-314`).
- **HPA:** utilization is measured as a percentage of the request. If any container is missing the request, utilization "will not be defined and the autoscaler will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-121`).
- **Config:** set CPU requests on every container, including sidecars, and set memory requests and limits.

### 6. HPA behavior

- Pods that are terminating are ignored, and failed Pods are discarded.
- Pods with missing metrics are set aside. On CPU, so are Pods that are not yet ready (`horizontal-pod-autoscale.md:140-166`).
- Missing metrics are then counted as 100% of target for a scale-down and 0% for a scale-up. Not-yet-ready Pods count as 0% for a scale-up.
- If the recalculation reverses the scaling direction or falls within tolerance (0.1 by default), nothing happens.
- Readiness timing is controlled by `--horizontal-pod-autoscaler-initial-readiness-delay` (30 s) and `--horizontal-pod-autoscaler-cpu-initialization-period` (5 min) (`horizontal-pod-autoscale.md:140-202`).
- The downscale stabilization window defaults to 300 s. Scale-up has no window and is limited to 100% or 4 Pods per 15 s, whichever is larger (`horizontal-pod-autoscale.md:455-486`).
- For these reasons, the replica count can differ from the raw `current/desired` ratio. A slow start makes the 0% assumption for not-yet-ready Pods dampen scale-up even more (inference).

### 7. Least-privilege networking

- **Guarantee:** Pods are non-isolated by default. A Pod becomes isolated for ingress or egress once any policy that selects it lists that direction in `policyTypes`. Allowed traffic is the union of all applicable policies; policies never conflict, and order doesn't matter. A connection needs both the source's egress and the destination's ingress to allow it (`concepts/services-networking/network-policies.md:51-81`).
- **Plan (Config):**
  1. Default-deny ingress and egress for the namespace (`network-policies.md:254-262`).
  2. Allow DNS for all Pods (`concepts/security/multi-tenancy.md:208-234`).
  3. Allow ingress to the API only from the actual clients or ingress controller.
  4. Allow API egress only to the database's port and range (`network-policies.md:120-140`).
  5. Allow ingress on the database side.
- **Prereq:** without a NetworkPolicy-capable CNI plugin, the policies "will have no effect" (`network-policies.md:45-49`, `multi-tenancy.md:208-234`).

### 8. Secrets

- **Base64 is not enough.** Encoded values are "obscured but not secret" (`concepts/configuration/secret.md:240-307`). Committing them to Git therefore exposes them.
- Secrets are stored unencrypted in etcd by default. The docs list the minimum steps: encryption at rest, least-privilege RBAC, restricting access to specific containers, and considering external stores (`secret.md:1-53`).
- **Encryption at rest:** it protects etcd backups (`tasks/administer-cluster/securing-a-cluster.md:251-265`). A raw key in the EncryptionConfig "only moderately improves" security, and KMS is preferred (`tasks/administer-cluster/encrypt-data.md:347-404`).
- **Pod creation matters too:** anyone who can create a Pod or Deployment in a namespace can read every Secret in it and act as any ServiceAccount there (`secret.md:1-53`, `concepts/security/rbac-good-practices.md:100-120`).

### 9. Storage reclaim

- **Dynamically provisioned PVs:** they take the StorageClass `reclaimPolicy` when they are created, and the default is `Delete` (`concepts/storage/storage-classes.md:126-135`, `reference/kubernetes-api/config-and-storage-resources/storage-class-v1.md:83-99`).
- **Changing the class's policy afterward:** the docs say that otherwise "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`). From this I infer that changing the class does not change existing PVs; each PV must be patched. The linked task page is not in this corpus.
- **Delete:** removes both the PV and the storage behind it.
- **Retain:** the PV becomes "Released," and cleanup is manual (`persistent-volumes.md:185-210`).
- **PVC deletion:** a PVC that a Pod is using is protected until it is no longer used (`persistent-volumes.md:123-176`).
- **StatefulSet deletion or scale-down:** this does not delete volumes by default (`concepts/workloads/controllers/statefulset.md:51-55`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`, `whenScaled`, default `Retain`) controls the PVCs. It does not apply when a Pod is replaced after node failure (`statefulset.md:387-436`, `reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-157`).
- **Config:** use `Retain`, or patch the database PVs, before going to production.

### 10. Prioritized checklist

1. **Secrets:** remove them from Git and rotate them. Enable encryption at rest with KMS. Restrict RBAC for reading Secrets and for creating workloads.
2. **Networking:** confirm the CNI enforces NetworkPolicy. Apply default-deny, then allow DNS, client→API and API→DB. Test both directions.
3. **Storage:** check the database PVs' reclaim policy and patch them to `Retain`. Set the StatefulSet retention policy if one is used.
4. **Rollout:** use `maxSurge: 1` and `maxUnavailable: 0`. Keep the PDB, add `AlwaysAllow`, and confirm there is surge capacity.
5. **Probes:** size the startup probe to the measured worst case, and test readiness and liveness separately.
6. **Termination:** add `preStop` and set the grace period to cover the longest request. Load-test a rollout while watching for errors.
7. **Resources and HPA:** set requests on every container and confirm Metrics Server is running (`horizontal-pod-autoscale.md:89-121`).
8. **Zones:** add a spread constraint, then run zone-loss and drain drills.

### Still needs testing (the docs don't guarantee these)

- **Request duration:** the longest request must fit inside the grace period, because SIGKILL is unconditional (`pod-lifecycle.md:636-645`).
- **Zone loss:** whether capacity survives losing a zone; there is no rebalancing guarantee (`topology-spread-constraints.md:605-623`).
- **Node failure:** the PDB doesn't protect against it at all (`disruptions.md:92-131`).
- **Load balancers:** whether the external load balancer actually honors terminating and `serving` endpoints.
- **Database:** connection limits and failover behavior. These docs don't cover them.
- **CSI driver:** whether the storage driver supports the chosen reclaim behavior (`persistent-volumes.md:201-210`).