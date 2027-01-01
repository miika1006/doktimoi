# Decision memo: production review of a six-replica, three-zone API Deployment

**Basis:** only the supplied Kubernetes v1.32 docs. Citations are `corpus path:lines`. Each point is labelled **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, or **[N]** something the docs do not establish.

**Verdict:** don't approve the design as written. `minAvailable: 5` together with `maxUnavailable: 2` is inconsistent. The 30-second grace period, default-allow networking and base64 Secrets in Git are not safe. The storage reclaim behaviour needs to be set explicitly.

---

### 1. PDB `minAvailable: 5`

- **Node failure:** there is no guarantee. Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" [G] (`docs/concepts/workloads/pods/disruptions.md:26-34,130-131`). Node-pressure eviction also ignores PDBs [G] (`docs/concepts/scheduling-eviction/node-pressure-eviction.md:32-33`), and preemption respects PDBs only on a best-effort basis (`docs/concepts/scheduling-eviction/pod-priority-preemption.md:230-238`). With two Pods per zone, losing a zone leaves four.
- **Node drain:** the budget is enforced, but only through the Eviction API. `kubectl drain` retries rejected evictions until it succeeds or times out [G] (`disruptions.md:107-116,195-197`). With 6 replicas and minAvailable 5, one Pod can be evicted at a time (`disruptions.md:118-121`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:62-65`).
- **Rolling update:** the PDB does not limit it. Deployments "are not limited by PDBs when doing rolling upgrades" [G] (`disruptions.md:133-136`). `maxUnavailable: 2` lets availability drop to 4 (`docs/concepts/workloads/controllers/deployment.md:1191-1199`), which breaks the intent of the PDB and blocks drains while the rollout runs.
- **Recommendation [C]:** use `maxUnavailable: 0` with `maxSurge: 1` (or 25%). Zero is allowed as long as maxSurge is not 0 (`deployment.md:1194,1203-1206`). Set `unhealthyPodEvictionPolicy: AlwaysAllow` (`disruptions.md:138-141`). Budget for extra surge capacity.

### 2. Zone spreading

Use `topologySpreadConstraints` with:
- `topologyKey: topology.kubernetes.io/zone`
- `maxSkew: 1`
- `whenUnsatisfiable: DoNotSchedule`
- `minDomains: 3`
- `matchLabelKeys: [pod-template-hash]`, so each revision is spread on its own [C] (`docs/concepts/scheduling-eviction/topology-spread-constraints.md:82-93,107-126,134-160`).

What each setting means:
- **maxSkew** caps the difference between a zone's Pod count and the global minimum.
- **topologyKey** says which node label defines a domain; nodes must carry that label (lines 117-120, 196-199).
- **DoNotSchedule** (the default) leaves a Pod unscheduled if placing it would break the constraint. **ScheduleAnyway** places it anyway but prefers nodes that reduce skew (lines 124-126).

If a zone goes down:
- **[G]** Zones are discovered from existing nodes, so a zone with zero nodes isn't counted (lines 614-619). Nothing rebalances Pods after they are removed (lines 607-611).
- **[N]** The docs don't spell out what happens to replacement Pods in a zone outage. My inference is that DoNotSchedule with minDomains 3 can leave them Pending, and ScheduleAnyway puts them in the surviving zones. Check this, and make sure two zones can hold 6+ Pods.

### 3. Probes for slow startup

- **startupProbe:** set `failureThreshold × periodSeconds` to cover the worst-case startup. If it never succeeds, the container is killed and its restartPolicy applies [G] (`docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **Other probes wait:** liveness and readiness probes are disabled until the startup probe succeeds (`docs/concepts/workloads/pods/pod-lifecycle.md:492-497`).
- **Traffic stops** when the readiness probe fails: the Pod is removed from the Service endpoints. Readiness defaults to Failure before its initial delay (`pod-lifecycle.md:485-490`), and the probe runs for the container's whole life (`configure-liveness-readiness-startup-probes.md:356-362`).
- **Restart happens** only on a liveness or startup failure (`pod-lifecycle.md:479-483`).
- Readiness and liveness don't depend on each other (`configure-liveness-readiness-startup-probes.md:364-368`). Keep the liveness probe cheap and free of database dependencies **[C]**; the docs themselves don't make that recommendation **[N]**.

### 4. Termination

The sequence [G]:
1. The grace-period countdown starts *before* preStop runs (`docs/reference/kubernetes-api/workload-resources/pod-v1.md:1008`).
2. preStop runs. If it overruns, the kubelet grants one extra 2 seconds (`pod-lifecycle.md:591-601`).
3. SIGTERM (or the image's STOPSIGNAL) goes to each container, in arbitrary order (`pod-lifecycle.md:572,603-610`).
4. At expiry, SIGKILL (`pod-lifecycle.md:636-645`).

At the same time, endpoints are marked terminating with `ready=false`. A `serving` condition is still available for draining (`pod-lifecycle.md:612-632`).

**30 seconds is not guaranteed to finish requests.** It is only the default (`pod-lifecycle.md:594`), and node-pressure hard eviction uses a 0-second grace period (`node-pressure-eviction.md:32-36`). Set `terminationGracePeriodSeconds` to at least preStop time plus the longest request time [C].

### 5. Resources

- **[G]** Going over a CPU limit means throttling. Going over a memory limit can get the container OOM-killed, but only reactively, under memory pressure (`docs/concepts/configuration/manage-resources-containers.md:36-53`).
- **[G]** If you set a limit but no request, the limit is copied as the request (lines 63-66).
- **[G]** If a container has no CPU request, utilization is undefined and the HPA "will not take any action for that metric" (`docs/tasks/run-application/horizontal-pod-autoscale.md:99-101,257-260`).
- **[C]** Set CPU and memory requests on every container, including sidecars.

### 6. HPA behaviour

- Pods that are being deleted are ignored, and failed Pods are discarded. Pods with missing metrics or not-yet-ready Pods are set aside (`horizontal-pod-autoscale.md:153-165`).
- For readiness, the "not yet ready" windows are 30 s (initial readiness delay) and 5 min (CPU initialization period) (lines 167-178).
- For missing metrics, the HPA assumes 100% on scale-down and 0% on scale-up. Not-yet-ready Pods count as 0% on scale-up. If that reverses the direction or lands within tolerance (0.1), nothing happens (lines 146-147, 183-197).
- Status shows the original, unadjusted average (lines 199-202).
- The downscale stabilization window defaults to 300 s and uses the highest recommendation in that window (lines 213-218, 480-483).
- That is why scaling differs from the raw ratio `ceil(current×metric/target)` (lines 131-139).
- **[P]** The Metrics Server must be installed separately (lines 113-116).

### 7. Least-privilege networking

**[G]** How isolation works (`docs/concepts/services-networking/network-policies.md`):
- Pods are non-isolated by default.
- Any policy that selects a Pod with Ingress or Egress in `policyTypes` isolates it in that direction. Allow rules then combine additively, in any order (lines 53-77).
- A connection needs the source Pod's egress **and** the destination Pod's ingress to allow it (lines 79-81).
- Traffic from the Pod's own node is always allowed (lines 35-36, 70-71).

**[C]** The plan:
- Default-deny for both ingress and egress (lines 214-242).
- Allow: ingress-controller/clients → API port, API egress → DB port, DB ingress ← API.
- Allow DNS egress, as the multi-tenancy guidance recommends (`docs/concepts/security/multi-tenancy.md:217-222`).

**[P]** Without a CNI plugin that supports NetworkPolicy, these objects have no effect (`network-policies.md:47-49`; `multi-tenancy.md:231-234`).

### 8. Secrets

Base64 is not sufficient: it is "obscured but not secret" (`docs/concepts/configuration/secret.md:306-307`). **Don't commit Secret manifests to Git.**

**[G]** The risks:
- By default, Secrets are stored unencrypted in etcd.
- Anyone with API or etcd access can read them.
- Anyone who can create Pods, or indirectly Deployments, in a namespace can read every Secret there (`secret.md:35-40`).
- The `list` and `watch` permissions also reveal Secret contents (`docs/concepts/security/rbac-good-practices.md:93-98`).
- Permission to create workloads implicitly grants the namespace's Secrets and the access of any ServiceAccount in it (`rbac-good-practices.md:100-108`).

**[C]** The fix: encryption at rest, least-privilege RBAC, limiting Secrets to the containers that need them, and an external secret store (`secret.md:42-48`). Also restrict who can create workloads and enforce Baseline or Restricted Pod Security (`rbac-good-practices.md:110-115`).

### 9. Storage reclaim

- **[G]** A dynamically provisioned PV takes the StorageClass `reclaimPolicy` when it is created; the default is Delete (`docs/concepts/storage/storage-classes.md:126-135`).
- **[G]** If that's wrong, "the PV must be edited or patched after it is created" (`docs/concepts/storage/persistent-volumes.md:205-210`).
- **[N]** The docs don't explicitly say that editing a class changes nothing for existing PVs. Treat existing PVs as needing a patch of their own.
- **Retain:** after the PVC is deleted, the PV stays as "Released" and the data and storage asset remain until someone cleans them up by hand (lines 185-199).
- **Delete:** the PV and the external asset are both removed (lines 201-205). Deleting a PVC is what triggers the reclaim (lines 180-182).
- **StatefulSets:** deleting or scaling down does not delete volumes by default (`docs/concepts/workloads/controllers/statefulset.md:52-54`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default Retain; the doc says a feature gate must be enabled) can delete PVCs. After that, the PV's own reclaim policy decides what happens (`statefulset.md:387-423`; `docs/tutorials/stateful-application/cassandra.md:245-247`).
- **[C]** Use Retain for database volumes.

### 10. Prioritised rollout and validation checklist

1. Patch database PVs to Retain, keep the StatefulSet PVC policy at Retain, and test a restore.
2. Take Secrets out of Git. Confirm encryption at rest is on, and audit RBAC for get/list/watch on Secrets and for Pod-create rights.
3. Set `maxUnavailable: 0` and `maxSurge: 1` with the PDB (minAvailable 5, AlwaysAllow), then do a test drain.
4. Add startup, readiness and liveness probes sized from measured startup time.
5. Set the grace period and preStop from measured request duration.
6. Set requests and limits on every container, and confirm the HPA reports utilization.
7. Add zone spread constraints, then simulate a zone loss.
8. Apply default-deny policies plus allow rules including DNS, and test both ends of each connection.

**Limits that still need cluster or application validation [N/P]:**
- Whether the CNI actually enforces NetworkPolicy (`network-policies.md:47-49`).
- The real worst-case startup and request-drain times: the docs only give a formula, not values (`configure-liveness-readiness-startup-probes.md:317-318`).
- Whether two zones have enough capacity, and how the node autoscaler handles zones (`topology-spread-constraints.md:614-623`).
- What voluntary-disruption sources the cluster runs (`disruptions.md:58-60,81-89`).
- Metrics Server availability (`horizontal-pod-autoscale.md:115-116`).
- Whether the storage plugin supports Delete (`persistent-volumes.md:203`).
- Database failover behaviour, which these docs don't cover.