I have all the citations I need and am writing the memo now.

# Decision Memo: Production Review of the Six-Replica API Deployment (Kubernetes v1.32 docs)

**Verdict:** Do not approve as proposed. Three parts conflict with each other or are unsafe: the PDB together with `maxUnavailable: 2`, default-allow networking, and base64 Secrets kept in Git. The storage reclaim policy also needs an explicit decision. All paths below are relative to `docs/`.

Labels used: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs.

---

### 1. PDB `minAvailable: 5`
- **Node failure:** not covered. Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" [G] (`concepts/workloads/pods/disruptions.md:130-131`). Hardware failure and node network partition are listed as involuntary (`:26-34`). If one node runs two replicas, you drop to four.
- **Node drain:** covered, with limits. `kubectl drain` uses the Eviction API, which respects PDBs and retries rejected evictions (`disruptions.md:107-121`) [G]. With 6 replicas and a minimum of 5, only one eviction is allowed at a time. Deleting Pods or Deployments directly bypasses the PDB (`:62-65`). Under the default `IfHealthyBudget` policy, an unhealthy app can block a drain (`tasks/run-application/configure-pdb.md:254-264`). The docs recommend `AlwaysAllow` (`disruptions.md:138-141`) [C].
- **Rolling update:** not covered. Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). `maxUnavailable: 2` permits 4 available Pods (`concepts/workloads/controllers/deployment.md:1191-1199`). This contradicts the PDB.
- **Recommendation [C]:** `maxUnavailable: 0`, `maxSurge: 1`. This is valid because only one of the two may be 0 (`deployment.md:1194, 1203-1206`). Set `minReadySeconds` (`:1325`) and `progressDeadlineSeconds` (`:1314-1321`). Note that `minAvailable: 5` of 6 allows only one voluntary eviction at a time. This is slow, but valid.

### 2. Zone spreading
- **[C]** Use `topologyKey: topology.kubernetes.io/zone`. Nodes with the same label value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-120`; well-known label at `:209`).
- **[C]** Set `maxSkew: 1` (`:82-91`) and use `matchLabelKeys: [pod-template-hash]` so each rollout revision is counted separately (`:134-160`).
- **`DoNotSchedule` vs `ScheduleAnyway`:** `DoNotSchedule` (the default) refuses placements that break the skew. `ScheduleAnyway` only prefers placements that reduce skew (`:124-126`).
- **When a zone is unavailable:** zones are discovered from existing nodes (`:614-619`). With `DoNotSchedule`, replacement Pods can stay Pending (`:416`). `minDomains` treats the global minimum as 0 when fewer domains are eligible (`:107-115`).
- **[N]** Spread is not maintained after Pods are removed (`:607-611`).
- **Recommendation:** `DoNotSchedule` with `minDomains: 3` if strict balance matters more than capacity during a zone outage. Otherwise `ScheduleAnyway`. This choice must be tested.

### 3. Probes for slow startup
- **[G]** A startup probe holds back liveness and readiness until it succeeds (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-34`). Their delays also start only after it succeeds (`:398-402`).
- **[C]** Size `failureThreshold × periodSeconds` to cover the worst-case startup. For example, 30×10 = 300 s. If the startup probe never succeeds, the container is killed after that time (`:313-347`).
- **When traffic stops:** after `failureThreshold` consecutive readiness failures, `Ready` is set to false and the Pod leaves the Service backends. The container keeps running (`:23-29, 356-358, 419-422`).
- **When a container restarts:** after `failureThreshold` liveness (or startup) failures, honoring the termination grace period (`:412-418`).
- **[C]** Use a cheap liveness endpoint with a higher `failureThreshold` than readiness (`:19-21`). Liveness should not check the database, so a database outage marks Pods unready instead of restarting them.

### 4. Termination
1. The Pod is marked Terminating and the grace-period clock starts (`concepts/workloads/pods/pod-lifecycle.md:584-589`).
2. `preStop` runs inside that same budget. The default budget is 30 s, with only a one-off 2 s extension (`:591-601`).
3. SIGTERM is sent (`:603-610`).
4. At the same time, endpoints are marked terminating with `ready=false`, so regular traffic stops. The `serving` condition is available for draining (`:612-632`).
5. When the grace period expires, SIGKILL is sent (`:637-639`, `:572-573`).

**Is 30 seconds guaranteed to finish requests? No [N].** The 30 s is a ceiling that `preStop` and shutdown share. Set `terminationGracePeriodSeconds` to at least the `preStop` delay plus the longest request time plus a margin.

### 5. Resources
- **[G]** CPU limits are enforced by throttling. Memory limits are enforced reactively through OOM kills (`concepts/configuration/manage-resources-containers.md:43-53`; `OOMKilled` example at `:901-926`).
- **[G]** If only a limit is set, the request copies the limit (`:64-65`). The scheduler places Pods by requests (`:503`).
- **[G]** If any container lacks a CPU request, CPU utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:90-102`; requests should be set, `:258`).
- **[C]** Set CPU requests on every container, including sidecars, and set memory limits.
- **[N]** Whether a CPU limit hurts latency for long requests is not established by these docs; measure it.

### 6. HPA behavior
- **[G]** The raw formula is `ceil(current × metric/target)`. The HPA skips scaling within a ±0.1 tolerance (`horizontal-pod-autoscale.md:131-147`).
- **[G]** Pods being deleted are ignored and failed Pods are discarded. Pods with missing metrics or not-yet-ready Pods are set aside (`:153-165`).
- **[G]** Readiness windows: initial-readiness-delay is 30 s and cpu-initialization-period is 5 min (`:167-178`).
- **[G]** For missing metrics, the HPA assumes 100% use when scaling down and 0% when scaling up. Not-yet-ready Pods count as 0% when scaling up. If this flips the direction, the HPA does nothing (`:183-197`). Status still reports the unadjusted value (`:199-202`).
- **[G]** The default downscale stabilization window is 300 s: the HPA takes the highest recommendation in that window, and there is no upscale window (`:213-218, 478-486`).
- **Why it differs from the raw ratio:** tolerance, the set-aside Pods, stabilization, and the min/max bounds. Slow startup makes scale-up laggy and damped.
- **[P]** A metrics API such as Metrics Server must be running (`:113-118`).

### 7. Network least privilege
- **[P]** The network plugin must enforce NetworkPolicy, or policies have no effect (`concepts/services-networking/network-policies.md:16, 47-49`).
- **[G]** Pods are non-isolated by default. A Pod becomes isolated in a direction when any policy selecting it lists that direction in `policyTypes` (`:53-73`).
- **[G]** Policies are additive unions (`:75-77`). A connection needs both the source's egress and the destination's ingress to allow it (`:79-81`).
- **[C]** Start from default-deny for ingress and egress (`:254-262`). Then allow:
  - ingress from the ingress/load-balancer source to the API port;
  - API egress to the database, plus database ingress from the API;
  - egress to cluster DNS.
- **[N]** The network-policy page does not cover DNS. The DNS server address comes from the Pod's resolv.conf (`concepts/services-networking/dns-pod-service.md:49`), so the selector and port must be checked in the cluster. Enforcement on running Pods is eventual (`network-policies.md:362-380`), and hostNetwork handling varies by plugin (`:400-404`).

### 8. Secrets
- **[G]** base64 is not protection: "obscured but not secret" (`concepts/configuration/secret.md:306`). Secrets are unencrypted in etcd by default (`:36-37`).
- **[P]** Encryption at rest needs `--encryption-provider-config` with a provider other than `identity` listed first. `identity` gives no confidentiality (`tasks/administer-cluster/encrypt-data.md:60-73`).
- **[C]** Use least-privilege RBAC (`secret.md:42-48`). `list` and `watch` reveal Secret contents, not just `get` (`concepts/security/rbac-good-practices.md:93-98`).
- **[G]** Anyone who can create Pods or Deployments in the namespace can read its Secrets and act as its ServiceAccounts (`secret.md:38-40`; `rbac-good-practices.md:100-108`).
- **Action:** remove the plaintext-equivalent Secrets from Git and rotate them. An external store is an option (`secret.md:48`).

### 9. Storage reclaim
- **[G]** A StorageClass's `reclaimPolicy` applies when a PV is dynamically provisioned. The default is `Delete` (`concepts/storage/storage-classes.md:34-36, 128-132`). Dynamically provisioned PVs inherit the policy; otherwise "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:205-210`).
- **[N]** The docs do not say that changing the class updates existing PVs. Assume it does not, and patch each existing PV.
- **Retain:** deleting the PVC leaves a Released PV and the underlying asset, which need manual cleanup (`persistent-volumes.md:185-199`).
- **Delete:** deleting the PVC removes the PV and the external asset (`:203-205`).
- **StatefulSet deletion/scaling vs PVC deletion:**
  - Deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`).
  - `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) controls PVC deletion. It requires the `StatefulSetAutoDeletePVC` feature gate and does not apply to node-failure replacement (`:391-421`).
  - Once a PVC is deleted, the PV's reclaim policy decides what happens to the data.
- **Recommendation [C]:** use `Retain` for database volumes.

### 10. Prioritized rollout and validation checklist
1. Rotate the Secrets and purge them from Git. Confirm encryption at rest with a non-`identity` provider. Audit `get`/`list`/`watch` on Secrets and who can create Pods.
2. Patch existing database PVs to `Retain`. Confirm the StatefulSet PVC retention settings.
3. Change the rollout to `maxUnavailable: 0`, `maxSurge: 1`, with `minReadySeconds`. Keep the PDB and set `unhealthyPodEvictionPolicy: AlwaysAllow`.
4. Add startup, readiness and liveness probes sized from measured startup time.
5. Add `preStop` and a grace period of at least the drain time plus the longest request.
6. Set CPU requests on all containers and memory limits. Confirm Metrics Server is running. Tune HPA `minReplicas` to at least 6 and the scale-down behavior.
7. Add zone spread constraints and test a simulated zone outage.
8. Confirm the CNI enforces NetworkPolicy. Apply default-deny, then the allow rules for ingress, database and DNS. Test that blocked paths fail and required paths work.
9. Rehearse a node drain, a rolling update and a node kill while watching available endpoints.

**Limits that still need application or cluster validation (not guaranteed by these docs):**
- Five replicas available during node or zone failure.
- Long requests finishing within the grace period.
- The CNI actually enforcing policy, including for DNS and hostNetwork traffic.
- Capacity and autoscaler behavior when a zone is lost.
- Database connection limits as the HPA scales.
- Whether the storage provisioner honors `Delete` (`persistent-volumes.md:203`).
- Cluster-level voluntary disruptions from the provider (`disruptions.md:81-89`).