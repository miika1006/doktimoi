# Decision memo — Kubernetes v1.32 production API

**Decision: Do not approve the proposed configuration for production as submitted.** Retain the Deployment, Service, autoscaling and dynamic provisioning architecture, subject to the changes and validation below. The principal concerns are insufficient availability during updates and failures, unverified shutdown behavior, unrestricted networking, credential exposure and potential database storage loss.

All citations refer to the supplied Kubernetes v1.32 documentation, relative to `/tmp/document-task-EEXB3J/docs/`. Recommendations are design choices unless explicitly described as documented behavior.

## 1. Disruption budgets and rolling updates

The proposed `minAvailable: 5` provides different protection in three scenarios.

- **Node failure.** A PodDisruptionBudget (PDB) cannot prevent involuntary disruptions. Lost replicas count against the budget, but availability can fall below five.
- **Node drain.** An Eviction API–based drain respects the PDB. With six healthy replicas, one healthy Pod can be evicted. Further healthy-Pod evictions can block until availability recovers. Direct Pod deletion bypasses this protection.
- **Rolling update.** Deployment controllers are not constrained by PDBs. Rollout unavailability counts against the budget, but `maxUnavailable: 2` permits availability to fall to four.

Retain the PDB, configure `maxUnavailable: 1` and `maxSurge: 1`, and set the HorizontalPodAutoscaler (HPA) minimum to six. Reserve surge capacity. These settings align planned rollout availability with the objective, without guaranteeing protection against concurrent failures.

*Sources —* `concepts/workloads/pods/disruptions.md:63–64,99–143`; `reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:70–83`; `concepts/workloads/controllers/deployment.md:1191–1211`; `reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:86–88`.

## 2. Zone distribution and failure

Configure a topology spread constraint selecting API Pods, with `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1` and `whenUnsatisfiable: DoNotSchedule`. Verify consistent node labels. With three eligible zones and sufficient capacity, target a 2/2/2 distribution.

The topology key identifies domains. Under `DoNotSchedule`, skew measures the difference between the candidate domain's matching Pod count and the global minimum. Violating placements are blocked. `ScheduleAnyway` instead prefers placements that reduce skew while permitting imbalance.

Leave `minDomains` unset if recovery across two remaining eligible zones is required. Setting it to three makes the global minimum zero when fewer than three domains qualify, potentially blocking replacements. A failed zone can still influence scheduling if its nodes remain included. Check taint handling and surviving capacity.

Even perfect 2/2/2 placement leaves four replicas immediately after losing a zone. **Six replicas cannot guarantee five surviving replicas under that failure.**

*Sources —* `concepts/scheduling-eviction/topology-spread-constraints.md:82–129,179–189,524–530,606–619`; `concepts/workloads/pods/disruptions.md:130–131`.

## 3. Probes for slow startup

Configure three application-specific HTTP probes.

- **Startup** checks initialization. Size `failureThreshold × periodSeconds` to cover measured worst-case startup. Readiness and liveness probes, including their initial delays, begin only after startup succeeds.
- **Readiness** checks whether the API can serve requests, including indispensable database dependencies. Failure removes the Pod from matching Service endpoints without restarting the container.
- **Liveness** detects unrecoverable application failure, such as deadlock. Avoid making a transient database outage trigger widespread restarts.

Consecutive startup or liveness failures reaching the configured threshold cause container termination and application of its restart policy. Validate thresholds under realistic CPU contention.

*Sources —* `concepts/workloads/pods/pod-lifecycle.md:479–497,550–557`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313–355,398–421`.

## 4. Graceful termination

The termination grace-period clock starts **before** `preStop`. The hook consumes the available time. Normally, after the hook completes, the runtime sends SIGTERM to the container's main process, although an image-defined stop signal can alter this behavior. An unfinished hook can prompt a one-off two-second extension. Remaining processes receive SIGKILL when grace expires.

Concurrently, the control plane updates Service endpoints. Terminating EndpointSlice entries can remain present with `ready: false`, excluding them from regular traffic. Consumers implementing draining can inspect `serving`.

Thirty seconds is the default, with no request-completion guarantee. Implement shutdown handling that stops accepting work, drains existing connections and closes database sessions. Set grace from measured hook, request and cleanup durations.

*Sources —* `reference/kubernetes-api/workload-resources/pod-v1.md:1006–1008`; `concepts/workloads/pods/pod-lifecycle.md:567–577,581–640`.

## 5. Resource requests, limits and CPU autoscaling

Set explicit CPU and memory requests for every container. The scheduler uses requests for placement. Containers can exceed requests when resources are available.

CPU limits impose kernel-enforced throttling, potentially increasing startup and request latency. Memory limits operate reactively through out-of-memory (OOM) kills, so exceeding a limit need not cause immediate termination. Determine limits through load testing.

CPU-utilization HPA calculates usage relative to CPU requests. If relevant container requests are missing, Pod utilization is undefined and HPA takes no action for that metric. Verify effective requests, including any admission defaults or requests copied from limits. Confirm that the resource metrics API is operational.

*Sources —* `concepts/configuration/manage-resources-containers.md:14–53,63–67`; `tasks/run-application/horizontal-pod-autoscale.md:91–102,113–118`.

## 6. HPA behavior during startup and missing metrics

The basic recommendation is the current replica count multiplied by current utilization divided by target utilization, rounded upward. The controller applies additional safeguards.

Missing metrics are initially set aside. During recalculation, HPA assumes missing Pods consume 100% of target for downscaling and 0% for upscaling. For CPU-based scale-up, not-yet-ready Pods are conservatively assigned 0%, dampening expansion.

The default initial readiness delay is 30 seconds and CPU initialization period is five minutes. A recalculated ratio that reverses direction or falls within tolerance, normally 10%, prevents scaling.

Downscale stabilization selects the highest recommendation within the preceding five minutes by default. Consequently, observed scaling can differ substantially from the raw utilization ratio. Test burst demand during cold starts.

*Source —* `tasks/run-application/horizontal-pod-autoscale.md:129–147,153–202,213–218`.

## 7. Least-privilege networking

Require a CNI plugin that enforces NetworkPolicy. Establish default-deny ingress and egress in the application and database namespaces, then explicitly permit:

- Approved callers to reach API Pods on the serving port.
- API Pods to reach database Pods on the database port.
- Required DNS resolution and other verified dependencies.

Ingress and egress isolation operate independently. Applicable policies combine additively, so an overly broad allowance can defeat intended restrictions. Both source egress and destination ingress must permit a Pod-to-Pod connection. Reply traffic is implicitly allowed, and ingress has a documented node-traffic exception.

Test permitted and prohibited connections. Creating NetworkPolicy objects alone does not establish enforcement.

*Sources —* `concepts/services-networking/network-policies.md:45–82,110–129,254–263`; `concepts/security/multi-tenancy.md:214–233`.

## 8. Secret protection

Reject base64-encoded credentials in Git. Base64 is reversible encoding and provides no confidentiality. Kubernetes Secrets are stored unencrypted in etcd by default.

Enable encryption at rest, restrict access through least-privilege RBAC and expose credentials only to necessary containers. Consider an external Secret store. Restrict `get`, `list` and `watch`, since each can disclose Secret contents.

Also restrict Pod and Deployment creation in sensitive namespaces. Those permissions can indirectly expose Secrets by mounting them into workloads. Rotate credentials already committed to source control.

*Sources —* `concepts/configuration/secret.md:35–48,286–306,455–456`; `concepts/security/rbac-good-practices.md:93–109`.

## 9. Database storage lifecycle

Dynamically provisioned PersistentVolumes (PVs) inherit their StorageClass reclaim policy at provisioning. The default is `Delete`. Changing the class configuration does not retroactively update existing PVs. Inspect and patch existing PVs individually.

After PersistentVolumeClaim (PVC) deletion, `Retain` preserves the released volume for manual reclamation. With supporting plugins, `Delete` removes both the PV and underlying storage asset. Choose `Retain` for production database volumes and establish a recovery procedure.

If the database uses a StatefulSet, deletion and scaling have separate PVC retention controls, `whenDeleted` and `whenScaled`. Both default to `Retain`. Explicit `Delete` settings remove affected template-created PVCs after Pod deletion, potentially triggering PV reclamation. Verify the documented feature-gate prerequisites.

*Sources —* `concepts/storage/storage-classes.md:126–135`; `concepts/storage/persistent-volumes.md:123–136,178–210`; `concepts/workloads/controllers/statefulset.md:387–423,439–452`.

## 10. Prioritized rollout and validation checklist

| Priority | Release requirement |
|---|---|
| **P0 — Security and data** | Remove exposed credentials, verify encryption and RBAC, test network isolation and DNS, audit existing PV policies, and demonstrate database restoration. |
| **P1 — Availability** | Apply compatible rollout and HPA settings. Verify zone labels, replica distribution and surge capacity. Exercise node drains, node failures and complete zone loss. |
| **P2 — Application lifecycle** | Measure cold starts, simulate database outages, exercise probe failures and terminate Pods during long requests. Confirm successful draining before forced termination. |
| **P3 — Scaling** | Load-test CPU requests and limits. Observe throttling, OOM events, missing metrics, startup behavior and stabilized downscaling before expanding production traffic. |

**Release criteria require empirical evidence.** The documentation does not establish the application's maximum startup duration, its ability to complete in-flight requests within grace, surviving-zone capacity, actual CNI enforcement or database recoverability. Require successful tests and resolve the five-replica zone-loss requirement before approval.

*Sources —* `concepts/workloads/controllers/deployment.md:327–331`; `concepts/workloads/pods/pod-lifecycle.md:591–639`; `tasks/run-application/horizontal-pod-autoscale.md:153–218`; `concepts/services-networking/network-policies.md:45–82`; `concepts/storage/persistent-volumes.md:178–210`.