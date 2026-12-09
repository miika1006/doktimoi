Evidence gathered; writing the memo now.

# Decision memo: production readiness of the API Deployment (Kubernetes v1.32 docs)

**Verdict:** Do not approve the design as proposed. Five parts conflict with the documentation. The PDB, rollout settings and Secrets in Git give weaker protection than the team assumes. Default-allow networking gives no isolation. The 30-second grace period has not been checked against request length.

Paths below are relative to `docs/`. Labels used: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** something the docs do not establish, **[Inference]** my own reasoning without a direct citation.

---

### 1. Does the PDB guarantee five available replicas?
No, in none of the three cases.
- **Node failure:** This is an involuntary disruption. **[G]** A PDB cannot prevent involuntary disruptions, though they do count against the budget (`concepts/workloads/pods/disruptions.md:21-33, 130-131`). A node can fail while the app is already at its minimum, which drops availability below the budget (`tasks/run-application/configure-pdb.md:148-156`).
- **Node drain:** **[G]** `kubectl drain` goes through the Eviction API, which respects PDBs and retries rejected evictions (`disruptions.md:107-121`). **[P]** This only holds for tools that call the Eviction API. Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:61-64`).
- **Rolling update:** **[G]** Deployments are not limited by PDBs during rolling updates. Pods taken down by the rollout still count against the budget (`disruptions.md:133-137`).
- **Recommended rollout [C]:** `maxUnavailable: 2` lets the Deployment drop to 4 of 6 replicas (`concepts/workloads/controllers/deployment.md:1189-1199`), which already breaks the intent of `minAvailable: 5`. Use `maxUnavailable: 0` with `maxSurge: 1`. Both cannot be 0 at the same time, and maxSurge rounds up (`deployment.md:1201-1212`). Replace `minAvailable: 5` with `maxUnavailable: 1`, which the docs recommend because it adjusts to replica changes (`configure-pdb.md:171-176`). Consider `unhealthyPodEvictionPolicy: AlwaysAllow` so unhealthy Pods do not block a drain (`disruptions.md:139-142`). Keep spare capacity so evicted Pods can be rescheduled (`tutorials/stateful-application/zookeeper.md:1150-1153`).

### 2. Spreading replicas across zones
- **[G]** `topologyKey` is a node label key. With `topology.kubernetes.io/zone`, each zone is one domain (`reference/kubernetes-api/workload-resources/pod-v1.md:209-263`).
- **[G]** Under `DoNotSchedule`, `maxSkew` is the largest allowed difference from the global minimum. With 2/2/1 pods and `maxSkew: 1`, the next Pod can only go to the third zone. `DoNotSchedule` is the default (`pod-v1.md:209-263`; `concepts/scheduling-eviction/topology-spread-constraints.md:76-93`).
- **[G]** `ScheduleAnyway` always schedules the Pod and only prefers less-loaded domains, weighed together with other scoring (`topology-spread-constraints.md:350-354`).
- **Recommendation [C]:** a zone constraint with `maxSkew: 1` and `DoNotSchedule`, which gives 2/2/2. Optionally add a hostname constraint with `ScheduleAnyway`.
- **When a zone is unavailable:** **[G]** The scheduler learns zones only from existing nodes. A zone with no nodes is not considered (`topology-spread-constraints.md:605-623`). With `DoNotSchedule`, replacement Pods may stay Pending when they would push skew past the limit **[Inference]**. `minDomains` changes the global minimum when there are fewer eligible domains than it requires (`topology-spread-constraints.md:113-115`). **[G]** Spread is not maintained when Pods are removed. For example, a scale-down can leave zones unbalanced (`topology-spread-constraints.md:605-608`).

### 3. Probes for slow startup
- **[G]** While a startup probe is defined, all other probes are disabled until it succeeds. If it fails, the container is killed and handled by its restart policy. If a liveness probe fails, the container restarts. If a readiness probe fails, the Pod is removed from Service endpoints; it is not restarted. Readiness starts as `Failure` before the initial delay (`concepts/workloads/pods/pod-lifecycle.md:474-500`).
- **[C]** Use a startup probe whose `failureThreshold × periodSeconds` covers the worst-case startup time. The docs' example uses 30 × 10 s = 300 s. After the startup probe succeeds, liveness takes over (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- Add a readiness probe so traffic stops when the app cannot serve, and a cheap liveness check that does not depend on the database **[Inference]**.
- **[N]** The real worst-case startup time must be measured.

### 4. Termination order and the 30-second grace period
Steps 1–5 below are from `pod-lifecycle.md:584-660`. The first three are cited at 584-610.
1. The Pod is marked Terminating, with a deadline.
2. If defined, `preStop` runs. **It uses up the same grace period**, and the default period is 30 s. If the hook is still running when time is up, the kubelet allows one 2-second extension.
3. TERM goes to PID 1 in each container, in arbitrary order unless sidecars are used.
4. In parallel, the control plane marks the endpoint as terminating, with `ready=false` and `serving` showing actual readiness (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:100-117`).
5. When the period expires, any remaining processes receive SIGKILL (`pod-lifecycle.md:636-640`).

**30 seconds is not guaranteed to finish long requests.** The docs say that if `preStop` needs more time, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:597-601`). **[C]** Set the period to at least: preStop delay + longest request + margin. **[P]** Evictions also honor this setting (`disruptions.md:143-145`).

### 5. Resources and HPA
- **[G]** CPU limits are enforced by throttling, a hard limit. Memory limits are enforced reactively by OOM kills when the kernel sees memory pressure (`concepts/configuration/manage-resources-containers.md:27-60`). If only a limit is set, the request is copied from it (`manage-resources-containers.md:62-66`).
- **[G]** CPU limits can affect autoscaling. A memory limit above the request can expose the whole node to OOM (`concepts/security/security-checklist.md:142-152`).
- **[G]** If any container in the Pod lacks a CPU request, CPU utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`).
- **[C]** Set CPU requests on every container, including sidecars. Set memory request equal to limit for this critical service.

### 6. HPA: missing metrics, not-ready Pods, stabilization
All points are **[G]** from `horizontal-pod-autoscale.md:167-202` unless cited otherwise.
- Not-ready Pods are set aside. The readiness delay defaults to 30 s and the CPU initialization period to 5 min.
- Pods with missing metrics are counted as 100% of target on scale-down and 0% on scale-up.
- Not-ready Pods are counted as 0% on scale-up.
- If the recalculated ratio reverses direction or falls within tolerance, the HPA does nothing.
- Status reports the original, unadjusted utilization.
- The default scale-down stabilization window is 300 s. Scale-up has no window and is limited to 100% or 4 Pods per 15 s (`horizontal-pod-autoscale.md:455-486`).

Scaling therefore lags and is smaller than the raw ratio suggests. With slow startup, new Pods add capacity late. Set `minReplicas ≥ 6` **[Inference]**.

### 7. Least-privilege networking
- **[G]** Pods are non-isolated by default. A policy that selects a Pod and lists `Ingress` or `Egress` isolates it in that direction. Policies are additive (a union), so evaluation order does not matter. A connection needs both the source's egress and the destination's ingress to allow it (`concepts/services-networking/network-policies.md:51-81`).
- **[C]** Apply default-deny for ingress and egress (`network-policies.md:244-262`). Then allow: ingress from the ingress/front tier on the API port; egress to the database port; and egress to cluster DNS. DNS is the `kube-dns` Service on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:158-181`). If the database is in the cluster, it also needs a matching ingress rule.
- **[P]** Policies only work if the network plugin enforces them. Otherwise they have no effect (`network-policies.md:45-49`). Only TCP, UDP and SCTP are guaranteed; `endPort` depends on the CNI (`network-policies.md:264-307`).
- **[N]** The docs give no ready-made DNS egress example.

### 8. Secrets
Base64 is not protection.
- **[G]** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and anyone who can create Pods or Deployments in the namespace can read every Secret there (`concepts/configuration/secret.md:35-47`).
- **[G]** Workload-creation rights also grant the access level of any ServiceAccount in the namespace (`concepts/security/rbac-good-practices.md:100-120`).
- **[C]** Enable encryption at rest. Afterwards, rewrite existing objects, which otherwise stay unencrypted until written again (`tasks/administer-cluster/encrypt-data.md:12-32, 138-143`; `tasks/administer-cluster/securing-a-cluster.md:251-265`). Apply least-privilege RBAC and limit who can create workloads.
- Remove plaintext Secrets from Git. Base64 values in Git are plaintext **[Inference]**.

### 9. Reclaim policy
- **[G]** A dynamically provisioned PV takes the StorageClass `reclaimPolicy` at creation. The default is `Delete` (`concepts/storage/storage-classes.md:126-135`). To change it afterwards, edit or patch the PV (`concepts/storage/persistent-volumes.md:201-210`).
- Changing the StorageClass therefore does not retroactively change existing PVs. This is **[Inference]** from "after it is created"; the task page it links to is not in the corpus **[N]**.
- **Delete:** removes the PV and the external storage asset (`persistent-volumes.md:201-206`).
- **Retain:** on PVC deletion the PV becomes Released, the data survives, and an administrator must reclaim it manually (`persistent-volumes.md:185-199`).
- **[G]** Deleting or scaling down a StatefulSet does not delete its PVCs by default (`concepts/workloads/controllers/statefulset.md:47-53`). `persistentVolumeClaimRetentionPolicy` with `whenDeleted`/`whenScaled` set to `Delete` changes this (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-141`; `statefulset.md:387-436`).
- PVC deletion is what triggers the reclaim policy. **[C]** Use `Retain` for database volumes.

### 10. Prioritized checklist
1. Enable encryption at rest, purge Secrets from Git, apply least-privilege RBAC (Q8).
2. Confirm the CNI enforces NetworkPolicy, then apply default-deny plus allow rules for front tier, database and DNS. Test both directions (Q7).
3. Set `reclaimPolicy: Retain` and patch existing PVs (Q9).
4. Set the rollout to `maxSurge: 1, maxUnavailable: 0` and the PDB to `maxUnavailable: 1` with `AlwaysAllow`. Run a test drain (Q1).
5. Add startup, readiness and liveness probes sized from measurements (Q3).
6. Set grace period ≥ preStop + longest request. Verify the app handles SIGTERM (Q4).
7. Add zone spread `maxSkew: 1` with `DoNotSchedule`, and keep spare capacity in each zone (Q2).
8. Set CPU requests on all containers, check HPA metrics are available, set `minReplicas` (Q5–6).

**Limits still needing application or cluster validation [N]:**
- Worst-case startup time and longest request duration.
- Whether the CNI enforces policy (and `endPort`, if used).
- Whether drain or autoscaling tools use the Eviction API.
- Whether each zone has capacity for 2+ replicas after losing a zone.
- Database failover and connection behavior.
- Whether the storage provisioner supports `Delete`/`Retain` as expected.
- Whether the client or load balancer honors terminating endpoints.