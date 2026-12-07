I checked the design against the v1.32 docs. Below is the memo; all citations are paths and line ranges under the supplied docs folder.

---

# Decision memo: production readiness of the zonal API Deployment

**Recommendation: do not approve the design as written.** Four parts need to change before production: the rollout settings, termination timing, network policy and Secret handling. Several other guarantees depend on prerequisites the team must confirm with the cluster operators.

**Labels used below:** **[G]** a guarantee the docs state · **[C]** a configuration choice · **[P]** a prerequisite · **[N]** something the docs do not establish.

### 1. Does the PDB protect five replicas?
- **Node failure: no.** The docs say a budget "does not truly guarantee" the minimum. It "can only protect against voluntary evictions" (`tasks/run-application/configure-pdb.md:148-176`). Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:92-131`). **[G]**
- **Node drain: partly.** `kubectl drain` uses the Eviction API and retries refused evictions. With 6 replicas and `minAvailable: 5`, only one eviction is allowed at a time (`disruptions.md:92-131`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:21-65`). **[G]** Pods stuck unhealthy can block a drain unless `AlwaysAllow` is set as the unhealthy Pod eviction policy (`disruptions.md:133-145`). **[C]**
- **Rolling update: no.** Pods taken down by a rollout count against the budget, but Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-145`). With `maxUnavailable: 2`, the Deployment may drop to 4 available Pods (`concepts/workloads/controllers/deployment.md:1189-1199`). That breaks the five-replica intent.
- **Recommended rollout [C]:** set `maxUnavailable: 0` and `maxSurge: 1`. This is valid because only one of the two fields may be 0, and surge is capped above the desired count (`deployment.md:1189-1212`). Also express the PDB as `maxUnavailable: 1`, which the docs recommend because it adjusts as the replica count changes (`configure-pdb.md:148-176`). That matters here because the HPA changes the replica count.

### 2. Spreading across zones
- Use `topologyKey: topology.kubernetes.io/zone` (a node-label key) and `maxSkew: 1` (`concepts/scheduling-eviction/topology-spread-constraints.md:76-93`, `:95-135`).
- **`DoNotSchedule` [G]:** skew is measured against the global minimum, and a Pod that would break it is not scheduled (`reference/kubernetes-api/workload-resources/pod-v1.md:209-263`).
- **`ScheduleAnyway` [G]:** the scheduler only prefers lower skew, and that preference is weighed together with other scoring (`topology-spread-constraints.md:335-354`).
- **When a zone is unavailable [N, inference]:** with `DoNotSchedule`, replacement Pods may stay Pending, because the docs say the scheduler won't make the spread more uneven. Zones are discovered only from existing nodes, so a zone scaled to zero nodes is ignored (`topology-spread-constraints.md:605-623`). Spreading is also not maintained when Pods are removed, so a scale-down can leave zones uneven (same lines). Setting `minDomains: 3` (allowed only with `DoNotSchedule`) treats the global minimum as 0 when fewer zones are eligible (`:95-135`). **[C]**
- **Recommendation:** `DoNotSchedule` with `minDomains: 3` if keeping zone redundancy matters more than keeping capacity; otherwise `ScheduleAnyway`.

### 3. Probes for slow startup
- **startupProbe [G]:** while it runs, all other probes are disabled. If it fails, the container is killed and its restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:474-500`). Size `failureThreshold × periodSeconds` to cover the worst-case startup time; for example 30×10 gives 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`). Liveness and readiness timers start only after it succeeds (`:398-429`).
- **readinessProbe [G]:** a failure removes the Pod's IP from Service endpoints but keeps the container running. Readiness counts as Failure until its initial delay passes (`pod-lifecycle.md:474-491`; `…probes.md:398-429`). **This is when traffic stops.**
- **livenessProbe [G]:** after `failureThreshold` consecutive failures, the kubelet restarts the container and honours the termination grace period (`…probes.md:398-429`). **This is when a container restarts.** Liveness and readiness are independent of each other (`…probes.md:349-388`).
- **[C]:** use a separate readiness check that reflects whether the database dependency is usable. Keep liveness limited to detecting deadlocks.

### 4. Termination order
1. The deletion records a grace period, 30 s by default (`pod-lifecycle.md:559-612`).
2. The grace countdown starts **before** `preStop` runs (`pod-v1.md:992-1012`).
3. `preStop` runs. If it is still running when the grace period ends, the kubelet grants one extra 2 s (`pod-lifecycle.md:559-612`).
4. SIGTERM, or the image's STOPSIGNAL, is sent. Containers receive it in no guaranteed order.
5. When the grace period expires, KILL is sent (`pod-lifecycle.md:559-612`).

At the same time, the endpoints for the terminating Pod stay in the EndpointSlice with `ready=false`, so load balancers stop sending new traffic. `serving` shows whether the Pod can still serve, which is what connection draining uses (`pod-lifecycle.md:612-634`). **[G]**

**Is 30 s enough? Not guaranteed [N].** The docs say that if `preStop` needs longer, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:559-612`). Set it above the slowest request plus `preStop` time, and measure that time.

### 5. Resources
- Pods may use more than their request; requests are not caps (`concepts/configuration/manage-resources-containers.md:27-67`). **[G]**
- **CPU limits** are enforced by throttling. **Memory limits** are enforced by OOM kills, which happen reactively under memory pressure (same lines). **[G]**
- If only a limit is set, it is copied into the request (same lines).
- The HPA computes utilization as a percentage of the request. If any container lacks a CPU request, utilization is undefined and the HPA "will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-121`). **[G]** **[C]:** set CPU requests on every container, including sidecars.

### 6. HPA behaviour
- Pods being deleted are ignored and failed Pods are discarded. Pods with missing metrics are set aside, as are not-yet-ready Pods when scaling on CPU (`horizontal-pod-autoscale.md:129-202`).
- **Missing metrics:** the HPA assumes 100% of target when scaling down and 0% when scaling up. **Not-yet-ready Pods:** it assumes 0% when scaling up.
- If those assumptions reverse the scaling direction or put the ratio within tolerance (0.1 by default), no scaling happens. The status still reports the original average (same lines).
- Readiness timing uses two windows: the initial readiness delay (30 s) and the CPU initialization period (5 min) (same lines). With slow startup, scale-ups will be deliberately dampened.
- **Downscale:** the default stabilization window is 300 s. Scale-up has no window and adds up to 4 Pods or 100% every 15 s (`horizontal-pod-autoscale.md:455-486`). Actual scaling can therefore differ from the raw ratio.

### 7. Least-privilege networking
- **Isolation [G]:** Pods are non-isolated by default. A Pod becomes isolated for a direction once any policy selecting it lists that direction in `policyTypes`. Policies are additive (a union), and reply traffic is allowed (`concepts/services-networking/network-policies.md:51-81`).
- **Both ends:** a connection needs egress allowed at the source **and** ingress allowed at the destination (same lines).
- **Policy set [C]:**
  - default-deny for ingress and egress (`:254-262`)
  - allow ingress to the API port from the client/ingress Pods
  - allow egress from the API to the database
  - allow egress to DNS. The docs recommend "another rule that allows all pods to query the DNS server" (`concepts/security/multi-tenancy.md:208-234`). Without it, name lookups fail under deny-all egress.
- **[P]:** the network plugin must implement NetworkPolicy. Otherwise the resources "will have no effect" (`network-policies.md:45-49`).
- **Limits [N]:** only TCP/UDP/SCTP are guaranteed to be filtered (`:234-279`). There is no TLS or logging, Pods cannot block traffic from their own node (`:438-462`), and the node is always allowed in for ingress (`:51-81`).

### 8. Secrets
- **Base64 is not protection.** Base64 values are "obscured but not secret" (`concepts/configuration/secret.md:240-307`). Secrets are stored unencrypted in etcd by default (`secret.md:1-53`). Committing them to Git exposes them to anyone with repo access. That is an inference: Git is not discussed in the docs.
- **Required steps [P/C]** (`secret.md:1-53`):
  - encryption at rest
  - least-privilege RBAC
  - restricting Secret access to specific containers
  - considering external stores
- **Encryption at rest [G]:** it keeps etcd backups unreadable (`tasks/administer-cluster/securing-a-cluster.md:251-265`). A raw key in the configuration only "moderately" helps; KMS is preferred (`tasks/administer-cluster/encrypt-data.md:347-404`). An `identity` fallback still allows reading unencrypted data (`:415-446`).
- **Why Pod creation matters [G]:** anyone allowed to create a Pod, or a Deployment, in a namespace can read every Secret in that namespace (`secret.md:1-53`). Treat Pod and Deployment create rights as Secret read rights.

### 9. Storage reclaim policy
- Dynamically provisioned PVs take the StorageClass `reclaimPolicy`, which defaults to **Delete**. Manually created PVs keep whatever policy they were given at creation (`concepts/storage/storage-classes.md:126-135`).
- If the class does not match expectations, the PV "must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:199-212`). So changing the class's policy is not documented to affect existing PVs; patch those individually. **[N, inference]** I also found no statement on whether a StorageClass can be edited at all.
- **Retain:** after the PVC is deleted, the PV is "released", the data stays and cleanup is manual (`persistent-volumes.md:185-199`). **Delete:** removes both the PV and the external storage asset (`:199-212`).
- **PVC deletion** is postponed while a Pod still uses the claim (`:123-176`).
- **StatefulSets:** deleting or scaling down does not delete volumes (`concepts/workloads/controllers/statefulset.md:47-56`), unless `persistentVolumeClaimRetentionPolicy` is set to Delete. The default is Retain, and these policies do not apply when a Pod is replaced after node failure (`statefulset.md:387-463`).
- **[C]:** use Retain for database data.

### 10. Prioritized rollout and validation checklist
1. Confirm the network plugin enforces NetworkPolicy, then apply default-deny plus the API, database and DNS allows. Test them from both ends (Q7).
2. Remove Secrets from Git. Enable encryption at rest with KMS, and audit who has Secret, Pod and Deployment create rights (Q8).
3. Set PV reclaim to Retain on existing database PVs and new classes. Verify the PVC retention policy (Q9).
4. Set CPU and memory requests on every container, and decide whether CPU limits are wanted given throttling (Q5).
5. Add startup, readiness and liveness probes (Q3).
6. Measure the slowest request and set grace period > that request + `preStop` time (Q4).
7. Rollout `maxUnavailable: 0`, `maxSurge: 1`; PDB `maxUnavailable: 1` with `AlwaysAllow` (Q1).
8. Add a zone spread constraint, then rehearse a drain and a zone loss (Q2).
9. Load-test the HPA, including scale-up during slow startup and the 300 s scale-down window (Q6).

**Limits these docs leave for application or cluster validation:**
- Whether 30 s, or any grace period, is long enough to finish in-flight requests (Q4).
- Whether five replicas survive node or zone failure: PDBs do not cover it, and spread is not maintained after Pods are removed (Q1, Q2).
- Whether the network plugin enforces policy, and how it handles protocols other than TCP/UDP/SCTP (Q7).
- The real startup time used to size the startupProbe (Q3).
- Database failover, connection behaviour and data durability, which none of these documents address.
- Whether external storage is actually kept after PV deletion under Retain, and whether StorageClass edits are possible (Q9).