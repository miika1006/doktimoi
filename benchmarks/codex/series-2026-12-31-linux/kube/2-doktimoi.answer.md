# Decision memo — Kubernetes v1.32 production API

**Decision: Do not approve the proposed design for production until the availability, security, and data-retention controls below are implemented and validated.**

The six-replica architecture is a reasonable starting point, but it cannot maintain five available replicas immediately after losing a zone containing two replicas. The proposed rollout also independently permits availability to fall below five.

All citations refer to the supplied Kubernetes v1.32 documentation, relative to `/tmp/document-task-z8wDur/docs/`. Configuration recommendations are engineering decisions derived from the documented behavior.

## 1. Disruption budgets and rolling updates

A PodDisruptionBudget (PDB) with `minAvailable: 5` provides different protection in each scenario.

- **Node failure:** No guarantee. Involuntary disruptions cannot be prevented by a PDB, although unavailable Pods count against its budget.
- **Node drain:** A drain using the Eviction API respects the PDB. With six healthy replicas, one eviction is permitted. Further evictions can be rejected until availability recovers. Direct Pod deletion bypasses this protection.
- **Rolling update:** Deployment controllers are unrestricted by PDBs during updates, although resulting unavailability counts against the budget. `maxUnavailable: 2` permits availability to fall to four.

Retain the PDB with a matching selector. Configure `maxUnavailable: 1` and `maxSurge: 1`, or prefer `maxUnavailable: 0` with sufficient surge capacity. Set HPA `minReplicas: 6` to preserve the intended baseline.

**Sources:** `concepts/workloads/pods/disruptions.md:93–145`; `concepts/workloads/controllers/deployment.md:1185–1212`; `reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:59–88`.

## 2. Zone distribution and failure recovery

Configure `topologySpreadConstraints` with `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, and a selector matching the API Pods. Target a 2–2–2 distribution across correctly labelled zones.

With `DoNotSchedule`, skew limits the difference between the target domain’s matching Pod count and the global minimum. Violating placements are blocked. `ScheduleAnyway` prefers placements that reduce skew while allowing greater imbalance.

Prefer strict spreading during normal operation, but test failure recovery. With `minDomains: 3`, fewer than three eligible domains makes the global minimum zero, potentially blocking replacement Pods. Omitting `minDomains` defaults it to one, allowing redistribution across remaining eligible domains when capacity permits.

Losing one evenly populated zone leaves four replicas. If five must survive immediately, increase the baseline to at least eight, distributed 3–3–2, and validate remaining-zone capacity.

**Sources:** `concepts/scheduling-eviction/topology-spread-constraints.md:59–135,347–354,534–578`.

## 3. Startup, readiness, and liveness

Use three probes with distinct responsibilities.

- **Startup:** Allow `failureThreshold × periodSeconds` to cover measured worst-case initialization. Other probes remain disabled until startup succeeds. Exhausting the failure threshold causes termination and application of the restart policy.
- **Readiness:** Check whether the API can serve requests, including indispensable database dependencies. Failure removes the Pod from matching Service endpoints without itself restarting the container.
- **Liveness:** Detect unrecoverable application failures such as deadlocks. Failure triggers container termination and the restart policy. Avoid treating temporary database outages or overload as evidence that restarting will help.

Incorrect liveness checks can amplify failures by restarting overloaded replicas and transferring work to surviving Pods.

**Sources:** `concepts/workloads/pods/pod-lifecycle.md:474–498`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:43–48,308–365`.

## 4. Graceful termination and long requests

**Thirty seconds does not guarantee request completion.** The termination grace-period countdown begins before `preStop`. The kubelet runs the hook, then normally requests SIGTERM delivery to the container’s main process. An image-defined stop signal can alter this behavior.

A hook exceeding the grace period can receive a one-off two-second extension. Remaining processes receive SIGKILL when forced shutdown occurs.

Concurrently, the control plane updates Service endpoints. Terminating endpoints can remain in EndpointSlices with `ready: false`, excluding them from regular traffic. Drain-aware consumers can examine `serving`.

Implement application shutdown handling that stops accepting new work and completes outstanding requests. Size the grace period around measured hook duration, connection draining, request completion, and shutdown overhead.

**Sources:** `reference/kubernetes-api/workload-resources/pod-v1.md:1008–1008`; `concepts/workloads/pods/pod-lifecycle.md:569–604,612–645`.

## 5. Resource controls and CPU autoscaling

Set explicit CPU and memory requests for every container. Requests inform scheduling and resource reservation. Containers may consume more than their requests when resources are available.

CPU limits impose a hard ceiling through throttling, potentially increasing request latency. Memory limits are enforced reactively through out-of-memory (OOM) kills, which may occur after memory pressure develops. Exceeding a memory limit does not necessarily cause immediate termination.

CPU-utilization HPA calculates usage relative to CPU requests. If relevant container requests are missing, Pod utilization is undefined and the autoscaler takes no action for that metric. Kubernetes can copy an explicitly specified limit into an absent request when admission has supplied no default. Verify effective requests and benchmark limits under realistic load.

**Sources:** `concepts/configuration/manage-resources-containers.md:12–67`; `tasks/run-application/horizontal-pod-autoscale.md:75–108`.

## 6. HPA behavior during startup and missing telemetry

The baseline calculation is `ceil(current replicas × current metric / target metric)`. The default tolerance is 10%. Failed and terminating Pods are excluded, while missing measurements and certain startup CPU measurements are set aside.

The controller conservatively recomputes utilization, assuming missing measurements represent 100% of target during downscaling and 0% during upscaling. Not-yet-ready Pods also contribute zero during potential upscaling. A recalculated ratio that reverses direction or falls within tolerance prevents scaling.

Default CPU readiness and initialization windows are 30 seconds and five minutes respectively. Downscale stabilization selects the highest recommendation within the preceding five minutes by default. Consequently, displayed utilization and actual scaling decisions can differ. Validate the resource metrics API and test slow-start behavior.

**Sources:** `tasks/run-application/horizontal-pod-autoscale.md:75–108,129–202,210–225`.

## 7. Least-privilege networking

Replace default-allow connectivity with namespace-wide default-deny ingress and egress policies. Add narrowly scoped permissions for authorized clients reaching the API, API connections to the database on required ports, and DNS queries to the cluster resolver.

Ingress and egress isolation operate independently. Applicable policies combine additively, so a permissive policy can undermine restrictive rules. Pod-to-Pod connections require both source egress and destination ingress permission. Replies to permitted connections are implicitly allowed. Ingress isolation also permits traffic from the Pod’s own node.

Verify that the installed CNI plugin implements NetworkPolicy. Unsupported implementations can ignore policy resources entirely.

**Sources:** `concepts/services-networking/network-policies.md:53–86,236–262`; `concepts/security/multi-tenancy.md:209–234`.

## 8. Secret protection

Reject base64-encoded credentials in Git. Base64 is reversible encoding, so repository readers can recover the credentials.

Kubernetes Secrets are stored unencrypted in etcd by default. Enable encryption at rest, verify newly written data, and rewrite existing Secrets to ensure coverage. Apply least-privilege RBAC and expose credentials only to containers that require them.

Restrict permission to create Pods and workload controllers as carefully as direct Secret access. Someone authorized to create a Pod in a namespace can use that capability to read its Secrets. Consider an external Secret store and rotate any credentials already committed.

**Sources:** `concepts/configuration/secret.md:26–51`; `tasks/administer-cluster/encrypt-data.md:585–597,619–634`.

## 9. Persistent storage and database retention

Dynamically provisioned PersistentVolumes (PVs) inherit their StorageClass reclaim policy, defaulting to `Delete`. Changing the class policy does not retroactively update existing PVs. Inspect and patch those PVs individually.

After PersistentVolumeClaim (PVC) deletion releases a volume, `Retain` preserves the volume and its data for manual reclamation. `Delete`, where supported, removes both the PV and underlying storage asset.

If the database uses a StatefulSet, its PVCs are retained by default during deletion and scale-down. Optional `whenDeleted` and `whenScaled` policies can independently request deletion of affected claims. The supplied documentation identifies the `StatefulSetAutoDeletePVC` feature gate prerequisite.

Choose `Retain` for database PVs and both StatefulSet retention settings. Validate recovery separately.

**Sources:** `concepts/storage/storage-classes.md:128–135`; `concepts/storage/persistent-volumes.md:180–210`; `concepts/workloads/controllers/statefulset.md:391–421`.

## 10. Prioritized rollout and validation checklist

| Priority | Release requirement |
|---|---|
| **P0 — Security and data** | Remove credentials from Git, rotate exposed values, verify encryption and RBAC, test network denials and DNS, and confirm database PV retention and restoration. |
| **P0 — Availability** | Establish the required zone-failure baseline, align PDB and rollout settings, verify zone labels and surge capacity, then exercise controlled drains and simulated zone loss. |
| **P1 — Application lifecycle** | Measure cold startup, exercise probe failures, and terminate Pods during long requests. Confirm successful draining and absence of premature forced termination. |
| **P1 — Autoscaling** | Load-test CPU requests and limits, introduce missing metrics, observe startup handling, and verify downscale stabilization and database capacity. |
| **P2 — Production release** | Roll out incrementally while monitoring available replicas, request failures, latency, throttling, OOM events, and database health. Pause on unacceptable degradation. |

**Remaining validation limits:** The documentation cannot establish actual request completion time, surviving-zone capacity, application-specific probe correctness, database recovery success, or installed CNI enforcement. Production approval should depend on demonstrated results for each.

**Sources:** `concepts/workloads/pods/disruptions.md:93–145`; `concepts/workloads/pods/pod-lifecycle.md:569–645`; `tasks/run-application/horizontal-pod-autoscale.md:129–225`; `concepts/security/multi-tenancy.md:209–234`; `concepts/storage/persistent-volumes.md:180–210`.