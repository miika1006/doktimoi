**Decision: revise before production approval.** The proposed settings do not establish five-replica availability, completed long requests, or database recoverability. Recommendations below are configuration choices; documented mechanisms and remaining validation requirements are distinguished explicitly. All source paths are relative to the supplied `docs` directory; citations include source line ranges.

1. **The PDB does not guarantee five available replicas in all three cases.** Node failure is involuntary: PDBs cannot prevent it, although unavailable Pods consume the budget. During a drain using the Eviction API, `minAvailable: 5` permits one healthy eviction from six healthy replicas; subsequent evictions can block pending recovery. Direct deletion bypasses that protection. Deployment rolling updates are not constrained by PDBs, so `maxUnavailable: 2` permits rollout availability to fall to four. Recommend `maxUnavailable: 0`, `maxSurge: 1`, with spare scheduling capacity; `maxUnavailable: 1` is also compatible with a five-replica rollout floor at six desired replicas. Neither protects against simultaneous failures. Keep HPA’s minimum at six if that baseline is required.

   Sources: `concepts/workloads/pods/disruptions.md:99–136`; `concepts/workloads/controllers/deployment.md:1185–1211`.

2. **Spread across zones, but explicitly choose outage behavior.** Use an application label selector, `topologyKey: topology.kubernetes.io/zone`, and `maxSkew: 1`, aiming for two replicas per zone. The topology key groups nodes by label value. With `DoNotSchedule`, skew limits the target domain’s matching-Pod count relative to the global minimum; violating placements remain pending. `ScheduleAnyway` merely prefers placements reducing skew.

   Recommend strict spreading initially, then validate failover. An unavailable zone’s effect depends on domain eligibility and remaining capacity. With `minDomains: 3`, fewer than three eligible domains makes the global minimum zero, potentially blocking replacements in surviving zones. Omitting it defaults to one. Soft spreading favors scheduling flexibility but sacrifices a hard balance constraint. Pod removal can also leave imbalance; spread constraints do not continuously rebalance.

   Sources: `concepts/scheduling-eviction/topology-spread-constraints.md:82–130,605–619`.

3. **Separate startup, readiness, and recoverable failure detection.** Configure a startup probe with `failureThreshold × periodSeconds` covering measured worst-case startup. Readiness should test ability to serve requests, including required database connectivity where appropriate. Liveness should detect an unrecoverable application condition, such as deadlock; avoid treating every database interruption as a reason to restart.

   Readiness failure removes the Pod from matching Service endpoints; it does not itself restart the container or guarantee completion of existing requests. Startup and liveness failures reaching their configured thresholds trigger termination and restart according to restart policy. Readiness and liveness probes begin only after startup succeeds. Probe endpoints and thresholds require application testing.

   Sources: `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:13–46,311–318`; `concepts/workloads/pods/pod-lifecycle.md:479–497,521–526`.

4. **Thirty seconds is a timeout, not a request-completion guarantee.** The grace-period countdown starts **before** `preStop`; the hook consumes that same budget. After the hook, the runtime normally sends SIGTERM to the container’s main process. A still-running hook can receive a one-off two-second extension; remaining processes receive SIGKILL when termination time expires.

   Endpoint updates happen concurrently with shutdown. Terminating endpoints remain temporarily in EndpointSlices with `ready: false`; consumers needing draining information can inspect `serving`. These mechanisms do not prove immediate traffic convergence or successful draining. Implement shutdown handling and choose a grace period covering measured hook duration and outstanding requests.

   Sources: `reference/kubernetes-api/workload-resources/pod-v1.md:1006–1008`; `concepts/workloads/pods/pod-lifecycle.md:591–639`.

5. **Size requests and limits separately.** CPU requests inform scheduling and provide relative CPU weighting under contention; they are also the denominator for utilization-based HPA. CPU limits constrain CPU time through throttling. Memory limits use reactive OOM enforcement: exceeding a limit can result in termination, rather than CPU-style throttling, and enforcement need not be immediate.

   Set explicit CPU requests for every relevant container. If some containers lack them, Pod CPU utilization is undefined and HPA takes no action for that metric. Inspect admitted Pods: when a limit exists without a request or admission default, Kubernetes copies the limit into the request. Load-test values rather than equating requests with peak demand.

   Sources: `concepts/configuration/manage-resources-containers.md:18–66,252–265`; `tasks/run-application/horizontal-pod-autoscale.md:89–102`.

6. **Expect conservative HPA decisions, not literal ratio scaling.** The starting calculation is the ceiling of current replicas multiplied by current/desired metric value. Missing metrics are subsequently assumed at 100% of target during downscale and 0% during upscale, dampening changes. For CPU, not-yet-ready Pods and metrics preceding readiness are set aside; not-yet-ready Pods are assumed at 0% when considering upscale.

   A recalculation reversing direction or entering tolerance produces no scaling. Default tolerance is 10%; readiness-handling defaults include a 30-second initial delay and five-minute CPU initialization period. Downscale stabilization selects the highest recommendation within the default five-minute window. Reported utilization excludes these conservative adjustments, explaining apparent discrepancies.

   Source: `tasks/run-application/horizontal-pod-autoscale.md:129–218`.

7. **Replace default allow with tested, explicit communication rules.** Establish default-deny ingress and egress, then allow approved callers to the API port, API egress to the database port, matching database ingress, and DNS queries to the actual cluster resolver. Inventory additional necessary dependencies before enforcement.

   Ingress and egress isolation are independent and apply when a selecting policy specifies that direction. Policies are additive unions: an existing broad allow cannot be overridden by adding a deny policy. Both source egress and destination ingress must permit a Pod-to-Pod connection; reply traffic is implicitly allowed. A supporting CNI/network-policy implementation is a prerequisite—creating policy objects alone can have no effect.

   Sources: `concepts/services-networking/network-policies.md:47–81`; `concepts/security/multi-tenancy.md:215–223`.

8. **Reject base64-encoded Secrets in Git as protection.** Base64 obscures data; it does not make it secret. Remove credential values from ordinary version-controlled manifests and use a controlled delivery mechanism. Enable encryption at rest for Secrets: their default etcd storage is unencrypted. Existing stored Secrets must also be rewritten to receive newly configured encryption.

   Restrict Secret access through least-privilege RBAC and expose credentials only to necessary containers. Restrict workload creation too: permission to create Pods, including indirectly through Deployments, permits access to Secrets in that namespace. Encryption at rest does not establish protection for copies committed to Git or prevent authorized API access.

   Sources: `concepts/configuration/secret.md:35–48,286–306`; `tasks/administer-cluster/encrypt-data.md:590–607`.

9. **StorageClass policy changes do not retrofit existing PVs.** Dynamically provisioned PVs inherit the class’s reclaim policy; inspect and explicitly patch existing PVs where necessary. The default is `Delete`. After PVC deletion, `Retain` leaves the PV and data for manual reclamation; the released PV is not immediately reusable. With supported plugins, `Delete` removes both the PV and backing storage.

   StatefulSet deletion/scaling is a separate trigger layer: its default PVC retention is `Retain`. Explicit `whenDeleted` or `whenScaled: Delete` can delete template-created PVCs after the affected Pods, subsequently invoking PV reclamation. The supplied documentation identifies the feature gate prerequisite. Recommend retaining database PVCs and PVs pending an approved recovery/deletion policy.

   Sources: `concepts/storage/storage-classes.md:126–135`; `concepts/storage/persistent-volumes.md:178–210`; `concepts/workloads/controllers/statefulset.md:391–423`.

10. **Prioritize validation before expanding rollout.** First secure credentials, verify encryption/RBAC, and confirm database retention and restoration procedures. Second verify policy enforcement, DNS, approved connections, and denied connections. Third configure probes, resources, spreading, and graceful shutdown; confirm surge capacity and a working metrics API. Finally canary the rollout, exercise drain and zone-loss scenarios, then test HPA under load, missing metrics, and slow startup.

    Production acceptance must establish at least these limits: actual startup bounds; long-request drain time and traffic convergence; surviving-zone capacity and scheduling; and database recovery, consistency, and storage accessibility. Dynamic provisioning does not establish these application guarantees. For topology-constrained storage, evaluate driver-supported `WaitForFirstConsumer` to avoid binding volumes without Pod scheduling context.

    Sources: `concepts/workloads/pods/pod-lifecycle.md:619–639`; `tasks/run-application/horizontal-pod-autoscale.md:114–116,183–218`; `concepts/storage/storage-classes.md:173–195`; `concepts/scheduling-eviction/topology-spread-constraints.md:605–619`.