# Decision memo: running the six-replica API on Kubernetes v1.32

**Recommendation:** Don't approve the design as proposed. Three parts conflict with each other or rest on wrong assumptions: `minAvailable: 5` combined with `maxUnavailable: 2`, the fixed 30-second grace period for long requests, and base64 Secrets kept in Git. Default-allow networking and the default `Delete` reclaim policy for the database storage also need changing before go-live.

Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs.

### 1. Does the PDB keep five replicas available?
- **Node failure:** No. Hardware failure, a VM disappearing, a network partition and resource-pressure eviction are *involuntary* disruptions (`concepts/workloads/pods/disruptions.md:21-34`). "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:130-131`). **[G]**
- **Node drain:** Mostly yes, but only if the tool uses the Eviction API. `kubectl drain` does, and it retries rejected evictions (`disruptions.md:107-117`). An eviction is allowed only if at least `minAvailable` Pods stay available afterwards (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:71-73`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time. A drain stays blocked until the replacement is available (`disruptions.md:195-210`). Tools that delete Pods directly bypass the budget. **[P]**
- **Rolling update:** No. Pods taken down by a rolling update count against the budget, "but workload resources (such as Deployment and StatefulSet) are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With `maxUnavailable: 2`, the Deployment can drop to 4 available Pods (`concepts/workloads/controllers/deployment.md:1189-1199`).
- **Recommended rollout:** `maxUnavailable: 0` and `maxSurge: 1` (or 2). `maxUnavailable` can't be 0 if `maxSurge` is also 0 (`deployment.md:1193-1194, 1203-1207`). Set the PDB's unhealthy-Pod eviction policy to `AlwaysAllow`, as the docs recommend (`disruptions.md:138-141`). Avoid a PDB that allows zero evictions, because then a drain never completes (`tasks/run-application/configure-pdb.md:157-162`). **[C]**

### 2. Spreading replicas across zones
- `topologyKey` is a node-label key. Nodes with the same label value form one domain, and nodes without the label are skipped (`concepts/scheduling-eviction/topology-spread-constraints.md:118-122, 292-295`).
- `maxSkew` limits how far the Pod count in one domain can exceed the global minimum. For example, a [3,1] split violates `maxSkew: 1` (`topology-spread-constraints.md:297-300`).
- `DoNotSchedule` is the default and leaves a Pod Pending if the constraint can't be met. `ScheduleAnyway` places the Pod anyway and only prefers lower skew (`topology-spread-constraints.md:124-126, 292-295`).
- If you set nothing, the built-in defaults are only `ScheduleAnyway` with `maxSkew: 5` per zone (`topology-spread-constraints.md:532-547`). That doesn't really spread anything.
- **Recommendation [C]:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, `DoNotSchedule`, `minDomains: 3`. When fewer than `minDomains` eligible domains exist, the global minimum is treated as 0 (`topology-spread-constraints.md:95-116`). The effect is that when a zone is lost, replacement Pods can stay Pending rather than piling into the remaining zones. That trade-off is deliberate.
- **[N]** The docs don't say whether the surviving zones have enough capacity. Pending Pods also count against the PDB (inference from `disruptions.md:130-131`).

### 3. Probes for a slow-starting app
- **startupProbe:** "All other probes are disabled… until it succeeds." If it fails, the kubelet kills the container (`concepts/workloads/pods/pod-lifecycle.md:492-497`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35`). Size `failureThreshold × periodSeconds` above your worst-case startup time. **[C]**
- **readinessProbe:** A failure removes the Pod's IP from Service endpoints. Readiness defaults to `Failure` before the initial delay (`pod-lifecycle.md:485-490`). The container keeps running and keeps being probed (`configure-liveness-readiness-startup-probes.md:419-420`). This is when traffic stops.
- **livenessProbe:** After `failureThreshold` failures (default 3), the container is restarted (`configure-liveness-readiness-startup-probes.md:413-418`). The docs suggest using the same cheap endpoint as readiness with a higher `failureThreshold`, so the Pod goes not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`). This is when a container restarts.

### 4. Termination order
1. The Pod is marked Terminating and the grace-period clock starts (`pod-lifecycle.md:584-590`).
2. `preStop` runs inside that same grace period. If it is still running when the period expires, the kubelet grants a one-off 2-second extension. If `preStop` needs longer, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:592-602`).
3. After `preStop`, the containers receive TERM, in arbitrary order (`pod-lifecycle.md:603-610`).
4. In parallel, the endpoints stay listed with `terminating`, `ready=false`, and `serving` reflecting real readiness. Load balancers stop sending regular traffic to them (`pod-lifecycle.md:612-631`; `concepts/services-networking/endpoint-slices.md:100-124`).
5. When the grace period expires, the runtime sends SIGKILL (`pod-lifecycle.md:637-640`).

**Is 30 seconds enough?** No, nothing guarantees it. It is only the default (`pod-lifecycle.md:597`). Set it to cover the longest request plus `preStop`. **[N]** The docs don't establish whether your clients and load balancer actually drain within that window.

### 5. CPU and memory resources
- A CPU limit is enforced by throttling: a hard cap (`concepts/configuration/manage-resources-containers.md:43-46`).
- A memory limit is enforced reactively by the kernel OOM killer, and only under memory pressure (`manage-resources-containers.md:48-53`). With no memory limit, a container can use all the node's memory (`tasks/configure-pod-container/assign-memory-resource.md:304-309`).
- HPA utilization is measured as a percentage of the request. If any container lacks the request, "CPU utilization for the Pod will not be defined and the autoscaler will not take any action" (`tasks/run-application/horizontal-pod-autoscale.md:89-102`). **[P]** Set CPU requests on every container, including sidecars.

### 6. How the HPA behaves
- Pods being deleted are ignored and failed Pods are discarded.
- Pods with missing metrics, and on CPU any Pod that is not yet ready, are set aside. The readiness delay defaults to 30 s and the CPU initialization period to 5 min (`horizontal-pod-autoscale.md:153-176`).
- Missing metrics are then counted as 100% usage when scaling down and 0% when scaling up. Not-yet-ready Pods count as 0% when scaling up. If the recalculated ratio reverses direction or falls within the 0.1 tolerance, no scaling happens (`horizontal-pod-autoscale.md:146-148, 181-197`).
- The default scale-down stabilization window is 300 s (`horizontal-pod-autoscale.md:461-482`).
- So the replica count can differ from the raw ratio. Slow startup makes scale-up more cautious.

### 7. Least-privilege networking
- Pods are non-isolated by default. Any policy that selects a Pod and lists `Ingress` or `Egress` in `policyTypes` isolates it in that direction (`concepts/services-networking/network-policies.md:58-71`).
- Policies are additive: the allowed traffic is the union of all applicable policies (`network-policies.md:73-76`).
- A connection needs both egress allowed at the source and ingress allowed at the destination (`network-policies.md:78-80`).
- **Plan [C]:** default-deny for ingress and egress (`network-policies.md:208-242`). Then allow ingress from the Service's clients, egress to the database, and egress to cluster DNS (`kube-dns` on 53/UDP and 53/TCP, `tutorials/services/connect-applications-service.md:221-232`).
- That deny-all egress blocks DNS unless you allow it explicitly is an inference. The docs don't state it directly.
- **[P]** A NetworkPolicy has no effect unless the network plugin supports it (`network-policies.md:45-49`). `ipBlock` behaviour with NAT depends on the plugin (`network-policies.md:196-207`).

### 8. Secrets
- base64 is not protection. Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. Anyone allowed to create a Pod, or even a Deployment, in a namespace can read every Secret in it (`concepts/configuration/secret.md:35-40`).
- **Required:** encryption at rest, least-privilege RBAC, restricting Secret access to specific containers, and considering an external secret store (`secret.md:42-48`).
- The default `identity` provider gives no confidentiality (`tasks/administer-cluster/encrypt-data.md:65-73`). Secrets that already exist stay unencrypted until they are rewritten (`encrypt-data.md:139-143`).
- Prefer KMS v2 (`tasks/administer-cluster/kms-provider.md:10-13`).
- Take the base64 Secret files out of Git. That they are effectively plaintext there is an inference from `secret.md:35-37`.

### 9. Storage reclaim policy
- Dynamically provisioned PVs get the StorageClass's `reclaimPolicy` when they are created. The default is `Delete` (`concepts/storage/storage-classes.md:126-135`).
- The docs say to configure the class up front, "otherwise, the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`). Inference: changing the class later does not rewrite existing PVs, so patch each one.
- **Retain:** after the PVC is deleted, the PV becomes "released" and the data stays until cleaned up manually (`persistent-volumes.md:185-199`).
- **Delete:** removes both the PV and the backing storage asset (`persistent-volumes.md:201-205`).
- **StatefulSet PVC retention** is a separate setting from the reclaim policy. `whenDeleted` and `whenScaled` default to `Retain`. With `Delete`, PVCs are removed after their Pods are (`concepts/workloads/controllers/statefulset.md:406-415`). Once a PVC is deleted, the PV's reclaim policy decides what happens to the data.
- Use `Retain` for database volumes. **[C]**

### 10. Prioritized checklist
1. Encrypt Secrets at rest with KMS v2, rewrite existing Secrets, take them out of Git, and tighten RBAC, including who can create Pods (Q8).
2. Set `reclaimPolicy: Retain` on the class and patch existing PVs (Q9).
3. Use `maxUnavailable: 0` with `maxSurge ≥ 1`, keep the PDB at 5 with `AlwaysAllow`, and test a node drain (Q1).
4. Add a startup probe sized to cold start, readiness gating, and a more tolerant liveness probe (Q3).
5. Raise `terminationGracePeriodSeconds` and the `preStop` time to cover the longest request (Q4).
6. Set CPU requests on all containers and memory limits (Q5). Tune HPA behaviour (Q6).
7. Add zone spreading with `DoNotSchedule` (Q2).
8. Confirm the CNI supports NetworkPolicy, then apply default-deny plus allows for clients, the database and DNS (Q7).

**Limits the docs don't guarantee, still to validate:**
- The longest request actually finishes within the grace period, and clients and load balancers honour the `serving` condition.
- The remaining two zones can absorb a lost zone's Pods while the PDB is still met; involuntary failures can drop below 5.
- The CNI's NetworkPolicy and `ipBlock`/NAT behaviour.
- The storage driver's handling of `Delete`/`Retain`, and the database's own backup and recovery.
- That metrics-server or another metrics pipeline is available, and HPA response time under real slow startup.