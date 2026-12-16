**Decision: revise before production approval.** The proposed settings do not guarantee five available replicas, completed requests during shutdown, protected credentials, or database recovery. Recommendations below are configuration choices; cited Kubernetes behavior is conditional on the stated prerequisites. Paths are relative to the supplied corpus root.

1. **PDB protection depends on the disruption.**

   **Node failure:** no guarantee. Involuntary disruptions cannot be prevented by a PDB, although unavailable Pods count against it. **Node drain:** `minAvailable: 5` constrains voluntary evictions through the Eviction API; with six healthy replicas, one can be evicted before replacement availability is needed. Drain can block or time out. Direct deletion bypasses this protection. **Deployment update:** the controller is not constrained by the PDB, so `maxUnavailable: 2` permits availability to fall to four.

   Recommend `maxUnavailable: 0`, `maxSurge: 1`, with capacity for the additional Pod; `maxUnavailable: 1` is also compatible with a five-replica rollout floor at six desired replicas. Neither protects against concurrent failures. Keep the HPA minimum at six if that baseline is required.

   Sources: `docs/concepts/workloads/pods/disruptions.md:99–136`; `docs/concepts/workloads/controllers/deployment.md:1189–1211`.

2. **Spread across zones, with an explicit outage tradeoff.**

   Configure a matching application selector, `topologyKey: topology.kubernetes.io/zone`, and `maxSkew: 1`. The topology key groups nodes by label value. With `DoNotSchedule`, skew limits the target domain’s matching-Pod count relative to the global minimum; violations leave Pods unscheduled. `ScheduleAnyway` instead prefers placements that reduce skew without enforcing that bound.

   For strict three-zone placement, choose `DoNotSchedule` and `minDomains: 3`. If eligible domains fall below three, the global minimum becomes zero, potentially blocking replacements in surviving zones. For availability-first failover, consider `ScheduleAnyway`, accepting imbalance. An unavailable zone’s treatment depends on remaining nodes, labels, taints, and inclusion policies. Losing two replicas from a 2/2/2 distribution leaves four; spread does not guarantee five survivors or automatic rebalancing.

   Sources: `docs/concepts/scheduling-eviction/topology-spread-constraints.md:82–128,179–199,607–619`.

3. **Use startup protection, readiness for serviceability, and liveness for recovery.**

   Configure a startup probe whose `failureThreshold × periodSeconds` covers measured worst-case initialization. Other probes remain disabled until startup succeeds. Exhausted startup or liveness failure thresholds trigger container termination/restart according to restart policy.

   Readiness should test whether the API can serve requests, including required database dependency availability. Failed readiness leaves the container running but removes its eligibility for Service traffic. Use liveness for an application condition that restarting can repair, such as a deadlock; making transient database failure a liveness failure risks unnecessary restarts. Probe timings and endpoint semantics require application testing.

   Sources: `docs/concepts/workloads/pods/pod-lifecycle.md:479–497`; `docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311–358,412–422`.

4. **Thirty seconds is a shutdown budget, not a completion guarantee.**

   The grace-period clock starts **before** `preStop`. The kubelet runs that hook, then asks the runtime to send TERM to the container’s main process. Hook execution consumes the same budget; an overlong hook may receive a one-off two-second extension. Remaining processes receive SIGKILL when grace expires.

   Endpoint updates happen concurrently with shutdown. Terminating endpoints are not immediately removed from EndpointSlices, but have `ready: false`; consumers can use `serving` for draining. This is not a documented guarantee that every existing request completes or traffic propagation is instantaneous. Implement draining and size grace for hook execution, longest supported requests, and cleanup, then validate under load.

   Sources: `docs/reference/kubernetes-api/workload-resources/pod-v1.md:1008`; `docs/concepts/workloads/pods/pod-lifecycle.md:581–639`.

5. **Requests and limits have different purposes.**

   CPU requests inform scheduling and provide the denominator for utilization-based HPA. A request is not a usage ceiling: available resources can permit higher consumption. CPU limits enforce throttling; memory limits use reactive OOM killing, so exceeding memory limits does not necessarily cause immediate termination.

   Set explicit, measured CPU requests for every relevant container. If relevant requests are missing, Pod CPU utilization is undefined and HPA takes no action for that metric. Inspect admitted configuration: when a limit exists without a request or admission default, Kubernetes copies the limit into the request. Select limits through load tests that expose throttling, latency, and memory peaks.

   Sources: `docs/concepts/configuration/manage-resources-containers.md:18–53,64–66`; `docs/tasks/run-application/horizontal-pod-autoscale.md:89–102`.

6. **HPA deliberately adjusts the raw ratio.**

   The starting calculation is `ceil(currentReplicas × currentMetricValue / desiredMetricValue)`, with default tolerance 0.1. Missing metrics are set aside, then conservatively assumed to represent 100% of target during downscale and 0% during upscale. CPU metrics for not-yet-ready Pods are also set aside; those Pods are assumed at 0% when considering upscale, damping expansion.

   Readiness handling uses configurable defaults of 30 seconds for initial readiness delay and five minutes for CPU initialization. If recalculation reverses direction or falls within tolerance, scaling is skipped. Downscale stabilization defaults to five minutes, selecting the highest recommendation in that window. Reported utilization excludes these conservative adjustments, explaining apparent discrepancies.

   Source: `docs/tasks/run-application/horizontal-pod-autoscale.md:132–218`.

7. **Replace default allow with tested, explicit communication paths.**

   Apply default-deny ingress and egress, then allow approved callers to the API port, API egress to the database port, and corresponding database ingress. Ingress and egress isolation are independent; policies selecting a Pod combine additively. A broad allow elsewhere remains effective. Both source egress and destination ingress must permit a connection; replies to permitted connections are implicitly allowed.

   Permit DNS egress to the actual cluster resolver, including its required protocols; the documented DNS Service exposes UDP and TCP port 53. Verify namespace/Pod selectors and resolver architecture locally. A CNI/network controller implementing NetworkPolicy is a prerequisite: creating policy objects alone can have no effect.

   Sources: `docs/concepts/services-networking/network-policies.md:47–81,210–259`; `docs/tasks/administer-cluster/dns-debugging-resolution.md:158–173`.

8. **Base64 Secrets do not belong in Git as a protection mechanism.**

   Base64 obscures data; it does not make it secret. Reject the proposed credential storage approach. Enable Secret encryption at rest, restrict etcd access, apply least-privilege RBAC, and expose credentials only to necessary containers. Encryption at rest protects the cluster datastore, not copies committed to Git.

   Restrict workload creation as well as direct Secret reads: permission to create a Pod in a namespace—including indirectly through a Deployment—can allow access to any Secret there. Therefore, denying `get secrets` alone is insufficient. Verify actual permissions and encryption configuration rather than assuming Secret objects supply confidentiality.

   Sources: `docs/concepts/configuration/secret.md:35–48,286–306,455–456`.

9. **Existing PVs retain their own reclaim policy.**

   Dynamically provisioned PVs inherit the StorageClass reclaim policy, defaulting to `Delete`. Changing the class is not a retroactive change to existing PVs; inspect and explicitly edit those PVs.

   After PVC deletion, `Retain` leaves the PV and data for manual reclamation. For supporting plugins, `Delete` removes both the PV and backing storage. StatefulSet deletion/scaling is a separate decision: default PVC retention is `Retain`. Configured `whenDeleted: Delete` or `whenScaled: Delete` can delete template-created PVCs, subsequently invoking PV reclamation. Verify feature availability before relying on those controls. Recommend explicit retention for database data until recovery procedures are proven.

   Sources: `docs/concepts/storage/storage-classes.md:126–135`; `docs/concepts/storage/persistent-volumes.md:178–210`; `docs/concepts/workloads/controllers/statefulset.md:391–423`.

10. **Prioritize validation before expanding rollout.**

   **First**, remove the Git credential exposure, verify encryption/RBAC, and audit existing database PV reclaim policies. **Second**, enforce and test network isolation, DNS, and database connectivity. **Third**, configure probes, draining, resource requests, HPA, zone spreading, and the compatible rollout strategy. **Finally**, exercise rollout, drain, node/zone loss, metric loss, and database recovery before production expansion.

   Approval requires evidence for at least these limits: worst-case startup duration; successful long-request draining; surviving-zone and surge capacity; actual NetworkPolicy enforcement; and database recovery/data durability. These documents establish mechanisms, not those application or cluster outcomes. Also verify the resource metrics API: Metrics Server ordinarily requires separate deployment.

   Sources: `docs/tasks/run-application/horizontal-pod-autoscale.md:89–118`; `docs/concepts/workloads/pods/pod-lifecycle.md:619–639`; `docs/concepts/scheduling-eviction/topology-spread-constraints.md:607–623`; `docs/concepts/services-networking/network-policies.md:47–49`; `docs/concepts/storage/persistent-volumes.md:185–210`.