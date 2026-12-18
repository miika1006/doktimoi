# Decision memo: six-replica API on Kubernetes v1.32

**Status:** Not approved as written. Five items have to change: the PDB/rollout combination, how Secrets are handled, the network policy, the termination budget, and the storage reclaim policy.

All paths below are relative to `docs/`. Each point is labelled: **[G]** = documented guarantee, **[C]** = configuration choice, **[P]** = prerequisite, **[N]** = not established by these docs or needs validation.

---

### 1. PDB `minAvailable: 5`

- **Node failure:** The PDB does not protect against it. **[G]** "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:131-132`).
- **Node drain:** The PDB is honoured only by tools that call the Eviction API. `kubectl drain` does, and it retries rejected evictions until a timeout is reached (`disruptions.md:107-117`). **[G]** An eviction is allowed only if at least `minAvailable` Pods stay available afterwards (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:70-72`).
  - With 6 replicas, the budget allows one eviction at a time.
  - If one Pod is already down, drains stall. A PDB that allows zero evictions means a drain "never completes" (`tasks/run-application/configure-pdb.md:157-161`).
  - **[C]** Set `unhealthyPodEvictionPolicy: AlwaysAllow` so Pods that never become healthy can't block drains (`disruptions.md:138-141`; `configure-pdb.md:244-278`).
- **Rolling update:** **[G]** Deployments "are not limited by PDBs when doing rolling upgrades", although the Pods they take down still count against the budget (`disruptions.md:133-136`).
  - `maxUnavailable` is the floor that actually applies during a rollout (`concepts/workloads/controllers/deployment.md:1189-1199`). With `maxUnavailable: 2`, availability can drop to 4, which breaks the stated intent of keeping 5.
  - **Recommendation [C]:** `maxUnavailable: 0`, `maxSurge: 1` (or 2). `maxSurge` can't be 0 when `maxUnavailable` is 0 (`deployment.md:1203-1206`). Surge Pods need spare capacity in each zone **[N]**.

### 2. Zone spreading

- **[C]** Add a topology spread constraint: `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`. Nodes that share a value for that label form one domain (`reference/kubernetes-api/workload-resources/pod-v1.md:226-228`).
- **[G]** What `maxSkew` means depends on the mode:
  - With `DoNotSchedule`, it is the largest allowed difference from the global minimum.
  - With `ScheduleAnyway`, the scheduler only prefers placements that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:78-93`).
- **[G]** `DoNotSchedule` leaves the Pod Pending if the constraint can't be met (`topology-spread-constraints.md:287-295`). `ScheduleAnyway` keeps Pods schedulable, but the preference is weighed together with other scoring (`topology-spread-constraints.md:345-354`).
- **When a zone is unavailable:**
  - Under `DoNotSchedule`, replacement Pods may stay Pending.
  - Domains are discovered only from existing nodes. A zone scaled to zero nodes "won't be considered" (`topology-spread-constraints.md:607-623`).
  - Constraints are not re-enforced when Pods are removed, so the spread can become imbalanced (same lines).
- **Recommendation:** Use `ScheduleAnyway` for zones, so losing a zone doesn't block capacity. Add a node-level constraint as well. The trade-off between zone balance and capacity is a decision the team has to make **[N]**.

### 3. Probes for slow startup

- **[G]** Use a startup probe where `failureThreshold × periodSeconds` covers the worst-case startup time. The documented example is 30 × 10 s = 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **[G]** All other probes are disabled until the startup probe succeeds. If the startup probe fails, the container is killed and its restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:492-497`).
- **When traffic stops:** **[G]** As soon as the readiness probe fails, the Pod IP is removed from Service endpoints. Readiness defaults to `Failure` before the initial delay (`pod-lifecycle.md:485-490`).
- **When a container restarts:** **[G]** Only when liveness fails (`pod-lifecycle.md:479-483`).
- **[C]** Use a higher liveness `failureThreshold` than readiness, so the Pod is marked not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).
- **[C]** The liveness check must not depend on the database. This is an inference, not a documented rule.

### 4. Termination

- **[G]** Order of events (`pod-lifecycle.md:575-640`):
  1. The Pod is marked Terminating and the grace-period clock starts.
  2. The `preStop` hook runs, and its time counts against the same grace period. If it overruns, the kubelet grants a one-time 2-second extension.
  3. SIGTERM is sent to PID 1 of each container.
  4. When the grace period expires, SIGKILL is sent.
- **[G]** At the same time, the control plane removes the Pod from service endpoints. Terminating endpoints always have `ready=false`, and `serving` reports whether the Pod can still drain traffic (`concepts/services-networking/endpoint-slices.md:102-117`).
- **Is 30 seconds enough?** It is not guaranteed. 30 s is only the default (`pod-lifecycle.md:591-594`), and a `preStop` hook that needs more time requires raising `terminationGracePeriodSeconds`.
- **[N]** Set the grace period to at least `preStop` + the longest request duration + margin. The longest request duration has to be measured.

### 5. Resources

- **[G]** CPU limits are enforced by throttling. Memory limits are enforced by OOM kills, reactively and only under memory pressure (`concepts/configuration/manage-resources-containers.md:43-61`).
- **[G]** HPA utilization is a percentage of the container's request. If any container lacks the request, CPU utilization "will not be defined and the autoscaler will not take any action" (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **[C]** Set CPU requests on every container, sidecars included. Set memory limits deliberately.
- **[N]** Whether to use a CPU limit at all: throttling could slow startup and long requests, and the docs don't settle the trade-off.

### 6. HPA behaviour

- **[G]** The base formula is `ceil(current × currentMetric/desiredMetric)`, with 0.1 tolerance (`horizontal-pod-autoscale.md:129-150`).
- **Missing metrics:** **[G]** Pods with missing metrics are set aside. The average is then recomputed as if they used 100% of the target on scale-down and 0% on scale-up (`horizontal-pod-autoscale.md:155-187`).
- **Not-yet-ready Pods:** **[G]** When scaling on CPU, not-yet-ready Pods are set aside and assumed to be at 0% on scale-up (`horizontal-pod-autoscale.md:188-191`). The defaults are a 30 s initial-readiness delay and a 5-minute CPU initialization period (`horizontal-pod-autoscale.md:166-180`).
- **[G]** If the recomputed ratio reverses direction or falls within tolerance, no scaling happens. The status still reports the original, unadjusted value (`horizontal-pod-autoscale.md:193-202`).
- **[G]** Scale-down has a 300 s default stabilization window. Scale-up has none, but is limited to max(4 Pods, 100%) per 15 s (`horizontal-pod-autoscale.md:457-486`).
- **[P]** The Metrics Server has to be deployed separately (`horizontal-pod-autoscale.md:113-117`).
- **[C]** Set HPA `minReplicas` to at least 6 so autoscaling doesn't defeat the PDB.

### 7. Network policy

- **[G]** Pods are non-isolated by default. A Pod becomes isolated in a direction once any policy selecting it lists that direction in `policyTypes` (`concepts/services-networking/network-policies.md:59-74`).
- **[G]** Policies are additive (`network-policies.md:76-78`). A connection is allowed only if the source's egress policy and the destination's ingress policy both allow it (`network-policies.md:80-81`).
- **[C]** Start with default-deny for both ingress and egress (`network-policies.md:256-262`). Then allow:
  - ingress from the ingress/client tier to the API port;
  - egress from the API to the database port, plus a matching ingress rule on the database;
  - DNS for all Pods (`concepts/security/multi-tenancy.md:210-234`).
- **[P]** Policies need a network plugin that supports them; otherwise they have no effect (`network-policies.md:47-49`).
- **[N]** Policies only guarantee filtering for TCP, UDP and SCTP (`network-policies.md:266-279`). Whether `ipBlock` sees rewritten source/destination IPs varies by plugin (`network-policies.md:192-199`).

### 8. Secrets

- **[G]** Base64 is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default. Anyone who can create a Pod, or indirectly a Deployment, in the namespace can read every Secret there (`secret.md:35-46`).
- **[C]** Remove Secrets from Git.
- **[C]** Enable encryption at rest (`tasks/administer-cluster/securing-a-cluster.md:253-265`; `tasks/administer-cluster/encrypt-data.md`).
- **[C]** Grant least-privilege RBAC on Secrets (`secret.md:44-46`).
- **[C]** Restrict who can create workloads. Workload creation implicitly grants access to Secrets and to the namespace's ServiceAccounts (`concepts/security/rbac-good-practices.md:102-120`).
- **[C]** Enforce the Baseline or Restricted Pod Security Standard (same lines).
- **[N]** How secrets are managed outside Git is not covered by these docs.

### 9. Storage reclaim

- **[G]** Dynamically provisioned PVs take the reclaim policy of their StorageClass, which defaults to `Delete`. Otherwise "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`; `concepts/storage/storage-classes.md:128-135`).
- **Inference:** Changing the StorageClass policy does not retroactively change existing PVs. They have to be patched one by one.
- **Delete vs Retain:**
  - **[G]** `Delete` removes both the PV and the external storage asset.
  - **[G]** `Retain` leaves the volume "Released", and an administrator has to reclaim it manually (`persistent-volumes.md:187-199`).
- **PVC deletion vs StatefulSet deletion or scaling:**
  - **[G]** Deleting a PVC triggers the reclaim policy.
  - **[G]** Deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`).
  - **[G]** `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`) changes this; the docs note the `StatefulSetAutoDeletePVC` feature gate (`statefulset.md:391-402`). `whenScaled` defaults to `Retain` (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:143-145`).
  - **[G]** The retention policy doesn't apply when a Pod is replaced after node failure (`statefulset.md:417-421`).
- **[C]** Use `Retain` for database volumes and patch the PVs that already exist.

### 10. Prioritized checklist

1. Move Secrets out of Git, enable encryption at rest, tighten RBAC on Secrets and workload creation, and enforce Pod Security.
2. Patch existing database PVs to `Retain`, change the StorageClass, and check the StatefulSet PVC retention policy.
3. Set the rollout to `maxUnavailable: 0`, `maxSurge: 1`. Keep the PDB at `minAvailable: 5`, add `AlwaysAllow`, and set HPA `minReplicas` ≥ 6.
4. Add startup, readiness and liveness probes sized from the measured worst-case startup time.
5. Set CPU requests on all containers, set memory limits, and confirm the Metrics Server is running.
6. Raise `terminationGracePeriodSeconds` above `preStop` + the longest request, and test draining with the EndpointSlice `serving` condition.
7. Add zone spreading with `ScheduleAnyway` plus a node-level constraint.
8. Confirm the CNI enforces NetworkPolicy, then apply default-deny plus the DNS, client and database allow rules.
9. Validate with a test node drain, a rollout under load, and a simulated zone loss.

**Limits these docs do not guarantee and that need validation [N]:**
- The real worst-case startup and request durations, which determine probe thresholds and the grace period.
- Whether the CNI enforces policies, how it handles non-L4 protocols, and whether `ipBlock` sees rewritten IPs.
- Spare zone capacity for surge Pods and zone-loss recovery, including node-autoscaler awareness of topology.
- Losses from node failure, which the PDB can't prevent.
- Whether the database tolerates connection churn during rollouts and scaling.
- How long `kubectl drain` waits before it times out.