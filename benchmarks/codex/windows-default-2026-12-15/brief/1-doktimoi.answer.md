**Decision: revise before production approval.** The proposed settings do not establish five-replica availability, completion of long requests, or database durability. Recommendations below are configuration choices; documented behavior and prerequisites are identified separately.

All source paths below are relative to `C:\Users\miikame\AppData\Local\Temp\doktimoi-bench-1-doktimoi-aymrck\docs`; citations include original source line ranges.

1. **PDB and rolling updates.** `minAvailable: 5` cannot prevent involuntary node-failure losses; those losses nevertheless consume the disruption budget. During a drain using the Eviction API, it prevents an eviction that would leave fewer than five available selected Pods. Draining may therefore block; direct deletion bypasses this protection. Deployment rolling updates are not constrained by PDBs, although unavailable rollout Pods count against the budget. These are three distinct behaviors, not an availability guarantee.  
   Sources: `concepts/workloads/pods/disruptions.md:92–136`; `reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:70–72`.

   Replace `maxUnavailable: 2`, which permits four available replicas at desired count six, with `maxUnavailable: 1, maxSurge: 1`; consider zero unavailable for additional rollout protection. Reserve surge capacity and maintain desired replicas at least six through HPA configuration. Concurrent failures remain outside that rollout protection.  
   Source: `concepts/workloads/controllers/deployment.md:1185–1211`.

2. **Zone placement.** Configure an application-matching selector, `topologyKey: topology.kubernetes.io/zone`, and `maxSkew: 1`. The topology key groups identically labelled nodes into domains. With `DoNotSchedule`, skew limits the difference between the target domain’s matching-Pod count and the global minimum. `ScheduleAnyway` instead prefers reduced skew without enforcing that bound. Recommend hard spreading when balanced placement takes priority, with an explicit outage-capacity plan.  
   Sources: `concepts/scheduling-eviction/topology-spread-constraints.md:78–128,206–211`.

   Balanced placement gives two replicas per zone; losing one leaves four—an arithmetic consequence, not something a PDB repairs immediately. Replacement scheduling depends on remaining capacity and eligible domains. With `minDomains: 3`, fewer than three eligible domains makes the global minimum zero, potentially blocking replacements. Without it, the default is one. Taints and affinity affect eligibility; disappearing domains and Pod removals do not guarantee automatic rebalancing.  
   Source: `concepts/scheduling-eviction/topology-spread-constraints.md:95–126,167–194,607–623`.

3. **Probes for slow startup.** Use a startup probe whose `failureThreshold × periodSeconds` covers measured worst-case startup. Readiness and liveness probes begin only after startup succeeds. Exhausting startup failures kills the container, subject to its restart policy. Readiness should test ability to serve requests; failure removes the Pod from Service backends without itself restarting it. Liveness should detect unrecoverable local failure, such as deadlock, and trigger restart after its configured failure threshold. Avoid making a temporary database outage a liveness failure: this recommendation follows the documented distinction between temporary inability to serve and unrecoverable failure.  
   Source: `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:15–48,311–368`.

4. **Termination and long requests.** The grace-period clock starts **before** `preStop`; the hook consumes that budget. After the hook, the runtime normally sends SIGTERM to container process 1; image stop-signal settings can alter that signal. A still-running hook can receive a one-off two-second extension. Remaining processes receive SIGKILL when grace expires.  
   Sources: `reference/kubernetes-api/workload-resources/pod-v1.md:1008`; `concepts/workloads/pods/pod-lifecycle.md:559–610,636–645`.

   Endpoint updates happen concurrently with shutdown. Terminating endpoints remain temporarily in EndpointSlices but have `ready: false`; drain-aware consumers can inspect `serving`. Thirty seconds is a default, not a guarantee of request completion. Measure request duration, hook time, endpoint propagation, and application shutdown; configure sufficient grace and implement connection draining.  
   Source: `concepts/workloads/pods/pod-lifecycle.md:612–639`.

5. **Resource requests and limits.** CPU requests influence scheduling and provide the denominator for utilization-based HPA; they are not consumption ceilings. Containers may exceed requests when resources permit. CPU limits enforce throttling. Memory limits instead cause reactive OOM enforcement: exceeding a limit need not produce an immediate kill. Set requests from measurements and assess whether CPU throttling worsens long-request latency.  
   Source: `concepts/configuration/manage-resources-containers.md:27–65,232–241`.

   If relevant CPU requests are missing from some containers, Pod CPU utilization is undefined and HPA takes no action for that metric. Inspect admitted Pods: a specified limit can become the request when no request or admission default exists.  
   Sources: `tasks/run-application/horizontal-pod-autoscale.md:89–105`; `concepts/configuration/manage-resources-containers.md:62–65`.

6. **HPA interpretation.** HPA starts from a rounded-up replica calculation using current versus target utilization, but filters failed/deleting Pods and sets aside missing metrics and certain not-yet-ready CPU samples. Missing metrics are conservatively assumed at 100% of target for downscaling and 0% for upscaling. Not-yet-ready Pods are also assumed at 0% when considering scale-up. These adjustments dampen scaling; direction reversal or falling within tolerance cancels the action. Reported utilization excludes these adjustments.  
   Source: `tasks/run-application/horizontal-pod-autoscale.md:129–202`.

   The default downscale stabilization window is five minutes, selecting the highest recommendation within the window. Thus the raw ratio is not a promised replica count or response time. Validate metrics availability and startup behavior under load.  
   Source: `tasks/run-application/horizontal-pod-autoscale.md:204–218`.

7. **Least-privilege networking.** Establish default-deny ingress and egress, then allow approved callers to the API port, API traffic to the database port, and required DNS access. Select namespaces and Pods deliberately. Ingress and egress isolation are independent; policies combine additively as a union, so an existing broad allow cannot be overridden by adding a deny policy. Both source egress and destination ingress must permit a connection; replies to permitted connections are implicitly allowed. Node-originated ingress has a documented exception.  
   Source: `concepts/services-networking/network-policies.md:51–81`.

   A NetworkPolicy-capable networking implementation is a prerequisite: creating objects alone has no effect without enforcement. Validate DNS destinations and allowed/denied connections on the actual CNI.  
   Sources: `concepts/services-networking/network-policies.md:45–49`; `concepts/security/multi-tenancy.md:210–234`.

8. **Secrets.** Reject base64-only protection in Git. Encoding obscures content but does not make it secret; repository readers can recover credentials. Enable Secret encryption at rest, restrict Secret access with least-privilege RBAC, and expose credentials only to necessary containers. Kubernetes Secrets are stored unencrypted in etcd by default. At-rest encryption does not protect repository copies.  
   Sources: `concepts/configuration/secret.md:305–307,35–47`.

   Restrict workload creation as well as direct Secret reads: permission to create Pods in a namespace—including indirectly through Deployments—allows access to that namespace’s Secrets. Review who can deploy the API, not merely who can retrieve Secret objects.  
   Source: `concepts/configuration/secret.md:35–47`.

9. **Storage lifecycle.** A StorageClass reclaim policy is inherited when dynamically provisioning a PV; changing the class is not a retroactive migration of existing PV policies. Inspect and explicitly patch existing PVs. `Retain` leaves a released PV and underlying data requiring manual reclamation. Supported `Delete` behavior removes both the PV and external storage asset; dynamically provisioned storage defaults to Delete unless configured otherwise.  
   Sources: `concepts/storage/storage-classes.md:34–37,128–135`; `concepts/storage/persistent-volumes.md:185–210`.

   PVC deletion differs from StatefulSet deletion or scaling: StatefulSet PVCs default to retention. Optional `whenDeleted` and `whenScaled` policies can delete affected claims; the conceptual documentation specifies the `StatefulSetAutoDeletePVC` feature prerequisite. Those claim deletions then engage PV reclaim behavior. Dynamic provisioning also requires a configured StorageClass and provisioning prerequisites; it does not establish database backup or recovery guarantees.  
   Sources: `concepts/workloads/controllers/statefulset.md:389–423`; `concepts/storage/persistent-volumes.md:75–91,178–183`.

10. **Prioritized rollout and validation checklist.** First, remove base64-only repository credentials, verify encryption/RBAC, and confirm CNI enforcement. Second, inspect existing PV policies, choose retention deliberately, and demonstrate database restoration. Third, establish measured requests, startup/readiness/liveness checks, and shutdown budgets. Finally, deploy compatible rollout and topology settings, then exercise drain, zone loss, missing metrics, and long-request termination before broad release.  
    Sources: `concepts/configuration/secret.md:35–47`; `concepts/services-networking/network-policies.md:45–81`; `concepts/storage/persistent-volumes.md:185–210`; `concepts/workloads/controllers/deployment.md:1191–1211`.

    Release gates must include application request completion, truthful probe behavior, spare capacity during zone loss and surge, HPA responsiveness, and database recovery correctness. These documents describe mechanisms; they do not establish those application or cluster outcomes. In particular, six replicas cannot preserve five immediately after losing a zone containing two replicas.  
    Sources: `concepts/workloads/pods/pod-lifecycle.md:612–639`; `concepts/scheduling-eviction/topology-spread-constraints.md:95–126`; `tasks/run-application/horizontal-pod-autoscale.md:167–218`.