**Decision: revise before production approval.** The proposed settings do not establish five-replica availability, completed long requests, confidential credentials, or database recoverability. The recommendations below distinguish documented behavior from configuration choices and validation requirements. Citations are relative to the supplied corpus root.

1. **PDB protection depends on the disruption.**

   **Node failure:** `minAvailable: 5` cannot prevent involuntary losses; unavailable Pods nevertheless consume the budget. **Node drain:** an Eviction API–based drain respects the budget and retries rejected evictions. Starting with six healthy replicas, it can evict one, then must wait for sufficient recovery. Direct deletion bypasses that protection. **Deployment rollout:** the controller is not constrained by the PDB, although rollout unavailability counts against it.

   Reject `maxUnavailable: 2`, which permits rollout availability to fall to four. Recommend `maxUnavailable: 0`, `maxSurge: 1`, with spare capacity; `maxUnavailable: 1` is compatible with a five-replica rollout floor at six desired replicas. Neither protects against concurrent failures.  
   Sources: `docs/concepts/workloads/pods/disruptions.md:99–145`; `docs/concepts/workloads/controllers/deployment.md:1183–1211`.

2. **Spread deliberately, with an explicit outage tradeoff.**

   Configure an API label selector, `topologyKey: topology.kubernetes.io/zone`, and `maxSkew: 1`. Labels define domains; with `DoNotSchedule`, skew limits the difference between the target domain’s matching-Pod count and the global minimum. This supports a 2/2/2 distribution when capacity and eligibility permit. `ScheduleAnyway` instead prefers reduced skew without enforcing it.

   Recommend strict spreading initially, but test outage behavior. With `minDomains: 3`, fewer than three eligible domains makes the global minimum zero, potentially blocking replacement Pods in surviving zones. Without it, the default is one; excluded domains can permit redistribution. Eligibility depends on affinity and taint policies, so an unavailable zone is not automatically excluded. A balanced zone loss immediately leaves four replicas. Removal also does not preserve balance.  
   Sources: `docs/concepts/scheduling-eviction/topology-spread-constraints.md:82–130,167–189,605–619`.

3. **Separate startup, readiness, and liveness.**

   Use a startup probe whose `failureThreshold × periodSeconds` covers measured worst-case initialization. Other probes remain disabled until startup succeeds; their initial-delay clocks then begin. Use readiness to represent ability to serve requests, including necessary database access. Use liveness for recoverable application failures such as deadlock; making database outages trigger restarts is an application decision, not a documented requirement.

   Threshold-level startup or liveness failure triggers container termination/restart under the restart policy. Readiness failure leaves the container running but marks it unready and removes its address from matching Service endpoints. This stops normal Service selection, not necessarily existing requests immediately.  
   Sources: `docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311–347,398–422`; `docs/concepts/workloads/pods/pod-lifecycle.md:479–497`.

4. **Thirty seconds is a deadline, not a completion guarantee.**

   The grace-period countdown starts **before** `preStop`. The hook therefore consumes shutdown time; afterward, the runtime normally sends SIGTERM to process 1. An overrunning hook can receive a one-off two-second extension. At expiry, remaining processes receive SIGKILL.

   Endpoint updates happen concurrently with shutdown. Terminating endpoints remain temporarily in EndpointSlices with `ready: false`; consumers can inspect `serving` for draining. This is not a serial guarantee that all traffic stops before application shutdown begins.

   Implement signal handling and request draining, then choose grace time from measured hook duration and request completion time. The documents cannot establish that this application finishes within 30 seconds.  
   Sources: `docs/reference/kubernetes-api/workload-resources/pod-v1.md:1008`; `docs/concepts/workloads/pods/pod-lifecycle.md:572–574,591–639`.

5. **Resource requests and limits have different purposes.**

   CPU requests inform scheduling and provide the denominator for utilization-based HPA; they are not usage ceilings. A container may exceed its request when resources permit. CPU limits enforce throttling, potentially slowing startup and requests. Memory limits use reactive OOM termination, rather than CPU-style throttling; exceeding a memory limit does not necessarily cause an immediate kill.

   Set explicit, measured CPU requests for every relevant container. If some lack requests, Pod CPU utilization is undefined and HPA takes no action for that metric. Inspect effective settings: absent another default, Kubernetes copies a specified limit into a missing request.  
   Sources: `docs/concepts/configuration/manage-resources-containers.md:18–53,64–66`; `docs/tasks/run-application/horizontal-pod-autoscale.md:89–102`.

6. **HPA deliberately moderates the raw ratio.**

   The starting calculation is `ceil(currentReplicas × currentMetricValue / desiredMetricValue)`, with default tolerance 0.1. Missing metrics are conservatively treated as 100% of target during downscale and 0% during upscale. Not-yet-ready Pods are set aside; when upscale would otherwise occur, they are assumed to consume 0%, damping expansion.

   If recalculation reverses direction or enters tolerance, no scaling occurs. CPU readiness handling uses default 30-second initial-readiness and five-minute initialization windows. Downscale stabilization chooses the highest recommendation within the default five-minute window. Consequently, displayed utilization and actual scaling can differ. A working resource metrics API—usually supplied by separately installed Metrics Server—is a prerequisite.  
   Sources: `docs/tasks/run-application/horizontal-pod-autoscale.md:114–118,132–218`.

7. **Adopt default-deny policies with explicit allowances.**

   Isolate ingress and egress independently, then allow approved callers to the API port, API egress to the database port, and database ingress from API Pods. Permit necessary DNS traffic to the actual cluster resolver; the documented DNS Service exposes UDP and TCP port 53. Discover its deployed addresses and labels rather than assuming them.

   Policies are additive unions: a broad allow policy defeats a narrower restriction. For Pod-to-Pod connections, source egress and destination ingress must both allow the connection; replies are implicitly permitted. NetworkPolicy-capable CNI enforcement is mandatory—creating objects alone has no effect. Validate permitted and prohibited paths.  
   Sources: `docs/concepts/services-networking/network-policies.md:47–81,210–262`; `docs/tasks/administer-cluster/dns-debugging-resolution.md:158–169`.

8. **Base64 is not Secret protection.**

   Reject base64-encoded credentials in Git: the documentation explicitly describes base64 data as obscured, not secret. Enable encryption at rest for Secrets, which otherwise default to unencrypted etcd storage, and apply least-privilege RBAC. Encryption of cluster storage does not protect repository copies.

   Restrict Secret access to required containers and restrict workload creation permissions. Someone authorized to create Pods in a namespace—including indirectly through Deployments—can read that namespace’s Secrets through a workload. Denying direct Secret reads alone is insufficient. These controls need verification against actual authorization and encryption configuration.  
   Sources: `docs/concepts/configuration/secret.md:35–48,284–306`.

9. **PV reclaim policy and StatefulSet retention are separate controls.**

   Dynamically provisioned PVs inherit their StorageClass reclaim policy, defaulting to `Delete`. Changing the class is not a retroactive change to existing PVs; edit or patch those PVs individually. After PVC deletion releases a volume, `Retain` preserves the PV and data for manual reclamation. With supporting plugins, `Delete` removes both PV and backing storage.

   StatefulSet deletion or scaling normally retains its claims. Optional `whenDeleted` and `whenScaled` retention policies can instead delete affected template-created PVCs, after which PV reclaim policy determines storage disposal. Verify feature availability. Recommend explicit retention choices for the database; retained storage alone does not establish recoverability.  
   Sources: `docs/concepts/storage/storage-classes.md:128–135`; `docs/concepts/storage/persistent-volumes.md:178–210`; `docs/concepts/workloads/controllers/statefulset.md:387–423`.

10. **Prioritize validation before rollout.**

   First, remove repository credentials, verify encryption/RBAC, and test network isolation. Second, inspect existing PV reclaim policies and database claim retention; validate backup restoration. For topology-constrained storage, assess driver-supported `WaitForFirstConsumer`, because immediate provisioning can produce unschedulable Pods.

   Third, measure startup, request duration, resource use, and graceful shutdown; configure probes, requests, grace time, and HPA accordingly. Set an HPA minimum consistent with the six-replica baseline. Finally, stage a surge rollout, drain, node loss, zone loss, missing-metrics scenario, and database outage.

   Approval requires application or cluster evidence for at least: request completion before termination, surviving-zone capacity and scheduling, database recovery, and CNI enforcement. API fields alone establish none of these outcomes.  
   Sources: `docs/concepts/storage/storage-classes.md:174–195`; `docs/concepts/workloads/pods/pod-lifecycle.md:619–639`; `docs/concepts/services-networking/network-policies.md:47–49`; `docs/tasks/run-application/horizontal-pod-autoscale.md:153–218`; sources in answers 1, 2, 8, and 9.