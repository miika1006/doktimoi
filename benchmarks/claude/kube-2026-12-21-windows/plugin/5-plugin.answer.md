# Decision memo: API Deployment production design review (Kubernetes v1.32 docs)

**Verdict:** Do not approve the design as proposed. Five parts of it are unsafe or not guaranteed:

- `maxUnavailable: 2` defeats the intent of `minAvailable: 5`.
- Default-allow networking gives no isolation.
- Secrets that are only base64-encoded and kept in Git are not protected.
- A 30 s grace period is not shown to be enough for long requests.
- The default `Delete` reclaim policy puts database data at risk.

All paths below are relative to `docs/`. Each point is tagged as **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, or **[N]** something the docs do not establish.

---

### 1. PDB `minAvailable: 5` across failure, drain and rolling update

A PDB states how many replicas the app can tolerate relative to `.spec.replicas`. With 6 replicas and a floor of 5, the Eviction API allows one voluntary disruption at a time (`concepts/workloads/pods/disruptions.md:119-122`).

- **Node failure:** a node failure is involuntary. **[G]** PDBs cannot prevent it, although it counts against the budget (`disruptions.md:21-35`, `:130-131`). Each zone holds 2 replicas, so losing one zone leaves 4. The PDB cannot stop that.
- **Node drain:** `kubectl drain` uses the Eviction API. Rejected evictions are retried until the Pods terminate or a timeout is reached (`disruptions.md:110-117`). **[G]** The PDB is honoured only by tools that call the Eviction API (`disruptions.md:107-109`). Deleting Pods or Deployments directly bypasses it (`disruptions.md:61-65`). By default, a drain waits for unhealthy Pods to become healthy. **[C]** `AlwaysAllow` is recommended as the unhealthy Pod eviction policy (`disruptions.md:138-141`). If the budget requires zero voluntary evictions, a drain never completes (`tasks/run-application/configure-pdb.md:157-161`).
- **Rolling update:** Deployments "are not limited by PDBs when doing rolling upgrades." Pods taken down during the update still count against the budget (`disruptions.md:133-136`). **[G]** With `maxUnavailable: 2`, availability can fall to 4 of 6 (`concepts/workloads/controllers/deployment.md:1191-1199`).
- **Recommendation [C]:** use `maxUnavailable: 0` with `maxSurge: 1`. `maxSurge` cannot be 0 when `maxUnavailable` is 0 (`deployment.md:1203-1207`). The surge Pod needs spare capacity. **[N]** The docs do not say whether that capacity exists in this cluster.

### 2. Zone spreading

**[C]** Set `topologySpreadConstraints` with `topologyKey: topology.kubernetes.io/zone` and `maxSkew: 1` (`concepts/scheduling-eviction/topology-spread-constraints.md:50-71`).

- **With `DoNotSchedule`**, `maxSkew` is the largest allowed difference from the global minimum (`:86-92`). It is the default value. The Pod API says the scheduler will not make the spread *more* imbalanced, though the cluster can still be imbalanced (`reference/kubernetes-api/workload-resources/pod-v1.md:230-233`).
- **With `ScheduleAnyway`**, the scheduler prefers placements that reduce skew. It always schedules the Pod, and that preference is weighed together with other scheduling priorities (`topology-spread-constraints.md:92-93`, `:350-355`).

**[N] When a zone is unavailable:**

- Under `DoNotSchedule`, I infer (not stated in the docs) that replacement Pods may stay Pending if every placement would exceed the skew.
- Under `ScheduleAnyway`, they land in the remaining zones.
- The scheduler learns zones only from existing nodes. A node group scaled to zero is not counted as a zone.
- Constraints are not re-checked when Pods are removed, so a scale-down can leave Pods imbalanced (`:607-623`).

**Recommendation:** use `ScheduleAnyway` when keeping capacity matters more than keeping the spread, or `DoNotSchedule` with `minDomains` when spread is a hard requirement (`:95-110`).

### 3. Probes for slow startup

- **startupProbe:** all other probes are disabled until it succeeds. If it fails, the kubelet kills the container and the restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:493-497`). The documented pattern is `failureThreshold: 30` × `periodSeconds: 10`, which allows up to 300 s. After that, the container is killed (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:322-347`).
- **When the container restarts:** when the liveness probe fails, the kubelet kills the container (`pod-lifecycle.md:479-483`).
- **When traffic stops:** when the readiness probe fails, the Pod IP is removed from Service endpoints. Readiness defaults to `Failure` before the initial delay (`:486-491`). Readiness runs for the container's whole life. Readiness and liveness do not depend on each other (`probes.md:355-369`).
- **[C]** Give liveness a higher `failureThreshold` than readiness, so the Pod is shown as not ready before it is killed (`probes.md:19-21`).
- **[N]** The real startup time has to be measured.

### 4. Termination order

1. The Pod is marked Terminating. If `preStop` is defined and the grace period is not 0, it runs. The default grace period is 30 s. If the hook outruns the grace period, the kubelet grants one 2 s extension (`pod-lifecycle.md:591-601`).
2. SIGTERM goes to PID 1 of each container. Without sidecars, containers receive it in an arbitrary order (`:603-611`).
3. At the same time, the control plane evaluates removing the Pod from EndpointSlices. Terminating endpoints have `ready=false`. The `serving` condition shows actual readiness so connections can be drained (`:613-632`, `concepts/services-networking/endpoint-slices.md:104-107`).
4. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:638-641`).

**30 s is not guaranteed to finish requests.** The docs say that if `preStop` needs longer, you must raise `terminationGracePeriodSeconds` (`:598-601`). Evictions honour the grace period (`disruptions.md:143-145`). **[N]** The longest request duration has to be measured, and the grace period set to preStop time plus that drain time.

### 5. CPU and memory resources

- Requests are not a cap. A container can use more than its request if the node has spare capacity (`concepts/configuration/manage-resources-containers.md:27-34`).
- **CPU limits** are enforced by throttling and are a hard ceiling (`:43-46`).
- **Memory limits** are enforced reactively by OOM kills, only under memory pressure (`:48-53`).
- If any container in the Pod has no CPU request, CPU utilization is undefined and the HPA does nothing for that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`). Utilization is a percentage of the requested CPU (`reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v1.md:92`).
- **[C]** Set CPU requests on every container.

### 6. HPA behaviour

- Pods with missing metrics are set aside. The average is then recomputed conservatively: those Pods count as 100% on scale-down and 0% on scale-up (`horizontal-pod-autoscale.md:160-186`).
- Not-yet-ready Pods are also set aside when scaling on CPU. The timing depends on two controller settings: `--horizontal-pod-autoscaler-initial-readiness-delay` (default 30 s) and `--horizontal-pod-autoscaler-cpu-initialization-period` (default 5 min) (`:163-178`).
- If the recomputed ratio reverses the scaling direction or falls within the tolerance, no scaling happens. The status still reports the raw average (`:188-202`).
- Default downscale stabilization is 300 s. Scale-up has no stabilization and adds at most 4 Pods or 100% per 15 s, whichever is higher (`:461-486`).
- **[N]** The interaction with slow startup needs validation.

### 7. Least-privilege networking

- **[P]** A NetworkPolicy has no effect unless the network plugin implements it (`concepts/services-networking/network-policies.md:46-49`).
- Pods are non-isolated by default. A Pod becomes isolated for a direction once any policy selecting it lists that direction in `policyTypes`. Allowed traffic is then the union of all applicable policies; policies are additive and evaluation order does not matter (`:59-78`).
- A connection needs egress allowed at the source **and** ingress allowed at the destination (`:79-81`).
- Traffic to and from the Pod's own node is always allowed (`:36-37`).

**[C]** Start with default-deny for ingress and egress (`:256-262`). Then allow ingress from the Service's clients and egress to the database.

**[N] DNS:** none of the documents I retrieved has a DNS-specific rule. My inference is that once egress is isolated, DNS egress must be allowed explicitly.

**[N] CNI support:** `endPort` depends on CNI support (`:301-307`). How `ipBlock` interacts with SNAT varies by plugin (`:192-199`).

### 8. Secrets

Base64 is not protection. It is "obscured but not secret" (`concepts/configuration/secret.md:305-307`).

- Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them (`secret.md:35-37`).
- Anyone allowed to create Pods, or Deployments, in a namespace can read every Secret in it (`:37-40`).

**Required [C/P]:**

- Encryption at rest (`tasks/administer-cluster/securing-a-cluster.md:253-265`).
- Least-privilege RBAC on Secrets.
- Per-container restriction.
- Optionally, an external secret store (`secret.md:42-48`).

Permission to create workloads also implicitly grants every ServiceAccount's access level in that namespace. Namespace boundaries are weak (`concepts/security/rbac-good-practices.md:102-120`).

**[N]** The docs do not cover what Git exposure means. My inference is that the Secret values should be treated as compromised.

### 9. Storage reclaim policy

- Dynamically provisioned PVs inherit the class's `reclaimPolicy` when they are created. The default is `Delete` (`concepts/storage/storage-classes.md:128-132`). Manually created PVs keep the policy they were given at creation (`:134-135`).
- Existing PVs must be "edited or patched" (`concepts/storage/persistent-volumes.md:203-210`). My inference is that changing the StorageClass does not change existing PVs.
- **Delete** removes both the PV and the external storage asset (`:203-206`).
- **Retain** leaves the PV in a "released" state after the PVC is deleted. Cleaning it up is manual (`:187-199`).
- **StatefulSet behaviour:** PVCs created from `volumeClaimTemplate` are kept by default. `whenDeleted` and `whenScaled` apply only when the StatefulSet is deleted or scaled down. On node failure the existing PVC is reused (`concepts/workloads/controllers/statefulset.md:388-420`). **[P]** This needs the `StatefulSetAutoDeletePVC` feature gate (`:390-394`).
- **[C]** Use `Retain` for database volumes.

### 10. Prioritized rollout and validation checklist

1. Enable encryption at rest, tighten RBAC on Secrets and Pod creation, and remove Secrets from Git (Q8).
2. Set `maxUnavailable: 0` and `maxSurge: 1`, and set `unhealthyPodEvictionPolicy: AlwaysAllow` (Q1).
3. Patch existing PVs to `Retain`, and set `Retain` on the StorageClass (Q9).
4. Add startup, readiness and liveness probes, with liveness thresholds higher than readiness (Q3).
5. Add CPU requests to every container, then enable the HPA (Q5–6).
6. Add a preStop hook and size the grace period from measured request times (Q4).
7. Confirm the CNI enforces NetworkPolicy, then apply default-deny plus explicit allows, including DNS. Test both ends of each connection (Q7).
8. Add zone spread constraints and test a drain and a zone-loss scenario (Q2).

**Limits that still need validation (not guaranteed by these documents):**

- The longest request duration compared with the grace period.
- The real startup time compared with the probe budget.
- Surge capacity in each zone.
- Whether the CNI enforces NetworkPolicy, and what egress DNS needs.
- Whether the database tolerates 4 of 6 replicas after a zone loss.
- The HPA's behaviour during cold start.
- Whether the storage provisioner supports `Retain` and deletion protection (`persistent-volumes.md:255-256`).