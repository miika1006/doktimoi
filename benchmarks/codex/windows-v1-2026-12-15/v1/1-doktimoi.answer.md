**Decision: revise before production approval.** The proposed settings do not guarantee five available replicas, completion of long requests, secret confidentiality, or database recovery. Recommendations below are configuration choices; documented behavior and unresolved limits are distinguished explicitly. Source paths are relative to the supplied `docs` folder.

1. **PDB protection depends on the disruption.**

   **Node failure:** a PDB cannot prevent involuntary disruption; failed Pods count against its budget. **Node drain:** `minAvailable: 5` permits one voluntary eviction when six matching Pods are healthy, provided draining uses the Eviction API. Further evictions can block while replacements become available; direct deletion bypasses this protection. **Deployment update:** rolling updates are not constrained by PDBs, although unavailable rollout Pods count against the budget.

   Proposed `maxUnavailable: 2` permits rollout availability to fall to four. Recommend `maxUnavailable: 1`, `maxSurge: 1`, with capacity for surge Pods. This aligns rollout behavior with five available replicas at desired count six; it does not protect against simultaneous failures. Keep the HPA minimum at six as a design choice.

   Sources: `concepts/workloads/pods/disruptions.md:92-136`; `concepts/workloads/controllers/deployment.md:1189-1211`.

2. **Specify zone spreading and an explicit outage tradeoff.**

   Use an application label selector, `topologyKey: topology.kubernetes.io/zone`, and `maxSkew: 1`. The topology key groups equally labeled nodes into domains. With `DoNotSchedule`, skew limits the difference between the target domain’s matching Pod count and the global minimum. With `ScheduleAnyway`, reducing skew is a scheduling preference.

   Recommend strict spreading for normal placement, targeting 2/2/2, but test outage behavior. If an unavailable zone remains eligible with zero matching Pods, strict skew can block replacements elsewhere. If it disappears from eligible domains, default `minDomains: 1` allows balancing across remaining domains. Optional `minDomains: 3` forces a zero minimum with fewer than three eligible domains and can therefore block recovery; it requires `DoNotSchedule`. `ScheduleAnyway` favors replacement placement over strict balance. Neither policy restores failed capacity or guarantees continued balance after deletions.

   Sources: `concepts/scheduling-eviction/topology-spread-constraints.md:78-126`, `:128-142`, `:534-578`, `:607-623`.

3. **Separate startup, readiness, and liveness decisions.**

   Configure a startup probe with `failureThreshold × periodSeconds` covering measured worst-case startup. Readiness and liveness probes begin only after startup succeeds. Use readiness to indicate whether this instance can serve requests, including required database functionality; readiness failure marks the Pod unready and removes it from Service load balancing without restarting its container.

   Use liveness for an unrecoverable condition, such as deadlock. Recommendation: do not make a temporary database outage trigger mass restarts. Startup or liveness failure reaching its threshold triggers container restart, subject to restart policy and termination handling. These signals do not guarantee existing requests finish.

   Sources: `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:15-41`, `:320-347`, `:412-422`.

4. **Thirty seconds is not a request-completion guarantee.**

   The grace-period clock starts **before** `preStop`. The hook runs before the runtime sends TERM/SIGTERM to the container’s main process, consuming the same shutdown budget. A still-running hook can receive a one-off two-second extension; remaining processes receive SIGKILL when grace expires.

   Endpoint updates proceed concurrently with shutdown. Terminating endpoints remain temporarily represented with `ready: false`, excluding regular traffic; `serving` supports draining-aware consumers. This is not a globally synchronized handoff. Size grace time for measured hook execution, request draining, and application cleanup; implement signal handling and verify actual Service/proxy behavior.

   Sources: `reference/kubernetes-api/workload-resources/pod-v1.md:992-1009`; `concepts/workloads/pods/pod-lifecycle.md:584-610`, `:612-645`.

5. **Resource requests and limits serve different purposes.**

   CPU requests inform scheduling and provide the denominator for utilization-based HPA. They are not usage ceilings: containers can exceed requests when resources permit. CPU limits impose throttling; memory limits use reactive OOM killing, so excess allocation need not cause immediate termination.

   Set measured CPU requests for every relevant container. If some containers lack CPU requests, Pod CPU utilization is undefined and HPA takes no action for that metric. Inspect admitted Pods: when a limit exists without a request or admission default, Kubernetes copies the limit into the request. Validate throttling and memory headroom under load.

   Sources: `concepts/configuration/manage-resources-containers.md:27-67`, `:232-241`; `tasks/run-application/horizontal-pod-autoscale.md:89-105`.

6. **HPA deliberately adjusts the raw scaling ratio.**

   The starting calculation is `ceil(currentReplicas × currentMetric / targetMetric)`, with default tolerance 0.1. Terminating and failed Pods are excluded. Missing metrics are conservatively treated as 100% of target during downscale and 0% during upscale. Not-yet-ready Pods are also treated as consuming 0% when dampening an otherwise indicated CPU upscale.

   If recalculation reverses direction or falls within tolerance, scaling stops. Readiness classification uses default 30-second initial-readiness and five-minute CPU-initialization windows. Downscale stabilization chooses the highest recommendation from the preceding five minutes by default. Consequently, displayed average utilization can differ from the adjusted scaling calculation. Prerequisites include API aggregation and a registered resource metrics API, generally supplied by Metrics Server.

   Sources: `tasks/run-application/horizontal-pod-autoscale.md:129-218`, `:352-377`.

7. **Replace default allow with tested directional allowlists.**

   Apply default-deny ingress and egress, then allow intended callers to the API port, API access to the database port, and required DNS access. Ingress and egress isolation are independent. Policies combine additively: a broad allow policy cannot be overridden by another deny policy. Both source egress and destination ingress must permit a connection; replies to permitted connections are implicitly allowed.

   DNS allowance must match the cluster’s actual resolver deployment. The documented DNS Service exposes UDP and TCP port 53; verify destinations and both protocols. A NetworkPolicy object has no effect without a supporting network plugin/controller. Test prohibited paths as well as successful calls.

   Sources: `concepts/services-networking/network-policies.md:45-81`; `tasks/administer-cluster/dns-debugging-resolution.md:160-181`.

8. **Reject base64 Secrets in Git as a security control.**

   Base64 is reversible representation, not encryption. The documentation demonstrates decoding credentials and explicitly calls the encoded value “obscured but not secret.” Repository readers could therefore recover committed credentials.

   Enable Secret encryption at rest, verify stored data is encrypted, and enforce least-privilege RBAC. Restrict access to containers that need each Secret. Pod creation permission matters: someone able to create Pods—or Deployments—in a namespace can use that ability to read its Secrets. Restrict workload creation accordingly. Encryption of etcd does not protect copies committed to Git.

   Sources: `concepts/configuration/secret.md:20-53`, `:242-307`; `tasks/administer-cluster/encrypt-data.md:534-588`.

9. **Treat existing PV policies and PVC lifecycle separately.**

   Changing the StorageClass policy does not retroactively change existing PV reclaim policies: dynamically provisioned PVs inherit policy at creation; existing PVs require their own edits or patches. Default policy is `Delete`.

   After PVC deletion, `Retain` leaves the PV and data for manual reclamation. For supporting plugins, `Delete` removes both PV and backing storage. StatefulSet deletion or scale-down normally retains template PVCs. Optional `persistentVolumeClaimRetentionPolicy` can delete them through separate `whenDeleted` and `whenScaled` settings; the conceptual documentation requires `StatefulSetAutoDeletePVC` enabled on API server and controller manager. Subsequent PVC deletion invokes the PV’s reclaim behavior. Recommend retaining database storage pending an explicit recovery plan.

   Sources: `concepts/storage/storage-classes.md:128-135`; `concepts/storage/persistent-volumes.md:178-210`; `concepts/workloads/controllers/statefulset.md:387-426`.

10. **Prioritize validation before enabling production traffic.**

   First, remove the proposed credential exposure, verify encryption/RBAC, and audit existing database PV policies. Second, deploy and test network allowlists. Third, establish resource requests, startup/readiness/liveness behavior, and measured shutdown budgets. Fourth, enable compatible rollout settings, zone constraints, and HPA; exercise drain, rollout, zone loss, missing metrics, and database failure.

   Approval requires application or cluster evidence for at least these limits: maximum request-drain duration; whether five replicas sustain peak traffic; zone-survivor and surge capacity; CNI enforcement; and database recovery correctness and storage accessibility after failure. The cited documents establish mechanisms, not those workload-specific outcomes.

   Sources: `concepts/workloads/pods/pod-lifecycle.md:612-645`; `concepts/configuration/manage-resources-containers.md:232-241`; `concepts/services-networking/network-policies.md:45-81`; `concepts/storage/persistent-volumes.md:178-210`.