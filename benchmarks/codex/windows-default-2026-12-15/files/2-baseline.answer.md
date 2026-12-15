**Decision: revise before production approval.** The proposed settings do not establish five available replicas through failures, uninterrupted long requests, protected credentials, or database recovery. Recommendations below are configuration choices; documented behavior and prerequisites are identified separately. Citations reference the supplied local corpus.

1. **PDB protection depends on the disruption.**

   **Node failure:** no five-replica guarantee. Involuntary disruptions cannot be prevented by a PDB, although unavailable Pods count against it. **Node drain:** an Eviction API–respecting drain observes the budget, rejecting and retrying evictions that would violate it. This requires matching selectors and compliant maintenance tooling; direct deletion bypasses that protection. **Rolling update:** Deployment controllers are not constrained by PDBs, although rollout unavailability counts against the budget.

   With six desired replicas, `maxUnavailable: 2` permits rollout availability to fall to four. Recommend `maxUnavailable: 1`, `maxSurge: 1`, with capacity for the surge. This aligns rollout-controlled availability with five, without guaranteeing protection against simultaneous failures.

   Sources: `docs/concepts/workloads/pods/disruptions.md:99–145`; `docs/concepts/workloads/controllers/deployment.md:1183–1211`.

2. **Spread explicitly, and choose the outage tradeoff.**

   Use a selector matching the API replicas, `topologyKey: topology.kubernetes.io/zone`, and `maxSkew: 1`; aim for two replicas per zone. `topologyKey` identifies node-label domains. With `DoNotSchedule`, skew limits the target domain’s matching-Pod count relative to the global minimum. `ScheduleAnyway` instead prefers placements reducing skew without enforcing that bound.

   Recommend hard spreading during normal operation only after testing replacement scheduling during zone loss. With `minDomains: 3`, fewer than three eligible domains makes the global minimum zero, potentially blocking replacements in surviving zones. Eligibility depends on affinity and taint policies; an unavailable zone does not automatically disappear from calculations. Soft spreading favors scheduling flexibility but cannot guarantee balance. Neither policy preserves five replicas immediately after losing two.

   Sources: `docs/concepts/scheduling-eviction/topology-spread-constraints.md:82–128,167–189,605–619`.

3. **Separate startup, traffic eligibility, and restart decisions.**

   Configure a startup probe with `failureThreshold × periodSeconds` covering measured worst-case startup. Liveness and readiness probes—and their initial delays—begin only after startup succeeds. Use readiness to indicate whether this instance can serve requests, including required database functionality; use liveness for failures a restart can resolve. These endpoint semantics require application design.

   Failed readiness marks the Pod unready and removes it from matching Service endpoints; it does not restart the container or establish that existing requests finish. Startup or liveness failure reaching its threshold triggers container termination/restart, subject to restart policy.

   Sources: `docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:334–346,398–422`; `docs/concepts/workloads/pods/pod-lifecycle.md:479–497`.

4. **Thirty seconds is a shutdown budget, not a completion guarantee.**

   The grace-period deadline is recorded before local shutdown begins. The kubelet runs `preStop`, then requests TERM delivery to the container’s main process; the hook consumes the same grace period. A still-running hook can receive a one-off two-second extension. Remaining processes receive `SIGKILL` when shutdown time expires.

   Endpoint updates happen concurrently: terminating endpoints are not immediately removed from EndpointSlices, but have `ready: false` for regular traffic; `serving` supports draining decisions. This is not a documented instantaneous traffic cutoff. Configure application draining and a grace period covering hook time, long requests, and cleanup, then validate actual routing and shutdown behavior.

   Source: `docs/concepts/workloads/pods/pod-lifecycle.md:581–639`.

5. **Resource settings must support both scheduling and autoscaling.**

   CPU requests inform scheduling and provide the denominator for utilization-based HPA; they are not usage ceilings. Containers can exceed requests when resources permit. CPU limits enforce throttling, potentially slowing startup and requests. Memory limits use reactive OOM enforcement: exceeding a limit can cause termination, rather than CPU-style throttling, and enforcement is not necessarily immediate.

   Set explicit, measured CPU requests for every relevant container. If relevant requests remain missing, Pod CPU utilization is undefined and HPA takes no action for that metric. A configured limit can become the request when no request or admission default exists, so inspect effective specifications.

   Sources: `docs/concepts/configuration/manage-resources-containers.md:18–66`; `docs/tasks/run-application/horizontal-pod-autoscale.md:89–102`.

6. **HPA deliberately moderates the raw ratio.**

   The baseline calculation rounds up current replicas multiplied by current/target metrics. Missing metrics are initially set aside, then conservatively treated as 100% of target for downscaling or 0% for upscaling. CPU metrics for not-yet-ready Pods are also set aside; when considering scale-up, those Pods are assumed to consume 0%, damping expansion.

   Readiness classification uses configurable defaults of 30 seconds for initial readiness delay and five minutes for CPU initialization. Recalculation suppresses scaling if direction reverses or falls within tolerance, default 10%. Downscaling selects the highest recommendation within the default five-minute stabilization window. Consequently, displayed utilization and raw arithmetic need not predict actual scaling.

   Source: `docs/tasks/run-application/horizontal-pod-autoscale.md:132–218`.

7. **Replace default allow with tested directional isolation.**

   Establish default-deny ingress and egress, then allow approved callers to the API port, API egress to the database port, and database ingress from API Pods. Add only required operational dependencies. Explicitly permit DNS to the actual cluster resolver, including its required UDP/TCP paths; the documented DNS Service example exposes both on port 53.

   Ingress and egress isolation are independent. Policies combine additively: a broad allow elsewhere remains effective. Both source egress and destination ingress must permit a connection; replies are implicitly allowed. Supporting CNI enforcement is a prerequisite—creating policy objects without an implementing controller has no effect.

   Sources: `docs/concepts/services-networking/network-policies.md:45–81,210–259`; `docs/tasks/administer-cluster/dns-debugging-resolution.md:159–169`.

8. **Base64 Secrets in Git are not protected credentials.**

   Reject this proposal. Base64 is reversible representation: the documentation explicitly describes encoded authentication data as “obscured but not secret.” Keep usable credentials out of Git and provide them through a controlled delivery mechanism.

   Kubernetes Secrets are stored unencrypted in etcd by default. Enable encryption at rest, configure least-privilege RBAC, and restrict Secret exposure to required containers. Encryption at rest does not protect repository copies or override authorized API access. Restrict workload creation too: permission to create Pods in a namespace—including indirectly through Deployments—allows reading that namespace’s Secrets.

   Source: `docs/concepts/configuration/secret.md:35–48,286–306,455–456`.

9. **StorageClass policy does not retroactively protect existing PVs.**

   Dynamically provisioned PVs inherit their StorageClass reclaim policy, defaulting to `Delete`. Changing the class is not a retrofit: inspect and edit existing PV reclaim policies individually. The documentation directs administrators to patch already-created PVs when different behavior is required; it does not establish that an in-place StorageClass change is accepted.

   On PVC deletion, `Retain` leaves the PV and data for manual reclamation. Supported `Delete` implementations remove both PV and backing storage. StatefulSet deletion/scaling is separate: PVC retention defaults to `Retain`; explicit `whenDeleted`/`whenScaled: Delete` can delete affected template PVCs after Pods terminate, subject to the documented feature prerequisite. Recommend retention for database data pending recovery-policy approval.

   Sources: `docs/concepts/storage/storage-classes.md:126–135`; `docs/concepts/storage/persistent-volumes.md:178–210`; `docs/concepts/workloads/controllers/statefulset.md:391–423`.

10. **Prioritize validation before expanding rollout.**

   - **First:** remove repository credentials, verify encryption/RBAC, and audit existing database PV reclaim policies. Test recovery using disposable storage before approving deletion behavior.
   - **Second:** implement probes, measured resources, and application draining; test slow startup, database outages, and longest requests during termination.
   - **Third:** verify CNI enforcement and DNS/database connectivity, including denied paths.
   - **Fourth:** validate zone placement, surge capacity, compliant drains, rolling updates, and zone-loss replacement scheduling. Set HPA `minReplicas: 6` if six is the intended baseline; verify the resource metrics API.
   - **Finally:** exercise scale-up/down under missing metrics and slow readiness before gradual production expansion.

   Unproven limits include shutdown completion time, surviving-zone capacity, application/database throughput, and database recovery or durability. API fields do not establish these outcomes.

   Sources: `docs/concepts/workloads/pods/pod-lifecycle.md:591–639`; `docs/concepts/services-networking/network-policies.md:45–81`; `docs/concepts/storage/persistent-volumes.md:178–210`; `docs/tasks/run-application/horizontal-pod-autoscale.md:113–116,183–218`; `docs/reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:86–88`.