# Decision memo — Kubernetes v1.32 production readiness

**Decision: Do not approve the design as proposed.** The configuration permits availability below five replicas, exposes database credentials, and leaves request completion and storage retention insufficiently controlled. Approve production deployment only after the following changes and validation.

All citations refer to the supplied Kubernetes v1.32 documentation, relative to `/tmp/document-task-foFsZu/docs/`. Recommendations are design decisions derived from the documented behavior.

## 1. Disruption budgets and rolling updates

A PodDisruptionBudget (PDB) with `minAvailable: 5` provides different protection in three cases:

- **Node failure.** Involuntary disruptions cannot be prevented by a PDB, although unavailable Pods count against it. Losing a node hosting multiple replicas could immediately breach the target.
- **Node drain.** With six healthy replicas, an Eviction API–respecting drain can voluntarily evict one while preserving five. Subsequent evictions may be rejected until availability recovers. Direct deletion bypasses this protection.
- **Deployment update.** Rolling updates are controlled independently of PDBs. Their unavailable Pods consume disruption budget, but the Deployment can proceed despite it. `maxUnavailable: 2` permits availability to fall to four.

Keep the PDB, match its selector to the Deployment, and configure `maxUnavailable: 1`, `maxSurge: 1`. Set HPA `minReplicas: 6` to preserve the intended baseline. Reserve surge capacity and avoid overlapping maintenance with deployments.

**Sources:** `concepts/workloads/pods/disruptions.md:94-145`, `tasks/run-application/configure-pdb.md:108-130`, `concepts/workloads/controllers/deployment.md:1189-1212`, `reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:59-88`.

## 2. Zone distribution and failure recovery

Configure Pod topology spread constraints using `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, and a selector matching the API Pods. Ensure nodes carry correct zone labels. Target two replicas per zone, with additional hostname spreading to reduce node-level concentration.

With `DoNotSchedule`, skew limits the difference between the prospective matching Pod count in a domain and the global minimum. Unsatisfiable placements remain unscheduled. `ScheduleAnyway` instead prefers placements that reduce skew, allowing less-balanced placement.

Recommend `DoNotSchedule` without explicitly requiring three `minDomains`, provided failure testing confirms recovery. The default behaves as one minimum domain. If only two domains remain eligible, spreading can continue across those two. Explicit `minDomains: 3` makes the global minimum zero when fewer than three remain eligible, potentially blocking replacements. Zone failure does not necessarily immediately change domain eligibility.

**Six replicas cannot sustain five immediately after losing a balanced zone.** Two lost replicas leave four. Increase baseline capacity if five surviving replicas during zone loss is mandatory.

**Sources:** `concepts/scheduling-eviction/topology-spread-constraints.md:65-132`, `concepts/scheduling-eviction/topology-spread-constraints.md:347-354`, `concepts/scheduling-eviction/topology-spread-constraints.md:534-578`.

## 3. Startup, readiness and liveness

Configure three HTTP probes with distinct application semantics.

- **Startup** should confirm initialization. Set `failureThreshold × periodSeconds` to cover measured worst-case startup. Readiness and liveness checks begin only after startup succeeds. Exhausting startup failures triggers container restart according to restart policy.
- **Readiness** should establish whether the API can serve requests, including essential database availability where appropriate. Repeated failure marks the Pod unready and removes it from normal Service traffic. The container continues running and probing.
- **Liveness** should detect unrecoverable application failure, such as deadlock. Repeated failure triggers container restart. Avoid treating temporary database outages as liveness failures, which could unnecessarily restart every replica.

**Source:** `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35,317-365,400-429`.

## 4. Graceful termination

The default 30-second grace period does **not guarantee request completion**. The termination deadline is established before `preStop` runs, so hook execution consumes the same grace period. A still-running hook can receive a one-off two-second extension.

After the hook, the runtime normally sends `SIGTERM` to the container's main process, although image stop-signal settings can change this. Remaining processes receive `SIGKILL` when forced termination occurs.

Concurrently, the control plane updates Service endpoints. Terminating endpoints can remain in EndpointSlices with `ready: false`, excluding them from regular traffic. The `serving` condition supports draining decisions.

Implement application shutdown handling that stops accepting new work, completes outstanding requests and closes database connections. Size the grace period from measured hook duration, request duration and shutdown overhead.

**Source:** `concepts/workloads/pods/pod-lifecycle.md:560-645`.

## 5. Resource sizing and CPU autoscaling

Set realistic CPU and memory requests for every container. Requests inform scheduling and resource reservation. Containers may consume more than requested when capacity permits.

CPU limits impose a hard ceiling through throttling, potentially increasing latency. Memory limits are enforced reactively through OOM kills under memory pressure. Exceeding a memory limit does not necessarily cause immediate termination.

CPU utilization-based HPA calculates usage relative to CPU requests. Missing relevant requests on some containers make Pod utilization undefined, preventing scaling action for that metric. Establish requests through load testing, then choose limits that protect nodes without unnecessarily throttling normal demand.

**Sources:** `concepts/configuration/manage-resources-containers.md:12-53`, `tasks/run-application/horizontal-pod-autoscale.md:75-102`, `concepts/security/security-checklist.md:142-152`.

## 6. HPA behavior during startup and missing metrics

The basic recommendation is the current replica count multiplied by the current-to-target metric ratio, rounded upward. The default tolerance is 10%.

HPA initially sets aside missing metrics and, for CPU, not-yet-ready Pods or unsuitable pre-readiness samples. It recomputes conservatively, assuming missing Pods consume 100% of target during downscale and 0% during upscale. Not-yet-ready Pods also count as zero during prospective upscale.

If recalculation reverses direction or falls within tolerance, scaling is skipped. Reported utilization can still reflect the original average.

Default CPU initialization and initial readiness windows are five minutes and 30 seconds respectively. Downscale stabilization selects the highest recommendation from the preceding five minutes by default. Verify the resource metrics API, typically supplied by separately deployed Metrics Server.

**Source:** `tasks/run-application/horizontal-pod-autoscale.md:111-119,130-152,160-218`.

## 7. Least-privilege networking

Require a CNI plugin that enforces NetworkPolicy. Kubernetes can otherwise accept policies that have no enforcement effect.

Introduce namespace-wide default-deny ingress and egress policies, then explicitly permit:

- Approved callers reaching API Pods on the application port.
- API Pods reaching database Pods on the database port.
- Required DNS queries to the cluster resolver.
- Other individually justified operational dependencies.

Ingress and egress isolation are independent. Policies combine additively, so an overly broad allow rule cannot be overridden by another deny policy. Both source egress and destination ingress must permit a Pod-to-Pod connection. Replies to allowed connections are implicitly permitted. Account for the documented ingress exception for traffic from the Pod's node.

**Sources:** `concepts/services-networking/network-policies.md:53-81,236-242`, `concepts/security/multi-tenancy.md:209-234`.

## 8. Secret management

Reject base64-encoded Secrets in Git. Base64 is reversible encoding, and the documentation demonstrates decoding Secret values directly.

Secrets are stored unencrypted in etcd by default. Enable encryption at rest, verify encrypted storage, and restrict Secret access through least-privilege RBAC. Deliver database credentials only to containers that require them. Consider an external Secret provider.

Restrict Pod and Deployment creation permissions as well. Anyone authorized to create Pods in a namespace can indirectly read its Secrets by mounting them. Rotate credentials already exposed through repository access.

**Sources:** `reference/kubectl/quick-reference.md:239-240`, `concepts/configuration/secret.md:26-51`, `tasks/administer-cluster/encrypt-data.md:574-579`.

## 9. Persistent storage and database retention

Dynamically provisioned PVs inherit their StorageClass reclaim policy at provisioning. The default is `Delete`. Changing the class policy does not retroactively update existing PVs. Inspect and patch existing PVs individually.

After PVC deletion and release:

- **Retain** preserves the PV and underlying data for manual reclamation.
- **Delete** removes the PV and associated storage asset when supported by the storage plugin.

PVC deletion is postponed while a Pod actively uses the claim.

For a database managed by StatefulSet, PVC retention is a separate decision. `whenDeleted` and `whenScaled` default to `Retain`. Explicit `Delete` removes affected template-created claims after their Pods terminate, potentially triggering PV reclamation. Verify the documented `StatefulSetAutoDeletePVC` feature prerequisite before configuring these fields.

Recommend retaining database claims and PVs, with documented recovery and cleanup procedures.

**Sources:** `concepts/storage/storage-classes.md:128-135`, `concepts/storage/persistent-volumes.md:125-136,178-210`, `concepts/workloads/controllers/statefulset.md:389-423,447-453`.

## 10. Prioritized rollout and validation checklist

| Priority | Release condition |
|---|---|
| **P0 — Security and data** | Remove repository credentials, rotate exposed values, verify encryption and RBAC, test network allow/deny rules, inspect PV policies and demonstrate database restoration. |
| **P0 — Availability** | Correct rollout settings, establish the HPA floor, verify zone labels and surge capacity, and decide whether immediate five-replica zone-loss survival is required. |
| **P1 — Application behavior** | Load-test startup, readiness, deadlock recovery, database outages and long-request termination. Reject configurations that interrupt requests beyond the agreed tolerance. |
| **P1 — Cluster behavior** | Exercise drains, rolling updates, node failures and zone loss. Observe available replicas, pending Pods, endpoint transitions, CPU throttling, OOM events and HPA recommendations. |
| **P2 — Production release** | Roll out incrementally, monitor errors and latency, and halt deployment if validated availability or recovery thresholds are breached. |

The documentation establishes controller behavior, but cannot establish this application's worst-case startup time, request-draining duration, sustainable CPU target, database recovery performance or surviving-zone capacity. These require application and cluster evidence before approval.

**Sources:** `concepts/workloads/pods/disruptions.md:94-145`, `concepts/workloads/pods/pod-lifecycle.md:579-645`, `tasks/run-application/horizontal-pod-autoscale.md:160-218`, `concepts/storage/persistent-volumes.md:178-210`, `concepts/security/multi-tenancy.md:209-234`.