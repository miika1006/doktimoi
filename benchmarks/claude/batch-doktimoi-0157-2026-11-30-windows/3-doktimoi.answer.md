Evidence gathered; writing the memo now.

# Decision Memo: API Deployment Production Review (Kubernetes v1.32)

**Verdict:** Do not approve the design as written. The rollout setting `maxUnavailable: 2` conflicts with the PDB. The other gaps are networking, Secrets handling, termination timing and the storage reclaim policy. All paths below are relative to `docs/`.

**Labels used:** **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs.

---

### 1. Does the PDB guarantee five available replicas?

No, it does not in any of the three cases.

- **Node failure:** This is an involuntary disruption (`concepts/workloads/pods/disruptions.md:21-65`). PDBs cannot prevent involuntary disruptions, although those disruptions count against the budget **[G]** (`disruptions.md:92-131`). One failed node can take several replicas below 5.
- **Node drain:** `kubectl drain` uses the Eviction API. The API rejects an eviction that would break the budget, and drain keeps retrying until a timeout (`disruptions.md:92-131`) **[G]**. With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time. This holds only if the tool actually calls the Eviction API. Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:21-65`). By default, drain also waits for unhealthy Pods to become healthy. The docs recommend the `AlwaysAllow` unhealthy-pod eviction policy (`disruptions.md:92-145`) **[C]**.
- **Rolling update:** Pods taken down by a rollout count against the budget, but Deployments are not limited by PDBs (`disruptions.md:92-145`) **[G]**. With `maxUnavailable: 2`, availability can drop to 4 of 6 during a rollout (`concepts/workloads/controllers/deployment.md:1189-1199`). Any drain that happens at the same time is then blocked.

**Recommendation [C]:** Use `maxUnavailable: 0` with `maxSurge: 1` (or 2). Both fields cannot be 0 at once, and the surge value rounds up (`deployment.md:1189-1199`, `deployment.md:1201-1310`). The PDB computes the intended count from `.spec.replicas` (`disruptions.md:92-131`). Because the HPA changes that value, an absolute `minAvailable: 5` can block drains entirely when the HPA scales down to 5 replicas. The docs do not establish whether a percentage fits better **[N]**.

### 2. How should replicas be spread across zones?

Use `topologySpreadConstraints` with `topologyKey: topology.kubernetes.io/zone` (or your zone label) and `maxSkew: 1` (`concepts/scheduling-eviction/topology-spread-constraints.md:76-126`).

- **maxSkew:** With `DoNotSchedule`, this is the largest allowed difference between a domain's count of matching Pods and the global minimum.
- **DoNotSchedule** (the default): the scheduler refuses to place a Pod that would break the limit.
- **ScheduleAnyway:** the scheduler only prefers nodes that reduce the skew. That preference is weighed together with other scheduling priorities (`topology-spread-constraints.md:335-354`).

**If a zone becomes unavailable:**
- With `DoNotSchedule`, replacement Pods can stay Pending because the other zones would exceed the skew limit.
- With `ScheduleAnyway`, the Pods get placed but unevenly.
- The scheduler only knows the zones that currently have nodes. A node pool scaled to zero is not counted as a domain (`topology-spread-constraints.md:605-623`) **[G]**.
- Scaling down does not keep the spread balanced (same lines).
- `minDomains` works only with `DoNotSchedule` (`topology-spread-constraints.md:76-126`). The default `nodeTaintsPolicy` is `Ignore` (`topology-spread-constraints.md:167-194`).

**Recommendation [C]:** `DoNotSchedule` with `maxSkew: 1`. Accept that new Pods may stay Pending during a zone outage, or choose `ScheduleAnyway` if keeping capacity matters more than balance.

### 3. Which probes fit slow startup?

- **Startup probe:** While a startup probe is defined, all other probes are disabled until it succeeds. If it fails, the kubelet kills the container and the restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:474-500`) **[G]**. Size `failureThreshold × periodSeconds` to cover the worst-case startup time. For example, 30 × 10 gives 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **Liveness probe:** A failure restarts the container (`pod-lifecycle.md:474-500`). It starts only after the startup probe has succeeded.
- **Readiness probe:** A failure removes the Pod's IP from Service endpoints. Traffic stops, but the container is not restarted. Readiness is `Failure` before the initial delay (same lines).

**Recommendation:** Use all three probes. Keep liveness checking only that the process is alive, so that a slow database does not cause restarts. The docs do not establish the actual startup time for this application; measure it **[N]**.

### 4. Termination order, and is 30 seconds enough?

1. The Pod is marked Terminating, and the grace-period clock starts **before** `preStop` runs (`reference/kubernetes-api/workload-resources/pod-v1.md:992-1012`).
2. `preStop` runs. If it is still running when the grace period expires, the kubelet grants a one-off 2-second extension (`pod-lifecycle.md:580-610`).
3. The container runtime sends SIGTERM to PID 1 in each container, in arbitrary order (same lines).
4. When the grace period expires, any remaining processes get SIGKILL (`pod-lifecycle.md:636-645`).

**Service endpoints:** In parallel with the steps above, the endpoint stays in the EndpointSlice with `ready: false`. Load balancers stop sending it regular traffic, and `serving` still reports actual readiness (`pod-lifecycle.md:612-634`, `concepts/services-networking/endpoint-slices.md:100-117`).

**Answer:** No, 30 seconds is not guaranteed to finish requests. The `preStop` time comes out of the same 30 seconds. The docs require raising `terminationGracePeriodSeconds` if `preStop` needs longer (`pod-lifecycle.md:580-610`). Evictions also honor this setting (`disruptions.md:92-145`). How long requests actually take is **[N]**.

### 5. CPU and memory requests and limits

- **CPU limits** are enforced by throttling. **Memory limits** are enforced reactively by OOM kills (`concepts/configuration/manage-resources-containers.md:27-67`) **[G]**.
- If only a limit is set, it is copied as the request (same lines).
- CPU limits can have unintended effects on autoscaling. A memory limit above the request can expose the node to OOM issues (`concepts/security/security-checklist.md:138-152`).
- **HPA:** Utilization is calculated as a percentage of the request. If any container lacks a CPU request, utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-121`) **[G]**.

**Recommendation [C]:** Set CPU requests on every container, set memory request equal to limit, and use CPU limits cautiously.

### 6. How HPA handles missing metrics and not-yet-ready Pods

- Pods with missing metrics, and Pods that are not ready (on CPU), are first set aside (`horizontal-pod-autoscale.md:129-165`).
- In the recompute, missing Pods are assumed to use 100% of the target on scale-down and 0% on scale-up. Not-yet-ready Pods are assumed to use 0%, which dampens scale-up. If the recomputed ratio reverses direction or falls within tolerance, nothing happens (`horizontal-pod-autoscale.md:167-202`).
- The defaults are a 30 s initial-readiness delay and a 5-minute CPU initialization period (same lines). The tolerance is 0.1 (`horizontal-pod-autoscale.md:129-165`).
- The default scale-down stabilization window is 300 s. Scale-up has no window and is capped at max(100%, 4 Pods) per 15 s (`horizontal-pod-autoscale.md:455-486`).

Because of all this, the actual scaling can differ from the raw ratio. This matters for a slow-starting app, where new Pods stay not-ready for a while.

### 7. Least-privilege networking

- **Isolation:** A Pod becomes isolated for ingress or egress when any policy that selects it lists that direction in `policyTypes`. Policies are additive (a union), so their order does not matter (`concepts/services-networking/network-policies.md:51-81`).
- **Both ends:** A connection needs the source's egress **and** the destination's ingress to allow it (same lines).
- **Plan:**
  1. Apply a default-deny policy for ingress and egress (`network-policies.md:254-262`, `234-242`).
  2. Allow ingress from the client namespaces.
  3. Allow egress to the database's port.
  4. Allow egress to DNS. The docs I retrieved do not show a DNS example, so DNS egress must be added explicitly and tested **[N]**.
- **[P]** The network plugin must support NetworkPolicy, otherwise policies have no effect (`network-policies.md:45-49`). Support for `endPort` also depends on the CNI (`network-policies.md:281-307`).

### 8. Is base64 enough for Secrets?

No. The docs say Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and so can anyone who can create Pods or Deployments in the namespace (`concepts/configuration/secret.md:1-53`). The `data` field is simply base64-encoded input (`secret.md:448-463`).

The docs require these steps (`secret.md:1-53`):
- encryption at rest;
- least-privilege RBAC;
- restricting Secret access to specific containers;
- considering external Secret stores.

**RBAC details:**
- `get`, `list` and `watch` all reveal Secret contents (`concepts/security/rbac-good-practices.md:93-98`, `reference/access-authn-authz/authorization.md:79-106`).
- Permission to create workloads implicitly grants access to the namespace's Secrets and service accounts (`rbac-good-practices.md:100-120`).
- With a static key, encryption at rest only moderately improves security. KMS is preferred (`tasks/administer-cluster/encrypt-data.md:347-404`).

**Recommendation:** Remove the Secrets from Git. The docs do not cover Git hygiene beyond this **[N]**.

### 9. StorageClass reclaim policy and existing PVs

- **[G]** Dynamically provisioned PVs take the class's `reclaimPolicy` when they are created. The default is `Delete` (`concepts/storage/storage-classes.md:126-135`).
- To change an existing PV, you must edit or patch the PV itself (`concepts/storage/persistent-volumes.md:201-210`). The docs I retrieved do not explicitly say what happens to existing PVs when the class is edited **[N]**. Treat it as no change and patch the PVs.
- **Retain:** After the PVC is deleted, the PV becomes "Released" and the data stays. An administrator reclaims it manually (`persistent-volumes.md:185-199`).
- **Delete:** Removes both the PV and the external storage asset (`persistent-volumes.md:201-210`).
- **PVC vs StatefulSet deletion:**
  - Deleting a PVC triggers the reclaim policy.
  - Deleting or scaling down a StatefulSet keeps its PVCs by default (`Retain`). `whenDeleted` and `whenScaled` can be set to `Delete`. These policies do not apply when a Pod is replaced after node failure (`concepts/workloads/controllers/statefulset.md:387-436`, `reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-157`).
  - **[P]** These policies require the `StatefulSetAutoDeletePVC` feature gate (`statefulset.md:387-436`).

**Recommendation:** Set `Retain` for database volumes.

### 10. Prioritized rollout and validation checklist

1. Enable encryption at rest (KMS preferred), move Secrets out of Git, and tighten RBAC, including who can create Pods (Q8).
2. Set the database storage class to `Retain` and patch existing PVs (Q9).
3. Change the rollout to `maxUnavailable: 0` with `maxSurge: 1–2`. Review the PDB against the HPA's minimum replica count, and set `AlwaysAllow` (Q1).
4. Add startup, readiness and liveness probes (Q3).
5. Set CPU requests on all containers and memory request equal to limit (Q5–6).
6. Add zone spread constraints (Q2).
7. Raise the grace period and add `preStop` (Q4).
8. Confirm the CNI supports NetworkPolicy, then apply default-deny plus allow rules for clients, the database and DNS (Q7).
9. Test: a drain, a rollout during a drain, simulated loss of one zone, an HPA load test, and Pod termination while long requests are in flight.

**Limits these documents do not guarantee (still need validation):**
- Whether the actual request duration fits within the grace period (Q4).
- Whether pending Pods get capacity during a zone outage, or whether the autoscaler knows about the empty zones (Q2).
- Whether the CNI enforces policies and whether DNS egress works (Q7).
- How long the application actually takes to start (Q3).
- Whether the database can handle client churn during termination and rollouts. The docs do not cover this **[N]**.
- Whether every disruption tool actually uses the Eviction API (Q1).