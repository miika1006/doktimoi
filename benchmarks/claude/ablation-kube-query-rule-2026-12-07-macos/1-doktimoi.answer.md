# Decision memo: production review of the six-replica API (Kubernetes v1.32 docs)

**Verdict: not ready to ship as proposed.** Three parts of the design contradict each other or rest on assumptions the documentation explicitly rejects:
- **Rollout vs PDB:** `maxUnavailable: 2` can drop the Deployment to four available replicas, and the PDB does not stop it.
- **Networking:** default-allow is the absence of isolation, not a policy.
- **Secrets:** base64 Secrets in Git have no protection.

Each answer below separates **[G]** documented guarantees, **[C]** configuration choices, **[P]** prerequisites, and **[N]** points the docs do not establish. All paths are relative to the `docs/` folder.

---

**1. PDB `minAvailable: 5`**

- **Node failure: no guarantee.** [G] Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:92-131`). A node can fail while the app is already at the minimum, taking it below five (`tasks/run-application/configure-pdb.md:148-176`).
- **Node drain: protected, conditionally.** [G] `kubectl drain` goes through the Eviction API, which allows only as many evictions as the budget permits and retries rejected ones (`disruptions.md:92-131`). With six replicas, one Pod can be evicted at a time. If one replica is already lost to a failure, that loss counts against the budget and the drain stalls.
  - [C] The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:138-145`).
  - [C] They also recommend `maxUnavailable` over `minAvailable`, because it follows replica changes (`configure-pdb.md:148-176`). This matters here because HPA changes the replica count.
  - [N] Preemption respects PDBs only best-effort (`concepts/scheduling-eviction/pod-priority-preemption.md:230-238`).
- **Rolling update: not limited.** [G] Rollout Pods count against the budget, but Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-137`). With `maxUnavailable: 2`, availability is only kept at or above desired minus two, which is four (`concepts/workloads/controllers/deployment.md:1189-1199`).
- **Recommendation [C]:** `maxUnavailable: 0` with `maxSurge: 1`. `maxSurge` cannot be 0 when `maxUnavailable` is 0 (`deployment.md:1201-1206`). A surge Pod needs spare capacity, which the docs advise reserving (`tutorials/stateful-application/zookeeper.md:1136-1153`).

**2. Zone spreading**

- [C] Use `topologySpreadConstraints` with `topologyKey: topology.kubernetes.io/zone` and `maxSkew: 1`.
- [G] `maxSkew` is the largest allowed difference between a domain's matching Pods and the global minimum. A domain is a set of nodes sharing one value of the `topologyKey` label (`concepts/scheduling-eviction/topology-spread-constraints.md:76-93`, `:95-127`).
- [G] `DoNotSchedule` (the default) leaves a Pod unscheduled when it would violate the skew. `ScheduleAnyway` places it anyway and only prefers lower skew, and that preference is weighed together with other scoring (`:128-130`, `:335-354`). The scheduler "won't make it *more* imbalanced" (`reference/kubernetes-api/workload-resources/pod-v1.md:209-263`).
- **When a zone is lost:**
  - [N] Spread is not guaranteed to hold once Pods are removed, and nothing rebalances automatically (`topology-spread-constraints.md:606-611`).
  - Domains are discovered only from existing nodes. A zone scaled to zero nodes is not considered (`:614-619`).
  - [C] `minDomains` (only with `DoNotSchedule`) treats the global minimum as 0 when fewer domains are eligible (`:95-116`).
  - Inference: with `DoNotSchedule`, replacement Pods may stay Pending while a zone is down. `ScheduleAnyway` trades balance for capacity.

**3. Probes**

- **startupProbe:** [C] Set `failureThreshold × periodSeconds` to cover worst-case startup (the docs' example is 30×10 s = 300 s) (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`). [G] All other probes are disabled until it succeeds. If it fails, the container is killed and its restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:474-500`).
- **When the other probes begin:** liveness and readiness delays start only after the startup probe succeeds (`…probes.md:398-403`).
- **Readiness → traffic stops:** a failing readiness probe sets the Pod's Ready condition to false. The container keeps running and keeps being probed (`:413-422`). Readiness runs for the container's whole life (`:349-388`).
- **Liveness → restart:** after `failureThreshold` consecutive failures the container is restarted, honoring `terminationGracePeriodSeconds` (`:413-419`).

**4. Termination**

- [G] **Order:**
  1. The Pod is marked Terminating with a deadline.
  2. The `preStop` hook runs. The grace countdown starts *before* `preStop` runs (`pod-v1.md:992-1012`).
  3. SIGTERM is sent to PID 1 of each container (`pod-lifecycle.md:584-610`).
  4. When the grace period expires, SIGKILL (`:634-646`).
- [G] If `preStop` overruns, the kubelet grants one extra 2 s, and `terminationGracePeriodSeconds` must be raised to fit (`:584-610`).
- **Endpoints:** in parallel, the endpoints stay in the EndpointSlice marked terminating, with `ready=false`, so load balancers stop sending regular traffic. `serving` shows the Pod's actual readiness for draining (`:612-632`).
- **Is 30 s guaranteed? No.** 30 s is only the default. `preStop` time comes out of the same budget, and anything still running at expiry is killed. [N] How long the long requests run is an application property. Size the grace period from measured request duration.

**5. Resources**

- [G] CPU limits are enforced by throttling. Memory limits are enforced by OOM kills, which happen reactively, under memory pressure (`concepts/configuration/manage-resources-containers.md:27-53`).
- [G] If only a limit is set, it is copied into the request (`:61-65`).
- [G] HPA utilization is a percentage of the request. If any container lacks the relevant request, utilization is undefined and the HPA "will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- [C] Set CPU requests on every container. Decide deliberately whether a CPU limit (and its throttling) is acceptable for long requests.
- [P] `metrics.k8s.io` is usually provided by Metrics Server, which has to be installed separately (`horizontal-pod-autoscale.md:114-118`).

**6. HPA behaviour**

- [G] For missing metrics, the average is recomputed assuming 100% of target on scale-down and 0% on scale-up. Not-yet-ready Pods are assumed at 0% on scale-up. If the adjusted ratio reverses direction or falls within tolerance, no scaling happens (`horizontal-pod-autoscale.md:167-202`).
- [G] Readiness windows: initial readiness delay 30 s, CPU initialization period 5 min (same lines). Slow startup interacts with both.
- [G] Default scale-down stabilization is 300 s. Scale-up has no window and is limited to 100% or 4 Pods per 15 s, whichever is larger (`:455-486`).
- Scaling therefore differs from the raw ratio. Status still reports the original utilization (`:199-202`).

**7. Least-privilege networking**

- [P] NetworkPolicy has no effect without a network plugin that implements it (`concepts/services-networking/network-policies.md:45-49`).
- [G] Pods are non-isolated by default. A policy that selects a Pod with `Ingress`/`Egress` in `policyTypes` isolates it for that direction. Allow rules are a union of all applicable policies, and order does not matter. A connection needs both the source's egress and the destination's ingress to allow it (`:51-81`).
- [G] An egress-only policy must state `policyTypes: ["Egress"]` explicitly (`reference/kubernetes-api/policy-resources/network-policy-v1.md:53-67`).
- **Plan [C]:**
  1. Default-deny ingress and egress (`network-policies.md:214-262`).
  2. Allow DNS to the DNS server (`concepts/security/multi-tenancy.md:208-234`).
  3. Allow ingress to the API from its clients.
  4. Allow egress from the API to the database, and matching ingress on the database side.
- [N] The policy page itself never mentions DNS (an exact search for "DNS" and "53" found nothing). Whether a policy change affects existing connections is implementation-defined (`:464-472`). New Pods may start unprotected, or with no connectivity, until the plugin catches up (`:355-394`).

**8. Secrets**

- **Base64 is not protection.** [G] Secrets are stored unencrypted in etcd by default, and anyone with API or etcd access can read them (`concepts/configuration/secret.md:35-51`). Inference: base64 in Git is effectively plaintext.
- **Encryption at rest:** [C/P] configured through an `EncryptionConfiguration`. Its key file must be restricted to the apiserver user, and an `identity` fallback still allows reading unencrypted data (`tasks/administer-cluster/encrypt-data.md:415-446`).
- **Least-privilege RBAC:** namespace-scoped RoleBindings, no wildcards (`concepts/security/rbac-good-practices.md:1-60`). `list` and `watch` also reveal Secret contents (`:93-98`).
- **Why Pod creation matters:** anyone who can create a Pod in the namespace, even indirectly through a Deployment, can read every Secret there (`secret.md:35-41`). Privileged containers can read all Secrets used on their node (`:667-674`).
- [N] The docs do not settle how to keep Secrets out of Git. They point to external secret store providers (`secret.md:46-48`).

**9. Storage reclaim**

- [G] Dynamically provisioned PVs take the StorageClass's `reclaimPolicy` (default `Delete`) when created. The docs say an existing PV "must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`, `concepts/storage/storage-classes.md:126-135`). Inference: changing the class does not rewrite existing PVs. [N] No passage states this outright.
- [G] **Retain:** deleting the PVC leaves the PV "Released" with its data. Cleanup is manual, and the external storage asset survives even PV deletion. **Delete:** removes both the PV and the external asset (`persistent-volumes.md:185-210`).
- [G] **StatefulSet:** `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, both default `Retain`) applies only when the StatefulSet is deleted or scaled down, not when a Pod is replaced after node failure. It requires the `StatefulSetAutoDeletePVC` feature gate (`concepts/workloads/controllers/statefulset.md:387-436`).
- **Distinction:** deleting a PVC triggers the PV's reclaim policy. Deleting or scaling a StatefulSet affects PVCs only through that retention policy.

**10. Prioritized rollout and validation checklist**

1. Confirm the CNI enforces NetworkPolicy. Apply default-deny, then the DNS, client and database allows. Test both directions (Q7).
2. Remove Secrets from Git. Enable encryption at rest. Restrict get/list/watch and Pod/Deployment creation (Q8).
3. Set CPU and memory requests. Choose limits deliberately. Verify Metrics Server (Q5).
4. Add the startup probe sized to worst-case startup, plus readiness and liveness (Q3).
5. Rollout: `maxUnavailable: 0`, `maxSurge: 1`. PDB: `maxUnavailable: 1` with `AlwaysAllow` (Q1).
6. Zone spread: `maxSkew: 1` on the zone key. Decide between `DoNotSchedule` and `ScheduleAnyway` by testing the zone-loss case (Q2).
7. Set `terminationGracePeriodSeconds` to at least the measured longest request plus `preStop` time (Q4).
8. Set the StorageClass to `Retain` before provisioning. Patch existing PVs (Q9).
9. Drills: drain a node, kill a node, take a zone down, run a rollout under load, run a scale-down after the 300 s window.

**Limits that still need validation** (not guaranteed by these docs):
- (a) Real startup and request durations, which set the probe sizes and the grace period.
- (b) The CNI's NetworkPolicy behaviour, including propagation timing and existing connections.
- (c) Spare capacity per zone, for surge Pods and zone-loss rescheduling.
- (d) Whether the database tolerates connection loss and reconnects.
- (e) How the hosting provider schedules voluntary disruptions (`disruptions.md:80-89`).