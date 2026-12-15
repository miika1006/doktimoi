**Decision: revise before production approval.** The proposed settings do not establish five-replica availability, completion of long requests, credential confidentiality, or database recoverability. Recommendations below are configuration choices; documented mechanisms and remaining validation requirements are distinguished explicitly. All citations refer to the supplied local `docs` directory.

**1. PDB protection and rollout configuration**

A `minAvailable: 5` PDB does **not** guarantee five available replicas under every disruption:

- **Node failure:** involuntary disruptions cannot be prevented by PDBs, although unavailable Pods count against the budget.
- **Node drain:** an Eviction API–based drain respects the budget and retries rejected evictions. With six healthy replicas, it can initially evict one. This requires compliant tooling; direct deletion bypasses that protection.
- **Rolling update:** Deployment updates are not constrained by PDBs, although their unavailable Pods count against the budget.

Sources: `docs/concepts/workloads/pods/disruptions.md:99–136`.

Replace `maxUnavailable: 2`, which permits four available replicas at desired count six, with `maxUnavailable: 1, maxSurge: 1`. Prefer `maxUnavailable: 0, maxSurge: 1` if spare capacity supports it. These constrain rollout behavior, not concurrent failures. Set HPA `minReplicas: 6` to preserve the intended baseline.

Sources: `docs/concepts/workloads/controllers/deployment.md:1189–1211`; `docs/reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:86–88`.

**2. Zone distribution and failure**

Use a selector matching the API replicas, `topologyKey: topology.kubernetes.io/zone`, and `maxSkew: 1`, targeting two replicas per zone. The topology key groups nodes by label value. With `DoNotSchedule`, skew limits the target domain’s matching-Pod count relative to the global minimum; violations leave incoming Pods unscheduled. `ScheduleAnyway` instead prefers placements reducing skew without enforcing that boundary.

Sources: `docs/concepts/scheduling-eviction/topology-spread-constraints.md:82–126,527–529`.

Choose the outage tradeoff explicitly. With hard spreading and `minDomains: 3`, fewer than three eligible domains makes the global minimum zero, potentially blocking replacement Pods in surviving zones. Omitting it behaves as `minDomains: 1`, but eligibility still depends on affinity and taint policies. Soft spreading favors replacement capacity over strict balance. Neither restores five immediately after losing a zone containing two replicas. Distribution is also not guaranteed to remain balanced after removals.

Sources: `docs/concepts/scheduling-eviction/topology-spread-constraints.md:107–126,169–185,605–619`.

**3. Probes for slow startup**

Configure a startup probe with `failureThreshold × periodSeconds` covering measured worst-case startup. It suppresses both readiness and liveness probes until success; their initial delays then begin. Use readiness to express ability to serve requests, including required database availability. Use liveness for application failures that restarting can resolve, rather than automatically restarting every instance during a database outage.

Startup or liveness failure at the configured threshold triggers container restart behavior. Readiness failure leaves the container running but marks it unready and removes its address from matching Service endpoints. This controls eligibility for traffic; it does not promise completion of existing requests.

Sources: `docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:315–318,398–422`; `docs/concepts/workloads/pods/pod-lifecycle.md:479–497,521–526`.

**4. Termination and long requests**

The grace-period deadline is established when deletion marks the Pod terminating. The kubelet runs `preStop` before sending TERM to container process 1; the hook consumes the same grace period. A still-running hook can receive a one-off two-second extension. Remaining processes receive SIGKILL when grace expires. Runtime image stop-signal settings can alter the usual SIGTERM signal.

Endpoint updates occur concurrently with shutdown. Terminating EndpointSlice entries are not immediately removed, but have `ready: false`; `serving` can support explicit connection draining.

Thirty seconds is therefore **not** a request-completion guarantee. Measure request duration and hook overhead, implement signal handling and draining, and select a sufficient grace period.

Sources: `docs/concepts/workloads/pods/pod-lifecycle.md:572–600,603–639`.

**5. Resource requests, limits, and CPU autoscaling**

CPU requests inform scheduling and provide the denominator for utilization-based HPA; they are not usage ceilings. Containers can exceed requests when resources permit. CPU limits enforce throttling, potentially slowing startup and requests. Memory limits use reactive OOM killing, not CPU-style throttling; exceeding a limit need not produce an immediate kill.

Specify measured requests for every relevant container. If requests remain missing, Pod CPU utilization is undefined and HPA cannot act on that metric. Inspect admitted Pods: when a limit exists without a request or admission default, Kubernetes copies the limit into the request.

Sources: `docs/concepts/configuration/manage-resources-containers.md:18–53,64–66`; `docs/tasks/run-application/horizontal-pod-autoscale.md:89–102`.

**6. HPA’s conservative adjustments**

HPA starts with the rounded-up replica count implied by current versus target utilization. It discards failed Pods and ignores terminating Pods, while setting aside missing metrics and relevant not-yet-ready CPU observations.

Missing metrics are conservatively assumed at 100% of target during downscale and 0% during upscale. Not-yet-ready Pods are additionally assumed at 0% when considering upscale. If recalculation reverses direction or falls within tolerance, scaling stops. Default tolerance is 10%; readiness classification uses configurable defaults of 30 seconds and a five-minute CPU initialization period.

Downscale stabilization defaults to five minutes and selects the highest recommendation within that window. Consequently, reported utilization and the raw ratio can differ from actual scaling decisions. Resource metrics availability is a prerequisite.

Sources: `docs/tasks/run-application/horizontal-pod-autoscale.md:115–116,132–216`.

**7. Least-privilege networking**

Apply default-deny ingress and egress, then narrowly allow approved callers to the API port, API Pods to the database port, required operational traffic, and DNS to the actual cluster resolver. Permit required DNS transports; the documented DNS Service exposes UDP and TCP port 53.

Ingress and egress isolation are independent. Policies combine additively: a broad allow policy defeats narrower restrictions. Pod-to-Pod connections require both source egress and destination ingress permission; replies to allowed connections are implicitly permitted.

A NetworkPolicy-capable networking implementation is mandatory: creating policy objects without enforcement has no effect. Validate resolver topology and actual connectivity rather than assuming selectors suffice.

Sources: `docs/concepts/services-networking/network-policies.md:45–81,254–262`; `docs/tasks/administer-cluster/dns-debugging-resolution.md:159–169`.

**8. Secrets protection**

Reject base64-encoded credentials in Git as a protection mechanism. The documentation explicitly describes base64 credentials as obscured, not secret. Enable Secret encryption at rest: Kubernetes otherwise stores Secrets unencrypted in etcd. Apply least-privilege RBAC and expose Secrets only to containers needing them.

Restrict workload-creation permissions too. Permission to create Pods—or indirectly Deployments—in a namespace can reveal any Secret there, even without direct Secret-read permission. Cluster encryption does not protect credential copies committed to Git; removing that exposure requires a separate credential-delivery decision.

Sources: `docs/concepts/configuration/secret.md:35–48,305–307`.

**9. Storage reclamation and StatefulSet retention**

Changing a StorageClass reclaim policy does not retroactively change existing PV policies. Dynamic PVs inherit the class policy when created; inspect and patch existing PVs separately. `Delete`, the default, removes the PV and backing storage for supporting plugins. `Retain` leaves released storage and its data for manual reclamation.

PVC deletion initiates this lifecycle, although active-use protection delays removal. StatefulSet deletion or downscaling normally retains PVCs. Explicit `persistentVolumeClaimRetentionPolicy` settings can instead delete template-created claims through separate `whenDeleted` and `whenScaled` choices, subject to the documented feature prerequisite. PVC retention and PV reclamation are distinct decisions.

Sources: `docs/concepts/storage/storage-classes.md:126–135`; `docs/concepts/storage/persistent-volumes.md:123–135,179–210`; `docs/concepts/workloads/controllers/statefulset.md:391–423`.

**10. Prioritized rollout and validation checklist**

1. **Protect credentials and data:** establish Secret encryption/RBAC, inspect existing PV policies, choose explicit retention, and test database restoration.
2. **Establish prerequisites:** verify policy enforcement, DNS allowances, resource metrics, zone labels, and surge capacity.
3. **Configure workload behavior:** deploy probes, measured resources, conservative rolling updates, HPA bounds, zone spreading, and request-aware termination.
4. **Exercise failures before release:** test drains, rolling updates, zone loss, missing metrics, denied connections, long-request shutdown, and PVC lifecycle operations.

These tests follow the documented boundaries above: `docs/concepts/services-networking/network-policies.md:45–81`; `docs/tasks/run-application/horizontal-pod-autoscale.md:160–216`; `docs/concepts/workloads/pods/disruptions.md:107–136`.

Unproven limits include application drain correctness, CPU utilization’s usefulness as a demand signal, surviving-zone capacity, and database recovery time/data loss. Dynamic provisioning does not establish database failover: topology-constrained storage can make Pods unschedulable; supported `WaitForFirstConsumer` provisioning addresses initial placement, not application recovery guarantees.

Sources: `docs/concepts/workloads/pods/pod-lifecycle.md:619–639`; `docs/concepts/storage/storage-classes.md:171–195`.