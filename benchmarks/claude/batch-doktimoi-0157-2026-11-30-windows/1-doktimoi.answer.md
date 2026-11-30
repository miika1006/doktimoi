Evidence gathered for all ten questions; writing the memo now.

# Decision memo: production readiness of the API Deployment (Kubernetes v1.32 docs)

**Verdict:** Do not approve the design as proposed. The PDB and the rollout settings conflict. Networking and Secret handling are unsafe as defaults. Several protections that look guaranteed are actually best effort or depend on prerequisites. All paths below are relative to `docs/`.

## 1. PDB `minAvailable: 5` across failure, drain and rollout

- **Node failure (involuntary).** There is no guarantee. A PDB "does not truly guarantee" the specified count. A node failure while the app is at the minimum takes it below the budget. The budget "can only protect against voluntary evictions" (`tasks/run-application/configure-pdb.md:148-156`). Hardware failure and node-pressure eviction count as involuntary (`concepts/workloads/pods/disruptions.md:21-36`).
- **Node drain (voluntary, uses the Eviction API).** The PDB is honored here. With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time. If the PDB allows zero evictions, "the drain never completes" (`configure-pdb.md:158-162`). Evicted Pods still get their termination grace period (`disruptions.md:143-145`). By default a drain waits for unhealthy Pods to become healthy, so the docs recommend `AlwaysAllow` (`disruptions.md:138-141`). Even preemption treats PDBs as best effort only (`concepts/scheduling-eviction/pod-priority-preemption.md:230-238`).
- **Rolling update.** The PDB is not a guarantee. Deployments "are not limited by PDBs when doing rolling upgrades", although the Pods they take down do count against the budget (`disruptions.md:133-137`). Deleting a Deployment or a Pod also bypasses PDBs (`disruptions.md:61-65`). With `maxUnavailable: 2`, availability can drop to 4 (`concepts/workloads/controllers/deployment.md:1189-1199`), and any drain during that time is blocked.

**Recommendation:** Set `maxUnavailable: 0` and `maxSurge: 1`. `maxSurge` cannot be 0 when `maxUnavailable` is 0 (`deployment.md:1201-1205`). For the PDB, prefer `maxUnavailable: 1`, which "automatically responds to changes in the number of replicas" (`configure-pdb.md:174-176`). Add `unhealthyPodEvictionPolicy: AlwaysAllow`.

## 2. Zone spreading

Use a constraint with `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1` and `whenUnsatisfiable: DoNotSchedule`.

- **`maxSkew`** is the largest allowed difference between a domain's matching Pod count and the global minimum. This applies under `DoNotSchedule`. Under `ScheduleAnyway`, the scheduler only gives higher priority to placements that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:80-91`).
- **`topologyKey`** is a node label. Each distinct value is one domain (`topology-spread-constraints.md:113-118`).
- **`DoNotSchedule`** is the default and leaves the Pod unscheduled. **`ScheduleAnyway`** schedules it and only prefers low skew (`topology-spread-constraints.md:120-123`). That preference is weighed together with other scoring (`topology-spread-constraints.md:344-354`).
- **When a zone is unavailable:**
  - The scheduler learns zones only from existing nodes. A zone with zero nodes is not considered (`topology-spread-constraints.md:614-623`).
  - Balance is not maintained when Pods are removed (`topology-spread-constraints.md:605-609`).
  - `minDomains` counts missing eligible domains as a global minimum of 0, which can block scheduling (`topology-spread-constraints.md:93-112`).
  - **Trade-off (my inference):** `DoNotSchedule` can leave replacement Pods Pending during a zone outage. `ScheduleAnyway` keeps capacity up but may concentrate Pods in the surviving zones.

## 3. Probes for slow startup

- **Startup probe.** Add one using the same check, with `failureThreshold × periodSeconds` covering the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-318`).
- **When the other probes begin.** All other probes are disabled until the startup probe succeeds. If the startup probe fails, the container is killed and its restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:495-500`). In the 30 × 10 s example, the container is killed after 300 s, and liveness takes over after the first startup success (`configure-liveness-readiness-startup-probes.md:342-347`).
- **When traffic stops.** A readiness failure removes the Pod's IP from all matching Service endpoints, and the container is not restarted. Readiness defaults to `Failure` before its initial delay (`pod-lifecycle.md:483-489`).
- **When a container restarts.** A liveness failure kills the container and its restart policy applies (`pod-lifecycle.md:478-482`).

Liveness should detect deadlocks only. It should not fail because the database is unavailable. That last point is my design advice; the docs do not state it.

## 4. Termination order

1. The Pod is marked Terminating with its grace period (`pod-lifecycle.md:584-590`).
2. If a `preStop` hook exists, it runs first. The default grace period is 30 s. If the hook outlives the grace period, the kubelet grants a single 2 s extension, and long hooks require raising `terminationGracePeriodSeconds` (`pod-lifecycle.md:592-603`).
3. The grace-period countdown starts **before** `preStop` runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1702-1703`).
4. TERM is sent to PID 1 in each container, in arbitrary order (`pod-lifecycle.md:605-610`).
5. At the same time, endpoints are marked terminating with `ready=false`, so load balancers stop sending regular traffic. The `serving` condition reflects the Pod's actual readiness (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:100-117`).
6. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:636-640`).

**Is 30 s enough?** It is not guaranteed. Kubernetes only guarantees the kill deadline, not that requests finish. Set the grace period to at least the longest request time plus the `preStop` delay.

## 5. Resources

- **CPU limits** are enforced by throttling, a hard cap (`concepts/configuration/manage-resources-containers.md:43-46`).
- **Memory limits** are enforced reactively by OOM kills (`manage-resources-containers.md:48-54`).
- **A limit with no request** copies the limit as the request (`manage-resources-containers.md:63-67`).
- **Side effects.** CPU limits "can have unintended effects on auto-scaling". A memory limit set above the request can expose the node to OOM (`concepts/security/security-checklist.md:142-152`).
- **HPA dependency on requests.** HPA utilization is a percentage of the request. If any container lacks the request, utilization is undefined and HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-103`).

**Action:** Set a CPU request on every container. Set the memory request equal to the memory limit.

## 6. HPA behavior

- **Not-yet-ready Pods.** Readiness is judged using `initial-readiness-delay` (default 30 s) and `cpu-initialization-period` (default 5 min).
- **Missing metrics.** These are assumed to be at 100% of target when scaling down and 0% when scaling up.
- **Not-yet-ready Pods in a scale-up.** These are counted at 0%.
- **Direction check.** If the recomputed ratio reverses direction or falls within tolerance, HPA does nothing. Status still reports the raw average (`horizontal-pod-autoscale.md:167-202`).
- **Defaults.** The scale-down stabilization window is 300 s. Scale-up has no window, with policies of 100% or 4 Pods per 15 s (`horizontal-pod-autoscale.md:455-486`).

Scaling therefore differs from the raw ratio. Slow startup interacts with these readiness windows, so validate it with real startup times.

## 7. Least-privilege networking

- **Prerequisite.** A NetworkPolicy has no effect unless the network plugin implements it (`concepts/services-networking/network-policies.md:45-49`). With an unsupported CNI, policies are ignored (`concepts/security/multi-tenancy.md:230-234`).
- **Isolation.** Ingress and egress isolation are independent and only apply when a policy selects the Pod.
- **Additive policies.** Policies combine additively as a union, so they do not conflict.
- **Both ends.** A connection needs both source egress and destination ingress to allow it (`network-policies.md:51-81`).

**Plan:**
1. Start from default-deny for all traffic (`network-policies.md:254-262`).
2. Add a DNS allow rule, as the docs recommend (`multi-tenancy.md:217-221`).
3. Allow ingress to the API only from the ingress or client tier.
4. Allow egress from the API only to the database port.
5. Allow matching ingress on the database side.

## 8. Secrets

Base64 is not protection. Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. Anyone who can create a Pod, including indirectly through a Deployment, can read every Secret in that namespace. Required steps (`concepts/configuration/secret.md:35-53`):

- Enable encryption at rest.
- Grant least-privilege RBAC on Secrets.
- Restrict which containers can access each Secret.
- Consider an external secret store.

A raw key in `EncryptionConfiguration` only "moderately improves" security; KMS is preferred (`tasks/administer-cluster/encrypt-data.md:351-365`). Only newly written or updated Secrets get encrypted (`encrypt-data.md:523-528`).

Remove Secret values from Git. The docs do not explicitly cover Git storage; this follows from the points above.

## 9. Storage reclaim

- **Retain.** After the PVC is deleted, the PV becomes Released and needs manual cleanup. The external storage asset survives PV deletion (`concepts/storage/persistent-volumes.md:185-199`).
- **Delete.** Removes both the PV and the backing storage asset (`persistent-volumes.md:201-210`). Finalizers make sure the backend volume is deleted (`persistent-volumes.md:325-328`).
- **Inheritance.** Dynamically provisioned PVs inherit the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`; `reference/kubernetes-api/config-and-storage-resources/storage-class-v1.md:93-95`).
- **Changing the class later.** The docs say that otherwise the PV "must be edited or patched after it is created" (`persistent-volumes.md:205-210`). My inference is that changing the class does not rewrite existing PVs. Patch each one explicitly.
- **StatefulSets.** `persistentVolumeClaimRetentionPolicy` (`whenDeleted`, `whenScaled`) defaults to `Retain` and applies only when the StatefulSet is deleted or scaled down. A replacement after node failure keeps its PVC (`concepts/workloads/controllers/statefulset.md:387-436`).
- **Deleting a PVC directly** triggers the PV's own reclaim policy.

For database data, use `Retain` on the StorageClass and patch existing PVs.

## 10. Prioritized rollout checklist

1. **Secrets.** Enable KMS encryption at rest, rewrite existing Secrets, enforce least-privilege RBAC including Pod and Deployment create rights, and purge Secret values from Git.
2. **Storage.** Set `reclaimPolicy: Retain` and patch existing PVs; verify with `kubectl get pv`.
3. **Networking.** Confirm the CNI enforces NetworkPolicy. Apply default-deny plus allow rules for DNS, ingress and the database. Test that blocked paths actually fail.
4. **Rollout and PDB.** Set `maxSurge: 1` and `maxUnavailable: 0`. Use a PDB with `maxUnavailable: 1` and `AlwaysAllow`. Rehearse a drain during a rollout.
5. **Zone spreading.** Use a zone spread constraint (`maxSkew: 1`, `DoNotSchedule`) and simulate a zone loss.
6. **Probes.** Configure startup, readiness and liveness probes from measured startup times.
7. **Termination.** Add a `preStop` hook and size `terminationGracePeriodSeconds` from the longest request time.
8. **Resources and HPA.** Set CPU requests, choose memory request equal to limit, decide deliberately on CPU limits, and set HPA `minReplicas` ≥ 6. Load-test scale-up and scale-down.

**Limits these documents do not guarantee, which still need validation:**
- Requests finishing within the grace period. Only the kill deadline is guaranteed.
- Survival of involuntary disruptions such as a node or zone loss. The PDB does not cover them.
- Rescheduling during a zone outage. Spreading depends on existing nodes and is not rebalanced afterwards.
- NetworkPolicy enforcement, which depends on the CNI.
- HPA reacting fast enough given the readiness windows and the 300 s scale-down stabilization.
- Database failover and connection behavior. The supplied documents do not cover them.