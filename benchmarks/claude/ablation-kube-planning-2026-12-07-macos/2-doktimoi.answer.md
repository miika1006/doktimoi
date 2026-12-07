# Decision memo: six-replica API on Kubernetes v1.32

**Recommendation: do not approve the design as written.** Four parts are unsafe or contradict each other: the PDB together with the rollout settings, the 30-second grace period for long requests, default-allow networking, and plain Secrets stored in Git. Storage and autoscaling can go ahead once the configuration fixes below are made. All paths are relative to `docs/`.

## 1. PDB `minAvailable: 5`

- **Node failure:** the PDB does not guarantee five replicas. Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:131-132`). The docs say directly that a budget "does not truly guarantee" the minimum and use node failure as the example (`tasks/run-application/configure-pdb.md:148-156`).
- **Node drain:** this is the one case the PDB protects. `kubectl drain` uses the Eviction API. Rejected evictions are retried until the timeout runs out, so only one of six Pods can be evicted at a time (`disruptions.md:107-121`). Evicted Pods still get `terminationGracePeriodSeconds` (`disruptions.md:143-145`). Setting `AlwaysAllow` for unhealthy Pod eviction is recommended so that broken Pods don't block a drain (`disruptions.md:138-141`).
- **Rolling update:** the PDB does not limit it. Deployments "are not limited by PDBs when doing rolling upgrades"; the workload's own spec decides (`disruptions.md:134-137`). With `maxUnavailable: 2`, the update can take availability down to 4, which is below the PDB minimum (`concepts/workloads/controllers/deployment.md:1189-1199`).
- **Recommended:** `maxUnavailable: 0` with `maxSurge: 1` or `2`. This is allowed because both values may not be 0 at the same time (`deployment.md:1194, 1206`). Plan capacity for extra Pods: terminating Pods are not counted as available and keep using resources until their grace period ends (`deployment.md:327-332`).

## 2. Spreading across zones

- Use `topologyKey: topology.kubernetes.io/zone` and `maxSkew: 1` (`concepts/scheduling-eviction/topology-spread-constraints.md:76-126`).
- With `DoNotSchedule`, `maxSkew` is the largest allowed difference from the global minimum, and a Pod that would break it stays Pending. With `ScheduleAnyway`, the scheduler only prefers placements that reduce skew (same lines; `:292-294`; `:350-354`).
- Add `matchLabelKeys: [pod-template-hash]` so that each rollout revision is spread on its own (`:150-160`).
- **When a zone is unavailable:** with `DoNotSchedule`, replacement Pods may stay Pending instead of piling into the healthy zones. The scheduler only knows about zones that currently have nodes, so a zone scaled to zero nodes is not considered (`:605-623`). The spread is also not kept when Pods are removed (`:607-608`).
- **Choice:** use `DoNotSchedule` if strict spread matters more than capacity during a zone outage. Otherwise use `ScheduleAnyway`.

## 3. Probes for slow startup

- **startupProbe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time; the docs' example is 30×10 = 300 s. If it never succeeds, the container is killed and its restart policy applies (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **When the other probes begin:** liveness and readiness probes, and their initial delays, start only after the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:494-497`; probes task `:398-402`).
- **When traffic stops:** a failed readiness probe removes the Pod from Service endpoints (`pod-lifecycle.md:487-491`).
- **When a container restarts:** a failed liveness probe kills it (`:480-483`).
- Make the liveness check cheap and focused on deadlocks, with a higher `failureThreshold` than readiness. A badly designed liveness probe can cause cascading restarts under load (probes task `:20-48`). Don't make liveness depend on the database.

## 4. Termination and the 30-second grace period

- **preStop and the clock:** the grace-period countdown starts *before* preStop runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1700-1702`). If preStop is still running when the grace period ends, the kubelet adds a one-off 2 seconds (`pod-lifecycle.md:591-601`).
- **SIGTERM:** TERM is sent next. The image's STOPSIGNAL may replace it, and containers can receive it in any order (`:571, 603-610`).
- **SIGKILL:** KILL is sent when the grace period expires (`:572-574`). The default grace period is 30 s (`:595`).
- **Endpoints:** at the same time, terminating endpoints get `ready=false`, while `serving` still shows real readiness for draining (`:612-634`; `concepts/services-networking/endpoint-slices.md:100-117`).
- **Is 30 s enough?** It is not guaranteed. Requests that outlast the grace period minus preStop time are killed. Set the grace period from measured request length plus preStop time.

## 5. Resources

- **CPU limits** are enforced by throttling. **Memory limits** are enforced reactively by OOM kills (`concepts/configuration/manage-resources-containers.md:42-54`).
- If only a limit is set, the request defaults to the limit (`:62-66`).
- CPU limits can harm autoscaling, and memory limits above requests expose the whole node to OOM (`concepts/security/security-checklist.md:142-152`).
- **HPA dependency:** if any container lacks a CPU request, utilization "will not be defined and the autoscaler will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:99-102`).
- **Required:** CPU requests on every container, including sidecars.

## 6. HPA behaviour

- **Missing metrics and terminating Pods:** Pods being deleted are ignored, and Pods without metrics are set aside (`horizontal-pod-autoscale.md:153-161`).
- **Not-yet-ready Pods:** for CPU scaling, Pods that are not yet ready are also set aside. Readiness timing uses the initial-readiness delay (30 s) and the CPU initialization period (5 min) (`:163-179`).
- **Why scaling differs from the raw ratio:** missing metrics are counted as 100% for a scale-down and 0% for a scale-up. Not-yet-ready Pods count as 0% for a scale-up. If the recomputed ratio reverses direction or falls within tolerance, nothing happens. The status still shows the raw average (`:184-202`).
- **Default stabilization:** scale-down uses a 300-second window. Scale-up has no window and is limited to the larger of 100% or 4 Pods per 15 s (`:455-486`).
- The metrics API comes from a separately deployed Metrics Server (`:114-118`). A slow-starting app will show readiness-related dampening.

## 7. Least-privilege networking

- **Isolation:** Pods are non-isolated by default. A policy that selects a Pod with Ingress or Egress in `policyTypes` isolates that direction. Policies are additive (a union) and never conflict. A connection needs **both** egress allowed at the source and ingress allowed at the destination (`concepts/services-networking/network-policies.md:51-81`).
- **Plan:**
  - Default-deny both ingress and egress (`:234-262`).
  - Allow ingress to the API from the client or ingress tier.
  - Allow egress from the API to the database, and ingress at the database from the API.
  - Allow egress to DNS, which the docs recommend alongside default deny (`concepts/security/multi-tenancy.md:217-221`).
- **Prerequisite:** a network plugin that enforces NetworkPolicy. Without one, the resources "will have no effect" (`network-policies.md:45-49`; `multi-tenancy.md:232-234`). New policies may take time to apply (`network-policies.md:362-380`).

## 8. Secrets

- **base64 is not protection.** It is just an encoding (`tasks/inject-data-application/distribute-credentials-secure.md:17-29`).
- Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and so can anyone who can create Pods or Deployments in the namespace (`concepts/configuration/secret.md:35-40`).
- **Minimum steps:** encryption at rest, least-privilege RBAC, limiting which containers can read a Secret, and considering external secret stores (`:42-48`).
- **Encryption at rest:** configured through `EncryptionConfiguration`. Lock down the key file. An `identity` fallback still reads plaintext (`tasks/administer-cluster/encrypt-data.md:415-446`).
- **Why Pod-creation rights matter:** the right to create workloads implicitly grants access to Secrets and to every ServiceAccount in the namespace, so namespace boundaries are weak (`concepts/security/rbac-good-practices.md:100-120`).
- **Remove committed Secrets from Git.** The docs don't cover Git-specific tooling.

## 9. Storage reclaim policy

- **Existing PVs:** dynamic PVs take the class's `reclaimPolicy` when they are created; the default is `Delete` (`concepts/storage/storage-classes.md:126-135`). The docs say that if the class wasn't set correctly, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`). *My inference: changing the StorageClass later does not change existing PVs, so patch each PV.*
- **Retain vs Delete:** with **Retain**, deleting the PVC leaves the PV "Released" and the data and storage asset remain for manual cleanup (`:185-199`). With **Delete**, deleting the PVC removes the PV and the external storage asset (`:201-207`).
- **PVC deletion vs StatefulSet deletion or scaling:** deleting or scaling down a StatefulSet does **not** delete its volumes by default (`concepts/workloads/controllers/statefulset.md:47-53`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) changes this. It needs the `StatefulSetAutoDeletePVC` feature gate and does not apply when Pods are replaced after node failure (`:387-422`). Deleting the PVC itself can delete the data, depending on the reclaim policy (`tutorials/stateful-application/cassandra.md:241-246`).
- **Recommendation:** use `Retain` for database volumes.

## 10. Prioritized rollout and validation checklist

1. Move Secrets out of Git, enable encryption at rest, and tighten RBAC, including who can create Pods (Q8).
2. Confirm the network plugin enforces NetworkPolicy, then apply default-deny plus allow rules for clients, the database and DNS. Test both directions (Q7).
3. Set CPU requests on all containers, and deploy and verify Metrics Server (Q5, Q6).
4. Add a startup probe sized to measured worst-case startup, a readiness probe, and a cheap liveness probe (Q3).
5. Change the rollout to `maxUnavailable: 0` with `maxSurge` of 1–2, and reserve capacity for the surge (Q1).
6. Add zone topology spread with `matchLabelKeys`, and decide between `DoNotSchedule` and `ScheduleAnyway` (Q2).
7. Set the grace period above preStop time plus the longest request, and drain on `serving` (Q4).
8. Patch PVs to `Retain` and verify each PV's policy (Q9).
9. Rehearse a drain, a rollout, and the loss of a zone.

**Limits these documents do not guarantee, which still need application or cluster testing:**
- Whether long requests finish within any grace period: Kubernetes only sends KILL when it expires (Q4).
- Whether there is capacity in a zone, or whether a zone's node group can scale up from zero (`topology-spread-constraints.md:614-623`).
- Whether five replicas are enough during a node or zone failure, since the PDB doesn't cover involuntary loss (Q1).
- Whether the network plugin enforces policies and how fast they take effect (Q7).
- How the database behaves when connections are cut or reconnected. The supplied docs don't cover the database's own tolerance.
- Whether the storage driver supports `Delete`/`Retain` correctly (`persistent-volumes.md:203`).