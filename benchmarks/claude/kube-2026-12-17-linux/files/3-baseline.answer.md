# Decision memo: review of the API production design against Kubernetes v1.32 docs

**Recommendation: do not approve the design as written.** `minAvailable: 5` combined with `maxUnavailable: 2` doesn't fit together. A fixed 30-second grace period is not shown to be enough for long requests. Default-allow networking and base64 Secrets in Git provide no isolation and no confidentiality. Storage reclaim behaviour has to be set on purpose. All paths below are relative to `docs/`.

**Labels:** **[G]** documented guarantee · **[C]** configuration choice · **[P]** prerequisite · **[N]** not established by the docs.

---

### 1. Is the PDB a guarantee of five available replicas?
No, in all three cases.
- **Node failure:** **[G]** PDBs cannot prevent involuntary disruptions, though those disruptions count against the budget (`concepts/workloads/pods/disruptions.md:130-131`). "A disruption budget does not truly guarantee" the minimum. A node can fail while the app is already at the minimum (`tasks/run-application/configure-pdb.md:148-155`).
- **Node drain:** **[G]** `kubectl drain` uses the Eviction API, which respects PDBs and retries rejected evictions (`disruptions.md:107-121`). With `minAvailable: 5`, evictions go ahead only while 5 or more *healthy* Pods would remain (`configure-pdb.md:131-132`). So with 6 replicas, only one Pod can be evicted at a time. Directly deleting Pods or Deployments bypasses PDBs (`disruptions.md:62-65`). **[C]** The docs recommend `unhealthyPodEvictionPolicy: AlwaysAllow` so that drains are not blocked by Pods that never become healthy (`disruptions.md:138-141`; `configure-pdb.md:242-271`).
- **Rolling update:** **[G]** Deployments "are not limited by PDBs when doing rolling upgrades." Pods taken down by a rollout still count against the budget (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability can drop to 4 of 6 (`concepts/workloads/controllers/deployment.md:1191-1199`). That breaks the PDB's intent, and any drain during the rollout would then be blocked.
- **Recommended:** **[C]** `maxUnavailable: 0`, `maxSurge: 1` (or 2). This is allowed because the two cannot both be 0 (`deployment.md:1194, 1203-1211`). Add `minReadySeconds` to cover slow warm-up (`deployment.md:1323-1328`), and set `progressDeadlineSeconds` above it. The default is 600 (`deployment.md:1312-1321`). Surge needs spare capacity, which is not guaranteed (**[N]**).

### 2. Spreading across zones
- **[C]** Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`. Pods are placed according to node label values (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`; example at `:527-529`).
- **`maxSkew` with `DoNotSchedule`:** this is the largest allowed difference from the global minimum across eligible domains. **`ScheduleAnyway`** only prefers placements that reduce skew (`:82-93, 124-126`). With `DoNotSchedule`, a Pod that cannot meet the constraint stays `Pending` (`:416-423`).
- **When a zone is unavailable:** **[N]** No document describes the zone-outage case directly. What the docs do say:
  - Domains are discovered only from existing nodes (`:614-623`).
  - `minDomains` (only valid with `DoNotSchedule`) treats the global minimum as 0 when fewer domains are eligible (`:95-115`).
  - Spread is not maintained after Pods are removed or scaled down (`:607-611`).

  **Suggested approach:** a hard zone constraint risks Pending replacement Pods when a zone is gone. Use `ScheduleAnyway` for zones (or `DoNotSchedule` plus capacity tested per zone) and a soft spread by hostname. Test zone-loss behaviour before relying on it.

### 3. Probes for slow startup
- **[G] Startup probe:** all other probes are disabled until it succeeds. If it fails, the container is killed and restarted according to its restart policy (`concepts/workloads/pods/pod-lifecycle.md:492-497`).
  - Size it as `failureThreshold × periodSeconds` ≥ the worst-case startup time, and point it at the liveness endpoint (`pod-lifecycle.md:544-557`).
  - Example: 30 × 10 gives 300 s, after which the container is killed (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:338-347`).
- **[G] When traffic stops:** when readiness fails, the Pod's IP is removed from Service endpoints. Readiness defaults to Failure before the initial delay (`pod-lifecycle.md:485-490`). Readiness keeps running for the container's whole lifetime (`configure-…-probes.md:351-361`).
- **[G] When a container restarts:** when liveness fails, the container is killed and restarted (`pod-lifecycle.md:479-483`). Restarts use exponential backoff capped at 300 s (`pod-lifecycle.md:255-260`).
- **[C]** Liveness should check only the process itself. Readiness can also check backends such as the database (`pod-lifecycle.md:524-528`). Be careful, though: if the shared DB fails, readiness could drop all six Pods at once (**[N]**, the docs don't analyse this).

### 4. Termination order
**[G] Sequence:**
1. The Pod is marked Terminating with its grace period (`pod-lifecycle.md:584-589`).
2. `preStop` runs. If it is still running when the grace period ends, it gets a one-off 2-second extension (`:591-601`).
3. TERM is sent to PID 1 in each container, in arbitrary order (`:603-610`).
4. When the grace period expires, SIGKILL is sent (`:636-640`).
5. At the same time as step 1, endpoint removal is evaluated. Terminating endpoints stay in the EndpointSlice with `ready: false` and a `serving` condition (`:612-632`).

**[G]** The grace-period clock covers `preStop` as well, so `preStop` time is taken out of the 30 seconds.

**Is 30 seconds enough?** **[N]** No. Nothing guarantees that long requests finish in 30 seconds. **[C]** Set `terminationGracePeriodSeconds` to at least the longest request time plus the `preStop` delay, and handle SIGTERM in the application. Eviction honours this setting (`disruptions.md:143-145`).

### 5. Resources
- **[G] Requests:** the request is reserved for the container, which may use more than its request if the node has spare capacity (`concepts/configuration/manage-resources-containers.md:20-34`).
- **[G] CPU limit:** a hard limit, enforced by throttling (`:43-46`).
- **[G] Memory limit:** enforced reactively by the OOM killer. A container may run above the limit until memory pressure, then be killed (`:48-53`; `OOMKilled` example at `:901-922`).
- **[G] HPA without requests:** if any container lacks the relevant request, CPU utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`). Utilization is measured against the request (`:258-272`).
- **[C]** Set CPU and memory requests on every container, including sidecars.

### 6. HPA behaviour
- **[G] Not-ready and missing-metric Pods:**
  - Pods being deleted are ignored, and failed Pods are discarded.
  - Pods with missing metrics or not yet ready are set aside (`horizontal-pod-autoscale.md:153-165`).
  - "Not yet ready" is judged using `initial-readiness-delay` (30 s) and `cpu-initialization-period` (5 min) (`:167-178`).
- **[G] Conservative recompute:**
  - Pods with missing metrics are counted as using 100% of target when scaling down, and 0% when scaling up.
  - Not-ready Pods are counted as 0% when scaling up.
  - If the result reverses direction or falls within the 0.1 tolerance, no scaling happens (`:141-147, 183-202`).
- **[G] Stabilization:** scale-down uses the highest recommendation from the last 300 s (`:213-218, 480-483`). Scale-up has no stabilization window (`:484-486`).
- **Why scaling differs from the raw ratio:** tolerance, the set-aside Pods, and stabilization. **[P]** The HPA also needs Metrics Server, which is installed separately (`:113-118`).
- **Fit with slow startup:** slow startup makes these effects stronger. Set `minReplicas` ≥ 6 so the PDB math still holds.

### 7. Least-privilege networking
- **[P]** NetworkPolicies need a network plugin that enforces them. Without one, they have no effect (`concepts/services-networking/network-policies.md:47-49`).
- **[G] Isolation:** a Pod becomes isolated for ingress or egress only when a policy selects it with that `policyType`. Allowed traffic is the union of all applicable policies, and order doesn't matter. Both the source's egress and the destination's ingress must allow a connection (`:53-81`). An ingress-isolated Pod still accepts traffic from its own node (`:70-71`).
- **[C]** Apply default-deny ingress and egress (`:221-252`). Then allow:
  - ingress from the Service's clients on the API port;
  - egress to the database Pods or CIDR on the DB port;
  - an ingress rule on the database side.
- **[N] DNS:** this NetworkPolicy page doesn't mention DNS. The team must add an explicit DNS egress rule and test it. Also test the delay before policies take effect (`:362-380`) and how `hostNetwork` traffic is handled (`:400-404`), because both depend on the plugin.

### 8. Secrets
- **[G] Base64 is not enough:** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and anyone who can create a Pod, or a Deployment, in the namespace can read every Secret there (`concepts/configuration/secret.md:35-40`). Base64 is "obscured but not secret" (`:306`).
- **[C] Required steps:** encryption at rest, least-privilege RBAC, restricting Secrets to specific containers, and optionally an external store (`secret.md:42-48`). Use namespace separation (`:667-674`).
- **[G] Encryption at rest:**
  - The default `identity` provider gives no confidentiality (`tasks/administer-cluster/encrypt-data.md:64-66, 234-235`).
  - Existing Secrets must be rewritten to become encrypted (`:590-603`).
  - Local keys protect against etcd compromise but not host compromise (`:317-318`).
- **Recommendation:** remove plaintext Secrets from Git. Git storage itself is **[N]**.
- **[C]** Restrict who can create Pods and Deployments, not just who can `get secrets`.

### 9. Storage reclaim
- **[G] Changing the StorageClass:** dynamically provisioned PVs take their reclaim policy from the StorageClass at creation time. The default is `Delete` (`concepts/storage/storage-classes.md:126-135`). Changing the class later does not update existing PVs; they must be patched individually (`concepts/storage/persistent-volumes.md:205-210`).
- **[G] Retain:** after the PVC is deleted, the PV becomes "Released". The data and the backing storage remain until an admin cleans them up manually (`persistent-volumes.md:185-199`).
- **[G] Delete:** removes both the PV and the external storage asset (`:201-205`).
- **[G] StatefulSet deletion or scale-down vs PVC deletion:**
  - Deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`).
  - `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) applies only to deletion and scale-down, not to node-failure replacement (`statefulset.md:387-423`).
  - Deleting the PVC is what triggers the PV's reclaim policy.
- **[C]** Use `Retain` for database volumes.

### 10. Prioritized rollout and validation checklist
1. Enable encryption at rest, rewrite existing Secrets, take Secrets out of Git, and tighten RBAC, including Pod-create rights (Q8).
2. Set CPU and memory requests on all containers. Confirm Metrics Server is running. Set HPA `minReplicas` ≥ 6 (Q5–6).
3. Configure startup, readiness and liveness probes sized to measured startup time (Q3).
4. Set rollout to `maxUnavailable: 0`, `maxSurge: 1`, plus `minReadySeconds`. Configure the PDB with `minAvailable: 5` and `AlwaysAllow` (Q1).
5. Raise the grace period to cover `preStop` plus the longest request, and handle SIGTERM (Q4).
6. Add zone and host topology spread (Q2).
7. Confirm the CNI enforces NetworkPolicy. Apply default-deny, then the allow rules including DNS (Q7).
8. Use a `Retain` StorageClass, patch existing PVs, and test restores (Q9).
9. Run drills: a node drain, a rolling update, a simulated zone loss, and an HPA load test.

**Limits the docs don't guarantee, which need cluster or application validation:**
- Availability during node or zone failure (`configure-pdb.md:148-155`).
- That long requests finish within any grace period (`pod-lifecycle.md:596-601, 636-640`).
- Scheduling capacity in the surviving zones and for surge Pods (`topology-spread-constraints.md:416-423, 614-623`).
- CNI enforcement, propagation timing and DNS reachability (`network-policies.md:47-49, 362-380`).
- Database connection limits, failover and storage-backend deletion semantics. These are outside the docs' scope.