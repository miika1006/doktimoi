# Decision memo: API Deployment production review (Kubernetes v1.32 docs)

**Verdict:** Don't approve the design as proposed. Three parts conflict with what the docs guarantee: a rollout with `maxUnavailable: 2` against a PDB with `minAvailable: 5`, base64 Secrets kept in Git, and the default-`Delete` storage policy. Other parts rest on things the docs say they don't provide, such as a PDB protecting against involuntary failures or 30 seconds being enough to drain long requests. All paths below are relative to `docs/`.

**Labels used:** **[G]** documented guarantee or behaviour, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs. "Inference" marks my own reasoning.

---

### 1. Does the PDB guarantee five available replicas?

No, not in any of the three cases.

- **Node failure.** This is an involuntary disruption (`concepts/workloads/pods/disruptions.md:26-38`). **[G]** PDBs "cannot be prevented" from this; such disruptions only count against the budget (`disruptions.md:130-131`). Node-pressure eviction also ignores PDBs and `terminationGracePeriodSeconds` (`concepts/scheduling-eviction/node-pressure-eviction.md:32-36`). Scheduler preemption respects PDBs only on a best-effort basis (`concepts/scheduling-eviction/pod-priority-preemption.md:230-238`).
- **Node drain.** This is voluntary. **[G]** The Eviction API lets an eviction through only if at least `minAvailable` Pods stay available (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:67-72`). `kubectl drain` retries rejected evictions until they succeed or it times out (`disruptions.md:111-116`). With six replicas and `minAvailable: 5`, one Pod can be evicted at a time (pattern at `disruptions.md:118-121`). **[P]** This only holds if your tooling uses the Eviction API (`disruptions.md:107-109`). **[C]** The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy so a drain isn't blocked by unhealthy Pods (`disruptions.md:137-141`).
- **Rolling update.** **[G]** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). `maxUnavailable: 2` allows availability to drop to 4 (`concepts/workloads/controllers/deployment.md:1191-1199`). Terminating Pods don't count toward `availableReplicas` (`deployment.md:327-332`).

**Recommendation [C]:** use `maxUnavailable: 0` with `maxSurge: 1`. `maxUnavailable` may be 0 when `maxSurge` isn't 0 (`deployment.md:1191-1194`, `1201-1206`). Inference: availability then stays at or above 6 minus 0 during the rollout. Also note that the PDB's "intended" count comes from `.spec.replicas`, which the HPA changes (`disruptions.md:124-128`).

### 2. Zone spreading

- **[C]** Set `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`.
- `maxSkew` is required and must be greater than 0. Under `DoNotSchedule` it is the largest allowed difference from the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:82-93`).
- `DoNotSchedule` is the default and refuses to place a Pod that would break the constraint. `ScheduleAnyway` still places it but prefers lower skew (`topology-spread-constraints.md:124-126`, `345-352`).
- Without your own constraints, the scheduler's built-in zone default is a weak `maxSkew: 5` with `ScheduleAnyway` (`topology-spread-constraints.md:532-547`).
- **Zone outage [N]:** the docs don't describe whole-zone failure directly.
  - **[G]** The scheduler only knows the zones that currently have nodes (`topology-spread-constraints.md:615-623`).
  - **[G]** Nothing guarantees the spread stays balanced after Pods are removed (`topology-spread-constraints.md:607-611`).
  - `minDomains` can force the global minimum to 0 when too few domains exist (`topology-spread-constraints.md:107-110`).
  - Inference: with `DoNotSchedule`, replacement Pods may stay Pending instead of piling into the surviving zones. Choose deliberately between spread and capacity, and test it.

### 3. Probes for slow startup

- **[C]** Add a `startupProbe` with `failureThreshold × periodSeconds` covering the worst-case startup time. The docs' example gives 30 × 10 s = 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **[G]** All other probes are disabled until the startup probe succeeds. If it fails, the container is killed and handled by its restart policy (`concepts/workloads/pods/pod-lifecycle.md:494-498`).
- **When traffic stops [G]:** a failed readiness probe removes the Pod's IP from Service endpoints. Readiness starts as `Failure` before the initial delay (`pod-lifecycle.md:485-490`), so the Pod gets traffic only after readiness succeeds (`pod-lifecycle.md:514-518`).
- **When a container restarts [G]:** a failed liveness probe kills the container (`pod-lifecycle.md:480-483`).
- Keep liveness fast and independent of the database. Inference: a database outage should make Pods unready, not restart them.

### 4. Termination order

1. The Pod is marked Terminating with a deadline.
2. `preStop` runs inside the grace period. The default grace period is 30 s. If `preStop` overruns, the kubelet grants a one-off 2 s extension (`pod-lifecycle.md:584-601`).
3. SIGTERM goes to PID 1 in each container, in arbitrary order (`pod-lifecycle.md:603-610`).
4. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:635-640`).

At the same time as step 1, endpoints are marked terminating with `ready=false`. Load balancers stop sending regular traffic, and `serving` still shows the Pod's actual readiness (`pod-lifecycle.md:612-632`; `concepts/services-networking/endpoint-slices.md:104-117`).

**Is 30 s enough? [N]** Nothing guarantees 30 s finishes long requests. The docs say to raise `terminationGracePeriodSeconds` if `preStop` needs longer (`pod-lifecycle.md:598-601`). **[C]** Size it to `preStop` time plus your longest request time.

### 5. Resources

- **CPU limits [G]** are enforced by throttling; a container can't exceed them (`concepts/configuration/manage-resources-containers.md:36-46`).
- **Memory limits [G]** are enforced reactively by OOM kills, and only under memory pressure (`manage-resources-containers.md:48-54`). With no memory limit, a container may use all of the node's memory and is more likely to be OOM-killed (`tasks/configure-pod-container/assign-memory-resource.md:304-309`).
- **Requests are required for the HPA [P].** Utilization is usage divided by request (`tasks/run-application/horizontal-pod-autoscale.md:257-274`). If any container lacks the request, CPU utilization is undefined and the HPA takes no action for that metric (`horizontal-pod-autoscale.md:99-102`).

### 6. HPA behaviour

- **Raw ratio:** desired = ceil(current × currentMetric / targetMetric). It skips scaling within a 0.1 tolerance (`horizontal-pod-autoscale.md:129-147`; `reference/command-line-tools-reference/kube-controller-manager.md:550-555`).
- **Set-aside Pods [G]:** Pods with missing metrics are set aside, and so are not-yet-ready Pods when scaling on CPU (`horizontal-pod-autoscale.md:154-178`).
  - Missing metrics are then assumed to be 100% of target on scale-down and 0% on scale-up.
  - Not-yet-ready Pods are assumed to be 0%, which dampens scale-up.
  - The HPA doesn't scale if the recomputed ratio reverses direction or falls within tolerance (`horizontal-pod-autoscale.md:183-197`).
- **Status can mislead:** the HPA status reports the original, unadjusted utilization (`horizontal-pod-autoscale.md:199-202`).
- **Failed metric fetches:** if one metric can't be fetched, a scale-down is skipped (`horizontal-pod-autoscale.md:204-211`).
- **Downscale stabilization:** the HPA uses the highest recommendation within a window that defaults to 5 minutes (`horizontal-pod-autoscale.md:213-218`).
- **Slow startup matters here:** the CPU initialization period defaults to 5 minutes and the readiness delay to 30 s (`horizontal-pod-autoscale.md:166-178`). Remove `spec.replicas` from the manifest (`horizontal-pod-autoscale.md:564-570`).

### 7. Network least privilege

- **[G]** Pods are non-isolated by default. A policy that selects a Pod with `Ingress` or `Egress` in its `policyTypes` isolates it in that direction. Policies are additive: the allowed set is the union of all applicable policies. A connection needs both the source's egress and the destination's ingress to allow it (`concepts/services-networking/network-policies.md:51-81`).
- **[C]** Apply a default deny for ingress and egress (`network-policies.md:254-262`). Then allow:
  - ingress to the API from the ingress tier on the API port;
  - egress from the API to the database's port;
  - ingress at the database from the API.
- **DNS [N]:** the docs searched give no DNS allow-rule recipe. Inference: default-deny egress also blocks DNS lookups, so add an explicit DNS egress rule and test it.
- **[P]** The CNI plugin must enforce NetworkPolicy, or policies have no effect (`network-policies.md:45-49`). `endPort` and SCTP depend on plugin support (`network-policies.md:264-273`, `301-307`).
- **[G]** Pods created before the plugin processes a policy may start unprotected (`network-policies.md:362-366`).

### 8. Secrets

- **Base64 is not protection [G].** It is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default (`secret.md:35-37`). Keeping base64 Secrets in Git exposes them to anyone who can read the repository (inference).
- **Encryption at rest [C/P]:** configure an `EncryptionConfiguration` (`tasks/administer-cluster/encrypt-data.md:426-443`). Existing Secrets must be rewritten before they are encrypted (`encrypt-data.md:590-599`).
- **Pod creation is Secret access [G].** Anyone who can create a Pod, or a Deployment, in the namespace can read any Secret there (`secret.md:37-40`). Workload creation also grants every ServiceAccount's access in that namespace (`concepts/security/rbac-good-practices.md:102-120`).
- **[C]** Restrict who can create workloads, use namespaces as trust boundaries, and enforce Pod Security Baseline or Restricted (same source).

### 9. Storage reclaim

- **[G]** A dynamically provisioned PV gets its StorageClass's reclaim policy, which defaults to `Delete`. Otherwise "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`; `concepts/storage/storage-classes.md:126-135`). Inference: changing the StorageClass doesn't rewrite existing PVs, so patch each PV.
- **Retain:** after the PVC is deleted, the PV is "released" and data stays. Cleanup is manual (`persistent-volumes.md:185-199`).
- **Delete:** removes both the PV and the external storage asset (`persistent-volumes.md:203-206`).
- **StatefulSet deletion or scale-down [G]:** this doesn't delete volumes (`tutorials/stateful-application/cassandra.md:241-247`).
- **PVC deletion:** deleting PVCs may delete the volume, depending on reclaim policy. `persistentVolumeClaimRetentionPolicy` defaults to `Retain` for both `whenDeleted` and `whenScaled` (`concepts/workloads/controllers/statefulset.md:387-415`).

### 10. Prioritized rollout and validation checklist

1. Encrypt Secrets at rest, remove them from Git, rewrite existing Secrets, and tighten RBAC and workload-creation rights (Q8).
2. Patch the database PVs to `Retain` and set `reclaimPolicy: Retain` on the StorageClass. Test a restore (Q9).
3. Confirm the CNI enforces NetworkPolicy, then roll out default deny plus explicit allows, including DNS and the database (Q7).
4. Set CPU and memory requests, a memory limit, and decide on the CPU limit. Then enable the HPA (Q5, Q6).
5. Add startup, readiness and liveness probes sized to measured startup time (Q3).
6. Set `terminationGracePeriodSeconds` and `preStop` from measured request duration (Q4).
7. Switch the rollout to `maxUnavailable: 0` / `maxSurge: 1`, keep the PDB, and add `AlwaysAllow` (Q1).
8. Add a zone topology spread constraint and game-day a zone loss (Q2).

**Limits the docs don't guarantee; validate them yourself:**

- **Availability during real failures:** no PDB covers node or zone failure, pressure eviction, or preemption (Q1).
- **Graceful drain:** whether your load balancer honours `serving`/`terminating` and whether requests finish within the grace period (Q4).
- **Policy enforcement:** CNI enforcement and timing, and DNS reachability under egress deny (Q7).
- **Scheduling after zone loss:** behaviour with `DoNotSchedule` when capacity is short (Q2).
- **Autoscaling fit:** whether the HPA reacts fast enough given the 5-minute CPU initialization and stabilization windows (Q6).
- **Database behaviour:** the docs cover Kubernetes volume mechanics only. Connection-pool, failover and consistency behaviour of the stateful database are outside these docs.