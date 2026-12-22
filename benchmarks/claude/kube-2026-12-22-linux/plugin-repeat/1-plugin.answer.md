# Decision memo: six-replica API design review (Kubernetes v1.32 docs)

**Verdict:** Do not approve the design as written. `minAvailable: 5` together with `maxUnavailable: 2` conflicts with itself. The documents do not show that 30 s is enough to drain long requests. Default-allow networking and base64 Secrets kept in Git do not protect anything. Paths below are relative to `docs/`.

**Labels:** **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs. Text marked *Inference* is my own reasoning and has no citation.

---

### 1. PDB `minAvailable: 5`

- **Node failure:** This is an involuntary disruption (`concepts/workloads/pods/disruptions.md:26-34`). **[G]** A PDB cannot prevent it, but the lost Pods still count against the budget (`disruptions.md:130-131`). So the PDB does not guarantee five replicas when a node fails.
- **Node drain:** `kubectl drain` goes through the Eviction API. Evictions that would break the budget are rejected and retried until a timeout (`disruptions.md:107-120`). **[G]** This holds only for tools that call the Eviction API. Deleting Pods or Deployments directly skips the PDB (`disruptions.md:62-65`).
- **Rolling update:** Pods taken down by a rollout count against the budget, but Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). `maxUnavailable: 2` permits 4 available Pods out of 6. That would use up the whole budget, and a drain at the same moment would then be blocked.
- **Recommendation [C]:** Set `maxUnavailable: 0` and `maxSurge: 1` (or 25%). `maxUnavailable` cannot be 0 if `maxSurge` is also 0 (`concepts/workloads/controllers/deployment.md:1189-1212`). Consider `minAvailable: 4` or `maxUnavailable: 1`, so a drain can make progress while one Pod is already disrupted. *Inference:* with six replicas and `minAvailable: 5`, any single unready Pod stops every eviction.

### 2. Zone spreading

- `topologyKey` is a node label key. Each value of that key is one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:113-118`).
- With `DoNotSchedule`, `maxSkew` is the largest allowed difference from the global minimum. With `ScheduleAnyway`, the scheduler only prefers placements that lower the skew (`topology-spread-constraints.md:82-93`). `DoNotSchedule` is the default (`topology-spread-constraints.md:120-123`).
- `ScheduleAnyway` always schedules, but its preference is "jointly normalized" with other scoring (`topology-spread-constraints.md:350-354`).
- **Recommendation [C]:** Use two constraints, one on `topology.kubernetes.io/zone` and one on hostname (`topology-spread-constraints.md:380-383`). Use `maxSkew: 1` with `DoNotSchedule` for the zone constraint. Without your own constraints, the built-in defaults are soft: `maxSkew` 5 per zone with `ScheduleAnyway` (`topology-spread-constraints.md:536-547`).
- **Zone unavailable [N]:**
  - The constraints are not re-enforced when Pods are removed (`topology-spread-constraints.md:605-611`).
  - Zones are only known from existing nodes, so a zone scaled to zero nodes is not considered (`topology-spread-constraints.md:614-623`).
  - *Inference:* with a hard zone constraint, replacement Pods for a lost zone may stay Pending. With a soft constraint, they pile into the surviving zones.

### 3. Probes for slow startup

- **[G]** While a startup probe is defined, all other probes are disabled until it succeeds. If it fails, the container is killed (`concepts/workloads/pods/pod-lifecycle.md:492-498`). Liveness and readiness delays start only after the startup probe succeeds (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:398-402`).
- **[C]** Set `failureThreshold × periodSeconds` to cover the worst-case startup time (`configure-liveness-readiness-startup-probes.md:313-340`).
- **When traffic stops:** when the readiness probe fails, the Pod's IP is removed from the Service endpoints (`pod-lifecycle.md:485-490`).
- **When the container restarts:** when the liveness probe fails, the kubelet kills the container (`pod-lifecycle.md:480-483`).
- Use a higher liveness `failureThreshold` than readiness, so the Pod goes not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).
- **[N]** The actual startup time must be measured.

### 4. Termination

1. The Pod is marked Terminating. If a `preStop` hook exists, it runs inside the grace period, which defaults to 30 s. A hook still running when the period ends gets one extra 2 s. A longer hook needs a larger `terminationGracePeriodSeconds` (`pod-lifecycle.md:581-601`).
2. TERM is sent to PID 1 in each container, in arbitrary order (`pod-lifecycle.md:603-610`).
3. At the same time, the control plane evaluates removing the Pod from EndpointSlices. Terminating endpoints have `ready=false`, so load balancers stop using them for regular traffic. `serving` shows actual readiness during draining (`pod-lifecycle.md:612-635`; `concepts/services-networking/endpoint-slices.md:102-117`).
4. When the grace period ends, SIGKILL is sent (`pod-lifecycle.md:637-641`).

**[N]** 30 s is not guaranteed to finish long requests. Set the grace period above the longest request time plus the `preStop` time. Endpoint removal runs concurrently with shutdown and is not ordered before it.

### 5. Resources

- **[G]** CPU limits are enforced by throttling. Memory limits are enforced reactively by OOM kills, only under memory pressure (`concepts/configuration/manage-resources-containers.md:43-61`).
- **[G]** HPA utilization is calculated as a percentage of the request. If any container lacks the request, utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:92-102`, `:257-275`).
- **[C]** Set CPU and memory requests on every container, including sidecars. Set a memory limit. Treat a CPU limit as a choice between throttling and burst latency.
- Pod-level averaging can hide one hot container. `ContainerResource` targets a single container (`horizontal-pod-autoscale.md:276-311`).

### 6. HPA behaviour

- Pods being deleted are ignored. Pods missing metrics are set aside (`horizontal-pod-autoscale.md:155-162`).
- For CPU, not-yet-ready Pods are set aside. The windows are `--horizontal-pod-autoscaler-initial-readiness-delay` (default 30 s) and `--horizontal-pod-autoscaler-cpu-initialization-period` (default 5 min) (`horizontal-pod-autoscale.md:164-179`).
- Missing metrics are counted as 100% of the target on scale-down and 0% on scale-up. Not-yet-ready Pods count as 0% on scale-up (`horizontal-pod-autoscale.md:184-191`).
- The ratio is then recalculated. No action is taken if the direction reverses or the result is within tolerance. Status still shows the original average (`horizontal-pod-autoscale.md:188-202`).
- The default scale-down stabilization window is 300 s. Scale-up has none (limit: 4 Pods or 100% per 15 s) (`horizontal-pod-autoscale.md:457-486`).
- So actual scaling differs from the raw ratio.
- **[P]** A metrics API, usually Metrics Server, must be deployed separately (`horizontal-pod-autoscale.md:114-119`).

### 7. Least-privilege networking

- **[G]** Pods are non-isolated by default. A Pod becomes isolated for ingress or egress when a policy that selects it lists that direction in `policyTypes`. Allowed connections are the union of all applicable policies, and reply traffic is implicitly allowed (`concepts/services-networking/network-policies.md:53-77`).
- Both the source's egress and the destination's ingress must allow a connection (`network-policies.md:79-81`). Allow API→DB egress *and* DB ingress from the API.
- **[C]** Start from a default deny for ingress and egress (`network-policies.md:256-262`). Then add allows for: ingress from clients and controllers, egress to the database port, and DNS.
- **[N]** The documents I retrieved give no DNS-specific rule. *Inference:* default-deny egress blocks name resolution unless you allow it.
- **[P]** A NetworkPolicy has no effect unless the network plugin supports it (`network-policies.md:47-49`). `endPort` also needs CNI support (`network-policies.md:301-307`).

### 8. Secrets

- **[G]** base64 is "obscured but not secret" (`concepts/configuration/secret.md:305-307`).
- Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them (`secret.md:35-38`).
- Required steps: encryption at rest, least-privilege RBAC, restricting access per container, and considering external stores (`secret.md:43-48`).
- **[P]** The encryption config holds key material and must be locked down. An `identity` fallback can still serve unencrypted data (`tasks/administer-cluster/encrypt-data.md:417-446`).
- Verify with `etcdctl` (`tasks/administer-cluster/kms-provider.md:341-346`).
- **Create-Pod permission:** anyone who can create a Pod or a Deployment can read every Secret in the namespace and act as any ServiceAccount there (`secret.md:38-40`; `concepts/security/rbac-good-practices.md:102-120`). Restrict workload-creation rights, and treat namespace boundaries as weak.
- Remove plaintext-equivalent Secret manifests from Git.

### 9. Storage reclaim

- **[G]** Dynamically provisioned PVs take the StorageClass `reclaimPolicy`, which defaults to `Delete`. Manually created PVs keep the policy they were given (`concepts/storage/storage-classes.md:128-135`; `reference/kubernetes-api/config-and-storage-resources/storage-class-v1.md:95-97`).
- Existing PVs otherwise have to be edited or patched (`concepts/storage/persistent-volumes.md:203-210`). *Inference:* changing the class later does not rewrite existing PVs. Patch each PV yourself.
- **Delete** removes both the PV and the external storage asset (`persistent-volumes.md:203-207`).
- **Retain** leaves the PV in "Released" state with the data still there, and an admin must clean it up (`persistent-volumes.md:187-199`).
- **PVC deletion** is what triggers the reclaim policy (`persistent-volumes.md:180-184`).
- **StatefulSet deletion or scale-down** does not delete volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). `persistentVolumeClaimRetentionPolicy` defaults to `Retain`. Its `Delete` option needs the `StatefulSetAutoDeletePVC` feature gate [P], and applies only to deletion or scale-down, not node failure (`statefulset.md:389-423`).
- Use `Retain` for database volumes.

### 10. Prioritized checklist

1. **Secrets:** enable and verify encryption at rest, remove Secrets from Git, and tighten RBAC, including create-Pod rights (Q8).
2. **Storage:** set `Retain` on the database StorageClass and patch existing PVs; test that backups can be restored (Q9).
3. **Rollout:** use `maxSurge: 1` and `maxUnavailable: 0`; relax the PDB; rehearse a drain while a rollout is running (Q1).
4. **Probes and grace period:** add startup, readiness and liveness probes sized from measured startup time; set the grace period from the measured longest request; add a `preStop` hook if it is needed (Q3, Q4).
5. **Resources:** add requests to every container, then load-test the HPA (Q5, Q6).
6. **Zones:** add zone and host spread constraints; run a zone-loss game day (Q2).
7. **Network:** confirm the CNI enforces NetworkPolicy; apply default-deny, then the allows; test DNS and database connectivity (Q7).

**Not guaranteed by these documents; must be validated:**
- (a) Whether 30 s or any chosen grace period covers in-flight long requests, and whether clients retry well.
- (b) Whether pending Pods recover zone balance after a zone outage, including with an autoscaled node pool.
- (c) Whether the CNI actually enforces NetworkPolicy and `endPort`.
- (d) Whether the HPA has Metrics Server and its tolerance and stabilization suit this traffic.
- (e) Whether the storage provisioner honours Retain/Delete and whether database data survives.
- (f) Whether the application tolerates TERM arriving before endpoint removal.