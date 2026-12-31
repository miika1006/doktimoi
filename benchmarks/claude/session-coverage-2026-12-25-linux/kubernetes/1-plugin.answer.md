# Decision memo: six-replica, three-zone API on Kubernetes v1.32

**Recommendation:** Don't approve the design as written. Four parts need changing before production: the rollout settings work against the PDB, Secrets are only base64-encoded, networking allows everything, and the storage reclaim behaviour has not been checked. Paths below are relative to `docs/`.

## 1. PDB `minAvailable: 5`

- **Node failure:** There is no guarantee. Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:130-131`).
- **Node drain:** Partly guaranteed. `kubectl drain` uses the Eviction API. The API allows an eviction only if at least `minAvailable` Pods stay available afterwards (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:70-72`). Rejected evictions are retried until a timeout (`disruptions.md:107-116`). With 6 replicas, only one Pod can be evicted at a time. Two limits apply:
  - Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:62-65`).
  - Scheduler preemption respects PDBs only on a best-effort basis (`concepts/scheduling-eviction/pod-priority-preemption.md:232-238`).
- **Rolling update:** There is no guarantee. Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability can fall to 4 of 6 (`concepts/workloads/controllers/deployment.md:1191-1199`). That breaks the intent of the PDB.
- **Recommended config:** `maxUnavailable: 0`, `maxSurge: 1`. This is valid because only one of the two may be 0 (`deployment.md:1191-1206`). Terminating Pods are not counted as available, so extra capacity is needed until their grace period ends (`deployment.md:327-332`). Consider `AlwaysAllow` for unhealthy-Pod eviction so drains are not blocked (`disruptions.md:138-141`).

## 2. Zone spreading

- **Settings:** Use `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, `whenUnsatisfiable: DoNotSchedule`, and `minDomains: 3`.
- **topologyKey:** A node label. Nodes with the same value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:116-121`).
- **maxSkew:** With `DoNotSchedule`, it caps the difference between a domain's Pod count and the global minimum. With `ScheduleAnyway`, the scheduler only prefers placements that reduce skew (`topology-spread-constraints.md:82-93`).
  - `DoNotSchedule` is the default and leaves a Pod unscheduled if placing it would break the constraint.
  - `ScheduleAnyway` always schedules the Pod, but the spread preference is weighed together with other scoring (`topology-spread-constraints.md:123-126`, `350-354`).
- **Built-in default:** Without explicit constraints, the zone default is only `maxSkew: 5`, `ScheduleAnyway` (`topology-spread-constraints.md:536-547`). That is too loose for this design.
- **minDomains:** When there are fewer eligible domains than `minDomains`, the global minimum is treated as 0 (`topology-spread-constraints.md:95-115`).
- **When a zone is unavailable:** With `DoNotSchedule`, replacement Pods can stay Pending when the constraint can't be met. The documented fixes are to raise `maxSkew` or switch to `ScheduleAnyway` (`topology-spread-constraints.md:422-425`). The docs don't spell out how a lost zone affects eligibility, so test it.

## 3. Probes for slow startup

- **Startup probe:** Point it at the same endpoint as liveness, with a high `failureThreshold`. For example, 30 × 10 s gives up to 300 s to start (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:322-347`; `concepts/workloads/pods/pod-lifecycle.md:551-557`).
- **When other probes begin:** Liveness and readiness are turned off until the startup probe succeeds. Their delays also start only then (`pod-lifecycle.md:492-497`; `configure-liveness-readiness-startup-probes.md:31-35`, `398-402`).
- **When the container restarts:** If startup or liveness fails `failureThreshold` times in a row, the kubelet restarts the container (`configure-liveness-readiness-startup-probes.md:413-419`).
- **When traffic stops:** A failed readiness probe does not restart anything. It removes the Pod IP from Service endpoints and sets `Ready=false` (`pod-lifecycle.md:485-490`; `configure-liveness-readiness-startup-probes.md:419-423`).
- **Liveness tuning:** Give liveness a higher `failureThreshold` than readiness, so a Pod is taken out of traffic before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).

## 4. Termination and the 30-second grace period

- **Order:** Deletion records the grace period, which defaults to 30 s. The kubelet runs `preStop`, then sends SIGTERM (or the image's STOPSIGNAL) to each container, in no guaranteed order (`pod-lifecycle.md:572-618`).
- **The clock:** `preStop` runs inside the grace period. If it overruns, the kubelet grants one extra 2 s, and then SIGKILL is sent (`pod-lifecycle.md:569-575`, `596-601`).
- **Endpoints:** At the same time, the control plane starts taking the Pod out of service. Terminating endpoints stay in EndpointSlices with `ready=false`. `serving` still shows real readiness, for use in draining (`pod-lifecycle.md:620-634`; `concepts/services-networking/endpoint-slices.md:102-117`).
- **Is 30 s enough?** Not guaranteed. A preStop that needs more time requires a larger `terminationGracePeriodSeconds` (`pod-lifecycle.md:598-601`). Drains honour this setting (`disruptions.md:143-145`).
- **What still needs measuring:** The p99 request duration and how quickly load balancers react.

## 5. Resources

- **CPU limits:** Enforced by throttling.
- **Memory limits:** Enforced reactively by OOM kills, and only under memory pressure (`concepts/configuration/manage-resources-containers.md:43-54`).
- **No memory limit:** The container can use all node memory and is more likely to be OOM-killed (`tasks/configure-pod-container/assign-memory-resource.md:304-309`).
- **HPA dependency:** HPA utilization is usage divided by request (`tasks/run-application/horizontal-pod-autoscale.md:271-274`). If any container lacks a CPU request, the Pod's CPU utilization is undefined and HPA takes no action on that metric (`horizontal-pod-autoscale.md:99-102`).
- **Action:** Set CPU requests on every container, including sidecars. Pod usage is summed across containers, which can hide one hot container (`horizontal-pod-autoscale.md:276-281`).

## 6. HPA behaviour

- **Excluded Pods:** Pods being deleted and failed Pods are ignored (`horizontal-pod-autoscale.md:154-158`).
- **Set aside:** Pods with missing metrics, and not-yet-ready Pods when scaling on CPU, are set aside. The readiness delay defaults to 30 s and the CPU initialization period to 5 min (`horizontal-pod-autoscale.md:160-177`).
- **Missing metrics:** They are assumed to be 100% of target when scaling down and 0% when scaling up (`horizontal-pod-autoscale.md:182-185`).
- **Not-yet-ready Pods:** They are counted as 0%. If the recalculated ratio reverses direction or falls within tolerance, nothing happens. The status still reports the original average (`horizontal-pod-autoscale.md:188-202`).
- **Default scaling behaviour:** Scale-down uses a 300 s stabilization window. Scale-up has none and adds at most the greater of 4 Pods or 100% per 15 s (`horizontal-pod-autoscale.md:457-486`).
- **Why results differ from the raw ratio:** Set-aside Pods, the tolerance, the stabilization window and the rate policies all change the outcome.
- **Interaction with slow startup:** Slow startup keeps new Pods "not ready" for longer, which further dampens scale-up.

## 7. Least-privilege networking

- **Prerequisite:** Enforcement needs a CNI plugin that supports NetworkPolicy. Without one, the objects "will have no effect" (`concepts/services-networking/network-policies.md:47-49`).
- **Isolation:** A Pod is isolated for a direction only when some policy selects it with that `policyType` (`network-policies.md:59-73`).
- **Additive:** Policies combine as a union; there are no deny rules (`network-policies.md:75-77`).
- **Both ends:** A connection needs the source's egress and the destination's ingress to both allow it (`network-policies.md:79-81`).
- **Plan:** Start with namespace default-deny for both directions (`network-policies.md:256-262`). Then allow ingress from the client namespace on the API port, and egress to the database on its port only. The database namespace needs a matching ingress rule.
- **DNS:** I found no DNS-specific rule in the docs. My inference: once egress is isolated, DNS lookups fail unless an egress rule allows them.
- **Protocols:** Deny is guaranteed only for TCP, UDP and SCTP (`network-policies.md:275-279`).

## 8. Secrets

- **Base64 is not protection.** It is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Committing these manifests to Git publishes the values.
- **Etcd storage:** Secrets are stored unencrypted in etcd by default (`secret.md:36-38`).
- **Required steps:** Turn on encryption at rest, use least-privilege RBAC, limit which containers get each Secret, and consider external secret stores (`secret.md:43-48`).
- **After enabling encryption:** Existing Secrets must be rewritten to be encrypted (`tasks/administer-cluster/encrypt-data.md:590-597`).
- **Why Pod-create permission matters:** Anyone who can create Pods, or even Deployments, in a namespace can read every Secret there (`secret.md:38-41`). They can also act as any ServiceAccount in that namespace (`concepts/security/rbac-good-practices.md:102-108`).
- **Action:** Treat workload-create rights as Secret-read rights, and separate trust levels by namespace (`rbac-good-practices.md:117-120`).

## 9. Storage reclaim policy

- **New PVs only:** Dynamically provisioned PVs take the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-133`).
- **Changing the class later:** The docs only say existing PVs must be edited or patched after creation (`concepts/storage/persistent-volumes.md:203-210`). They don't say whether editing the class itself is allowed or affects existing PVs, so patch each PV explicitly.
- **Delete:** Removes the PV and the backing storage asset (`persistent-volumes.md:203-206`).
- **Retain:** Leaves a "Released" PV and the asset for manual cleanup (`persistent-volumes.md:187-199`).
- **Deleting a PVC:** Triggers the reclaim policy, which can destroy data (`tutorials/stateful-application/cassandra.md:244-246`).
- **Deleting or scaling down a StatefulSet:** Does not delete PVCs by default (`concepts/workloads/controllers/statefulset.md:387-426`). `whenDeleted` and `whenScaled` default to `Retain` and require the `StatefulSetAutoDeletePVC` feature gate. These policies don't apply to Pods replaced after a node failure.

## 10. Prioritized checklist

1. **Secrets:** Remove them from Git and rotate the values. Turn on encryption at rest and rewrite existing Secrets. Restrict get/list on Secrets and Pod/workload creation.
2. **Rollout:** Set `maxUnavailable: 0`, `maxSurge: 1`. Keep the PDB, possibly with `AlwaysAllow`. Run a test drain.
3. **Probes:** Add startup, readiness and liveness probes. Size startup from the measured worst-case boot time.
4. **Termination:** Add a preStop drain. Set `terminationGracePeriodSeconds` from measured p99 request time plus endpoint-removal time.
5. **Resources:** Set CPU and memory requests on all containers, and memory limits. Decide on CPU limits after throttling tests.
6. **HPA:** Set `minReplicas` ≥ 6. Review the stabilization window and scale-up policies.
7. **Zone spread:** Add zone spread constraints and run a zone-loss drill.
8. **Networking:** Confirm the CNI enforces NetworkPolicy, then apply default-deny plus explicit API, database and DNS allows. Test both ends of each connection.
9. **Storage:** Use a `Retain` StorageClass for database data and patch existing PVs. Document the PVC deletion procedure.

**Limits these docs don't guarantee, which need validating in the application or cluster:**

- Whether 30 s, or any grace period, covers your longest requests and your load balancers' reaction time.
- Whether you have spare capacity in the remaining zones for surge, rescheduling and HPA during a zone outage.
- Whether your CNI enforces NetworkPolicy, including DNS and non-TCP/UDP behaviour.
- Startup time under load, and whether the HPA's set-aside rules react fast enough to traffic spikes.
- How the database handles connection churn during rollouts and failover. The docs don't cover this.