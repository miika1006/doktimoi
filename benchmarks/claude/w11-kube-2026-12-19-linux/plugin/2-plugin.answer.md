# Decision memo: six-replica API on Kubernetes v1.32

**Recommendation: do not approve the design as written.** Five parts need to change: the PDB and rollout settings, probes, the termination window, Secrets handling and networking. The storage reclaim policy needs an explicit decision.

Paths below are relative to `docs/`. Each point is labelled as a **Guarantee** (stated behaviour), **Config** (a setting the team chooses), **Prereq** (something that must already be in place) or **Gap** (the docs don't establish it). "Inference" marks my own reasoning, which has no citation.

### 1. Does the PDB keep five replicas available?
No. It does not hold in any of the three cases.
- **Node failure (Guarantee):** a node failure is an involuntary disruption (`concepts/workloads/pods/disruptions.md:26-34`). A PDB cannot prevent these, although they do count against its budget (`…disruptions.md:130-131`).
- **Node drain (Guarantee, conditional):** `kubectl drain` uses the Eviction API. When eviction would break the budget, it is rejected and retried until a timeout (`…disruptions.md:107-121`). This only protects you if the tooling actually calls the Eviction API rather than deleting Pods directly (`…disruptions.md:107-109`). The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy so drains are not blocked (`…disruptions.md:139-142`). If the budget allows zero evictions, the drain never completes (`tasks/run-application/configure-pdb.md:157-161`).
- **Rolling update (Guarantee):** a Deployment is *not limited* by its PDB during a rolling update. Pods taken down by the update still use up the budget (`…disruptions.md:133-137`). With `maxUnavailable: 2`, the Deployment can drop to 4 available Pods regardless of the PDB (`concepts/workloads/controllers/deployment.md:1191-1199`).
- **Recommended config:** `maxUnavailable: 0` with `maxSurge: 1` (or 2). Both cannot be 0 together (`…deployment.md:1191-1206`). Keep `minAvailable: 5`, which lets a drain evict one Pod at a time (`…disruptions.md:118-121`), and make sure surge capacity exists.

### 2. Spreading across zones
- **Config:** set `topologyKey: topology.kubernetes.io/zone` and `maxSkew: 1`. `maxSkew` is the largest allowed difference between a zone's matching Pod count and the global minimum. `topologyKey` groups nodes into domains by label value (`concepts/scheduling-eviction/topology-spread-constraints.md:82-93, 117-122`).
- **`DoNotSchedule` (the default):** if the constraint can't be met, the Pod stays Pending. **`ScheduleAnyway`:** the Pod is placed anyway, preferring nodes that reduce skew (`…:123-126, 292-295`). The scheduler won't make an imbalance worse, but the cluster can still be imbalanced (`reference/kubernetes-api/workload-resources/pod-v1.md:230-233`).
- **`minDomains`** can only be used with `DoNotSchedule`. When there are fewer eligible domains than `minDomains`, the global minimum is treated as 0 (`…topology-spread-constraints.md:95-115`).
- **Zone outage (inference):** with `DoNotSchedule` and `minDomains: 3`, replacement Pods may stay Pending while a zone is down. `ScheduleAnyway` keeps capacity but loses the spread. **Gap:** the retrieved docs do not say how spread is restored after a zone recovers. Test this.

### 3. Probes for slow startup
- **Guarantee:** while a startup probe is defined, all other probes are disabled until it succeeds. If the startup or liveness probe fails, the container is killed and restarted under its restart policy. If readiness fails, the Pod's IP is removed from Service endpoints (`concepts/workloads/pods/pod-lifecycle.md:476-500`). Liveness and readiness delays only start after the startup probe succeeds (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:398-402`).
- **Config:** a startup probe with `failureThreshold × periodSeconds` longer than the worst-case startup time; the docs' example is 30×10s (`…probes.md:322-340`). Use a readiness probe for traffic. Use a liveness probe on a cheap endpoint with a higher `failureThreshold`, so the Pod is marked not-ready before it is killed (`…probes.md:19-21`).

### 4. Termination order
- **Guarantee:** the Pod is marked Terminating. If a `preStop` hook exists, it runs first, inside the grace period, which defaults to 30s. If the hook overruns, there is a one-off 2s extension. The kubelet then sends TERM to PID 1, and sends SIGKILL to anything still running when the grace period ends (`concepts/workloads/pods/pod-lifecycle.md:584-640`).
- **Endpoints:** at the same time, terminating endpoints get `ready=false`, so regular traffic stops being sent to them. `serving` still reports actual readiness, which supports connection draining (`…pod-lifecycle.md:612-631`; `concepts/services-networking/endpoint-slices.md:102-117`).
- Eviction honours `terminationGracePeriodSeconds` (`…disruptions.md:143-145`).
- **Gap:** nothing guarantees 30s is enough for long requests. If `preStop` needs more time, you must raise the grace period (`…pod-lifecycle.md:598-601`). Size it from the measured request p99 plus the drain delay.

### 5. Resources
- **Guarantee:** CPU limits are enforced by throttling, which is a hard cap. Memory limits are enforced reactively by OOM kills, which only happen under memory pressure (`concepts/configuration/manage-resources-containers.md:36-61`).
- **HPA:** CPU utilization is measured as a percentage of *requested* CPU (`reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v1.md:90-92`). The alternative is a raw `AverageValue` target (`tasks/run-application/horizontal-pod-autoscale-walkthrough.md:269-271`). **Inference:** with no CPU requests, utilization-based HPA has no denominator. **Gap:** the retrieved text doesn't state the exact failure behaviour. Set requests on every container.

### 6. HPA behaviour
- **Guarantee:** Pods being deleted are ignored and failed Pods are discarded. Pods with missing metrics, and (for CPU) Pods that aren't ready yet, are set aside (`tasks/run-application/horizontal-pod-autoscale.md:150-166`). Missing metrics are then counted as 100% of target when scaling down and 0% when scaling up. Not-ready Pods are counted as 0% when scaling up. If the adjusted result reverses direction or falls within tolerance, nothing happens (`…:179-202`; default tolerance 0.1 at `…:140-148`).
- **Defaults:** the readiness windows are 30s and 5 min (`…:167-178`). Scale-down uses a 300s stabilization window; scale-up has none and adds at most 100% or 4 Pods per 15s (`…:457-486`). Because of these rules, actual scaling can differ from the raw ratio.
- **Inference:** slow startup makes this dampening matter more.

### 7. Network policy
- **Prereq:** policies only take effect if the network plugin implements NetworkPolicy (`concepts/services-networking/network-policies.md:47-49`).
- **Guarantee:** ingress and egress isolation are separate. A Pod becomes isolated in a direction once any policy that selects it lists that direction. Allow rules from multiple policies add together. Replies are allowed automatically (`…:53-73`). A connection needs both the source's egress *and* the destination's ingress to allow it (`…:79-81`).
- **Config:** start with a default deny for both directions (`…:256-262`). Then allow ingress from the Service's clients and egress to the database port.
- **DNS (inference):** once egress is isolated, DNS is blocked unless explicitly allowed. **Gap:** the retrieved docs don't give a DNS rule.
- Deny behaviour is only guaranteed for TCP, UDP and SCTP (`…:276-279`). Some fields, such as `endPort`, depend on CNI support (`…:300-307`).

### 8. Secrets
- **Guarantee:** base64 is not protection. The docs call it "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default. Anyone who can create a Pod, or indirectly a Deployment, can read any Secret in that namespace (`…secret.md:35-40`).
- **Config:** turn on encryption at rest, use least-privilege RBAC, limit which containers can see each Secret, and consider an external store (`…secret.md:42-49`). The encryption config file itself holds keys and must be locked down on the control plane (`tasks/administer-cluster/encrypt-data.md:417-422`).
- The `edit` role can run Pods as any ServiceAccount (`reference/access-authn-authz/rbac.md:667-672`).
- **Inference:** keep base64 Secrets out of Git.

### 9. Storage reclaim policy
- **Guarantee:** dynamically provisioned PVs inherit their StorageClass's reclaim policy, which defaults to `Delete`. Manually created PVs keep whatever policy they were given at creation (`concepts/storage/storage-classes.md:128-135`).
- **Existing PVs:** to change one, you must edit or patch the PV itself (`concepts/storage/persistent-volumes.md:203-210`). **Inference:** changing the StorageClass does not update PVs that already exist.
- **`Retain`:** after the PVC is deleted, the PV becomes "released" and the data stays; cleanup is manual (`…persistent-volumes.md:186-199`). **`Delete`:** removes both the PV and the backing storage asset (`…:203-206`).
- **StatefulSet:** the PVC retention policy only applies when the StatefulSet is deleted or scaled down, and it defaults to `Retain`. A replacement Pod after a node failure re-attaches to the same PVC (`concepts/workloads/controllers/statefulset.md:417-423`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-143`).

### 10. Prioritized checklist
1. Fix the rollout: `maxUnavailable: 0`, `maxSurge ≥ 1`, keep the PDB, use the `AlwaysAllow` unhealthy-Pod eviction policy, and confirm drains go through the Eviction API (Q1).
2. Turn on encryption at rest, tighten RBAC (including who can create Pods), and remove Secrets from Git (Q8).
3. Add startup, readiness and liveness probes sized to measured startup time (Q3).
4. Add a `preStop` hook and set the grace period above the longest request time; test drains under load (Q4).
5. Set CPU and memory requests on every container, set memory limits, and decide deliberately on CPU limits (Q5–6).
6. Confirm the CNI supports NetworkPolicy, then apply default deny plus allows for the database, clients and DNS; test both ends of each connection (Q7).
7. Add zone topology spread and run a zone-loss drill (Q2).
8. Set `Retain` on the database StorageClass, and patch existing PVs (Q9).

**Limits that still need application or cluster testing (not guaranteed by these docs):** whether long requests finish within the grace period; whether enough capacity remains for surge and rescheduling after losing a zone; whether the CNI enforces policies (and `endPort`/SCTP); the database's tolerance for failover; HPA behaviour during slow startup; and backup/restore of retained volumes.