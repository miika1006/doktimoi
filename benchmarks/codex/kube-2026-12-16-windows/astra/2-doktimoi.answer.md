**Decision: revise before production approval.** Six replicas and a Service do not establish end-to-end availability. The configuration below distinguishes documented controller behavior from recommendations and guarantees that still require testing. All citations refer to the supplied `docs/` corpus.

1. **PDB and rollout availability**

   `minAvailable: 5` does **not** guarantee five available replicas during node failure: involuntary disruptions cannot be prevented, although they count against the budget. During node drain, it constrains voluntary evictions **when the drain uses the Eviction API**; requests can be rejected and retried. Direct deletion bypasses that protection. Deployment rolling updates count against the budget but are not constrained by it. [Source: `concepts/workloads/pods/disruptions.md:92–148`.]

   With six desired replicas, `maxUnavailable: 2` permits rollout availability to fall to four. Recommend `maxUnavailable: 0`, `maxSurge: 1`, with spare capacity; `maxUnavailable: 1` is compatible with a five-replica rollout floor but leaves less margin. Both fields default to 25%; they cannot both be zero. These controls do not protect against simultaneous failures. [Source: `concepts/workloads/controllers/deployment.md:1189–1211`.]

2. **Zone placement and zone loss**

   Configure an API-specific selector, `topologyKey: topology.kubernetes.io/zone`, and `maxSkew: 1`. The topology key groups identically labelled nodes into domains. Under `DoNotSchedule`, skew limits the difference between the target domain’s matching-Pod count and the global minimum. With six schedulable replicas across three eligible zones, the intended distribution is two per zone. `DoNotSchedule` is the documented default; `ScheduleAnyway` prefers reduced skew but permits violations. [Source: `concepts/scheduling-eviction/topology-spread-constraints.md:78–134`.]

   Zone loss therefore initially leaves four replicas—an arithmetic consequence, not five-replica protection. Replacement placement depends on eligibility and capacity. Explicit `minDomains: 3` makes the global minimum zero when fewer than three eligible domains remain, potentially blocking replacements; omitted `minDomains` behaves as one. Choose strict spread versus degraded-zone placement deliberately. Taints are ignored in skew calculations by default, so an unavailable zone must not simply be assumed excluded. [Source: same file, `95–126`, `167–194`.]

3. **Probes for slow startup**

   Use a startup probe with `failureThreshold × periodSeconds` covering measured worst-case initialization. Until it succeeds, readiness and liveness probes are disabled. Repeated startup or liveness failure kills the container, followed by its restart policy. Use liveness for a condition that restarting can repair, such as a deadlock. [Sources: `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311–347`; `concepts/workloads/pods/pod-lifecycle.md:474–497`.]

   Readiness should reflect ability to serve requests, including necessary database access. Readiness failure removes the Pod from matching Service endpoints; it does not itself restart the container or guarantee completion of existing requests. Avoid turning a shared database outage into mass liveness restarts. Without readiness or liveness probes, their default state is success. [Sources: `concepts/workloads/pods/pod-lifecycle.md:479–497`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:43–48`.]

4. **Termination and long requests**

   The grace-period clock starts **before** `preStop`. The hook runs before the runtime sends TERM to the container’s main process. The default grace period is 30 seconds; an overrunning hook can receive a one-off two-second extension. Remaining processes receive SIGKILL when grace expires. Thus, hook execution consumes shutdown time rather than adding a separate allowance. [Sources: `reference/kubernetes-api/workload-resources/pod-v1.md:1008–1008`; `concepts/workloads/pods/pod-lifecycle.md:584–610`, `635–643`.]

   Endpoint updates occur concurrently: terminating EndpointSlice entries remain temporarily, with `ready: false`; `serving` can support draining. Thirty seconds does **not** guarantee request completion. Measure request duration, signal handling, hook time, and traffic-draining behavior; configure sufficient grace and implement application shutdown accordingly. [Source: `concepts/workloads/pods/pod-lifecycle.md:612–640`.]

5. **Resources and CPU-based HPA**

   Requests inform scheduling and resource reservation; they are not usage ceilings. CPU limits enforce throttling. Memory limits use reactive OOM killing, so exceeding a memory limit need not cause an immediate kill. If a limit exists without a request or admission default, Kubernetes copies the limit into the request. Set explicit, measured requests and limits rather than relying on that fallback. [Source: `concepts/configuration/manage-resources-containers.md:15–25`, `27–67`.]

   Utilization-based HPA measures CPU against requests. If relevant requests are missing from some containers, Pod CPU utilization is undefined and HPA takes no action for that metric. Resource metrics must also be available; Metrics Server is usually a separately deployed add-on. [Source: `tasks/run-application/horizontal-pod-autoscale.md:87–118`.]

6. **HPA damping and stabilization**

   HPA starts from `ceil(currentReplicas × currentMetric / desiredMetric)`, with default tolerance 0.1. It discards failed Pods, ignores deleting Pods, and sets aside missing metrics and qualifying not-yet-ready CPU samples. For missing metrics, recomputation assumes 100% of target during downscale and 0% during upscale; not-yet-ready Pods also dampen upscale using 0%. Reversed direction or a ratio within tolerance cancels scaling. [Source: `tasks/run-application/horizontal-pod-autoscale.md:129–202`.]

   Controller flags default to 30 seconds for `--horizontal-pod-autoscaler-initial-readiness-delay` and five minutes for `--horizontal-pod-autoscaler-cpu-initialization-period`. Downscale uses the highest recommendation within the default five-minute `--horizontal-pod-autoscaler-downscale-stabilization` window. Consequently, observed scaling can differ from both the raw ratio and displayed average utilization. [Source: same file, `167–218`.]

7. **Least-privilege networking**

   Apply default-deny policies with explicit `policyTypes: [Ingress, Egress]`. Then allow only required caller-to-API ingress, API-to-database connections on necessary ports, DNS queries, and identified operational dependencies. Validate actual DNS destinations and transport requirements. Default-deny plus explicit DNS allowance is documented guidance. [Sources: `concepts/services-networking/network-policies.md:254–262`; `concepts/security/multi-tenancy.md:210–234`.]

   Ingress and egress isolation are independent. Policies are additive unions: another broad allow policy defeats the intended restriction. Both source egress and destination ingress must permit a connection; replies are implicitly permitted. An enforcing network plugin/CNI is a prerequisite—creating policy objects alone has no effect. NetworkPolicy also has exceptions, including traffic from the Pod’s node. [Source: `concepts/services-networking/network-policies.md:45–81`.]

8. **Secrets and permissions**

   Base64 is reversible encoding, not confidentiality; reject encoded credentials in Git. Secrets are unencrypted in etcd by default. Enable encryption at rest, least-privilege Secret RBAC, and container-specific access. Restrict Pod and Deployment creation too: those permissions can expose any Secret in the namespace. [Source: `concepts/configuration/secret.md:34–48`, `303–307`, `450–463`.]

   Encryption requires API-server configuration through `--encryption-provider-config`, protected key-file permissions, and consistent configuration across API servers. Existing Secrets need rewriting; that migration requires an administrator able to read and write all Secrets. Verify encrypted storage and successful API decryption. Encryption at rest does not protect repository copies. [Source: `tasks/administer-cluster/encrypt-data.md:450–520`, `574–607`.]

9. **Storage reclamation and workload lifecycle**

   StorageClass policy supplies the policy for dynamically created PVs; its default is `Delete`. Changing the class is not a retroactive migration: existing PVs require individual edits or patches. After PVC deletion, `Retain` preserves the released PV and data for manual reclamation. Supported `Delete` implementations remove both the PV and backing storage. Active-use protection can postpone PVC removal. [Sources: `concepts/storage/storage-classes.md:128–135`; `concepts/storage/persistent-volumes.md:129–136`, `178–210`.]

   StatefulSet deletion/scaling is a separate decision: PVC retention defaults to `Retain`. Optional `whenDeleted` and `whenScaled` policies can delete template-created claims, subsequently invoking PV reclamation. The supplied procedure requires `StatefulSetAutoDeletePVC` enabled on API server and controller manager. Recommend explicit retention for database claims and inspection of existing PV policies. [Source: `concepts/workloads/controllers/statefulset.md:387–425`.]

10. **Prioritized rollout and validation checklist**

   First, remove repository credentials, restrict permissions, verify encryption, and protect database volumes. Second, deploy and test network isolation, including DNS. Third, establish measured startup/readiness checks, shutdown draining, resource settings, and functioning metrics. Finally, introduce conservative rollout settings and zone spreading, then exercise drain, rollout, and zone-failure scenarios. These priorities follow the mechanisms and prerequisites above. [Sources: `concepts/configuration/secret.md:34–48`; `concepts/storage/persistent-volumes.md:178–210`; `concepts/services-networking/network-policies.md:45–81`; `concepts/workloads/pods/disruptions.md:107–148`.]

   Approval still requires evidence for at least four limits the documents do not establish: actual request completion within grace; capacity and scheduling after zone loss; CPU scaling’s relationship to latency and database saturation; and database durability, failover, and recovery. Storage provisioning, probe fields, and replica counts do not prove those application-specific outcomes. [Relevant boundaries: `concepts/workloads/pods/pod-lifecycle.md:612–640`; `concepts/scheduling-eviction/topology-spread-constraints.md:95–126`; `tasks/run-application/horizontal-pod-autoscale.md:129–202`; `concepts/storage/persistent-volumes.md:178–210`.]