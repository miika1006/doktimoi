**Decision: revise before production approval.** The proposed settings do not establish five-replica availability, completed long requests, secret confidentiality, or database durability. The recommendations below are configuration choices; their effectiveness depends on application behavior and cluster prerequisites.

All citations refer to source paths relative to `C:\Users\miikame\AppData\Local\Temp\doktimoi-bench-2-doktimoi-OqyQjN\docs`.

1. **PDB protection depends on the disruption.**

   **Node failure:** no five-replica guarantee. Involuntary disruptions cannot be prevented by a PDB, although they count against its budget. **Node drain:** an eviction-based drain respects the budget and retries rejected evictions. With six healthy matching Pods and `minAvailable: 5`, one voluntary eviction can proceed; direct deletion bypasses this protection. **Deployment update:** unavailable rollout Pods count against the budget, but Deployment rolling updates are not constrained by it.

   Replace `maxUnavailable: 2`, which permits rollout availability to fall to four, with **`maxUnavailable: 1`, `maxSurge: 1`**. This aligns rollout behavior with five available replicas at desired count six; it does not protect against simultaneous failures. Reserve surge capacity.

   Sources: `concepts/workloads/pods/disruptions.md:92-131`, `133-145`; `concepts/workloads/controllers/deployment.md:1183-1310`.

2. **Spread across zones, with an explicit outage tradeoff.**

   Recommend a selector matching the API Pods, `topologyKey: topology.kubernetes.io/zone`, and `maxSkew: 1`. The topology key groups nodes by label value. With `DoNotSchedule`, skew limits the target domain’s matching-Pod count relative to the global minimum; unsatisfiable placement remains pending. `ScheduleAnyway` instead prefers placements reducing skew without enforcing that bound.

   Choose strict spreading for normal operation, but test outage behavior. Domain eligibility depends on node affinity and taint policies. If a failed zone remains eligible, strict skew can block replacements elsewhere. If it disappears from eligible domains, balancing can use surviving zones; however, `minDomains: 3` makes the global minimum zero when fewer than three remain, potentially blocking replacements. Constraints do not restore balance after removal. Inference: losing one zone from a 2/2/2 distribution immediately leaves four replicas.

   Sources: `concepts/scheduling-eviction/topology-spread-constraints.md:76-126`, `167-201`, `197-217`, `605-623`.

3. **Separate startup completion, traffic readiness, and recoverable failure.**

   Configure a startup probe whose `failureThreshold × periodSeconds` covers measured worst-case startup. Readiness and liveness probes—and their initial delays—begin only after startup succeeds. Exhausted startup or liveness failures trigger container termination/restart behavior; failed readiness leaves the container running but makes the Pod unready and removes it from Service traffic.

   Recommend readiness that reflects ability to serve useful requests, including necessary database access, and liveness that detects unrecoverable local failure such as deadlock. A shared database outage should not automatically trigger every API container’s restart. That distinction is an application design choice requiring testing.

   Sources: `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:1-48`, `311-347`, `398-429`; `concepts/workloads/pods/pod-lifecycle.md:474-500`.

4. **Thirty seconds is a deadline, not a completion guarantee.**

   The grace-period clock starts **before** `preStop`. The hook executes before the runtime sends TERM to the container’s main process, consuming the same shutdown budget. If the hook overruns, kubelet requests a one-off two-second extension. Remaining processes receive SIGKILL when grace expires.

   Endpoint updates happen alongside shutdown. Terminating endpoints remain temporarily represented in EndpointSlices with `ready: false`, excluding regular traffic; `serving` can support draining decisions. This does not guarantee completion of existing requests or instantaneous propagation through every traffic component. Measure hook duration, request duration, signal handling, and draining, then choose a suitable grace period.

   Sources: `reference/kubernetes-api/workload-resources/pod-v1.md:992-1012`; `concepts/workloads/pods/pod-lifecycle.md:584-610`, `612-644`.

5. **Requests and limits have different purposes.**

   CPU requests inform scheduling and provide the denominator for utilization-based HPA. They are not usage ceilings: containers can exceed requests when resources permit. On Linux, CPU limits enforce throttling; memory limits use reactive OOM killing, so excess memory use need not cause immediate termination.

   Set measured CPU requests for every relevant container. If some containers lack the relevant request, Pod CPU utilization is undefined and HPA takes no action for that metric. Inspect effective admitted values: when a limit exists without a request or admission default, Kubernetes copies the limit into the request. Validate throttling and memory headroom under long-request load.

   Sources: `concepts/configuration/manage-resources-containers.md:27-67`, `230-241`; `tasks/run-application/horizontal-pod-autoscale.md:75-108`.

6. **HPA deliberately adjusts the raw ratio.**

   The starting calculation is `ceil(currentReplicas × currentMetric / desiredMetric)`, with default tolerance 0.1. Missing metrics are conservatively treated as 100% of target during downscale and 0% during upscale. For CPU, not-yet-ready Pods are set aside; when considering upscale, their assumed zero usage further dampens expansion. If recalculation reverses direction or enters tolerance, no scaling occurs.

   Readiness classification uses configurable defaults of 30 seconds for initial readiness delay and five minutes for CPU initialization. Downscale stabilization defaults to five minutes, selecting the highest recommendation in that window. Consequently, displayed utilization and a simple ratio need not predict the actual replica change.

   Sources: `tasks/run-application/horizontal-pod-autoscale.md:119-214`, `212-220`.

7. **Replace default allow with explicit communication paths.**

   Establish default-deny ingress and egress, then allow approved callers to the API port, API egress to the database port, matching database ingress, and required DNS queries. Determine actual selectors, resolver destinations, and ports from the cluster.

   Ingress and egress isolation are independent. Policies combine additively: a broad allow policy cannot be overridden by adding a deny policy. Both source egress and destination ingress must permit a connection; replies to allowed connections are implicitly permitted. A supporting network plugin/controller is a prerequisite—otherwise NetworkPolicy objects have no effect. Policies also retain documented exceptions, including node traffic, so they are not absolute isolation.

   Sources: `concepts/services-networking/network-policies.md:20-68`, `68-85`; `concepts/security/multi-tenancy.md:208-234`.

8. **Base64 does not protect Secrets in Git.**

   Reject committed base64 credentials: the documentation explicitly describes base64 as obscuring data, not making it secret. Recommend delivering credentials through a controlled secret-management process.

   Kubernetes Secrets are unencrypted in etcd by default. Enable encryption at rest, apply least-privilege RBAC, and restrict Secret exposure to containers needing it. Restrict workload creation too: permission to create Pods—or indirectly Deployments—in a namespace can provide access to any Secret there. Encryption at rest does not remove that authorization exposure or protect repository copies. Verify actual stored encryption rather than assuming configuration succeeded.

   Sources: `concepts/configuration/secret.md:294-310`, `20-65`; `tasks/administer-cluster/encrypt-data.md:534-588`.

9. **StorageClass policy is not retroactive protection.**

   Dynamically provisioned PVs inherit their StorageClass reclaim policy, defaulting to `Delete`. Changing the class does not rewrite existing PV policies; inspect and explicitly edit existing PVs.

   After PVC deletion, `Retain` leaves the PV and data for manual reclamation. `Delete`, with a supporting plugin, removes both the PV and backing storage. Recommend deliberate retention for database data, plus a tested recovery process.

   StatefulSet deletion/scaling is separate: PVC retention defaults to `Retain`. Optional `whenDeleted` and `whenScaled: Delete` policies delete applicable template-created PVCs after their Pods, exposing them to PV reclamation. The conceptual documentation requires `StatefulSetAutoDeletePVC` enabled on both API server and controller manager before using that field.

   Sources: `concepts/storage/storage-classes.md:126-135`; `concepts/storage/persistent-volumes.md:185-199`, `201-230`; `concepts/workloads/controllers/statefulset.md:387-440`.

10. **Prioritize validation before expanding rollout.**

   First, remove repository credentials, verify encryption/RBAC, and audit existing database PV reclaim policies. Second, verify NetworkPolicy enforcement and allowed API/database/DNS paths. Third, load-test startup, readiness, shutdown, requests, limits, and HPA behavior. Finally, deploy the compatible rollout and zone constraints, then exercise eviction-based drain, rolling update, node failure, and zone loss.

   Approval should require evidence for at least these limits: **long-request completion**, **surviving-zone capacity and replacement scheduling**, **CPU scaling’s suitability for database-bound demand**, and **database recovery/durability**. These documents describe controller and resource behavior; they do not establish those application or cluster outcomes.

   Checklist basis: `concepts/workloads/pods/disruptions.md:92-145`; `concepts/workloads/pods/pod-lifecycle.md:612-644`; `tasks/run-application/horizontal-pod-autoscale.md:119-214`; `concepts/storage/persistent-volumes.md:185-199`, `201-230`.