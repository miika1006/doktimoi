**Decision: revise before production approval.** The proposed settings do not establish five-replica availability, request completion, network isolation, or database durability. The recommendations below are configuration choices; their effectiveness requires application and cluster testing. All source paths are relative to the supplied `docs` directory.

**1. PDB protection depends on the disruption.**

For **node failure**, `minAvailable: 5` provides no guarantee: involuntary disruptions cannot be prevented, although they count against the budget. For **node drain**, an Eviction-API-based drain respects the budget and retries rejected evictions; direct Pod deletion bypasses that protection. For **Deployment rolling updates**, unavailable Pods count against the budget, but the Deployment is not constrained by it. Thus, `maxUnavailable: 2` permits rollout-driven availability to fall to four.

Choose `maxUnavailable: 1`, `maxSurge: 1`, with capacity for surge and terminating Pods. Both fields default to 25%, rounded down for unavailable and up for surge. This aligns rollout behavior with five available replicas at desired count six; it does not protect against concurrent failures.

Sources: `concepts/workloads/pods/disruptions.md:92–145`; `concepts/workloads/controllers/deployment.md:1183–1212,327–332`.

**2. Make zone placement explicit.**

Configure an application-matching selector, `topologyKey: topology.kubernetes.io/zone`, and `maxSkew: 1`. The topology key groups nodes by label value. With `DoNotSchedule`, skew limits the difference between the target domain’s matching-Pod count and the global minimum. `ScheduleAnyway` merely prefers placements that reduce skew; `DoNotSchedule` is the default.

Six replicas can form 2/2/2 when eligibility and capacity permit. Losing one such zone leaves four immediately—an arithmetic consequence, not something a PDB prevents. Replacement placement depends on eligible domains, taints, and capacity. `minDomains` defaults effectively to one; choosing three with hard constraints makes the global minimum zero when fewer than three domains qualify, potentially blocking replacements. Decide explicitly between strict spread and degraded-zone scheduling.

Sources: `concepts/scheduling-eviction/topology-spread-constraints.md:78–134,175–198`; `reference/labels-annotations-taints/_index.md:1062–1066`.

**3. Separate startup, readiness, and liveness.**

Use a startup probe with `failureThreshold × periodSeconds` covering measured worst-case initialization. Other probes remain disabled until startup succeeds. Exhausting startup failures kills the container, subject to its restart policy.

Readiness should indicate whether the API can serve requests; failure removes its address from matching Service endpoints without itself restarting the container. Liveness should detect unrecoverable application failure, such as deadlock, rather than ordinary database unavailability. Liveness failure kills the container, with restart governed by policy. The latter probe design is a recommendation: documentation warns that inappropriate liveness checks can cause cascading failures under load.

Sources: `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313–347,43–48`; `concepts/workloads/pods/pod-lifecycle.md:474–497`.

**4. Thirty seconds is a deadline, not a completion guarantee.**

The grace-period countdown begins **before** `preStop`. The hook therefore consumes shutdown time; it does not provide additional time before the clock starts. After the hook, the runtime normally sends SIGTERM to process 1. Remaining processes receive SIGKILL when grace expires. A still-running hook can receive a one-off two-second extension.

Endpoint updates occur concurrently with shutdown. Terminating EndpointSlice entries are not immediately removed, but have `ready: false`; drain-aware consumers can inspect `serving`. None of this guarantees completion of long requests. Measure hook duration, application draining, and request duration, then set `terminationGracePeriodSeconds` accordingly; 30 seconds is only the default.

Sources: `reference/kubernetes-api/workload-resources/pod-v1.md:1008–1008`; `concepts/workloads/pods/pod-lifecycle.md:559–641`.

**5. Set resources deliberately.**

CPU requests drive scheduling capacity checks and supply the denominator for utilization-based HPA. Requests do not prohibit using spare resources. CPU limits enforce throttling; memory limits use reactive OOM termination, potentially killing the container rather than slowing it.

Define CPU requests for every relevant container. If some containers lack them, Pod CPU utilization is undefined and HPA cannot act on that metric. A limit without a request is copied into the request unless admission already supplies a default; inspect admitted Pods rather than assuming omitted requests remain absent. Size resources through load measurements.

Sources: `concepts/configuration/manage-resources-containers.md:28–68,232–241`; `tasks/run-application/horizontal-pod-autoscale.md:89–105`.

**6. HPA intentionally dampens the raw ratio.**

The basic calculation is the ceiling of current replicas multiplied by current/desired metric value. The default tolerance is 0.1. Terminating and failed Pods are excluded; missing metrics and initializing CPU samples receive special treatment.

Missing metrics are conservatively assumed at 100% of target for downscaling and 0% for upscaling. Not-yet-ready Pods are assumed at 0% when considering scale-up. A recalculated ratio that reverses direction or falls within tolerance causes no scaling.

Controller defaults include 30 seconds for `--horizontal-pod-autoscaler-initial-readiness-delay`, five minutes for `--horizontal-pod-autoscaler-cpu-initialization-period`, and five minutes for `--horizontal-pod-autoscaler-downscale-stabilization`. Downscaling uses the highest recommendation in that window. Reported utilization excludes these conservative adjustments. A working resource metrics API—usually separately deployed Metrics Server—is prerequisite.

Source: `tasks/run-application/horizontal-pod-autoscale.md:113–218`.

**7. Replace unrestricted traffic with explicit allowances.**

Start with namespace-wide default-deny policies specifying both `Ingress` and `Egress`. Allow approved callers to the API port, API egress to the database port, and corresponding database ingress. Allow required DNS traffic to the actual cluster resolver; the documented DNS Service exposes UDP and TCP port 53.

Ingress and egress isolation are independent. Policies combine additively: a broad allow policy defeats narrower restrictions. Both source egress and destination ingress must permit a connection; replies are implicitly permitted. Node-related exceptions mean isolation is not absolute. A NetworkPolicy-capable CNI/controller is mandatory—creating policy objects without implementation has no effect. Validate actual resolver addressing and packet paths.

Sources: `concepts/services-networking/network-policies.md:25–81,256–262`; `tasks/administer-cluster/dns-debugging-resolution.md:158–181`.

**8. Base64 does not protect credentials.**

Reject base64-encoded production credentials in Git: encoding is reversible, and documentation explicitly describes encoded credentials as obscured, not secret. Secrets default to unencrypted etcd storage.

Enable encryption at rest using API-server `--encryption-provider-config`, with an encrypting provider first; `identity` first provides no confidentiality. The documented procedure requires etcd v3. Rewrite existing Secrets because enabling encryption affects writes; that migration requires an administrator able to read and write all Secrets.

Apply least-privilege RBAC and restrict container access. Crucially, permission to create Pods—or Deployments—in a namespace enables indirect access to its Secrets. Restrict workload creation as well as direct Secret reads.

Sources: `concepts/configuration/secret.md:35–48,305–307`; `tasks/administer-cluster/encrypt-data.md:35–73,590–614`.

**9. Retention decisions belong at both PV and StatefulSet levels.**

Changing a StorageClass policy does not retroactively change existing PVs: dynamically provisioned PVs inherit policy when created; existing PVs require individual edits or patches. The StorageClass default is `Delete`.

With `Retain`, deleting a PVC leaves a released PV and its data for manual reclamation. With supported `Delete` plugins, reclamation removes both the PV and external storage asset.

StatefulSet deletion or scaling is a separate trigger. PVC retention defaults to `Retain`; explicit `whenDeleted`/`whenScaled: Delete` removes affected template-created PVCs after their Pods. The supplied procedure requires `StatefulSetAutoDeletePVC` enabled on API server and controller manager. Choose retention deliberately; it is not a backup guarantee.

Sources: `concepts/storage/storage-classes.md:128–135`; `concepts/storage/persistent-volumes.md:187–210`; `concepts/workloads/controllers/statefulset.md:389–423`.

**10. Prioritize validation before expanding rollout.**

1. Remove Git credential exposure, verify encryption migration and RBAC, and test network denials alongside permitted API/database/DNS traffic. These implement the controls in answers 7–8.
2. Confirm database PV policies and test recovery before destructive lifecycle operations, using the retention distinctions in answer 9.
3. Measure startup and longest requests; configure probes, resource requests, and grace time. Verify endpoint withdrawal, SIGTERM handling, and completion under load.
4. Introduce the compatible rollout and zone constraints, then exercise rolling updates, eviction-based drains, zone loss, missing metrics, and HPA downscaling.

Acceptance must establish at least these unresolved limits: **application drain duration, surviving-zone capacity, actual CNI enforcement, database recovery, and whether CPU predicts demand**. The cited documentation defines mechanisms, not those application-specific outcomes.

Sources: `concepts/workloads/pods/pod-lifecycle.md:584–641`; `concepts/workloads/pods/disruptions.md:106–145`; `tasks/run-application/horizontal-pod-autoscale.md:129–218`; sources in answers 7–9.