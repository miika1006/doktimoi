# Decision memo: production review of the six-replica API Deployment

**Scope.** Evidence comes only from the local Kubernetes v1.32 docs under `docs/`. Each answer is tagged: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs. Claims I inferred rather than read are marked *Inference*.

**Overall verdict:** The design should not go to production as proposed. Three issues block it: the PDB and rollout settings contradict each other, the Secrets handling exposes credentials, and the storage reclaim default can delete data.

---

### 1. PDB `minAvailable: 5`: is five available guaranteed?

No. The docs say a PDB "does not truly guarantee" the specified number and "can only protect against voluntary evictions" (`tasks/run-application/configure-pdb.md:148-176`).

- **Node failure:** This is an involuntary disruption (`concepts/workloads/pods/disruptions.md:21-65`). PDBs cannot prevent it, although it counts against the budget (`disruptions.md:100-131`). **[G]** Losing one node can take availability below 5.
- **Node drain:** `kubectl drain` uses the Eviction API and retries rejected evictions. With 6 intended and 5 required, one Pod can be evicted at a time (`disruptions.md:100-131`). **[G]** for Eviction API callers only. Deleting Pods or Deployments directly bypasses PDBs (`disruptions.md:21-65`).
- **Rolling update:** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-145`). With `maxUnavailable: 2` the Deployment may go down to `replicas - maxUnavailable` = 4 available (`concepts/workloads/controllers/deployment.md:1183-1199`, `:327-332`).

**Recommendation [C]:** Use `maxUnavailable: 0` with `maxSurge: 1`, or at most `maxUnavailable: 1`. Note that `maxUnavailable` cannot be 0 when `maxSurge` is 0 (`deployment.md:1183-1199`). Express the PDB as `maxUnavailable: 1`, which the docs recommend because it adjusts when replica counts change (`configure-pdb.md:148-176`). Set `unhealthyPodEvictionPolicy: AlwaysAllow` so misbehaving Pods do not block drains (`disruptions.md:133-145`). Do not use `minAvailable: 6`: zero voluntary evictions means a drain never completes (`configure-pdb.md:148-176`).

### 2. Zone spreading

`topologyKey` names a node label. Nodes with the same value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:95-126`). `maxSkew` must be greater than 0.

- With `DoNotSchedule` (the default), `maxSkew` caps the difference from the global minimum, and a Pod that would break it is not scheduled.
- With `ScheduleAnyway`, the scheduler only prefers placements that reduce skew (`:76-93`, `:95-126`). That preference is weighed together with other scoring, so it can lose (`:350-354`).

**Recommendation [C]:** zone label, `maxSkew: 1`, `DoNotSchedule`, and `minDomains: 3`. `minDomains` requires `DoNotSchedule`. When fewer eligible domains exist than `minDomains`, the global minimum is treated as 0 (`:95-126`).

**Zone unavailable:**
- *Inference:* under `DoNotSchedule`, replacement Pods may stay Pending instead of piling into the surviving zones. Under `ScheduleAnyway`, they still schedule.
- **[G]** Constraints are not maintained when Pods are removed. Scale-down can leave the spread unbalanced.
- **[G]** The scheduler learns zones only from existing nodes, so a node group scaled to zero is invisible (`:605-630`).
- **[N]** How fast capacity recovers in a zone.

### 3. Probes for slow startup

- **startupProbe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time, for example 30 × 10 s = 300 s. If it never succeeds, the container is killed and its `restartPolicy` applies (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **Other probes:** all other probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:474-500`). After that, liveness takes over (`configure-liveness-readiness-startup-probes.md:311-347`).
- **When traffic stops:** when readiness fails, the Pod's IP is removed from all matching Services' endpoints. Readiness defaults to `Failure` before the initial delay (`pod-lifecycle.md:474-500`).
- **When a container restarts:** only when liveness or startup fails (`pod-lifecycle.md:474-500`).

**[C]** Readiness should check that the app can serve, which may include the database. Liveness should check only for deadlock, so a database outage does not restart every replica. *Inference.*

### 4. Termination order and the 30-second budget

1. The Pod is marked Terminating with a deadline (`pod-lifecycle.md:584-610`).
2. The kubelet runs `preStop`. The default grace period is 30 s. If `preStop` is still running when the grace period ends, the kubelet adds one 2 s extension (`pod-lifecycle.md:584-610`).
3. The kubelet then sends TERM to PID 1 in each container (`pod-lifecycle.md:584-610`).
4. At the same time, the control plane updates EndpointSlices. Terminating endpoints stay listed but have `ready=false`, so load balancers stop sending them regular traffic. `serving` shows readiness during termination (`pod-lifecycle.md:610-650`; `concepts/services-networking/endpoint-slices.md:86-117`).
5. When the grace period expires, SIGKILL goes to any process still running (`pod-lifecycle.md:610-650`).

The grace clock covers `preStop` **and** SIGTERM handling together. If `preStop` needs longer, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:584-610`). Evictions honour the same setting (`disruptions.md:133-145`).

**[N]** Whether 30 s finishes long requests. Nothing guarantees it. Set the grace period above the worst-case request time plus `preStop` time. Also note that terminating Pods are not counted as available, so a rollout temporarily consumes extra resources (`deployment.md:327-332`).

### 5. Resources

- **CPU limit:** enforced by throttling. It is a hard limit (`concepts/configuration/manage-resources-containers.md:27-67`).
- **Memory limit:** enforced reactively by OOM kills, and only under memory pressure (`:27-67`).
- **Requests:** a container may use more than its request (`:27-67`). If you set only a limit and no admission default applies, the limit is copied into the request (`:27-67`).
- **HPA dependency:** HPA computes utilization against requests. If any container lacks the relevant request, utilization "will not be defined" and HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-121`).

**[C]** Set CPU requests on every container and a memory limit. Load-test before choosing a CPU limit, because throttling stretches long requests. *Inference.*

### 6. HPA behaviour

- **[G]** Pods with a deletion timestamp are ignored, failed Pods are discarded, and Pods with missing metrics are set aside (`horizontal-pod-autoscale.md:120-165`).
- **[G]** For CPU, not-yet-ready Pods are also set aside (`horizontal-pod-autoscale.md:120-165`). Not-yet-ready is decided by `--horizontal-pod-autoscaler-initial-readiness-delay` (30 s) and `--horizontal-pod-autoscaler-cpu-initialization-period` (5 min) (`:167-202`).
- **[G]** Missing metrics count as 100 % of target on scale-down and 0 % on scale-up. Not-yet-ready Pods count as 0 % on scale-up. If this reverses the direction or lands within the 0.1 tolerance, nothing scales. The status still reports the original average (`:120-165`, `:167-202`).
- **[G]** Scale-down stabilization defaults to 300 s. Scale-up has no window and may add 4 Pods or 100 % every 15 s (`:455-486`).
- **[P]** `metrics.k8s.io` normally comes from Metrics Server, which must be deployed separately (`:89-121`).

Slow startup lengthens the time Pods spend in the not-yet-ready state, which dampens scale-up. Set HPA `minReplicas` ≥ 6 so the PDB and spread assumptions hold.

### 7. Least-privilege networking

- **[G]** Pods are non-isolated by default. A policy selecting a Pod with `Ingress` or `Egress` in `policyTypes` isolates it in that direction (`concepts/services-networking/network-policies.md:51-81`).
- **[G]** Policies are additive (a union) and never conflict. A connection needs both the source's egress and the destination's ingress to allow it (`:51-81`).
- **[G]** Reply traffic is implicitly allowed, and an ingress-isolated Pod still accepts traffic from its own node (`:51-81`).
- **[C]** Apply a namespace default-deny for ingress and egress (`:254-262`). Then add allows for ingress-controller → API and API → database port, plus an ingress allow on the database side. Explicitly allow DNS, as recommended alongside a default deny (`concepts/security/multi-tenancy.md:212-222`).
- **[P]** You need a network plugin that enforces NetworkPolicy. Without one, the policies have no effect (`network-policies.md:45-49`). Support for `endPort` also depends on the CNI (`:281-307`).

### 8. Secrets

Base64 in Git is not protection. *Inference:* it is reversible, and the docs list no protection from encoding.

- **[G]** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. Anyone who can create a Pod, or indirectly a Deployment, in the namespace can read any Secret there (`concepts/configuration/secret.md:35-60`).
- **[C]** Required steps from the docs: enable encryption at rest, use least-privilege RBAC, restrict Secret access to specific containers, and consider an external store (`secret.md:35-60`). Encryption at rest protects etcd backups (`tasks/administer-cluster/securing-a-cluster.md:251-265`). It does not cover mounted volume data (`tasks/administer-cluster/encrypt-data.md:1-32`).
- **[G]** The `edit` role allows Secret access and running Pods as any ServiceAccount (`reference/access-authn-authz/rbac.md:667-686`).
- **[G]** Permissions granted to the `default` ServiceAccount apply to every Pod that does not name one (`rbac.md:1089-1147`).

Remove the Secrets from Git and rotate them.

### 9. Storage reclaim policy

- **[G]** Dynamically provisioned PVs take the StorageClass `reclaimPolicy` when they are created. The default is `Delete` (`concepts/storage/storage-classes.md:126-135`). Otherwise "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:185-210`).
- *Inference:* changing the class later does not change existing PVs. Patch each existing PV.
- **[G] Delete:** removes both the PV object and the external storage asset (`persistent-volumes.md:185-210`; field defaults in `reference/kubernetes-api/config-and-storage-resources/persistent-volume-v1.md:83-120`).
- **[G] Retain:** the PV becomes "released" and keeps its data. An admin must clean it up manually (`persistent-volumes.md:185-210`).
- **PVC deletion vs StatefulSet operations:**
  - **[G]** Deleting a PVC triggers the reclaim policy (`persistent-volumes.md:185-210`).
  - **[G]** Deleting or scaling down a StatefulSet does not delete its volumes (`concepts/workloads/controllers/statefulset.md:47-64`).
  - **[G]** The `whenScaled` default `Retain` leaves PVCs alone on scale-down (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:143`).

Use `Retain` for the database's storage.

### 10. Prioritized rollout and validation checklist

1. Move Secrets out of Git and rotate them. Enable encryption at rest. Audit RBAC, including Pod-create rights and the default ServiceAccount (Q8).
2. Set `Retain` on the database StorageClass and patch existing PVs. Verify backups (Q9).
3. Rollout: `maxSurge: 1`, `maxUnavailable: 0`. PDB `maxUnavailable: 1` with `AlwaysAllow` (Q1).
4. Zone spreading: `maxSkew: 1`, `DoNotSchedule`, `minDomains: 3` (Q2).
5. Probes: startup sized to worst-case boot, readiness for serving, liveness for deadlock only (Q3).
6. Raise the grace period above the longest request plus `preStop`. Test that in-flight requests drain (Q4).
7. Set CPU requests and a memory limit. Run HPA with `minReplicas` ≥ 6 and confirm Metrics Server is installed (Q5, Q6).
8. Confirm the CNI enforces policy. Then apply default-deny, DNS, and explicit allows, and test both ends of each connection (Q7).
9. Test a drain, a simulated zone loss and a rollout under load, watching available replicas.

**Limits these docs do not guarantee (still to validate):**
- Long requests finish within the grace period (Q4).
- Availability stays at 5 or more during node or zone failure (Q1).
- The CNI actually enforces NetworkPolicy (Q7).
- Enough zone capacity exists for rescheduling, and the node autoscaler is topology-aware (Q2).
- The database tolerates connection surges during rollouts and scale-up. *Inference:* not covered by these docs.
- Real startup time and CPU behaviour match the probe and HPA settings (Q3, Q6).