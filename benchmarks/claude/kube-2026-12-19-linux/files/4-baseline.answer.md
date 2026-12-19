# Decision memo: six-replica API production design (Kubernetes v1.32 docs)

**Recommendation: do not approve the design as written.** Four parts are unsafe or self-contradictory:
- PDB `minAvailable: 5` together with rollout `maxUnavailable: 2`
- default-allow networking
- base64 Secrets committed to Git
- the default `Delete` reclaim policy for database storage

Paths below are relative to `docs/`. Each point is labelled **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, or **[N]** not established by these docs.

---

### 1. Does the PDB guarantee five replicas?
**No, in none of the three cases.**
- **Node failure:** this is an involuntary disruption. PDBs "cannot prevent" these, although they count against the budget **[G]** (`concepts/workloads/pods/disruptions.md:130-131`). A PDB "does not truly guarantee" the minimum. A node failure while you are already at the minimum takes you below it (`tasks/run-application/configure-pdb.md:148-155`). With two Pods per zone, losing a zone leaves 4.
- **Node drain:** `kubectl drain` uses the Eviction API, which respects PDBs. Rejected evictions are retried until a timeout (`disruptions.md:107-121`). With `minAvailable: 5`, evictions are allowed only while at least 5 healthy Pods remain (`configure-pdb.md:131-132`). So with 6 Pods, one eviction at a time is allowed **[G]**. Deleting Pods or Deployments directly bypasses PDBs (`disruptions.md:62-65`). The default `IfHealthyBudget` policy lets unhealthy Pods block drains, and `AlwaysAllow` is recommended (`disruptions.md:138-141`; `configure-pdb.md:254-272`) **[C]**.
- **Rolling update:** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). `maxUnavailable: 2` lets availability drop to 4 (`concepts/workloads/controllers/deployment.md:1191-1199`).

**Recommendation [C]:**
- `maxUnavailable: 0`, `maxSurge: 1`. `maxUnavailable` may be 0 only when `maxSurge` is not 0 (`deployment.md:1194, 1203-1206`).
- `minReadySeconds` so new Pods must stay ready before they count as available (`deployment.md:1325-1328`).
- `progressDeadlineSeconds` larger than the worst-case startup time (default 600; `deployment.md:1314-1321`).
- Surge needs spare cluster capacity **[P]**.

### 2. Spreading across zones
- `topologyKey: topology.kubernetes.io/zone`. Nodes with the same label value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122, 208-209`).
- `maxSkew: 1`. Under `DoNotSchedule`, maxSkew is the largest allowed difference from the global minimum. Under `ScheduleAnyway`, the scheduler only prefers lower skew (`:82-93`). `DoNotSchedule` (the default) refuses to place the Pod (`:124-126`).
- `minDomains: 3` (allowed only with `DoNotSchedule`) treats the global minimum as 0 when fewer than 3 domains are eligible (`:95-115`).
- **Trade-off:** if a zone is down, `DoNotSchedule` with `minDomains: 3` can leave replacement Pods Pending. `ScheduleAnyway` keeps capacity up but lets the spread become uneven. Domains are discovered only from existing nodes, so a node group scaled to zero is invisible (`:614-622`).
- Constraints are not re-enforced when Pods are removed. Scale-down can unbalance zones (`:607-608`) **[N: no guarantee of balance after scale-down]**.
- Use `matchLabelKeys: [pod-template-hash]` so the spread is calculated per revision (`:134-144`).

### 3. Probes for slow startup
- **startupProbe:** set `failureThreshold × periodSeconds` to cover the worst-case startup. The example 30×10 gives 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`). All other probes are disabled until it succeeds. If it fails, the container is killed and its restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:492-497`).
- **When the other probes begin:** liveness and readiness delays start only after the startup probe succeeds (`probes.md:398-402`).
- **When traffic stops:** when readiness fails, the Pod is removed from Service endpoints. The container is not restarted (`pod-lifecycle.md:485-490`; `probes.md:419-422`). Readiness runs for the whole lifecycle (`probes.md:361`).
- **When a container restarts:** when liveness fails `failureThreshold` times in a row (`probes.md:412-418`).
- Keep liveness checking only the process itself. Readiness can also check back-end dependencies (`pod-lifecycle.md:524-528`). The worst-case startup time must be measured **[N]**.

### 4. Termination order
1. The Pod is marked Terminating and the grace-period clock starts (`pod-lifecycle.md:584-589`).
2. `preStop` runs first. If it is still running when the grace period ends, there is one 2-second extension (`:591-601`). So `preStop` uses up the same budget.
3. Then SIGTERM is sent, possibly replaced by the image's STOPSIGNAL (`:572, 603-610`).
4. At the same time, the control plane starts taking the Pod out of EndpointSlices. Terminating endpoints stay listed with `ready: false` and a `serving` condition (`:612-631`).
5. When the grace period expires, SIGKILL is sent (`:636-639`).

**30 s is not guaranteed to finish requests [N].** It is only the default (`:594`). Set `terminationGracePeriodSeconds` to be at least the `preStop` time plus the longest request plus a margin **[C]**.

### 5. Resources
- **CPU limit:** a hard ceiling enforced by throttling. Containers are not killed for using too much CPU (`concepts/configuration/manage-resources-containers.md:43-46, 252-254, 275-276`).
- **Memory limit:** enforced reactively by OOM kill; a PID 1 kill restarts the container (`:48-53, 261-265`).
- **CPU request:** acts as a weighting when CPU is contended (`:255-257`).
- **HPA dependency:** utilization is measured as a percentage of the request. If any container lacks a CPU request, utilization is undefined and the HPA "will not take any action" (`tasks/run-application/horizontal-pod-autoscale.md:90-102`).
- **Action:** set CPU requests on every container (including sidecars) and set memory limits **[C]**.

### 6. HPA behaviour
- Pods being deleted are ignored and failed Pods are discarded (`horizontal-pod-autoscale.md:153-158`).
- Pods missing metrics are set aside. For CPU, so are not-yet-ready Pods, controlled by initial-readiness-delay (30 s) and cpu-initialization-period (5 min) (`:160-178`).
- The ratio is then recomputed conservatively. Missing Pods count as 100% on scale-down and 0% on scale-up. Not-yet-ready Pods count as 0% on scale-up (`:183-191`).
- Scaling is skipped if the result reverses direction or falls inside the 0.1 tolerance (`:145-147, 193-197`).
- Downscale uses the highest recommendation within a 5-minute window (`:213-218`; `:480-483`). Scale-up has no window by default (`:484-486`).
- **Why results differ from the raw ratio:** the reported utilization is the unadjusted value (`:199-202`).
- Slow startup means new Pods are held out of the calculation. Fixed `minAvailable: 5` combined with an HPA minimum below 6 blocks all drains (`configure-pdb.md:157-161`). Set HPA `minReplicas ≥ 6` **[C]**.

### 7. Least-privilege networking
- **[P]** A NetworkPolicy-capable network plugin (CNI) is required. Without it, policies "have no effect" (`concepts/services-networking/network-policies.md:16, 47-49`).
- **Isolation:** a Pod is isolated per direction only when a policy selecting it lists that `policyType`. Reply traffic is allowed implicitly (`:59-73`).
- **Additive:** policies are unions, and order does not matter (`:75-77`).
- **Both ends:** a connection needs egress allowed at the source and ingress allowed at the destination (`:79-81`).

**Plan [C]:**
- Default deny for ingress and egress (`:254-259`).
- Allow ingress from the front end or ingress controller to the API port.
- Allow egress from the API to the database. The database namespace must also allow ingress from the API.
- Allow egress to cluster DNS. Pods resolve names through kubelet-configured DNS (`concepts/services-networking/dns-pod-service.md:21, 42`).
  - **[N]** The NetworkPolicy page I read gives no DNS-specific recipe. The need for a DNS rule is an inference from the egress rules above.
- New Pods may start before policies are programmed, either unprotected or with no connectivity, and there is no API signal for when enforcement begins (`network-policies.md:362-384`). Make startup tolerate this **[N]**.

### 8. Secrets
**Base64 is not protection.** It is "obscured but not secret" (`concepts/configuration/secret.md:306-307`). Secrets are stored unencrypted in etcd by default. Anyone who can create a Pod in the namespace can read its Secrets, including indirectly through a Deployment (`secret.md:36-40`).

**Required [C/P]:**
- **Encryption at rest:** use a provider other than `identity`, which offers no confidentiality (`tasks/administer-cluster/encrypt-data.md:55-70`). Existing Secrets must be rewritten to become encrypted (`:590-596`).
- **Least-privilege RBAC:** `list` and `watch` reveal Secret contents, not just `get` (`concepts/security/rbac-good-practices.md:93-98`).
- **Treat workload creation as Secret access:** it also grants use of any ServiceAccount in the namespace. Enforce Baseline or Restricted Pod Security (`rbac-good-practices.md:100-114`).
- Use separate namespaces, and consider an external secret store (`secret.md:44-48, 667-669`).
- Remove the base64 Secret manifests from Git.

### 9. Storage reclaim
- **Changing a StorageClass does not change existing PVs.** Dynamically provisioned PVs take the class's `reclaimPolicy` when they are created; the default is `Delete` (`concepts/storage/storage-classes.md:126-132`; `reference/kubernetes-api/config-and-storage-resources/storage-class-v1.md:93-95`). Existing PVs must be "edited or patched after it is created" (`concepts/storage/persistent-volumes.md:205-210`).
- **Retain:** after PVC deletion the PV becomes "Released", the data stays, and cleanup is manual (`persistent-volumes.md:185-199`).
- **Delete:** removes both the PV and the backing storage asset (`:201-205`).
- **PVC deletion vs. StatefulSet deletion/scaling:** deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). The `whenDeleted` / `whenScaled` settings (default `Retain`) apply only to deletion or scale-down, not to Pod replacement after a node failure (`statefulset.md:395-423`). Deleting the PVC itself is what triggers the PV's reclaim policy.
- **Use `Retain` for database volumes [C].**

### 10. Prioritized rollout and validation checklist
1. Encrypt Secrets at rest and rewrite existing ones. Remove Secrets from Git. Tighten RBAC, including get/list/watch and Pod creation. Enforce Pod Security.
2. Patch existing database PVs to `Retain`, and set `Retain` on the StorageClass.
3. Set CPU and memory requests on every container, and memory limits.
4. Add startup, readiness and liveness probes. Set `terminationGracePeriodSeconds`, a `preStop` hook, and SIGTERM handling.
5. Rollout: `maxUnavailable: 0`, `maxSurge: 1`, `minReadySeconds`, a suitable `progressDeadlineSeconds`.
6. PDB: keep `minAvailable: 5` only with HPA `minReplicas ≥ 6`; otherwise use `maxUnavailable: 1` (`configure-pdb.md:78`). Add `unhealthyPodEvictionPolicy: AlwaysAllow`.
7. Zone topology spread with `minDomains: 3`, after deciding whether `DoNotSchedule` or `ScheduleAnyway` behaviour is acceptable when a zone is lost.
8. Confirm the CNI enforces NetworkPolicy. Then default deny, plus allow rules for ingress, DB egress (and DB-side ingress) and DNS. Test from both ends.
9. Game days: drain a node, simulate losing a zone, run a rollout under load, run an HPA load test.

**Limits that still need application or cluster validation [N]:**
- Real worst-case startup time, longest request time, and drain behaviour.
- Spare capacity for surge Pods and for rescheduling after losing a zone.
- Whether the CNI enforces NetworkPolicy, and how quickly.
- Whether the volume plugin supports `Delete`/`Retain`, and whether volumes are tied to a zone.
- How the database behaves (failover, connection limits) when the API scales.
- That the metrics pipeline is available for HPA.
- Which cluster operations, such as autoscalers or provider upgrades, use the Eviction API rather than deleting Pods directly (`disruptions.md:81-89`).