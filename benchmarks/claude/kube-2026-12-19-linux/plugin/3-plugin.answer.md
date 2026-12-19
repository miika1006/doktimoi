# Decision memo: six-replica API on Kubernetes v1.32

**Corpus:** `/tmp/doktimoi-bench-3-plugin-lunMCm/docs`. Every path below is relative to it. Labels: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** something the docs do not establish (my inference or an open point).

**Decision: do not approve the design as proposed.** Four parts need changes: `maxUnavailable: 2`, default-allow networking, Secrets kept in Git with only base64 encoding, and the 30-second grace period, which has not been checked against real request lengths.

## 1. Does the PDB keep five replicas available?

- **Node failure: no.** **[G]** A PDB limits how many Pods are down at once from *voluntary* disruptions (`concepts/workloads/pods/disruptions.md:96-105`). Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:130-131`).
- **Node drain: yes, for tools that use the Eviction API.** **[G]** `kubectl drain` submits evictions. The API may reject them for a while, and drain keeps retrying until the Pods are gone or a timeout is reached (`disruptions.md:107-121`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time. **[N]** If one Pod is already unhealthy, the budget is zero and the drain stalls. This is an inference from the arithmetic.
- **Rolling update: no.** **[G]** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). `maxUnavailable` sets the floor during an update (`concepts/workloads/controllers/deployment.md:1189-1199`). With `maxUnavailable: 2`, availability can drop to 4 of 6, which breaks the PDB's intent.
- **Recommendation [C]:** use `maxUnavailable: 0` and `maxSurge: 1`. Both cannot be 0 at the same time (`deployment.md:1191-1194, 1203-1206`). If spare capacity is short, `maxUnavailable: 1` with `maxSurge: 1` still keeps 5 available.

## 2. Spreading replicas across zones

- **[C]** `maxSkew` is the largest allowed difference between a topology domain's matching-Pod count and the global minimum. `topologyKey` is a node-label key, and each distinct value of it is one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:83-95, 118-123`).
- **[C]** `DoNotSchedule` is the default. It leaves a Pod Pending if the constraint can't be met. `ScheduleAnyway` still schedules the Pod but prefers placements that lower skew (`topology-spread-constraints.md:125-127, 292-295`), and that preference is weighed together with other scoring (`:350-354`).
- **[C]** `minDomains` works only with `DoNotSchedule` (`:97-116`).
- **Recommendation:** use the zone label as the key, `maxSkew: 1`, and `DoNotSchedule`. That gives 2 replicas per zone.
- **When a zone is unavailable [G]:** the node controller taints unreachable nodes, so the scheduler stops placing Pods on them. It evicts at the normal rate when an entire zone is down, and stops evicting when every zone is unhealthy (`concepts/architecture/nodes.md:237-246, 253-267`).
- **[N]** The docs do not say whether a tainted zone still counts as an "eligible domain". That depends on `nodeTaintsPolicy` (`topology-spread-constraints.md:118-123`). With `DoNotSchedule`, replacement Pods could stay Pending, so a one-zone outage must be tested.

## 3. Probes for slow startup

- **[G] `startupProbe`:** while it is defined, all other probes are disabled until it succeeds. If it fails, the container is killed and handled by its restart policy (`concepts/workloads/pods/pod-lifecycle.md:493-497`).
- **[C] Example:** `failureThreshold: 30` with `periodSeconds: 10` allows 300 s to start. After the first success, liveness takes over (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:322-347`).
- **When traffic stops [G]:** a failing readiness probe removes the Pod's IP from the endpoints of every matching Service. Readiness counts as `Failure` before the initial delay (`pod-lifecycle.md:486-490`).
- **When a container restarts [G]:** a failing liveness probe kills the container, which then follows its restart policy (`pod-lifecycle.md:480-483`).
- **Recommendation [C]:** set the startup budget above the worst-case startup time you measure. Keep liveness checks cheap and separate from readiness. **[N]** Making liveness depend on the database is my own caution, not a documented rule.

## 4. Termination order

1. **[G]** The Pod is marked Terminating, and the grace clock starts at that moment (`pod-lifecycle.md:584-589`).
2. **[G]** If a `preStop` hook is defined and the grace period isn't 0, the hook runs first. The default grace period is 30 s. If the hook is still running when the period expires, the kubelet adds a one-off 2 s extension. If `preStop` needs more time, you must raise `terminationGracePeriodSeconds` (`:591-601`).
3. **[G]** TERM is then sent to PID 1 in each container (`:603-610`).
4. **[G]** At the same time, the control plane updates EndpointSlices. A terminating endpoint has `ready=false`, so load balancers stop sending it regular traffic, while `serving` still shows whether it can drain (`:612-632`; `concepts/services-networking/endpoint-slices.md:88-89, 104-108`).
5. **[G]** When the grace period expires, SIGKILL is sent (`:636-640`).

**Is 30 s guaranteed to finish requests? No.** The time `preStop` uses comes out of the same budget, and anything still running is killed. **[C]** Set the grace period to at least `preStop` time plus your longest request time plus a margin. **[N]** How long requests actually take is something you have to measure.

## 5. CPU, memory and HPA

- **[G]** A CPU limit is a hard limit enforced by throttling (`concepts/configuration/manage-resources-containers.md:43-46`), through CFS quota (`concepts/policy/node-resource-managers.md:33-38`).
- **[G]** A memory limit is enforced *reactively* by OOM kills, and only when the kernel sees memory pressure (`manage-resources-containers.md:48-54`).
- **[G]** HPA utilization is a percentage of the request. If any container lacks the relevant request, "CPU utilization for the Pod will not be defined and the autoscaler will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-103`).
- **Recommendation [C]:** set a CPU request on every container, including sidecars, and set memory limits. **[N]** Throttling can make long requests slower, so any CPU limit should be load-tested.

## 6. HPA behavior

- **[G]** Pods being deleted are ignored and failed Pods are discarded. Pods with missing metrics are set aside. For CPU, not-yet-ready Pods are also set aside; the default readiness delay is 30 s and the CPU initialization period is 5 min (`horizontal-pod-autoscale.md:155-178`).
- **[G]** When metrics are missing, the controller assumes 100% usage when scaling down and 0% when scaling up. Not-yet-ready Pods count as 0% on a scale-up. If the recomputed ratio reverses direction or falls within tolerance (0.1), no action is taken. The status still reports the raw average (`:145-148, 180-202`).
- **[G]** By default, scale-down uses a 300 s stabilization window, and scale-up has none (limit: 100% or 4 Pods per 15 s) (`:461-486`).
- **[N]** The slow startup and the 5-minute CPU initialization period interact, so scale-up delays need to be tested.
- **[C]** Set HPA `minReplicas` ≥ 6 so the PDB and spread math still holds.

## 7. Least-privilege networking

- **[P]** NetworkPolicy works only if the network plugin enforces it. Otherwise it "will have no effect" (`concepts/services-networking/network-policies.md:47-49`).
- **[G]** Pods are non-isolated by default. A policy selecting a Pod with `Ingress` or `Egress` isolates that direction. Policies are additive (their union applies), and a connection needs both the source's egress and the destination's ingress to allow it (`:53-81`).
- **[G]** Traffic to and from the Pod's own node is always allowed (`:21-37`). Deny-all is guaranteed only for TCP, UDP and SCTP (`:266-279`).
- **Plan [C]:**
  - Apply default-deny for both ingress and egress (`:256-262`).
  - Allow ingress to the API only from the Service's clients.
  - Allow API egress only to the database port.
  - Allow ingress at the database from the API.
- **[N]** The policy page doesn't mention DNS. My inference is that default-deny egress blocks name resolution unless you add an explicit allow for it.

## 8. Secrets

- **[G] Base64 is not protection.** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and so can anyone who can create a Pod or a Deployment in the namespace (`concepts/configuration/secret.md:35-48`).
- **[C] Required steps:**
  - Turn on encryption at rest (`tasks/administer-cluster/encrypt-data.md:19`; `tasks/administer-cluster/securing-a-cluster.md:253-265`).
  - Give least-privilege RBAC on Secrets.
  - Restrict which containers can access each Secret.
  - Consider an external secret store (`secret.md:44-48`).
- **[G]** Permission to create workloads implicitly grants access to the namespace's Secrets and service-account permissions (`concepts/security/rbac-good-practices.md:102-120`).
- **[N]** Encoded Secrets in Git are outside the cluster's protections entirely. The docs don't cover Git, so treat them as exposed.

## 9. Reclaim policy

- **[G]** A dynamically provisioned PV takes the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`). Otherwise "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`).
- **[N]** The docs don't explicitly say that changing a class leaves existing PVs alone. The wording above implies it does, so you need to patch existing PVs yourself.
- **[G] `Retain`:** after the PVC is deleted, the PV becomes "released" and the data stays until an admin cleans it up manually (`persistent-volumes.md:187-199`). **`Delete`:** removes both the PV and the external storage asset (`:203-210`). PVC removal waits while a Pod still uses the claim (`:133-136`).
- **[G] StatefulSet deletion and scaling are separate from PVC deletion.** Deleting or scaling a StatefulSet does not delete its volumes by default (`tutorials/stateful-application/cassandra.md:241-242`). The optional `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, both default `Retain`) requires the `StatefulSetAutoDeletePVC` feature gate. It applies only to StatefulSet deletion and scale-down, not to Pod replacement after a node failure (`concepts/workloads/controllers/statefulset.md:389-436`).
- **Recommendation [C]:** use `Retain` for the database volumes.

## 10. Prioritized rollout and validation checklist

1. Confirm NetworkPolicy enforcement in the CNI. Then apply default-deny, the API↔DB allows, and the DNS allow (Q7).
2. Move Secrets out of Git. Enable encryption at rest and tighten RBAC, including who may create Pods (Q8).
3. Patch existing DB PVs to `Retain` and set the StorageClass (Q9).
4. Set CPU and memory requests on every container, then the limits (Q5).
5. Set a startup probe sized to measured startup time, plus readiness and liveness probes (Q3).
6. Set `preStop` and a grace period that covers the longest request (Q4).
7. Set `maxUnavailable: 0`/`maxSurge: 1`, zone spread with `maxSkew: 1`, the PDB, and HPA `minReplicas: 6` (Q1, Q2, Q6).
8. Test in staging: a drain, a rolling update, a node kill, a zone outage, and a load spike.

**Limits these docs do not guarantee, which you must validate:**

- That requests finish within the grace period (Q4).
- That 5 replicas stay available through node or zone failure. PDBs don't cover involuntary disruptions (`disruptions.md:130-131`).
- How Pending replacement Pods are scheduled under `DoNotSchedule` when a zone is down (Q2).
- Whether the CNI supports and enforces the policies, including `endPort` (`network-policies.md:301-307`).
- How fast HPA reacts given slow startup and the CPU initialization period (Q6).
- The latency cost of CPU throttling (Q5).