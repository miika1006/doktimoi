# Decision memo: production readiness of the six-replica API, checked against the Kubernetes v1.32 docs

**Verdict:** The design should not ship as proposed. `minAvailable: 5` combined with `maxUnavailable: 2` doesn't fit together. The 30-second grace period isn't shown to be long enough for long requests. Default-allow networking and base64 Secrets in Git don't protect anything. Dynamically provisioned storage deletes data by default when its claim is deleted. All paths below are relative to `docs/`.

---

### 1. Does the PDB guarantee five available replicas?

No, in none of the three cases.

- **Node failure.** This is an involuntary disruption (`concepts/workloads/pods/disruptions.md:21-35`). A PDB can't prevent it, but it does count against the budget (`disruptions.md:130-131`). The docs say plainly that a budget "does not truly guarantee" its number of available Pods (`tasks/run-application/configure-pdb.md:148-156`).
- **Node drain.** `kubectl drain` uses the Eviction API, which respects PDBs. Evictions may be rejected and retried until a timeout (`disruptions.md:107-121`). With six replicas and `minAvailable: 5`, only one Pod can be evicted at a time. If one Pod is already down, the drain stalls. The default policy also waits for unhealthy Pods to become healthy, so the docs recommend `AlwaysAllow` (`disruptions.md:138-141`).
- **Rolling update.** Pods taken down by a rollout count against the budget, but "workload resources (such as Deployment…) are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). Setting `maxUnavailable: 2` lets availability fall to 4 (`concepts/workloads/controllers/deployment.md:1189-1201`).

**Recommendation:** use `maxUnavailable: 0` with `maxSurge: 1`. Both can't be 0 at once (`deployment.md:1194-1197,1206-1209`). Express the PDB as `maxUnavailable: 1`, which the docs prefer because it follows replica changes (`configure-pdb.md:174-176`). Plan for extra resource use while old Pods are still terminating (`deployment.md:327-332`).

### 2. Spreading replicas across zones

Use `topologyKey: topology.kubernetes.io/zone`. Each zone then counts as one domain (`reference/kubernetes-api/workload-resources/pod-v1.md:225-227`).

- **maxSkew:** with `DoNotSchedule`, this is the largest allowed gap between the zone with the most matching Pods and the eligible zone with the fewest (`concepts/scheduling-eviction/topology-spread-constraints.md:80-91`).
- **DoNotSchedule vs ScheduleAnyway:** `DoNotSchedule` (the default) leaves a Pod Pending if placing it would break the skew. `ScheduleAnyway` only prefers placements that reduce skew (`topology-spread-constraints.md:124-126`). `minDomains` works only with `DoNotSchedule` (`topology-spread-constraints.md:95-115`).
- **Recommendation:** six replicas with `maxSkew: 1` gives 2/2/2.

**When a zone is unavailable:** the scheduler learns which domains exist from the existing nodes only. A zone with no nodes isn't counted (`topology-spread-constraints.md:615-619`). If `minDomains: 3` is set and fewer zones are eligible, the "global minimum" is treated as 0. That limits each surviving zone to `maxSkew` Pods, so some replacement Pods can stay Pending (`pod-v1.md:248`). The constraint is also not maintained when Pods are removed, for example during scale-down (`topology-spread-constraints.md:607-608`).

**Choice:** `DoNotSchedule` protects the spread but can reduce capacity. `ScheduleAnyway` keeps capacity but gives up the guarantee.

### 3. Probes for slow startup

- **Startup probe.** Add one that checks the same endpoint as liveness. Set `failureThreshold × periodSeconds` to cover the worst-case startup time. The docs example is 30×10s = 300s; if the probe never succeeds, the container is killed (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **When the other probes begin.** Liveness and readiness are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:494-498`; `configure-liveness-readiness-startup-probes.md:398-402`).
- **When traffic stops.** A failed readiness probe removes the Pod from Service endpoints. The container isn't restarted (`pod-lifecycle.md:486-491`; `configure-liveness-readiness-startup-probes.md:419-423`).
- **When a container restarts.** After `failureThreshold` consecutive liveness or startup failures (`configure-liveness-readiness-startup-probes.md:413-418`).
- Readiness and liveness don't depend on each other (`configure-liveness-readiness-startup-probes.md:364-368`).
- Use liveness only for truly unrecoverable states (`configure-liveness-readiness-startup-probes.md:37-41`). A common pattern gives liveness a higher `failureThreshold` than readiness on the same endpoint (`configure-liveness-readiness-startup-probes.md:19-21`).

### 4. Termination order and the 30-second grace period

The sequence is:
1. The Pod is marked Terminating.
2. The `preStop` hook runs. **The grace-period countdown starts before the hook runs** (`pod-v1.md:1700-1702`).
3. TERM is sent to each container, in arbitrary order (`pod-lifecycle.md:584-610`).
4. When the grace period expires, SIGKILL is sent to anything still running (`pod-lifecycle.md:636-645`).
5. If `preStop` is still running when the grace period ends, the kubelet adds a single 2-second extension (`pod-lifecycle.md:596-600`).

**Endpoints:** in parallel, endpoints for the terminating Pod are marked `ready=false` but stay listed with `serving`/`terminating` conditions. Load balancers then stop sending it regular traffic (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:86-117`).

**Is 30 seconds guaranteed to finish requests?** No. 30s is only the default (`pod-lifecycle.md:594-595`). Time spent in `preStop` counts against it. Raise `terminationGracePeriodSeconds` above the longest request time plus the drain delay.

### 5. Requests, limits, throttling vs OOM, and the HPA

- **CPU limits** are enforced by throttling. They're a hard cap.
- **Memory limits** are enforced by OOM kills, reactively, under memory pressure (`concepts/configuration/manage-resources-containers.md:36-53`).
- **Limit with no request:** the limit is copied in as the request (`manage-resources-containers.md:62-66`).
- **Missing CPU requests and the HPA:** if any container lacks a CPU request, the Pod's CPU utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`). Set CPU requests on every container, sidecars included.

### 6. HPA behaviour

**Missing metrics and not-yet-ready Pods** (`horizontal-pod-autoscale.md:129-202`):
- Pods that are being deleted or have failed are ignored.
- Pods with missing metrics, and (for CPU) not-yet-ready Pods, are set aside.
- On recalculation, Pods with missing metrics count as 100% of target for a scale-down and 0% for a scale-up. Not-yet-ready Pods count as 0% for a scale-up.
- If the adjusted ratio reverses direction or falls within the 0.1 tolerance, nothing happens.
- Readiness is judged using the defaults `initial-readiness-delay` (30s) and `cpu-initialization-period` (5m). Slow startup matters here.

**Downscale stabilization:** the default window is 300s. Scale-up has no window but is capped at the larger of 100% or 4 Pods per 15s (`horizontal-pod-autoscale.md:455-486`). So the replica count can differ from the raw ratio.

### 7. Least-privilege networking

**Isolation:**
- Pods are non-isolated by default (`concepts/services-networking/network-policies.md:208-212`).
- A Pod becomes isolated in a direction once any policy that selects it lists that direction in `policyTypes`. Allowed traffic then comes only from the union of policies, so policies are additive and don't conflict (`network-policies.md:51-77`).
- A connection needs **both** egress allowed at the source and ingress allowed at the destination (`network-policies.md:79-81`).

**Plan:**
1. Apply default deny for both directions (`network-policies.md:254-262`).
2. Allow ingress from the gateway or ingress controller.
3. Allow egress to the database on its port only. Make sure the database side allows ingress from the API too.
4. Allow DNS. The docs recommend pairing default-deny with a rule that lets Pods query DNS (`concepts/security/multi-tenancy.md:215-221`). They show no port-53 example; the exact search found none.

**Prerequisite:** a CNI plugin that implements NetworkPolicy. Without one, policies are silently ignored (`multi-tenancy.md:232-234`). Deny is only guaranteed for TCP, UDP and SCTP (`network-policies.md:275-279`). Whether a policy change affects connections that are already open depends on the implementation (`network-policies.md:464-472`).

### 8. Is base64 enough for Secrets?

No. Base64 "is obscured but not secret" (`concepts/configuration/secret.md:304-306`). Secrets are stored unencrypted in etcd by default.

**Pod creation matters too:** anyone who can create a Pod, or a Deployment, in the namespace can read every Secret in it (`secret.md:34-41`). Workload creation also grants the access of any ServiceAccount in that namespace (`concepts/security/rbac-good-practices.md:100-108`).

**Required steps** (`secret.md:43-48`):
- Turn on encryption at rest. A KMS provider is preferred over raw keys (`tasks/administer-cluster/encrypt-data.md:351-366`).
- Use least-privilege RBAC for Secrets and for creating workloads.
- Restrict Secret access to the containers that need it.
- Consider an external secret store.
- Remove base64 Secrets from Git.

### 9. Changing a StorageClass reclaim policy

- Dynamically provisioned PVs take the class's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-132`; `reference/kubernetes-api/config-and-storage-resources/persistent-volume-v1.md:118-120`).
- If the class doesn't match what you need, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:205-210`).
- **Inference, not stated directly:** changing the StorageClass later doesn't rewrite existing PVs. Each PV carries its own `persistentVolumeReclaimPolicy`, so you must patch existing PVs yourself. The linked change-PV task isn't in the indexed corpus.

**Retain vs Delete:**
- **Retain:** deleting the PVC leaves the PV in a Released state. Cleanup and reuse are manual (`persistent-volumes.md:185-200`).
- **Delete:** removes both the PV and the external storage asset (`persistent-volumes.md:202-205`).

**PVC deletion vs StatefulSet deletion or scaling:**
- Deleting a PVC triggers the reclaim policy (`persistent-volumes.md:178-183`).
- Deleting or scaling down a StatefulSet does *not* delete volumes by default (`concepts/workloads/controllers/statefulset.md:47-54`).
- `persistentVolumeClaimRetentionPolicy` `whenDeleted`/`whenScaled` both default to `Retain`. With `Delete`, they remove the PVCs, and the PV reclaim policy then applies (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-143`; `statefulset.md:412-420`).

### 10. Prioritized rollout and validation checklist

1. **Secrets:** turn on encryption at rest (KMS), tighten RBAC for Secrets and workload creation, and take Secrets out of Git (Q8).
2. **Storage:** set database PVs to `Retain`, patch existing PVs, and check PVC retention settings (Q9).
3. **Networking:** confirm the CNI enforces NetworkPolicy, then apply default-deny plus allows for ingress, the database on both ends, and DNS (Q7).
4. **Rollout and PDB:** `maxSurge: 1`, `maxUnavailable: 0`; PDB `maxUnavailable: 1` with `AlwaysAllow` (Q1).
5. **Probes:** startup probe sized to the measured worst-case start; readiness gates traffic; conservative liveness (Q3).
6. **Termination:** `preStop` drain plus a longer `terminationGracePeriodSeconds` (Q4).
7. **Resources and HPA:** CPU requests on every container, memory limits, HPA defaults reviewed (Q5–Q6).
8. **Zone spread:** add the constraint and test losing a zone (Q2).

**Limits these docs don't guarantee, which you still need to validate:**
- Worst-case startup time and longest request time. These set the probe thresholds and the grace period (Q3–Q4).
- How fast load balancers or ingress actually stop sending traffic to terminating endpoints.
- Whether the CNI enforces NetworkPolicy, including how it treats existing connections (Q7).
- Whether a node autoscaler knows about the zones, since zones without nodes are invisible to the scheduler (`topology-spread-constraints.md:615-623`).
- Whether the database tolerates connection churn and new connections bursting in during HPA scale-up. The docs say nothing on this.
- Whether the storage backend supports `Delete`/`Retain` the way you expect.