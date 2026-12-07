# Decision memo: production readiness review of the six-replica API

**Scope.** This review uses only the local Kubernetes v1.32 docs. Citations are `path:lines`. Each claim is labelled: **[G]** a documented guarantee or behaviour, **[C]** a configuration choice, **[P]** a prerequisite, **[N]** something the docs do not establish, **[I]** my own inference.

**Verdict.** Don't ship as proposed. Four parts of the design conflict with the docs: a rollout setting of maxUnavailable: 2 against minAvailable: 5, default-allow networking, Secrets kept in Git as base64, and the default Delete reclaim policy on dynamically provisioned storage.

---

### 1. Does the PDB guarantee five available replicas?

No, in none of the three cases.

- **Node failure.** This is an involuntary disruption (`concepts/workloads/pods/disruptions.md:21-35`). PDBs cannot prevent involuntary disruptions, though those disruptions do count against the budget (`disruptions.md:92-131`, last lines) **[G]**. Losing a node that holds two replicas leaves four.
- **Node drain.** `kubectl drain` uses the Eviction API, which respects the PDB. Rejected evictions are retried until a timeout (`disruptions.md:92-131`) **[G]**. With 6 replicas and minAvailable: 5, only one Pod can be evicted at a time. A drain blocks until the replacement becomes available (`disruptions.md:133-200`), and with slow startup that will take a while. Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:21-89`, caution) **[G]**. The docs recommend the `AlwaysAllow` unhealthy-pod eviction policy (`disruptions.md:133-141`) **[C]**.
- **Rolling update.** Pods taken down by a rollout count against the budget, but "Deployment and StatefulSet are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`) **[G]**. The rollout's own floor is `replicas − maxUnavailable`, which is 6 − 2 = 4 (`concepts/workloads/controllers/deployment.md:1183-1206`, `deployment.md:327-332`) **[I]**.

**Recommendation [C]:** `maxUnavailable: 0, maxSurge: 1`. Zero unavailable is allowed when maxSurge is non-zero (`deployment.md:1189-1206`). This keeps six available replicas during a rollout, provided readiness is accurate. It costs extra capacity: terminating Pods keep using resources until their grace period ends (`deployment.md:327-332`).

### 2. Spreading replicas across zones

Use `topologySpreadConstraints` with `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1` and a labelSelector that matches the app.

- **maxSkew** is the largest allowed difference between a domain's count of matching Pods and the global minimum. It defaults to 1, and 0 is not allowed (`reference/kubernetes-api/workload-resources/pod-v1.md:209-263`) **[G]**.
- **topologyKey** chooses the domain. Nodes without that label are skipped (`concepts/scheduling-eviction/topology-spread-constraints.md:262-333`).
- **DoNotSchedule** leaves the Pod Pending if the constraint can't be met.
- **ScheduleAnyway** always places the Pod but prefers lower skew. That preference is weighed together with other scheduling priorities (`topology-spread-constraints.md:335-354`; `pod-v1.md:209-263`).

**If a zone is unavailable:**
- With DoNotSchedule, replacement Pods can stay Pending. The scheduler won't make the imbalance worse, but it still allows an existing imbalance (`pod-v1.md:209-263`, whenUnsatisfiable example).
- The scheduler only knows about zones that currently have nodes. Removing Pods does not trigger rebalancing, so a separate tool such as Descheduler is needed (`topology-spread-constraints.md:605-623`) **[G]**.
- `minDomains` requires DoNotSchedule (`pod-v1.md:209-263`).

**Recommendation [C]:** use DoNotSchedule only if you have capacity planned to place 6 Pods (plus the surge Pod) in two zones. Otherwise use ScheduleAnyway and accept a lower floor.

### 3. Probes for slow startup

- **startupProbe:** point it at the same endpoint as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup time. The docs' example is 30 × 10 = 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`; `concepts/workloads/pods/pod-lifecycle.md:544-557`).
- **When the other probes begin:** all other probes are disabled until the startup probe succeeds (`pod-lifecycle.md:474-500`), and liveness/readiness delays only start after that (`configure-liveness-readiness-startup-probes.md:398-429`) **[G]**.
- **When traffic stops:** a failed readiness probe removes the Pod's IP from Service endpoints. The container keeps running and keeps being probed (`pod-lifecycle.md:474-500`; `configure-liveness-readiness-startup-probes.md:398-429`) **[G]**.
- **When a container restarts:** after `failureThreshold` consecutive failures of the startup or liveness probe, the kubelet restarts the container and honours `terminationGracePeriodSeconds` (`configure-liveness-readiness-startup-probes.md:398-429`) **[G]**.
- Readiness and liveness don't depend on each other (`configure-liveness-readiness-startup-probes.md:349-388`).

### 4. Termination order

1. The Pod is marked Terminating. If a `preStop` hook is defined, it runs first. The grace-period countdown starts *before* preStop runs (`pod-lifecycle.md:584-610`; `pod-v1.md:1688-1713`) **[G]**.
2. If preStop is still running when the grace period ends, the kubelet grants a one-off 2-second extension (`pod-lifecycle.md:584-610`).
3. TERM is sent to PID 1 in each container, in arbitrary order. Many runtimes honour `STOPSIGNAL` instead (`pod-lifecycle.md:560-582`).
4. When the grace period expires, SIGKILL is sent to any remaining processes (`pod-lifecycle.md:634-646`) **[G]**.
5. **Endpoints, in parallel with the above:** the control plane decides whether to remove the Pod from EndpointSlices. Terminating endpoints stay listed with `ready=false` and `serving` still showing actual readiness, so load balancers stop sending them regular traffic (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:86-117`).

**Is 30 seconds enough?** It is not guaranteed. 30 s is the default (`pod-lifecycle.md:584-610`). preStop time comes out of that budget, and if preStop needs longer you must raise the setting. Long requests are cut off at SIGKILL **[G]**. How long requests actually take is an application property **[N]**.

### 5. Resources

- **Requests** drive scheduling (`concepts/configuration/manage-resources-containers.md:230-241`).
- **CPU limits** are enforced by throttling and act as a hard limit (`manage-resources-containers.md:27-67`).
- **Memory limits** are enforced reactively by OOM kills, and only under memory pressure (`manage-resources-containers.md:27-67`).
- If a limit is set with no request, the limit is copied as the request (`manage-resources-containers.md:27-67`).
- **HPA impact:** if any container in the Pod lacks the relevant request, CPU utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-121`) **[G]**. Set CPU requests on every container **[C]**.

### 6. HPA behaviour

- **Missing metrics** are treated conservatively: as 100% of target when scaling down and 0% when scaling up.
- **Not-yet-ready Pods** are treated as 0% when scaling up.
- If these adjustments reverse the direction or fall within tolerance, the HPA does nothing. The status still reports the raw average (`horizontal-pod-autoscale.md:167-202`) **[G]**.
- The readiness delay defaults to 30 s and the CPU initialization period to 5 minutes (same lines). Slow startup interacts with both.
- **Downscale stabilization** defaults to 300 s. Scale-up has no window but is capped by policies: at most 4 Pods or 100% per 15 s (`horizontal-pod-autoscale.md:455-486`).
- The control loop runs every 15 s by default (`horizontal-pod-autoscale.md:49-87`). It needs a metrics API, usually Metrics Server (`horizontal-pod-autoscale.md:89-121`) **[P]**.

### 7. Least-privilege networking

- **Isolation:** Pods are non-isolated by default. A Pod becomes isolated for ingress or egress once any policy that selects it lists that direction in `policyTypes`. Policies are additive (a union) and never conflict. A connection needs to be allowed by both the source's egress policy and the destination's ingress policy (`concepts/services-networking/network-policies.md:51-81`) **[G]**.
- **Egress-only policies** must list `Egress` explicitly in `policyTypes` (`reference/kubernetes-api/policy-resources/network-policy-v1.md:53-67`).
- **Plan [C]:** apply default-deny for ingress and egress (`network-policies.md:254-262`). Then allow ingress to the API only from its callers, egress from the API to the database port, and ingress at the database from the API.
- **DNS [N]:** the policy doc never mentions DNS. An exact search found no line with "DNS". **[I]** Once egress is denied, name lookups will likely fail until you explicitly allow traffic to the cluster DNS service.
- **CNI [P]:** policies only work with a network plugin that supports them. Without one, a NetworkPolicy has no effect (`network-policies.md:45-49`).

### 8. Secrets

base64 is not protection. Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and so can anyone allowed to create Pods, or Deployments, in the namespace.

Required steps (`concepts/configuration/secret.md:1-53`) **[G/P]**:
- enable encryption at rest;
- grant least-privilege RBAC on Secrets;
- restrict Secret access to specific containers;
- consider an external secret store.

**Why Pod-creation rights matter:** permission to create workloads gives implicit access to Secrets, ConfigMaps and PVs, and to any ServiceAccount's permissions. Boundaries inside a namespace are weak (`concepts/security/rbac-good-practices.md:100-120`).

**[I]** Keeping base64 Secrets in Git exposes them to everyone with repository access. Remove them from Git.

### 9. Storage reclaim policy

- **Defaults:** dynamically provisioned PVs take the StorageClass's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`; `reference/kubernetes-api/config-and-storage-resources/persistent-volume-v1.md:83-120`).
- **Existing PVs:** the docs say that otherwise "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`). **[I]** So changing the class does not change PVs that already exist; patch each one.
- **Retain:** after the PVC is deleted, the PV stays as "Released" with its data intact, and cleanup is manual (`persistent-volumes.md:185-200`).
- **Delete:** removes both the PV and the backing storage asset (`persistent-volumes.md:201-210`).
- **StatefulSet behaviour:** deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:47-64`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default Retain) only applies to deletion or scale-down, not to Pod replacement after a node failure (`statefulset.md:387-436`).
- **The real trigger:** deleting a PVC is what fires the PV's reclaim policy. **[I]** With Delete in place, that destroys the data.

### 10. Prioritized rollout and validation checklist

1. **[P]** Confirm the CNI enforces NetworkPolicy, encryption at rest is enabled, and Metrics Server is running.
2. Move Secrets out of Git and tighten RBAC on Secrets and on Pod creation.
3. Use Retain for database storage. Patch existing PVs and verify the change with `kubectl describe pv`.
4. Set CPU and memory requests on every container, and a memory limit.
5. Add a startupProbe sized to the worst-case startup, plus readiness and liveness probes.
6. Set the rollout to `maxUnavailable: 0, maxSurge: 1`. Keep minAvailable: 5 and add `AlwaysAllow`.
7. Add zone spread constraints and confirm there is enough capacity per zone.
8. Size `terminationGracePeriodSeconds` to cover preStop plus the longest request.
9. Apply default-deny, then the allow rules, including DNS; test both ends of each connection.
10. Rehearse: a drain, a node kill, a zone cordon, a rollout and an HPA load test.

**Limits these docs don't guarantee, which need application or cluster validation [N]:**
- Actual worst-case startup and request duration; whether 30 s, or a larger value, finishes requests.
- Whether spare zone capacity can hold 6 or more Pods when a zone is lost; topology spread does not rebalance.
- How quickly load balancers or proxies stop sending traffic to terminating endpoints.
- DNS egress needs, since the policy docs are silent.
- Behaviour of the specific CNI and storage provisioner.
- Database failover and consistency. Kubernetes keeps the volume, not data integrity.