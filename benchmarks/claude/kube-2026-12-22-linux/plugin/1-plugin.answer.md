# Decision memo: production review of the six-replica API Deployment (Kubernetes v1.32 docs)

**Verdict: do not approve as proposed.** Six parts of the design either conflict with each other or depend on things the documents do not guarantee: the PDB versus the rollout settings, the 30-second grace period, Secrets in Git, default-allow networking, the default `Delete` reclaim policy, and CPU HPA without requests. All paths below are under `docs/`. Each point is labelled **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, or **[N]** not established by these docs.

### 1. Does the PDB guarantee five replicas?
No, in all three cases.
- **Node failure (involuntary):** **[G]** "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:130-131`). Losing a node that hosts two Pods leaves four.
- **Node drain (voluntary):** **[G]** A PDB limits voluntary disruptions through the Eviction API, and `kubectl drain` retries rejected evictions until it succeeds or times out (`disruptions.md:99-116`). **[P]** This only protects you if tools use eviction rather than deleting Pods directly (`disruptions.md:107-109`). With `minAvailable: 5` of 6, only one Pod can be evicted at a time. If any Pod is already unready, the drain stalls. A budget of zero allowed evictions means a drain "never completes" (`tasks/run-application/configure-pdb.md:157-161`). **[C]** Consider `unhealthyPodEvictionPolicy: AlwaysAllow` so misbehaving Pods don't block drains (`disruptions.md:138-141`; `configure-pdb.md:244-278`).
- **Rolling update:** **[G]** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). `maxUnavailable: 2` lets availability drop to four (`concepts/workloads/controllers/deployment.md:1190-1201`).

**Recommendation [C]:** `maxUnavailable: 0` or `1`, with `maxSurge: 1` or more. `maxUnavailable` cannot be 0 when `maxSurge` is 0, and both default to 25% (`deployment.md:1192-1212`). `maxUnavailable: 0` with a surge keeps all six available during a rollout, provided there is spare capacity to schedule the surge Pods (spare capacity is **[N]**).

### 2. Zone spreading
**[C]** Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`. Nodes with the same label value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:112-117`).
- `maxSkew` is the largest allowed difference between a domain's matching Pods and the global minimum (`:83-91`).
- `DoNotSchedule` (the default) refuses to place a Pod that would break the constraint. `ScheduleAnyway` places it anyway but prefers nodes that reduce skew (`:120-122`), and that preference is weighed together with other scheduler priorities (`:350-354`).
- Without any configured constraint, the built-in default zone constraint is only `maxSkew: 5` with `ScheduleAnyway` (`:536-547`).

**Zone loss:** **[G]** Constraints are not guaranteed to hold once Pods are removed (`:607-610`). Zones are discovered from existing nodes, so a zone with no nodes is not considered (`:614-620`). **Inference:** with `DoNotSchedule`, replacement Pods may stay Pending if placing them in the two surviving zones would exceed the skew. With `ScheduleAnyway`, they would be placed unevenly instead. Choose deliberately; `minDomains` is available only with `DoNotSchedule` (`:95-111`).

### 3. Probes for slow startup
**[C]** Add a startup probe with `failureThreshold × periodSeconds` covering the worst-case startup (for example 30×10s), using the same endpoint as liveness (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-340`).
- **[G]** "All other probes are disabled if a startup probe is provided, until it succeeds." If the startup probe fails, the kubelet kills the container (`concepts/workloads/pods/pod-lifecycle.md:493-498`).
- **[G]** A failed readiness probe removes the Pod's IP from Service endpoints, so traffic stops. Readiness is `Failure` before the initial delay (`pod-lifecycle.md:485-490`).
- **[G]** A failed liveness probe causes a container kill and restart (`:480-484`).
- Give liveness a higher `failureThreshold` than readiness, so the Pod is marked not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).

### 4. Termination order; is 30 seconds enough?
**[G]** The sequence (`pod-lifecycle.md:583-640`) is:
1. The Pod is marked Terminating and the grace-period clock starts.
2. The `preStop` hook runs; its time counts against the grace period. If it is still running when the period expires, there is one 2-second extension.
3. SIGTERM goes to PID 1 in each container, in arbitrary order.
4. At the same time, the control plane evaluates removing the Pod from EndpointSlices. Terminating endpoints get `ready=false`, so load balancers drop them from regular traffic; the `serving` condition still reports actual readiness (`concepts/services-networking/endpoint-slices.md:102-117`).
5. When the grace period expires, SIGKILL is sent.

**30 seconds is not guaranteed** to finish long requests. The docs say that if `preStop` needs longer, "you must modify `terminationGracePeriodSeconds`" (`pod-lifecycle.md:599-602`). **[N]** Actual request duration and how fast endpoints propagate to clients must be measured.

### 5. Resources
- **[G]** A CPU limit is enforced by throttling. A memory limit is enforced reactively by an OOM kill, and only when the kernel detects memory pressure (`concepts/configuration/manage-resources-containers.md:43-54`).
- **[G]** HPA utilization is current usage divided by the Pod's *request*, and requests "should be specified" (`tasks/run-application/horizontal-pod-autoscale.md:257-275`). Without CPU requests, utilization-based HPA has no denominator. **[N]** The retrieved text does not state exactly how the controller behaves in that case, so test it.
- Usage is summed across all containers in the Pod, which can hide one hot container (`:277-281`).

**[C]** Set CPU and memory requests, and a memory limit. A CPU limit is a choice that trades throttling for isolation.

### 6. HPA behaviour
**[G]** (`horizontal-pod-autoscale.md:155-202`):
- Pods that are being deleted are ignored, and failed Pods are discarded.
- Pods with missing metrics, and CPU samples from not-yet-ready Pods, are set aside.
- Missing metrics are then counted as 100% of the target on scale-down and 0% on scale-up. Not-yet-ready Pods are counted as 0%.
- If the recomputed ratio reverses direction or falls within the 0.1 tolerance (`:149-151`), nothing happens.
- Readiness windows: `initial-readiness-delay` 30s and `cpu-initialization-period` 5 min (`:170-181`). This matters for slow starters.
- Default `scaleDown` stabilization is 300s. Scale-up has no window but is limited to the larger of 100% or 4 Pods per 15s (`:457-486`).

Final replica counts can therefore differ from the raw ratio.

### 7. Least-privilege networking
**[P]** Policies need a network plugin that implements them. Without one, a NetworkPolicy "will have no effect" (`concepts/services-networking/network-policies.md:47-49`). Even field support varies: `endPort` depends on the CNI (`:299-307`).

**[G]** How isolation works:
- Pods are non-isolated by default in both directions.
- A Pod becomes isolated for a direction when a policy listing that direction in `policyTypes` selects it.
- Allowed rules from all policies add together; policies do not conflict (`:51-75`).
- A connection needs both the source Pod's egress and the destination Pod's ingress to allow it (`:79-81`).

**[C]** Apply default-deny ingress and egress (`:256-262`), then allow:
- Service clients → API ingress
- API → database egress (and the database's own ingress)
- API → DNS egress

**[N]** The retrieved docs do not explicitly describe DNS under egress deny. Allowing DNS is an inference: default-deny egress blocks all outbound traffic, so name lookups would fail. Policy changes may not affect existing connections, depending on the implementation (`:466-472`).

### 8. Secrets
**base64 is not protection.** **[G]**
- Base64 values are "obscured but not secret" (`concepts/configuration/secret.md:305-307`).
- Secrets are stored unencrypted in etcd by default.
- Anyone with API access can read them.
- Anyone who can create a Pod, or indirectly a Deployment, in the namespace can read any Secret in it (`secret.md:35-40`).

**[C]** Take base64 Secrets out of Git. **[N]** The docs reviewed don't prescribe a Git workflow to replace it.

**[P]** Enable encryption at rest (`secret.md:44`; `tasks/administer-cluster/encrypt-data.md:574-577`). A locally managed key protects against etcd compromise but not host compromise (`encrypt-data.md:317-320`).

**[C]** Use namespace-scoped RoleBindings, no wildcards, and no `cluster-admin` (`concepts/security/rbac-good-practices.md:27-45`). Limit who can create Pods or workloads.

### 9. Storage reclaim
- **[G]** Dynamically provisioned PVs inherit the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`).
- **Changing the class does not reach existing PVs:** they "must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`).
- **`Delete`:** removes the PV and the external storage asset.
- **`Retain`:** after the PVC is deleted, the PV is "Released", keeps its data, and needs manual cleanup (`persistent-volumes.md:187-199`).
- **StatefulSets:** deleting or scaling down does not delete PVCs by default. `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) requires the `StatefulSetAutoDeletePVC` feature gate (`concepts/workloads/controllers/statefulset.md:389-424`).
- **PVC deletion is the risky step:** it may delete the volume, depending on the reclaim policy (`tutorials/stateful-application/cassandra.md:241-247`).

### 10. Prioritized checklist
1. Encrypt Secrets at rest, remove them from Git, and tighten RBAC, including Pod-creation rights (Q8).
2. Set PV reclaim to `Retain` on database volumes: patch existing PVs and update the class (Q9).
3. Set rollout to `maxSurge: 1`, `maxUnavailable: 0`; keep the PDB and test a drain with `AlwaysAllow` (Q1).
4. Add startup, readiness and liveness probes; check that the startup budget covers the worst case (Q3).
5. Add a `preStop` hook and raise `terminationGracePeriodSeconds` above the longest request; watch the `serving` condition (Q4).
6. Set requests and a memory limit, then load-test HPA (Q5–6).
7. Confirm the CNI enforces NetworkPolicy, then add default-deny plus allow rules including DNS (Q7).
8. Add a zone spread constraint and run a zone-loss drill (Q2).

**Limits that still need validation (not guaranteed by these docs):**
- Real request duration and endpoint propagation lag versus the grace period.
- Spare cluster capacity for surge Pods and for rescheduling after a zone loss.
- Whether the CNI actually enforces NetworkPolicy (and `endPort`), plus DNS reachability.
- How HPA behaves without CPU requests, and startup time versus the 5-minute CPU initialization period.
- That the storage provisioner supports `Delete`/`Retain`, and that the database's replication and quorum survive the loss of a zone.