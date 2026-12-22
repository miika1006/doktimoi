# Decision memo: hardening the six-replica API on Kubernetes v1.32

**Verdict:** The design should not ship as proposed. Three parts of it conflict with the documented behaviour: `minAvailable: 5` with `maxUnavailable: 2`, base64 Secrets kept in Git, and default-allow networking. The probes, grace period, HPA and storage settings can be fixed with configuration, but several of their limits have to be tested in the application and cluster. The docs do not guarantee them.

Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs. Inferences are marked as such and have no citation.

---

### 1. PDB `minAvailable: 5`

- **Node failure:** **[G]** A PDB does not protect against this. "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:130-131`). Hardware failure, a VM disappearing, a kernel panic and a network partition are all involuntary (`disruptions.md:26-38`).
- **Node drain:** **[G]** The PDB is enforced only through the Eviction API. `kubectl drain` retries rejected evictions until they succeed or a timeout is reached (`disruptions.md:107-116`). The budget is measured against `.spec.replicas` (`disruptions.md:118-128`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time. **[P]** Tools that delete Pods directly skip the PDB, which is why operators are told to use the Eviction API (`disruptions.md:107-109`). **[C]** Set `unhealthyPodEvictionPolicy: AlwaysAllow` so that unhealthy Pods do not block a drain (`disruptions.md:138-141`).
- **Rolling update:** **[G]** Rollouts "count against the disruption budget, but workload resources (such as Deployment…) are not limited by PDBs" (`disruptions.md:133-136`). With `maxUnavailable: 2`, the Deployment can drop to 4 available Pods (`concepts/workloads/controllers/deployment.md:1189-1199`), which breaks the intent of the PDB.
- **Recommended configuration [C]:** `maxUnavailable: 0` and `maxSurge: 1`. Both values cannot be 0 together (`deployment.md:1193-1194, 1204-1206`). A surge needs spare capacity, and surge Pods count as available only once they are ready.

### 2. Zone spreading

- **maxSkew [G]:** With `DoNotSchedule`, maxSkew is the largest allowed difference between a zone's matching Pod count and the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:83-93`).
- **topologyKey [G]:** A node label. Each label value is one domain (`topology-spread-constraints.md:116-121`).
- **DoNotSchedule vs ScheduleAnyway [G]:** `DoNotSchedule` is the default and leaves a Pod unscheduled if placing it would break the constraint. `ScheduleAnyway` only prefers placements that reduce skew (`topology-spread-constraints.md:92-93, 124-125`). `minDomains` works only with `DoNotSchedule` (`:107-115`).
- **Recommendation [C]:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, `DoNotSchedule`. That gives 2 Pods per zone.
- **When a zone is unavailable:**
  - **[G]** The constraints are not maintained after Pods are removed. Scale-down can leave the spread uneven (`:607-611`).
  - **[G]** The scheduler learns domains only from existing nodes, so a zone with no nodes is not considered (`:614-619`).
  - **Inference:** Losing a zone removes 2 Pods, leaving 4. That is below the PDB's 5, and the PDB cannot prevent it.
  - **[N]** The docs do not show exactly how `DoNotSchedule` places replacement Pods while one zone is down. Test this.

### 3. Probes for slow startup

- **[G]** While a startup probe is configured, all other probes are disabled until it succeeds. If it fails, the container is killed and restarted under its restart policy (`concepts/workloads/pods/pod-lifecycle.md:491-497`).
- **[C]** Set `failureThreshold × periodSeconds` to cover the worst-case startup time. The doc example is 30 × 10 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-340`).
- **When traffic stops [G]:** A failed readiness probe removes the Pod's IP from all matching Services. Readiness counts as `Failure` before the initial delay (`pod-lifecycle.md:485-490`).
- **When a container restarts [G]:** A failed liveness probe kills the container (`pod-lifecycle.md:479-483`).
- **Recommendation [C]:** Use a liveness probe that checks only for deadlock and does not call the database. Use a readiness probe that reflects whether the Pod can serve traffic.
- **[N]** The right thresholds depend on measured startup time.

### 4. Termination

1. **[G]** If a `preStop` hook is defined, it runs first. The default grace period is 30 s. If the hook is still running when the grace period expires, the kubelet grants one extra 2 s. If the hook needs longer, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:591-601`).
2. **[G]** TERM is sent to PID 1 in each container (`:603-604`).
3. **[G]** At the same time, the Pod's endpoints are marked terminating with `ready=false`. Load balancers stop sending it regular traffic, but the `serving` condition can still be used for draining (`pod-lifecycle.md:613-634`; `concepts/services-networking/endpoint-slices.md:88-89, 104-106`).
4. **[G]** When the grace period runs out, SIGKILL is sent (`pod-lifecycle.md:636-640`).
5. **[G]** Evictions honour the grace period (`disruptions.md:143-145`).

**Is 30 s enough?** **[N]** Nothing guarantees that 30 s is enough for long requests, and the `preStop` hook uses up part of the same budget. **[C]** Set the grace period to at least the longest request time plus the `preStop` time plus a margin, and confirm the app handles SIGTERM correctly.

### 5. Resources

- **CPU limits [G]:** Enforced by throttling. A container cannot use more CPU than its limit (`concepts/configuration/manage-resources-containers.md:43-46`).
- **Memory limits [G]:** Enforced reactively by OOM kills when the kernel detects memory pressure (`manage-resources-containers.md:48-54`).
- **Missing CPU requests and HPA [G]:** If any container lacks the request, the Pod's CPU utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`).
- **Recommendation [C]:** Set CPU requests on every container, including sidecars, and set memory limits.
- **Inference:** CPU throttling could slow startup and push probe timing past its thresholds.

### 6. HPA behaviour

- **Missing metrics [G]:** Pods without metrics are counted as using 100% of the target when scaling down and 0% when scaling up (`horizontal-pod-autoscale.md:182-185`).
- **Not-yet-ready Pods [G]:** When the HPA would scale up, they are counted as 0% (`:188-191`). The readiness window defaults to 30 s and the CPU initialization period to 5 minutes (`:167-178`).
- **Why scaling differs from the raw ratio [G]:**
  - No action is taken if the recomputed ratio reverses direction or falls within the tolerance, which defaults to 0.1 (`:141-147, 193-197`).
  - Status reports the original, uncorrected utilization (`:199-202`).
  - The default scale-down stabilization window is 300 s. Scale-up has no window and is limited to 4 Pods or 100% per 15 s (`:480-486`).
- **Inference:** Slow startup together with readiness gating will make scale-up lag behind load. Keep `minReplicas` at 6 so the PDB math still holds.

### 7. Networking

- **[P]** NetworkPolicy has no effect unless the CNI plugin implements it (`concepts/services-networking/network-policies.md:47-49, 93-95`).
- **[G]** Pods are non-isolated by default. A Pod becomes isolated for a direction only when a policy that selects it lists that direction in `policyTypes` (`network-policies.md:53-65`).
- **[G]** Policies are additive; the allowed set is the union of all of them. A connection needs both egress allowed at the source and ingress allowed at the destination (`network-policies.md:75-81`).
- **[G]** An egress-only or deny-egress policy must list `Egress` explicitly in `policyTypes` (`reference/kubernetes-api/policy-resources/network-policy-v1.md:67`).
- **[C]** Start with a namespace default-deny for both directions (`network-policies.md:256-262`). Then allow:
  - ingress to the API only from the ingress layer;
  - egress from the API only to the database pods or port;
  - ingress on the database side from the API.

  `ipBlock` is meant for cluster-external IPs (`:192-194`).
- **DNS [N]:** The retrieved passages do not cover DNS. **Inference:** once egress is denied, DNS lookups need an explicit egress allowance. Verify this.

### 8. Secrets

- **[G]** Base64 is not protection. Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and so can anyone allowed to create Pods or Deployments in the namespace (`concepts/configuration/secret.md:35-40`).
- **[C]** The required steps are encryption at rest, least-privilege RBAC, restricting Secrets to specific containers, and considering external stores (`secret.md:42-48`).
- **Encryption at rest:**
  - **[G]** The `identity` provider (no encryption) is the default (`tasks/administer-cluster/encrypt-data.md:233-235`).
  - **[G]** The first provider listed encrypts new writes (`encrypt-data.md:145-154`).
  - **[G]** Existing Secrets must be rewritten to be re-encrypted (`encrypt-data.md:656-673`).
- **Why permission to create Pods matters [G]:** It implicitly grants access to Secrets and to the API rights of any service account in the namespace. Namespace boundaries are weak (`concepts/security/rbac-good-practices.md:102-120`).
- **Inference:** Remove plaintext-equivalent Secrets from Git and rotate them.

### 9. Storage reclaim

- **[G]** Dynamically provisioned PVs take the StorageClass `reclaimPolicy` (default `Delete`) when they are created. Otherwise the PV itself must be edited or patched (`concepts/storage/persistent-volumes.md:203-210`; `concepts/storage/storage-classes.md:128-135`).
- **Inference:** Changing the class therefore does not change existing PVs. Patch each PV. The docs do not state this directly **[N]**.
- **Retain [G]:** After the PVC is deleted, the PV is "Released" and must be reclaimed manually (`persistent-volumes.md:187-199`).
- **Delete [G]:** Removes both the PV and the backing storage asset (`:203-206`).
- **StatefulSet deletion or scale-down [G]:** Does not delete volumes (`concepts/workloads/controllers/statefulset.md:49-55`). The optional `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`, default `Retain`) applies only to StatefulSet deletion or scale-down, not to Pod replacement (`statefulset.md:391-426`).
- **Deleting a PVC [G]:** Triggers the PV's reclaim policy.
- **[C]** Use `Retain` for the database data.

### 10. Prioritized rollout checklist

1. **[P]** Confirm the CNI enforces NetworkPolicy. Apply default-deny, then the allow rules. Test both ends of each connection and DNS (Q7).
2. **[C]** Enable encryption at rest and rewrite existing Secrets. Remove Secrets from Git. Restrict Secret access and Pod/workload creation through RBAC, and enforce Pod Security (Q8).
3. **[C]** Set `maxUnavailable: 0` and `maxSurge: 1`, use `AlwaysAllow` for unhealthy Pod eviction, and confirm drains use the Eviction API (Q1).
4. **[C]** Add the zone spread constraint, and test losing one zone and losing nodes (Q2).
5. **[C]** Size the probes from measured startup time (Q3).
6. **[C]** Set the grace period from the longest request time, add a `preStop` drain, and test SIGTERM handling (Q4).
7. **[C]** Set CPU requests on every container and keep HPA `minReplicas` at 6 (Q5–6).
8. **[C]** Use a `Retain` reclaim policy, patch existing PVs, and test backup and restore (Q9).

**Limits that still need validation rather than being guaranteed by these docs:**
- **(a)** Whether 4 Pods can carry peak load after losing a zone, since the PDB cannot prevent that loss.
- **(b)** Whether the longest requests finish inside the grace period.
- **(c)** Whether there is enough spare capacity for surge Pods and rescheduling, including topology-aware node autoscaling.
- **(d)** Whether the CNI enforces policy and how DNS behaves once egress is denied.
- **(e)** How much HPA lag slow startup causes.
- **(f)** Database failover and data durability, which none of these Kubernetes objects guarantee.