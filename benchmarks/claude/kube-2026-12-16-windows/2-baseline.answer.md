I've finished reading the relevant docs and am writing the memo now.

# Decision memo: production API design (Kubernetes v1.32 docs)

**Decision: do not approve as proposed.** Approve after the P0 items in section 10. The main blockers are a rollout that can drop to four Pods, Secrets in Git, open networking, and unverified drain time and storage reclaim.

Labels: **[G]** documented behavior, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs. Recommendations and arithmetic are mine.

## 1. Disruption budget

No. The PDB guarantees five replicas in only one narrow sense.

- **Node failure [G]:** PDBs cannot prevent involuntary disruptions, though these count against the budget. Availability can fall below five.
- **Node drain [G]:** the Eviction API refuses evictions that would leave fewer than five healthy Pods. With six healthy, one may go at a time. Direct Pod deletion bypasses the PDB.
- **Rolling update [G]:** Deployments are not limited by PDBs. `maxUnavailable: 2` permits four available.

**Recommend [C]:** `maxUnavailable: 0`, `maxSurge: 1`, and a meaningful `minReadySeconds`. This needs spare capacity **[P]**, as terminating Pods can push usage beyond `replicas + maxSurge`. Prefer PDB `maxUnavailable: 1`, which follows HPA scaling. Consider `AlwaysAllow` so unhealthy Pods do not block drains.

Sources: `docs/concepts/workloads/pods/disruptions.md:62-65,107-121,130-141`; `docs/tasks/run-application/configure-pdb.md:131-132,148-155,174-176,266-274`; `docs/concepts/workloads/controllers/deployment.md:327-332,1191-1211,1325-1328`

## 2. Zone spreading

Start with `maxSkew: 1`, `topologyKey: topology.kubernetes.io/zone`, a selector matching the Pod labels, and `matchLabelKeys: [pod-template-hash]`. The target is 2/2/2.

- **`topologyKey` [G]:** nodes sharing that label value form one domain. Consistent labels are required **[P]**.
- **`maxSkew` [G]:** under `DoNotSchedule`, the maximum difference between the target domain and the global minimum.
- **`DoNotSchedule` [G]:** leaves a violating Pod unscheduled. **`ScheduleAnyway`** only prefers lower skew.

**Zone loss:** 2/2/2 becomes four available, already below five. By default, Pods stay bound for five minutes after a node becomes unreachable. If the failed zone's nodes remain registered, the default `nodeTaintsPolicy: Ignore` still counts them. The zone's minimum can then reach zero, leaving replacements Pending under `DoNotSchedule` (my inference). If the nodes are removed, the domain disappears.

**Recommend [C]:** `ScheduleAnyway` if recovery matters more than strict balance; otherwise `DoNotSchedule` with a tested zone-loss procedure. Spreading is not maintained after Pods are removed **[G]**. To keep five through a zone loss, 2/2/2 is insufficient; 3/3/3 leaves six.

Sources: `docs/concepts/scheduling-eviction/topology-spread-constraints.md:82-93,117-148,179-185,256-260,607-623`; `docs/concepts/scheduling-eviction/taint-and-toleration.md:274-282`

## 3. Probes

- **Startup [G]:** liveness and readiness do not begin until it succeeds. Set `failureThreshold × periodSeconds` above worst-case startup; 30 × 10s allows 300s. Exhausting it kills the container, subject to `restartPolicy`.
- **Readiness [G]:** failure removes the Pod from Service endpoints but does not restart it. It may check required back ends.
- **Liveness [G]:** reaching the failure threshold restarts the container. Check only unrecoverable process failure, because bad liveness probes can cause cascading failures.

**Recommend [C]:** keep database checks out of liveness. A database check in readiness can make all replicas unready together. Actual startup time is **[N]**.

Sources: `docs/concepts/workloads/pods/pod-lifecycle.md:479-497,524-528,546-557`; `docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-47,311-347,412-418`

## 4. Termination

**Order [G]:**

1. Deletion is recorded with a grace period, and the countdown begins before `preStop` runs.
2. `preStop` runs, then TERM is sent to process 1 in each container.
3. In parallel, the control plane updates endpoints. Terminating endpoints report `ready: false`; `serving` shows actual readiness. They are not removed immediately.
4. At expiry, remaining processes receive SIGKILL. A still-running `preStop` gets only a one-off two-second extension.

**Thirty seconds is not guaranteed to finish requests.** `preStop` consumes the same budget, so a 10s hook leaves about 20s. Set the grace period above `preStop` + longest permitted request + margin **[C]**. The application must handle TERM, stop accepting work, and drain **[P]**. Client and load-balancer propagation timing is **[N]**.

Sources: `docs/concepts/workloads/pods/pod-lifecycle.md:572-577,584-645`; `docs/reference/kubernetes-api/workload-resources/pod-v1.md:1008`; `docs/concepts/services-networking/endpoint-slices.md:93-115`

## 5. Resources

- **CPU request [G]:** informs scheduling, reserves CPU, and is the denominator for HPA utilization.
- **CPU limit [G]:** a hard ceiling enforced by throttling, not killing.
- **Memory limit [G]:** enforced reactively by OOM kill; a container may briefly exceed it.
- **Missing CPU request [G]:** if any container lacks one, the Pod's utilization is undefined and HPA takes no action for that metric. If only a limit is set and no admission default applies, the limit is copied as the request.

**Recommend [C]:** set CPU requests on every container, including sidecars, and size memory limits from load tests. Throttling could lengthen requests and startup, so test any CPU limit. Correct values are **[N]**.

Sources: `docs/concepts/configuration/manage-resources-containers.md:18-23,43-53,63-67`; `docs/tasks/run-application/horizontal-pod-autoscale.md:89-102`

## 6. HPA behavior

The raw formula is `ceil(currentReplicas × currentMetric / desiredMetric)`. Results differ because **[G]**:

- Ratios within the default 0.1 tolerance are skipped.
- Pods missing metrics are assumed at 100% of target for scale-down and 0% for scale-up.
- Not-yet-ready Pods count as 0% when scaling up, dampening it. CPU readiness handling uses default 30-second and 5-minute windows.
- If the recalculated ratio reverses direction or falls within tolerance, nothing happens.
- Downscale uses the highest recommendation from the previous 300 seconds by default. Scale-up has no stabilization, but rate policies apply.

HPA status reports the original utilization, so it can appear inconsistent with the action taken.

**Prerequisite [P]:** a resource metrics API, usually Metrics Server, installed separately. **Recommend [C]:** `minReplicas` of at least six and removal of `spec.replicas` from the manifest using the documented migration, because naive removal can drop the Deployment to one Pod. Whether CPU tracks long-request load is **[N]**.

Sources: `docs/tasks/run-application/horizontal-pod-autoscale.md:113-118,131-217,448-486,564-589`

## 7. Networking

Pods are non-isolated in both directions by default. Isolation starts, per direction, when a policy selects the Pod **[G]**. Policies are additive: the result is the union of allows, with no explicit deny or ordering. A Pod-to-Pod connection needs both source egress and destination ingress to allow it; replies are implicit.

**Recommend [C]:** default-deny both directions, then allow:

- ingress to the API port from named callers only;
- API egress to the database port, plus matching database ingress from API Pods;
- egress to cluster DNS on UDP and TCP 53, after confirming labels and any node-local cache.

**Limits:** without a supporting network plugin, policies have no effect **[P]**. Traffic from a Pod's own node cannot be blocked. Policies provide no TLS. The effect on existing connections is implementation-defined, and `ipBlock` behavior with rewritten addresses varies, so test the ingress and external database paths.

Sources: `docs/concepts/services-networking/network-policies.md:47-81,196-206,254-262,362-394,440-472`; `docs/concepts/security/multi-tenancy.md:217-220`; `docs/tasks/administer-cluster/dns-debugging-resolution.md:128,168`

## 8. Secrets

No. The docs describe a base64 credential as "obscured but not secret". Treat anything committed to Git as exposed: remove it and rotate (my recommendation).

- **Encryption at rest:** etcd storage is plaintext by default **[G]**. Configure a provider other than `identity` first in the list, then rewrite existing Secrets, since enabling it does not prove old data was migrated **[C]**. This does not protect Git copies or stop authorized API reads.
- **RBAC [C]:** use namespace-scoped, minimal roles without wildcards. `list` and `watch` reveal contents just as `get` does.
- **Pod creation [G]:** anyone who can create Pods or Deployments in a namespace can read its Secrets and use any of its ServiceAccounts. Treat it as Secret access and separate trust levels by namespace.

Consider an external secret store.

Sources: `docs/concepts/configuration/secret.md:35-48,305-307`; `docs/tasks/administer-cluster/encrypt-data.md:55-73,590-607`; `docs/concepts/security/rbac-good-practices.md:27-36,95-120`

## 9. Storage

A StorageClass policy is applied to PVs **when dynamically created**, so changing the class should not be expected to alter existing PVs; edit or patch each PV. Whether the class field can be edited in place is **[N]**.

| Policy | After PVC deletion [G] |
|---|---|
| `Delete` (dynamic default) | PV and backing asset removed, where the plugin supports it |
| `Retain` | PV becomes "released", data remains, manual reclaim needed |

**PVC versus StatefulSet [G]:** PVC deletion triggers the PV policy, postponed while a Pod uses the claim. Deleting or scaling down a StatefulSet keeps PVCs by default. `whenDeleted: Delete` or `whenScaled: Delete` removes the PVCs, after which the PV policy decides the data's fate.

**Recommend [C]:** `Retain` on database PVs, default StatefulSet retention, and `WaitForFirstConsumer` for zonal storage if the driver supports it. `Retain` is not a backup.

Sources: `docs/concepts/storage/storage-classes.md:128-135,177-195`; `docs/concepts/storage/persistent-volumes.md:133-136,180-210`; `docs/concepts/workloads/controllers/statefulset.md:52-54,397-423,438-445`

## 10. Prioritized checklist

**P0, before production**
1. Remove Secrets from Git and rotate; enable and verify encryption; audit Secret and workload-creation rights (8).
2. Patch existing database PVs to `Retain`; test a restore (9).
3. Set the rollout to 0 unavailable/1 surge; fix the PDB (1).
4. Add probes and size the grace period from measured latency (3, 4).
5. Set CPU requests on all containers; confirm metrics are available (5, 6).

**P1, staged in non-production**

6. Confirm plugin enforcement, then apply allow rules before default-deny. Test DNS, database, and a connection that must fail (7).
7. Apply zone spreading; verify labels and spare capacity (2).

**P2, validate under load**

8. Roll out during long requests; expect at least five available and no dropped requests.
9. Drain a node, then simulate node and zone loss; record the availability floor and Pending Pods.
10. Load-test scale-up and scale-down, watching throttling, OOM kills, and database connections.

**Not guaranteed by these documents:**
- requests complete within any chosen grace period;
- five replicas survive node or zone failure;
- the network plugin enforces policies as intended;
- surge and failover capacity exists;
- the database tolerates HPA-driven connection growth, or fails over and restores correctly;
- the storage driver supports the required topology and deletion behavior.