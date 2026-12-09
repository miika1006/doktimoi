Evidence is gathered; I'm writing the memo now.

# Decision memo: API Deployment production readiness (Kubernetes v1.32)

**Recommendation: do not approve the design yet.** Several of the proposed settings assume guarantees the documentation does not give. Labels used below: **[G]** documented guarantee or behaviour, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs. All paths are relative to `docs/`.

## 1. PDB minAvailable: 5

- **Node failure:** **[G]** A PDB cannot prevent involuntary disruptions, though they still count against the budget (`concepts/workloads/pods/disruptions.md:129-130`). Hardware loss, VM deletion and node partition are listed as involuntary (`disruptions.md:21-38`). If a zone fails, two of the six Pods are lost and availability drops to 4.
- **Node drain:** **[G]** `kubectl drain` uses the Eviction API. Eviction requests can be rejected and are retried until a timeout (`disruptions.md:107-116`). With 6 intended replicas and minAvailable 5, only one Pod can be evicted at a time (`disruptions.md:118-121`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:61-64`). **[C]** Set `unhealthyPodEvictionPolicy: AlwaysAllow` so that a misbehaving Pod does not block a drain (`disruptions.md:138-141`).
- **Rolling update:** **[G]** Deployments are not limited by PDBs during rolling upgrades. Those Pods still count against the budget (`disruptions.md:133-137`). With `maxUnavailable: 2`, availability can fall to 4 of 6 (`concepts/workloads/controllers/deployment.md:1189-1199`). A drain that runs during the rollout will then be blocked.
- **Recommended rollout:** **[C]** `maxUnavailable: 0` with `maxSurge: 1`. `maxSurge` cannot be 0 when `maxUnavailable` is 0 (`deployment.md:1201-1206`). Also set `progressDeadlineSeconds` above `minReadySeconds` (`deployment.md:1312-1321`). **[P]** The cluster needs spare capacity for the surge Pod.

## 2. Zone spreading

**[C]** Use `topologySpreadConstraints` with `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1` and a labelSelector that matches the Deployment. Add `matchLabelKeys: [pod-template-hash]` so the spread is calculated per revision (`concepts/scheduling-eviction/topology-spread-constraints.md:60-71`, `150-160`).

**[G]** What the fields do:
- **maxSkew** is the largest allowed difference between a domain's Pod count and the global minimum (`topology-spread-constraints.md:81-91`).
- **topologyKey** names a node label. Nodes with the same value for it form one domain (`topology-spread-constraints.md:117-122`).
- **DoNotSchedule** (the default) leaves the Pod unscheduled if placing it would break the skew. **ScheduleAnyway** schedules it anyway and only prefers placements that reduce skew (`topology-spread-constraints.md:124-126`). The scheduler will not make an imbalance worse (`reference/kubernetes-api/workload-resources/pod-v1.md:227-233`).

**When a zone is unavailable:**
- **[G]** Constraints are not re-enforced when Pods are removed, so the distribution can become imbalanced (`topology-spread-constraints.md:605-610`).
- **[G]** The scheduler knows only the domains that currently have nodes. A zone scaled to zero nodes is ignored (`topology-spread-constraints.md:614-622`).
- **[N, inference]** With DoNotSchedule, replacement Pods may stay Pending while the zone is down. ScheduleAnyway keeps capacity at the cost of balance. The docs do not state recovery timing.

## 3. Probes for slow startup

**[C]** Use a `startupProbe` whose `failureThreshold × periodSeconds` covers the worst-case startup time. The docs' example is 30 × 10 = 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`). Add a `readinessProbe` and a cheap `livenessProbe`. The liveness probe should use a higher failureThreshold than readiness, so the Pod shows as not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).

**[G]** Probe behaviour (`concepts/workloads/pods/pod-lifecycle.md:474-500`):
- All other probes are disabled until the startup probe succeeds. Liveness then takes over.
- A failing startup or liveness probe makes the kubelet kill the container, which is then subject to the restart policy.
- A failing readiness probe removes the Pod's IP from the Service endpoints. This is when traffic stops.
- Readiness runs during the container's whole lifecycle and is independent of liveness (`configure-liveness-readiness-startup-probes.md:360-368`).

## 4. Termination

**[G]** Order of events (`pod-lifecycle.md:584-660`):
1. The Pod is marked terminating, and the grace-period clock starts.
2. If a `preStop` hook is defined, it runs inside the grace period. The default grace period is 30 s. A hook that overruns gets one 2-second extension.
3. The kubelet sends TERM to each container. Containers receive it in arbitrary order unless there are sidecars.
4. When the grace period expires, SIGKILL is sent to anything still running.

**[G]** In parallel, the endpoints of the terminating Pod stay in EndpointSlices with `ready=false`, so load balancers stop sending it regular traffic. Draining logic can read the `serving` condition (`pod-lifecycle.md:612-632`; `concepts/services-networking/endpoint-slices.md:91-117`). Eviction during a drain also honours `terminationGracePeriodSeconds` (`disruptions.md:143-145`).

**Is 30 s enough? No guarantee.** **[G]** If the preStop hook needs longer, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:598-601`). **[N]** The docs cannot say whether 30 s covers this API's long requests. That has to be measured.

## 5. Resources

- **[G]** CPU limits are enforced by throttling. They are a hard limit (`concepts/configuration/manage-resources-containers.md:44-47`).
- **[G]** Memory limits are enforced reactively by OOM kills under memory pressure (`manage-resources-containers.md:49-54`). An OOM-killed container is restarted (`tasks/configure-pod-container/assign-memory-resource.md:130-136`).
- **[G]** A limit with no request copies the limit as the request (`manage-resources-containers.md:63-67`).
- **[G]** CPU limits can affect autoscaling, and a memory limit above the request can expose the node to OOM (`concepts/security/security-checklist.md:142-152`).
- **[G]** If any container in a Pod lacks a CPU request, utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **[C]** Set CPU requests on every container. Set memory request = limit.

## 6. HPA behaviour

**[G]** How the HPA treats new Pods and missing data (`horizontal-pod-autoscale.md:167-202`):
- A Pod counts as "not yet ready" if it became ready within `--horizontal-pod-autoscaler-initial-readiness-delay` (default 30 s). Readiness transitions within `--horizontal-pod-autoscaler-cpu-initialization-period` (default 5 min) are also treated as the first one.
- Missing metrics are assumed to be 100% of target when scaling down and 0% when scaling up.
- Not-yet-ready Pods are assumed to be 0% when scaling up.
- If the recalculated ratio reverses direction or falls within tolerance, the HPA does nothing.
- The status still reports the raw average.

**[G]** The default `scaleDown.stabilizationWindowSeconds` is 300. Scale-up has no window and may add 100% or 4 Pods per 15 s, whichever is larger (`horizontal-pod-autoscale.md:455-486`). **[P]** A metrics API is required, usually Metrics Server (`horizontal-pod-autoscale.md:113-117`).

**[N, inference]** With 5-minute startups, new Pods add capacity late, so you will see lag after scaling up. **[C]** Set `minReplicas` ≥ 6 so the HPA cannot undercut the PDB.

## 7. Least-privilege networking

**[G]** How NetworkPolicy works (`concepts/services-networking/network-policies.md:51-81`):
- Ingress and egress isolation are separate.
- A Pod becomes isolated in a direction only when some policy that selects it lists that direction in `policyTypes`.
- Policies are additive (a union of allows).
- A connection needs both the source's egress and the destination's ingress to allow it.

**[C]** Steps:
1. Add a namespace default-deny for ingress and egress (`network-policies.md:255-262`).
2. Allow ingress to the API only from its traffic sources.
3. Allow egress only to the database port. Also allow ingress on the database side if it runs in-cluster.

**DNS:** **[N, inference]** The docs say egress default-deny blocks all egress (`network-policies.md:234-242`). They do not give a DNS-specific rule. Explicitly allow egress to `kube-dns` on port 53 over UDP and TCP (`tasks/administer-cluster/dns-debugging-resolution.md:164-171`).

**CNI:** **[P]** Policies have no effect without a networking plugin that supports them (`network-policies.md:91-94`). Deny is guaranteed only for TCP, UDP and SCTP (`network-policies.md:264-279`).

## 8. Secrets

**No, base64 is not sufficient.** **[G]**
- Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and anyone allowed to create Pods or Deployments in the namespace can read every Secret there (`concepts/configuration/secret.md:35-40`).
- The docs require encryption at rest, least-privilege RBAC, and restricting Secret access to specific containers (`secret.md:42-48`).
- If `--encryption-provider-config` is missing, or its first provider is `identity`, there is no confidentiality (`tasks/administer-cluster/encrypt-data.md:53-66`).
- Permission to create workloads also grants the API access of any ServiceAccount in the namespace (`concepts/security/rbac-good-practices.md:100-120`).

**[N, inference]** Base64 values committed to Git are effectively plaintext. Remove them from Git and use an external store (`secret.md:48`).

## 9. Storage reclaim

**[G]**
- Dynamically provisioned PVs take the reclaim policy of their StorageClass, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`).
- With **Delete**, both the PV and the backing storage asset are removed. To change an existing PV, you must edit or patch the PV itself (`concepts/storage/persistent-volumes.md:201-210`).
- With **Retain**, the PV is kept as "Released" after the PVC is deleted, and an administrator must reclaim it manually (`persistent-volumes.md:180-199`).

**[N]** Inference: the docs do not explicitly say that changing a StorageClass's policy leaves existing PVs unchanged. The "patch the PV" guidance points that way. Patch the PVs directly.

**PVC vs StatefulSet:** **[G]** Deleting a PVC triggers the PV's reclaim policy. A StatefulSet's `persistentVolumeClaimRetentionPolicy` defaults to `Retain` for both `whenDeleted` and `whenScaled`, so deleting or scaling down the StatefulSet leaves its PVCs in place (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-142`; `tutorials/stateful-application/basic-stateful-set.md:563-568`).

## 10. Prioritized checklist

1. Remove Secrets from Git and rotate them. Verify encryption at rest is active (not `identity`). Narrow RBAC, including Pod and Deployment create rights (§8).
2. Set PVs and the StorageClass to `Retain` for the database. Confirm the StatefulSet retention policy (§9).
3. Set CPU and memory requests on every container, memory request = limit, and HPA `minReplicas` ≥ 6 (§5–6).
4. Add startup, readiness and liveness probes sized to the measured startup time (§3).
5. Use `maxUnavailable: 0`, `maxSurge: 1`, a PDB with `AlwaysAllow`, and confirm spare capacity (§1).
6. Add zone spread with `maxSkew: 1` and decide between DoNotSchedule and ScheduleAnyway (§2).
7. Add a preStop hook and a grace period above the longest request (§4).
8. Roll out default-deny with DNS and DB allowances after confirming CNI support (§7).
9. Validate: a drain test, a rollout test, a zone-loss test, an HPA load test, and a policy connectivity test.

**Limits that need application or cluster validation:**
- Whether long requests finish within the grace period (§4).
- Actual startup time compared with the probe budget and the HPA initialization period (§3, §6).
- CNI enforcement of policies, including DNS (§7).
- Capacity to absorb losing a zone (2 Pods) or a surge Pod (§1–2).
- Whether the cluster autoscaler is aware of topology spread (§2).
- Database-side connection-draining behaviour. The docs do not establish it.