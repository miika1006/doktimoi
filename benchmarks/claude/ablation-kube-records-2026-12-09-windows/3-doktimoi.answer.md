Evidence is gathered; I'm writing the memo now.

# Decision memo: production API on Kubernetes v1.32

**Verdict:** Do not approve as proposed. `minAvailable: 5` together with `maxUnavailable: 2` is inconsistent. The 30-second grace period has not been shown to fit long requests. Default-allow networking and base64 Secrets in Git are not protection. Storage reclaim behaviour is left implicit. All paths below are relative to `docs/`.

Labels used: **[G]** documented guarantee or behaviour · **[C]** configuration choice · **[P]** prerequisite · **[N]** not established by these docs, or my own inference.

---

### 1. PDB during node failure, drain and rolling update

- **Node failure: no protection.** [G] Hardware failure, a VM disappearing and a kernel panic are *involuntary* disruptions (`concepts/workloads/pods/disruptions.md:21-65`). A budget "can only protect against voluntary evictions" and does not truly guarantee the minimum. A node can fail while the app is already at its minimum (`tasks/run-application/configure-pdb.md:148-176`).
- **Node drain: protected.** [G] A drain is a voluntary disruption that goes through eviction, which respects the PDB. Evicted Pods still get `terminationGracePeriodSeconds` (`disruptions.md:133-145`). With 6 replicas, `minAvailable: 5` allows one eviction at a time. [G] By default, unhealthy Pods can block a drain. `AlwaysAllow` is recommended (`disruptions.md:133-145`; `configure-pdb.md:242-278`).
- **Rolling update: not protected.** [G] Rollout Pods count against the budget, but "Deployment and StatefulSet are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-145`). With `maxUnavailable: 2`, availability during the update can drop to 4 of 6 (`concepts/workloads/controllers/deployment.md:1189-1199`).
- **Recommendation:**
  - [C] Set `maxUnavailable: 0` and `maxSurge: 1`. Both values cannot be 0 together (`deployment.md:1189-1199`, `1201-1310`).
  - [C] Write the PDB as `maxUnavailable: 1`. It is recommended because it adjusts when the replica count changes, which matters under HPA (`configure-pdb.md:148-176`).
  - [C] Set `unhealthyPodEvictionPolicy: AlwaysAllow`.
  - [G] Do not set the budget to the full replica count. A drain would then never complete (`configure-pdb.md:148-176`).

### 2. Zone spreading

- [C] Use `topologyKey: topology.kubernetes.io/zone` and `maxSkew: 1` (6 replicas → 2/2/2).
- [G] With `DoNotSchedule` (the default), `maxSkew` is the maximum difference from the global minimum. The scheduler will not make the spread *more* imbalanced (`concepts/scheduling-eviction/topology-spread-constraints.md:76-110`; `reference/kubernetes-api/workload-resources/pod-v1.md:209-263`).
- [G] `ScheduleAnyway` always schedules the Pod and only prefers less-loaded domains. That preference is weighed together with other scheduling priorities (`topology-spread-constraints.md:350-354`).
- [C] Optionally add a second, hostname-level constraint. The built-in defaults use soft constraints at both zone and hostname level (`topology-spread-constraints.md:532-578`).
- **Zone outage** [G]:
  - Spread is not maintained when Pods are removed. The docs point to a Descheduler for rebalancing.
  - The scheduler learns zones only from existing nodes. A zone scaled to zero nodes is not considered (`topology-spread-constraints.md:605-623`).
- [N] Whether replacement Pods stay Pending under `DoNotSchedule` while a zone's nodes still exist but are unusable is not established here. Test it, or use `ScheduleAnyway` for availability.

### 3. Probes for slow startup

- [G] If a startup probe is defined, all other probes are disabled until it succeeds. A failed startup or liveness probe kills the container, which then follows the restart policy (`concepts/workloads/pods/pod-lifecycle.md:474-500`).
- [G] Size `failureThreshold × periodSeconds` to cover the worst-case startup. For example, 30 × 10 gives 300 s. After that the liveness probe takes over (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- [G] The liveness and readiness delays start only after the startup probe succeeds (`configure-liveness-readiness-startup-probes.md:398-429`).
- **When traffic stops** [G]: when the readiness probe fails, the Pod's IP is removed from the Service endpoints. The container keeps running and `Ready` becomes `false`. Before the initial delay, readiness defaults to `Failure` (`pod-lifecycle.md:474-500`; `configure-liveness-readiness-startup-probes.md:398-429`).
- **When a container restarts** [G]: after `failureThreshold` consecutive liveness failures (default 3). The kubelet honours the grace period during that restart (same lines).
- [C] Keep the readiness probe sensitive to database reachability if that suits the app. Keep the liveness probe limited to deadlock detection.

### 4. Termination order

[G] Sequence (`pod-lifecycle.md:584-610`, `612-634`, `634-660`):

1. The Pod is marked terminating and the grace-period clock starts.
2. `preStop` runs. If it is still running when the grace period expires, there is a single 2-second extension.
3. TERM is sent to PID 1 of each container, in arbitrary order.
4. At expiry, `SIGKILL` is sent to any process still running.

- **Endpoints** [G]: in parallel, the control plane evaluates removing the Pod from EndpointSlices. Terminating endpoints get `ready=false` and can expose `serving` for draining. Workload controllers stop counting the Pod as a replica (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:119-124`). Local-policy routing to terminating endpoints is described in `reference/networking/virtual-ips.md:619-642`.
- **Is 30 seconds enough?** **No guarantee.** [G] 30 s is only the default, and if `preStop` needs more time "you must modify `terminationGracePeriodSeconds`" (`pod-lifecycle.md:584-610`). [N] Set the grace period to at least the `preStop` delay plus the longest request time, then measure.

### 5. CPU and memory resources

- [G] A CPU limit is enforced by throttling: a hard cap. A memory limit is enforced reactively by OOM kills, and only under memory pressure (`concepts/configuration/manage-resources-containers.md:35-53`).
- [G] CPU limits can affect autoscaling. A memory limit above the request can expose the whole node to OOM (`concepts/security/security-checklist.md:138-152`).
- [G] HPA utilization is a percentage of the request. If any container has no CPU request, utilization is undefined and **HPA takes no action** for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-121`).
- [C] Set a CPU request on every container, including sidecars. Set memory request equal to memory limit. Decide on CPU limits deliberately.

### 6. HPA behaviour

- [G] Pods with missing metrics are assumed to be at 100% of target on scale-down and 0% on scale-up (`horizontal-pod-autoscale.md:167-202`).
- [G] Not-yet-ready Pods are assumed to be at 0% when the controller would scale up. The readiness delay defaults to 30 s and the CPU initialization period to 5 minutes (`horizontal-pod-autoscale.md:167-202`).
- [G] If the recomputed ratio reverses direction or falls within tolerance, nothing happens. Status still reports the raw average (`horizontal-pod-autoscale.md:167-202`).
- [G] Scale-down uses the highest recommendation within a 300-second window. Scale-up has no window and is capped by policy at 4 Pods or 100% every 15 s (`horizontal-pod-autoscale.md:213-218`, `455-486`).
- [P] HPA needs `metrics.k8s.io`, usually Metrics Server installed separately (`horizontal-pod-autoscale.md:89-121`).
- [N] Slow startup makes scale-up lag behind load spikes. Set `minReplicas` ≥ 6.

### 7. Least-privilege networking

- [G] By default Pods are non-isolated in both directions. Any policy that selects a Pod with `Ingress` or `Egress` in `policyTypes` isolates that direction (`concepts/services-networking/network-policies.md:51-81`).
- [G] Policies are additive: the allowed traffic is the union of all policies, with no ordering. A connection needs both the source's egress **and** the destination's ingress to allow it (`network-policies.md:51-81`).
- **Plan:**
  - [C] Default-deny ingress and egress for the namespace (`network-policies.md:234-242`).
  - Allow ingress to the API from its callers only.
  - Allow egress from the API to the database Pods or CIDR on the database port. If the database is in the cluster, also allow ingress on the database side.
  - Allow egress to DNS.
- **DNS** [G]: `kube-dns` in `kube-system` serves 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:158-181`). Namespaces are selected by label (`network-policies.md:309-345`). [N] The docs I read do not include a DNS-allow example. Validate name resolution after default-deny.
- **CNI** [P]: without a plugin that enforces NetworkPolicy, the policies "will have no effect". Only TCP, UDP and SCTP behaviour is defined (`network-policies.md:45-49`, `264-307`).

### 8. Secrets

- **Base64 is not enough.** [G] Base64 is "obscured but not secret" (`concepts/configuration/secret.md:240-307`). Secrets are stored unencrypted in etcd by default (`secret.md:28-48`). [N] Committing them to Git therefore exposes them to anyone who can read the repository.
- **Required steps** [G]:
  - Encryption at rest (`secret.md:28-48`; `tasks/administer-cluster/encrypt-data.md:1-32`). Prefer KMS: a raw key in the config "only moderately improves" security (`encrypt-data.md:347-404`). After migrating, remove the `identity` provider (`encrypt-data.md:617-634`).
  - Least-privilege RBAC, Secret access restricted to specific containers, and an external secret store considered (`secret.md:28-48`).
- **Why Pod-create permission matters** [G]: creating Pods, or Deployments, grants implicit read access to all Secrets in the namespace and to every ServiceAccount's permissions. Namespace boundaries are weak (`concepts/security/rbac-good-practices.md:100-120`; `secret.md:28-48`). Role escalation is limited by the rules in `reference/access-authn-authz/rbac.md:841-859`.

### 9. Storage reclaim policy

- [G] Dynamically provisioned PVs inherit the StorageClass `reclaimPolicy` (default `Delete`). The class's reclaim policy controls dynamically provisioned PVs. To change it afterwards, "the PV must be edited or patched after it is created" (`concepts/storage/storage-classes.md:126-135`; `persistent-volumes.md:201-210`; `reference/kubernetes-api/config-and-storage-resources/storage-class-v1.md:83-99`).
- [N] Inferred, not stated directly: changing the class does not rewrite the policy on existing PVs. Patch each PV.
- **Retain vs Delete** [G]:
  - **Retain:** deleting the PVC leaves the PV "Released". An admin deletes the PV, cleans the data and deletes the asset by hand (`persistent-volumes.md:178-199`).
  - **Delete:** removes both the PV and the external asset (`persistent-volumes.md:201-210`).
- **PVC deletion vs StatefulSet** [G]:
  - Deleting a PVC triggers the reclaim policy.
  - Deleting or scaling down a StatefulSet does **not** delete its PVCs by default (`tutorials/stateful-application/basic-stateful-set.md:543-568`).
  - `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) applies only to StatefulSet deletion or scale-down, not to node-failure replacement (`concepts/workloads/controllers/statefulset.md:387-436`).
- [C] Use a `Retain` class for database data.

### 10. Prioritized rollout and validation checklist

1. Move Secrets out of Git. Enable encryption at rest (KMS) and verify it. Tighten RBAC, including Pod/Deployment create (§8).
2. Confirm NetworkPolicy enforcement by the CNI. Apply default-deny plus allows for callers, the database and DNS. Test both directions (§7).
3. Set CPU and memory requests on all containers. Confirm Metrics Server and that HPA reports utilization (§5, §6).
4. Add startup, readiness and liveness probes sized from measured worst-case startup (§3).
5. Set the rollout to `maxSurge: 1`, `maxUnavailable: 0`. Set the PDB to `maxUnavailable: 1` with `AlwaysAllow` (§1).
6. Add the zone spread constraint and choose the `whenUnsatisfiable` mode on purpose (§2).
7. Add `preStop` and a grace period sized to the longest request (§4).
8. Patch existing PVs to `Retain`. Set the StatefulSet retention policy explicitly (§9).
9. Run game days: drain a node, roll out under load, simulate a zone loss, then restore a database volume.

**Limits these documents do not guarantee; validate them:**

- **(a)** Five available replicas during node or zone failure, which are involuntary disruptions.
- **(b)** In-flight requests finishing within any grace period, or load balancers honouring `serving` endpoints in time.
- **(c)** Actual startup time and probe thresholds.
- **(d)** That the CNI enforces policy, including DNS and non-TCP/UDP traffic.
- **(e)** Scheduling behaviour under `DoNotSchedule` during a partial zone outage.
- **(f)** HPA responsiveness given the startup lag.
- **(g)** The database's own replication, consistency and backup guarantees. Nothing here establishes them.