**Decision: revise before production approval.** The proposed settings do not establish five-replica availability, request completion, credential protection, or database durability. Recommendations below are configuration choices; documented behavior and unresolved validation needs are identified separately.

All citations refer to local files beneath `C:\Users\miikame\AppData\Local\Temp\doktimoi-bench-3-doktimoi-eCuOvV\docs`; suffixes give source line ranges.

1. **PDB protection depends on the disruption.**

   **Node failure:** no five-replica guarantee. Involuntary disruptions cannot be prevented by PDBs, although unavailable Pods count against the budget. **Node drain:** an eviction-based drain respects the PDB and retries rejected evictions. With six healthy replicas, `minAvailable: 5` permits one voluntary eviction; direct deletion bypasses this protection. **Rolling update:** Deployment controllers are not constrained by PDBs, so `maxUnavailable: 2` permits availability to fall to four.

   Recommend `maxUnavailable: 0`, `maxSurge: 1`, with spare capacity for startup and terminating Pods. `maxUnavailable: 1` is also compatible with a five-of-six rollout target, but neither setting prevents concurrent failures.

   Sources: `concepts/workloads/pods/disruptions.md:92-145`; `concepts/workloads/controllers/deployment.md:1180-1212,327-332`.

2. **Spread replicas deliberately, with an explicit outage tradeoff.**

   Recommend matching the API’s labels with `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, and `DoNotSchedule`, targeting two replicas per zone. The topology key groups nodes sharing a label value. Under `DoNotSchedule`, skew limits the difference between the target domain’s matching-Pod count and the global minimum. `ScheduleAnyway` instead prefers placements reducing skew without enforcing that bound.

   A lost zone does not guarantee immediate replacement elsewhere. Eligibility, taints, capacity, and `minDomains` matter: setting `minDomains: 3` makes the global minimum zero when fewer than three eligible domains remain, potentially blocking replacements. Consider `nodeTaintsPolicy: Honor`; its default is `Ignore`. Choose and test the availability-versus-placement tradeoff. Losing two replicas from a balanced six leaves four—an arithmetic consequence, not PDB protection.

   Sources: `concepts/scheduling-eviction/topology-spread-constraints.md:76-145,161-200`.

3. **Use startup protection, traffic readiness, and conservative liveness.**

   Configure a startup probe whose `failureThreshold × periodSeconds` covers measured worst-case startup. Liveness and readiness probes—and their initial delays—begin only after startup succeeds. Repeated startup or liveness failures trigger container termination/restart according to restart policy.

   Readiness should reflect whether the API can serve requests; failure sets Pod readiness false and removes it from Service load balancing without restarting it. Liveness should detect unrecoverable application failure, such as deadlock. Recommendation: avoid treating a temporary database outage as evidence that restarting every API container will help. Probe thresholds require application testing; aggressive liveness can cause cascading failures.

   Source: `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:1-48,311-347,398-429`.

4. **Thirty seconds is a shutdown budget, not a completion guarantee.**

   The grace-period clock starts **before** `preStop`; the hook consumes that budget. The kubelet runs the hook before asking the runtime to send TERM to process 1. A still-running hook can receive a one-off two-second extension. Remaining processes receive SIGKILL when grace expires.

   Endpoint updates happen alongside shutdown, not as a guaranteed preceding barrier. Terminating endpoints remain represented temporarily, with `ready: false`; `serving` can support draining-aware consumers. Configure the application to stop accepting work and finish active requests, then size grace for measured hook and request-drain duration. These documents do not guarantee that 30 seconds completes long requests.

   Sources: `reference/kubernetes-api/workload-resources/pod-v1.md:992-1012`; `concepts/workloads/pods/pod-lifecycle.md:584-610,612-650`.

5. **Resource requests and limits have different purposes.**

   CPU requests inform scheduling and provide the denominator for utilization-based HPA; they are not usage ceilings. Containers may exceed requests when resources are available. CPU limits enforce throttling. Memory limits instead provoke reactive OOM killing under memory pressure; enforcement is not an immediate allocation ceiling.

   Set realistic CPU requests for every relevant container. If requests remain missing, Pod CPU utilization is undefined and HPA cannot act on that metric. Inspect admitted configuration: a specified limit can become the request when no request or admission default exists. Measure throttling and memory peaks before choosing limits.

   Sources: `concepts/configuration/manage-resources-containers.md:25-85,230-241`; `tasks/run-application/horizontal-pod-autoscale.md:60-105`.

6. **HPA deliberately moderates the raw scaling ratio.**

   The starting calculation is the ceiling of current replicas multiplied by current/desired metric value, with default tolerance 0.1. Missing metrics are conservatively assumed at 100% of target for downscaling and 0% for upscaling. Not-yet-ready Pods are set aside; when scale-up is otherwise indicated, assuming their usage is zero further dampens expansion.

   A recalculated ratio that reverses direction or falls within tolerance produces no scaling. Reported utilization can still show the original average. Default readiness-delay and CPU-initialization windows are 30 seconds and five minutes. Downscaling uses the highest recommendation within a default five-minute stabilization window. Thus the raw ratio is not a scaling promise.

   Source: `tasks/run-application/horizontal-pod-autoscale.md:129-202,155-218`.

7. **Replace default allow with tested least privilege.**

   Select API and database Pods for both ingress and egress isolation. Allow only intended callers to the API port, API-to-database connections on the required database port, necessary DNS queries, and explicitly justified additional dependencies.

   Ingress and egress isolation are independent. Policies are additive unions: adding a restrictive policy cannot override an existing allow-all policy. Both source egress and destination ingress must permit a connection; replies to permitted connections are implicitly allowed. Node-origin traffic has documented exceptions, so isolation is not absolute.

   A NetworkPolicy-capable CNI/controller is a prerequisite; merely creating objects provides no enforcement. Validate allowed and denied connections and DNS resolution.

   Sources: `concepts/services-networking/network-policies.md:40-81`; `concepts/security/multi-tenancy.md:210-234`.

8. **Base64 does not protect credentials.**

   Reject base64-encoded credentials in Git as a security control: encoding is reversible, and the documentation describes encoded credentials as obscured, not secret. Enable Secret encryption at rest; Kubernetes otherwise stores Secrets unencrypted in etcd. This protects cluster storage, not repository copies.

   Apply least-privilege RBAC and expose each Secret only to containers needing it. Restrict workload creation as well as direct Secret reads: permission to create a Pod—or indirectly a Deployment—in a namespace can allow reading any Secret there. Recommendation: use a controlled credential-delivery process and replace credentials already exposed.

   Sources: `concepts/configuration/secret.md:240-307,20-55`.

9. **Existing PVs need their own reclaim-policy changes.**

   Changing the StorageClass policy does not retroactively change existing PVs: dynamically provisioned PVs inherit policy when created; existing PVs require editing or patching. The default is `Delete`. For supporting plugins, `Delete` removes both the PV and backing storage. `Retain` leaves storage and a released PV requiring manual reclamation.

   PVC deletion triggers reclamation; StatefulSet deletion or scale-down normally retains template-created PVCs. Optional `whenDeleted` and `whenScaled` policies can delete them, after which PV reclaim policy matters. The conceptual documentation requires `StatefulSetAutoDeletePVC` enabled on API server and controller manager. Prefer explicit retention for the database, backed by recovery procedures.

   Sources: `concepts/storage/storage-classes.md:126-135`; `concepts/storage/persistent-volumes.md:175-220`; `concepts/workloads/controllers/statefulset.md:387-426`.

10. **Prioritize validation before enabling production traffic.**

   **First**, remove repository credential exposure, verify encryption/RBAC, and audit existing database PV policies. **Second**, establish and test network isolation, DNS exceptions, and actual CNI enforcement. **Third**, measure startup and request duration; configure probes, graceful shutdown, resource requests, and limits. **Fourth**, exercise rollout, eviction-based drain, zone loss, missing metrics, and downscaling under load.

   Production acceptance must validate at least these unresolved limits: application drain duration and signal handling; surviving-zone and surge capacity; CPU utilization’s usefulness for latency and database saturation; and database recovery/storage accessibility after zone failure. Dynamic provisioning does not establish database durability. Verify the provisioner, storage topology, and backup restoration separately.

   Sources: `concepts/workloads/pods/pod-lifecycle.md:612-650`; `concepts/configuration/manage-resources-containers.md:230-241`; `tasks/run-application/horizontal-pod-autoscale.md:155-218`; `concepts/storage/storage-classes.md:92-124,145-185`; `concepts/security/cloud-native-security.md:148-164`.