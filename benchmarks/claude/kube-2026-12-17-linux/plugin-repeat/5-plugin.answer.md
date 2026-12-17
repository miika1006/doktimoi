# Decision memo: review of the six-replica API's production design (Kubernetes v1.32 docs)

**Verdict:** Do not approve the design as proposed. Three parts conflict with what the documentation says. The rollout setting (`maxUnavailable: 2`) undercuts the PodDisruptionBudget (PDB). The 30-second grace period is not shown to be long enough. Base64 Secrets in Git are not protected. Several other parts rely on cluster prerequisites that the team has not confirmed.

Labels used below: **[G]** a documented guarantee, **[C]** a configuration choice, **[P]** a prerequisite, **[N]** something the docs do not establish. All paths are relative to `docs/`.

---

### 1. Does the PDB guarantee five available replicas?

No, in none of the three cases.

- **Node failure:** **[G]** A PDB cannot prevent involuntary disruptions, but they still count against the budget (`concepts/workloads/pods/disruptions.md:130-131`). A node failing while the collection is at its minimum takes availability below the minimum. The docs say a budget "does not truly guarantee" the number (`tasks/run-application/configure-pdb.md:148-155`).
- **Node drain:** **[G]** Drains that go through the Eviction API respect the PDB (`disruptions.md:107-109,118-121`). With six replicas and `minAvailable: 5`, only one Pod can be evicted at a time. **[C]** If Pods are unhealthy, the drain waits by default. The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:138-141`). Deleting Pods or Deployments directly bypasses PDBs (`disruptions.md:58-65`).
- **Rolling update:** **[G]** Workload resources "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). `maxUnavailable: 2` allows availability to drop to 4. Terminating Pods are not counted as available (`concepts/workloads/controllers/deployment.md:327-332`).

**Recommendation [C]:** Set `maxUnavailable: 0` and `maxSurge: 1` (both fields are described at `deployment.md:1185-1187`). For the PDB, use `maxUnavailable: 1` instead of `minAvailable: 5`, because it "automatically responds to changes in the number of replicas" (`configure-pdb.md:174-176`). That matters here because the HPA changes the replica count.

### 2. How should replicas be spread across zones?

Use `topologySpreadConstraints` with `topologyKey: topology.kubernetes.io/zone`. **[G]** Each label value is one domain (`reference/kubernetes-api/workload-resources/pod-v1.md:226`; `concepts/scheduling-eviction/topology-spread-constraints.md:118-124`).

- **maxSkew:** With `DoNotSchedule`, `maxSkew` is the largest allowed difference from the global minimum. With `ScheduleAnyway`, the scheduler only favours placements that reduce skew (`topology-spread-constraints.md:78-93`). `DoNotSchedule` is the default (`:126-128`).
- **[P]** Nodes without the label are skipped. With `DoNotSchedule`, a Pod stays Pending if the constraint cannot be met (`:290-295`).
- **Zone unavailable [N]:** The docs do not describe zone outages directly. My inference: with `DoNotSchedule` and `maxSkew: 1`, replacement Pods may stay Pending rather than pile into the surviving zones. With `ScheduleAnyway` they would be placed with skew.
- **`minDomains`** works only with `DoNotSchedule` (`:95-116`).

**Recommendation [C]:** Use `maxSkew: 1` with `ScheduleAnyway` for availability, or `DoNotSchedule` if strict spread matters more. Test both against a simulated zone loss.

### 3. Which probes fit slow startup?

- **Startup probe:** **[G]** While it is configured, liveness and readiness checks do not start until it succeeds (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35`; `concepts/workloads/pods/pod-lifecycle.md:494-498`). Set `failureThreshold × periodSeconds` to cover the worst-case startup. The documented example is 30 × 10 = 300 s. If the probe never succeeds, the container is killed (`…-probes.md:313-347`).
- **When traffic stops:** A failed readiness probe removes the Pod's IP from Service endpoints. Readiness defaults to `Failure` before the initial delay (`pod-lifecycle.md:486-491`).
- **When a container restarts:** A failed liveness probe causes the kubelet to kill the container under its restart policy (`:480-484`).
- **[C]** Give liveness a higher `failureThreshold` than readiness, so the Pod is marked not-ready before it is killed (`…-probes.md:19-21`).

### 4. Termination order, and is 30 seconds enough?

**[G]** The sequence is (`pod-lifecycle.md:580-640`):

1. The Pod is marked Terminating.
2. The `preStop` hook runs, and the grace period starts counting from here, so the hook uses up grace time. If the hook overruns, there is a single 2-second extension.
3. TERM is sent to each container, in arbitrary order.
4. **At the same time**, the control plane begins removing the Pod from EndpointSlices. Terminating endpoints have `ready=false` but may report `serving`.
5. When the grace period expires, SIGKILL is sent (`:572-579`).

30 seconds is the default (`:580-595`). **[N]** Nothing guarantees long requests finish within it. The docs say you "must modify `terminationGracePeriodSeconds`" if `preStop` needs longer (`:599-601`). Evictions also honour this setting (`disruptions.md:143-145`).

**Recommendation [C]:** Measure the longest request (p99.9), then set the grace period above that plus the `preStop` time.

### 5. CPU and memory requests and limits

- **[G]** CPU limits are enforced by throttling. Memory limits are enforced reactively by OOM kills, and only under memory pressure (`concepts/configuration/manage-resources-containers.md:42-56`).
- If a limit is set with no request, the request defaults to the limit (`:63-67`).
- **[G]** HPA utilization is a percentage of the container's request. If any container lacks a CPU request, utilization is undefined and the HPA "will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).

**Recommendation [C]:** Set CPU requests on every container, including sidecars. Set a memory limit. Treat a CPU limit with caution, because throttling would add latency to slow startup and long requests.

### 6. HPA: missing metrics, not-yet-ready Pods, and stabilization

- **Missing metrics [G]:** The HPA assumes 100% of target on scale-down and 0% on scale-up (`horizontal-pod-autoscale.md:183-186`).
- **Not-yet-ready Pods [G]:** They are assumed to use 0% on scale-up (`:188-191`). A Pod counts as not-yet-ready based on a 30-second initial-readiness delay and a 5-minute CPU initialization period (`:167-178`).
- **Why scaling differs from the raw ratio:** If the recomputed ratio reverses direction or falls within tolerance, the HPA does nothing. Its status still shows the original average (`:193-202`).
- **Stabilization [G]:** The default scale-down window is 300 seconds. Scale-up has no window and can add up to 100% of replicas or 4 Pods per 15 seconds (`:457-486`).
- **[P]** The HPA needs Metrics Server, which is launched separately (`:113-117`).

### 7. Replace default-allow networking

- **[G]** With no policies, all traffic is allowed (`concepts/services-networking/network-policies.md:210-212`).
- A Pod becomes isolated for a direction only when a policy that selects it lists that direction. Allowed traffic is then the additive union of all applicable rules, and replies are allowed implicitly (`:53-65`).
- **Both ends must allow a connection:** egress at the source and ingress at the destination (`:79-81`).
- **[P]** Policies are enforced only by a network plugin that supports them. Without one, a NetworkPolicy "will have no effect" (`:47-49`).

**Plan [C]:**
1. Apply a namespace default-deny for ingress and egress (`:256-262`).
2. Allow ingress to the API only from the ingress or load-balancer source.
3. Allow egress from the API only to the database port.
4. Allow database ingress from the API (pattern at `:120-137`).

**[N]** The searched docs gave no DNS-specific rule. By inference, egress isolation blocks DNS unless you explicitly allow egress to the cluster DNS Pods. `ipBlock` behaviour under source NAT depends on the plugin (`:192-203`).

### 8. Is base64 enough for Secrets?

No. **[G]** Base64 "is obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default. Anyone with API access can read or modify them. Anyone who can create Pods, including indirectly through a Deployment, can read every Secret in the namespace (`secret.md:35-40`).

**Required steps [C/P]** (`secret.md:42-48`):
- Enable encryption at rest (`tasks/administer-cluster/securing-a-cluster.md:258-263`).
- Grant least-privilege RBAC. `get`, `list` and `watch` all reveal Secret contents (`concepts/security/rbac-good-practices.md:95-98`).
- Treat permission to create workloads as Secret access, and enforce Baseline or Restricted Pod Security (`rbac-good-practices.md:102-120`).
- Remove plaintext-equivalent Secrets from Git. **[N]** The docs do not name a GitOps tool for this. They suggest considering external Secret store providers (`secret.md:42-48`).

### 9. Changing a StorageClass reclaim policy

- **[G]** Dynamically provisioned PVs take the class's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-133`). Manually created PVs keep the policy they were given at creation (`:134-135`).
- If the class does not match expectations, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). By inference, changing the class does not retroactively change existing PVs. Patch them individually.
- **Delete** removes the PV and the external storage asset (`:203-206`).
- **Retain** leaves the PV in "released" state with its data, for manual cleanup (`:187-199`).
- **Deleting a PVC** triggers the reclaim policy.
- **StatefulSet deletion or scale-down** does not delete PVCs by default (`tutorials/stateful-application/cassandra.md:241-242`).
- `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`) defaults to Retain (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-142`). The concept page says it needs the `StatefulSetAutoDeletePVC` feature gate (`concepts/workloads/controllers/statefulset.md:391-394`).

**Recommendation [C]:** Use `Retain` for the database's storage.

### 10. Prioritized rollout and validation checklist

1. Encrypt Secrets at rest, rotate the credentials that were exposed in Git, and tighten RBAC and Pod-creation rights (Q8).
2. Set `maxUnavailable: 0` and `maxSurge: 1`, and change the PDB to `maxUnavailable: 1` with `AlwaysAllow` (Q1).
3. Set CPU and memory requests on every container, and confirm Metrics Server is running (Q5, Q6).
4. Add a startup probe sized to the measured worst-case startup, then readiness, then a more lenient liveness probe (Q3).
5. Set `preStop` and a grace period based on measured request duration (Q4).
6. Add zone topology spread and test a zone loss (Q2).
7. Confirm the CNI enforces NetworkPolicy, then apply default-deny plus allow rules, including DNS. Test both ends of each connection (Q7).
8. Set database PVs to `Retain`, and patch any existing PVs (Q9).
9. Rehearse a node drain, a rollout and a scale-down in staging.

**Limits that need application or cluster validation, because these docs do not guarantee them:**
- Whether the grace period covers your longest requests [N].
- Startup time under load, which sets the startup probe budget [N].
- That the network plugin actually enforces NetworkPolicy, and how it handles DNS and SNAT (`network-policies.md:47-49,192-203`).
- Scheduling behaviour and capacity during a zone outage [N].
- That Metrics Server is present and HPA metrics are fresh (`horizontal-pod-autoscale.md:113-117`).
- Whether the volume plugin supports `Delete`/`Retain` as expected (`persistent-volumes.md:203`).
- The database's own failover and quorum behaviour [N].