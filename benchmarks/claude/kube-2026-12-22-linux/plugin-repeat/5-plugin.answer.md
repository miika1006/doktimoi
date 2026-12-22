I have enough evidence now and am writing the memo.

# Decision memo: six-replica, three-zone API on Kubernetes v1.32

**Verdict:** Don't approve the design as proposed. The PDB and the rollout settings contradict each other. Shutdown, network isolation, secret protection and data retention all depend on configuration or cluster prerequisites that the design doesn't supply. Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs. Paths are relative to `docs/`.

## 1. Does the PDB guarantee five replicas?

**No, in none of the three cases.**

- **Node failure:** this is an involuntary disruption. PDBs "cannot prevent" these, although they "do count against the budget" [G] (`concepts/workloads/pods/disruptions.md:130-131`).
- **Node drain:** `kubectl drain` uses the Eviction API, which respects PDBs. Rejected evictions are retried until the Pods terminate or a timeout is reached [G] (`disruptions.md:107-116`). With 6 replicas and minAvailable 5, only one Pod can be evicted at a time (`disruptions.md:118-121`). If one Pod is already unhealthy, the default behavior waits for Pods to become healthy. The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy [C] (`disruptions.md:138-141`). Budgets that allow zero evictions make a drain never complete (`tasks/run-application/configure-pdb.md:157-161`).
- **Rolling update:** Deployments "are not limited by PDBs when doing rolling upgrades." Failure handling is set in the workload spec instead (`disruptions.md:133-136`). maxUnavailable 2 lets availability fall to 4 of 6. `maxUnavailable` sets how many Pods may be unavailable during the update (`concepts/workloads/controllers/deployment.md:1191-1199`).

**Recommendation [C]:** set `maxUnavailable: 0` (or 1) and `maxSurge: 1`, so the rollout respects the floor of 5. maxUnavailable can't be 0 if maxSurge is also 0 (`deployment.md:1191-1194`). Surge Pods need spare capacity, which is **[N]**.

## 2. Zone spreading

- `maxSkew` must be greater than 0. With `DoNotSchedule`, it is the maximum allowed difference from the global minimum. With `ScheduleAnyway`, the scheduler only prefers placements that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:82-93`).
- `topologyKey` is a node-label key, and each value is a separate domain (`:114-119`).
- `DoNotSchedule` is the default and leaves a Pod unscheduled when the constraint can't be met. `ScheduleAnyway` still schedules the Pod (`:121-124`). That preference is weighed together with other scheduling priorities (`:350-354`).
- If you set no constraints, the built-in defaults are zone `maxSkew: 5` with `ScheduleAnyway` (`:537-547`). That is far too loose for 6 Pods in 3 zones.

**Recommendation [C]:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, plus a softer hostname constraint.

**When a zone is unavailable:** the scheduler learns domains only from existing nodes. A zone with zero nodes isn't considered (`:614-619`). Constraints aren't guaranteed to stay satisfied when Pods are removed (`:607-611`).

- With `DoNotSchedule`, replacement Pods may stay Pending (inference).
- With `ScheduleAnyway`, they pile into the surviving zones.

Either choice is a trade-off to decide deliberately. With 2 Pods per zone, losing a zone leaves 4 Pods. That is below the PDB's 5, and a PDB can't prevent it (see Q1).

## 3. Probes for slow startup

- **startupProbe:** while it is defined, all other probes are disabled until it succeeds. If it fails, the container is killed and the restart policy applies [G] (`concepts/workloads/pods/pod-lifecycle.md:492-497`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35`). Size `failureThreshold × periodSeconds` to cover the worst-case startup [C] (`configure-liveness-readiness-startup-probes.md:313-318`). For example, 30 × 10 gives 300 s; if it never succeeds, the container is killed at 300 s (`:342-347`).
- **readinessProbe:** controls when traffic stops. On failure, the Pod's IP is removed from the endpoints of matching Services. Readiness is `Failure` before the initial delay (`pod-lifecycle.md:485-490`).
- **livenessProbe:** controls when a container restarts. On failure, the container is killed and restarted (`pod-lifecycle.md:479-483`).
- Liveness and readiness delays start only after the startup probe succeeds (`configure-liveness-readiness-startup-probes.md:398-402`).
- Long requests mean a liveness check must not depend on request load. The right thresholds are **[N]**.

## 4. Termination

The documented sequence:

1. The Pod is marked Terminating and the grace-period clock starts.
2. The `preStop` hook runs. The default grace period is 30 s. If the hook is still running when the period expires, there is a single 2-second extension. If the hook needs longer, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:584-601`).
3. SIGTERM is sent to PID 1. Containers receive it in arbitrary order (`:603-610`).
4. When the grace period expires, KILL is sent (`:572-574`).
5. In parallel, the control plane evaluates removing the Pod from its EndpointSlices. Terminating endpoints are marked `ready: false` and stay visible through the `serving` condition (`:612-631`; `concepts/services-networking/endpoint-slices.md:104-106`).
6. Eviction also honors `terminationGracePeriodSeconds` (`disruptions.md:143-145`).

**Is 30 s enough?** Not guaranteed [N]. The preStop hook consumes part of the same clock. Endpoint removal runs in parallel with shutdown, not before it. The longest request duration is unknown. Set the grace period above preStop time plus the longest request plus drain time.

## 5. Resources

- CPU limits are enforced by throttling, and they are a hard limit [G] (`concepts/configuration/manage-resources-containers.md:43-46`).
- Memory limits are enforced reactively by OOM kills, and only under memory pressure (`:48-54`).
- Usage above a request is allowed when the node has capacity (`:29-30`).
- HPA computes utilization as a percentage of the **request**. If any container lacks that request, utilization is undefined and the HPA "will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-102`; `:257-260`).

**Required [C]:** CPU requests on every container. A CPU limit can throttle long requests, so it needs testing [N].

## 6. HPA behavior

- Pods with missing metrics are set aside. Not-ready Pods, or Pods whose latest metric predates readiness, are also set aside (`horizontal-pod-autoscale.md:160-165`).
- Missing-metric Pods are then counted as 100% of target for a scale-down and 0% for a scale-up. Not-ready Pods count as 0% for a scale-up (`:183-191`).
- If the recomputed ratio reverses direction or falls within tolerance (default 0.1), nothing happens (`:193-197`; `:141-143`).
- The status still shows the original utilization (`:199-202`).
- Readiness windows: the initial-readiness delay defaults to 30 s and the CPU initialization period to 5 min (`:167-181`). Slow startup interacts with both.
- Downscale stabilization defaults to 300 s. Scale-up has no window and adds at most 4 Pods or 100% every 15 s (`:480-486`).

So actual scaling can differ from the raw ratio. The metrics source, Metrics Server, is a separately launched add-on [P] (`:113-118`).

## 7. Network policy

- **Prerequisite:** a NetworkPolicy-capable network plugin is required. Without one, policies "have no effect" [P] (`concepts/services-networking/network-policies.md:47-49`; `concepts/security/multi-tenancy.md:231-234`).
- **Isolation:** a Pod becomes isolated in one direction only when a policy selecting it lists that type in `policyTypes`. Allowed rules then combine additively, and reply traffic is implicitly allowed (`network-policies.md:59-65`).
- **Both ends:** the source's egress and the destination's ingress must both allow a connection (`:79-81`).

**Plan [C]:**

1. Apply a namespace default-deny for both ingress and egress (`:256-262`).
2. Allow ingress to the API from its callers.
3. Allow egress from the API to the database on its port only. Rules match `to` and `ports` together (`:120-122`).
4. Allow ingress on the database side as well.

Avoid allow-all-egress policies: because rules are additive, no other policy can then deny egress (`:246-252`).

**DNS:** the retrieved docs don't give a DNS policy recipe [N]. By inference, egress isolation blocks DNS lookups unless you explicitly allow traffic to the cluster DNS.

## 8. Secrets

base64 is not protection. Secrets are stored **unencrypted** in etcd by default. Anyone with API or etcd access can read them (`concepts/configuration/secret.md:35-37`).

**Required steps [C/P]:**

- Encryption at rest (`secret.md:42-48`). Verify the stored prefix, such as `k8s:enc:aescbc:v1:` (`tasks/administer-cluster/encrypt-data.md:574-577`).
- Re-encrypt Secrets that already exist (`tasks/manage-kubernetes-objects/storage-version-migration.md:89-90`).
- Least-privilege RBAC. `get`, `list` **and** `watch` all reveal Secret contents (`concepts/security/rbac-good-practices.md:95-98`).

**Why Pod-create permission matters:** permission to create Pods, or a Deployment, grants implicit access to every Secret in the namespace. It also grants the API access of any ServiceAccount there (`secret.md:37-40`; `rbac-good-practices.md:102-109`). Namespace boundaries are weak (`:117-120`).

Base64 Secrets in Git are a separate exposure. These docs don't describe a Git-side remedy beyond external secret stores [N].

## 9. Storage reclaim policy

- Dynamically provisioned PVs inherit the StorageClass `reclaimPolicy`, which defaults to `Delete`. Otherwise "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`; `concepts/storage/storage-classes.md:128-135`).
- **What a StorageClass change does to existing PVs:** by inference, nothing. Existing PVs need individual patching.
- **Delete:** removes both the PV and the external storage asset (`persistent-volumes.md:203-205`). Finalizers make sure the backing storage is deleted first (`:255-256`).
- **Retain:** deleting the PVC leaves the PV "released" and not reusable. An administrator then deletes the PV, cleans the data and deletes the asset by hand (`:187-199`).
- **PVC deletion vs StatefulSet deletion/scaling:**
  - Deleting a **PVC** triggers the PV's reclaim policy.
  - Deleting or scaling down a **StatefulSet** does not delete volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`).
  - `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`) needs the `StatefulSetAutoDeletePVC` feature gate [P]. It defaults to `Retain` and applies only to StatefulSet deletion or scale-down, not node failure (`statefulset.md:391-421`).

**For database data, use Retain [C].**

## 10. Prioritized rollout and validation checklist

1. **Security first:**
   - Enable encryption at rest and re-encrypt existing Secrets.
   - Remove base64 Secrets from Git.
   - Apply RBAC limits on `get`/`list`/`watch` and on Pod/Deployment creation.
2. **Storage:** set Retain on the database StorageClass, and patch existing PVs.
3. **Network:**
   - Confirm the CNI enforces NetworkPolicy.
   - Apply default-deny, then the ingress, egress and DNS allowances.
   - Test both ends of each connection.
4. **Probes:** add a startup probe sized to the measured worst-case startup, plus readiness and liveness probes.
5. **Termination:** add a preStop hook and raise the grace period above the longest request.
6. **Availability:**
   - Use maxUnavailable 0 with maxSurge 1.
   - Set the PDB with the `AlwaysAllow` unhealthy-Pod eviction policy.
   - Add zone spread constraints with maxSkew 1.
7. **Autoscaling:** CPU requests on all containers, Metrics Server installed, and an HPA minimum that keeps the zone-spread and PDB numbers consistent.
8. **Validation:** run drain, rollout and simulated zone-loss drills.

**Limits that still need application or cluster validation [N]:**

- Whether the longest request actually finishes within the grace period, including how long load balancers take to stop sending traffic.
- Worst-case startup time and probe thresholds under load.
- Spare capacity for surge and replacement Pods in each zone, and the node autoscaler's handling of empty zones.
- CPU-limit throttling effects on latency.
- Whether the CNI actually enforces NetworkPolicy, and DNS reachability once egress is isolated.
- Database failover and zone attachment. Volumes can't attach across zones (`reference/labels-annotations-taints/_index.md:1118-1120`).