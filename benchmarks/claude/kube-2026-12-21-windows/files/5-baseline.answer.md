# Decision memo: production design review for a six-replica API on Kubernetes v1.32

**Verdict:** Do not approve as proposed. Five parts conflict with the docs:

- **PDB versus rollout:** the PDB minimum and the rollout setting don't fit together.
- **Shutdown time:** the 30-second grace period has not been shown to be long enough.
- **Networking:** default-allow is the opposite of least privilege.
- **Secrets:** base64 in Git gives no protection.
- **Storage:** the storage reclaim default (`Delete`) puts data at risk.

Paths below are relative to `docs/`. Each point is tagged **[G]** guarantee, **[C]** configuration choice, **[P]** prerequisite, or **[N]** not established by the docs.

## 1. Does the PDB guarantee five available replicas?

No, in none of the three cases.

- **Node failure:** **[G]** A PDB cannot prevent an involuntary disruption, but the lost Pods still count against the budget (`concepts/workloads/pods/disruptions.md:130-131`). One failed node can take availability below five.
- **Node drain:** **[G]** `kubectl drain` goes through the Eviction API. That API refuses evictions that would break the budget, and drain keeps retrying (`disruptions.md:107-121`). With six replicas and `minAvailable: 5`, only one Pod can be evicted at a time. A drain blocks if Pods are not healthy (`disruptions.md:195-214`). **[C]** The docs recommend `unhealthyPodEvictionPolicy: AlwaysAllow` so that misbehaving Pods don't stall a drain (`disruptions.md:138-141`). **[P]** This only helps if tools use eviction rather than deleting Pods directly (`disruptions.md:107-109`).
- **Rolling update:** **[G]** Pods removed by a rollout count against the budget, but Deployments are not limited by PDBs during a rollout (`disruptions.md:133-136`). `maxUnavailable: 2` lets availability drop to four (`concepts/workloads/controllers/deployment.md:1191-1199`).
- **Recommendation [C]:** use `maxUnavailable: 0` with `maxSurge: 1` (or 2). `maxUnavailable` may be 0 only when `maxSurge` is not 0 (`deployment.md:1194, 1203-1206`). Add `minReadySeconds` and `progressDeadlineSeconds` (`deployment.md:1314-1325`).

## 2. How should replicas be spread across zones?

- **topologyKey [C]:** set `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`. Nodes that share a label value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-120`).
- **maxSkew and the two modes:**
  - With `DoNotSchedule`, `maxSkew` caps the difference between any zone and the zone with the fewest matching Pods (`:86-91`).
  - With `ScheduleAnyway`, the scheduler only prefers placements that reduce the skew (`:92-93, 124-126`).
  - `DoNotSchedule` is the default and leaves a Pod Pending when it cannot place it within the limit.
- **When a zone is unavailable:**
  - Zones are discovered from the nodes that exist. A zone with zero nodes is not counted (`:614-619`).
  - Setting `minDomains` (only valid with `DoNotSchedule`) makes the scheduler treat the minimum as 0 when there are too few zones (`:107-115`). This can block scheduling of replacement Pods.
  - **[G]** The spread is not maintained when Pods are removed, for example on scale-down (`:607-608`).
- **Recommendation:**
  - Use zone spread with `ScheduleAnyway`, so a lost zone can still be refilled.
  - Optionally add `DoNotSchedule` spread on `kubernetes.io/hostname` (`:152-154`).
  - **[N]** Whether surviving zones have enough capacity must be tested.

## 3. Which probes fit slow startup?

- **Startup probe [C]:** set it so that `failureThreshold × periodSeconds` covers the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-318, 342-347`).
- **When the other probes begin [G]:** liveness and readiness are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:492-497`). Their delays begin only after that success (`configure-liveness-readiness-startup-probes.md:398-402`).
- **When traffic stops [G]:** a failed readiness probe removes the Pod's IP from the Service's endpoints. The container is not killed (`pod-lifecycle.md:485-490`; `configure-…:349-358, 419-420`). Readiness runs for the whole life of the container (`:361`).
- **When a container restarts [G]:** a liveness or startup probe that fails `failureThreshold` times restarts the container (`:412-418`; `pod-lifecycle.md:479-483`).
- **For long requests [C]:**
  - The liveness check should test whether the process is stuck, not whether it is busy or whether the database is reachable.
  - Readiness can reflect whether dependencies are available.

## 4. Termination order. Is 30 seconds enough?

**Order of events [G]:**

1. The Pod is marked Terminating and the grace-period clock starts (`pod-lifecycle.md:584-589`).
2. The `preStop` hook runs inside that same period (`:591-594`).
3. If the hook overruns, the kubelet gives a one-off 2-second extension (`:596-600`).
4. SIGTERM is then sent (`:603-610`).
5. When the grace period expires, SIGKILL is sent (`:637-639`; `:572-573`).

**Service endpoints [G]:** at the same time, the control plane removes the Pod from service. A terminating endpoint has `ready=false`, so load balancers stop sending it regular traffic. `serving` shows whether it can still finish work during draining (`:612-631`).

**Is 30 seconds guaranteed? No.** 30 s is only the default (`:594`), and nothing guarantees that requests finish within it. **[C]** Set `terminationGracePeriodSeconds` to at least the `preStop` time plus the longest request plus a margin (`:599-600`). **[N]** The actual longest request time must be measured.

## 5. CPU requests and limits, memory limits, and HPA

- **CPU limit [G]:** a hard ceiling. Exceeding it causes throttling, never termination (`concepts/configuration/manage-resources-containers.md:43-46, 252-254, 275-276`).
- **CPU request [G]:** acts as a weight when the node is busy (`:255-257`).
- **Memory limit [G]:** enforced reactively with OOM kills when the node is under memory pressure (`:48-53, 261-265`). A container that uses more than its memory request may be evicted when the node runs short (`:271-273`).
- **Effect on HPA [G]:** HPA computes CPU utilization as a percentage of the CPU request. If any container lacks a request, utilization is undefined and HPA does nothing for that metric (`tasks/run-application/horizontal-pod-autoscale.md:90-102`).
- **Recommendation [C]:**
  - Set CPU requests on every container.
  - Set memory requests and limits.
  - Treat a CPU limit as a deliberate choice: throttling makes long requests even slower.

## 6. HPA behaviour with missing metrics and new Pods

- **Raw ratio [G]:** `desiredReplicas = ceil(current × currentMetric/desiredMetric)`, with a default tolerance of 0.1 (`horizontal-pod-autoscale.md:135-147`).
- **Pods set aside [G]:**
  - Pods being deleted are ignored, and failed Pods are discarded.
  - Pods without metrics are set aside.
  - For CPU, Pods that are not yet ready are set aside. The relevant windows are 30 s (initial readiness delay) and 5 min (CPU initialization period) (`:153-178`).
- **Conservative recalculation [G]:**
  - Missing Pods are assumed to use 100% of the target on scale-down and 0% on scale-up.
  - Not-yet-ready Pods are assumed to use 0% on scale-up.
  - If the recalculated ratio reverses direction or falls within the tolerance, HPA does nothing (`:183-197`).
  - The status still shows the unadjusted value (`:199-202`).
- **Scale-down stabilization [G]:** HPA uses the highest recommendation from the last 300 s (`:213-218, 480-481`).
- **Slow startup:** long startup lengthens the time a Pod counts as not ready, which dampens scale-up.

## 7. Least-privilege networking

- **Prerequisite [P]:** the network plugin (CNI) must enforce NetworkPolicy. Without it, policies have no effect (`concepts/services-networking/network-policies.md:16, 47-49, 93`).
- **Isolation [G]:** a Pod becomes isolated for a direction only when some policy selecting it lists that direction in `policyTypes` (`:53-73`).
- **Additive policies [G]:** policies combine as a union and never conflict (`:75-77`).
- **Both ends [G]:** a connection needs egress allowed at the source and ingress allowed at the destination (`:79-81`).
- **Plan [C]:**
  1. Apply a default deny for ingress and egress (`:214-268`).
  2. Allow ingress only from the ingress or gateway layer.
  3. Allow API egress only to the database port.
  4. Allow ingress at the database from the API.
- **DNS [N]:** my searches found no explicit DNS guidance in this corpus. An explicit egress rule to the cluster DNS service must be added and tested.
- **Other caveats [G]:**
  - "Deny all" is only guaranteed for TCP, UDP and SCTP (`:275-279`).
  - Plugins apply new policies with a delay and no ordering guarantee (`:362-389`).
  - `hostNetwork` traffic varies by plugin (`:400-404`).

## 8. Are base64 Secrets in Git safe?

No.

- **base64 [G]:** base64 only obscures a value; it is not secret (`concepts/configuration/secret.md:306`). Anyone who can read the repository can read the Secrets.
- **Encryption at rest [G]:** Secrets are stored unencrypted in etcd by default (`secret.md:36-37`).
  - **[C/P]** Enable encryption at rest (`:42-48`) with a provider other than `identity` as the first provider. `identity` gives no confidentiality (`tasks/administer-cluster/encrypt-data.md:64-70, 147-151`).
  - Existing Secrets must be rewritten to become encrypted (`:590-603`).
- **Least-privilege RBAC [C]:** restrict access to Secrets (`secret.md:45-46`) and separate namespaces (`:667-673`).
- **Pod creation [G]:** anyone allowed to create a Pod, or even a Deployment, in a namespace can read every Secret in it (`:38-40`). Privileged containers can read every Secret on their node (`:671-673`).
- **Recommendation:** remove the Secrets from Git and use an external secret store (`:48`).

## 9. StorageClass reclaim policy and existing PVs

- **Where the policy comes from [G]:**
  - Dynamically provisioned PVs take their reclaim policy from the StorageClass when they are created. The default is `Delete` (`concepts/storage/storage-classes.md:126-132`).
  - Manually created PVs keep the policy they were given at creation (`:134-135`).
- **Changing the class [G]:** later changes to the StorageClass do not change existing PVs. Each PV must be edited or patched (`concepts/storage/persistent-volumes.md:205-210`).
- **Retain [G]:** when the PVC is deleted, the PV becomes Released and the data stays. Reclaiming it is manual (`:185-199`).
- **Delete [G]:** when the PVC is deleted, both the PV and the backing storage are removed (`:201-205`). Finalizers make sure the backing storage is deleted before the PV object disappears (`:252-326`).
- **StatefulSet versus PVC deletion [G]:**
  - Deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52`).
  - `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) can delete the PVCs (`:391-415`). Under a `Delete` reclaim policy, that deletes the data too.
- **Recommendation [C]:** use `Retain` for database data and patch existing PVs.
- **[N]** It is not established how a six-replica Deployment would share dynamically provisioned volumes.

## 10. Prioritized rollout and validation checklist

1. Move Secrets out of Git and rotate them. Enable encryption at rest and rewrite existing Secrets. Tighten RBAC, including who may create Pods and Deployments (Q8).
2. Set PVs and the StorageClass to `Retain` and check the PVC retention policy (Q9).
3. Change the rollout to `maxUnavailable: 0` and `maxSurge: 1`. Add `minReadySeconds`, a progress deadline, and `unhealthyPodEvictionPolicy: AlwaysAllow` on the PDB (Q1).
4. Add startup, readiness and liveness probes (Q3), and a `preStop` hook with a grace period sized from measurements (Q4).
5. Set CPU and memory requests and limits, then tune HPA (Q5–6).
6. Add zone spread constraints (Q2).
7. Confirm the CNI enforces NetworkPolicy, then apply default deny and the allow rules, including DNS (Q7).
8. Test with a drain, a simulated zone loss, a rollout under load, and an HPA scale-up during slow startup.

**Limits that still need validation (not guaranteed by these docs):**

- the real worst-case startup time and the longest request time;
- capacity in the remaining zones after a zone loss, and whether node autoscaling sees all zones (`topology-spread-constraints.md:614-619`);
- whether the CNI enforces policies and how quickly (`network-policies.md:362-389`);
- the exact DNS egress requirements;
- the KMS or provider setup and key rotation for encryption at rest;
- that probes and HPA behave correctly with slow startup and while the database is unavailable;
- that availability stays at five or more during involuntary failures, which no PDB can ensure.