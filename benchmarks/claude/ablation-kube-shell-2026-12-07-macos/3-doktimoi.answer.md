# Decision memo: six-replica API on Kubernetes v1.32

**Verdict:** Do not approve the design as proposed. Three parts work against each other or are unsafe: `maxUnavailable: 2` with `minAvailable: 5`, default-allow networking, and base64 Secrets stored in Git. Several other choices rely on defaults that the docs say do not guarantee what the team is assuming. All paths below are relative to `docs/`.

Labels used: **[G]** documented guarantee or behaviour · **[C]** configuration choice · **[P]** prerequisite · **[N]** not established by these docs. Anything marked *inference* is my reasoning, not quoted documentation.

---

## 1. Does the PDB keep five replicas available?

- **Node failure:** No. **[G]** A hardware failure, a deleted VM or a lost node is an *involuntary* disruption (`concepts/workloads/pods/disruptions.md:21-35`). PDBs cannot prevent these, although they "do count against the budget" (`disruptions.md:130-131`). Losing a node that runs two replicas leaves four.
- **Node drain:** Mostly yes. **[G]** `kubectl drain` uses the Eviction API, which respects PDBs. It retries rejected evictions until they succeed or a timeout is reached (`disruptions.md:107-116`). With 6 intended replicas and `minAvailable: 5`, only one Pod can be evicted at a time (`disruptions.md:118-121`). The drain blocks until replacements become available (`disruptions.md:192-195`).
  - **[N]** This only holds for tools that call the Eviction API. Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:59-62`).
  - **[C]** The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:139-142`).
- **Rolling update:** No. **[G]** Deployments "are not limited by PDBs when doing rolling upgrades", even though those Pods count against the budget (`disruptions.md:133-137`). `maxUnavailable: 2` lets the old ReplicaSet drop to 4 available Pods, i.e. `replicas - maxUnavailable` (`concepts/workloads/controllers/deployment.md:1191-1200`, `:327-332`).
- **Recommendation [C]:** Set `maxUnavailable: 0` and `maxSurge: 1`. Both values are allowed as long as they are not both 0 (`deployment.md:1194, 1204-1205`). Under these settings, the configured floor (6) stays above the PDB.
  - Plan capacity for the surge Pod. Terminating Pods also keep using resources until their grace period ends (`deployment.md:327-332`).

## 2. How to spread replicas across zones

**[C]** Use `topologySpreadConstraints` with:
- `topologyKey: topology.kubernetes.io/zone`
- `maxSkew: 1`
- `labelSelector` matching the app
- `matchLabelKeys: [pod-template-hash]`, so each revision is counted separately (`concepts/scheduling-eviction/topology-spread-constraints.md:136-160`)

What the fields do:
- **maxSkew** must be greater than 0. With `DoNotSchedule`, it is the maximum allowed difference between a zone's matching-Pod count and the global minimum. With `ScheduleAnyway`, the scheduler only prefers placements that reduce skew (`topology-spread-constraints.md:79-93`).
- **topologyKey** is a node label. Nodes with the same value for that label form one domain (`:118-123`).
- **whenUnsatisfiable:** `DoNotSchedule` is the default and means the Pod is not scheduled. `ScheduleAnyway` keeps the Pod schedulable, but this preference is weighed together with other scheduler scoring (`:125-127`, `:350-354`).

Limits:
- **[G]** The constraints are not guaranteed to hold after Pods are removed (`:605-609`).
- **[G]** Zones are discovered only from nodes that exist. A node group that has scaled to zero is not considered (`:612-619`).
- **[N]** The docs do not describe outage behaviour directly. *Inference:* with `DoNotSchedule`, replacements may stay Pending or concentrate in the surviving zones. Choosing between availability and strict spread is a decision the team has to make and test.

## 3. Probes for slow startup

**[C]** Configuration:
- A **startupProbe** on the same endpoint as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup time. The documented example is 30 × 10 = 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- A cheap **readinessProbe**.
- A conservative **livenessProbe** that detects only unrecoverable states such as deadlock (`:9-41`).

What each probe does:
- **[G]** While a startup probe is configured, all other probes are disabled until it succeeds. Their `initialDelaySeconds` does not start counting until then (`concepts/workloads/pods/pod-lifecycle.md:474-500`; `configure-liveness-readiness-startup-probes.md:398-402`).
- **[G]** **Traffic stops** when readiness fails. The Pod's IP is removed from Service endpoints, but the container keeps running (`pod-lifecycle.md:486-491`; `probes.md:419-423`).
- **[G]** **A restart happens** after `failureThreshold` consecutive startup or liveness failures (`probes.md:413-418`).

## 4. Termination order, and whether 30 s is enough

**[G]** Sequence:
1. The Pod is marked Terminating.
2. The `preStop` hook runs. The grace-period countdown has already started before the hook runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1688-1700`). An overrunning hook gets a single 2 s extension (`pod-lifecycle.md:584-602`).
3. SIGTERM is sent to PID 1 (`:604-610`).
4. When the grace period expires, SIGKILL is sent (`:636-640`).

**[G]** Endpoints run in parallel with this. The control plane starts removing the Pod from EndpointSlices at the same time as shutdown begins. Terminating endpoints have `ready=false` but can still report `serving` (`pod-lifecycle.md:612-631`; `concepts/services-networking/endpoint-slices.md:86-117`).

**Is 30 s guaranteed?** **[N]** No. 30 s is only the default (`pod-lifecycle.md:594-595`). The docs say to raise `terminationGracePeriodSeconds` if `preStop` needs longer (`:598-601`). Whether long requests finish in time depends on the application, so measure the 99th-percentile request duration plus drain time.

## 5. CPU and memory resources

- **[G]** **CPU limit:** enforced by throttling.
- **[G]** **Memory limit:** enforced reactively by OOM kills, and only under memory pressure (`concepts/configuration/manage-resources-containers.md:43-53`).
- **[G]** If only a limit is set, it is copied as the request (`:61-65`).
- **[G]** **HPA dependency:** HPA utilization is a percentage of the request. If any container lacks the request, utilization is undefined and the HPA "will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **[C]** Set a CPU request on every container, including sidecars, and set memory requests and limits.
- **[P]** The HPA needs the `metrics.k8s.io` API, which is usually provided by Metrics Server and must be launched separately (`horizontal-pod-autoscale.md:114-118`).

## 6. HPA with missing metrics and not-ready Pods

- **[G]** **Missing metrics** are treated as 100% of target when scaling down and 0% when scaling up.
- **[G]** **Not-yet-ready Pods** are treated as 0% on scale-up.
- **[G]** After that adjustment, if the ratio reverses direction or falls inside the tolerance, nothing happens (`horizontal-pod-autoscale.md:167-202`).
- **[G]** CPU readings from recently started Pods can be set aside. The relevant flags default to 30 s (initial-readiness delay) and 5 min (CPU initialization period) (`:167-178`).
- **[G]** **Downscale stabilization** defaults to 300 s. Scale-up has no window and may add up to the larger of 100% or 4 Pods every 15 s (`:455-486`).

So the replica count will often differ from the raw `current/target` ratio. This matters here: slow startup means new Pods stay not-ready for a long time.

## 7. Least-privilege networking

**[P]** NetworkPolicy has no effect unless the network plugin enforces it (`concepts/services-networking/network-policies.md:45-49`). Rules are only guaranteed for TCP, UDP and SCTP (`:275-280`).

**[G]** Rules:
- A Pod is isolated in a direction only when some policy selects it with that `policyType`.
- Allow rules are additive and evaluation order does not matter.
- A connection needs both egress allowed on the source and ingress allowed on the destination (`:51-81`).
- Policies cannot explicitly deny, and cannot block traffic from the Pod's own node (`:438-462`).

**[C]** Plan:
1. Default-deny ingress and egress in the namespace (`:234-242`).
2. Allow ingress to the API from the client or ingress Pods.
3. Allow API egress to the database, with a matching ingress rule on the database side.
4. Allow DNS egress.

**[N]** The policy doc does not mention DNS at all; an exact search for "DNS" found nothing. *Inference:* a default-deny egress policy will block name resolution unless DNS is explicitly allowed. Validate this with the CNI.

## 8. Are base64 Secrets enough?

**[G]** No. Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and anyone who can create a Pod in a namespace, including indirectly through a Deployment, can read every Secret in that namespace (`concepts/configuration/secret.md:35-53`). Base64 is an encoding, not protection, and committing it to Git exposes the values.

**[C]** Required steps:
- Enable encryption at rest (`tasks/administer-cluster/securing-a-cluster.md:251-265`).
- Write an `EncryptionConfiguration`, keeping `identity` only as a migration fallback (`tasks/administer-cluster/encrypt-data.md:415-446`). Remove it after verifying that every Secret is encrypted (`:617-634`).
- Grant least-privilege RBAC.
- Consider an external secret store.

**[G]** Permission to create workloads implicitly grants access to Secrets, volumes, and every service account in the namespace (`concepts/security/rbac-good-practices.md:100-120`).

## 9. StorageClass reclaim policy

**[G]** Dynamically provisioned PVs take their reclaim policy from the StorageClass, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`; `concepts/storage/persistent-volumes.md:201-210`). Existing PVs must be "edited or patched after it is created" (`persistent-volumes.md:206-210`).

**[N]** The docs do not say that changing a class retroactively updates existing PVs. *Inference:* it does not, so patch each PV.

Retain vs Delete:
- **Retain:** after the PVC is deleted, the PV becomes "Released". Cleanup and deleting the storage asset are manual (`persistent-volumes.md:185-199`).
- **Delete:** removes both the PV and the external asset (`:201-205`).

PVC deletion vs StatefulSet deletion or scaling:
- **[G]** Deleting the PVC is what triggers the reclaim policy.
- **[G]** Deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:47-64`).
- **[C]** The optional `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`, default `Retain`) can delete PVCs. Those PVC deletions then trigger the PV's reclaim policy. **[P]** This requires the `StatefulSetAutoDeletePVC` feature gate (`statefulset.md:387-436`).

**Recommendation [C]:** Use `Retain` for database volumes.

## 10. Prioritized rollout checklist

1. **Secrets:** remove them from Git, enable and verify encryption at rest, tighten RBAC including Pod-create rights (Q8).
2. **Rollout:** `maxSurge: 1`, `maxUnavailable: 0`. Keep the PDB at `minAvailable: 5` and add `AlwaysAllow` (Q1).
3. **Resources:** CPU and memory requests on every container. Confirm Metrics Server is running (Q5).
4. **Probes:** startup probe sized to the measured worst-case startup, then readiness and a conservative liveness probe (Q3).
5. **Termination:** `terminationGracePeriodSeconds` of at least preStop + drain + 99th-percentile request time, verified in load tests (Q4).
6. **Spread:** zone spread constraint, with the behaviour during a zone loss decided and tested (Q2).
7. **Network:** confirm the CNI enforces NetworkPolicy, then apply default-deny plus allows, including DNS and the database (Q7).
8. **Storage:** `Retain` on the database class, existing PVs patched, backups in place (Q9).
9. **Validate:** a canary rollout, then drain one node per zone and kill a node, while watching HPA status and endpoint `serving` conditions.

**Limits these documents do not guarantee:**
- (a) Five replicas during node or zone failure, or during deletes that bypass eviction (Q1).
- (b) That 30 s, or any chosen grace period, completes in-flight requests (Q4).
- (c) That the CNI enforces policies, or that DNS works under default-deny (Q7).
- (d) That zone spread is kept after scale-down, or that replacements can schedule during a zone outage (Q2).
- (e) That changing a StorageClass alters existing PVs (Q9).

Each of these needs testing on the real cluster and application.