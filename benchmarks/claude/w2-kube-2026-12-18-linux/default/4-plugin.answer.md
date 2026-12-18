# Decision memo: Kubernetes v1.32 production review of a six-replica API

All paths are relative to `/tmp/doktimoi-bench-4-plugin-QeOS2K/docs/`. Labels used below:
- **[G]** a documented guarantee
- **[C]** a configuration choice
- **[P]** a prerequisite
- **[N]** something these docs do not establish
- **Inference** a conclusion I drew rather than read

**Verdict:** Do not approve this design as written. Five parts need changes: `minAvailable: 5` together with `maxUnavailable: 2`, the plain 30-second grace period, default-allow networking, base64 Secrets in Git, and the default `Delete` reclaim policy on storage.

---

### 1. Does the PDB guarantee five available replicas?

- **Node failure: no [G].** A PDB cannot prevent involuntary disruptions such as hardware failure or a node leaving the cluster. Those disruptions still count against the budget (`concepts/workloads/pods/disruptions.md:26-34`, `:130-131`). A single node failure can therefore take the Deployment below five.
- **Node drain: yes, mostly [G].** `kubectl drain` goes through the Eviction API, which respects PDBs. The Eviction API retries refused evictions until a timeout (`disruptions.md:108-117`). With six replicas and `minAvailable: 5`, only one Pod can be evicted at a time (same logic as `disruptions.md:119-122`).
  - If availability is already at five or below, the drain stalls. A budget that allows zero evictions means the drain never completes (`tasks/run-application/configure-pdb.md:157-161`).
  - The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy so that unhealthy Pods don't block a drain (`disruptions.md:138-141`).
- **Rolling update: no [G].** Pods removed by a rollout count against the budget, but Deployments are not limited by PDBs during a rolling upgrade (`disruptions.md:133-136`).
  - With `maxUnavailable: 2`, availability can drop to four, below the PDB target. Availability must stay between `replicas - maxUnavailable` and `replicas + maxSurge` (`concepts/workloads/controllers/deployment.md:327-332`).
- **Recommendation [C]:** use `maxUnavailable: 0` with `maxSurge: 1` (or 2) so the rollout matches the five-replica intent (`deployment.md:1185-1187`).
  - Plan capacity for the surge, and also for terminating Pods, which are not counted and stay around until their grace period ends (`deployment.md:327-332`).

### 2. How should replicas be spread across zones?

- **Settings [C]:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`.
- **What `maxSkew` means depends on `whenUnsatisfiable` [G]:**
  - With `DoNotSchedule`, `maxSkew` is a hard cap on how far any zone's count may exceed the global minimum.
  - With `ScheduleAnyway`, the scheduler only prefers zones that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:78-93`). That preference is weighed together with other scoring factors, but the Pod can always be scheduled (`:350-354`).
- **Nodes without the zone label** are skipped and do not count toward skew (`:474-486`).
- **`minDomains`** treats the global minimum as 0 when fewer eligible zones exist than required. It requires `DoNotSchedule` (`reference/kubernetes-api/workload-resources/pod-v1.md:245-249`; `topology-spread-constraints.md:95-105`).
- **When a zone is unavailable [N]:** the docs do not fully describe this case.
  - **Inference:** with `DoNotSchedule`, replacement Pods may stay Pending rather than pile into the surviving zones. With `ScheduleAnyway`, they will schedule but the spread becomes uneven.
  - **Recommendation:** use `DoNotSchedule` for zones, and add a node-level `ScheduleAnyway` constraint (`:380-383`). Test a zone outage before relying on either behaviour.

### 3. Which probes fit slow startup?

- **Startup probe [C]:** use the same check with `failureThreshold × periodSeconds` covering the worst-case startup time. For example, 30 × 10 gives 300 seconds (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **When the other probes begin [G]:** liveness and readiness are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:476-500`; `configure-liveness-readiness-startup-probes.md:31-35`).
- **When traffic stops [G]:** when readiness fails, the Pod's IP is removed from the endpoints of every matching Service. Readiness starts as `Failure` before the initial delay.
- **When the container restarts [G]:** when liveness fails, or when the startup probe never succeeds, the kubelet kills the container and applies the restart policy (`pod-lifecycle.md:476-500`).
- **Thresholds [C]:** give liveness a higher `failureThreshold` than readiness, so a Pod is marked not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).
- Readiness and liveness are independent of each other (`:364-368`).

### 4. Termination order — is 30 seconds enough?

**Sequence [G]** (`pod-lifecycle.md:575-617`):
1. The Pod is marked Terminating and the grace-period clock starts.
2. `preStop` runs. The default grace period is 30 seconds, and `preStop` time counts against it. If `preStop` is still running when the period expires, the kubelet grants one extra 2 seconds.
3. SIGTERM is sent to each container, in arbitrary order.
4. At the same time, endpoint removal is evaluated.
5. When the grace period expires, SIGKILL is sent to anything still running (`:634-646`).

**Service endpoints [G]:** terminating endpoints stay in EndpointSlices with `ready=false`, so load balancers stop sending regular traffic. The `serving` condition still shows the real readiness so traffic can be drained (`pod-lifecycle.md:624-628`; `concepts/services-networking/endpoint-slices.md:102-117`).

**Is 30 seconds guaranteed? No.** If `preStop` needs longer, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:599-601`). Evictions also honour this grace period (`disruptions.md:143-145`).
- **[N]** How long the longest request takes is an application property. Set the grace period to at least `preStop` time plus the longest request time, then measure it.

### 5. CPU and memory resources and HPA

- **CPU limits [G]:** enforced by throttling. A container cannot use more CPU than its limit (`concepts/configuration/manage-resources-containers.md:32-61`).
- **Memory limits [G]:** enforced reactively by OOM kills. A container can go over its limit and only be killed when the kernel detects memory pressure (same lines).
  - In practice, CPU starvation slows long requests, while memory overuse kills them.
- **Missing CPU requests [G]:** HPA computes utilization as a percentage of the container's request. If any container lacks a CPU request, utilization is undefined and HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **Metrics Server [P]:** it must be deployed separately (`horizontal-pod-autoscale.md:113-117`; `horizontal-pod-autoscale-walkthrough.md:38-51`).
- **Recommendation [C]:** set CPU requests on every container and set a memory limit. Choose the CPU limit after load testing for throttling.

### 6. How HPA treats missing metrics and not-ready Pods [G]

All from `horizontal-pod-autoscale.md`:
- **Basic formula** (`:131-151`): `desired = ceil(current × currentMetric / targetMetric)`. HPA skips scaling when the ratio is within the tolerance, which defaults to 0.1.
- **Excluded Pods:** Pods being deleted are ignored and failed Pods are discarded. Pods with missing metrics and not-yet-ready Pods (for CPU) are set aside (`:153-165`).
- **Readiness timing defaults** (`:167-178`): initial-readiness delay 30 seconds, CPU initialization period 5 minutes. This matters for a slow-starting app.
- **Missing metrics** (`:183-202`): HPA assumes 100% of target for a scale-down and 0% for a scale-up. Not-ready Pods are assumed to use 0% on a scale-up.
  - If the recomputed ratio reverses direction or falls within tolerance, HPA does nothing.
  - The HPA status still reports the original utilization, so it can look inconsistent with the action taken.
- **Default stabilization** (`:457-486`):
  - Scale-down uses a 300-second window and may remove up to 100% of Pods per 15 seconds.
  - Scale-up has no window and may add the larger of 4 Pods or 100% per 15 seconds.

So actual scaling differs from the raw ratio because of tolerance, set-aside Pods, conservative assumptions, stabilization and rate policies.
- **[C]** Set `minReplicas ≥ 6` so HPA doesn't scale below the PDB/zone design.

### 7. Least-privilege networking

- **Isolation is per direction [G]** (`concepts/services-networking/network-policies.md:51-72`). Pods allow everything by default. A Pod becomes isolated for ingress or egress once any policy selecting it lists that direction in `policyTypes`. After that, only the union of allowed rules applies, and reply traffic is implicitly allowed.
- **Policies are additive [G]:** they never conflict, and evaluation order doesn't matter (`:74-77`).
- **Both ends must allow a connection [G]:** the source's egress policy and the destination's ingress policy (`:79-81`).
- **Plan [C]:**
  - Default-deny ingress and egress per namespace (`:236-242`).
  - Allow ingress to the API only from the actual clients.
  - Allow egress from the API to the database's selector and port only.
  - Add a matching ingress allow on the database side.
- **DNS [N]:** the retrieved docs show no DNS rule. **Inference:** a default-deny egress policy will block DNS lookups unless you explicitly allow egress to the cluster DNS Pods on port 53, both UDP and TCP.
- **CNI support [P]:** policies have no effect unless the network plugin implements NetworkPolicy (`:47-49`, `:88-95`).
- **Other limits [G]:**
  - Enforcement is eventual. A new Pod may start unprotected before its policy is applied (`:357-394`).
  - Only TCP, UDP and SCTP are covered (`:266-279`).

### 8. Are base64 Secrets in Git enough?

**No.** Base64 "is obscured but not secret" (`concepts/configuration/secret.md:305-307`).
- **Default storage [G]:** Secrets are stored unencrypted in etcd. Anyone with API or etcd access can read them (`secret.md:35-37`).
- **Required steps [C]:**
  - Turn on encryption at rest (`tasks/administer-cluster/securing-a-cluster.md:253-265`).
  - Give Secrets least-privilege RBAC.
  - Restrict Secrets to the containers that need them.
  - Consider an external secret store (`secret.md:42-49`).
- **Pod creation is also Secret access [G]:** anyone allowed to create a Pod in a namespace can read any Secret there. This includes indirect access, such as permission to create a Deployment (`secret.md:38-40`). RBAC review must therefore cover workload-creation rights, not just Secret verbs.
- **Remove plaintext-equivalent Secrets from Git [C].**

### 9. Reclaim policy and storage lifecycle

- **Changing the StorageClass affects new volumes only [G].** Dynamically provisioned PVs take the class's `reclaimPolicy`, which defaults to `Delete`. Existing PVs keep the policy they were created with. To change an existing PV, edit or patch it after creation (`concepts/storage/storage-classes.md:128-135`; `concepts/storage/persistent-volumes.md:203-210`).
  - **Inference:** editing the StorageClass does not change PVs that already exist.
- **Delete vs Retain [G]:**
  - `Delete`: deleting the claim removes both the PV and the underlying storage asset.
  - `Retain`: after the claim is deleted, the PV becomes "released" and its data is kept. An administrator must clean up manually (`persistent-volumes.md:178-210`).
- **PVC deletion vs StatefulSet deletion/scaling [G]:**
  - Deleting a PVC is what triggers the reclaim policy.
  - StatefulSet `persistentVolumeClaimRetentionPolicy` has two settings, `whenDeleted` and `whenScaled`. Both default to `Retain`. The `StatefulSetAutoDeletePVC` feature gate must be enabled (`concepts/workloads/controllers/statefulset.md:391-423`).
  - These settings apply only to StatefulSet deletion or scale-down, not to Pod replacement after a node failure (`statefulset.md:417-421`).
- **Recommendation [C]:** use `Retain` for database data.

### 10. Prioritized rollout and validation checklist

1. Remove Secrets from Git. Turn on encryption at rest and RBAC, including Pod/Deployment creation rights (Q8).
2. Set `reclaimPolicy: Retain` on the class and patch existing PVs explicitly (Q9).
3. Set CPU requests, a memory limit and a tested CPU limit. Confirm Metrics Server is running. Set HPA `minReplicas ≥ 6` (Q5, Q6).
4. Rolling update with `maxUnavailable: 0` and `maxSurge: 1`, plus surge capacity (Q1).
5. Add the startup probe sized to worst-case startup, then readiness, then liveness with a higher threshold (Q3).
6. Size the grace period to cover `preStop` plus the longest request (Q4).
7. Zone spread with `maxSkew: 1` and `DoNotSchedule` (Q2).
8. Confirm CNI support, then apply default-deny, explicit allows (including DNS) and the database's ingress rule (Q7).
9. Validate with a drain test, a rollout under load, a zone-loss drill and an HPA load test.

**Limits that still need application or cluster validation [N]:**
- Five replicas through node or zone failure. PDBs don't cover involuntary disruptions.
- Whether long requests finish inside the grace period.
- Real startup time compared with the probe budget.
- Whether the CNI enforces policies, and how long that takes.
- Whether the remaining zones have capacity for rescheduled and surge Pods.
- The database's own failover and connection-draining behaviour, which these documents don't cover.