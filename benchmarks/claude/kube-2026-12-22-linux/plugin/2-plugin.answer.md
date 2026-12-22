# Decision memo: API Deployment design review (Kubernetes v1.32 docs only)

**Verdict:** Do not approve the design as written. The PDB and rollout settings conflict. The 30-second grace period and Secrets in Git are not safe by default. Several other protections only work if the cluster provides something first. All paths below are relative to `docs/`.

Labels used below: **[G]** a documented guarantee, **[C]** a configuration choice, **[P]** a prerequisite, **[N]** something the docs do not establish, **[Inference]** my own reasoning, with no citation.

---

### 1. Does `minAvailable: 5` keep five replicas available?

**Not in all three cases.**

- **Node failure:** this is an involuntary disruption. **[G]** A PDB cannot prevent it, but it still counts against the budget (`concepts/workloads/pods/disruptions.md:26-38`, `:130-131`).
- **Node drain:** `kubectl drain` uses the Eviction API. That API respects the PDB and retries rejected evictions (`disruptions.md:107-116`). **[Inference]** With 6 desired replicas and `minAvailable: 5`, only one Pod can be evicted at a time (`disruptions.md:118-121`). Evicted Pods still get their full `terminationGracePeriodSeconds` (`disruptions.md:143-145`). **[C]** The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy so a drain is not blocked by unhealthy Pods (`disruptions.md:138-141`).
- **Rolling update:** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-137`). **[Inference]** `maxUnavailable: 2` therefore allows 4 available Pods, below the budget (`concepts/workloads/controllers/deployment.md:1189-1199`).

**Recommendation:** use `maxUnavailable: 0` with `maxSurge: 1` (or 2). That combination is allowed because only *both* being 0 is invalid (`deployment.md:1194`, `:1203-1207`). Keep the PDB for drains.

### 2. Spreading replicas across zones

- **[C] `topologyKey`:** nodes with the same label value form one domain. Nodes without the label are skipped (`concepts/scheduling-eviction/topology-spread-constraints.md:116-121`, `:292-294`).
- **`maxSkew`:** with `DoNotSchedule`, it is the maximum allowed difference from the global minimum. With `ScheduleAnyway`, it only gives preference to placements that reduce skew (`:82-93`).
- **`DoNotSchedule`** (the default) leaves the Pod Pending when the constraint cannot be met. **`ScheduleAnyway`** still schedules the Pod and prefers lower skew, but that preference is weighed together with other scoring factors (`:123-126`, `:292-295`, `:350-354`).
- **Built-in defaults** are only soft: `ScheduleAnyway` with zone `maxSkew` 5 (`:536-547`).

**Recommendation:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, `DoNotSchedule`.

**[Inference] When a zone is unavailable:** a hard constraint can leave replacement Pods Pending (compare the Pending example at `:413-420`). `minDomains` affects how the global minimum is computed (`:95-114`). **[N]** The docs do not establish automatic rebalancing after the zone recovers. Test this.

### 3. Probes for slow startup

- **[C] Startup probe:** use the same check as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup. The docs' example is 30 × 10 s, which is 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-340`).
- **[G] When the other probes begin:** liveness and readiness do not start until the startup probe succeeds (`…probes.md:31-35`, `concepts/workloads/pods/pod-lifecycle.md:492-497`).
- **[G] When traffic stops:** when readiness fails, the Pod's IP is removed from all matching Services. Readiness counts as Failure before the initial delay (`pod-lifecycle.md:485-490`).
- **[G] When a container restarts:** when the liveness or startup probe fails, the kubelet kills the container and applies the restart policy (`pod-lifecycle.md:479-483`, `:492-497`).

**Recommendation:** liveness should check only for deadlock. It should not depend on the database, so a DB outage does not restart every replica. This is **[Inference]**.

### 4. Termination order and the 30-second grace period

1. The Pod is marked Terminating and the grace-period clock starts. The `preStop` hook runs first. If it is still running when the grace period expires, the kubelet adds a one-time 2-second extension (`pod-lifecycle.md:584-601`).
2. TERM is sent to PID 1 of each container. Without sidecars, containers receive it in arbitrary order (`:603-610`).
3. **[G]** At the same time, endpoints for the terminating Pod are kept in EndpointSlices but marked `ready=false`. Load balancers then stop sending regular traffic. `serving` reports the Pod's actual readiness for connection draining (`:612-634`; `concepts/services-networking/endpoint-slices.md:102-117`).
4. When the grace period expires, SIGKILL is sent to anything still running (`pod-lifecycle.md:636-640`).

**Is 30 s guaranteed to finish requests? No.** 30 s is just the default. A `preStop` hook that needs more time requires a larger value (`:594-601`). **[N]** The docs set no bound on how long your requests take. Measure the p99 request duration plus the `preStop` delay, then size the grace period above that.

### 5. CPU, memory, and the HPA

- **[G] CPU limit:** enforced by throttling, as a hard limit.
- **[G] Memory limit:** enforced reactively by OOM kill, only when the kernel detects memory pressure. A container can briefly go over its limit (`concepts/configuration/manage-resources-containers.md:43-54`).
- **[G] Missing CPU request:** if any container lacks a CPU request, the Pod's utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`).

**Recommendation:** set CPU requests on every container, including sidecars, and set memory limits.

### 6. HPA with missing metrics and not-yet-ready Pods

- **[G]** Pods with missing metrics, and (for CPU) Pods that are not yet ready, are set aside. Readiness detection uses a 30-second initial-readiness delay and a 5-minute CPU initialization period (`horizontal-pod-autoscale.md:160-178`).
- **[G]** When metrics are missing, the HPA assumes 100% of target on scale-down and 0% on scale-up. Not-yet-ready Pods are counted as 0% on scale-up. If the recalculated ratio reverses direction or falls within tolerance, the HPA does nothing (`:183-197`).
- **[G]** HPA status shows the *original* utilization, so the reported number may not match the action taken (`:199-202`).
- **[G] Default scale-down stabilization is 300 s.** Scale-up has no window and is limited to the larger of 4 Pods or 100% per 15 s (`:457-486`).

**[Inference]** Slow startup combined with readiness gating will slow down scale-up.

### 7. Least-privilege networking

- **[G] Isolation:** a Pod becomes isolated for ingress or egress once any policy that selects it lists that direction in `policyTypes`. Allowed connections are then the additive union of the applicable policies, so policies never conflict. Replies to allowed connections are implicitly allowed (`concepts/services-networking/network-policies.md:59-77`).
- **[G] Both ends of a connection:** the source Pod's egress *and* the destination Pod's ingress must both allow it (`:79-81`).
- **[P] CNI support:** a NetworkPolicy has no effect without a network plugin that implements it (`:47-49`). Support for `endPort` and SCTP also depends on the plugin. Deny rules are only guaranteed for TCP, UDP and SCTP (`:266-279`, `:301-307`).
- **[C] Selectors:** use `ipBlock` for addresses outside the cluster, such as an external database (`:192-194`).

**Plan:**

- Default-deny for both ingress and egress.
- Allow ingress from the ingress/load-balancer Pods.
- Allow egress to the DB on its port.
- Allow egress to cluster DNS.

**[N] DNS:** the passages I retrieved do not document a DNS rule. Including it is my **[Inference]**: egress isolation would otherwise block name lookups.

### 8. Is base64 enough for Secrets?

**No.**

- **[G]** Secrets are stored *unencrypted* in etcd by default. Anyone with API or etcd access can read them (`concepts/configuration/secret.md:35-40`).
- The required steps are encryption at rest, least-privilege RBAC, restricting Secret access to specific containers, and considering an external Secret store (`secret.md:42-51`).
- **[P]** The encryption configuration file holds key material and must be readable only by the kube-apiserver user. The `identity` fallback still reads plaintext (`tasks/administer-cluster/encrypt-data.md:417-446`).
- **[G] Pod-create permission matters:** anyone who can create a Pod, or indirectly a Deployment, can read any Secret in that namespace and act as any ServiceAccount there. Namespace boundaries are weak (`secret.md:38-40`; `concepts/security/rbac-good-practices.md:102-120`).

**[Inference]** base64 in Git is encoding, not encryption. Remove plaintext Secrets from the repository.

### 9. Storage reclaim policy

- **[G] Where the policy comes from:** a dynamically provisioned PV takes the StorageClass `reclaimPolicy` when it is created, and the default is `Delete`. Manually created PVs keep the policy they were given (`concepts/storage/storage-classes.md:128-135`).
- **[Inference] Changing a StorageClass does not change existing PVs.** The docs say the PV "must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`).
- **Retain:** after PVC deletion, the PV becomes "Released". Data remains, and an admin must clean up and delete the asset (`:187-199`).
- **Delete:** removes both the PV and the external storage asset (`:203-210`).
- **StatefulSets:** deleting or scaling down does *not* delete volumes by default (`concepts/workloads/controllers/statefulset.md:47-54`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) requires the `StatefulSetAutoDeletePVC` feature gate. It applies only to deletion or scale-down, not to a Pod replaced after node failure (`statefulset.md:391-394`, `:417-421`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:132-143`).
- **Deleting a PVC** still triggers the PV's reclaim policy.

**Recommendation:** use `Retain` for database volumes and patch existing PVs explicitly.

### 10. Prioritized rollout and validation checklist

1. Set `maxUnavailable: 0` / `maxSurge: 1` and keep `minAvailable: 5` with `AlwaysAllow`. Validate with a drain test.
2. Add zone spread: `maxSkew: 1`, `DoNotSchedule`. Confirm every node has the zone label. Test losing a zone.
3. Add the startup probe sized to the measured worst case, a readiness probe, and a liveness probe that only checks for deadlock.
4. Raise the grace period above measured request duration plus `preStop`. Verify draining using `serving`.
5. Set CPU requests on every container and a memory limit. Load-test throttling and OOM behaviour.
6. Tune HPA `behavior`, keeping the 300 s scale-down window in mind.
7. Confirm the CNI enforces NetworkPolicy, then apply default-deny plus the allow rules, including DNS.
8. Enable encryption at rest, tighten RBAC (including Pod create), and remove Secrets from Git.
9. Patch DB PVs to `Retain` and document manual cleanup.

**Not guaranteed by these documents; must be validated on the app or cluster:**

- **(a)** Five replicas surviving a node or zone failure. PDBs cannot prevent that.
- **(b)** Long requests finishing within the grace period.
- **(c)** CNI enforcement of NetworkPolicy, and whether `endPort`, SCTP or ICMP are supported.
- **(d)** Rebalancing and capacity after a zone loss.
- **(e)** Actual startup time versus the probe thresholds.
- **(f)** Whether the database tolerates connection churn during rollouts.