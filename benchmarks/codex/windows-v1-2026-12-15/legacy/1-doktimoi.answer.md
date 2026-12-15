**Decision: revise before production approval.** The proposed settings do not establish five available replicas through every disruption, request completion during shutdown, or database durability. Recommendations below are configuration choices; their effectiveness requires application and cluster validation. Citations are local paths relative to the supplied `docs` directory.

1. **PDB protection depends on the disruption.**

   **Node failure:** `minAvailable: 5` cannot prevent involuntary disruption; failed Pods count against the budget. **Node drain:** tools using the Eviction API respect the budget, rejecting and retrying evictions that would violate it. This constrains voluntary eviction, not concurrent failures. Direct Pod deletion bypasses PDBs. **Deployment rollout:** unavailable rollout Pods count against the budget, but Deployment updates are not constrained by it.

   With six desired replicas, `maxUnavailable: 2` permits rollout availability to fall to four. Recommend `maxUnavailable: 1`, `maxSurge: 1`, sufficient surge capacity, and an autoscaling floor consistent with six replicas. These choices align planned rollout disruption with five available replicas; they do not guarantee survival of simultaneous failures.

   Sources: `concepts/workloads/pods/disruptions.md:92-145`, `:59-63`; `concepts/workloads/controllers/deployment.md:1183-1213`.

2. **Spread explicitly across zones, with a deliberate outage tradeoff.**

   Recommend an API label selector, `topologyKey: topology.kubernetes.io/zone`, and `maxSkew: 1`, targeting two replicas per zone. The topology key groups nodes by label value. With `DoNotSchedule`, skew limits the difference between the target domain’s matching Pod count and the global minimum. `ScheduleAnyway` instead prefers placements reducing skew, allowing imbalance when other scheduling requirements permit.

   An unavailable zone does not imply automatic recovery elsewhere: eligibility, remaining node capacity, and constraints determine placement. Optional `minDomains: 3` requires `DoNotSchedule`; if fewer than three domains are eligible, the global minimum becomes zero, potentially blocking replacements. Omitting it behaves as one minimum domain. Choose strict spread or degraded-zone scheduling deliberately. Constraints also do not guarantee balance after Pod removal.

   Sources: `concepts/scheduling-eviction/topology-spread-constraints.md:76-133`, `:335-354`, `:604-623`.

3. **Use separate startup, readiness, and liveness meanings.**

   Configure a startup probe whose `failureThreshold × periodSeconds` covers measured worst-case initialization. Other probes remain disabled until startup succeeds. Startup failure beyond its allowance kills the container, subject to restart policy.

   Readiness should represent ability to serve requests, including necessary database availability; failure removes the Pod from matching Service endpoints without requiring a restart. Liveness should detect conditions a restart can repair, such as deadlock. Avoid making a temporary database outage a liveness failure: that is an application design recommendation. Startup success enables readiness and liveness; readiness success is not a prerequisite for liveness.

   Sources: `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-388`; `concepts/workloads/pods/pod-lifecycle.md:474-500`.

4. **Thirty seconds is a shutdown allowance, not a completion guarantee.**

   The grace-period clock starts **before** `preStop`. For a nonzero grace period, kubelet runs the hook before requesting container termination, normally through SIGTERM; image stop-signal settings can differ. A hook still running at expiry receives a small, one-off two-second extension. Remaining processes ultimately receive SIGKILL.

   Concurrently, terminating Service endpoints remain visible in EndpointSlices but have `ready: false`, excluding regular traffic. Consumers implementing draining can inspect `serving`. This is not a synchronous guarantee that every request has finished. Measure hook duration, endpoint propagation, longest supported requests, and database cleanup; size the grace period and application draining behavior accordingly.

   Sources: `reference/kubernetes-api/workload-resources/pod-v1.md:992-1010` (**Container → Lifecycle**); `concepts/workloads/pods/pod-lifecycle.md:559-640`.

5. **Requests and limits serve different purposes.**

   CPU requests inform scheduling capacity and typically CPU allocation weight under contention. They are not usage ceilings: containers can exceed requests when resources permit. CPU limits impose throttling; memory limits are enforced reactively through OOM killing, not equivalent throttling or guaranteed immediate termination at the threshold.

   Set explicit, measured CPU requests for every relevant container. Utilization-based HPA computes usage relative to requests; if some containers lack the relevant request, Pod CPU utilization is undefined and HPA takes no action for that metric. A configured limit can become the request when no request or admission default exists, so inspect effective specifications.

   Sources: `concepts/configuration/manage-resources-containers.md:27-67`, `:230-263`; `tasks/run-application/horizontal-pod-autoscale.md:86-105`.

6. **HPA deliberately moderates the raw ratio.**

   The basic calculation is the ceiling of current replicas multiplied by current/target metric. HPA sets missing metrics aside, then conservatively assumes those Pods consume 100% of target during downscale and 0% during upscale. Not-yet-ready Pods can also be treated as consuming 0% when considering upscale.

   CPU readiness handling uses configurable windows: defaults are 30 seconds for initial readiness delay and five minutes for CPU initialization. Recalculation can cancel scaling if it reverses direction or falls within tolerance, default 0.1. Downscale stabilization selects the highest recommendation within the default five-minute window. Reported utilization excludes these conservative adjustments, explaining apparent discrepancies. Verify the resource metrics API; Metrics Server normally requires separate deployment.

   Source: `tasks/run-application/horizontal-pod-autoscale.md:112-217`.

7. **Replace default allow with tested, explicit communication paths.**

   Establish default-deny ingress and egress, then allow approved callers to the API, API access to the database’s required ports, and necessary DNS queries. Include operational dependencies discovered during testing.

   Isolation is directional: an ingress policy does not isolate egress. Policies combine additively, so a permissive policy can defeat intended restrictions; later deny policies do not override it. Pod-to-Pod connections need both source egress and destination ingress permission. Replies to allowed connections are implicitly allowed. Enforcement requires a network-policy-capable CNI; otherwise resources can be ignored. Verify actual DNS destinations and allowed protocols in this cluster.

   Sources: `concepts/services-networking/network-policies.md:51-81`, `:214-252`; `concepts/security/multi-tenancy.md:208-234`.

8. **Base64 is insufficient protection.**

   Reject base64-encoded credentials in Git. The documentation demonstrates decoding registry Secret credentials and explicitly describes that representation as obscured, not secret. Encoding therefore supplies no confidentiality for the proposed repository workflow.

   Secrets are stored unencrypted in etcd by default. Enable encryption at rest, verify it, and rewrite existing Secrets so encryption covers previously stored objects. Apply least-privilege RBAC and expose Secrets only to necessary containers. Restrict workload creation too: permission to create Pods—or Deployments—in a namespace can provide access to any Secret there. Encryption at rest does not remove that authorization risk.

   Sources: `concepts/configuration/secret.md:20-53`, `:240-307`; `tasks/administer-cluster/encrypt-data.md:590-614`.

9. **PV reclaim policy and StatefulSet retention are distinct.**

   StorageClass policy supplies the reclaim policy for dynamically created PVs; its default is `Delete`. Changing the class is not a retrofit of existing PV policies: inspect and edit existing PVs explicitly. `Retain` leaves released storage and data for manual reclamation after PVC deletion. Supported `Delete` implementations remove both PV and backing storage.

   StatefulSet deletion or downscaling normally retains PVCs. Optional `persistentVolumeClaimRetentionPolicy` can delete them separately through `whenDeleted` and `whenScaled`; the conceptual documentation requires `StatefulSetAutoDeletePVC` enabled on API server and controller manager. Subsequent PVC deletion invokes PV reclamation. Dynamic provisioning also requires a configured StorageClass and the documented admission prerequisite; it alone establishes no database recovery guarantee.

   Sources: `concepts/storage/storage-classes.md:126-135`; `concepts/storage/persistent-volumes.md:60-89`, `:178-211`; `concepts/workloads/controllers/statefulset.md:387-423`.

10. **Prioritize validation before enabling automatic disruption.**

   **First**, remove repository credentials, verify encryption/RBAC, and audit actual PV reclaim and PVC retention settings. **Second**, validate CNI enforcement, DNS, metrics availability, zone labels, and capacity. **Third**, measure startup and shutdown, configure probes/resources, then enable compatible rollout and HPA settings. **Finally**, exercise node drain, node loss, zone loss, missing metrics, database outage, and long-request termination under load.

   Production acceptance must establish at least these limits: five replicas’ actual serving capacity; request completion within shutdown time; replacement capacity during zone loss; and database recovery from retained or restored storage. These documents describe mechanisms, not those application-specific outcomes.

   Sources: `concepts/workloads/pods/disruptions.md:125-145`; `concepts/workloads/pods/pod-lifecycle.md:584-640`; `concepts/scheduling-eviction/topology-spread-constraints.md:604-623`; `concepts/storage/persistent-volumes.md:178-211`.