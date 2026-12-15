**Decision: revise before production approval.** The proposed settings do not establish five-replica availability, completed long requests, effective network isolation, or database durability. Recommendations below are configuration choices; documented behavior and unresolved validation requirements are distinguished explicitly. All source paths are relative to `C:\Users\miikame\AppData\Local\Temp\doktimoi-bench-1-doktimoi-boLikc\docs`.

1. **PDB protection depends on the disruption.**

   **Node failure:** no five-replica guarantee. Involuntary disruptions cannot be prevented by a PDB, although unavailable Pods count against its budget. **Node drain:** `minAvailable: 5` constrains voluntary evictions through the Eviction API; drain retries rejected evictions. It does not prevent concurrent failures or direct deletion. **Deployment rollout:** the PDB does not constrain the Deployment controller, so `maxUnavailable: 2` permits rollout availability to fall to four.

   Recommend `maxUnavailable: 0`, `maxSurge: 1`, with spare capacity for startup and termination overlap. `maxUnavailable: 1` is compatible with a five-of-six rollout floor, but leaves less margin. Neither setting guarantees availability during simultaneous failures.

   Sources: `concepts/workloads/pods/disruptions.md:92-145`; `concepts/workloads/controllers/deployment.md:1189-1211,327-332`.

2. **Make zone placement explicit and choose the failure tradeoff.**

   Recommend matching application labels, `topologyKey: topology.kubernetes.io/zone`, and `maxSkew: 1`, aiming for two replicas per zone. The topology key groups nodes by label value. With `DoNotSchedule`, skew limits the target domain’s count relative to the global minimum; unsatisfiable placement remains pending. `ScheduleAnyway` prefers reduced skew but permits imbalance.

   An unavailable zone does not imply automatic redistribution. Eligibility depends on nodes, affinity and taint policies. With `minDomains: 3`, fewer than three eligible domains makes the global minimum zero, potentially blocking replacements. Omitting it behaves as one minimum domain; a domain with zero nodes is undiscovered. Choose strict spread versus degraded-zone capacity deliberately. Pod removal can also leave imbalance. Losing two zone-local replicas leaves four—an arithmetic consequence, not PDB protection.

   Sources: `concepts/scheduling-eviction/topology-spread-constraints.md:78-93,95-140,503-531,607-623`.

3. **Separate startup, readiness and liveness.**

   Configure a startup probe whose `failureThreshold × periodSeconds` covers measured worst-case initialization. Until startup succeeds, readiness and liveness probes are disabled. Exhausting startup failures kills the container, subject to its restart policy.

   Readiness should reflect whether the API can serve requests; failure removes its address from matching Service endpoints without itself restarting the container. Liveness should detect conditions requiring restart, such as a deadlock. Liveness failure kills the container, again subject to restart policy. Recommendation: avoid making a temporary database outage automatically trigger liveness restarts; validate whether it should instead affect readiness. These documents establish probe mechanisms, not correct application health semantics or instantaneous traffic convergence.

   Sources: `concepts/workloads/pods/pod-lifecycle.md:476-500`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`.

4. **Thirty seconds is a shutdown budget, not a completion guarantee.**

   The grace-period clock starts **before** `preStop`; the hook consumes that budget. The kubelet runs the hook, then requests TERM delivery to container process 1. A still-running hook can receive a one-off two-second extension. Remaining processes receive SIGKILL when grace expires. Container-image stop signals can affect the normal TERM behavior.

   Endpoint handling proceeds concurrently. Terminating endpoints remain represented temporarily but have `ready: false`, excluding regular traffic; `serving` supports draining decisions. Existing requests still require application cooperation. Measure hook duration, maximum supported request duration and actual traffic-draining behavior, then configure sufficient grace. Thirty seconds cannot guarantee completion.

   Sources: `reference/kubernetes-api/workload-resources/pod-v1.md:1004-1008`; `concepts/workloads/pods/pod-lifecycle.md:561-610,612-645`.

5. **Resource requests and limits serve different purposes.**

   CPU requests inform scheduling and provide the denominator for utilization-based HPA. A request is not a usage ceiling: containers may exceed it when resources permit. CPU limits enforce throttling; memory limits use reactive OOM killing, so excess allocation need not cause immediate termination.

   Set explicit, measured CPU requests for every relevant container. If some containers lack the relevant request, Pod CPU utilization is undefined and HPA takes no action for that metric. A configured limit can become the request when no request or admission default exists, so inspect admitted Pods. Tune limits against latency and memory behavior rather than treating field presence as capacity validation.

   Sources: `concepts/configuration/manage-resources-containers.md:27-67,232-241`; `tasks/run-application/horizontal-pod-autoscale.md:89-100,98-114`.

6. **HPA deliberately moderates the raw ratio.**

   The basic calculation rounds up current replicas multiplied by current/desired metric value. Deleting and failed Pods are excluded; missing metrics and relevant not-yet-ready CPU observations are set aside.

   Missing metrics are conservatively assumed at 100% of target during downscale and 0% during upscale. Not-yet-ready Pods can further dampen upscale using 0%. If the adjusted ratio reverses direction or falls within tolerance, scaling is skipped. Readiness classification uses configurable timing windows, defaulting to 30 seconds for initial readiness delay and five minutes for CPU initialization. Downscale stabilization defaults to five minutes and selects the highest recommendation within that window. Consequently, displayed utilization and actual scaling can differ.

   Sources: `tasks/run-application/horizontal-pod-autoscale.md:129-165,167-202,204-218`.

7. **Replace default allowance with explicit connection permissions.**

   Recommend default-deny ingress and egress, then narrowly allow approved callers to the API, API connections to the database, and required DNS traffic. Scope peers and ports to the actual deployment. The documented DNS Service exposes both UDP and TCP port 53; verify the cluster’s resolver path.

   Ingress and egress isolation are independent. Policies combine additively: an existing allow-all policy cannot be overridden by adding restrictive policies. Both source egress and destination ingress must permit a Pod-to-Pod connection; reply traffic is implicitly allowed. Prerequisite: the CNI/networking implementation must enforce NetworkPolicy. Creating policy objects without supporting enforcement has no effect.

   Sources: `concepts/services-networking/network-policies.md:45-81,226-232`; `tasks/administer-cluster/dns-debugging-resolution.md:160-181`.

8. **Base64 Secrets in Git are unacceptable protection.**

   Base64 represents data; it does not make it confidential. The documentation explicitly describes encoded credentials as obscured but not secret. Reject committed production credentials and choose a controlled secret-delivery process.

   Kubernetes Secrets are stored unencrypted in etcd by default. Enable encryption at rest, configure least-privilege RBAC, and restrict exposure to containers needing the value. Pod-creation authority matters: someone permitted to create Pods in a namespace can use that authority to read its Secrets, including indirectly through Deployment creation. Restrict workload creation as well as direct Secret access. Cluster encryption does not protect an independently readable Git copy.

   Sources: `concepts/configuration/secret.md:20-53,305-307,453-457`.

9. **Treat PV reclamation and StatefulSet retention separately.**

   Changing a StorageClass policy does not retroactively change existing PV policies: dynamically provisioned PVs inherit the class policy, and existing PVs needing adjustment must be edited or patched. The default is `Delete`.

   After PVC deletion, `Retain` leaves the PV released with data requiring manual reclamation. For supporting plugins, `Delete` removes both the PV and external storage asset. StatefulSet deletion or scale-down does not necessarily delete PVCs: retention defaults to `Retain`. Optional `whenDeleted` and `whenScaled` policies can delete template-created claims; the supplied documentation requires the relevant feature gate. Those claim deletions then engage PV reclamation. Recommend explicit database retention and recovery procedures.

   Sources: `concepts/storage/storage-classes.md:128-135`; `concepts/storage/persistent-volumes.md:187-199,203-210`; `concepts/workloads/controllers/statefulset.md:387-425`.

10. **Prioritize validation before rollout.**

   First, remove Git-based credential exposure, verify encryption/RBAC, and audit existing database PV policies. Second, prove network enforcement with allowed and denied connection tests. Third, measure startup, request completion, CPU and memory behavior; configure probes, resources and shutdown budgets. Fourth, verify zone labels and spare capacity, then exercise rollouts, drains, zone loss and HPA transitions.

   These priorities derive from the documented prerequisites and limitations above: `concepts/configuration/secret.md:20-53`; `concepts/services-networking/network-policies.md:45-81`; `concepts/storage/persistent-volumes.md:203-210`; `concepts/workloads/pods/disruptions.md:92-145`.

   Approval still requires application or cluster evidence for **long-request completion**, **capacity and scheduling after zone loss**, **effective network enforcement**, and **database recovery/data durability**. The cited mechanisms establish none of those end-to-end outcomes by themselves.