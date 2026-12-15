**Decision: revise before production approval.** The proposed settings do not collectively guarantee five serving replicas, completed requests, or durable database data. Recommendations below are configuration choices; documented controller behavior is distinguished from application and cluster validation.

All citations identify local files beneath `C:\Users\miikame\AppData\Local\Temp\doktimoi-bench-3-doktimoi-8ZEvFA\docs`, followed by source line ranges.

1. **PDB protection depends on the disruption.**

   **Node failure:** no guarantee. Involuntary disruptions cannot be prevented by a PDB, although they consume its budget. **Node drain:** an eviction-based drain respects the budget, rejecting and retrying evictions that would violate it. With six healthy matching replicas, `minAvailable: 5` permits one such eviction; it cannot prevent simultaneous failures or direct deletions. **Deployment rollout:** the Deployment is not constrained by the PDB, so `maxUnavailable: 2` permits availability to fall to four.

   Recommend `maxUnavailable: 1`, `maxSurge: 1`, with capacity for the surge and accurate readiness checks. This aligns planned rollout unavailability with five available replicas at a desired count of six; it is not a failure guarantee.  
   Sources: `concepts/workloads/pods/disruptions.md:92-145`; `concepts/workloads/controllers/deployment.md:1191-1199,1203-1211`.

2. **Spread replicas deliberately, with an explicit outage tradeoff.**

   Recommend an API-specific selector, a zone-label `topologyKey`, and `maxSkew: 1`, targeting two replicas per zone. The key groups nodes sharing its label value into a domain. Under `DoNotSchedule`, skew limits the target domain’s matching Pod count relative to the global minimum; violating placements remain pending. `ScheduleAnyway` prefers reduced skew but permits imbalance.

   A zone outage does not have one guaranteed scheduling outcome: eligibility, remaining nodes, and capacity matter. With optional `minDomains: 3`, fewer than three eligible domains makes the global minimum zero, potentially blocking replacement placement. This option requires `DoNotSchedule`; its older feature-gate restriction predates v1.30. Prefer omitting it if recovery into surviving zones takes priority. Existing Pods are not automatically rebalanced after removals. Losing two of six replicas leaves four—an arithmetic limit, irrespective of the PDB.  
   Source: `concepts/scheduling-eviction/topology-spread-constraints.md:78-140,607-623`.

3. **Separate startup, readiness, and liveness.**

   Configure a startup probe with `failureThreshold × periodSeconds` covering measured worst-case startup. It suppresses both other probes until success; their initial-delay clocks then begin. Readiness should represent ability to serve API requests, including required database access where appropriate. Failure removes the Pod from matching Service endpoints without restarting its container.

   Liveness should detect conditions requiring restart, such as a deadlock; making transient database failure fatal is a design choice to avoid unless justified. Repeated startup or liveness failures trigger container termination and restart according to restart policy. Thresholds, timeouts, and health-check semantics require testing.  
   Sources: `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347,398-429`; `concepts/workloads/pods/pod-lifecycle.md:476-500`.

4. **Thirty seconds is a shutdown allowance, not a completion guarantee.**

   Graceful termination begins with the grace deadline already established. The kubelet runs `preStop` before sending TERM to container process 1; the hook consumes that same allowance. An overrunning hook can receive a one-off two-second extension. Remaining processes receive SIGKILL when grace expires.

   Endpoint updates proceed alongside shutdown. Terminating endpoints remain temporarily represented with `ready: false`, excluding regular traffic; `serving` supports consumers implementing draining. This does not establish that every existing request completes. Measure hook duration, application shutdown, long requests, and traffic-draining behavior, then configure sufficient grace and signal handling.  
   Source: `concepts/workloads/pods/pod-lifecycle.md:584-610,612-645`.

5. **Resource requests and limits serve different purposes.**

   CPU requests inform scheduling and provide the denominator for utilization-based HPA; they are not usage ceilings. Containers can exceed requests when resources permit. CPU limits impose throttling, potentially affecting latency. Memory limits are enforced reactively through OOM kills, rather than CPU-style throttling; exceeding a limit need not produce an immediate kill.

   Set realistic requests for every relevant container. If some containers lack CPU requests, Pod CPU utilization is undefined and HPA takes no action for that metric. Inspect admitted specifications: absent other defaulting, specifying a limit without a request causes Kubernetes to copy the limit into the request.  
   Sources: `concepts/configuration/manage-resources-containers.md:15-25,29-67`; `tasks/run-application/horizontal-pod-autoscale.md:99-105,257-270`.

6. **HPA deliberately moderates the raw ratio.**

   The basic calculation rounds up current replicas multiplied by current/target utilization, but readiness, missing data, tolerance, and stabilization modify it. Missing metrics are conservatively assumed at 100% of target for downscaling and 0% for upscaling. Not-yet-ready Pods can also be treated as consuming 0% when evaluating scale-up, damping expansion.

   CPU readiness handling uses configurable defaults of 30 seconds for initial readiness delay and five minutes for initialization. If recalculation reverses direction or falls within tolerance, scaling stops. Default downscale stabilization chooses the highest recommendation within five minutes. Reported utilization excludes these conservative adjustments, so dashboard arithmetic may differ from actual scaling.  
   Source: `tasks/run-application/horizontal-pod-autoscale.md:129-202,204-218`.

7. **Replace default allowance with enforced, tested least privilege.**

   Establish default-deny ingress and egress, then allow approved callers to the API, API connections to the database’s required ports, and necessary DNS queries. Apply database ingress restrictions as well. Ingress and egress isolation are independent: a Pod-to-Pod connection needs permission at both ends; allowed connection replies are implicitly permitted.

   Policies are additive unions, so an existing broad allow cannot be overridden by adding a restrictive policy. Remove conflicting broad allowances. Crucially, a network plugin implementing NetworkPolicy is a prerequisite; merely creating objects has no effect otherwise. Test DNS and application paths against the actual plugin.  
   Sources: `concepts/services-networking/network-policies.md:45-81`; `concepts/security/multi-tenancy.md:210-234`.

8. **Base64 does not protect Secrets in Git.**

   Reject this proposal. Base64 is a representation: the documentation demonstrates decoding credentials and explicitly describes encoded authentication data as obscured, not secret. API-server encryption at rest protects a different storage location; it does not protect repository copies.

   Enable encryption at rest for Secrets, which otherwise reside unencrypted in etcd. Apply least-privilege RBAC and expose Secrets only to containers needing them. Restrict `get`, `list`, and `watch`: all can reveal contents. Permission to create Pods—or indirectly Deployments—in a namespace also enables reading its Secrets through workloads.  
   Sources: `concepts/configuration/secret.md:25-53,242-307,450-463`; `concepts/security/rbac-good-practices.md:95-98`.

9. **PVC retention and PV reclamation are separate decisions.**

   Dynamically provisioned PVs inherit their StorageClass’s reclaim policy; the default is `Delete`. Changing the class is not a retroactive repair: inspect and edit existing PVs individually. `Retain` leaves a released PV and its data for manual reclamation after PVC deletion. Supported `Delete` implementations remove both the PV and external storage asset. Active-use protection can postpone PVC deletion.

   StatefulSet deletion or scale-down retains template-created PVCs by default. Optional `whenDeleted` and `whenScaled` deletion policies change that behavior; the conceptual documentation requires `StatefulSetAutoDeletePVC` enabled on both API server and controller manager. Subsequent PVC deletion invokes the separate PV reclaim policy. Recommend retention until recovery procedures are proven.  
   Sources: `concepts/storage/storage-classes.md:128-135`; `concepts/storage/persistent-volumes.md:129-136,185-210`; `concepts/workloads/controllers/statefulset.md:389-436`.

10. **Use staged approval gates.**

   First, remove repository credentials, verify encryption/RBAC, and audit existing PV reclaim policies before destructive lifecycle testing. Second, deploy and test least-privilege networking. Third, validate probes, shutdown behavior, and measured resource requests; verify the metrics API prerequisite—Metrics Server normally needs separate installation. Fourth, test the revised rollout and eviction-based drain under load, then simulate zone loss and HPA transitions.

   Approval must depend on application and cluster evidence for at least: longest-request completion, startup and readiness accuracy, surviving-zone capacity, actual CNI enforcement, and database failover and restore behavior. These documents do not establish those outcomes for this deployment. Also verify the HPA minimum preserves the chosen six-replica operating baseline.  
   Sources: `tasks/run-application/horizontal-pod-autoscale.md:110-121,167-218`; `concepts/workloads/pods/disruptions.md:92-145`; `concepts/workloads/pods/pod-lifecycle.md:584-645`; `concepts/services-networking/network-policies.md:45-81`.