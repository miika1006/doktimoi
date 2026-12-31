# Decision memo — Kubernetes v1.32 production API

**Decision: Do not approve the proposed design for production as written.** Retain the Deployment and Service architecture, but revise disruption handling, scheduling, application lifecycle, autoscaling, security and storage controls before release.

Six replicas provide limited redundancy. Even with perfect three-zone distribution, losing one zone leaves four replicas. If five must remain available during a zone outage, the capacity plan must change.

All citations below refer to the supplied Kubernetes v1.32 documentation, relative to `/tmp/document-task-xx5jY8/docs/`.

## 1. Disruption budgets and rolling updates

A PodDisruptionBudget (PDB) with `minAvailable: 5` provides different protection in each scenario.

- **Node failure:** Involuntary disruptions cannot be prevented by a PDB, although unavailable Pods count against its budget.
- **Node drain:** With six healthy matching Pods, the Eviction API permits one eviction while preserving five healthy Pods. Subsequent evictions may be rejected and retried. Direct deletion bypasses this protection. Kubernetes considers a Pod healthy when `Ready=True`.
- **Rolling update:** Deployment controllers are not constrained by PDBs. Rollout unavailability nevertheless consumes the disruption budget.

The proposed `maxUnavailable: 2` permits availability to fall to four. Configure `maxUnavailable: 1` and `maxSurge: 1`, or prefer `maxUnavailable: 0` with `maxSurge: 1` where spare capacity exists. Neither configuration protects against simultaneous infrastructure failure.

**Sources:** `concepts/workloads/pods/disruptions.md:93–136`, `tasks/run-application/configure-pdb.md:108–146,238–240`, `concepts/workloads/controllers/deployment.md:1189–1212`.

## 2. Zone distribution and failure behaviour

Configure a Pod topology spread constraint selecting all API replicas, with `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1` and `whenUnsatisfiable: DoNotSchedule`. Verify consistent zone labels and sufficient capacity. The intended distribution is 2/2/2.

The topology key groups nodes by label value. Under `DoNotSchedule`, skew measures the difference between the target domain’s matching Pod count and the global minimum. Violating placements are rejected. `ScheduleAnyway` instead prefers placements that reduce skew while allowing less balanced scheduling.

An unavailable zone can complicate replacement scheduling. If only two eligible domains remain, the default `minDomains` of one allows balancing across those two. Explicitly setting `minDomains: 3` makes the global minimum zero when fewer than three domains are eligible, potentially blocking replacements.

For five surviving replicas after any single-zone loss, plan at least eight replicas distributed 3/3/2. This is capacity arithmetic, conditional on actual placement and replica health.

**Sources:** `concepts/scheduling-eviction/topology-spread-constraints.md:78–131,517–531`, `concepts/scheduling-eviction/topology-spread-constraints.md:350–354`.

## 3. Probes for slow startup

Implement three distinct health checks.

- **Startup:** Allow sufficient consecutive attempts to cover measured initialization time. Readiness and liveness probes, including their initial delays, begin only after startup succeeds.
- **Readiness:** Check whether the API can serve requests, including database availability if strictly required. Failure removes the Pod from matching Service endpoints while the container continues running and being probed.
- **Liveness:** Detect unrecoverable application failures such as deadlocks. Avoid making a shared database outage or transient overload trigger widespread restarts.

Consecutive startup or liveness failures reaching `failureThreshold` cause container termination and restart according to restart policy. Tune thresholds using observed startup and response times.

**Sources:** `concepts/workloads/pods/pod-lifecycle.md:480–523,524–557`, `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:43–48,398–429`.

## 4. Graceful termination and long requests

**Thirty seconds does not guarantee request completion.** The termination grace period starts before the `preStop` hook runs. With a nonzero grace period, the kubelet executes the hook, then asks the runtime to signal the main process, normally using SIGTERM. An image-defined stop signal may alter this behaviour.

The hook consumes the same grace period. Kubernetes requests a one-off two-second extension if the hook is still running at expiry. Remaining processes ultimately receive SIGKILL.

Concurrently, the control plane updates Service endpoints. Terminating endpoints can remain in EndpointSlices with `ready=false`, excluding them from regular traffic. Their `serving` condition can support explicit connection draining.

Implement shutdown handling that stops accepting new work, completes existing requests and releases database connections. Size the grace period using measured hook duration, drainage time and cleanup overhead.

**Sources:** `concepts/workloads/pods/pod-lifecycle.md:560–601,603–641`.

## 5. Resource requests, limits and CPU autoscaling

Set explicit CPU and memory requests for every container. The scheduler uses requests for placement. Containers may consume more than their requests when resources are available.

CPU limits impose a hard ceiling through throttling, potentially increasing request latency. Memory limits are enforced reactively through OOM kills under memory pressure. Exceeding a memory limit does not necessarily produce immediate termination.

CPU-utilization HPA calculates usage relative to CPU requests. If relevant requests are missing from some containers, Pod CPU utilization is undefined and the autoscaler takes no action for that metric. Verify effective requests and resource metrics availability. Metrics Server commonly supplies the required API and must be deployed separately.

**Sources:** `concepts/configuration/manage-resources-containers.md:12–57`, `tasks/run-application/horizontal-pod-autoscale.md:75–102,115–127`.

## 6. HPA behaviour during startup and missing metrics

The basic scaling calculation rounds up the current replica count multiplied by the current-to-target metric ratio. Kubernetes then applies safeguards.

Missing metrics are initially excluded. During recalculation, missing Pods are assumed to consume 100% of target for downscaling and 0% for upscaling. For CPU-based scale-up, not-yet-ready Pods are also conservatively treated as consuming 0% of target.

The default initial readiness delay is 30 seconds, and the CPU initialization period is five minutes. Scaling is skipped if recalculation reverses direction or falls within tolerance, which defaults to 10%.

Downscale stabilization selects the highest recommendation within the preceding five minutes by default. Consequently, actual scaling can differ from the raw utilization ratio. Set `minReplicas` to the required capacity floor, initially six or eight if zone survival requires it.

**Sources:** `tasks/run-application/horizontal-pod-autoscale.md:135–150,160–202,204–218`, `reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:59–88`.

## 7. Least-privilege networking

Replace default-allow networking with ingress and egress isolation. First verify that the installed CNI/network plugin implements NetworkPolicy. Creating policy objects without enforcement has no effect.

Apply default-deny policies in both directions, then explicitly permit:

- Approved clients or ingress components to reach the API port.
- API Pods to reach database Pods on the database port.
- Required DNS resolution to cluster DNS over UDP and TCP port 53.

Policies are additive. The union of applicable permissions determines allowed traffic, independently for ingress and egress. Both source egress and destination ingress must permit a Pod-to-Pod connection. Reply traffic is implicitly allowed. Account for documented node-traffic exceptions and test actual connectivity.

**Sources:** `concepts/services-networking/network-policies.md:22–49,53–81`, `tasks/administer-cluster/dns-debugging-resolution.md:160–181`.

## 8. Secret protection

Reject base64-encoded credentials in Git. Base64 is reversible encoding, so repository readers can recover credential values.

Kubernetes Secrets are stored unencrypted in etcd by default. Enable API encryption at rest, restrict etcd access, apply least-privilege RBAC and expose credentials only to containers requiring them. Consider an external Secret store.

Restrict workload-creation permissions as carefully as direct Secret access. A principal authorized to create Pods can read any Secret in that namespace by mounting it, including indirectly through Deployment creation. Encryption at rest does not prevent this authorized access path or protect committed Git content.

**Sources:** `concepts/configuration/secret.md:31–48,641–665`, `tasks/configure-pod-container/pull-image-private-registry.md:155–164`, `tasks/administer-cluster/encrypt-data.md:12–32`.

## 9. Database storage and reclamation

Dynamically provisioned PVs inherit their StorageClass reclaim policy when created, defaulting to `Delete`. Changing the class configuration does not retroactively update existing PVs. Inspect and patch those individually.

- **Retain:** PVC deletion releases the PV while preserving its underlying data for manual reclamation.
- **Delete:** Supporting storage plugins remove both the PV and external storage asset.

PVC deletion is postponed while a Pod actively uses the claim.

If the database uses a StatefulSet, its separate PVC retention policy defaults to `Retain` for both deletion and scale-down. Optional `whenDeleted: Delete` removes template claims after their Pods disappear. `whenScaled: Delete` removes only claims belonging to scaled-down replicas. Verify the documented `StatefulSetAutoDeletePVC` prerequisite before relying on these settings.

Choose `Retain` for production database volumes and establish independent recovery procedures.

**Sources:** `concepts/storage/persistent-volumes.md:129–136,187–210`, `concepts/workloads/controllers/statefulset.md:387–419`.

## 10. Prioritized rollout and validation checklist

1. **P0 — Protect credentials and data.** Remove repository credentials, verify encryption and RBAC, inspect existing PV reclaim policies, and demonstrate database restoration.
2. **P0 — Establish capacity and isolation.** Confirm zone labels, survivor capacity, surge headroom, HPA minimums and CNI enforcement. Test permitted connections and prohibited access.
3. **P1 — Validate application behaviour.** Load-test probe thresholds, CPU throttling, memory consumption, database failures, missing metrics and autoscaling during slow startup.
4. **P1 — Exercise disruption scenarios.** Roll out incrementally, drain a node, simulate zone loss and terminate Pods during long requests. Monitor Ready replicas, pending Pods, request failures and recovery time.
5. **P2 — Authorize production release** only after these tests meet explicitly agreed availability and recovery objectives.

The documentation establishes controller behaviour. It cannot establish this application's worst-case startup duration, safe request-draining interval, surviving-zone capacity, database recovery success or actual network-policy enforcement. These remain release acceptance criteria.

**Sources:** `concepts/workloads/pods/disruptions.md:93–136`, `concepts/workloads/pods/pod-lifecycle.md:560–641`, `tasks/run-application/horizontal-pod-autoscale.md:160–218`, `concepts/services-networking/network-policies.md:37–81`, `concepts/storage/persistent-volumes.md:187–210`.