# Decision memo: API Deployment production readiness (Kubernetes v1.32 docs)

**Verdict: do not approve as proposed.** Four parts of the design conflict with what the documentation says: the rollout setting (`maxUnavailable: 2`), Secrets stored in Git, default-allow networking, and the assumption that 30 seconds is enough to finish requests. Every citation below is a path under `docs/` with source line numbers. Each claim is labelled **Guarantee** (the docs promise it), **Config** (a choice the team makes), **Prereq** (something that must exist first) or **Not established** (the docs don't cover it).

## 1. PDB `minAvailable: 5`

With 6 replicas, a minimum of 5 allows only 1 voluntary disruption at a time (`concepts/workloads/pods/disruptions.md:118-121`).

- **Node failure: no guarantee.** A node failure is an involuntary disruption (`disruptions.md:30-34`). A PDB cannot prevent involuntary disruptions; they only count against the budget (`disruptions.md:130-131`). If a failed node holds 2 replicas, 4 remain.
- **Node drain: limited, not guaranteed.** `kubectl drain` uses the Eviction API, which honours the PDB. Rejected evictions are retried until they succeed or a timeout is reached (`disruptions.md:107-116`), so the drain can block (`disruptions.md:195-196`). This only holds if every tool uses the Eviction API. Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:62-65`). The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy so a drain can evict misbehaving Pods (`disruptions.md:138-141`).
- **Rolling update: not limited by the PDB.** Rollout Pods count against the budget, but Deployments are not limited by PDBs during rollouts. Rollout safety comes from the Deployment spec (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability can fall to 4 (`concepts/workloads/controllers/deployment.md:1191-1199`).

**Recommendation (Config):** set `maxUnavailable: 0` and `maxSurge: 1`. This is valid because `maxUnavailable` may be 0 when `maxSurge` is not 0 (`deployment.md:1194`, `1203-1206`). Add `minReadySeconds` and `progressDeadlineSeconds` (`deployment.md:1314-1325`). Surge Pods need spare capacity (`deployment.md:329-330`).

## 2. Zone spreading

Use `topologyKey: topology.kubernetes.io/zone` (`concepts/scheduling-eviction/topology-spread-constraints.md:117-120`, `209`) with `maxSkew: 1`:

- **`maxSkew`** with `DoNotSchedule` is the largest allowed difference between a zone's matching-Pod count and the global minimum (`topology-spread-constraints.md:82-91`).
- **`DoNotSchedule`** (the default) leaves a Pod unscheduled when placing it would break the constraint. **`ScheduleAnyway`** schedules it anyway and only prefers placements with lower skew (`topology-spread-constraints.md:124-126`).
- **`minDomains`** (only valid with `DoNotSchedule`) treats the global minimum as 0 when fewer eligible domains exist (`topology-spread-constraints.md:95-115`).

**Zone outage (partly not established).** Spreading is enforced only at scheduling time. Removing Pods can leave the spread imbalanced (`topology-spread-constraints.md:607-611`). Zones are discovered from existing nodes, so a zone with no nodes is not counted (`topology-spread-constraints.md:614-623`). The docs don't say exactly how replacement Pods behave during a partial zone outage. Under `DoNotSchedule` they may stay Pending. **Recommendation:** use `DoNotSchedule` on zone with `maxSkew: 1`, consider `ScheduleAnyway` on hostname, and test a zone outage.

## 3. Probes for slow startup

- **startupProbe:** set `failureThreshold × periodSeconds` to at least the worst-case startup time. The docs' example gives 30×10 = 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`). Liveness and readiness probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:492-497`; `configure-liveness-readiness-startup-probes.md:31-35`). If the startup probe fails, the container is killed and restarted according to `restartPolicy`.
- **readinessProbe:** traffic stops when it fails, because the Pod's IP is removed from the Service endpoints (`pod-lifecycle.md:485-490`). It runs for the container's whole life (`configure-liveness-readiness-startup-probes.md:360-362`).
- **livenessProbe:** a failure kills the container, which is then subject to `restartPolicy` (`pod-lifecycle.md:479-483`).

Liveness and readiness are independent of each other (`configure-liveness-readiness-startup-probes.md:364-368`). Keep database checks in readiness, not liveness: the docs suggest readiness for checking back-end dependencies (`pod-lifecycle.md:524-528`), and a database outage should not trigger restarts.

## 4. Termination

1. The Pod is marked Terminating. If a `preStop` hook exists, it runs inside the grace period, which defaults to 30 s. If the hook overruns, the kubelet grants a one-off 2 s extension (`pod-lifecycle.md:584-601`).
2. TERM is sent to each container's PID 1, in arbitrary order (`pod-lifecycle.md:603-610`, `572`).
3. **At the same time**, the endpoints are marked terminating with `ready=false`. The `serving` condition still reflects actual readiness, which supports connection draining (`pod-lifecycle.md:612-632`).
4. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:636-644`).

**30 s is not guaranteed to finish requests.** It is only a deadline. Size `terminationGracePeriodSeconds` to cover the preStop time plus the longest request (`pod-lifecycle.md:599-600`), and validate it.

## 5. Resources

- **Requests:** the kubelet reserves at least the request (`concepts/configuration/manage-resources-containers.md:20-23`). A container may use more than its request (`manage-resources-containers.md:29-30`), and the CPU request acts as a weighting under contention (`manage-resources-containers.md:255-257`).
- **CPU limit:** a hard ceiling enforced by throttling (`manage-resources-containers.md:43-46`, `252-254`). Containers are not killed for CPU use (`manage-resources-containers.md:275-276`).
- **Memory limit:** enforced reactively by OOM kills (`manage-resources-containers.md:48-53`, `261-265`). Exceeding the memory request under node pressure risks eviction (`manage-resources-containers.md:271-273`).
- **HPA:** utilization is a percentage of the request. If any container lacks a CPU request, utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:90-102`). **Prereq:** set CPU requests on every container, including sidecars.

## 6. HPA behaviour

- The raw formula is `ceil(current × metric/target)`, with a 0.1 tolerance (`horizontal-pod-autoscale.md:135-147`).
- Pods being deleted are ignored and failed Pods are discarded. Pods with missing metrics are set aside. For CPU, not-yet-ready Pods are set aside too (`horizontal-pod-autoscale.md:153-165`), using the 30 s initial-readiness delay and the 5-minute CPU initialization period (`horizontal-pod-autoscale.md:167-178`).
- Missing metrics are then assumed to be 100% of target when scaling down and 0% when scaling up. Not-yet-ready Pods are assumed to be at 0% (`horizontal-pod-autoscale.md:183-191`). If the result reverses direction or falls within the tolerance, the HPA does nothing (`horizontal-pod-autoscale.md:193-197`). The status still reports the raw average (`horizontal-pod-autoscale.md:199-202`).
- The default downscale stabilization window is 5 minutes, using the highest recommendation within that window (`horizontal-pod-autoscale.md:213-218`, `480-486`). Scale-up has no window.

Slow startup therefore delays and dampens scale-up. **Prereq:** a metrics API, usually Metrics Server (`horizontal-pod-autoscale.md:113-118`).

## 7. Network policy

- **Prereq:** a network plugin that enforces NetworkPolicy. Without one, the objects have no effect (`concepts/services-networking/network-policies.md:45-49`).
- Pods are non-isolated by default. Any policy that selects a Pod for a direction isolates it in that direction, and reply traffic is implicitly allowed (`network-policies.md:51-73`).
- Policies are additive: the allowed traffic is the union of all applicable policies (`network-policies.md:75-77`).
- A connection needs both the source Pod's egress and the destination Pod's ingress to allow it (`network-policies.md:79-81`).
- Traffic to and from the Pod's own node is always allowed (`network-policies.md:35-36`, `70-71`).
- Deny-all is guaranteed only for TCP, UDP and SCTP (`network-policies.md:275-279`).
- Enforcement timing is not observable through the API, and newly started Pods may briefly have no connectivity (`network-policies.md:362-384`).

**Plan:** apply default deny for both ingress and egress (`network-policies.md:254-259`). Then allow ingress from the clients/ingress Pods, egress to the database, and the matching ingress on the database side. **DNS is not covered in the NetworkPolicy doc.** My inference from egress isolation (`network-policies.md:62-65`) is that DNS egress must be allowed explicitly. Validate it.

## 8. Secrets

**Base64 is not protection.** The docs call base64-encoded values "obscured but not secret" (`concepts/configuration/secret.md:306`). By default, Secrets are stored unencrypted in etcd. Anyone who can create a Pod or Deployment in the namespace can read any Secret in it (`secret.md:35-48`). Committing Secrets to Git therefore exposes them.

- **Encryption at rest:** configure a non-`identity` provider such as `aescbc`, `secretbox` or KMS first in the provider list. `identity` provides no confidentiality (`tasks/administer-cluster/encrypt-data.md:64-70`, `95-98`, `151`).
- **RBAC:** `list` and `watch` reveal Secret contents just as `get` does (`concepts/security/rbac-good-practices.md:93-98`). Permission to create workloads implicitly grants access to the namespace's Secrets and its ServiceAccounts (`rbac-good-practices.md:100-108`).

## 9. Storage reclaim

- A StorageClass's `reclaimPolicy` applies when PVs are dynamically provisioned. It is `Delete` if unset (`concepts/storage/storage-classes.md:34-36`, `128-132`), and dynamically provisioned PVs inherit it (`concepts/storage/persistent-volumes.md:205-210`).
- Changing an existing PV requires patching that PV (`persistent-volumes.md:207-210`).
- **Not established:** no reviewed passage explicitly says what happens to existing PVs when the class's policy changes. Treat it as unverified.
- **Retain:** after the PVC is deleted, the PV becomes "released" and must be reclaimed by hand (`persistent-volumes.md:185-199`).
- **Delete:** removes both the PV and the backing storage asset (`persistent-volumes.md:201-205`).
- **StatefulSets:** deleting a StatefulSet or its Pods does not delete the PVCs by default (`concepts/workloads/controllers/statefulset.md:242-244`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`, default `Retain`) controls that (`statefulset.md:391-415`, `423`). It applies only to deletion and scale-down, not to node failure (`statefulset.md:417-421`).

Deleting a PVC is what triggers the PV's reclaim policy.

**Recommendation:** use `Retain` for database volumes.

## 10. Prioritized checklist

1. Remove Secrets from Git, enable encryption at rest, and restrict RBAC for Secrets and workload creation (Q8).
2. Set `maxUnavailable: 0`, `maxSurge: 1`, `minReadySeconds`; keep the PDB at `minAvailable: 5` with `AlwaysAllow` (Q1).
3. Add startup, readiness and liveness probes; keep the database check in readiness only (Q3).
4. Set CPU and memory requests on all containers, plus a memory limit; decide on a CPU limit by measuring throttling (Q5).
5. Confirm Metrics Server, then tune the HPA scale-up and downscale windows (Q6).
6. Add a zone spread constraint and run a zone-loss drill (Q2).
7. Size the grace period and preStop hook to the longest request, and drain using the `serving` condition (Q4).
8. Confirm the CNI enforces policy, apply default deny, then add allow rules including DNS; test the connection matrix (Q7).
9. Use a `Retain` StorageClass for the database and verify existing PVs individually (Q9).

**Limits that still need application or cluster validation:**

- The real worst-case startup time, longest request time and drain behaviour.
- How the CNI enforces policy and how fast, including DNS egress.
- Spare capacity in each zone for surge and replacement Pods, and the scheduler's behaviour in a zone outage.
- Which external maintenance tooling actually uses the Eviction API.
- The database's own failover and HA. None of the reviewed docs cover this.