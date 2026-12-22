I have the evidence I need, so I'm writing the memo now.

# Decision memo: API Deployment production design review (Kubernetes v1.32 docs)

**Verdict:** Do not approve as proposed. Four parts conflict with what the docs say: `maxUnavailable: 2` against `minAvailable: 5`, default-allow networking, Secrets kept only as base64 in Git, and leaving the default `Delete` reclaim policy on database storage. Several other parts depend on prerequisites the docs don't promise.

Each point below is labelled **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, or **[N]** not established by the docs. Paths are relative to `docs/`.

### 1. PDB guarantees
- **Node failure: no guarantee.** [G] Hardware failure, a VM disappearing, a kernel panic, a network partition and node-pressure eviction are all involuntary disruptions (`concepts/workloads/pods/disruptions.md:23-36`). PDBs cannot prevent these, although they count against the budget (`disruptions.md:130-131`).
- **Node drain: limited.** [G] `kubectl drain` uses the Eviction API, which may reject a request and retry until a timeout (`disruptions.md:107-116`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time (`disruptions.md:118-121`). [P] This only works if tools call the Eviction API. Deleting Pods or Deployments directly bypasses PDBs (`disruptions.md:62-65`).
- **Rolling update: not limited by the PDB.** [G] Pods taken down by a rolling update count against the budget, but Deployments are not limited by PDBs during the update (`disruptions.md:133-136`). So `maxUnavailable: 2` can drop availability to 4. It also uses up the budget, which blocks drains while the rollout runs.
- **Recommendation:** [C] set `maxUnavailable: 0` and `maxSurge: 1`, or `maxUnavailable: 1`. Both are valid as long as the two fields are not both 0 (`concepts/workloads/controllers/deployment.md:1191-1210`). Don't set `minAvailable` to 6: zero voluntary evictions means a drain never completes (`tasks/run-application/configure-pdb.md:157-161`).

### 2. Zone spreading
- [C] Use `topologyKey: topology.kubernetes.io/zone` (or whatever zone label your nodes carry). Nodes with the same key and value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`).
- [G] Use `maxSkew: 1` with `DoNotSchedule`. Under `DoNotSchedule`, `maxSkew` is the maximum allowed difference from the global minimum. `DoNotSchedule` is the default and refuses placement that would break that limit. `ScheduleAnyway` still schedules the Pod and only prefers lower skew (`topology-spread-constraints.md:83-93, 124-126`). That preference is weighed together with other scoring (`topology-spread-constraints.md:350-354`).
- **If a zone is unavailable:** with `DoNotSchedule`, replacement Pods may stay Pending rather than pile into the remaining zones. `ScheduleAnyway` keeps capacity but gives up balance. Setting `minDomains` treats the global minimum as 0 when fewer domains are eligible (`topology-spread-constraints.md:95-116`).
- [N] The docs don't guarantee the spread stays balanced after Pods are removed. The scheduler only knows about zones that currently have nodes (`topology-spread-constraints.md:607-623`).
- **Recommendation:** use `DoNotSchedule` plus spare capacity in each zone. Test a zone loss before relying on it.

### 3. Probes for slow startup
- [G] A startup probe disables the other probes until it succeeds. If it fails, the container is killed and its restart policy applies. A failing liveness probe also restarts the container. A failing readiness probe removes the Pod's IP from Service endpoints, so traffic stops but the container is not restarted (`concepts/workloads/pods/pod-lifecycle.md:474-496`).
- [C] Set the startup probe's `failureThreshold × periodSeconds` to cover the worst-case startup time, for example 30×10s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-340`).
- [C] Give liveness a higher `failureThreshold` than readiness. Then a struggling Pod is marked not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).
- [N] The right thresholds depend on how this application behaves, which the docs can't tell you.

### 4. Termination
- [G] When a Pod is deleted:
  1. The `preStop` hook runs. If it is still running when the grace period ends, the kubelet adds a one-time 2-second extension (`pod-lifecycle.md:586-601`).
  2. SIGTERM is sent. If the image defines a different `STOPSIGNAL`, many runtimes send that instead (`pod-lifecycle.md:571-575`).
  3. When the grace period expires, remaining processes get SIGKILL (`pod-lifecycle.md:636-640`).
- [G] While the kubelet shuts the Pod down, the control plane starts removing it from the Service. Its endpoints stay in the EndpointSlice marked terminating with `ready=false`, and `serving` shows whether it is still actually ready (`pod-lifecycle.md:614-630`; `concepts/services-networking/endpoint-slices.md:104-108`).
- [G] The grace period clock runs during `preStop`. If `preStop` needs more than the default 30 seconds, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:598-601`).
- **Is 30 seconds enough?** Not guaranteed. The application has long requests, so 30 seconds is only a default, not a promise that requests finish. [C] Set the grace period to longer than the longest request plus the `preStop` delay. [N] How quickly load balancers stop sending traffic is not established.

### 5. Resources
- [G] CPU limits are enforced by throttling. Memory limits are enforced reactively by OOM kills, which happen only under memory pressure (`concepts/configuration/manage-resources-containers.md:36-54`).
- [G] Containers may use more than their request if the node has spare capacity (`manage-resources-containers.md:29-34`).
- [G] HPA utilization is a percentage of the container's request. If any container lacks a request for that resource, CPU utilization isn't defined and HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-103`).
- [C] Set CPU and memory requests on every container, including sidecars. Set a memory limit. Treat a CPU limit as a deliberate trade-off: throttling can slow long requests and probe responses (inference).

### 6. HPA behaviour
- [P] Resource metrics come from `metrics.k8s.io`, usually Metrics Server, which has to be installed separately (`horizontal-pod-autoscale.md:113-118`).
- [G] Pods without metrics are set aside. When the average is recomputed, they count as 100% of target for scale-down and 0% for scale-up. Not-yet-ready Pods count as 0%, which dampens scale-up. Pods being deleted are ignored (`horizontal-pod-autoscale.md:153-197`).
- [G] Slow-starting Pods matter here because of two windows: the initial readiness delay (default 30s) and the CPU initialization period (default 5 minutes) (`horizontal-pod-autoscale.md:167-180`).
- [G] Scaling can differ from the raw ratio for three reasons. A ratio within the 0.1 tolerance does nothing. If the adjusted ratio reverses direction, nothing happens. The status still reports the original, unadjusted utilization (`horizontal-pod-autoscale.md:146-149, 193-202`).
- [G] The default scale-down stabilization window is 300 seconds. Scale-up has no window and can add up to 100% or 4 Pods every 15 seconds (`horizontal-pod-autoscale.md:461-486`).
- [C] Set HPA `minReplicas` to at least 6 so the PDB and zone spread still make sense.

### 7. Network least privilege
- [P] NetworkPolicy only works if the network plugin supports it. Without one, the policy objects have no effect (`concepts/services-networking/network-policies.md:47-49`; `concepts/security/security-checklist.md:54-56`).
- [G] Pods are non-isolated by default. A policy that selects a Pod with `Egress` in `policyTypes` isolates it, and reply traffic is allowed (`network-policies.md:59-65`). Policies are additive: the result is the union, and order doesn't matter (`network-policies.md:75-77`). A connection needs both the source's egress and the destination's ingress to allow it (`network-policies.md:79-81`).
- [C] Start with namespace default-deny for both ingress and egress (`network-policies.md:256-262`). Then allow:
  - ingress to the API from its Service clients and load balancer,
  - egress from the API to the database port,
  - ingress on the database side.
- An "allow all egress" policy defeats egress isolation (`network-policies.md:246-252`).
- **DNS:** [N] the passages I retrieved contain no DNS-specific rule. Inference: once egress is default-deny, the API needs an explicit egress allow to the cluster DNS Pods. Validate this.

### 8. Secrets
- **Base64 is not protection.** [G] Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. Anyone who can create a Pod, or a Deployment, in the namespace can read any Secret there. The first recommended step is encryption at rest (`concepts/configuration/secret.md:35-44`).
- [C] Turn on encryption at rest (`tasks/administer-cluster/encrypt-data.md:19`). Before removing the `identity` fallback, confirm every Secret has actually been encrypted (`encrypt-data.md:619-634`).
- [C] Restrict `get`, `list` and `watch` on Secrets. `list` and `watch` also reveal Secret contents (`concepts/security/rbac-good-practices.md:95-98`).
- [G] Permission to create workloads indirectly grants the Secrets, PVs and ServiceAccounts in that namespace. Boundaries inside a namespace are weak (`rbac-good-practices.md:102-120`).
- [C] Keep plaintext-equivalent Secrets out of Git. Consider an external secret store (`secret.md:48`).

### 9. Storage reclaim
- [G] Dynamically provisioned PVs take their reclaim policy from the StorageClass, and the default is `Delete` (`concepts/storage/storage-classes.md:128-133`). Otherwise the PV itself must be edited or patched after it is created (`concepts/storage/persistent-volumes.md:203-210`).
- **Changing the StorageClass policy:** inference from those passages — it does not rewrite existing PVs. Patch each existing PV directly. [N] The retrieved passages don't say this explicitly.
- **Retain vs Delete:**
  - [G] With `Retain`, deleting the PVC leaves the PV "released". Reclaiming it is manual, and the storage asset survives even if the PV is deleted (`persistent-volumes.md:186-200`).
  - [G] With `Delete`, both the PV and the external storage asset are removed (`persistent-volumes.md:203-206`).
- **PVC deletion vs StatefulSet deletion/scaling:**
  - [G] Deleting or scaling down a StatefulSet does not delete its volumes. Deleting the PVCs may delete the volumes, depending on the reclaim policy (`tutorials/stateful-application/cassandra.md:241-247`; `tasks/run-application/run-replicated-stateful-application.md:457-463`).
  - [P] `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`) requires the `StatefulSetAutoDeletePVC` feature gate on both the API server and the controller manager (`concepts/workloads/controllers/statefulset.md:391-404`).
- [C] Use `Retain` for database data.

### 10. Prioritized rollout and validation checklist
1. **Secrets:** enable encryption at rest and verify it, remove Secrets from Git, and tighten RBAC, including who can create workloads. (Q8)
2. **Storage:** patch existing database PVs to `Retain`, and use a `Retain` StorageClass for new ones. (Q9)
3. **Networking:** confirm the CNI enforces NetworkPolicy, then apply default-deny plus the specific allows, including DNS. (Q7)
4. **Rollout and PDB:** set `maxUnavailable: 0`/`maxSurge: 1` (or 1/1), keep the PDB at `minAvailable: 5`, and only drain nodes through the Eviction API. (Q1)
5. **Probes and shutdown:** add startup, readiness and liveness probes, a `preStop` delay, and a grace period longer than the longest request. (Q3–4)
6. **Resources and HPA:** set requests on all containers, install Metrics Server, and set HPA `minReplicas` to 6 or more. (Q5–6)
7. **Zone spread:** apply `maxSkew: 1` with `DoNotSchedule` and keep spare capacity in each zone. (Q2)

**Limits that still need application or cluster validation:**
- **Node, zone or hypervisor failure:** this can drop availability below 5, because PDBs don't prevent involuntary disruptions (`disruptions.md:130-131`).
- **Whether requests actually drain in time:** the grace period, load-balancer propagation and client retry behaviour are not established (`pod-lifecycle.md:614-630`).
- **Whether the CNI enforces policy, and the DNS egress rule:** both need cluster testing (`network-policies.md:47-49`).
- **Whether spread holds and Pods can be rescheduled after a zone loss or scale-down** (`topology-spread-constraints.md:607-623`).
- **The database's own consistency and failover:** none of these documents address it.