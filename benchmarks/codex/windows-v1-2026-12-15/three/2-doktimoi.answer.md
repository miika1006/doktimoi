**Decision: revise before production approval.** The proposed settings do not establish five-replica availability, completion of long requests, credential confidentiality, or database durability. The recommendations below distinguish documented behavior from configuration choices and validation requirements. All citations are local paths relative to `C:\Users\miikame\AppData\Local\Temp\doktimoi-bench-2-doktimoi-YNDEg9\docs`.

1. **PDB and rollout availability.** During **node failure**, a PDB cannot prevent involuntary disruption; unavailable Pods nevertheless consume its budget. During **node drain**, an Eviction API–respecting drain rejects and retries evictions that violate the budget. With six healthy replicas and `minAvailable: 5`, that permits one voluntary disruption, not protection against concurrent failures. Direct deletion bypasses PDB protection. During a **Deployment rolling update**, the PDB does not constrain the controller: `maxUnavailable: 2` permits availability to fall to four. Recommend `maxUnavailable: 0, maxSurge: 1`, with spare scheduling capacity; `maxUnavailable: 1` is compatible with a five-replica rollout floor at six desired replicas. Neither configuration guarantees availability through independent failures.

   Sources: `concepts/workloads/pods/disruptions.md:23-65,107-145`; `concepts/workloads/controllers/deployment.md:1191-1199,1203-1310`.

2. **Spread across zones deliberately.** Configure an API-matching `labelSelector`, `topologyKey: topology.kubernetes.io/zone`, and `maxSkew: 1`; verify node labels and capacity. Under `DoNotSchedule`, skew limits the difference between matching Pods in the target domain and the global minimum. With three eligible zones, six successfully placed Pods can balance 2/2/2. `ScheduleAnyway` instead prefers placements reducing skew without enforcing that bound.

   Recommend hard spreading only with an explicit outage policy. A failed zone can leave four survivors immediately. Replacement placement depends on which domains remain eligible: a counted empty domain can block hard-spread scheduling; a vanished domain may cease to count. Optional `minDomains: 3` requires `DoNotSchedule` and makes the global minimum zero below three eligible domains, potentially blocking replacements. Omission behaves as one. Spreading is not a continuous rebalancing guarantee after removals.

   Sources: `concepts/scheduling-eviction/topology-spread-constraints.md:78-126,128-140,534-578,607-623`.

3. **Separate startup, readiness, and liveness.** Use a startup probe with `failureThreshold × periodSeconds` covering measured worst-case initialization. Liveness and readiness, including their delays, begin only after startup succeeds. Exhausted startup or liveness failure thresholds trigger container restart behavior; readiness failure leaves the container running but marks the Pod unready and removes it from normal Service backends.

   Readiness should reflect ability to serve useful requests, including required database access. Liveness should detect locally unrecoverable failure, such as deadlock; making transient database unavailability restart every API replica risks cascading failures. These probe meanings and thresholds require application design and testing.

   Sources: `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:9-48,313-347,398-429`; `concepts/workloads/pods/pod-lifecycle.md:476-500`.

4. **Thirty seconds does not guarantee request completion.** The termination grace countdown starts **before** `preStop`. The kubelet runs that hook, then requests TERM delivery to the container’s main process. Hook execution consumes the same deadline; an overrun can receive a one-off two-second extension. At expiry, remaining processes receive SIGKILL.

   Endpoint updates proceed concurrently with shutdown. Terminating endpoints remain represented temporarily, with `ready: false`; `serving` can support drain-aware consumers. This is not a guarantee that every existing request completes. Implement application draining and TERM handling, then size grace for hook execution, remaining request duration, and observed routing behavior.

   Sources: `reference/kubernetes-api/workload-resources/pod-v1.md:992-1012` (**Container → Lifecycle**); `concepts/workloads/pods/pod-lifecycle.md:584-610,612-634,636-645`.

5. **Resource requests and limits have different purposes.** CPU requests inform scheduling capacity and provide the denominator for utilization-based HPA; they are not consumption ceilings. Containers may exceed requests when resources permit. CPU limits enforce throttling, potentially increasing request latency. Memory limits use reactive OOM enforcement: exceeding a limit can cause termination, rather than CPU-style throttling.

   Set measured CPU requests for every relevant container. If some lack requests, Pod CPU utilization is undefined and HPA cannot act on that metric. Inspect admitted Pods: when a limit exists without a request or admission default, Kubernetes copies the limit into the request.

   Sources: `concepts/configuration/manage-resources-containers.md:29-67,232-241`; `tasks/run-application/horizontal-pod-autoscale.md:89-110`.

6. **HPA deliberately moderates the raw ratio.** The basic calculation is `ceil(currentReplicas × currentMetric / desiredMetric)`, with default tolerance 0.1. Missing metrics are conservatively assumed at 100% of target for downscale and 0% for upscale. Not-yet-ready Pods are set aside for CPU calculations and assumed at 0% when moderating a prospective upscale. If recalculation reverses direction or falls within tolerance, scaling stops.

   Readiness interpretation uses default windows of 30 seconds for initial readiness delay and five minutes for CPU initialization. Downscale stabilization defaults to five minutes, selecting the highest recommendation within that window. Consequently, displayed average utilization and replica changes can differ from naïve ratio calculations.

   Sources: `tasks/run-application/horizontal-pod-autoscale.md:131-165,167-202,204-218`.

7. **Replace default allow with tested least privilege.** Establish ingress and egress isolation, then allow approved callers to the API port, API traffic to the database port, and required DNS access. Isolation is independent by direction. Policies are additive unions: adding a restrictive policy cannot override an existing broad allow. Pod-to-Pod connections need both source egress and destination ingress permission; reply traffic is implicitly allowed.

   DNS needs an explicit allowance matching the actual resolver deployment; the documented DNS Service exposes UDP and TCP 53. Verify selectors, destinations, and resolution in this cluster. A NetworkPolicy-capable CNI/network controller is a prerequisite: creating policy objects without enforcement has no effect.

   Sources: `concepts/services-networking/network-policies.md:47-81,109-140,216-232`; `tasks/administer-cluster/dns-debugging-resolution.md:160-181`.

8. **Reject base64 Secrets in Git as protection.** Base64 is a representation, not confidentiality: the documentation demonstrates decoding credentials and explicitly calls encoded authentication data “obscured but not secret.” Keep recoverable credentials out of repository content.

   Enable and verify Secret encryption at rest; the API server defaults to plaintext etcd storage. A configured encryption provider must precede `identity`, and configuration alone does not establish that existing data was migrated. Apply least-privilege RBAC and expose Secrets only to necessary containers. Restrict workload creation too: permission to create Pods or Deployments in a namespace can provide indirect access to its Secrets.

   Sources: `concepts/configuration/secret.md:19-53,242-307,453-457`; `tasks/administer-cluster/encrypt-data.md:55-73`.

9. **Treat storage retention as two separate decisions.** StorageClass reclaim policy is inherited when a dynamic PV is provisioned; changing the class is not a retroactive change to existing PVs. Inspect and update those PVs individually. `Retain` leaves a released volume and data for manual reclamation after PVC deletion. Supported `Delete` behavior removes both the PV and external storage asset; dynamic provisioning defaults to Delete unless configured otherwise.

   StatefulSet deletion/scaling normally retains template-created PVCs. Optional `persistentVolumeClaimRetentionPolicy` separately controls `whenDeleted` and `whenScaled`; the conceptual documentation requires `StatefulSetAutoDeletePVC` enabled on API server and controller manager. Those settings govern PVC deletion, after which PV reclaim policy governs storage. They do not establish database replication or recoverability.

   Sources: `concepts/storage/storage-classes.md:128-135`; `concepts/storage/persistent-volumes.md:180-210`; `concepts/workloads/controllers/statefulset.md:389-436`.

10. **Prioritized rollout and validation checklist.** First, remove repository credential exposure, verify encryption/RBAC, and confirm actual PV retention before destructive lifecycle testing. Second, deploy measured resource requests, startup/readiness/liveness checks, and application draining. Third, establish enforced network allowances and verify both successful and denied connections. Fourth, roll out one surge replica at a time and exercise drain, node loss, zone loss, HPA growth, and downscale.

   Approval must depend on measurements: **startup and shutdown duration**, **request completion and database behavior during disruption**, **surviving-zone capacity and scheduling**, and **CNI enforcement and storage recovery** remain unproven. Six replicas spread 2/2/2 cannot retain five immediately after losing a zone. Long termination can also consume resources beyond the nominal surge allowance. These are validation limits, not guarantees supplied by API fields.

   Sources: `concepts/workloads/controllers/deployment.md:327-332`; `concepts/workloads/pods/disruptions.md:130-145`; `concepts/scheduling-eviction/topology-spread-constraints.md:607-623`; `concepts/services-networking/network-policies.md:47-49`; `concepts/storage/persistent-volumes.md:187-210`.