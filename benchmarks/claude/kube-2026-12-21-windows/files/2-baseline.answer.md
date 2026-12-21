# Decision memo: six-replica API on Kubernetes v1.32

**Verdict: not ready for production as proposed.** Four choices conflict with the docs or are unsafe:
- `minAvailable: 5` together with `maxUnavailable: 2`
- default-allow networking
- base64 Secrets kept in Git
- a 30 s grace period with no evidence it is long enough

All paths below are under `docs/`.

**1. PDB guarantees**
- **Node failure:** the PDB does not protect you. Node, VM and kernel failures are *involuntary* disruptions (`concepts/workloads/pods/disruptions.md:21-34`). PDBs cannot prevent them, although these losses still count against the budget (`:130-131`).
- **Node drain:** the PDB is honoured. `kubectl drain` goes through the Eviction API, which may reject an eviction. Drain then retries until the Pods are gone or a timeout is reached (`:107-121`). This only works if your tooling uses eviction rather than direct deletion. The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy so that a broken Pod cannot block a drain (`:138-141`).
- **Rolling update:** the PDB is not enforced. "workload resources (such as Deployment…) are not limited by PDBs when doing rolling upgrades" (`:133-136`). `maxUnavailable: 2` lets the Deployment drop to 4 available Pods (`concepts/workloads/controllers/deployment.md:1191-1199`), which is below the PDB's 5.
- **Recommendation:** use `maxUnavailable: 0` with `maxSurge: 1`. Both may not be 0 at once (`deployment.md:1194, 1205`), and this pair is allowed. Also set `minReadySeconds` (`deployment.md:1325`).
- **Note:** with `minAvailable: 5` of 6, only one voluntary eviction is allowed at a time. If one Pod is already down for an involuntary reason, drains stall.

**2. Zone spreading**
- **Recommended constraint:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, plus a hostname-level constraint (example at `topology-spread-constraints.md:527-546`).
- **maxSkew:** with `DoNotSchedule`, this is the largest allowed difference between a zone's Pod count and the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:82-91`).
- **topologyKey:** the node label that defines a domain (`:117-122`).
- **DoNotSchedule** (the default) refuses to schedule a Pod that would break the constraint. **ScheduleAnyway** schedules it anyway but prefers nodes that reduce skew (`:124-126`).
- **minDomains:** works only with `DoNotSchedule`. When fewer eligible domains exist, the global minimum is treated as 0 (`:95-115`).
- **When a zone is unavailable:** under `DoNotSchedule` with `maxSkew: 1`, replacement Pods may stay Pending. `ScheduleAnyway` or a larger `maxSkew` relaxes this (`:345-350, 422-423`).
- **Limits:** the constraint is not maintained when Pods are removed (`:607-608`). Zones are learned only from existing nodes, so a node pool scaled to zero is invisible (`:614-619`).
- **Choice:** the docs don't decide between them. `DoNotSchedule` keeps the spread strict but can leave Pods Pending while a zone is down. `ScheduleAnyway` keeps capacity but allows imbalance.

**3. Probes for slow startup**
- **Startup probe:** use one, pointed at the liveness endpoint. Set `failureThreshold × periodSeconds` to cover the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:317-318`). Example: 30 × 10 = 300 s. If it never succeeds, the container is killed and restarted according to the restart policy (`:342-347`).
- **When the other probes begin:** all other probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:492-497`). Liveness then takes over (`probes.md:344-345`).
- **When traffic stops:** when the readiness probe fails, the Pod's IP is removed from the Service endpoints. Before the initial delay, readiness defaults to Failure (`pod-lifecycle.md:485-490`). Readiness runs for the Pod's whole life (`probes.md:361`).
- **When a container restarts:** only when liveness or startup fails (`pod-lifecycle.md:480-483`).
- **Database checks:** put them in readiness, not liveness (`pod-lifecycle.md:524-528`). Otherwise a database outage would restart every replica.

**4. Termination order**
1. The Pod is marked Terminating and the grace-period clock starts (`pod-lifecycle.md:584-589`).
2. `preStop` runs first. Its time counts against `terminationGracePeriodSeconds` (default 30 s). If it overruns, there is a one-off 2 s extension (`:591-601`).
3. SIGTERM is sent; the image's STOPSIGNAL is used if set (`:572, 603-604`).
4. At the same time, endpoints are marked terminating with `ready=false`. They are not removed immediately, and `serving` shows actual readiness (`:612-632`).
5. When the grace period expires, SIGKILL is sent (`:636-639`). Evictions honour the same grace period (`disruptions.md:143-145`).

**30 seconds is not guaranteed** to be enough. Whether it is depends on your longest request plus the `preStop` time. If `preStop` needs more time, you "must modify" the grace period (`pod-lifecycle.md:599-600`). The docs do not establish how long load balancers keep sending traffic after an endpoint changes.

**5. Resources**
- **CPU limits** are enforced by throttling (`concepts/configuration/manage-resources-containers.md:43-46`).
- **Memory limits** are enforced reactively by OOM kill, and only when the node is under memory pressure (`:48-53`). The result shows up as `OOMKilled` (`:922-926`).
- **Missing requests and HPA:** utilization is calculated relative to the request. If any container lacks the relevant request, utilization is undefined and HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:90-102`).
- **Action:** CPU requests are mandatory for every container.
- **CPU limit:** this is a configuration choice. Weigh throttling of long requests against protecting neighbours.

**6. HPA behaviour**
- **Basic rule:** desired replicas = ceil(current × ratio). Scaling is skipped within a 0.1 tolerance (`horizontal-pod-autoscale.md:131-147`).
- **Excluded Pods:** Pods being deleted are ignored, and failed Pods are discarded (`:156-158`).
- **Missing metrics:** these Pods are set aside, then assumed to use 100% on scale-down and 0% on scale-up (`:160, 183-186`).
- **Not-yet-ready Pods (CPU):** set aside, and assumed to use 0% on scale-up. Readiness timing uses windows of 30 s (`initial-readiness-delay`) and 5 min (`cpu-initialization-period`) (`:163-178, 188-191`).
- **Recalculation:** if the recomputed ratio reverses direction or falls within tolerance, no action is taken (`:193-197`). Status still reports the raw average (`:199-202`).
- **Downscale stabilization:** the default window is 300 s, and HPA uses the highest recommendation within it. Scale-up has no window (`:213-218, 480-484`).
- **Implication:** slow startup weakens scale-up response. Keep `minReplicas` at least 6.

**7. Least-privilege networking**
- **Isolation:** Pods are non-isolated by default. A policy that selects a Pod and lists Ingress or Egress in `policyTypes` isolates it in that direction (`concepts/services-networking/network-policies.md:51-73`).
- **Additive policies:** policies combine as a union and never conflict (`:75-77`).
- **Both ends:** a connection needs the source's egress *and* the destination's ingress to allow it (`:79-81`).
- **Plan:** start with default-deny for ingress and egress (`:214-268`). Then allow ingress from clients to the API, egress from the API to the database, and ingress at the database.
- **CNI support is a prerequisite:** without a plugin that enforces NetworkPolicy, policies "will have no effect" (`:16, 47-49`).
- **DNS: not covered.** This document does not mention DNS. Allowing egress to cluster DNS is a cluster-specific requirement that you must validate.

**8. Secrets**
- **Base64 is not protection.** Base64 is "obscured but not secret" (`concepts/configuration/secret.md:306-307`). Secrets are stored unencrypted in etcd by default (`:36-37`). Base64 Secrets in Git amount to plaintext credentials.
- **Required steps:** encryption at rest, least-privilege RBAC, restricting Secrets to specific containers, and considering an external Secret store (`:42-48`).
- **Encryption at rest:** without `--encryption-provider-config`, or with `identity` as the first provider, nothing is encrypted. That check also does not prove existing data was migrated (`tasks/administer-cluster/encrypt-data.md:60-73`).
- **RBAC:** `list` and `watch` reveal Secret contents just as `get` does (`concepts/security/rbac-good-practices.md:93-98`).
- **Why Pod creation matters:** anyone who can create Pods, or Deployments, in a namespace can read every Secret there and act as any ServiceAccount in it (`secret.md:38-40`; `rbac-good-practices.md:100-108`).

**9. Storage reclaim policy**
- **Scope of a change:** a StorageClass `reclaimPolicy` applies only to PVs it dynamically provisions. The default is `Delete`. Manually created PVs keep the policy they were given at creation (`concepts/storage/storage-classes.md:126-135`).
- **Existing PVs:** the docs do not say that changing the class rewrites existing dynamically provisioned PVs. They do say the PV "must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:205-209`). So patch existing PVs explicitly.
- **Retain:** when the PVC is deleted, the PV becomes "Released" and the data stays. An administrator must clean up manually (`:185-199`).
- **Delete:** removes both the PV and the backing storage (`:203-205`).
- **StatefulSet deletion or scale-down:** does not delete volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) needs the `StatefulSetAutoDeletePVC` feature gate. It does not apply when a Pod is replaced after node failure (`:391-423`).
- **Implication for the database:** with `Delete`, deleting a PVC destroys the data. Use `Retain` for database volumes.

**10. Prioritized checklist**
1. **Secrets:** take them out of Git and rotate them. Turn on encryption at rest and verify it covers existing data. Narrow RBAC for Secret access and Pod or workload creation (Q8).
2. **NetworkPolicy:** confirm the CNI enforces it. Then apply default-deny plus explicit allows, test both ends of each connection, and test DNS (Q7).
3. **Requests and limits:** set CPU and memory requests and a memory limit. Then confirm HPA status shows a defined utilization (Q5, Q6).
4. **Probes:** startup probe sized to measured worst-case startup, readiness probe, conservative liveness probe (Q3).
5. **Rollout and PDB:** `maxUnavailable: 0` / `maxSurge: 1` and `minReadySeconds`. Keep the PDB at `minAvailable: 5` with `AlwaysAllow`, or use 4 if drains must not stall (Q1).
6. **Zone spread:** zone and hostname constraints. Test what happens when a zone is lost (Q2).
7. **Grace period:** set it to at least the `preStop` time plus your longest request. Load-test termination (Q4).
8. **Storage:** set database PVs to `Retain` and patch existing PVs (Q9).
9. **Final test:** run a drain, a rollout and a zone-loss game day while watching availability.

**Limits these docs do not guarantee — validate them in the application or cluster:**
- Whether 30 s, or any grace period, finishes your longest requests, and how quickly load balancers stop sending traffic to terminating endpoints.
- Whether the CNI enforces NetworkPolicy and which DNS egress rules it needs.
- Whether the node autoscaler understands zones, and whether enough capacity remains to reschedule after losing a zone.
- Real startup time, which sizes `failureThreshold`, and HPA responsiveness given the 30 s / 5 min readiness windows.
- Whether the database tolerates connections from new replicas during surges.
- Whether your storage driver supports `Delete` and how backups work.
- That nothing is protected against involuntary disruptions — node failure can still drop the API below five replicas.