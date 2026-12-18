# Decision memo: six-replica API on Kubernetes v1.32

**Recommendation:** Do not approve the design as written. The PDB conflicts with the rollout settings. The design also assumes guarantees the docs do not give: about node failure, the 30-second shutdown, autoscaling and Secret safety. Each answer below is tagged as a **Guarantee** (documented behaviour), **Config** (a setting you choose), **Prereq** (something that must exist first) or **Not established** (the docs don't say). All paths are under `docs/`.

## 1. Does the PDB keep five replicas available?

- **Node failure: no.** Hardware loss, a VM disappearing, a kernel panic or a network partition are *involuntary* disruptions (`concepts/workloads/pods/disruptions.md:26-34`). PDBs cannot prevent these, although they count against the budget (`disruptions.md:130-131`).
- **Node drain: yes, for evictions.** Draining uses the eviction API, which respects the PDB. With `minAvailable: 5` out of 6, only one Pod can be evicted at a time. If `minAvailable` equals the replica count, a drain never completes (`tasks/run-application/configure-pdb.md:157-161`). The docs recommend the `AlwaysAllow` unhealthy-pod eviction policy; by default, a drain waits for the Pods to become healthy. Evicted Pods still get their full grace period (`disruptions.md:137-145`).
- **Rolling update: no.** Rolling-update Pods count against the budget, but a Deployment is not limited by PDBs during the update. Its own strategy fields control it instead (`disruptions.md:133-136`).
- **Conflict:** `maxUnavailable: 2` allows the old ReplicaSet to drop straight away to replicas minus 2, which is four (`concepts/workloads/controllers/deployment.md:1189-1199`). That breaks the five-replica goal.
- **Recommended Config:** `maxUnavailable: 0` with `maxSurge: 1` (or more). Both values cannot be 0 at the same time, and the defaults are 25% each (`deployment.md:1189-1212`). During a rollout, terminating Pods are not counted as available, so resource use can go above replicas + maxSurge (`deployment.md:327-332`).

## 2. Spreading replicas across zones

- **topologyKey** names the node label that defines a domain, for example `topology.kubernetes.io/zone` (`reference/kubernetes-api/workload-resources/pod-v1.md:224-228`; `concepts/scheduling-eviction/topology-spread-constraints.md:117-122`).
- **maxSkew** is required and must be greater than zero. With `DoNotSchedule`, it caps how far any zone's matching-Pod count may exceed the smallest zone's count (the global minimum). With `ScheduleAnyway`, it only makes the scheduler prefer placements that reduce the imbalance (`topology-spread-constraints.md:78-93`).
- **DoNotSchedule** is the default and leaves a Pod Pending if the constraint can't be met (`topology-spread-constraints.md:123-126`, `:292-295`). **ScheduleAnyway** keeps Pods schedulable, but its preference is weighed against other scheduling priorities (`:350-354`).
- **Config:** `maxSkew: 1`, the zone key, `DoNotSchedule`, and a `labelSelector` that matches the Pod template's own labels (`:476-499`).
- **Zone unavailable:**
  - Nodes without the topology label are skipped entirely (`:476-490`).
  - Conflicting or impossible constraints leave Pods Pending until you raise `maxSkew` or switch to `ScheduleAnyway` (`:392-425`).
  - If fewer eligible zones exist than `minDomains`, the global minimum is treated as 0 (`:95-116`).
  - **Not established:** the retrieved docs don't describe Pods being automatically rebalanced after a zone comes back. Validate this with a zone-loss drill.

## 3. Probes for slow startup

- **Startup probe (Config):** use the same check as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup time, for example 30 × 10 = 300 seconds. If it never succeeds, the container is killed and its restart policy applies (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **When the other probes begin (Guarantee):** liveness and readiness are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:476-500`).
- **When traffic stops:** a failed readiness probe removes the Pod's IP from all matching Services. Readiness starts as `Failure` before the initial delay (`pod-lifecycle.md:487-492`).
- **When a container restarts:** a failed liveness probe kills the container (`:480-484`).
- **Config:** give liveness a higher `failureThreshold` than readiness, so the Pod is marked not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).

## 4. Termination order

1. The Pod is marked Terminating and the grace-period clock starts (`pod-lifecycle.md:584-589`).
2. The `preStop` hook runs. The default grace period is 30 seconds. If the hook overruns, the kubelet grants a one-off 2-second extension (`:590-601`).
3. SIGTERM (or the image's STOPSIGNAL) is sent to each container, in arbitrary order (`:571`, `:603-611`).
4. When the grace period expires, SIGKILL is sent to any remaining processes (`:572-576`).
5. **In parallel** with the kubelet's shutdown, the control plane starts taking the Pod out of EndpointSlices. Terminating endpoints stay listed but with `ready: false`, so regular traffic isn't routed to them; a `serving` condition is available for draining (`:613-632`).

**Not guaranteed:** nothing in the docs says 30 seconds is long enough for long requests. Set `terminationGracePeriodSeconds` to cover the `preStop` time plus your longest request, measured in testing.

## 5. CPU, memory and HPA

- **CPU limits** are enforced by throttling: the container cannot use more CPU than its limit (`concepts/configuration/manage-resources-containers.md:36-48`).
- **Memory limits** are enforced reactively by OOM kills, and only once the kernel detects memory pressure (`:50-55`).
- **Missing requests:** HPA calculates utilization as a percentage of the container's request. If any container in the Pod lacks a CPU request, utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **Prereq:** a metrics API, usually Metrics Server, which must be deployed separately (`:113-118`).

## 6. HPA behaviour

- **Not-yet-ready Pods:**
  - Pods that are unready, or whose latest metric predates readiness, are set aside (`horizontal-pod-autoscale.md:131-165`).
  - The "not yet ready" timing is controlled by two flags: an initial readiness delay (default 30 seconds) and a CPU initialization period (default 5 minutes) (`:167-178`).
  - For scale-up, not-yet-ready Pods are assumed to use 0% (`:188-191`).
- **Missing metrics:** these Pods are assumed to use 100% for scale-down and 0% for scale-up (`:183-186`).
- **Why the result can differ from the raw ratio:**
  - The ratio is recalculated with those assumptions. If it reverses direction or falls within the tolerance (0.1 by default), nothing happens (`:131-150`, `:193-197`).
  - Status still reports the original, unadjusted value (`:199-202`).
- **Downscale stabilization:** 300 seconds by default. Scale-up has no window and can add up to 4 Pods or 100% every 15 seconds (`:457-486`).
- **Interaction with question 3:** a slow-starting Pod adds capacity late, and its readiness affects scaling. Validate both together.

## 7. Least-privilege networking

- **Isolation (Guarantee):** a Pod is isolated for ingress or egress only when some policy selects it with that direction in `policyTypes`. Allowed connections are then the additive union of all matching policies, and reply traffic is implicitly allowed (`concepts/services-networking/network-policies.md:53-77`).
- **Both ends of a connection:** the source's egress policy and the destination's ingress policy must both allow it (`:79-81`).
- **Prereq:** a network plugin that implements NetworkPolicy. Without one, policies have no effect (`:47-49`).
- **Config:**
  - Default-deny ingress and egress for the namespace.
  - Ingress allowed from the ingress tier.
  - Egress allowed to the database port, using selectors or an `ipBlock` for external IPs (`:115-151`, `:190-194`).
- **DNS (Not established):** the retrieved docs give no DNS-specific rule. It follows (my inference, not stated in the docs) that once egress is isolated, DNS traffic must be explicitly allowed. Test name resolution.

## 8. Secrets

- **Base64 is not protection.** Encoded values are "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default (`secret.md:35-37`).
- **Committing base64 Secrets to Git:** the docs reviewed don't cover this directly. Because base64 is not protection, treat those values as exposed.
- **Required steps from the docs:**
  - Enable encryption at rest.
  - Set least-privilege RBAC on Secrets.
  - Restrict Secret access to specific containers.
  - Consider an external Secret store (`secret.md:42-48`; `tasks/administer-cluster/securing-a-cluster.md:253-265`).
- **RBAC:** `get`, `list` and `watch` all reveal Secret contents (`reference/access-authn-authz/authorization.md:93-97`; `concepts/security/rbac-good-practices.md:95-98`).
- **Pod creation:** anyone allowed to create a Pod in a namespace can read every Secret there, including indirectly by creating a Deployment (`secret.md:38-40`). Namespace boundaries are weak (`rbac-good-practices.md:117-120`), and privileged containers can read all Secrets used on their node (`secret.md:669-674`).

## 9. Storage reclaim policy

- **How dynamic PVs get their policy:** they take the StorageClass's `reclaimPolicy`, which defaults to `Delete`. Manually created PVs keep the policy they were given at creation (`concepts/storage/storage-classes.md:128-135`).
- **Changing the StorageClass:** the docs say that if the class doesn't meet expectations, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). I infer from this that changing the class does not change existing PVs; patch each PV.
- **Delete** removes both the PV object and the external storage asset (`persistent-volumes.md:203-206`).
- **Retain** keeps the PV in a "Released" state after its PVC is deleted, and cleanup is manual (`persistent-volumes.md:187-199`).
- **PVC deletion is what triggers reclaim.** Deleting or scaling down a StatefulSet does *not* delete its volumes (`concepts/workloads/controllers/statefulset.md:52-55`).
- **Optional StatefulSet policy:** `persistentVolumeClaimRetentionPolicy` (`whenDeleted` and `whenScaled`, both default `Retain`) applies only to StatefulSet deletion or scale-down, not to node failure. It requires the `StatefulSetAutoDeletePVC` feature gate (`statefulset.md:389-436`).
- **Config:** use `Retain` for database data.

## 10. Prioritized checklist

1. **Secrets:** remove the plaintext/base64 Secrets from Git and rotate them. Enable encryption at rest. Restrict RBAC on Secrets and on Pod/Deployment creation (Q8).
2. **Rollout:** set `maxUnavailable: 0`, `maxSurge: 1`, keep the PDB at `minAvailable: 5`, and use the `AlwaysAllow` unhealthy-pod eviction policy. Test a node drain (Q1).
3. **Probes:** add a startup probe sized to the measured worst-case startup, plus separate readiness and liveness probes (Q3).
4. **Termination:** add a `preStop` hook and size the grace period from the measured longest request. Verify no 5xx errors during a rollout (Q4).
5. **Resources:** set CPU and memory requests and a memory limit. Decide on a CPU limit only after measuring throttling (Q5).
6. **Autoscaling:** deploy Metrics Server, then load-test HPA alongside slow startup (Q6).
7. **Zones:** add the spread constraint and run a zone-loss drill (Q2).
8. **Networking:** confirm the CNI enforces NetworkPolicy, apply default-deny plus allow-lists, and test DNS and database access (Q7).
9. **Storage:** set reclaim to `Retain` and patch existing PVs (Q9).

**Limits that still need validation:**

- That 30 seconds, or any grace period, finishes in-flight requests.
- That the CNI actually enforces policies, including DNS egress.
- Actual startup time compared with the probe budget.
- Scheduling and capacity when a zone is lost, and what happens when it returns.
- HPA responsiveness given the 300-second downscale window and slow readiness.
- The database's own failover and consistency, which these docs don't cover.