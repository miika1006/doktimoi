**Decision: revise before production approval.** The proposed settings do not collectively guarantee five serving replicas, completed requests, confidential credentials, or database durability. Recommendations below are configuration choices; their operating limits require validation. All citations refer to local files under the supplied `docs` directory.

1. **PDB protection depends on the disruption.**

   **Node failure:** a PDB cannot prevent involuntary disruption, although unavailable Pods count against its budget. **Node drain:** an eviction-based drain respects the PDB and retries rejected evictions. With six healthy matching replicas, `minAvailable: 5` permits one voluntary disruption; it cannot protect against simultaneous failures or direct deletion. **Deployment update:** rolling-update unavailability counts against the budget, but the Deployment controller is not constrained by it. [Source: `concepts/workloads/pods/disruptions.md:92-145`.]

   Consequently, `maxUnavailable: 2` permits rollout availability to fall to four. Recommend `maxUnavailable: 0`, `maxSurge: 1`, with spare capacity; `maxUnavailable: 1` is the weaker compatible alternative at six desired replicas. These govern rollout behavior, not independent failures. [Source: `concepts/workloads/controllers/deployment.md:1183-1213`.]

2. **Spread explicitly, and choose the outage tradeoff.**

   Configure an API-matching selector, `topologyKey: topology.kubernetes.io/zone`, and `maxSkew: 1`. The topology key groups nodes by label value. With `DoNotSchedule`, skew measures the target domain’s matching-Pod count against the global minimum; placements exceeding the bound remain pending. `ScheduleAnyway` instead prefers placements reducing skew without making that constraint mandatory. [Sources: `concepts/scheduling-eviction/topology-spread-constraints.md:48-126`, `532-578`.]

   Recommend strict spreading during normal operation, targeting two replicas per zone. An unavailable zone does not automatically imply a particular rescheduling outcome: eligible domains depend on node affinity and taint policies. If `minDomains: 3` leaves only two eligible domains, the global minimum becomes zero, potentially blocking replacements. Omitting it behaves as one minimum domain; soft spreading prioritizes replacement capacity over balance. Neither repairs existing imbalance automatically. **Inference:** losing one zone from a 2/2/2 placement leaves four replicas, defeating a five-replica failure objective. [Sources: same file, `48-126`, `605-623`.]

3. **Separate startup, readiness, and liveness.**

   Use a startup probe whose `failureThreshold × periodSeconds` covers measured worst-case initialization. Liveness and readiness probes begin only after startup succeeds. Startup failure eventually kills the container, with restart governed by its restart policy. [Source: `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:1-48`, `311-347`.]

   Readiness should reflect ability to serve requests; becoming unready removes the Pod from Service load balancing without itself requesting a restart. Liveness should detect an unrecoverable condition, such as deadlock, rather than ordinary slow initialization. Recommend avoiding a database-outage liveness check that restarts every API replica: the documentation warns that incorrect liveness checks can cause cascading failures. Probe thresholds and dependency semantics remain application choices. [Source: same file, `1-48`.]

4. **Thirty seconds is a deadline, not a completion guarantee.**

   The grace-period countdown starts **before** `preStop`. The hook runs before the runtime sends TERM/SIGTERM to the container’s main process; hook execution consumes the same grace budget. A still-running hook can receive a one-off two-second extension. At expiry, remaining processes receive SIGKILL. [Sources: `reference/kubernetes-api/workload-resources/pod-v1.md:992-1012`; `concepts/workloads/pods/pod-lifecycle.md:584-610`, `612-650`.]

   Endpoint handling proceeds concurrently with local shutdown. Terminating endpoints remain represented temporarily, with `ready: false`, excluding regular traffic; `serving` supports draining-aware consumers. This does not establish that existing requests finish. Implement graceful shutdown and select a measured budget covering the hook and request completion, then test actual connection draining. [Source: `concepts/workloads/pods/pod-lifecycle.md:612-650`.]

5. **Resource requests and limits serve different purposes.**

   CPU requests inform scheduling and resource reservation; spare resources can permit usage above requests. CPU limits enforce throttling. Memory limits use reactive OOM killing, so exceeding a memory limit need not cause immediate termination. Set requests from measurements and limits with sufficient operational headroom; neither setting proves acceptable latency. [Sources: `concepts/configuration/manage-resources-containers.md:15-25`, `27-66`.]

   CPU-utilization HPA measures usage relative to requests, not limits. If relevant requests are missing from some containers, Pod CPU utilization is undefined and HPA cannot act on that metric. Verify effective requests for every relevant container and availability of the resource metrics API, commonly supplied by separately installed Metrics Server. [Source: `tasks/run-application/horizontal-pod-autoscale.md:40-220`.]

6. **HPA deliberately adjusts the raw ratio.**

   The starting calculation is the ceiling of current replicas multiplied by current-to-target metric ratio. Failed Pods are discarded; terminating Pods are ignored. Missing metrics are handled conservatively: assume 100% of target during downscale and 0% during upscale. For CPU, not-yet-ready Pods are set aside and, when considering upscale, conservatively treated as consuming 0% of target. [Source: `tasks/run-application/horizontal-pod-autoscale.md:40-220`.]

   Readiness handling uses configurable defaults of 30 seconds for initial readiness delay and five minutes for CPU initialization. Recalculation can cancel scaling if it reverses direction or enters tolerance, default 0.1. Downscale stabilization defaults to five minutes and selects the highest recommendation within that window. Reported utilization excludes these conservative adjustments, explaining differences between observed ratios and scaling decisions. [Source: same file, `40-220`.]

7. **Replace default allowance with explicit communication rules.**

   Apply default-deny ingress and egress, then allow approved callers to the API port, API traffic to the database port, required database peers, and DNS resolution. Select actual workload and namespace identities rather than broadly opening namespaces. DNS needs an explicit allowance under egress isolation. [Source: `concepts/security/multi-tenancy.md:208-234`.]

   Ingress and egress isolation are independent. Policies combine additively: a broad allow cannot be overridden by another restrictive policy. Pod-to-Pod connections need both source egress and destination ingress permission; replies to allowed connections are implicitly permitted. Node-origin traffic has documented exceptions. Enforcement requires a NetworkPolicy-capable networking plugin—creating objects alone does nothing. Validate positive and negative connectivity tests with the installed CNI. [Source: `concepts/services-networking/network-policies.md:45-81`.]

8. **Base64 is insufficient protection.**

   Reject base64-encoded credentials in Git: encoding is reversible representation, not confidentiality. The encryption tutorial explicitly shows decrypted API output still represented as base64 and describes decoding it. Encryption at rest protects stored cluster data; it does not protect a committed manifest. [Source: `tasks/administer-cluster/encrypt-data.md:534-588`.]

   Secrets are unencrypted in etcd by default. Enable encryption at rest, grant least-privilege RBAC access, and expose Secrets only to containers needing them. Restrict workload creation too: permission to create Pods, including indirectly through Deployments, enables reading Secrets in that namespace. Denying direct Secret reads alone is insufficient. Verify encryption in storage, not merely manifest configuration. [Sources: `concepts/configuration/secret.md:25-55`; `tasks/administer-cluster/encrypt-data.md:534-588`.]

9. **Retention belongs to existing PVs as well as future provisioning.**

   Changing a StorageClass reclaim policy does not retroactively change existing PV policies; inspect and edit those PVs separately. Dynamically provisioned PVs inherit the class policy, defaulting to `Delete`. `Retain` leaves a released volume and its data for manual reclamation after PVC deletion. Supported `Delete` implementations remove both PV and backing storage. Recommend explicit retention for database data pending an approved disposal procedure. [Sources: `concepts/storage/storage-classes.md:126-135`; `concepts/storage/persistent-volumes.md:185-210`.]

   StatefulSet deletion or scaling normally retains its PVCs. Optional `whenDeleted` and `whenScaled` policies can delete them after affected Pods terminate; using that feature requires the documented feature gate. This is separate from PV reclamation after PVC deletion. An actively used PVC’s deletion is postponed. [Sources: `concepts/workloads/controllers/statefulset.md:387-436`; `concepts/storage/persistent-volumes.md:123-176`.]

10. **Prioritize validation before exposure.**

   First, remove committed credential material, verify encryption/RBAC, and test network isolation. Second, establish database retention and test restoration before lifecycle changes. Third, validate probes, shutdown, rollout capacity, zone placement, and eviction-based drains. Finally, load-test CPU requests and HPA behavior, including missing metrics and slow startup. [Sources: `concepts/configuration/secret.md:25-55`; `concepts/services-networking/network-policies.md:45-81`; `concepts/storage/persistent-volumes.md:185-210`; `concepts/workloads/pods/disruptions.md:92-145`; `tasks/run-application/horizontal-pod-autoscale.md:40-220`.]

   Release gates must include **request-completion timing**, **surviving-zone capacity**, **CNI enforcement**, and **database recovery/data integrity**. The cited mechanisms do not establish those application- and cluster-specific outcomes. Dynamic provisioning, a PDB, or successful API admission is insufficient evidence of production safety.