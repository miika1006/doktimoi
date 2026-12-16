**Decision: revise before production approval.** The proposed settings do not guarantee five available replicas, completion of long requests, confidentiality, or database recovery. The recommendations below are configuration choices; their effectiveness depends on the stated prerequisites and validation. All citations refer to the supplied local corpus, with inclusive source line ranges.

1. **PDB: distinguish failure, drain, and rollout.**  
   `minAvailable: 5` cannot prevent involuntary node failures; resulting unavailable Pods count against the budget. A node failure could therefore leave fewer than five available. During a drain that uses the Eviction API, the PDB restricts voluntary evictions: with six healthy replicas, one can be evicted, and further evictions can block pending recovery. Direct deletion bypasses this protection. Deployment rolling updates are not constrained by PDBs, although their unavailable Pods count against the budget.

   Proposed `maxUnavailable: 2` permits rollout availability to fall to four. Recommend `maxUnavailable: 0`, `maxSurge: 1`, with spare capacity for the surge; `maxUnavailable: 1` is compatible with a five-replica rollout floor at six desired replicas. Neither protects against concurrent failures.  
   Sources: `docs/concepts/workloads/pods/disruptions.md:99–136`; `docs/concepts/workloads/controllers/deployment.md:1183–1211`.

2. **Spread across zones, with an explicit failure tradeoff.**  
   Select the API’s Pods using `labelSelector`, use `topologyKey: topology.kubernetes.io/zone`, and target a 2/2/2 distribution. `topologyKey` identifies domains through node-label values. With `DoNotSchedule`, `maxSkew: 1` limits the difference between the target domain’s matching Pod count and the global minimum. Unsatisfiable Pods remain pending. `ScheduleAnyway` instead prefers reduced skew without enforcing that bound.

   Recommend hard spreading during normal operation, but explicitly decide whether degraded operation may relax it. If `minDomains: 3` is configured and only two eligible domains remain, the global minimum becomes zero, potentially blocking replacements in surviving zones. Eligibility depends on affinity and taint policies; an unavailable zone does not automatically disappear from calculations. Spreading also does not guarantee balance after deletions. Losing two replicas from 2/2/2 leaves four until recovery.  
   Source: `docs/concepts/scheduling-eviction/topology-spread-constraints.md:82–130,179–189,198–211,605–619`.

3. **Use separate startup, readiness, and liveness meanings.**  
   Configure a startup probe whose `failureThreshold × periodSeconds` covers measured worst-case startup. Until startup succeeds, other probes are disabled; their initial delays begin afterward. Readiness should indicate ability to serve useful requests, including required database access where appropriate. Liveness should detect an application fault worth restarting, rather than automatically treating every database outage as such.

   After the configured failure threshold, readiness failure marks the Pod unready without restarting it, and removes it from matching Service endpoints. Startup or liveness failure triggers container termination/restart under its restart policy. Endpoint removal is not a documented guarantee that existing requests immediately stop.  
   Sources: `docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311–347,398–422`; `docs/concepts/workloads/pods/pod-lifecycle.md:479–497`.

4. **Thirty seconds is a shutdown budget, not a completion guarantee.**  
   Deletion records the grace deadline; kubelet begins shutdown and runs `preStop`, if configured and grace is nonzero, before asking the runtime to send SIGTERM to container process 1. The hook consumes the existing grace period rather than earning a separate thirty seconds. An overrun hook can receive a small, one-off two-second extension. Remaining processes receive SIGKILL when grace expires.

   Endpoint processing happens concurrently with shutdown. Terminating EndpointSlice entries can remain present but have `ready: false`; `serving` supports draining-aware consumers. Configure application shutdown to drain existing work and size grace for hook execution plus measured request completion. The documents do not guarantee thirty seconds suffices or that endpoint propagation and application shutdown are synchronized.  
   Source: `docs/concepts/workloads/pods/pod-lifecycle.md:581–639`.

5. **Set resource requests and limits deliberately.**  
   CPU requests inform scheduling and provide the denominator for utilization-based HPA; they are not usage ceilings. Containers may exceed requests when resources permit. CPU limits enforce throttling. Memory limits instead result in reactive OOM enforcement: exceeding a limit may cause termination, rather than CPU-style throttling or necessarily immediate killing.

   Specify realistic CPU requests for every relevant container. If a Pod’s containers lack the relevant request, its CPU utilization is undefined and HPA cannot act on that metric. Inspect admitted configuration: absent requests can inherit limits when no admission default supplies them. Choose limits through workload measurements rather than assuming limits establish acceptable latency.  
   Sources: `docs/concepts/configuration/manage-resources-containers.md:18–53,64–66`; `docs/tasks/run-application/horizontal-pod-autoscale.md:89–102`.

6. **Expect conservative HPA decisions.**  
   The initial calculation is the ceiling of current replicas multiplied by current/desired metric value, with default tolerance 0.1. Missing metrics are initially set aside, then conservatively assumed at 100% of target for downscaling and 0% for upscaling. Not-yet-ready Pods also dampen prospective CPU scale-up through a zero-consumption assumption.

   Readiness classification uses configurable windows: default initial readiness delay is thirty seconds and CPU initialization period five minutes. Recalculation can cancel scaling if direction reverses or the ratio enters tolerance. Downscale stabilization defaults to five minutes and chooses the highest recommendation within that window. Consequently, displayed raw utilization and the raw ratio need not predict the actual replica change.  
   Source: `docs/tasks/run-application/horizontal-pod-autoscale.md:132–218`.

7. **Replace default allow with tested, explicit allowances.**  
   Apply namespace-wide default-deny ingress and egress, then allow intended API callers, API-to-database traffic on required ports, and necessary supporting services. Ingress and egress isolation are independent. Policies combine additively: a broad allow policy defeats narrower restrictions; policy order cannot override it. For Pod-to-Pod connections, source egress and destination ingress must both permit traffic. Allowed connection replies are implicit.

   Explicitly permit DNS to the actual cluster resolver; the documented DNS Service exposes UDP and TCP port 53. Verify resolver addressing and selectors locally. A NetworkPolicy-capable CNI implementation is a prerequisite: creating policy objects without enforcement has no effect.  
   Sources: `docs/concepts/services-networking/network-policies.md:45–81,210–262`; `docs/tasks/administer-cluster/dns-debugging-resolution.md:158–173`.

8. **Reject base64 Secrets in Git as protection.**  
   Base64 obscures content but does not make it secret. Remove live credentials from ordinary committed manifests and select a protected delivery mechanism. Enable Secret encryption at rest: Kubernetes otherwise stores Secrets unencrypted in etcd. Apply least-privilege RBAC and expose each Secret only to containers requiring it.

   Restrict workload creation as well as direct Secret reads. Permission to create Pods in a namespace—including indirectly through Deployments—can enable reading any Secret there. Thus, denying Secret `get` alone is insufficient. Encryption of cluster storage does not protect an independently exposed Git copy.  
   Source: `docs/concepts/configuration/secret.md:35–48,306,658–673`.

9. **Treat PV reclamation and StatefulSet retention separately.**  
   Changing a StorageClass policy does not retroactively change existing PV policies; inspect and patch existing PVs individually. Dynamically provisioned PVs inherit the class policy, defaulting to `Delete`. After PVC release, `Retain` preserves the PV and data for manual reclamation. With supporting plugins, `Delete` removes both PV and backing storage.

   StatefulSet deletion or scale-down normally retains template PVCs. Optional `persistentVolumeClaimRetentionPolicy` independently configures `whenDeleted` and `whenScaled`; `Delete` removes affected PVCs after their Pods, then PV reclamation applies. Verify the documented feature prerequisite. Recommend explicit retention for database data until recovery procedures are proven; retention is not evidence of recoverability.  
   Sources: `docs/concepts/storage/storage-classes.md:126–135`; `docs/concepts/storage/persistent-volumes.md:178–210`; `docs/concepts/workloads/controllers/statefulset.md:387–423`.

10. **Prioritize validation before rollout.**  
    First, secure credentials, verify encryption/RBAC, and audit existing PV reclaim policies. Second, deploy and test network isolation, including DNS and database connectivity. Third, establish resource requests, startup/readiness semantics, and measured shutdown budgets. Finally, test surge rollouts, Eviction-API drains, node/zone failures, and HPA transitions under representative load.

    Acceptance must establish application-specific startup bounds, long-request completion during shutdown, surviving-zone capacity, CNI enforcement, database recovery, and whether CPU tracks demand adequately. These documents describe mechanisms, not guarantees of those outcomes. Recheck replica distribution after autoscaling and verify retained storage through an actual restore exercise.

    Validation basis: `docs/concepts/workloads/pods/disruptions.md:107–136`; `docs/concepts/workloads/pods/pod-lifecycle.md:619–639`; `docs/concepts/scheduling-eviction/topology-spread-constraints.md:605–619`; `docs/concepts/services-networking/network-policies.md:45–49`; `docs/concepts/storage/persistent-volumes.md:185–210`.