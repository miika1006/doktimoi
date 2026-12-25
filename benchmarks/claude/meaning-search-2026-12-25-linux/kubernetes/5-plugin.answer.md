# Decision memo: production readiness of the six-replica API design

**Basis:** Only the Kubernetes v1.32 docs supplied here. Paths are relative to `docs/`. I use four labels: **[G]** documented guarantee or behaviour, **[C]** configuration choice, **[P]** prerequisite, **[N]** something the docs do not establish. "Inference" marks my own reasoning, not something the docs say.

**Verdict:** Do not approve as proposed. Four items conflict with what the docs say: the PDB together with `maxUnavailable: 2`, an unchecked 30-second grace period, default-allow networking, and base64-encoded Secrets in Git. The storage reclaim settings also need explicit decisions.

---

**1. PDB guarantees**
- **Node failure:** **[G]** The PDB does not protect against this. Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:130-131`). A node can fail while the app is already at its minimum, which drops availability below `minAvailable` (`tasks/run-application/configure-pdb.md:148-156`).
- **Node drain:** **[G]** `kubectl drain` uses the Eviction API. Evictions that would break the budget are rejected and retried until a timeout (`disruptions.md:107-121`). With 6 replicas and `minAvailable: 5`, one voluntary eviction is allowed at a time. **[C]** The docs recommend the `AlwaysAllow` unhealthy-pod eviction policy so misbehaving Pods don't block drains (`disruptions.md:138-141`). They also recommend `maxUnavailable` over `minAvailable` because it follows replica changes (`configure-pdb.md:174-176`). That matters here because the HPA changes the replica count.
- **Rolling update:** **[G]** Deployments "are not limited by PDBs when doing rolling upgrades", although the Pods replaced still count against the budget (`disruptions.md:133-137`). With `maxUnavailable: 2`, availability can drop to 4 of 6 (`concepts/workloads/controllers/deployment.md:1191-1201`). That breaks the intent of `minAvailable: 5`.
- **Recommendation [C]:** Set `maxUnavailable: 0` and `maxSurge: 1` (both are allowed unless both are 0, `deployment.md:1194-1196, 1205-1208`), and change the PDB to `maxUnavailable: 1`. Surge Pods need spare capacity, which must be validated **[N]**.

**2. Zone spreading**
- **[C]** Use one constraint with `topologyKey` set to the node zone label, `maxSkew: 1` and `whenUnsatisfiable: DoNotSchedule`. That gives a 2/2/2 spread.
- **[G]** With `DoNotSchedule`, `maxSkew` is the largest allowed difference between a domain's count and the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:83-92`). `ScheduleAnyway` only prefers domains that reduce skew, and that preference is weighed together with other scoring (`:92-93, 350-354`). `minDomains` works only with `DoNotSchedule`. If fewer eligible domains exist than `minDomains`, the global minimum is treated as 0 (`:107-110`).
- **Zone unavailable:** **[G]** Zones are discovered only from existing nodes, so a zone with zero nodes is ignored (`:614-623`). The constraints are not re-enforced when Pods are removed (`:607-608`). Inference: with `DoNotSchedule`, replacement Pods may stay Pending instead of piling into the remaining zones. With `ScheduleAnyway`, they schedule but the spread becomes uneven. **[N]** The docs don't describe how the scheduler treats a zone whose nodes exist but are NotReady. Test this.

**3. Probes**
- **[G]** While a startup probe is defined, all other probes are disabled until it succeeds. If it fails, the container is killed and the restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:494-499`).
- **[C]** Set `failureThreshold × periodSeconds` to cover the worst-case startup time. For example, 30×10 gives 300 seconds, after which liveness takes over (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **Traffic stops** when readiness fails: the Pod IP is removed from the Service endpoints, and readiness starts as Failure (`pod-lifecycle.md:486-491`).
- **Restarts** happen when liveness fails (`:480-484`).
- **[C]** Give liveness a higher `failureThreshold` than readiness, so the Pod is marked not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`). Avoid making liveness depend on the database. That is inference, since a database outage would otherwise restart every replica.

**4. Termination**
- **Order [G]:** The Pod is marked Terminating and the grace-period clock starts. `preStop` runs first. If it is still running when the grace period ends, the kubelet adds a one-off 2-second extension. Then TERM is sent to PID 1 (or the image's STOPSIGNAL). Once the grace period expires, remaining processes get KILL (`pod-lifecycle.md:566-604`).
- **[G]** `preStop` time counts against the grace period. If it needs longer, raise `terminationGracePeriodSeconds` (`:599-602`).
- **Endpoints [G]:** At the same time, endpoints are marked terminating with `ready=false`, so load balancers stop sending regular traffic. `serving` shows the real readiness for draining (`:606-634`; `concepts/services-networking/endpoint-slices.md:104-107`). Evictions honour the grace period (`disruptions.md:143-145`).
- **Verdict:** 30 seconds is the default, not a guarantee that requests finish. Set the grace period to at least the longest request time plus the `preStop` delay **[C]**. Whether in-flight requests actually complete depends on the application **[N]**.

**5. Resources**
- **[G]** CPU limits are enforced by throttling and act as a hard cap (`concepts/configuration/manage-resources-containers.md:42-46`).
- **[G]** Memory limits are enforced reactively by the kernel's OOM killer. A container may go over its limit until memory pressure is detected (`:48-54`). Exceeding CPU slows the app; exceeding memory can kill it.
- **[G/P]** HPA utilization is usage divided by request, and requests "should be specified" (`tasks/run-application/horizontal-pod-autoscale.md:257-274`). Inference: without CPU requests, utilization-based scaling has no denominator and cannot work as intended.
- **[G]** Utilization is summed per Pod, so a sidecar can hide a hot container (`:276-280`).

**6. HPA behaviour**
- **Ratio [G]:** desired = ceil(current × metric/target), with a default tolerance of 0.1 (`horizontal-pod-autoscale.md:133-149`).
- **Excluded or set-aside Pods [G]:** Pods being deleted and failed Pods are ignored. Pods with missing metrics are set aside. For CPU, not-yet-ready Pods are set aside too. This uses the initial readiness delay (default 30 s) and the CPU initialization period (default 5 min) (`:155-180`).
- **Recompute [G]:** Missing Pods are assumed to use 100% of target on scale-down and 0% on scale-up, and not-yet-ready Pods 0%. If the result reverses direction or falls within tolerance, nothing happens. The status still reports the raw utilization (`:182-202`).
- **Default behaviour [G]:** Scale-down has a 300-second stabilization window. Scale-up is immediate, adding at most 4 Pods or 100% every 15 seconds (`:480-486`).
- Slow startup combined with these rules means scale-out is damped and late. Set HPA `minReplicas` to at least 6 **[C]**.

**7. Networking**
- **[G]** Pods are non-isolated by default. A policy selecting the Pod with Ingress or Egress in `policyTypes` isolates it in that direction. Allowed connections are the union of all applicable policies, and reply traffic is allowed implicitly (`concepts/services-networking/network-policies.md:51-81`).
- **[G]** A connection needs both source egress and destination ingress to allow it (`:79-81`).
- **[G]** An egress-only or deny-egress policy must list `Egress` explicitly in `policyTypes` (`reference/kubernetes-api/policy-resources/network-policy-v1.md:63-67`).
- **[C]** Apply a namespace default-deny (`network-policies.md:256-262`). Then allow ingress from the gateway/ingress Pods to the API port, egress from the API to the database port, and database ingress from the API.
- **DNS [N]:** The passages I read don't cover DNS. Inference: once egress is isolated, DNS must be allowed explicitly or name resolution fails.
- **[P]** Policies have no effect without a network plugin that implements them (`:47-49`). Only TCP, UDP and SCTP are guaranteed. `endPort` needs CNI support (`:266-279, 299-307`).

**8. Secrets**
- base64 is encoding, not protection. **[G]** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. Anyone who can create Pods, including through Deployments, can read every Secret in the namespace (`concepts/configuration/secret.md:36-41`).
- **[C]** Required steps:
  - Turn on encryption at rest.
  - Grant least-privilege RBAC.
  - Limit Secret access to the containers that need it.
  - Consider an external secret store (`:43-48`).

  The `EncryptionConfiguration` example lists `identity` last only as a migration fallback (`tasks/administer-cluster/encrypt-data.md:424-443`).
- **[G]** Permission to create workloads implicitly grants Secrets, PVs and any ServiceAccount in the namespace. Namespace boundaries are weak (`concepts/security/rbac-good-practices.md:100-120`). Remove plaintext-equivalent Secrets from Git.

**9. Storage**
- **[G]** Dynamically provisioned PVs take the StorageClass `reclaimPolicy`, which defaults to Delete. Manually created PVs keep whatever policy they were given (`concepts/storage/storage-classes.md:126-135`). If the class is wrong, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`).
- **[N]** The docs don't say that editing a class rewrites existing PVs. Inference: patch each existing PV.
- **Retain [G]:** Deleting the PVC leaves the PV "Released". Cleanup is manual, and the storage asset survives PV deletion (`persistent-volumes.md:187-199`).
- **Delete [G]:** Removes both the PV and the backing asset, enforced by finalizers (`:203-206, 255-260, 324-328`). This is the default (`storage-classes.md:126-132`).
- **PVC deletion vs StatefulSet deletion/scaling [G]:** Deleting a PVC is what triggers reclaim (`persistent-volumes.md:180-183`). Separately, a StatefulSet's `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default Retain) decides whether PVCs get deleted. It applies only when the set is deleted or scaled down, not when a Pod is replaced after node failure (`concepts/workloads/controllers/statefulset.md:389-436`).
- **[P]** The v1.32 doc says the `StatefulSetAutoDeletePVC` feature gate must be enabled to use that field (`statefulset.md:392-395`).
- **[C]** Use Retain for database volumes.

**10. Prioritized checklist**
1. Encrypt Secrets at rest, take them out of Git, and tighten RBAC, including who can create Pods (Q8).
2. Confirm the CNI enforces NetworkPolicy. Then apply default-deny plus explicit allows, including DNS, and test both ends of each connection (Q7).
3. Patch existing database PVs to Retain and set the class/StatefulSet retention policy (Q9).
4. Change the rollout to `maxSurge: 1` / `maxUnavailable: 0` and the PDB to `maxUnavailable: 1` with `AlwaysAllow` (Q1).
5. Add a startup probe sized to the measured worst case, plus readiness and a more tolerant liveness probe (Q3).
6. Set the grace period to at least the longest request plus `preStop`, and test draining (Q4).
7. Set CPU and memory requests, with memory limits, before enabling the HPA. Set `minReplicas` ≥ 6 (Q5, Q6).
8. Add zone spreading with `maxSkew: 1`, then run a zone-loss test (Q2).

**Not guaranteed by these docs; needs validation:**
- Spare capacity for surge Pods and for rescheduling after losing a zone.
- Whether long requests actually finish within the grace period, and whether clients and load balancers respect terminating endpoints.
- Worst-case startup time, and whether the database tolerates connection churn during scaling and restarts.
- Real-world CNI enforcement, including DNS and ICMP behaviour.
- Storage-backend deletion and retention behaviour, plus database backup and restore, which the PV settings don't cover.