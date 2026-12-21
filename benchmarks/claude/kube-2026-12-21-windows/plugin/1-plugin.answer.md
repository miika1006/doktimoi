# Decision memo: Kubernetes v1.32 review of the API production design

**Scope and method.** This review uses only the local v1.32 corpus under `docs/`. Each claim cites `path:lines`. Labels: **[G]** documented guarantee or behaviour; **[C]** configuration choice; **[P]** prerequisite; **[N]** something the docs do not establish. Unlabelled conclusions are my inferences.

**Verdict:** Do not approve the design as written. The PDB and rollout settings conflict, networking and Secrets fail least privilege, and the 30-second grace period is not shown to be enough for long requests.

---

### 1. Does the PDB keep five replicas available?

No, not in all three cases.

- **Node failure:** **[G]** PDBs cannot prevent involuntary disruptions such as hardware failure, but those disruptions still count against the budget (`concepts/workloads/pods/disruptions.md:21-34`, `:130-131`). If a node fails, the PDB does not keep five Pods available.
- **Node drain:** **[G]** `kubectl drain` uses the Eviction API, which respects the PDB. Rejected evictions are retried until a timeout (`disruptions.md:108-115`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time (`disruptions.md:116-119`). If one Pod is already down, for example after a node failure, the budget is used up and drains stall. Requiring zero voluntary evictions makes a drain never complete (`tasks/run-application/configure-pdb.md:157-161`).
- **Rolling update:** **[G]** Deployments are not limited by PDBs during rolling upgrades. The rollout's own strategy settings control that (`disruptions.md:133-136`). With `maxUnavailable: 2`, the Deployment can drop to 4 available Pods (`concepts/workloads/controllers/deployment.md:1191-1199`). This directly conflicts with the intent of `minAvailable: 5`.

**Recommendation [C]:** Use `maxUnavailable: 0` and `maxSurge: 1` or more. This is allowed as long as `maxSurge` is not 0 (`deployment.md:1203-1206`). New Pods must become ready before old ones are removed. The PDB's "intended" count comes from `.spec.replicas` (`disruptions.md:124-126`). Because the HPA changes that count, a fixed `minAvailable: 5` will tighten or relax as the replica count moves (inference).

### 2. Zone spreading

**[C]** Set `topologyKey` to the zone node label, `maxSkew: 1`, and a `labelSelector` that matches the API Pods. This gives 2/2/2 across the zones.

- **`topologyKey` [G]:** Nodes that share the same value for this label form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:118-123`).
- **`maxSkew` [G]:** With `DoNotSchedule`, it is the largest allowed difference between a domain's count and the global minimum (`:83-93`).
- **`DoNotSchedule` vs `ScheduleAnyway` [G]:** `DoNotSchedule` is the default and refuses placement that would break the constraint. `ScheduleAnyway` still schedules the Pod but prefers placements that reduce skew (`:125-126`). That preference is weighed together with other scheduling priorities (`:350-354`).

**Zone unavailable [N]:** The docs do not describe this exact case.
- They do state that constraints are not guaranteed to stay satisfied after Pods are removed (`:608-612`).
- They also state that domains are discovered only from existing nodes, so a zone scaled to zero nodes is not considered (`:617-627`).
- Inference: with `DoNotSchedule`, replacement Pods may stay Pending instead of piling into the surviving zones. With `ScheduleAnyway`, capacity is restored but spread is lost. Choose deliberately, and test this case.

### 3. Probes for slow startup

- **Startup probe [C]:** Use the same check as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-340`).
- **[G]** All other probes are disabled until the startup probe succeeds. If the startup probe fails, the container is killed (`concepts/workloads/pods/pod-lifecycle.md:492-497`). Liveness and readiness delays start counting only after startup succeeds (`configure-liveness-readiness-startup-probes.md:398-402`).
- **Traffic stops [G]** when readiness fails: the Pod's IP is removed from all matching Services' endpoints. Readiness starts as `Failure` before its initial delay (`pod-lifecycle.md:485-490`).
- **Restart [G]** happens when liveness fails, subject to the restart policy (`pod-lifecycle.md:479-483`).
- **[C]** Give liveness a higher `failureThreshold` than readiness, so a Pod is not-ready for a while before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`). Using both probes gives traffic gating plus restarts (`:386-388`).

### 4. Termination order

**[G]** The order on deletion (`pod-lifecycle.md:559-640`) is:
1. The Pod is marked Terminating, and the grace-period clock starts.
2. The `preStop` hook runs, inside the same grace period. If it overruns, there is a one-off 2-second extension (`:591-600`).
3. TERM is sent to each container's process 1, in arbitrary order between containers (`:602-608`).
4. At the same time, the endpoint is kept in EndpointSlices but marked terminating, with `ready=false`, so load balancers stop sending regular traffic. `serving` reports the actual readiness for draining (`:610-631`; `concepts/services-networking/endpoint-slices.md:102-117`).
5. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:635-640`).

**Is 30 seconds enough? [N]:** Nothing guarantees it. 30 seconds is only the default. If `preStop` needs longer, you must raise `terminationGracePeriodSeconds` (`:591-600`). Measure the longest request and set the grace period to at least `preStop` time plus drain time.

### 5. Resources

- **CPU vs memory limits [G]:** A Pod may use more than its request if the node has spare capacity (`concepts/configuration/manage-resources-containers.md:27-34`). CPU limits are enforced by throttling and are a hard limit (`:36-46`). Memory limits are enforced reactively by OOM kills, only under memory pressure (`:48-54`).
- **HPA impact [G]:** If any container lacks a CPU request, Pod CPU utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-103`).
- **[C]** Set CPU requests on every container.
- Inference: a tight CPU limit may stretch the already slow startup.

### 6. HPA behaviour

**[G]** (`horizontal-pod-autoscale.md:183-202`):
- **Missing metrics** are assumed to be 100% of the target on scale-down and 0% on scale-up.
- **Not-yet-ready Pods** are assumed to be 0% on scale-up.
- If the recalculated ratio reverses direction or falls within the tolerance, no scaling happens.
- Status still shows the original, uncorrected utilization.

**Default scale-down stabilization is 300 seconds [G]** (`:461-486`). Scale-up has no window and is limited to 100% or 4 Pods per 15 seconds, whichever is larger.

So scaling can differ from the raw ratio because of these conservative assumptions, the tolerance, the stabilization window and the rate policies. Slow startup keeps new Pods not-ready longer, which damps scale-up further (inference).

### 7. Least-privilege networking

- **Prerequisite [P]:** The network plugin must support NetworkPolicy. Otherwise policies have no effect (`concepts/services-networking/network-policies.md:47-49`).
- **Isolation [G]:** Pods are non-isolated by default. A Pod becomes isolated for a direction once any policy selects it with that `policyType`. Allowed rules combine additively, and replies are implicitly allowed (`:59-73`).
- **Both ends [G]:** A connection needs the source's egress and the destination's ingress to allow it (`:79-81`).
- **Plan [C]:**
  - Default-deny ingress and egress.
  - Allow ingress to the API from the load balancer and other clients.
  - Allow API egress to the database port.
  - Allow database ingress from the API.
- **`ipBlock` [G]:** Use it for external CIDRs only. Whether packet rewriting happens before or after policy processing depends on the plugin (`:192-199`).
- **DNS [N]:** The retrieved docs do not give a DNS-specific rule. Inference: once egress is isolated, name resolution needs an explicit egress allow to the cluster DNS Pods on port 53, TCP and UDP. Validate this.

### 8. Secrets

**base64 is not protection.**

- **[G]** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. Anyone who can create a Pod, or indirectly a Deployment, in the namespace can read every Secret in it (`concepts/configuration/secret.md:36-48`).
- **[G]** Creating workloads also implicitly grants the access of any ServiceAccount in the namespace. Namespace boundaries are weak (`concepts/security/rbac-good-practices.md:102-120`).
- **[C]** The required steps are:
  - Enable encryption at rest with `EncryptionConfiguration` (`tasks/administer-cluster/encrypt-data.md:677-709` shows the configuration's shape).
  - Give least-privilege RBAC on Secrets, including Pod and workload creation.
  - Restrict Secret access to specific containers.
  - Consider an external secret store (`secret.md:43-48`).
- Plain base64 Secrets in Git are exposed to anyone with repo access (inference; the docs do not cover Git).

### 9. Reclaim policy and storage

- **[G]** Dynamically provisioned PVs inherit the StorageClass `reclaimPolicy`, which defaults to `Delete`. Manually created PVs keep the policy they were given at creation (`concepts/storage/storage-classes.md:128-135`). The class's `reclaimPolicy` is used when a PV is provisioned (`:35-37`). To change an existing PV, edit or patch the PV itself (`concepts/storage/persistent-volumes.md:203-210`).
- **[N]** No sentence explicitly says "changing the class leaves existing PVs unchanged". That conclusion is inferred from the sources above.
- **Delete [G]:** Removes the PV and the external storage asset (`persistent-volumes.md:203-206`).
- **Retain [G]:** The PV becomes "released" and its data stays, but it cannot be re-bound until an administrator reclaims it manually (`:187-199`).
- **PVC deletion vs StatefulSet:** PVC deletion triggers the reclaim policy. Deleting or scaling a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). The optional `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`, default `Retain`) requires the `StatefulSetAutoDeletePVC` feature gate [P]. It applies only to deletion or scale-down, not to node-failure replacement (`statefulset.md:389-423`).
- **[C]** Use `Retain` for the database's storage.

### 10. Prioritized rollout and validation checklist

1. **Secrets:** Enable encryption at rest. Move secret material out of plain Git. Tighten RBAC, including who can create Pods or Deployments (Q8).
2. **Storage:** Set `Retain` on the database StorageClass and patch existing PVs. Confirm the StatefulSet PVC policy (Q9).
3. **Rollout:** Use `maxUnavailable: 0` and `maxSurge ≥ 1`. Revisit `minAvailable: 5` so drains are not blocked after one failure (Q1).
4. **Probes:** Add startup, readiness and liveness probes sized from measured startup time (Q3).
5. **Termination:** Add a `preStop` drain and set the grace period from measured request length. Test that terminating endpoints stop receiving traffic (Q4).
6. **Resources:** Set CPU requests on every container, and set memory limits. Load-test throttling and OOM behaviour (Q5).
7. **Autoscaling:** Configure the HPA behaviour. Test missing-metric and slow-readiness scenarios (Q6).
8. **Spreading:** Apply zone spread constraints. Run a zone-loss drill (Q2).
9. **Networking:** Confirm CNI support, then apply default-deny plus allow rules, including DNS and the database. Run connectivity tests (Q7).

**Limits the docs do not guarantee and that still need validation:**
- Whether 30 seconds, or any grace period, finishes the longest requests (Q4).
- Behaviour during an actual zone outage, and spread after scale-down (Q2).
- Whether the CNI enforces NetworkPolicy and how DNS egress behaves (Q7).
- Availability during node failures, which the PDB cannot prevent (Q1).
- OOM timing under real memory pressure (Q5).
- The HPA's actual reaction time, given the 300-second stabilization window (Q6).