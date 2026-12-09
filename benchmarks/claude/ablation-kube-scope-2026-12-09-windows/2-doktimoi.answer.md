Evidence is collected. I'm writing the memo now.

# Decision memo: six-replica zonal API on Kubernetes v1.32

**Verdict:** Don't approve the design as proposed. The PDB, the rollout settings, the networking and the Secrets handling all need changes. Paths below are relative to `docs/`.

Each point is tagged as one of:
- **[G]** a documented guarantee or behaviour
- **[C]** a configuration choice
- **[P]** a prerequisite
- **[N]** something these documents do not establish

---

### 1. Does `minAvailable: 5` keep five replicas available?

No, not in any of the three cases.

- **Node failure.** This is an involuntary disruption (`concepts/workloads/pods/disruptions.md:21-34`). A PDB cannot prevent it, but it still counts against the budget (`disruptions.md:130-131`). "A disruption budget does not truly guarantee" the minimum. If a node fails while the app is already at the minimum, availability drops below it (`tasks/run-application/configure-pdb.md:148-156`). **[G]**
- **Node drain.** Draining is voluntary. `kubectl drain` uses the Eviction API, which respects the PDB and retries rejected evictions (`disruptions.md:107-116`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time. If a Pod is already unavailable, the drain stalls. Setting `minAvailable` to the replica count makes a drain never complete (`configure-pdb.md:158-162`). By default, a drain waits for unhealthy Pods to become healthy; `AlwaysAllow` is the recommended unhealthy-Pod eviction policy (`disruptions.md:138-141`). **[G]**
- **Rolling update.** Deployments "are not limited by PDBs when doing rolling upgrades", although those Pods still count against the budget (`disruptions.md:133-137`). `maxUnavailable: 2` lets availability fall to 4 of 6, which is below the PDB minimum. **[G]**

**Recommendation [C]:**
- Use a PDB with `maxUnavailable: 1`. It follows replica-count changes, which suits an HPA-managed Deployment (`configure-pdb.md:174-176`).
- Set `unhealthyPodEvictionPolicy: AlwaysAllow`.
- Use a rollout of `maxSurge: 1`, `maxUnavailable: 0`. Both fields cannot be 0 at the same time, the default for each is 25%, and percentages for `maxUnavailable` round down (`concepts/workloads/controllers/deployment.md:1189-1207`).
- Spare cluster capacity for the surge Pod is a prerequisite **[P]** (`tutorials/stateful-application/zookeeper.md:1150-1153`).

### 2. Zone spreading

- **`topologyKey`** names a node label. Each label value is one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`). Use `topology.kubernetes.io/zone` (`reference/kubernetes-api/workload-resources/pod-v1.md:209-263`). **[C]**
- **`maxSkew`** is required and must be greater than 0. With `DoNotSchedule`, it is the largest allowed difference between a domain's matching Pods and the global minimum. With `ScheduleAnyway`, it only raises the preference for domains that reduce skew (`topology-spread-constraints.md:82-93`).
- **`DoNotSchedule`** (the default) refuses placement. **`ScheduleAnyway`** still schedules, but prefers low-skew nodes (`topology-spread-constraints.md:125-127`). That preference is weighed together with other scheduling priorities (`topology-spread-constraints.md:350-354`). `minDomains` works only with `DoNotSchedule`. When there are fewer eligible domains than `minDomains`, the global minimum is treated as 0 (`topology-spread-constraints.md:107-115`).

**Recommendation [C]:** use zone, `maxSkew: 1`, `DoNotSchedule` and `minDomains: 3`.

**If a zone is unavailable:** with `minDomains: 3` and only two eligible zones, the global minimum becomes 0. New Pods in the surviving zones then fail the skew check and stay Pending. This is my inference from lines 107-115, not a documented example. Choose `ScheduleAnyway` if the team wants capacity to come back first and balance second.

Other limits **[G]**:
- Constraints are not re-checked after Pods are removed, so a scale-down can leave zones imbalanced.
- The scheduler only knows the zones that currently have nodes. A node pool scaled to zero disappears from the calculation (`topology-spread-constraints.md:605-623`).

### 3. Probes for slow startup

- **startupProbe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time. For example, 30 × 10 s gives 300 s. If it never succeeds, the container is killed at that point and the restart policy applies (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`). **[C]**
- **Other probes:** while a startup probe is defined, "all other probes are disabled … until it succeeds" (`concepts/workloads/pods/pod-lifecycle.md:474-500`). **[G]**
- **When traffic stops:** when the readiness probe fails, the Pod's IP is removed from the Service endpoints. Readiness counts as Failure before the initial delay (`pod-lifecycle.md:486-491`). **[G]**
- **When the container restarts:** when the liveness probe fails, the kubelet kills the container (`pod-lifecycle.md:479-483`). **[G]**
- **Recommendation [C]:** give liveness a higher `failureThreshold` than readiness, so the Pod goes unready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`). Misconfigured liveness probes can cause cascading restarts under load (`configure-liveness-readiness-startup-probes.md:43-48`).

### 4. Termination order

1. The Pod is marked terminating and the grace-period clock starts. If a `preStop` hook exists and the grace period is not 0, it runs first. The default grace period is 30 s. If the hook is still running when the period ends, the kubelet adds one 2-second extension (`pod-lifecycle.md:585-601`).
2. TERM is then sent to process 1 in each container, in arbitrary order unless sidecars are used (`pod-lifecycle.md:603-610`).
3. At the same time, the control plane updates EndpointSlices. Terminating endpoints show `ready: false` but can still report `serving` (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:100-117`).
4. When the grace period ends, SIGKILL is sent to anything still running (`pod-lifecycle.md:636-645`).

**Is 30 seconds enough? [N]** Nothing guarantees it. `preStop` and the application's own drain share the same clock, and the docs tell you to raise `terminationGracePeriodSeconds` when the hook needs longer (`pod-lifecycle.md:598-601`). Evictions also honour this setting (`disruptions.md:143-145`). The grace period must be sized from the measured longest request plus `preStop` time.

### 5. Resources

- **Requests** are not caps (`concepts/configuration/manage-resources-containers.md:27-33`).
- **CPU limits** are enforced by throttling. **Memory limits** are enforced reactively by OOM kills, so a container can exceed its limit for a while before it is killed (`manage-resources-containers.md:36-53`). **[G]**
- **Limit without a request:** the limit is copied as the request (`manage-resources-containers.md:63-67`).
- **Side effects:** CPU limits "can have unintended effects on auto-scaling", and a memory limit above the request exposes the node to OOM (`concepts/security/security-checklist.md:142-152`).
- **HPA:** if any container lacks a CPU request, CPU utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`). **[G]**
- **Recommendation [C]:** set a CPU request on every container, set memory request equal to the memory limit, and decide on CPU limits only after load testing.

### 6. HPA behaviour

- **Missing metrics:** the average is recomputed conservatively. Those Pods are assumed to use 100% of target on scale-down and 0% on scale-up (`horizontal-pod-autoscale.md:183-186`).
- **Not-yet-ready Pods:** on a scale-up they are assumed to use 0%. The ratio is then recomputed, and if it reverses direction or falls within tolerance, nothing happens (`horizontal-pod-autoscale.md:188-197`). **[G]**
- **Readiness windows:** the initial-readiness delay defaults to 30 s and the CPU-initialization period to 5 min (`horizontal-pod-autoscale.md:167-178`). Slow-starting Pods are affected by both.
- **Stabilization:** the default downscale window is 300 s. Scale-up has no window, but is limited to 100% or 4 Pods per 15 s (`horizontal-pod-autoscale.md:455-486`).
- **Why scaling differs from the raw ratio:** the reported utilization is the original value, not the conservative one used for the decision (`horizontal-pod-autoscale.md:199-202`).
- **Prerequisite [P]:** Metrics Server must be deployed separately (`horizontal-pod-autoscale.md:113-117`).

### 7. Least-privilege networking

- **Isolation:** Pods are non-isolated by default. A Pod becomes isolated for ingress or egress once any policy selects it with that `policyType`. Allowed traffic is the union of all applicable policies, and replies are implicitly allowed (`concepts/services-networking/network-policies.md:51-76`).
- **Both ends:** a connection needs the source's egress and the destination's ingress to allow it (`network-policies.md:78-81`). **[G]**
- **Recommendation [C]:**
  - Add namespace default-deny for both directions (`network-policies.md:254-262`).
  - Allow ingress to the API port only from the ingress layer.
  - Allow egress only to the database's port, and add matching ingress on the database side.
- **DNS [N]:** these docs show no DNS-egress example. The team must add an explicit egress rule to the cluster DNS (inference) and test name resolution.
- **CNI [P]:** without a plugin that enforces NetworkPolicy, the objects "will have no effect" (`network-policies.md:45-49`).
- **Protocols:** deny is guaranteed only for TCP, UDP and SCTP (`network-policies.md:264-279`). `endPort` also depends on the plugin (`network-policies.md:301-307`).

### 8. Secrets

Base64 isn't protection. The values are "obscured but not secret" (`concepts/configuration/secret.md:304-307`) and are merely the required serialization of `data` (`secret.md:448-457`). Committing them to Git exposes them. **[G]**

By default, Secrets are stored unencrypted in etcd. Anyone with API or etcd access can read them, and anyone allowed to create Pods, or even Deployments, in the namespace can read every Secret there (`secret.md:34-47`).

**Required [C]:**
- Enable encryption at rest and confirm the `k8s:enc:` prefix appears in etcd (`tasks/administer-cluster/encrypt-data.md:534-588`).
- Grant least-privilege RBAC. Note that the `edit` role grants Secret access and lets a user run Pods as any ServiceAccount (`reference/access-authn-authz/rbac.md:667-672`).
- Limit which containers mount the Secret, and prefer an external store or volume mounts (`concepts/security/security-checklist.md:245-268`).

### 9. Storage reclaim

- **How PVs get their policy:** dynamically provisioned PVs inherit the StorageClass `reclaimPolicy`, which defaults to `Delete` (`reference/kubernetes-api/config-and-storage-resources/storage-class-v1.md:95-97`). To change it after creation, each PV "must be edited or patched" (`concepts/storage/persistent-volumes.md:201-210`).
- **Changing the StorageClass [N]:** the docs don't state outright that editing the StorageClass leaves existing PVs alone. My inference from the wording above is that existing PVs keep their policy. Verify this and patch them explicitly.
- **`Delete`:** removes both the PV and the external storage asset.
- **`Retain`:** leaves a "Released" PV that requires manual cleanup (`persistent-volumes.md:185-199`).
- **StatefulSet PVCs:** these are separate from PVC deletion. `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`, both default `Retain`) needs the `StatefulSetAutoDeletePVC` feature gate. It applies only to StatefulSet deletion or scale-down, not to node-failure replacement (`concepts/workloads/controllers/statefulset.md:388-421`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-157`).
- **Recommendation:** use `Retain` for the database volumes.

### 10. Prioritized rollout checklist

1. Remove Secrets from Git and rotate them. Enable encryption at rest and verify it in etcd. Tighten RBAC, including who can create Pods or Deployments (Q8).
2. Set existing database PVs to `Retain` by patching each PV, and confirm the StatefulSet retention policy (Q9).
3. Confirm the CNI enforces NetworkPolicy. Apply default-deny, then the allow rules, including DNS. Test each path from both ends (Q7).
4. Set CPU and memory requests and confirm Metrics Server is running. Check that the HPA reports utilization (Q5, Q6).
5. Add a startup probe sized to the measured worst-case startup, plus readiness and liveness probes (Q3).
6. Measure the longest request, then set `preStop` and `terminationGracePeriodSeconds` from it. Verify that terminating endpoints stop receiving new traffic (Q4).
7. Use a PDB with `maxUnavailable: 1` and `AlwaysAllow`, and a rollout with `maxSurge: 1`, `maxUnavailable: 0`. Rehearse a drain and an update (Q1).
8. Add a zone spread constraint and run a test with one zone down (Q2).

**Still needs application or cluster validation (not guaranteed by these docs):**
- Whether in-flight requests finish within the grace period.
- Whether the CNI enforces policy for every protocol in use, and whether DNS rules work.
- Whether there is enough node and zone capacity for surge, rescheduling and the zone-loss case. Nothing here guarantees spare capacity, and the docs say spare capacity should be allocated (`tutorials/stateful-application/zookeeper.md:1153`).
- Whether the database tolerates connection churn and failover. These docs say nothing about it.
- Whether the HPA thresholds hold up under real load, given the readiness delays above.