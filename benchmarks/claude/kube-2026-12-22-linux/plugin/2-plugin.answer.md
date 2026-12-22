I have all the evidence I need and am writing the memo now.

# Decision memo: six-replica API on Kubernetes v1.32

**Verdict: do not approve as proposed.** Four choices conflict with the docs. The PDB plus `maxUnavailable: 2` cannot keep 5 replicas available. Base64 Secrets in Git are not protected. Default-allow networking gives no isolation. The 30-second grace period and the `Delete` reclaim default both put requests or data at risk. Each claim below is labelled as a **Guarantee**, a **Config** choice, a **Prereq**, a **Gap** the docs do not establish, or my **Inference**. All paths are under `docs/`.

**1. PDB `minAvailable: 5`**
- **Guarantee, drain:** eviction is refused unless at least `minAvailable` Pods stay available afterwards (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:70-72`). This only holds for tools that use the Eviction API rather than deleting Pods directly (`concepts/workloads/pods/disruptions.md:107-109`). With 6 replicas, one eviction at a time is allowed (`disruptions.md:118-121`). Each evicted Pod still gets its normal grace period (`disruptions.md:143-145`).
- **Node failure:** this is an involuntary disruption (`disruptions.md:23-38`). PDBs "cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:130-131`). There is no guarantee here. A failed node blocks further drains while the count is below 5.
- **Rolling update:** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). `maxUnavailable: 2` lets availability fall to 4.
- **Recommendation (Config):** use `maxUnavailable: 0` and `maxSurge: 1` or `2`. Both may not be 0 together, both default to 25%, and surge rounds up (`concepts/workloads/controllers/deployment.md:1191-1199`, `1201-1212`). Set `unhealthyPodEvictionPolicy: AlwaysAllow` so stuck Pods do not block drains (`disruptions.md:138-141`). Avoid `minAvailable` equal to the replica count, because then drains never complete (`tasks/run-application/configure-pdb.md:157-161`). Note that HPA can raise the replica count, which changes how much slack 5 leaves.

**2. Zone spreading**
- **Config:** use `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, and a `labelSelector` matching the Pods (`concepts/scheduling-eviction/topology-spread-constraints.md:53-71`).
- **DoNotSchedule vs ScheduleAnyway:** with `DoNotSchedule`, `maxSkew` is a hard cap on the difference from the global minimum (`:86-91`). `ScheduleAnyway` only prefers lower skew, so the Pod always schedules, and that preference is weighed against other scoring (`:92-93`, `:350-354`). `minDomains` requires `DoNotSchedule` (`:107-108`).
- **Gap, zone outage:** spreading is not guaranteed to hold after Pods are removed (`:607-611`). Domains are discovered only from existing nodes (`:615-620`).
- **Inference:** while a zone is down, `DoNotSchedule` may leave replacement Pods Pending, and `ScheduleAnyway` will pile them into the surviving zones. After recovery, nothing rebalances automatically.
- **Prereq:** plan capacity so two zones can carry the load.

**3. Probes**
- **Startup probe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **When the other probes begin:** all other probes are disabled until the startup probe succeeds. A failing startup probe kills the container (`concepts/workloads/pods/pod-lifecycle.md:492-497`). Liveness and readiness delays only start after startup succeeds (`configure-liveness-readiness-startup-probes.md:398-402`).
- **When traffic stops:** a failing readiness probe removes the Pod's IP from Service endpoints. Before the initial delay, readiness defaults to Failure (`pod-lifecycle.md:484-491`).
- **When a container restarts:** a failing liveness probe kills the container, which then follows the restart policy (`pod-lifecycle.md:479-483`).
- **Config:** give liveness a higher `failureThreshold` than readiness, so the Pod is marked not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`). Keep liveness independent of the database (Inference).

**4. Termination**
- **Order:** the Pod is marked Terminating, then the `preStop` hook runs. The default grace period is 30 seconds. If the hook overruns, the kubelet grants a one-off 2-second extension (`pod-lifecycle.md:584-600`). Then SIGTERM goes to process 1 in each container, in arbitrary order between containers (`:602-610`).
- **Endpoints:** at the same time, endpoints are marked terminating. Terminating endpoints always have `ready=false`, so they get no new regular traffic. `serving` shows actual readiness during termination (`:612-634`; `concepts/services-networking/endpoint-slices.md:102-117`).
- **Kill:** when the grace period expires, SIGKILL is sent (`pod-lifecycle.md:636-645`).
- **Answer:** no, 30 seconds is not guaranteed to finish requests. The `preStop` hook and the app's own shutdown share that budget, and if `preStop` needs longer you must raise `terminationGracePeriodSeconds` (`:596-600`). **Config:** set it to at least the longest request time plus drain time.

**5. Resources**
- **Guarantee:** CPU limits are enforced by throttling, a hard kernel limit. Memory limits are enforced reactively by OOM kills, only under memory pressure (`concepts/configuration/manage-resources-containers.md:43-54`). Too much CPU means slowness; too much memory means a killed container.
- **HPA impact:** if any container lacks the relevant request, CPU utilization is undefined and the HPA "will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:99-102`).
- **Config:** set a CPU request on every container, including sidecars, and set memory limits.

**6. HPA behaviour**
- **Raw ratio:** desired = ceil(current × currentMetric/desiredMetric). A ratio within 0.1 of 1.0 is skipped (`horizontal-pod-autoscale.md:129-150`).
- **Excluded Pods:** terminating Pods are ignored and failed Pods discarded. Pods with missing metrics, and not-yet-ready Pods when scaling on CPU, are set aside (`:155-166`). The readiness windows default to 30 seconds and 5 minutes (`:168-179`).
- **Conservative fill-in:** missing metrics count as 100% of target on scale-down and 0% on scale-up. Not-yet-ready Pods count as 0%, which further damps scale-up (`:183-191`).
- **Stabilization:** the default scale-down window is 300 seconds. Scale-up has no window, and is capped at max(100%, 4 Pods) per 15 seconds (`:457-486`).
- **Inference:** slow startup will make scale-up lag behind the raw ratio.

**7. Network least privilege**
- **Guarantee:** Pods are non-isolated by default. A policy that selects a Pod and lists `Ingress` or `Egress` in `policyTypes` isolates it in that direction. Allowed rules combine additively (`concepts/services-networking/network-policies.md:53-73`).
- **Both ends:** the source's egress policy and the destination's ingress policy must both allow a connection (`:79-81`).
- **Config:** default-deny egress (`:236-242`) and default-deny ingress for the namespace. Then allow DNS, ingress from the load balancer or ingress controller, and egress to the database Pods or CIDR on their port only. The docs recommend default deny plus a DNS allowance (`concepts/security/multi-tenancy.md:210-220`).
- **Prereq:** without a CNI plugin that supports NetworkPolicy, policies are ignored (`multi-tenancy.md:231-234`).

**8. Secrets**
- **Answer:** base64 is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default (`:35-37`). Keeping base64 manifests in Git amounts to keeping plaintext (Inference).
- **Required steps:** encryption at rest, least-privilege RBAC, restricting Secret access to specific containers, and considering external stores (`:42-48`).
- **Pod creation:** anyone allowed to create Pods, or indirectly Deployments, can read any Secret in the namespace (`:37-40`). It also grants the API access of any ServiceAccount there (`concepts/security/rbac-good-practices.md:102-109`).
- **Prereq:** encryption applies on write. Verify with etcdctl after restarting the API server (`tasks/administer-cluster/kms-provider.md:341-345`), and rewrite existing Secrets.

**9. Storage reclaim**
- **Inheritance:** dynamic PVs inherit the class `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-133`). If the class does not match expectations, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`).
- **Inference:** changing the StorageClass later does not change existing PVs. Patch each PV.
- **Delete:** deleting the PVC removes the PV and the external storage asset (`persistent-volumes.md:203-206`).
- **Retain:** the PV becomes Released. Manual cleanup is needed, and the asset survives PV deletion (`:187-199`).
- **StatefulSet:** `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) controls only PVC deletion on StatefulSet delete or scale-down. Node-failure replacement keeps the PVC. The PV's reclaim policy then decides the data's fate (`concepts/workloads/controllers/statefulset.md:389-446`).
- **Gap:** the feature-gate wording at `:392-394` needs cluster verification.

**10. Prioritized rollout and validation checklist**
1. Move Secrets out of Git. Enable and verify encryption at rest. Audit RBAC for Secret read, Pod create, and workload create (Q8).
2. Set storage `reclaimPolicy: Retain` and patch existing PVs. Back up the database (Q9).
3. Confirm the CNI enforces NetworkPolicy. Apply default-deny ingress and egress, then add DNS, ingress, and database allowances (Q7).
4. Change rollout to `maxUnavailable: 0` and `maxSurge: 1–2`, and set the PDB eviction policy to `AlwaysAllow` (Q1).
5. Add zone spread constraints and capacity for N−1 zones (Q2).
6. Add startup, readiness, and liveness probes; set `terminationGracePeriodSeconds` above the longest request time; add a `preStop` drain (Q3–4).
7. Set CPU requests on all containers and memory limits; tune HPA behaviour (Q5–6).
8. Test in staging: drain a node, kill a zone, roll out under load, and check scale-up latency.

**Limits that still need application or cluster validation:**
- **Whether in-flight requests finish within the grace period.** This depends on how the app handles SIGTERM, because SIGKILL is unconditional (`pod-lifecycle.md:636-645`).
- **Whether load balancers honour terminating and `serving` endpoints** (`endpoint-slices.md:102-117`).
- **Whether the CNI actually enforces policies** (`multi-tenancy.md:231-234`).
- **Whether surviving zones have capacity**, and whether scaled-to-zero node pools are known to the scheduler (`topology-spread-constraints.md:615-623`).
- **Whether the external drain and maintenance tooling uses the Eviction API** (`disruptions.md:107-109`).
- **Whether the database tolerates connection churn and its own failover.** These documents do not cover it.