# Decision memo: six-replica API on Kubernetes v1.32

**Verdict:** Do not approve the design as proposed. The PDB and rollout settings conflict with each other. The networking and Secret choices drop protections the docs say are off by default. The 30-second grace period and the storage reclaim default are unverified risks. All paths below are relative to `docs/`.

Labels: **[G]** documented guarantee · **[C]** configuration choice · **[P]** prerequisite · **[N]** not established by these documents.

---

### 1. Does `minAvailable: 5` guarantee five replicas?

No. It only applies in one of the three cases.

- **Node failure.** **[G]** Hardware failure, a VM disappearing and a network partition are involuntary disruptions (`concepts/workloads/pods/disruptions.md:21-60`). They "cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:92-131`). By default, Pods stay bound to an unreachable node for 300 seconds before eviction (`concepts/scheduling-eviction/taint-and-toleration.md:218-290`; `reference/command-line-tools-reference/kube-apiserver.md:441-446`).
- **Node drain.** **[G]** `kubectl drain` uses the Eviction API and retries evictions that are rejected (`disruptions.md:92-131`). With `minAvailable: 5`, an eviction is allowed only if it leaves five or more healthy Pods (`tasks/run-application/configure-pdb.md:106-145`). With six replicas, that means one eviction at a time. **[N]** Drain falls back to plain DELETE when eviction is not supported (`reference/kubectl/generated/kubectl_drain/_index.md:22-37`). The default `IfHealthyBudget` policy can stall a drain behind unhealthy Pods. Setting `AlwaysAllow` is recommended (`disruptions.md:133-145`; `reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:81-93`).
- **Rolling update.** **[G]** A Deployment is "not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-145`). With `maxUnavailable: 2`, the old ReplicaSet can drop to 4 of 6 desired Pods (`concepts/workloads/controllers/deployment.md:1189-1199`). That is below the budget of 5.

**Recommendation [C]:** set `maxUnavailable: 0` and `maxSurge: 1`. A value of 0 is valid only when the other field is non-zero (`deployment.md:1189-1212`). Add `minReadySeconds`, and set `progressDeadlineSeconds` higher than `minReadySeconds` and longer than worst-case startup (`deployment.md:1312-1328`).

### 2. Spreading replicas across zones

- **[C]** Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`.
- **[G]** With `DoNotSchedule` (the default), `maxSkew` is the largest allowed difference from the global minimum, and a Pod that would break it is not scheduled. With `ScheduleAnyway`, the scheduler only prefers placements that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:76-126`).
- **[G]** Nodes without the topology label are skipped (`topology-spread-constraints.md:474-485`). Zones are known only from nodes that exist, so a zone scaled to zero nodes is ignored (`:612-623`). Spreading is not maintained when Pods are removed (`:605-611`).
- **[G] Zone outage:** if every node in a zone is unhealthy, the node controller evicts at the normal rate (`concepts/architecture/nodes.md:231-267`).
- **[N]** The docs do not say where the two displaced replicas land under `DoNotSchedule`. Test it. If you need the Pods rescheduled during an outage, prefer `ScheduleAnyway`.

### 3. Probes for slow startup

- **Startup probe [C]:** use the same check as liveness, with `failureThreshold × periodSeconds` covering worst-case startup. **[G]** All other probes are disabled until it succeeds. If it never succeeds, the container is killed (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`; `concepts/workloads/pods/pod-lifecycle.md:474-500,544-557`).
- **When the other probes begin [G]:** liveness and readiness delays start only after the startup probe succeeds (`configure-liveness-readiness-startup-probes.md:398-412`).
- **When traffic stops [G]:** a failed readiness probe removes the Pod from Service endpoints without restarting it. Readiness runs for the whole container lifetime (`pod-lifecycle.md:474-500`; `configure-liveness-readiness-startup-probes.md:349-370,423-429`).
- **When a container restarts [G]:** after `failureThreshold` consecutive liveness failures (`configure-liveness-readiness-startup-probes.md:423-429`).
- **Database dependency [C]:** reflect it in readiness, not liveness. Readiness is meant for depending on external services (`:349-370`).

### 4. Termination order

- **[G]** The grace-period countdown "begins before the PreStop hook is executed" (`reference/kubernetes-api/workload-resources/pod-v1.md:1688-1713`).
- **[G]** Order: preStop runs first, then TERM is sent to PID 1. A preStop still running when the period expires gets a one-time 2-second extension (`pod-lifecycle.md:584-612`). SIGKILL follows when the grace period expires (`:636-645`). The default grace period is 30 seconds (`:584-612`).
- **[G]** In parallel, terminating endpoints get `ready=false`, so load balancers stop using them for regular traffic. `serving` shows whether a terminating Pod is still ready (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:86-124`).
- **Is 30 seconds enough? [N]** No. Nothing in the docs guarantees in-flight requests finish. For long requests, size `terminationGracePeriodSeconds` to preStop time plus the longest request, and test it.

### 5. CPU, memory, and how they affect HPA

- **[G]** Requests drive scheduling (`concepts/configuration/manage-resources-containers.md:230-241`).
- **[G]** A CPU limit is enforced by throttling. A memory limit is enforced by OOM kill, reactively, under memory pressure (`manage-resources-containers.md:27-67`).
- **[G]** HPA computes utilization as a percentage of the request. If any container lacks a request, "the autoscaler will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-102,255-281`).
- **[C]** Set CPU requests on every container, including sidecars. **[N]** A CPU limit can throttle slow startup; validate this against your probe timings.

### 6. HPA with missing metrics and not-ready Pods

- **[G]** Formula: `ceil(current × currentMetric/desiredMetric)`. No action if the ratio is within 0.1 of 1.0 (`horizontal-pod-autoscale.md:129-165`).
- **[G]** Pods being deleted are ignored. Pods with missing metrics are assumed to use 100% of target on scale-down and 0% on scale-up. Not-yet-ready Pods count as 0% on scale-up. If the recomputed ratio reverses direction or falls within tolerance, nothing happens (`:129-202`).
- **[G]** Readiness windows: initial-readiness delay is 30 seconds and the CPU initialization period is 5 minutes (`:167-178`; `reference/command-line-tools-reference/kube-controller-manager.md:508-562`).
- **[G]** Downscale stabilization uses the highest recommendation from the last 300 seconds (`horizontal-pod-autoscale.md:204-218,455-486`). This is why scaling can differ from the raw ratio.
- **[P]** Metrics Server (`metrics.k8s.io`) must be running (`:350-377`).

### 7. Least-privilege networking

- **[P]** You need a network plugin that implements NetworkPolicy. Without one, policies "will have no effect" (`concepts/services-networking/network-policies.md:45-49`; `concepts/security/multi-tenancy.md:208-234`).
- **[G]** Pods are non-isolated by default. A policy with Ingress or Egress in `policyTypes` isolates that direction. Policies are additive (a union). A connection needs both the source's egress and the destination's ingress to allow it (`network-policies.md:51-81`).
- **[C]** Start from default-deny for both directions (`:214-262`). Then allow: Service clients → API ingress, API → database egress, database ingress from the API, and DNS egress. The DNS rule is recommended in `multi-tenancy.md:208-234`. **[N]** The exact DNS port and selectors are not given in the corpus.

### 8. Secrets

- **[G]** Base64 is "obscured but not secret" (`concepts/configuration/secret.md:305-312`). Secrets are stored unencrypted in etcd by default. Anyone who can create a Pod (or a Deployment) in a namespace can read every Secret in it (`secret.md:36-53`).
- **[G]** Required steps: encryption at rest, least-privilege RBAC, restricting access to specific containers, and considering an external Secret store (`secret.md:36-53`). The `identity` provider gives no confidentiality (`tasks/administer-cluster/encrypt-data.md:53-73`). Privileged containers can read every Secret on the node (`secret.md:641-676`).
- **[C]** Remove Secrets from Git.

### 9. Storage reclaim policy

- **[G]** Dynamically provisioned PVs inherit the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`).
- **[G]** With `Delete`, removing the PVC deletes both the PV and the backing storage. With `Retain`, the PV becomes "released" and needs manual cleanup. To change an existing volume, "the PV must be edited or patched" (`concepts/storage/persistent-volumes.md:178-210`). **[N]** The docs do not state outright that editing the StorageClass leaves existing PVs unchanged, but the patch instruction implies it.
- **[G]** StatefulSet deletion or scale-down keeps PVCs by default (`Retain`). `whenDeleted`/`whenScaled: Delete` deletes them. Pod replacement after node failure keeps the PVC (`concepts/workloads/controllers/statefulset.md:387-436`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-150`).
- **Consequence:** deleting the PVC, not the StatefulSet, is what triggers the reclaim policy.

### 10. Prioritized checklist

1. Set `maxUnavailable: 0`, `maxSurge: 1`, `minReadySeconds`, and `progressDeadlineSeconds`. Keep `minAvailable: 5` with `AlwaysAllow` (Q1).
2. Configure startup, readiness and liveness probes; run a slow-start rollout test (Q3).
3. Measure the longest request; set preStop and the grace period to cover it; test termination under load (Q4).
4. Set CPU requests on every container and confirm Metrics Server works (Q5–6).
5. Add zone topology spread and run a zone-failure drill (Q2).
6. Confirm the CNI enforces NetworkPolicy; apply default-deny plus explicit allows, including DNS (Q7).
7. Enable encryption at rest, tighten RBAC including Pod-create rights, and remove Secrets from Git (Q8).
8. Set database volumes to `Retain` and patch existing PVs (Q9).

**Limits the docs do not guarantee — validate these:**

- That requests finish within the grace period (Q4).
- Placement and capacity when a whole zone is lost, including the 300-second unreachable window (Q1, Q2).
- That your CNI actually enforces policy, and the DNS selectors and ports (Q7).
- HPA behaviour if metrics are unavailable (Q6).
- Database tolerance for reconnects during rollouts.