# Decision memo: API Deployment design review, checked against the Kubernetes v1.32 docs

**Recommendation: not approved as proposed.** The PDB and rollout settings conflict with each other. The 30-second termination budget is not shown to be long enough for long requests. Networking and Secret handling fall below what the docs recommend. Each point is labelled as one of: **guarantee** (documented behaviour), **config** (a choice the team makes), **prereq** (something the cluster must provide), or **not established** (the docs don't say).

## 1. Does the PDB keep five replicas available?

**Guarantee:** a PDB limits only *voluntary* disruptions. Clients must go through the Eviction API for it to apply (`concepts/workloads/pods/disruptions.md:100-110`).

- **Node failure:** hardware failure, VM loss, kernel panic, network partition and node-pressure eviction are *involuntary* (`disruptions.md:21-35`). "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:132-133`). If one node hosts two replicas, availability drops to 4 and the PDB can't stop it.
- **Node drain:** `kubectl drain` uses eviction and retries when an eviction is refused (`disruptions.md:112-117`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time. The drain then waits until a replacement Pod is ready, which will be slow here (`disruptions.md:119-122`; worked example in `disruptions.md:201-210`). If `minAvailable` ever equals the replica count, for example after the HPA scales down to 5, a drain "never completes" (`tasks/run-application/configure-pdb.md:157-161`). The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:139-142`).
- **Rolling update:** Pods taken down by a rollout count against the budget, but "Deployment and StatefulSet are not limited by PDBs when doing rolling upgrades" (`disruptions.md:135-138`). With `maxUnavailable: 2`, availability can deliberately drop to 4 (`concepts/workloads/controllers/deployment.md:1190-1201`).

**Recommended config:** set `maxUnavailable: 0` and `maxSurge: 1` (or 2). Surge is allowed when unavailable is 0 (`deployment.md:1203-1208`). Use a PDB of `maxUnavailable: 1` rather than an absolute `minAvailable`, so it stays workable when the HPA changes the replica count.

## 2. Spreading replicas across zones

- `topologyKey: topology.kubernetes.io/zone` makes each zone a scheduling domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-123`).
- `maxSkew: 1` means the number of matching Pods in any zone may exceed the smallest zone's count (the "global minimum") by at most 1 (`topology-spread-constraints.md:82-93`). Six replicas therefore land 2/2/2.
- **`DoNotSchedule` vs `ScheduleAnyway`:** `DoNotSchedule` (the default) leaves a Pod unscheduled if placing it would break the skew. `ScheduleAnyway` places it anyway and only prefers lower skew (`topology-spread-constraints.md:124-126`). Even under `DoNotSchedule` the cluster "can still be imbalanced, but scheduler won't make it *more* imbalanced" (`reference/kubernetes-api/workload-resources/pod-v1.md:233`).
- **Cluster defaults** are only `ScheduleAnyway` with a zone `maxSkew: 5` (`topology-spread-constraints.md:532-547`), so you need explicit constraints.

**Zone outage (inference, not documented):** if the failed zone still counts as a domain with 0 Pods, the global minimum becomes 0. Under `DoNotSchedule`, replacement Pods would then stay Pending rather than double up in the healthy zones. `ScheduleAnyway` would let them schedule.

**Documented limits:** constraints are not maintained when Pods are removed (`topology-spread-constraints.md:605-611`). Domains are discovered only from existing nodes (`topology-spread-constraints.md:614-623`).

**Config:** use `DoNotSchedule` for the zone key, plus a `ScheduleAnyway` constraint on hostname. Run a zone-loss test, because the outage behaviour above is not documented.

## 3. Probes for slow startup

**Guarantees:**
- **Startup probe:** while it is configured, all other probes are disabled until it succeeds. If it fails, the kubelet kills the container and the restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:492-497`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35`).
- **Readiness probe:** when it fails, the Pod's IP is removed from all matching Service endpoints, so traffic stops. The container is not restarted, and readiness defaults to `Failure` before the initial delay (`pod-lifecycle.md:485-490`; `configure-liveness-readiness-startup-probes.md:419-420`).
- **Liveness and startup probes:** after `failureThreshold` failures (default 3) the container is restarted, honouring `terminationGracePeriodSeconds` (`configure-liveness-readiness-startup-probes.md:413-418`).

**Config:** size the startup probe's `failureThreshold × periodSeconds` to cover the worst measured startup time. Use a cheap readiness endpoint. Point liveness at the same endpoint but with a higher `failureThreshold`, so the Pod shows as not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`). Don't make liveness depend on the database (inference: a database outage would otherwise restart every replica).

## 4. Termination order, and whether 30 seconds is enough

**Guarantee, in order** (`pod-lifecycle.md:579-640`):
1. The Pod is marked Terminating, and the grace-period clock starts at that point.
2. The `preStop` hook runs, inside the same grace period (default 30 s). If it overruns, the kubelet allows one extra 2 seconds.
3. SIGTERM is sent to PID 1 in each container, in arbitrary order.
4. At the same time, the control plane updates EndpointSlices. Terminating endpoints stay listed with `ready=false`, so load balancers stop sending them regular traffic. The `serving` condition can be used for draining (see also `concepts/services-networking/endpoint-slices.md:86-89, 119-124`).
5. When the grace period expires, SIGKILL is sent.

**Not guaranteed:** the docs say that if `preStop` needs longer, "you must modify `terminationGracePeriodSeconds`" (`pod-lifecycle.md:600-603`). Nothing in them shows that 30 seconds covers your longest request.

**Config:** set the grace period to at least (`preStop` delay + longest request + a margin). Note that evictions honour this value too (`disruptions.md:144-146`), so a longer grace period also slows drains.

## 5. Resources

**Guarantees:**
- **CPU limits** are enforced by throttling: the container is slowed down, not killed (`concepts/configuration/manage-resources-containers.md:43-46`).
- **Memory limits** are enforced reactively by the OOM killer, and only under memory pressure (`manage-resources-containers.md:48-53`).
- **No memory limit:** the container can use all of the node's memory, and it is more likely to be chosen when the OOM killer runs (`tasks/configure-pod-container/assign-memory-resource.md:304-309`).
- **HPA and CPU requests:** HPA utilization is measured as a percentage of the container's *request*. If any container in the Pod has no CPU request, utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-103`).

**Config:** set CPU requests on every container, including sidecars. Set memory requests and limits.

**Not established:** whether CPU limits will cause throttling-related latency for long requests. Load-test this.

## 6. HPA behaviour

**Guarantees** (`horizontal-pod-autoscale.md:150-202`):
- Pods with a deletion timestamp are ignored, and failed Pods are discarded.
- Pods with missing metrics, and not-yet-ready Pods (for CPU), are set aside when the base ratio is computed.
- Missing metrics are then counted as 100% of target when scaling down and 0% when scaling up.
- Not-yet-ready Pods are counted as 0% when scaling up.
- The ratio is recomputed. If it reverses direction or falls within tolerance (0.1 by default), nothing happens. The status still reports the *original* utilization.
- The readiness timing windows are set by flags: 30 seconds for the initial readiness delay and 5 minutes for the CPU initialization period.

**Default downscale stabilization:** 300 seconds (`horizontal-pod-autoscale.md:461-482`).

For these reasons, actual scaling can lag or undershoot the raw ratio. Slow startup makes this worse.

**Prereq:** Metrics Server must be deployed separately (`horizontal-pod-autoscale.md:118-123`).

## 7. Least-privilege networking

**Guarantees** (`concepts/services-networking/network-policies.md`):
- Pods are non-isolated by default.
- A Pod becomes isolated for a direction once any policy selecting it lists that direction in `policyTypes`. Reply traffic is then allowed implicitly (`network-policies.md:51-72`).
- Policies are additive: the allowed set is the union of all applicable policies (`network-policies.md:73-77`).
- A connection needs **both** egress permission at the source and ingress permission at the destination (`network-policies.md:79-81`).
- A deny-egress policy must explicitly list `Egress` in `policyTypes` (`reference/kubernetes-api/policy-resources/network-policy-v1.md:67`).

**Config:**
- Apply a default-deny for both directions (`network-policies.md:254-262`).
- Allow ingress to the API from the ingress or clients on the app port.
- Allow egress from the API to the database port, plus matching ingress on the database.
- Allow egress to cluster DNS. The `kube-dns` Service listens on 53/UDP and 53/TCP (`tutorials/services/connect-applications-service.md:221-232`). An explicit DNS-egress rule is my inference; the docs don't spell one out.

**Prereq:** without a CNI plugin that implements NetworkPolicy, policies "will have no effect" (`network-policies.md:45-49`). Deny is guaranteed only for TCP, UDP and SCTP (`network-policies.md:275-279`).

## 8. Secrets

**Base64 is not protection.** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and anyone who can create a Pod or Deployment in the namespace can read any Secret there (`concepts/configuration/secret.md:35-41`). Base64 is "obscured but not secret" (`secret.md:305-307`). Base64-encoded Secrets committed to Git are effectively plaintext.

**Required steps:**
- Enable encryption at rest.
- Use least-privilege RBAC.
- Restrict Secret access to specific containers.
- Consider an external secret store (`secret.md:42-48`).

**Encryption-at-rest caveats:**
- A local encryption key doesn't protect against a compromised host; KMS is stronger (`tasks/administer-cluster/encrypt-data.md:313-320, 359-363`).
- Make sure every existing Secret has actually been rewritten encrypted before removing the `identity` provider (`encrypt-data.md:627-634`).
- RBAC warns that the ability to "create any pod" amounts to broad access (`reference/access-authn-authz/rbac.md:1153-1157`).

## 9. Storage reclaim policy

**Guarantees:**
- A dynamically provisioned PV takes the StorageClass's `reclaimPolicy` when it is created. The default is `Delete` (`concepts/storage/storage-classes.md:126-135`).
- Existing PVs must be "edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`). Changing the class therefore does not change existing PVs.
- **Retain:** after the PVC is deleted, the PV becomes "Released" and is not reusable until an administrator cleans it up. The storage asset survives even if the PV object is deleted (`persistent-volumes.md:185-197`).
- **Delete:** removes both the PV and the external storage asset (`persistent-volumes.md:201-206`).
- **StatefulSet `whenDeleted`/`whenScaled`:** both default to `Retain`. They apply only when the StatefulSet is deleted or scaled down, not when a Pod is replaced after a node failure (`concepts/workloads/controllers/statefulset.md:395-425`).
- **Delete vs scale-down:** PVC deletion triggers the PV reclaim policy. Deleting or scaling a StatefulSet only deletes PVCs if those policies say `Delete`.

**Config:** use `Retain` for the database volumes.

**Not established:** whether StorageClass fields can be edited in place.

## 10. Prioritized rollout and validation checklist

1. **Secrets:** remove Secrets from Git, enable encryption at rest (preferably KMS), and verify that existing Secrets were rewritten encrypted. Tighten RBAC, including who can create Pods and Deployments (§8).
2. **Networking:** confirm the CNI supports NetworkPolicy, then roll out default-deny plus explicit app, database and DNS allows. Test connectivity in both directions (§7).
3. **Storage:** patch existing database PVs to `Retain` and set the StatefulSet retention policies explicitly (§9).
4. **Rollout and PDB:** `maxUnavailable: 0`, `maxSurge: 1`, PDB `maxUnavailable: 1` with `AlwaysAllow` (§1).
5. **Probes and termination:** startup, readiness and liveness probes as in §3, a `preStop` hook, and a grace period sized from measurements (§3–4).
6. **Resources and HPA:** CPU requests on all containers, memory limits, Metrics Server running, and the scaling behaviour reviewed (§5–6).
7. **Zone spread:** constraints as in §2, followed by a drain test and a zone-loss game day.

**Limits these docs don't guarantee, which you need to validate yourselves:**
- **Request duration:** whether the longest request finishes within the grace period.
- **Zone-loss scheduling:** whether replacement Pods schedule under `DoNotSchedule` when a zone goes down, and whether the remaining zones have the capacity.
- **Database behaviour:** connection limits and failover during surge and scale-up.
- **Startup and throttling:** actual startup time, and CPU-throttling latency.
- **CNI support:** whether your CNI supports the specific NetworkPolicy features you use, such as `endPort` (`network-policies.md:301-307`).
- **Involuntary failures:** whether two replicas sharing a node can drop availability below five, which no PDB prevents.