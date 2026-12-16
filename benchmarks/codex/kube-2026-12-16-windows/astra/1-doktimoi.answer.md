**Decision: revise before production approval.** The proposed settings do not establish five-replica availability, completed requests during shutdown, credential confidentiality, or database durability. Recommendations below are configuration choices; documented behavior and unresolved validation needs are distinguished explicitly. Source paths are relative to the supplied `docs` directory.

1. **PDB protection depends on the disruption.**

   **Node failure:** no guarantee; involuntary disruptions cannot be prevented, although they count against the budget. **Node drain:** `minAvailable: 5` permits one healthy replica’s eviction from six, provided the drain uses the Eviction API and the selector matches the application. Further evictions can be rejected and retried; direct deletion bypasses this protection. **Rolling update:** Deployment updates are not constrained by PDBs, so `maxUnavailable: 2` permits four available replicas.

   Recommend `maxUnavailable: 0`, `maxSurge: 1`, with spare capacity; `maxUnavailable: 1` is compatible with a five-replica rollout floor at six desired replicas. Neither protects against concurrent failures. Both rollout fields default to 25%; percentages round down for unavailable and up for surge.  
   Sources: `concepts/workloads/pods/disruptions.md:92–145`; `concepts/workloads/controllers/deployment.md:1183–1212`.

2. **Spread explicitly, and choose the outage tradeoff.**

   Use an application label selector, `topologyKey: topology.kubernetes.io/zone`, and `maxSkew: 1`. The topology key groups equally labelled nodes into domains. With `DoNotSchedule`, skew limits the target domain’s count relative to the global minimum; with `ScheduleAnyway`, reducing skew is a scheduling preference. Explicit constraints default to `DoNotSchedule`.

   Recommend strict spreading during normal operation, targeting 2/2/2, but test outage behavior. `minDomains` defaults to 1; setting 3 makes the global minimum zero when fewer than three eligible domains remain, potentially blocking replacements. Without that requirement, redistribution can occur across remaining eligible domains. Eligibility depends on affinity and taints; unavailable zones do not automatically disappear from calculations. Losing two replicas leaves four—an arithmetic limit, not a PDB exception.  
   Sources: `concepts/scheduling-eviction/topology-spread-constraints.md:78–134,167–194,206–215,607–623`.

3. **Separate startup, readiness, and liveness.**

   Configure a startup probe whose `failureThreshold × periodSeconds` covers measured worst-case initialization. Until it succeeds, readiness and liveness probes are disabled. Repeated startup failure kills the container, subject to its restart policy.

   Readiness should indicate ability to serve requests, including necessary database access; failure removes the Pod from matching Service endpoints without itself restarting the container. Liveness should detect unrecoverable application failure, such as deadlock, rather than a temporary database outage. Its failure kills the container, subject to restart policy. This is a recommended health-check design, not something Kubernetes can infer. Poor liveness checks can cause cascading failures under load.  
   Sources: `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:43–48,311–368`; `concepts/workloads/pods/pod-lifecycle.md:474–497`.

4. **Thirty seconds does not guarantee request completion.**

   The grace-period clock starts **before** `preStop`; the hook consumes the same budget as application shutdown. After the hook, the runtime normally sends SIGTERM to process 1; image stop-signal settings can alter the signal. Remaining processes receive SIGKILL when grace expires. An overlong hook may receive a one-off two-second extension.

   Endpoint updates happen concurrently: terminating endpoints remain represented temporarily, with `ready: false`; draining-aware consumers can examine `serving`. This does not guarantee completion of existing requests. Replace the default 30 seconds with a measured allowance for hooks, draining, and longest supported requests, and implement signal handling.  
   Sources: `reference/kubernetes-api/workload-resources/pod-v1.md:1006–1008`; `concepts/workloads/pods/pod-lifecycle.md:559–635,636–645`.

5. **Resource requests and limits serve different purposes.**

   CPU requests inform scheduling and provide the denominator for utilization-based HPA; they are not CPU ceilings. Containers can exceed requests when resources permit. CPU limits enforce throttling, potentially increasing latency. Memory limits instead use reactive OOM killing: exceeding the limit does not necessarily cause an immediate kill.

   Set measured CPU requests for every relevant container. If some containers lack CPU requests, Pod CPU utilization is undefined and HPA takes no action for that metric. A limit without a request is copied into the request unless admission supplies another default. Size memory against observed peaks and validate CPU throttling under long-request load.  
   Sources: `concepts/configuration/manage-resources-containers.md:18–23,27–66`; `tasks/run-application/horizontal-pod-autoscale.md:87–102`.

6. **HPA deliberately adjusts the raw ratio.**

   The initial calculation is `ceil(currentReplicas × currentMetric / desiredMetric)`, with default tolerance 0.1. Missing metrics are conservatively assumed at 100% of target during downscale and 0% during upscale. Not-yet-ready Pods are set aside for CPU calculations and assumed at 0% when damping a potential upscale. A corrected ratio that reverses direction or falls within tolerance causes no scaling.

   Controller defaults are 30 seconds for `--horizontal-pod-autoscaler-initial-readiness-delay`, five minutes for `--horizontal-pod-autoscaler-cpu-initialization-period`, and five minutes for `--horizontal-pod-autoscaler-downscale-stabilization`. Downscaling uses the highest recommendation within that window. Thus reported utilization and actual scaling can differ. The resource metrics API, usually supplied by separately installed Metrics Server, is a prerequisite.  
   Sources: `tasks/run-application/horizontal-pod-autoscale.md:112–117,131–220`.

7. **Apply least privilege in both directions.**

   Start with policies selecting the application and database Pods and explicitly isolating both `Ingress` and `Egress`. Allow only approved callers to the API, API connections to the database’s required port, DNS resolution to the actual DNS service, and documented operational dependencies.

   Pods are otherwise non-isolated in each direction. Policies are additive unions: a broad allow policy defeats narrower restrictions. A Pod-to-Pod connection requires both source egress and destination ingress permission; replies to allowed connections are implicitly allowed. Verify namespace and Pod selectors against deployed labels. A CNI implementation supporting NetworkPolicy is mandatory; otherwise policy resources are ignored.  
   Sources: `concepts/services-networking/network-policies.md:53–81`; `concepts/security/multi-tenancy.md:210–234`.

8. **Reject base64 Secrets in Git as protection.**

   Base64 is reversible representation: the documentation demonstrates decoding credentials to readable values. Secrets are also unencrypted in etcd by default. Keep credentials out of Git and configure encryption at rest plus least-privilege RBAC. Restrict workload creation too: permission to create Pods—or Deployments—can expose any Secret in that namespace.

   Encryption requires API-server `--encryption-provider-config`, consistent configuration across control-plane hosts, and key-file access restricted to the API-server user. Existing Secrets must be rewritten to encrypt stored content; the documented migration requires an administrator able to read and write all Secrets. Verify encrypted storage and successful API decryption.  
   Sources: `tasks/configure-pod-container/pull-image-private-registry.md:170–174`; `concepts/configuration/secret.md:35–48`; `tasks/administer-cluster/encrypt-data.md:448–521,574–606`.

9. **StorageClass policy does not retroactively protect existing PVs.**

   Dynamically provisioned PVs inherit the class’s reclaim policy; the default is `Delete`. Existing PVs needing different behavior must be edited or patched individually. With supported plugins, `Delete` removes both the PV and backing storage. `Retain` preserves the released volume and data after PVC deletion, requiring administrator reclamation.

   StatefulSet deletion or downscaling normally retains template-created PVCs. Optional `persistentVolumeClaimRetentionPolicy` independently configures `whenDeleted` and `whenScaled`; both default to `Retain`. The documented prerequisite is `StatefulSetAutoDeletePVC` enabled on API server and controller manager. Choosing PVC deletion then exposes the volume to its own reclaim policy.  
   Sources: `concepts/storage/storage-classes.md:126–135`; `concepts/storage/persistent-volumes.md:178–211`; `concepts/workloads/controllers/statefulset.md:387–424`.

10. **Prioritize validation before enabling production changes.**

   First, remove Git credentials, validate encryption/RBAC, and audit existing database PV reclaim policies. Second, deploy and test network isolation, probes, shutdown handling, and resource sizing. Third, apply spreading and compatible rollout settings, then enable HPA with an explicitly chosen replica floor. Finally, rehearse drains, zone loss, rolling updates, missing metrics, and storage recovery.

   Approval must require application or cluster evidence for at least: longest-request completion during draining; remaining-zone and surge capacity; CNI enforcement; CPU utilization’s usefulness as a demand signal; and database recovery/durability. These documents establish mechanisms, not those outcomes. Spread can become imbalanced after removal, and terminating Pods can consume resources beyond rollout surge counts.  
   Sources: `concepts/scheduling-eviction/topology-spread-constraints.md:607–623`; `concepts/workloads/controllers/deployment.md:327–332`; `concepts/workloads/pods/pod-lifecycle.md:612–639`; `concepts/storage/persistent-volumes.md:178–211`.