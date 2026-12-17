# Decision memo: six-replica API on Kubernetes v1.32

**Recommendation:** Don't approve the design as proposed. Four parts conflict with what the supplied docs say: the PDB/rollout pair, the 30 s grace period for long requests, the default-allow networking, and Secrets stored in Git as base64.

Each answer below is tagged: **[G]** means the docs guarantee it, **[C]** is a configuration choice, **[P]** is a prerequisite, **[N]** means the docs don't establish it, and **[I]** is my own inference.

---

### 1. PDB `minAvailable: 5`

- **Node failure:** **[G]** A PDB can't prevent involuntary disruptions such as hardware failure, but they still count against the budget (`concepts/workloads/pods/disruptions.md:26-34`, `:130-131`). Losing a node can drop you below 5.
- **Node drain:** **[G]** `kubectl drain` goes through the Eviction API, which respects PDBs. Rejected evictions are retried until they succeed or a timeout is reached (`disruptions.md:107-117`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time (`disruptions.md:119-122`). **[I]** If the HPA scales the Deployment down to 5, no evictions are allowed at all, and the drain never completes (`tasks/run-application/configure-pdb.md:157-161`). Consider the `AlwaysAllow` unhealthy-pod eviction policy (`disruptions.md:138-141`).
- **Rolling update:** **[G]** Deployments are *not limited* by PDBs during rolling upgrades. Those Pods count against the budget, but the Deployment strategy is what controls the rollout (`disruptions.md:133-136`). `maxUnavailable: 2` lets availability fall to 4 (`concepts/workloads/controllers/deployment.md:327-332`), which breaks the PDB's intent.
- **Recommendation [C]:** set `maxUnavailable: 0` with `maxSurge: 1` or `2` (`deployment.md:1185-1187`). Surged Pods add resource usage until terminating Pods finish their grace period (`deployment.md:327-332`). Either set the HPA's `minReplicas` to at least 6, or switch the PDB to `maxUnavailable: 1`.

### 2. Spreading across zones

- **[C]** Use `topologyKey: topology.kubernetes.io/zone` (nodes with the same label value form one domain) and `maxSkew: 1` (`concepts/scheduling-eviction/topology-spread-constraints.md:78-93`, `:117-122`).
- **[G]** `DoNotSchedule` is the default and is a hard rule: it caps the gap from the global minimum. `ScheduleAnyway` only prefers placements that reduce skew (`:86-93`, `:124-126`). `minDomains` (works only with DoNotSchedule) treats the global minimum as 0 when fewer domains are eligible (`:95-116`).
- **Zone unavailable [G]:** constraints aren't guaranteed to hold after Pods are removed. Zones are discovered from existing nodes, so a zone with no nodes isn't considered (`:607-623`). Constraints that can't be satisfied leave Pods `Pending` (`:413-420`).
- **[I]** With DoNotSchedule, replacement Pods for a lost zone may stay Pending. With ScheduleAnyway, they pile into the surviving zones. Pick deliberately: ScheduleAnyway plus surge capacity favours availability. You can also add a per-node constraint (`:380-383`).

### 3. Probes for slow startup

- **[G]** While a startup probe is defined, all other probes are disabled until it succeeds. If it fails, the container is killed (`concepts/workloads/pods/pod-lifecycle.md:476-500`). Liveness and readiness delays only start after the startup probe succeeds (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:398-406`).
- **[C]** Set `failureThreshold × periodSeconds` to cover the worst-case startup time. The docs' example is 30 × 10 = 300 s (`configure-liveness-readiness-startup-probes.md:313-347`).
- **When traffic stops:** when readiness fails, the Pod's IP is removed from Service endpoints. Readiness defaults to `Failure` before the initial delay (`pod-lifecycle.md:486-491`).
- **When a container restarts:** when liveness fails, the container is killed and its restart policy applies (`pod-lifecycle.md:480-483`).
- **[I]** Keep liveness cheap and independent of the database, so a database outage only removes Pods from traffic (readiness) rather than restarting all of them.

### 4. Termination order

1. **[G]** The grace-period countdown starts *before* `preStop` runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1701`). The default grace period is 30 s. If `preStop` is still running when it expires, there is a one-off 2 s extension (`pod-lifecycle.md:591-602`).
2. **[G]** SIGTERM (or the image's STOPSIGNAL) is then sent to each container, with no guaranteed order (`pod-lifecycle.md:572`, `:603-611`).
3. **[G]** At the same time, the endpoint for the Pod stays in the EndpointSlice but is marked terminating, with `ready=false`, so load balancers stop sending regular traffic. `serving` still shows actual readiness, for draining (`pod-lifecycle.md:613-634`; `concepts/services-networking/endpoint-slices.md:102-117`).
4. **[G]** When the grace period expires, SIGKILL goes to any remaining processes and the Pod object is deleted (`pod-lifecycle.md:636-646`).

**Is 30 s enough? No, it isn't guaranteed.** If hooks need longer, you must raise `terminationGracePeriodSeconds` yourself (`pod-lifecycle.md:599-601`). **[N]** Whether in-flight requests finish depends on the application.

### 5. Resources

- **[G]** CPU limits are enforced by throttling. Memory limits are enforced reactively by OOM kills when the kernel detects memory pressure (`concepts/configuration/manage-resources-containers.md:32-61`).
- **[G]** HPA utilization is a percentage of each container's request. If any container lacks the request, utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **[C]** Set CPU requests on *every* container, including sidecars, and set memory limits. **[I]** CPU throttling may slow startup and long requests, so test whether you need a CPU limit at all.

### 6. HPA behaviour

- **[G]** **Missing metrics:** the HPA assumes 100% of target when scaling down and 0% when scaling up. **Not-yet-ready Pods:** treated as 0% when scaling up. After these adjustments the ratio is recomputed; if the direction reverses or the change is within tolerance, nothing happens. The status shows the *unadjusted* utilization (`horizontal-pod-autoscale.md:167-202`).
- **[G]** Readiness timing defaults: initial-readiness delay 30 s, CPU-initialization period 5 min. Tolerance is 0.1 and sync period 15 s (`reference/command-line-tools-reference/kube-controller-manager.md:508-555`).
- **[G]** Default scale-down stabilization is 300 s. Scale-up has no stabilization but is capped at 4 Pods or 100% per 15 s, whichever is larger (`horizontal-pod-autoscale.md:457-486`).
- **[P]** The HPA needs `metrics.k8s.io`, usually Metrics Server, which is deployed separately (`horizontal-pod-autoscale.md:113-118`).

### 7. Least-privilege networking

- **[P]** NetworkPolicies need a network plugin that implements them. Without one, the policy objects have no effect (`concepts/services-networking/network-policies.md:47-49`).
- **[G]** Ingress and egress isolation are independent. A Pod becomes isolated once any policy selecting it lists that direction. Policies are additive (a union) and don't conflict. A connection needs **both** egress allowed at the source **and** ingress allowed at the destination. Reply traffic is implicitly allowed (`network-policies.md:53-81`).
- **[G]** Only TCP, UDP and SCTP behaviour is guaranteed (`:266-279`).
- **[C]** Apply a namespace default-deny for both directions (`:256-262`). Then allow ingress to the API only from the ingress/client Pods, egress from the API to the database port, and ingress at the database from the API.
- **[I]** Default-deny egress also blocks DNS, so add an explicit egress allow to the cluster DNS Pods on UDP/TCP 53. **[N]** The excerpts I retrieved don't show a DNS example.

### 8. Secrets

- **[G]** Base64 isn't protection: it is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are unencrypted in etcd by default (`secret.md:35-40`). **[I]** So base64 manifests in Git are effectively plaintext credentials.
- **[C/P]** Enable encryption at rest (`tasks/administer-cluster/securing-a-cluster.md:253-265`). Prefer the KMS provider: a raw key in the config only moderately improves security (`tasks/administer-cluster/encrypt-data.md:351-366`). Re-encrypt existing Secrets (`tasks/manage-kubernetes-objects/storage-version-migration.md:89-90`).
- **[G]** RBAC: `list` and `watch` reveal Secret contents just as `get` does (`concepts/security/rbac-good-practices.md:95-98`).
- **[G]** Anyone who can create Pods, or indirectly create Deployments, in a namespace can read every Secret in it (`secret.md:35-40`). Namespace boundaries are weak (`rbac-good-practices.md:117-120`). Put the API in its own namespace (`secret.md:669-674`).

### 9. Storage reclaim policy

- **[G]** Dynamically provisioned PVs inherit the class's `reclaimPolicy`, which defaults to `Delete`. If the class doesn't match expectations, you must patch each existing PV (`concepts/storage/persistent-volumes.md:203-210`; `concepts/storage/storage-classes.md:128-135`). **[I]** Changing the StorageClass later doesn't rewrite existing PVs.
- **[G]** With **Delete**, deleting the PVC removes both the PV and the external storage asset. With **Retain**, the PV becomes `Released` and needs manual cleanup; the asset survives even when the PV is deleted (`persistent-volumes.md:187-210`).
- **[G]** **StatefulSet deletion or scale-down** doesn't delete volumes by default (`concepts/workloads/controllers/statefulset.md:49-64`). Automatic deletion happens only through `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`), which needs a feature gate. Node-failure replacement keeps the existing PVC (`statefulset.md:389-436`).
- **[C]** Use `Retain` for database volumes.

### 10. Prioritized checklist

1. Move Secrets out of Git, enable KMS encryption at rest, re-encrypt existing Secrets, and scope RBAC with no `list`/`watch` on Secrets and limited Pod creation (Q8).
2. Patch existing database PVs to `Retain` and verify (Q9).
3. Set the rollout to `maxUnavailable: 0` / `maxSurge: 1`, align the PDB with HPA `minReplicas`, and test a drain (Q1).
4. Set CPU requests on all containers, set memory limits, and confirm the HPA reports utilization (Q5–6).
5. Add a startup probe sized from measured startup time, and a readiness probe separate from liveness (Q3).
6. Measure the longest request time and set `preStop` plus the grace period above it (Q4).
7. Confirm the CNI enforces NetworkPolicy, then roll out default-deny with allows for DNS, clients and the database (Q7).
8. Add zone spread constraints and run a zone-loss game day (Q2).

**Limits the docs don't guarantee, which need application or cluster validation [N]:**
- Whether requests finish within any grace period.
- Real worst-case startup time, and therefore the probe thresholds.
- That the CNI actually enforces policy, and how it treats protocols other than TCP/UDP/SCTP.
- That spare zone capacity or a topology-aware node autoscaler exists when a zone fails.
- That Metrics Server is available and the HPA reacts quickly enough.
- That the CSI driver honours Retain and Delete as documented.
- That the database handles connection churn during scaling and rollouts.