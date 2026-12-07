# Decision memo: API Deployment production design (Kubernetes v1.32 docs only)

**Verdict: not ready for production as proposed.** Six changes are needed. The PDB and rollout settings conflict with each other. A 30-second grace period is not guaranteed to be enough. Network access is wide open by default. Secrets in Git are only encoded, not encrypted. The default reclaim policy deletes storage. Citations are `path:lines`, relative to the docs folder.

Each point is labelled: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** the docs do not establish this.

### 1. Does the PDB guarantee five available replicas?
No, in none of the three cases.
- **Node failure:** this is an involuntary disruption (`concepts/workloads/pods/disruptions.md:21-34`). **[G]** PDBs cannot prevent involuntary disruptions, though they count against the budget (`disruptions.md:92-131`). The task page says a budget "does not truly guarantee" its minimum: a node can fail while the app is already at that minimum (`tasks/run-application/configure-pdb.md:148-176`).
- **Node drain:** **[G]** `kubectl drain` goes through the Eviction API. An eviction can be refused and retried until a timeout. With 6 replicas and minAvailable 5, one Pod can be evicted at a time (`disruptions.md:92-131`). Evicted Pods still get their normal grace period (`disruptions.md:133-145`).
- **Rolling update:** **[G]** Deployments "are not limited by PDBs when doing rolling upgrades", although those Pods still count against the budget (`disruptions.md:133-145`). With maxUnavailable: 2, the floor is `replicas − maxUnavailable` = 4 (`concepts/workloads/controllers/deployment.md:327-332`, `:1183-1310`). That contradicts minAvailable: 5.

**Recommendation [C]:** use `maxUnavailable: 0` with `maxSurge: 1` (or 25%). Both cannot be 0 at the same time (`deployment.md:1183-1310`). Expect extra Pods to stay around until terminating Pods finish their grace period (`deployment.md:327-332`). For the PDB, consider `maxUnavailable: 1`, because it adjusts automatically when the replica count changes (`configure-pdb.md:148-176`). Also consider the `AlwaysAllow` unhealthy-Pod eviction policy so stuck Pods don't block drains (`disruptions.md:133-145`).

### 2. How to spread replicas across zones
- **topologyKey** is a node label key; nodes with the same value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:76-126`).
- **maxSkew:** with `DoNotSchedule`, it is the largest allowed difference from the global minimum. With `ScheduleAnyway`, the scheduler only prefers placements that reduce skew (`:76-126`).
- **DoNotSchedule** is the default. When the constraint can't be met, the Pod stays Pending (`:262-333`). The API reference says the scheduler won't make an imbalance worse (`reference/kubernetes-api/workload-resources/pod-v1.md:209-263`).
- **Defaults:** if you configure nothing, the built-in zone constraint is maxSkew 5 with `ScheduleAnyway`. That is far looser than 2/2/2 (`:532-578`).

**Recommendation [C]:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, `whenUnsatisfiable: DoNotSchedule`, and `matchLabelKeys: [pod-template-hash]` (example at `:150-160`). Optionally add `minDomains: 3`, which requires DoNotSchedule (`:76-126`).

**When a zone is unavailable [G]:** constraints are not maintained when Pods are removed. Domains are learned only from existing nodes, so a zone scaled to zero nodes is not counted (`:605-623`). **[N]** The docs do not say whether replacement Pods reschedule cleanly into the remaining zones under DoNotSchedule. That needs a test.

### 3. Probes for slow startup
- **[G]** If a startup probe is defined, the other probes are disabled until it succeeds (`concepts/workloads/pods/pod-lifecycle.md:474-500`). Liveness and readiness `initialDelaySeconds` also don't start counting until then (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:398-429`).
- **[C]** Size the startup probe so that `failureThreshold × periodSeconds` covers the worst-case startup time. For example, 30 × 10 gives 300 s. If it never succeeds, the container is killed and handled by `restartPolicy` (`configure-liveness-readiness-startup-probes.md:311-347`; `pod-lifecycle.md:544-557`).
- **When traffic stops [G]:** a failed readiness probe removes the Pod's IP from all matching Services (`pod-lifecycle.md:474-500`; `configure-liveness-readiness-startup-probes.md:1-41`).
- **When a container restarts [G]:** a failed liveness probe or a failed startup probe makes the kubelet kill the container (`pod-lifecycle.md:474-500`).
- **[C]** Liveness should use the same cheap endpoint as readiness but with a higher failureThreshold. Liveness should detect only unrecoverable failures, such as a deadlock (`configure-liveness-readiness-startup-probes.md:1-41`). Do not make liveness depend on the database.

### 4. Termination order. Is 30 s guaranteed?
1. The Pod is marked Terminating. **[G]** The grace-period clock starts *before* preStop runs (`pod-v1.md:1688-1713`).
2. preStop runs, then TERM is sent to PID 1 of each container. Containers receive it in arbitrary order. The default grace period is 30 s. A preStop still running at expiry gets one 2-second extension (`pod-lifecycle.md:584-610`).
3. **In parallel:** endpoints for the Pod stay in EndpointSlices with `ready=false`. Load balancers stop sending regular traffic, and `serving` shows whether the Pod can still drain (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:86-117`).
4. When the grace period expires, SIGKILL is sent to any remaining processes and the Pod object is deleted (`pod-lifecycle.md:636-645`, `:559-582`).

**Answer:** no, 30 s is not guaranteed. preStop time comes out of the same budget, and long requests are cut off by SIGKILL. **[C]** Set `terminationGracePeriodSeconds` to at least preStop time plus the longest request (`pod-lifecycle.md:584-610`). **[N]** The docs give no timing for when every load balancer stops sending traffic.

### 5. Requests, limits and HPA
- **CPU limit [G]:** a hard limit, enforced by throttling.
- **Memory limit [G]:** enforced reactively by OOM kills, and only under memory pressure (`concepts/configuration/manage-resources-containers.md:27-67`).
- **Limit without a request:** the limit is copied as the request (`manage-resources-containers.md:27-67`).
- **Security checklist:** CPU limits can affect autoscaling, and memory limits above requests can expose the node to OOM (`concepts/security/security-checklist.md:138-152`).
- **Missing CPU requests [G]:** HPA utilization is measured as a percentage of the request. If any container lacks a CPU request, utilization is undefined and HPA "will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-121`).

**[C]** Set CPU requests on every container, including sidecars, and set memory request equal to memory limit.

### 6. HPA behaviour
- **Formula:** `desired = ceil(current × currentMetric / desiredMetric)`. Scaling is skipped within a ±0.1 tolerance (`horizontal-pod-autoscale.md:129-165`).
- **Pods set aside:** Pods that are terminating are ignored and failed Pods are discarded. Pods with missing metrics, and on CPU Pods that are not yet ready, are set aside (`:129-165`).
- **Conservative recompute:** missing metrics are counted as 100% for scale-down and 0% for scale-up. Not-yet-ready Pods are counted as 0% on scale-up. If the direction reverses, nothing happens. The status reports the *original* average (`:167-202`).
- **Readiness windows:** the initial readiness delay is 30 s and the CPU initialization period is 5 min (`:167-202`). This matters for slow startup.
- **Downscale stabilization:** 300 s by default, with no window for scale-up (`:455-486`).
- **[P]** HPA needs `metrics.k8s.io`, usually from Metrics Server, which must be launched separately (`:89-121`).

### 7. Least-privilege networking
- **Isolation [G]:** a Pod becomes isolated in a direction only when some policy selects it with that direction in `policyTypes`. Policies are additive (a union), and replies are implicitly allowed (`concepts/services-networking/network-policies.md:51-81`).
- **Both ends:** a connection needs the source's egress *and* the destination's ingress to allow it (`:51-81`).
- **Plan [C]:**
  1. Default-deny all ingress and egress in the namespace (`:254-262`).
  2. Allow ingress to the API only from the ingress layer.
  3. Allow egress from the API to the database's selector and port, plus a matching ingress policy on the database side.
  4. For egress-only policies, set `policyTypes: [Egress]` explicitly (`reference/kubernetes-api/policy-resources/network-policy-v1.md:53-67`).
- **DNS [N]:** the NetworkPolicy page shows no DNS rule. An exact search for `port: 53` found nothing. The docs only show that `kube-dns` serves 53/UDP and 53/TCP in `kube-system` (`tasks/administer-cluster/dns-debugging-resolution.md:158-181`). *Inference:* default-deny egress will block name lookups unless you add an explicit allow to kube-dns on 53 TCP/UDP.
- **CNI [P]:** without a NetworkPolicy-capable network plugin, policies have no effect (`network-policies.md:45-49`; `concepts/security/multi-tenancy.md:208-234`). Only TCP, UDP and SCTP are guaranteed to be filtered (`network-policies.md:264-279`).

### 8. Secrets
- **[G]** base64 is "obscured but not secret" (`concepts/configuration/secret.md:240-307`). Secrets are stored unencrypted in etcd by default, and anyone with API or etcd access can read them (`secret.md:1-53`). Committing them to Git exposes them to everyone with repo access. *(Inference: the docs do not discuss Git.)*
- **Encryption at rest [P]:** requires `--encryption-provider-config` with a provider other than `identity` listed first. `identity` provides no confidentiality (`tasks/administer-cluster/encrypt-data.md:53-73`).
- **RBAC [C]:** use namespace-scoped RoleBindings and no wildcards (`concepts/security/rbac-good-practices.md:1-60`). Note that `list` and `watch` also reveal Secret contents (`rbac-good-practices.md:93-98`).
- **Pod creation [G]:** anyone allowed to create Pods or Deployments in a namespace can read every Secret there and use any ServiceAccount there (`secret.md:1-53`; `rbac-good-practices.md:100-120`).

### 9. Reclaim policy
- **[G]** Dynamically provisioned PVs take the StorageClass `reclaimPolicy` when they are created. The default is `Delete` (`concepts/storage/storage-classes.md:126-135`). To change it on an existing PV, the PV itself "must be edited or patched" (`concepts/storage/persistent-volumes.md:201-210`).
- *Inference:* changing the StorageClass therefore does not change existing PVs. The linked task page for changing a PV's reclaim policy is not in the corpus.
- **Retain:** after the PVC is deleted, the PV remains as "Released" and must be reclaimed by hand (`persistent-volumes.md:123-199`).
- **Delete:** removes both the PV and the external storage asset (`persistent-volumes.md:201-210`).
- **PVC deletion vs StatefulSet deletion or scaling [G]:** deleting a PVC triggers the reclaim policy (postponed while a Pod is still using it). Deleting or scaling down a StatefulSet does *not* delete its volumes (`concepts/workloads/controllers/statefulset.md:47-64`). The exception is `persistentVolumeClaimRetentionPolicy` set to Delete, which requires the `StatefulSetAutoDeletePVC` feature gate and defaults to Retain (`statefulset.md:387-463`).

**[C]** Use `Retain` for the database's storage.

### 10. Prioritized rollout checklist
1. **[P]** Confirm the CNI enforces NetworkPolicy, Metrics Server is running, and encryption at rest is active.
2. Move Secrets out of Git. Enable encryption. Restrict RBAC, including who can create Pods.
3. Set the database StorageClass to `Retain` and patch existing PVs. Verify backups and restore (`concepts/security/cloud-native-security.md:148-164`).
4. Set CPU and memory requests on every container.
5. Add startup, readiness and liveness probes.
6. Add a preStop hook and raise the grace period.
7. Add zone spread constraints.
8. Roll out with `maxUnavailable: 0` / `maxSurge: 1` and PDB `maxUnavailable: 1`.
9. Apply network policies: default-deny, then allow ingress, database and DNS.
10. Validate with a staged drain, a rolling update, a load-driven HPA scale-up, and a simulated loss of one zone.

**Limits that still need application or cluster validation:**
- **Request length vs grace period:** the docs give no bound on how long requests take (§4).
- **Endpoint/load-balancer propagation:** no timing is documented (§4).
- **Database dependency [N]:** the docs do not cover database connection limits during surge or HPA scale-up, or failover behaviour.
- **DNS egress rule:** must be tested, since the docs show none (§7).
- **Zone loss under DoNotSchedule:** rescheduling behaviour, and node-autoscaler awareness of spread constraints, are not established (§2, `topology-spread-constraints.md:605-623`).
- **Node failure:** the PDB cannot protect five replicas; capacity headroom has to (§1).