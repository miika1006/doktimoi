**Decision: revise before production approval.** The proposed settings do not establish five-replica availability, completion of long requests, credential confidentiality, or database durability. Recommendations below are configuration choices; guarantees and prerequisites are identified separately. All citations are local paths relative to `C:\Users\miikame\AppData\Local\Temp\doktimoi-bench-2-doktimoi-BTAnO5\docs`.

1. **PDB and rolling updates**

   **Node failure:** `minAvailable: 5` cannot prevent involuntary disruption; failed Pods nevertheless count against the budget. **Node drain:** an eviction-based drain respects the PDB and retries rejected evictions. With six healthy replicas, it normally permits one voluntary eviction; this is not protection against concurrent failures or direct deletion. **Deployment update:** the Deployment is not constrained by the PDB. Proposed `maxUnavailable: 2` permits availability to fall to four.

   Recommend `maxUnavailable: 0`, `maxSurge: 1`, with spare scheduling capacity; `maxUnavailable: 1` is the weaker compatible alternative at six desired replicas. These govern rollout behavior, not arbitrary failure losses.  
   Sources: `concepts/workloads/pods/disruptions.md:92-145`; `concepts/workloads/controllers/deployment.md:1191-1211`.

2. **Zone placement**

   Configure an API-specific selector, `topologyKey: topology.kubernetes.io/zone`, and `maxSkew: 1`; verify node labels. With `DoNotSchedule`, skew limits the target domain’s matching-Pod count relative to the global minimum. Unsatisfiable placements remain pending. `ScheduleAnyway` instead favors reduced skew without enforcing that bound.

   Recommend strict spreading initially, with an explicit outage policy. Setting `minDomains: 3` means fewer than three eligible domains makes the global minimum zero, potentially blocking replacements in surviving zones. Omitting it defaults to one, allowing different behavior when a domain disappears. Unavailable does not automatically mean ineligible: labels, affinity, taints, and remaining nodes matter. The scheduler discovers domains from existing nodes; removal does not guarantee continued balance. Inference: losing one zone from a 2/2/2 placement leaves four replicas, regardless of PDB.  
   Sources: `concepts/scheduling-eviction/topology-spread-constraints.md:78-132,198-212,607-623`.

3. **Probes for slow startup**

   Use a startup probe with `failureThreshold × periodSeconds` covering measured worst-case initialization. Other probes remain disabled until startup succeeds; their initial delays then begin. Use readiness to represent ability to serve requests, including necessary database access; use liveness for failures a restart can resolve. Keeping transient database outages out of liveness is a design recommendation requiring application validation.

   After configured consecutive failures, startup/liveness triggers container restart according to restart policy. Readiness failure leaves the container running but marks it unready and removes its IP from matching Service endpoints. This documents routing eligibility, not instantaneous cessation of every in-flight request.  
   Sources: `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347,398-429`; `concepts/workloads/pods/pod-lifecycle.md:476-498`.

4. **Termination and long requests**

   The grace deadline is recorded before local shutdown; `preStop` runs within that allowance, followed by TERM to container process 1. It does not receive a separate full grace period. A still-running hook can receive a one-off two-second extension. Remaining processes receive SIGKILL when grace expires.

   Endpoint updates proceed concurrently: terminating endpoints are not immediately removed, but have `ready: false`; consumers implementing draining can inspect `serving`. Therefore, **30 seconds does not guarantee request completion**. Measure hook duration, application shutdown, outstanding requests, and routing propagation; configure sufficient grace and implement signal handling and draining.  
   Sources: `concepts/workloads/pods/pod-lifecycle.md:584-645`.

5. **Resources and CPU-based HPA**

   CPU requests inform scheduling capacity and provide the denominator for utilization-based HPA; they are not usage ceilings. CPU limits enforce throttling. Memory limits instead use reactive OOM killing under memory pressure, rather than CPU-style throttling or guaranteed immediate termination on exceeding the number.

   Set measured CPU requests for every relevant container. If some containers lack the relevant request, Pod CPU utilization is undefined and HPA takes no action for that metric. Inspect admitted Pods: when a limit exists without a request or admission default, Kubernetes copies the limit into the request.  
   Sources: `concepts/configuration/manage-resources-containers.md:27-67,232-241`; `tasks/run-application/horizontal-pod-autoscale.md:89-102`.

6. **HPA’s conservative adjustments**

   The raw calculation is the ceiling of current replicas multiplied by current/desired metric. Missing metrics and not-yet-ready CPU Pods are first set aside. Missing-metric Pods are then assumed at 100% of target for downscaling and 0% for upscaling; not-yet-ready Pods also dampen prospective upscaling using 0%. A reversed direction or ratio within tolerance cancels scaling.

   Default readiness-delay and CPU-initialization windows are 30 seconds and five minutes. Default downscale stabilization chooses the highest recommendation from the preceding five minutes. Reported utilization excludes these conservative adjustments, explaining apparent disagreement with scaling. Resource metrics availability is a prerequisite; Metrics Server normally requires separate deployment.  
   Sources: `tasks/run-application/horizontal-pod-autoscale.md:112-117,129-218`.

7. **Least-privilege networking**

   Establish default-deny ingress and egress for selected workloads, then allow approved callers to the API port, API-to-database traffic on the database port, and required DNS access. Ingress and egress isolation are independent. Policies combine additively: a broad allow policy defeats a narrower restriction. For Pod-to-Pod communication, source egress and destination ingress must both permit the connection; replies are implicitly permitted.

   DNS needs an explicit egress allowance appropriate to the actual resolver deployment; the documented DNS Service exposes TCP and UDP port 53. Verify a NetworkPolicy-capable CNI/controller: merely creating policy objects has no effect without enforcement support. Test allowed and denied flows.  
   Sources: `concepts/services-networking/network-policies.md:45-96`; `tasks/administer-cluster/dns-debugging-resolution.md:160-175`.

8. **Secrets**

   **Base64 is insufficient.** The documentation demonstrates decoding and explicitly describes encoded credentials as obscured, not secret. Reject base64 credential manifests in Git as a protection mechanism; cluster encryption does not protect repository copies.

   Enable and verify encryption at rest: Secrets default to unencrypted etcd storage. Apply least-privilege RBAC and restrict access to necessary containers. Pod-creation authority matters because anyone able to create Pods in a namespace—including through Deployments—can read that namespace’s Secrets indirectly. Restrict workload creation alongside direct Secret permissions.  
   Sources: `concepts/configuration/secret.md:35-48,280-307`; `tasks/administer-cluster/encrypt-data.md:574-588`.

9. **Storage lifecycle**

   Dynamically provisioned PVs inherit their StorageClass reclaim policy, defaulting to `Delete`. Changing the class is not a retroactive migration of existing PV policies: inspect and edit existing PVs explicitly. With `Retain`, PVC deletion releases the PV but preserves storage and data for manual reclamation. With supported `Delete` plugins, reclamation removes both PV and backing storage.

   StatefulSet deletion/scaling is a separate decision. Default PVC retention is `Retain`; configurable `whenDeleted` and `whenScaled: Delete` can delete affected template-created PVCs, subsequently exposing storage to PV reclamation. The supplied documentation requires `StatefulSetAutoDeletePVC` enabled on API server and controller manager.  
   Sources: `concepts/storage/storage-classes.md:128-135`; `concepts/storage/persistent-volumes.md:180-210`; `concepts/workloads/controllers/statefulset.md:389-423`.

10. **Prioritized rollout and validation checklist**

   First, block credential exposure and accidental data deletion: replace Git-stored credentials, verify encryption/RBAC, inspect existing PV policies, and explicitly choose StatefulSet retention. Second, verify network enforcement and allow only tested API, database, and DNS flows. Third, establish resource requests, metrics availability, probes, measured termination grace, zone constraints, and surge capacity before rolling out.

   Finally, exercise drain, rollout, zone loss, startup spikes, metrics loss, and database interruption under representative load. Validate at least these unresolved limits: five replicas’ actual serving capacity; maximum request-drain duration; readiness/liveness accuracy; CNI enforcement and routing convergence; and database recovery and storage availability across zones. These documents describe mechanisms, not workload-specific performance or recovery guarantees.  
   Sources: `concepts/workloads/pods/disruptions.md:105-145`; `concepts/workloads/pods/pod-lifecycle.md:612-645`; `tasks/run-application/horizontal-pod-autoscale.md:160-218`; `concepts/storage/persistent-volumes.md:185-210`.