Evidence is gathered; writing the memo now.

# Decision memo: API Deployment production design (Kubernetes v1.32 docs)

All paths are relative to the `docs` folder. Each answer is labelled as one of four kinds:
- **Guarantee:** behavior the docs state.
- **Config:** a choice the team makes.
- **Prereq:** something that must be in place first.
- **Not established:** something these docs do not show.

**Verdict:** Don't ship as proposed. Five parts are unsafe or work against each other: the PDB together with `maxUnavailable: 2`, Secrets in Git, default-allow networking, the default `Delete` reclaim policy, and an untested 30 s grace period.

## 1. Does the PDB keep five replicas available?

- **Node failure: No.** Hardware failure, a kernel panic, a VM disappearing, a network partition and node-pressure eviction are involuntary disruptions (`concepts/workloads/pods/disruptions.md:21-35`). A PDB cannot prevent these, although they still count against the budget (`disruptions.md:130-131`).
- **Node drain: Mostly yes.** `kubectl drain` goes through the Eviction API, which respects the PDB. Rejected evictions are retried until the Pods are gone or a timeout is reached (`disruptions.md:108-116`). With 6 replicas and `minAvailable: 5`, one eviction is allowed at a time (`disruptions.md:118-121`). Evicted Pods still get their grace period (`disruptions.md:143-145`).
  - It only holds for tools that use the Eviction API. Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:60-63`).
  - The default unhealthy-Pod policy can stall a drain. The docs recommend `AlwaysAllow` (`disruptions.md:138-141`).
- **Rolling update: No.** Deployments are not limited by PDBs during rolling updates (`disruptions.md:133-136`). The proposed `maxUnavailable: 2` allows availability to drop to 4.
  - `maxUnavailable` is rounded down and defaults to 25%. It can be 0 only if `maxSurge` is not 0 (`concepts/workloads/controllers/deployment.md:1189-1199`).
  - `maxSurge` is rounded up and defaults to 25% (`deployment.md:1201-1206`).
- **Recommendation (config):**
  - Rollout: `maxUnavailable: 0` and `maxSurge: 1` (or 2).
  - PDB: `minAvailable: 5`, or better a percentage so it scales with the HPA.
  - Add `unhealthyPodEvictionPolicy: AlwaysAllow`.
- **Inference:** if a whole zone fails (two Pods lost), the PDB allows zero further evictions, so drains block until capacity returns.

## 2. Spreading replicas across zones

- **How the fields work:**
  - With `DoNotSchedule`, `maxSkew` is the largest allowed difference between a zone's matching Pod count and the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:76-93`).
  - `DoNotSchedule` is the default and refuses placement. `ScheduleAnyway` places the Pod anyway and only prefers the less loaded zones (`reference/kubernetes-api/workload-resources/pod-v1.md:209-263`).
  - Under `DoNotSchedule`, the scheduler won't make the spread more imbalanced, but the cluster can stay imbalanced (same range).
  - The `ScheduleAnyway` preference is weighed together with other scheduling priorities (`topology-spread-constraints.md:350-354`).
  - The built-in default zone constraint is only `maxSkew: 5` with `ScheduleAnyway` (`topology-spread-constraints.md:532-547`). That is too weak for this design.
- **Recommendation (config):**
  - `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, `whenUnsatisfiable: DoNotSchedule`.
  - Optionally add a hostname constraint with `ScheduleAnyway`.
  - `minDomains` works only together with `DoNotSchedule` (`topology-spread-constraints.md:107-108`).
- **When a zone is unavailable (not established as safe):**
  - The scheduler learns about zones only from existing nodes. A zone scaled to zero nodes is not considered (`topology-spread-constraints.md:605-623`).
  - Constraints are not re-checked when Pods are removed (same range).
  - **Inference:** with `DoNotSchedule`, replacement Pods may stay Pending rather than pile into the surviving zones. Decide whether that is acceptable.

## 3. Probes for slow startup

- **Startup probe:**
  - While a startup probe is defined, all other probes are disabled until it succeeds. If it fails, the container is killed and its restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:474-500`).
  - Set `failureThreshold × periodSeconds` to cover the worst-case startup time. After the first success, the liveness probe takes over (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **When traffic stops (guarantee):** when the readiness probe fails, the Pod's IP is removed from Service endpoints. Readiness starts out as `Failure` (`pod-lifecycle.md:486-491`). The readiness probe runs for the container's whole life (`configure-liveness-readiness-startup-probes.md:349-388`).
- **When a container restarts (guarantee):** when the liveness probe fails (`pod-lifecycle.md:480-484`).
- **Config:** readiness can also check back-end dependencies such as the database. Liveness should check only the app itself (`pod-lifecycle.md:524-529`).
- **Not established:** your real worst-case startup time. Measure it.

## 4. Termination order

The sequence (`pod-lifecycle.md:584-610`, `pod-lifecycle.md:634-646`):
1. The Pod is marked Terminating with its grace period. The grace-period clock starts here.
2. The `preStop` hook runs. If it is still running when the grace period ends, the kubelet grants one extra 2 seconds.
3. TERM is sent to process 1 of each container, in arbitrary order.
4. When the grace period expires, SIGKILL is sent to any process still running.

`preStop` time comes out of the same budget. If the hook needs more time, `terminationGracePeriodSeconds` must be raised (`pod-lifecycle.md:599-601`).

**Endpoints:** at the same time, terminating endpoints get `ready=false`, so load balancers stop sending regular traffic. The `serving` condition shows whether the Pod is still actually serving (`pod-lifecycle.md:612-634`, `concepts/services-networking/endpoint-slices.md:100-117`).

**Is 30 s guaranteed to finish requests? No.** The docs only say to set the value "longer than the expected cleanup time" (`reference/kubernetes-api/workload-resources/pod-v1.md:269-295`). Size it to the longest request plus the `preStop` time.

## 5. CPU and memory resources

- **Limits (guarantee):**
  - A CPU limit is a hard limit enforced by throttling.
  - A memory limit is enforced reactively by OOM kills, and only under memory pressure (`concepts/configuration/manage-resources-containers.md:27-67`).
  - CPU limits can have unintended effects on autoscaling. Setting a memory limit above the request can expose the whole node to OOM issues (`concepts/security/security-checklist.md:143-152`).
- **HPA (guarantee):** if any container in the Pod has no CPU request, CPU utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`). The utilization target is measured as a percentage of the requested CPU (`reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v1.md:57-92`).
- **Config:** set a CPU request on every container, including sidecars. Set memory request equal to the limit. Be cautious with CPU limits.

## 6. HPA behavior

- **Missing metrics and not-yet-ready Pods (guarantee, `horizontal-pod-autoscale.md:167-202`):**
  - Pods with missing metrics are assumed to use 100% of the target on scale-down and 0% on scale-up.
  - Not-yet-ready Pods are assumed to use 0% on scale-up.
  - If the recomputed ratio reverses the scaling direction or falls within the tolerance, the HPA does nothing.
  - The status still reports the raw average.
  - A Pod counts as not yet ready based on the readiness delay (default 30 s) and the CPU initialization period (default 5 min). With slow startup, these defaults matter.
- **Downscale stabilization:** the default window is 300 s. Scale-up has no window and adds at most 100% or 4 Pods per 15 s (`horizontal-pod-autoscale.md:455-486`).
- **Why scaling differs from the raw ratio (inference):** the conservative assumptions above, the tolerance, the stabilization window and the policy rate limits all change the result.

## 7. Least-privilege networking

- **Isolation (guarantee, `concepts/services-networking/network-policies.md:51-81`):**
  - Pods are non-isolated by default.
  - A Pod becomes isolated for a direction only when some policy selects it with that direction in `policyTypes`.
  - Policies are additive: the allowed set is the union of all policies that apply.
  - A connection needs both the source Pod's egress and the destination Pod's ingress to allow it.
- **Default deny:** there are default-deny templates for ingress, egress, and both (`network-policies.md:214-262`).
- **DNS:** a default-deny baseline should include a rule that lets all Pods query DNS (`concepts/security/multi-tenancy.md:208-234`).
- **Prereq:** the network plugin must implement NetworkPolicy. Without one, policies have no effect (`network-policies.md:45-49`). Deny rules are guaranteed only for TCP, UDP and SCTP. ICMP and other protocols vary by plugin (`network-policies.md:264-280`).
- **Config:**
  - Default deny for both directions in the namespace.
  - Allow ingress from the ingress or load-balancer source on the API port.
  - Allow egress to DNS and to the database port.
  - The database side needs a matching ingress rule.

## 8. Are base64 Secrets in Git safe?

**No.** Base64 is "obscured but not secret" (`concepts/configuration/secret.md:305-308`).

- Secrets are stored unencrypted in etcd by default.
- Anyone who can create a Pod or a Deployment in the namespace can read every Secret in it.
- The required steps are encryption at rest, least-privilege RBAC, restricting Secret access to specific containers, and considering an external secret store (`secret.md:35-48`).

**Encryption at rest:**
- It is off unless `--encryption-provider-config` is set with a first provider other than `identity` (`tasks/administer-cluster/encrypt-data.md:53-73`).
- A raw key in the config file helps only moderately. KMS is preferred (`encrypt-data.md:351-360`).

**RBAC:** `get`, `list` and `watch` on Secrets all reveal their contents (`concepts/security/rbac-good-practices.md:93-98`, `reference/access-authn-authz/authorization.md:79-99`).

**Why Pod creation matters:** permission to create workloads also grants access to the namespace's Secrets and lets the Pod run as any ServiceAccount in it (`rbac-good-practices.md:100-120`).

**Not established:** how to keep secrets out of Git. These docs name no specific tool.

## 9. Storage reclaim policy

- **Changing a StorageClass's reclaim policy:** dynamically provisioned PVs take the class's `reclaimPolicy`, which defaults to `Delete`. Manually created PVs keep whatever policy they were given (`concepts/storage/storage-classes.md:126-135`).
  - Existing PVs must be edited or patched after creation (`concepts/storage/persistent-volumes.md:201-210`).
  - **Inference:** changing the StorageClass does not update PVs that already exist. Patch them one by one.
- **`Retain`:** after the PVC is deleted, the PV is released and the data stays. Cleanup is manual (`persistent-volumes.md:185-199`).
- **`Delete`:** removes both the PV and the external storage asset.
- **PVC deletion:** deleting a PVC that a Pod still uses is postponed until no Pod uses it (`persistent-volumes.md:123-136`).
- **StatefulSet deletion or scaling:** `persistentVolumeClaimRetentionPolicy` has separate `whenDeleted` and `whenScaled` settings, both `Retain` by default. They apply only to deletion or scale-down, not to replacing a Pod after node failure (`concepts/workloads/controllers/statefulset.md:387-436`).
  - The docs say this needs the `StatefulSetAutoDeletePVC` feature gate (`statefulset.md:387-394`).
- **Recommendation:** use `Retain` for the database StorageClass and patch any existing PVs.

## 10. Prioritized rollout and validation checklist

1. Enable etcd encryption with KMS and verify it. Remove Secrets from Git. Tighten RBAC on `get`/`list`/`watch` and on Pod creation (Q8).
2. Confirm the CNI enforces NetworkPolicy. Then apply default deny plus DNS, ingress and database rules, and test them from both ends (Q7).
3. Set `Retain` on the database StorageClass and patch existing PVs (Q9).
4. Set a rollout of `maxSurge: 1` / `maxUnavailable: 0`, a PDB with `AlwaysAllow`, and confirm drain tooling uses the Eviction API (Q1).
5. Add zone spread with `maxSkew: 1` and `DoNotSchedule`, and decide on behavior during a zone outage (Q2).
6. Configure startup, readiness and liveness probes, then grace period and `preStop` (Q3, Q4).
7. Set CPU requests on every container and tune HPA behavior (Q5, Q6).

**Limits these docs do not guarantee (must be validated):**
- **Real worst-case startup and request duration.** Grace-period and probe sizing depend on them (Q3, Q4).
- **Capacity during a zone outage.** The PDB cannot prevent it, and the spread constraints can't place Pods in a zone that has no nodes (Q1, Q2).
- **Your CNI's NetworkPolicy support,** including `endPort` and non-TCP/UDP behavior (Q7).
- **External load balancer draining timing** (`reference/networking/virtual-ips.md:619-642`).
- **Database failover and connection handling during termination.**
- **Whether the storage plugin actually honors `Delete`** (Q9).