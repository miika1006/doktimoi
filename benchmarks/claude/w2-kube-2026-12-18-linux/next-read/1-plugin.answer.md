# Decision memo: API Deployment design review (Kubernetes v1.32 docs)

**Verdict:** Do not approve the design as proposed. Five parts conflict with the documentation or depend on things it doesn't promise: the PDB and rollout settings work against each other, the 30-second grace period is shorter than requests may take, HPA needs CPU requests, networking is open, and the Secrets aren't protected. All paths are relative to `docs/`.

Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs.

---

### 1. Does the PDB keep five replicas available?
No, not in all three cases.

- **Node failure:** **[G]** A PDB cannot prevent involuntary disruptions, but they do count against the budget (`concepts/workloads/pods/disruptions.md:94-131`). Hardware loss, a VM disappearing, a network partition and node-pressure eviction are listed as involuntary (`disruptions.md:26-34`). If a node holding two replicas fails, you drop to four.
- **Node drain:** **[G]** `kubectl drain` uses the Eviction API. Rejected evictions are retried until the Pods are gone or a timeout is reached (`disruptions.md:94-131`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time. The default unhealthy-pod policy waits for Pods to become healthy, and `AlwaysAllow` is the recommended setting (`disruptions.md:133-145`). A budget that allows zero evictions makes a drain never finish (`tasks/run-application/configure-pdb.md:157-168`).
- **Rolling update:** **[G]** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-145`). With `maxUnavailable: 2`, the old ReplicaSet can drop straight to 4 available (`concepts/workloads/controllers/deployment.md:1189-1212`). That breaks the five-replica intent.
- **Recommendation [C]:** set `maxUnavailable: 0` and `maxSurge: 1`. The two fields cannot both be 0 (`deployment.md:1189-1212`). Keep `minAvailable: 5` (or use `maxUnavailable: 1`) and add `unhealthyPodEvictionPolicy: AlwaysAllow`. **[N]** The budget is calculated from `.spec.replicas` (`disruptions.md:94-131`). How HPA-driven replica changes interact with a fixed `minAvailable: 5` is not covered and needs testing.

### 2. Spreading replicas across zones
- **[C]** Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`.
- **`DoNotSchedule`:** maxSkew is the largest allowed difference between a zone's matching Pod count and the global minimum. **`ScheduleAnyway`** only gives preference to zones that reduce the skew (`concepts/scheduling-eviction/topology-spread-constraints.md:78-93`). ScheduleAnyway keeps Pods schedulable, but the preference is weighed against other scheduling priorities (`topology-spread-constraints.md:335-354`).
- **[G]** If constraints can't be met, the Pod stays `Pending` (`topology-spread-constraints.md:413-420`).
- `minDomains` (valid only with DoNotSchedule) treats the global minimum as 0 when there are fewer eligible domains than required. `nodeAffinityPolicy` and `nodeTaintsPolicy` decide which nodes count toward the skew (`reference/kubernetes-api/workload-resources/pod-v1.md:245-261`).
- **[N]** The docs don't describe exactly what happens when a whole zone goes down. My inference: with DoNotSchedule, replacement Pods may stay Pending, while ScheduleAnyway lets them crowd into the surviving zones. Run a zone-loss drill.

### 3. Probes for slow startup
- **[G]** If a startup probe is set, all other probes are disabled until it succeeds. A failed startup or liveness probe kills the container, which then follows its restart policy. A failed readiness probe removes the Pod IP from Service endpoints (`concepts/workloads/pods/pod-lifecycle.md:476-500`).
- **[G]** Liveness and readiness delays don't start until the startup probe succeeds (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:398-402`).
- **[C]** Use `failureThreshold × periodSeconds` on the startup probe to cover worst-case startup; the docs' example is 30 × 10 s (`probes.md:322-340`).
- **[C]** Give liveness a higher failureThreshold than readiness, so a Pod is taken out of traffic well before it is killed (`probes.md:19-21`).

### 4. Termination order
1. The grace-period countdown starts **before** preStop runs. Whatever the hook does, the container ends within the grace period (`pod-v1.md:1008`).
2. preStop runs. If it is still running when the grace period ends, the kubelet adds a one-off 2-second extension (`pod-lifecycle.md:591-601`).
3. SIGTERM is sent to PID 1, with containers receiving it in arbitrary order (`pod-lifecycle.md:595-633`).
4. At the same time, endpoints are marked terminating with `ready=false`, so load balancers stop sending regular traffic. `serving` still shows actual readiness, which lets you drain connections (`pod-lifecycle.md:595-633`; `concepts/services-networking/endpoint-slices.md:102-117`).
5. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:636-645`).

**30 seconds is the default, not a guarantee** (`pod-lifecycle.md:591-594`). If preStop needs longer, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:596-601`). Eviction also uses this setting (`disruptions.md:133-145`). **[N]** The grace period must exceed your longest request plus drain time, and only the application can measure that.

### 5. Resources
- **[G]** Using more than the request is allowed if the node has capacity (`concepts/configuration/manage-resources-containers.md:27-47`).
- **[G]** CPU limits are enforced by throttling, a hard limit (`manage-resources-containers.md:27-47`).
- **[G]** Memory limits are enforced reactively: the kernel OOM-kills only under memory pressure, so a container may briefly use more than its limit (`manage-resources-containers.md:48-61`).
- **[G]** HPA calculates utilization as a percentage of the request. If any container is missing the request, utilization is undefined and HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-121`).
- **[P]** CPU requests must be set on every container.

### 6. HPA behavior
- Pods being deleted are ignored and failed Pods are discarded. Pods with missing metrics are set aside. For CPU, Pods that aren't ready yet are also set aside (`horizontal-pod-autoscale.md:150-166`).
- "Not yet ready" uses two windows: an initial readiness delay (default 30 s) and a CPU initialization period (default 5 min) (`horizontal-pod-autoscale.md:167-178`).
- Missing metrics are assumed to be 100% of target when scaling down and 0% when scaling up. Not-ready Pods are assumed to be at 0%. If the recalculated ratio reverses direction or falls within tolerance, nothing happens. The status shows the original, unadjusted value (`horizontal-pod-autoscale.md:179-202`).
- **[G]** The default scale-down stabilization window is 300 seconds. Scale-up has no window and can add up to 100% or 4 Pods per 15 seconds, whichever is larger (`horizontal-pod-autoscale.md:457-486`).
- **[P]** The metrics API is usually served by Metrics Server, which is deployed separately (`horizontal-pod-autoscale.md:89-121`).
- So scaling can differ from the raw ratio. Slow startup lengthens the time Pods count as not ready.

### 7. Least-privilege networking
- **[P]** NetworkPolicy only works with a network plugin that supports it. Without one, policies have no effect (`concepts/services-networking/network-policies.md:47-49`).
- Pods are non-isolated by default. A policy with `Ingress` or `Egress` in `policyTypes` isolates that direction. Allowed rules from all policies combine as a union, and reply traffic is implicitly allowed (`network-policies.md:53-77`).
- A connection needs egress allowed at the source **and** ingress allowed at the destination (`network-policies.md:78-81`).
- **[C]** Start with default-deny for ingress and egress (`network-policies.md:256-262`). Then allow: Service clients → API port, API → database port, and API → DNS.
- **[N]** No DNS-specific policy example was retrieved. My inference: egress isolation blocks DNS unless it is explicitly allowed.
- CNI support can differ by feature. For example, `endPort` falls back to a single port when the plugin doesn't support it (`network-policies.md:283-307`).

### 8. Secrets
- base64 is "obscured but not secret" (`concepts/configuration/secret.md:242-307`). Putting it in Git is therefore plaintext exposure. That last point is my inference.
- **[G]** Secrets are stored unencrypted in etcd by default. Anyone with API access or etcd access can read them. Anyone who can create a Pod in the namespace, including indirectly through a Deployment, can read any Secret in that namespace (`secret.md:19-53`).
- Required steps: encryption at rest, least-privilege RBAC, limiting Secret access to specific containers, and considering an external secret store (`secret.md:19-53`). Encryption at rest protects even etcd backups (`tasks/administer-cluster/securing-a-cluster.md:253-265`).
- **[C]** Restrict both `secrets` read access **and** `pods`/`deployments` create access.

### 9. Storage reclaim policy
- Dynamically provisioned PVs inherit the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`).
- The docs say "otherwise, the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). I infer from this that changing the class later does **not** update PVs that already exist. Patch each PV that matters.
- **Delete** removes the PV and the external storage asset (`persistent-volumes.md:203-210`).
- **Retain** leaves a "Released" PV after the PVC is deleted. Cleanup and asset deletion are manual (`persistent-volumes.md:187-199`).
- **StatefulSet:** by default, PVCs are kept until deleted manually. `whenDeleted` and `whenScaled` default to `Retain` (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-157`). These policies apply only to StatefulSet deletion or scale-down, not to replacing a Pod after node failure (`concepts/workloads/controllers/statefulset.md:417-421`). With `whenScaled: Delete`, only PVCs of Pods removed by scale-down are garbage-collected (`statefulset.md:447-453`).
- Because of the reclaim policy, deleting a PVC whose PV uses `Delete` destroys the data. That is my inference.

### 10. Prioritized rollout and validation checklist
1. **Secrets:** remove them from Git. Enable encryption at rest. Tighten RBAC on Secrets and on Pod/Deployment creation (Q8).
2. **Storage:** set Retain on the database's PVs and patch the existing ones. Confirm StatefulSet retention settings (Q9).
3. **Rollout and PDB:** `maxUnavailable: 0`, `maxSurge: 1`, PDB `minAvailable: 5` with `AlwaysAllow` (Q1).
4. **Probes:** a startup probe sized to worst-case startup, and readiness that fails before liveness (Q3).
5. **Termination:** a preStop drain and `terminationGracePeriodSeconds` longer than the longest request (Q4).
6. **Resources:** CPU and memory requests on every container, memory limits, and a deliberate CPU-limit decision. Confirm Metrics Server is running (Q5–6).
7. **Zone spread:** a zone constraint with DoNotSchedule and maxSkew 1, plus a zone-failure drill (Q2).
8. **Networking:** confirm CNI NetworkPolicy support, apply default-deny, then add allow rules including DNS and the database. Test both ends of each connection (Q7).

**Limits these documents don't guarantee, which still need application or cluster testing:**
- The longest request time versus the grace period, and whether clients and load balancers honor terminating or `serving` endpoints (Q4).
- Whether the CNI enforces NetworkPolicy, including its DNS behavior (Q7).
- Whether the surviving zones have enough capacity to keep 5 or more replicas, and how DoNotSchedule behaves during a real zone outage (Q2).
- Database failover and connection behavior during Pod churn.
- How HPA replica changes interact with a fixed `minAvailable` (Q1).
- Which drain or autoscaling tools in the cluster actually use the Eviction API (`disruptions.md:67-89`, `94-131`).