# Decision memo: six-replica API on Kubernetes v1.32

**Recommendation: do not approve the design as proposed.** Five parts conflict with the documentation: the PDB and rollout settings work against each other, the 30-second grace period is not shown to cover long requests, networking is open by default, Secrets are only base64-encoded, and the storage defaults can delete data. All paths below are under `docs/`.

**Labels used:** **[G]** documented guarantee or behaviour · **[C]** configuration choice · **[P]** prerequisite · **[N]** not established by these docs.

---

### 1. Does the PDB guarantee five available replicas?

No.
- **Node failure:** A PDB cannot prevent involuntary disruptions, but they still count against the budget [G] (`concepts/workloads/pods/disruptions.md:92-131`). The docs say plainly that a budget "does not truly guarantee" the minimum, and a node failure can take you below it (`tasks/run-application/configure-pdb.md:106-176`).
- **Node drain:** `kubectl drain` goes through the Eviction API, which enforces the PDB and retries rejected evictions [G] (`disruptions.md:92-131`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time. Evicted Pods still get their full termination grace period (`disruptions.md:133-145`).
- **Rolling update:** Deployments "are not limited by PDBs when doing rolling upgrades" [G] (`disruptions.md:133-145`). With `maxUnavailable: 2`, availability can drop to 4 (`concepts/workloads/controllers/deployment.md:1183-1310`).

**Recommendation [C]:**
- Rollout: `maxUnavailable: 0`, `maxSurge: 1`. The two cannot both be 0 (`deployment.md:1183-1310`).
- Expect extra resource use: terminating Pods are not counted in `availableReplicas` (`deployment.md:327-332`).
- PDB: use `maxUnavailable: 1` instead of `minAvailable: 5`. The docs recommend it because it follows replica-count changes, which matters with HPA (`configure-pdb.md:106-176`).
- Set `unhealthyPodEvictionPolicy: AlwaysAllow` so drains are not blocked by misbehaving Pods (`disruptions.md:133-145`).

### 2. Spreading across zones

Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`:
- `topologyKey` is a node label key. Nodes with the same value form one domain [G].
- With `DoNotSchedule` (the default), `maxSkew` is a hard limit on the gap between a domain and the global minimum. With `ScheduleAnyway`, the scheduler only prefers placements that reduce skew [G] (`concepts/scheduling-eviction/topology-spread-constraints.md:76-126`).
- With `DoNotSchedule`, the cluster can stay unbalanced, but the scheduler will not make it more unbalanced (`reference/kubernetes-api/workload-resources/pod-v1.md:209-263`). `ScheduleAnyway` keeps Pods schedulable, but that preference is weighed together with other scoring (`topology-spread-constraints.md:335-354`).

**Prerequisite [P]:** the kubelet or cloud-controller-manager sets the zone label only when a cloud provider is in use (`reference/labels-annotations-taints/_index.md:1062-1103`).

**When a zone is unavailable:**
- The scheduler learns about domains only from existing nodes. A zone with zero nodes is not considered at all (`topology-spread-constraints.md:605-623`).
- Spread is not maintained when Pods are removed (`topology-spread-constraints.md:605-623`).
- Losing one zone removes 2 of the 6 replicas, leaving 4, which is below the PDB.
- [N] The docs do not state exactly how Pending replacements behave in this situation. Test it.

### 3. Probes for slow startup

- **Startup probe:** Set `failureThreshold × periodSeconds` to cover the worst-case startup time. Until it succeeds, all other probes are disabled. If it never succeeds, the container is killed (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`; `concepts/workloads/pods/pod-lifecycle.md:474-500`) [G].
- **Readiness probe:** A failure removes the Pod's IP from Service endpoints. The container is not restarted.
- **Liveness probe:** A failure kills the container, and its restart policy applies (`pod-lifecycle.md:474-500`).
- Restarts happen after `failureThreshold` consecutive failures, and the kubelet honours `terminationGracePeriodSeconds`. `initialDelaySeconds` for the other probes does not start counting until the startup probe succeeds (`configure-liveness-readiness-startup-probes.md:398-429`).
- **[C]:** Point liveness at a cheap endpoint with a higher `failureThreshold` than readiness (`configure-liveness-readiness-startup-probes.md:1-41`).

### 4. Termination order

1. The Pod is marked Terminating, and the kubelet runs `preStop` (`pod-lifecycle.md:584-610`).
2. The grace-period countdown **starts before `preStop` runs**, so the hook's time counts against it (`pod-v1.md:1688-1713`). If the hook is still running when the period expires, the kubelet allows one extra 2 seconds.
3. TERM goes to process 1 in each container (`pod-lifecycle.md:584-610`). When the grace period expires, KILL goes to any remaining processes (`pod-lifecycle.md:559-582`).
4. **At the same time**, the control plane marks the endpoint as terminating. `ready` is always false, so load balancers stop sending it regular traffic. `serving` still reports actual readiness and can be used for draining (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:86-117`).

**Is 30 seconds enough?** It is not guaranteed. The docs say to set the grace period "longer than the expected cleanup time" (`pod-v1.md:269-295`). [N] How long endpoint removal takes to reach load balancers is not documented. Measure your worst-case request time and set the grace period above it.

### 5. CPU and memory resources

- **CPU limit:** enforced by throttling [G].
- **Memory limit:** enforced reactively by the OOM killer, and only when the kernel detects memory pressure.
- A limit with no request causes the limit to be copied as the request (`concepts/configuration/manage-resources-containers.md:27-67`).
- **HPA:** utilization is calculated as a percentage of the request. If any container is missing a CPU request, CPU utilization is undefined and **HPA takes no action** for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-121`).
- **[C]:** Set a CPU request on every container.

### 6. HPA behaviour

- **Raw formula:** `desiredReplicas = ceil(current × currentMetric / desiredMetric)`. Scaling is skipped when the ratio is within the 0.1 tolerance (`horizontal-pod-autoscale.md:129-165`).
- **Pods set aside:** Pods that are terminating or failed are ignored. Pods with missing metrics, and Pods that are not yet ready, are set aside.
- **Missing metrics:** these Pods are assumed to use 100% of target on scale-down and 0% on scale-up.
- **Not-yet-ready Pods:** assumed to use 0% on scale-up. If the adjusted ratio reverses direction or falls within tolerance, nothing happens.
- **Readiness windows:** controlled by `--horizontal-pod-autoscaler-initial-readiness-delay` (default 30s) and `--horizontal-pod-autoscaler-cpu-initialization-period` (default 5m) (`horizontal-pod-autoscale.md:167-202`). Slow startup interacts with both.
- **Scale-down:** the default stabilization window is 300 seconds. Scale-up has no stabilization window and adds up to 4 Pods or 100% per 15 seconds (`horizontal-pod-autoscale.md:455-486`).
- **[P]:** Metrics Server must be deployed separately (`horizontal-pod-autoscale.md:89-121`).

### 7. Least-privilege networking

- Pods are non-isolated by default. A policy that selects a Pod and lists Ingress or Egress in `policyTypes` isolates it in that direction [G].
- Policies are additive: the allowed traffic is the union of all matching policies.
- A connection needs **both** egress allowed at the source and ingress allowed at the destination (`concepts/services-networking/network-policies.md:51-81`).

**Plan [C]:**
1. Apply a namespace-wide default-deny for both ingress and egress (`network-policies.md:234-262`).
2. Allow ingress to the API only from the ingress layer.
3. Allow egress from the API only to the database port. Use `ipBlock` if the database is outside the cluster, noting that SNAT behaviour varies by plugin (`network-policies.md:142-203`).

**DNS [N]:** `network-policies.md` never mentions DNS (an exact search finds no match). Add an explicit DNS egress rule yourself and test it.

**[P]:** A policy has no effect unless the network plugin supports NetworkPolicy (`network-policies.md:45-81`; `concepts/security/security-checklist.md:52-56`).

### 8. Secrets

Base64 is not protection. Secrets are stored unencrypted in etcd by default. Anyone with API access or etcd access can read them. Anyone who can create a Pod, including indirectly through a Deployment, can read every Secret in that namespace (`concepts/configuration/secret.md:1-53`). Base64 is "obscured but not secret" (`secret.md:240-307`).

**Required steps:**
- **Encryption at rest:** use `EncryptionConfiguration` with `aescbc`, or preferably `kms`. A raw key in the config file improves security only moderately (`tasks/administer-cluster/encrypt-data.md:347-446`). Keep `identity` only as a migration fallback.
- **Least-privilege RBAC:** scope permissions to a namespace and avoid wildcards (`concepts/security/rbac-good-practices.md:23-45`). `list` and `watch` on Secrets reveal their contents. Workload-creation rights grant indirect access to Secrets and service accounts (`rbac-good-practices.md:93-120`).
- **Git [N]:** The docs I retrieved do not address storing Secrets in Git. Treat committed base64 values as plaintext and remove them.

### 9. Reclaim policy

- Dynamically provisioned PVs take their reclaim policy from the StorageClass, which defaults to `Delete`. Manually created PVs keep the policy assigned at creation (`concepts/storage/storage-classes.md:126-135`).
- After creation, the PV itself "must be edited or patched" (`concepts/storage/persistent-volumes.md:178-210`). *Inference:* changing the StorageClass does not change existing PVs. The linked change-reclaim-policy task page is not in this corpus.

| Policy | When the PVC is deleted |
|---|---|
| `Delete` | The PV object **and** the external storage asset are removed. |
| `Retain` | The PV becomes "released". An admin must clean up and delete the asset manually. |

Source: `persistent-volumes.md:178-210`.

**PVC deletion vs. StatefulSet deletion or scaling:**
- Deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:47-64`).
- `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`, default `Retain`) needs the `StatefulSetAutoDeletePVC` feature gate [P] (`statefulset.md:387-436`).
- Once a PVC is actually deleted, the PV's reclaim policy decides what happens to the data.
- Volumes cannot attach across zones (`labels-annotations-taints/_index.md:1105-1125`). This limits failover for zonal storage.

### 10. Prioritized rollout checklist

1. Enable encryption at rest (KMS), rotate the Secrets that are in Git, and tighten RBAC, including who can create workloads.
2. Set `reclaimPolicy: Retain` on the database StorageClass, patch existing PVs, and confirm PVC retention settings.
3. Add CPU and memory requests to every container, confirm Metrics Server is running, set HPA `minReplicas ≥ 6`, and keep the 300s scale-down window.
4. Add the startup, readiness and liveness probes from Q3.
5. Add `preStop`, raise `terminationGracePeriodSeconds` above measured worst-case request time plus `preStop` time, and handle SIGTERM in the app.
6. Use rollout `maxSurge: 1` / `maxUnavailable: 0`, a PDB with `maxUnavailable: 1`, and `AlwaysAllow` for unhealthy Pods.
7. Add zone topology spread (`maxSkew: 1`, `DoNotSchedule`) and confirm nodes carry the zone label.
8. Confirm the CNI enforces NetworkPolicy, then apply default-deny plus allows for ingress, the database and DNS.
9. Test a drain, a rollout during peak load, and the loss of a zone.

**Limits these documents do not guarantee (validate them yourself):**
- That endpoint removal propagates to load balancers before SIGTERM arrives, and that the new grace period actually covers your longest requests.
- Scheduling behaviour and PDB compliance when a whole zone is lost (4 of 6 replicas remain).
- DNS egress rules, `ipBlock` and SNAT behaviour under your CNI.
- Whether HPA reacts fast enough given slow startup and the readiness delays.
- Database failover and cross-zone volume availability.
- Whether your storage driver supports the `Delete` reclaim policy and finalizers as expected.