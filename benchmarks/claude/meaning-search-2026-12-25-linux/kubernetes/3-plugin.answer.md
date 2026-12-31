# Decision memo: six-replica API Deployment on Kubernetes v1.32

**Verdict: not ready to approve.** Three parts of the design work against each other or against the docs: the PDB plus `maxUnavailable: 2`, the plain-base64 Secrets in Git, and default-allow networking. Each answer below is labelled by type: **[G]** a documented guarantee, **[C]** a configuration choice, **[P]** a prerequisite, **[N]** something the docs do not establish, **[I]** my own inference. All paths are relative to `docs/`.

---

### 1. Does the PDB guarantee five available replicas?

No, not in any of the three cases.

- **Node failure.** [G] PDBs cannot prevent involuntary disruptions, though those disruptions do count against the budget (`concepts/workloads/pods/disruptions.md:92-131`; node or hardware loss is listed at `:26-34`). [G] The docs say directly that a PDB "does not truly guarantee" the number of Pods that stay up. If a node fails while the app is at its minimum, availability drops below that minimum (`tasks/run-application/configure-pdb.md:148-156`).
- **Node drain.** [G] `kubectl drain` uses the Eviction API, which respects PDBs. Rejected evictions are retried until the Pods are gone or a timeout is reached (`disruptions.md:99-121`). With six replicas and minAvailable 5, only one Pod can be evicted at a time. [I] If one Pod is already unhealthy, the drain stalls. The docs recommend the `AlwaysAllow` unhealthy-pod eviction policy for this situation (`disruptions.md:137-142`). [G] Deleting Pods or Deployments directly bypasses PDBs entirely (`disruptions.md:62-65`).
- **Rolling update.** [G] Pods taken down by a rollout count against the budget, but Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). [G] `maxUnavailable: 2` lets the old ReplicaSet drop immediately so that only 4 of 6 Pods are available (`concepts/workloads/controllers/deployment.md:1191-1199`). The proposed settings contradict each other.

**Recommendation [C]:**
- Set `maxUnavailable: 0` and `maxSurge: 1`. `maxUnavailable` may only be 0 when `maxSurge` is non-zero (`deployment.md:1191-1199`).
- Express the PDB as `maxUnavailable: 1`. The docs recommend this form because it follows replica changes (`configure-pdb.md:174-176`).
- Add `minReadySeconds`. [N] I only verified this field in the StatefulSet docs (`concepts/workloads/controllers/statefulset.md:158-164`), so confirm the Deployment field before relying on it.

### 2. How should replicas be spread across zones?

[C] Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1` and a `labelSelector` that matches the API's Pods. That gives a 2/2/2 layout.

- **maxSkew and topologyKey.** [G] Under `DoNotSchedule`, `maxSkew` is the largest allowed difference between a zone's matching-Pod count and the global minimum. The topologyKey's label values define the domains (`concepts/scheduling-eviction/topology-spread-constraints.md:60-140`).
- **DoNotSchedule vs ScheduleAnyway.** `DoNotSchedule` is the default and leaves a Pod unscheduled if placing it would break the skew. `ScheduleAnyway` always schedules the Pod and only prefers lower skew, weighed together with other scheduling priorities (`:60-140`, `:350-354`).
- **minDomains.** [G] When fewer eligible domains exist than `minDomains`, the global minimum is treated as 0. `minDomains` requires `DoNotSchedule` (`:60-140`).
- **When a zone is unavailable.** [G] Zones are learned from existing nodes, so a zone with zero nodes is not counted. The constraint is also not guaranteed to hold after Pods are removed (`:605-623`).
  - [I] With `DoNotSchedule`, replacement Pods may stay Pending instead of piling into the surviving zones. That keeps the spread but loses capacity.
  - [I] `ScheduleAnyway` favours capacity over spread.
  - [N] The docs do not say exactly how a whole-zone outage is handled. Test it.

### 3. Which probes fit slow startup?

- **Startup probe.** [G] Liveness and readiness are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:476-500`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35`). [C] Size `failureThreshold × periodSeconds` to cover the worst-case startup. In the docs' example, 30 × 10 gives 300 s. If the probe never succeeds, the container is killed and its restart policy applies (`…-probes.md:313-347`).
- **Liveness probe.** [G] Starts after the startup probe succeeds. A failure kills the container and applies the restart policy (`pod-lifecycle.md:476-500`). [C] Keep it cheap and limited to deadlock detection, not dependencies such as the database. [I] Otherwise a database outage would restart every replica.
- **Readiness probe.** [G] A failure removes the Pod's IP from the endpoints of every Service that selects it. Before the initial delay, readiness counts as Failure (`pod-lifecycle.md:485-490`). This is when traffic stops; the container is not restarted. [G] `initialDelaySeconds` for liveness and readiness only starts counting after the startup probe succeeds (`…-probes.md:398-402`).

### 4. Termination order and whether 30 seconds is enough

[G] The sequence when a Pod is deleted (`pod-lifecycle.md:559-640`):

1. The Pod is marked Terminating with a deadline, and the grace-period clock starts.
2. At the same time, the kubelet runs `preStop` and the control plane starts removing the Pod from EndpointSlices. Terminating endpoints get `ready=false`, so load balancers stop sending regular traffic. `serving` reports actual readiness for draining (`concepts/services-networking/endpoint-slices.md:91-98`, `:104-108`).
3. After `preStop`, the containers' process 1 gets TERM, in arbitrary order.
4. When the grace period expires, SIGKILL is sent. If `preStop` is still running at expiry, the kubelet adds one 2-second extension.

[G] `preStop` runs inside the same grace period, so if it needs longer you must raise `terminationGracePeriodSeconds` (`:596-601`). Evictions honour that setting too (`disruptions.md:143-145`).

**Is 30 s guaranteed?** No. [N] Nothing in the docs guarantees in-flight requests finish within 30 s. [C] Set the grace period to at least the `preStop` delay plus the 99th-percentile request time plus a margin, and measure it.

### 5. CPU, memory, and autoscaling

- [G] A container may use more than its request if the node has spare capacity (`concepts/configuration/manage-resources-containers.md:27-47`).
- [G] CPU limits are enforced by throttling, which is a hard cap (`:27-47`).
- [G] Memory limits are enforced reactively by the kernel's OOM killer, which kills the container. A container can briefly go over its limit before that happens (`:48-61`).
- [G] HPA utilization is a percentage of the container **request**. If any container lacks the request, utilization is undefined and the HPA "will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-121`).
- [C] Set CPU requests on every container, including sidecars, and set memory request = limit based on profiling.
- [I] A low CPU limit can throttle the slow startup and make startup-probe failures more likely.

### 6. How the HPA handles missing metrics and unready Pods

[G] Behaviour documented in `horizontal-pod-autoscale.md:140-202`:

- Pods that are being deleted are ignored, and failed Pods are discarded.
- Pods with missing metrics are set aside. So are not-yet-ready Pods when scaling on CPU, along with Pods whose last metric predates readiness (defaults: 30 s readiness delay, 5 min CPU initialization period).
- Missing metrics are then assumed to be 100% of target for a scale-down and 0% for a scale-up. Not-yet-ready Pods count as 0% for a scale-up.
- If the recomputed ratio reverses direction or falls within tolerance (0.1 by default), nothing happens. The status still reports the original, unadjusted utilization.

[G] Downscale stabilization defaults to 300 s. Scale-up has no stabilization window, but is limited to adding 4 Pods or 100% per 15 s, whichever is larger (`:480-486`).

[P] The HPA needs the metrics API, usually Metrics Server installed separately (`:89-121`). [I] Slow startup means new Pods add capacity late, so set `minReplicas` to at least 6.

### 7. Replacing default-allow networking with least privilege

- [G] Pods are not isolated by default. A Pod becomes isolated for ingress or egress once any policy that selects it lists that type. Allowed rules add together, and reply traffic is implicitly allowed (`concepts/services-networking/network-policies.md:59-65`).
- [G] A connection needs the source's egress **and** the destination's ingress to allow it (`:79-81`).
- [C] Start with a default deny for all ingress and egress (`:256-262`). Then allow:
  - ingress to the API from its clients;
  - egress from the API to the database's Pods or CIDR on its port;
  - ingress on the database side.
- [I] DNS egress must be allowed explicitly once egress is isolated. [N] I found no passage that spells this out.
- [P] Policies need a network plugin that implements them; without one they "have no effect" (`:20-49`).
- [G] Deny is only guaranteed for TCP, UDP, and SCTP (`:264-279`).
- [G] Traffic to and from the Pod's own node is always allowed (`:20-49`).

### 8. Are base64-encoded Secrets in Git protected enough?

No.

- [G] Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. Anyone allowed to create Pods in a namespace, including indirectly by creating Deployments, can read every Secret there (`concepts/configuration/secret.md:26-51`).
- [I] Base64 is an encoding, not encryption, so the manifests in Git are effectively plaintext.
- [C] Required steps, per the same source:
  - enable encryption at rest (`tasks/administer-cluster/encrypt-data.md:12-19`; `tasks/administer-cluster/securing-a-cluster.md:251-265`);
  - write least-privilege RBAC for Secrets;
  - restrict Pod- and workload-creation rights;
  - limit which containers get each Secret;
  - consider external secret stores.
- [C] Take plaintext Secrets out of Git and rotate any that were committed.

### 9. StorageClass reclaim policy and existing PVs

- [G] Dynamically provisioned PVs inherit the class's `reclaimPolicy`, which defaults to `Delete`. If the class does not match what you want, existing PVs "must be edited or patched after" creation (`concepts/storage/persistent-volumes.md:203-210`; `concepts/storage/storage-classes.md:128-135`).
- [I] So changing the StorageClass does not change PVs that already exist; patch each PV.
- [G] **Retain:** after the PVC is deleted, the PV becomes Released and the data stays until an admin reclaims it manually (`persistent-volumes.md:178-199`). **Delete:** the PV and the underlying storage asset are both removed (`:203-210`).
- [G] Deleting or scaling down a StatefulSet does not delete its volumes by default (`statefulset.md:52-54`).
- [G] The optional `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`, default `Retain`) needs the `StatefulSetAutoDeletePVC` feature gate. It only applies when the StatefulSet is deleted or scaled down, not when a Pod is replaced (`statefulset.md:391-436`).
- [I] Once a PVC is deleted, the PV's reclaim policy decides whether the data survives.
- [C] Use `Retain` for the database.

### 10. Rollout and validation checklist (in priority order)

1. Move Secrets out of Git and rotate them. Enable encryption at rest and audit who can access Secrets and create Pods (Q8).
2. Confirm the CNI enforces NetworkPolicy. Apply default deny plus explicit allows, including DNS, and test both ends of each connection (Q7).
3. Set the database StorageClass to `Retain` and patch existing PVs. Check StatefulSet PVC retention settings (Q9).
4. Change the rollout to `maxSurge: 1`, `maxUnavailable: 0`, and the PDB to `maxUnavailable: 1` with `AlwaysAllow` (Q1).
5. Add the zone spread constraint and test zone loss (Q2).
6. Add startup, readiness, and liveness probes sized from measured startup times (Q3).
7. Add a `preStop` delay and size the grace period from request-time data (Q4).
8. Set CPU and memory requests, check Metrics Server, set `minReplicas` to 6 or more, and review stabilization (Q5–Q6).
9. Rehearse a drain, a rollout, and a node kill under load.

**Limits these docs do not guarantee, which you must validate:**
- **Request completion:** whether long requests finish within the grace period (Q4).
- **Zone outage:** how capacity behaves when a zone fails and replacements stay Pending (Q2).
- **Real availability:** that five Pods actually stay up during node failures, since PDBs give no guarantee there (Q1).
- **CNI behaviour:** policy enforcement and handling of protocols other than TCP, UDP, and SCTP (Q7).
- **Database behaviour:** connection limits and failover during scale-ups and restarts, which these docs do not cover at all.