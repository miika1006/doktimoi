I've finished searching the docs. Here is the memo.

# Decision memo: API Deployment production design review (Kubernetes v1.32 docs only)

**Verdict:** Do not approve as proposed. Five parts conflict with the docs or rely on guarantees the docs don't give: `minAvailable: 5` with `maxUnavailable: 2`, the 30-second grace period, default-allow networking, base64 Secrets in Git, and the default `Delete` reclaim policy. Paths below are relative to `docs/`.

Labels: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs.

### 1. PDB during node failure, drain and rolling update
- **Node failure:** the PDB gives no protection. Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:92-131`). The budget "does not truly guarantee" the minimum. A node can fail while the app is already at the minimum (`tasks/run-application/configure-pdb.md:148-176`). **[G: no guarantee]**
- **Node drain:** `kubectl drain` uses the Eviction API and retries rejected evictions (`disruptions.md:92-131`). An eviction is allowed only if `minAvailable` Pods stay available (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:57-79`). With 6 replicas and `minAvailable: 5`, one Pod can be evicted at a time. If the app is already disrupted, the drain stalls. By default, Pods that are running but not ready can only be evicted while the app is healthy. `AlwaysAllow` is recommended so misbehaving Pods don't block drains (`configure-pdb.md:242-278`, `disruptions.md:138-141`). **[G for compliant tools]** The docs also say to set `maxUnavailable` rather than `minAvailable`, because it adjusts automatically when the replica count changes (`configure-pdb.md:148-176`). This matters here because the HPA changes the count.
- **Rolling update:** Deployments "are not limited by PDBs when doing rolling upgrades". Pods removed by the update still count against the budget (`disruptions.md:133-136`). `maxUnavailable: 2` allows 4 of 6 Pods to be available (`concepts/workloads/controllers/deployment.md:1189-1199`). That is below 5, and it uses up the budget, so drains are blocked during the rollout.
- **Recommendation [C]:** `maxUnavailable: 0`, `maxSurge: 1`. This is allowed because only one of the two may be 0 (`deployment.md:1189-1199`, `1201-1310`). Pair it with a PDB of `maxUnavailable: 1` and `unhealthyPodEvictionPolicy: AlwaysAllow`.

### 2. Zone spreading
- `topologyKey: topology.kubernetes.io/zone` groups nodes by the value of that label. Each zone is one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:95-126`).
- `maxSkew: 1` limits how far any zone can be from the global minimum. 2/2/1 is allowed. **[G for scheduling]**
- `DoNotSchedule` (the default) leaves a Pod unscheduled if placing it would break the skew. `ScheduleAnyway` only prefers zones that reduce skew (`topology-spread-constraints.md:76-93`, `95-126`, `335-354`).
- `minDomains` works only with `DoNotSchedule`. If fewer eligible domains exist, the global minimum is treated as 0, so no more than `maxSkew` Pods go to each available domain (`reference/kubernetes-api/workload-resources/pod-v1.md:249`).
- **When a zone is unavailable:** with `DoNotSchedule` and `minDomains: 3`, replacement Pods can stay Pending. With `ScheduleAnyway`, they pack into the surviving zones.
- **Limits [N]:** spreading is not guaranteed to hold after Pods are removed, for example after a scale-down. The scheduler only knows zones that currently have nodes (`topology-spread-constraints.md:605-623`).
- **Recommendation [C]:** zone constraint `maxSkew: 1` with `DoNotSchedule` and `matchLabelKeys: [pod-template-hash]` (`topology-spread-constraints.md:150-160`). Add a hostname constraint with `ScheduleAnyway`. Decide explicitly whether losing a zone should leave Pods Pending or pack them into the remaining zones.

### 3. Probes for slow startup
- **Startup probe:** set `failureThreshold × periodSeconds` to at least the measured worst-case startup time (e.g. 30×10 = 300 s). Liveness and readiness probes are disabled until the startup probe succeeds. If it never succeeds, the container is killed and its restart policy applies (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`; `concepts/workloads/pods/pod-lifecycle.md:474-500`). Liveness and readiness delays also start only after startup succeeds (`configure-liveness-readiness-startup-probes.md:398-402`).
- **Readiness:** when it fails, the Pod's IP is removed from Service endpoints, so traffic stops but the container is not restarted. Readiness runs for the whole container lifecycle (`pod-lifecycle.md:474-500`; `configure-liveness-readiness-startup-probes.md:311-388`).
- **Liveness:** when it fails, the container is killed and restarted. Use the same cheap endpoint as readiness with a higher `failureThreshold`, so the Pod is marked not ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).
- Readiness must not depend on the database in a way that marks every Pod unready at once. **[N]** The docs don't cover that.

### 4. Termination
1. The Pod is marked Terminating and the grace-period clock starts. The clock starts **before** `preStop` runs (`pod-v1.md:1701-1703`).
2. `preStop` runs. If it is still running when the grace period ends, it gets one extra 2 s. The default grace period is 30 s (`pod-lifecycle.md:584-610`).
3. TERM is sent to PID 1 in each container. The order across containers is arbitrary (`pod-lifecycle.md:584-610`; `559-582`).
4. In parallel, the endpoint is kept but marked `terminating` with `ready=false`, so load balancers stop sending it normal traffic. `serving` shows whether it is still serving (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:86-124`).
5. When the grace period ends, SIGKILL is sent to any remaining processes and the Pod object is removed (`pod-lifecycle.md:636-645`).

**Is 30 s guaranteed to finish requests? No.** Requests still running at the deadline are killed. Set `terminationGracePeriodSeconds` to more than `preStop` time plus the longest request **[C]**. How long load balancers take to stop sending traffic is **[N]**.

### 5. Resources
- CPU limits are enforced by throttling. Memory limits are enforced reactively by OOM kills (`concepts/configuration/manage-resources-containers.md:27-67`).
- If a limit is set without a request, the limit is copied as the request (same lines).
- CPU limits "can have unintended effects on auto-scaling". A memory limit above the request can expose the whole node to OOM (`concepts/security/security-checklist.md:138-152`).
- **HPA:** CPU utilization is a percentage of the request. If any container lacks a CPU request, utilization is undefined and the HPA "will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-121`).
- **[P]** Every container needs a CPU request, and Metrics Server must be running (same lines).

### 6. HPA behaviour
- **Missing metrics:** these Pods are assumed to use 100% of target when scaling down and 0% when scaling up.
- **Not-yet-ready Pods:** they are assumed to use 0% during a scale-up. Defaults: initial-readiness delay 30 s, CPU initialization period 5 min.
- If the recalculated ratio reverses direction or falls within tolerance, the HPA does nothing (`horizontal-pod-autoscale.md:167-202`).
- Scale-down uses the highest recommendation within a 300 s window (`horizontal-pod-autoscale.md:213-218`, `455-497`; `reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:129-131`). The default scale-up rate is limited to 100% or 4 Pods per 15 s.
- So actual scaling differs from the raw ratio. Slow startup makes scale-ups more cautious.

### 7. Network policy
- **Isolation:** a Pod becomes isolated for ingress or egress once a policy selecting it lists that type. After that, only allowed connections pass, plus their replies.
- **Additive:** policies combine as a union; they never conflict.
- **Both ends:** the source's egress and the destination's ingress must both allow a connection (`concepts/services-networking/network-policies.md:51-81`).
- **Plan [C]:** default-deny ingress and egress (`network-policies.md:234-242`). Then allow ingress to the API port from the Service's clients, egress to the database, and ingress on the database from the API.
- **DNS:** the docs don't say explicitly that DNS needs its own rule **[N]**. Because egress isolation blocks everything not listed, allowing egress to `kube-dns` on 53/UDP and 53/TCP is an inference (`tasks/administer-cluster/dns-debugging-resolution.md:158-201`).
- **[P]** Policies have no effect without a network plugin that enforces them (`network-policies.md:45-49`). Only TCP, UDP and SCTP are guaranteed. `endPort` support depends on the CNI plugin (`network-policies.md:264-279`, `281-307`).

### 8. Secrets
- base64 "is obscured but not secret" (`concepts/configuration/secret.md:240-307`). Committing it to Git exposes the values.
- Secrets are stored unencrypted in etcd by default. Required steps: encryption at rest, least-privilege RBAC, restricted container access, and considering an external secret store (`secret.md:30-53`).
- With a raw key, encryption at rest improves security only moderately. KMS is better (`tasks/administer-cluster/encrypt-data.md:347-404`; `tasks/administer-cluster/securing-a-cluster.md:251-265`).
- **Creating Pods also matters:** anyone who can create Pods or Deployments in the namespace can read its Secrets and act as its service accounts (`secret.md:30-53`; `concepts/security/rbac-good-practices.md:100-120`).

### 9. Storage reclaim
- Dynamically provisioned PVs take the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`).
- The docs say existing PVs must be "edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`). So changing the class doesn't change existing PVs. That conclusion is an inference **[N]**.
- **Delete** removes the PV and the storage behind it.
- **Retain** keeps a released PV that an administrator must clean up manually (`persistent-volumes.md:185-199`).
- Deleting a PVC triggers the reclaim policy, but not while a Pod is still using the PVC (`persistent-volumes.md:123-176`).
- StatefulSet `whenDeleted` and `whenScaled` default to `Retain`. They apply only when the StatefulSet is deleted or scaled down, not when a node fails (`concepts/workloads/controllers/statefulset.md:387-436`).
- Use `Retain` for database volumes **[C]**.

### 10. Prioritized checklist
1. Secrets: remove from Git and rotate, enable KMS encryption at rest, tighten RBAC including who can create Pods (§8).
2. Patch database PVs to `Retain` and set the StorageClass to `Retain` (§9).
3. Confirm the CNI plugin enforces policies, then apply default-deny plus allow rules for clients, the database and DNS. Test both directions (§7).
4. Rollout `maxUnavailable: 0` / `maxSurge: 1`. PDB `maxUnavailable: 1` with `AlwaysAllow`. Test a drain while a rollout is running (§1).
5. Startup, readiness and liveness probes. Set the grace period from measured request time (§3–4).
6. CPU requests on every container, memory request and limit, and a decision on CPU limits. Check that the HPA reports utilization (§5–6).
7. Zone spread constraints, then run a zone-loss drill (§2).

**Still needs validation; the docs don't guarantee these:**
- The real worst-case startup time and longest request duration.
- Whether load balancers stop sending traffic before SIGKILL.
- Database failover behaviour and connection limits.
- How the CNI handles DNS and protocols other than TCP, UDP and SCTP.
- Capacity in the surviving zones after a zone fails, and whether the node autoscaler knows about all zones.
- Whether the CSI driver actually supports `Delete` and `Retain` as documented.