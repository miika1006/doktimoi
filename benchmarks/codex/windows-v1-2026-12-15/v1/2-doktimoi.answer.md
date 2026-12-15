**Decision: revise before production approval.** The proposed settings do not guarantee five available replicas, uninterrupted long requests, confidential credentials, or database recovery. Recommendations below are configuration choices; their operational success requires validation. All citations refer to local files beneath the supplied `docs` directory.

1. **PDB protection depends on the disruption.**

   **Node failure:** `minAvailable: 5` cannot prevent involuntary disruption; failed Pods nevertheless count against the budget. **Node drain:** an eviction-based drain respects the PDB, rejecting and retrying evictions that would violate it. This constrains voluntary eviction, not concurrent failures. Direct deletion bypasses this protection. **Deployment update:** unavailable rollout Pods count against the budget, but Deployment rolling updates are not constrained by PDBs.

   With six replicas, `maxUnavailable: 2` permits rollout availability to fall to four. Recommend `maxUnavailable: 1`, `maxSurge: 1`, plus capacity for the surge; use zero unavailable if stronger rollout continuity is required. Neither configuration guarantees survival of simultaneous failures.

   Sources: `concepts/workloads/pods/disruptions.md:58-65,92-145`; `concepts/workloads/controllers/deployment.md:1183-1212`.

2. **Spread replicas explicitly, with a deliberate failure tradeoff.**

   Configure a matching application `labelSelector`, `topologyKey: topology.kubernetes.io/zone`, and `maxSkew: 1`. The topology key groups nodes by label value. With `DoNotSchedule`, skew limits the difference between the target domain’s matching-Pod count and the global minimum. `ScheduleAnyway` instead prefers placements reducing skew without making that constraint mandatory.

   Recommend hard spreading initially, targeting 2/2/2, but test unavailable-zone behavior. Losing two replicas leaves four—an arithmetic consequence, not protection supplied by spreading. Replacement scheduling depends on eligible domains and capacity. Optional `minDomains: 3` requires `DoNotSchedule`; fewer eligible domains makes the global minimum zero and can block replacements. Omitting it behaves as one. Zero-node domains are not discovered, and downscaling need not preserve balance.

   Sources: `concepts/scheduling-eviction/topology-spread-constraints.md:78-165,503-531,607-623`.

3. **Use startup protection, readiness gating, and narrowly defined liveness.**

   Give the startup probe a `failureThreshold × periodSeconds` budget covering measured worst-case startup. Until startup succeeds, other probes are disabled; their initial delays begin afterward. Readiness should reflect ability to serve requests, including required database access where appropriate. Liveness should detect conditions requiring restart, such as a deadlock; treating every database interruption as liveness failure is an application choice requiring justification.

   Readiness failure removes the Pod from matching Service endpoints while leaving its container running. Startup or liveness failure at the configured threshold triggers container termination/restart according to restart policy. Endpoint exclusion does not establish completion of existing requests.

   Sources: `concepts/workloads/pods/pod-lifecycle.md:476-500`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347,398-429`.

4. **Thirty seconds is a shutdown allowance, not a completion guarantee.**

   The grace-period clock begins **before** `preStop`. The hook runs before the runtime sends TERM to the container’s main process; it consumes the same budget. An unfinished hook can receive a one-off two-second extension. Remaining processes receive SIGKILL when grace expires. Container images can specify a different stop signal.

   Endpoint processing happens concurrently with shutdown. Terminating endpoints remain represented temporarily, with `ready: false`; consumers needing draining information can inspect `serving`. Recommend application-controlled draining and a grace period covering hook execution, longest supported requests, and cleanup, validated under load. The documents establish neither a universal traffic-propagation deadline nor guaranteed request completion.

   Sources: `reference/kubernetes-api/workload-resources/pod-v1.md:992-1012`; `concepts/workloads/pods/pod-lifecycle.md:559-580,584-645`.

5. **Size requests and limits for both scheduling and autoscaling.**

   CPU requests influence placement: the scheduler checks aggregate requests against node capacity. A request is not a usage ceiling; available resources can permit higher consumption. CPU limits enforce throttling, potentially increasing request latency. Memory limits use reactive OOM enforcement: exceeding a limit can cause termination, rather than CPU-style throttling.

   CPU-utilization HPA measures usage relative to requests. If relevant container requests are absent, Pod CPU utilization is undefined and HPA takes no action for that metric. Inspect admitted Pods: a limit can become the request when no request or admission default exists. Set explicit, measured requests and test limits under peak concurrency.

   Sources: `concepts/configuration/manage-resources-containers.md:27-67,232-241`; `tasks/run-application/horizontal-pod-autoscale.md:89-100,98-121`.

6. **Expect conservative HPA decisions rather than the raw ratio.**

   The basic calculation is the ceiling of current replicas multiplied by current/desired metric value. HPA then accounts for missing metrics and readiness. Missing-metric Pods are assumed at 100% of target during downscale and 0% during upscale. Not-yet-ready Pods are also assumed at 0% when evaluating an otherwise indicated CPU upscale.

   If recalculation reverses direction or falls within tolerance—10% by default—scaling stops. Default readiness-delay and CPU-initialization windows are 30 seconds and five minutes. Downscale stabilization selects the highest recommendation within the default five-minute window. Thus reported average utilization can differ from the adjusted scaling calculation. Verify the resource metrics API, normally supplied by separately deployed Metrics Server.

   Source: `tasks/run-application/horizontal-pod-autoscale.md:98-121,129-218`.

7. **Replace default allowance with explicit communication rules.**

   Establish ingress and egress isolation, then allow approved callers to the API, API connections to the database’s required ports, and necessary DNS queries. Apply corresponding database ingress restrictions and inventory any additional dependencies.

   Isolation is directional: selecting a Pod for ingress does not automatically isolate egress. Policies are additive unions, so a permissive policy can reopen traffic; a deny baseline does not override another allowance. Pod-to-Pod communication requires both source egress and destination ingress permission. Replies to allowed connections are implicitly permitted, and ingress isolation retains the documented node-traffic exception. A NetworkPolicy-capable CNI/controller is a prerequisite; resource creation alone has no effect without enforcement.

   Sources: `concepts/services-networking/network-policies.md:45-81`; `concepts/security/multi-tenancy.md:208-234`.

8. **Reject base64 Secrets in Git as a confidentiality measure.**

   Base64 represents data; it does not make credentials secret. The documentation demonstrates decoding registry credentials and explicitly calls them obscured rather than secret. Recommendation: keep usable credentials out of Git and deliver them through a controlled secret-management process.

   Kubernetes Secrets are stored unencrypted in etcd by default. Enable encryption at rest, restrict Secret access with least-privilege RBAC, and expose credentials only to necessary containers. Also constrain Pod and Deployment creation: anyone authorized to create Pods in a namespace can use that permission to read its Secrets. Restricting direct Secret reads alone is insufficient. Encryption in etcd does not protect a credential copy committed elsewhere.

   Source: `concepts/configuration/secret.md:20-53,242-307,453-457`.

9. **Separate PV reclamation from StatefulSet PVC retention.**

   Dynamically provisioned PVs inherit their StorageClass reclaim policy at creation; the default is `Delete`. Changing the class is not a retroactive change to existing PVs: edit or patch those PVs individually.

   After PVC deletion, `Retain` leaves the PV released with data requiring manual reclamation. For supporting plugins, `Delete` removes both the PV and external storage asset. StatefulSet deletion or downscaling normally retains template-created PVCs. Optional `persistentVolumeClaimRetentionPolicy` can delete them via `whenDeleted` or `whenScaled`; the conceptual documentation requires `StatefulSetAutoDeletePVC` enabled on both API server and controller manager. Verify that prerequisite. Recommend retaining database PVCs and explicitly reviewing each PV’s policy.

   Sources: `concepts/storage/storage-classes.md:128-135`; `concepts/storage/persistent-volumes.md:187-210`; `concepts/workloads/controllers/statefulset.md:387-426`.

10. **Roll out through ordered validation gates.**

   First, remove credential exposure, verify encryption/RBAC, and test enforced network allowances and denials. Second, confirm database retention and recovery procedures. Third, measure startup, resource consumption, shutdown, and request duration; configure probes and grace accordingly. Fourth, deploy compatible rollout and topology settings with adequate spare capacity. Finally, exercise drain, zone loss, missing metrics, database interruption, and long-request termination before expanding traffic.

   At least four limits remain unproven: application drain completion; surviving-zone capacity and replacement timing; CPU utilization’s usefulness as a demand signal; and database durability, failover, and restore success. These documents describe controller mechanisms, not end-to-end application guarantees.

   Validation basis: `concepts/services-networking/network-policies.md:45-81`; `concepts/storage/persistent-volumes.md:187-210`; `concepts/workloads/pods/pod-lifecycle.md:584-645`; `tasks/run-application/horizontal-pod-autoscale.md:129-218`.