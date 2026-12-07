**Decision memo: production readiness review of the six-replica API (Kubernetes v1.32 docs only)**

**Verdict:** Don't approve the design as proposed. Four parts conflict with what the documentation guarantees: the PDB/rollout pairing, the 30-second grace period for long requests, default-allow networking, and plaintext-equivalent Secrets in Git. Everything else is acceptable once it is configured and tested.

Paths below are relative to the `docs/` folder. **[G]** = documented guarantee, **[C]** = configuration choice, **[P]** = prerequisite, **[N]** = not established by these docs.

---

**1. PDB `minAvailable: 5`**

- **Node failure:** [G] "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:92-131`). A failed node holding two Pods leaves you with four.
- **Node drain:** [G] `kubectl drain` goes through the Eviction API, which honours PDBs and retries rejected evictions (`disruptions.md:92-131`). With six replicas and a minimum of five, only one Pod can be evicted at a time. [C] The default `IfHealthyBudget` policy can block drains when Pods never become Ready. The docs recommend `AlwaysAllow` instead (`disruptions.md:133-145`; `tasks/run-application/configure-pdb.md:242-278`). [G] Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:40-89`).
- **Rolling update:** [G] Rollout deletions count against the budget, but "workload resources (such as Deployment and StatefulSet) are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-145`). With `maxUnavailable: 2`, availability can drop to 4 of 6 (`concepts/workloads/controllers/deployment.md:1183-1310`).
- **Recommendation:** use `maxUnavailable: 0` and `maxSurge: 1`. This is valid because only one of the two fields may be 0 (`deployment.md:1183-1310`). It keeps all desired replicas available while new Pods start. Note that terminating Pods aren't counted as available and still use resources until their grace period ends (`deployment.md:327-332`). [N] The docs don't say how a PDB with an absolute `minAvailable` behaves when HPA scales below six. The "intended" count is taken from `.spec.replicas` (`disruptions.md:92-131`). Test this.

**2. Zone spreading**

- [C] Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`.
- `maxSkew` is the allowed difference between a domain and the global minimum. Each distinct value of the `topologyKey` label is one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:76-126`).
- [G] `DoNotSchedule` (the default) leaves a Pod Pending rather than break the constraint. `ScheduleAnyway` always schedules but prefers lower skew, and that preference is weighed together with other scoring (`topology-spread-constraints.md:262-333`, `335-354`).
- [G] Even with `DoNotSchedule`, the scheduler only refuses to make an imbalance worse; the cluster can still be unbalanced (`reference/kubernetes-api/workload-resources/pod-v1.md:209-263`).
- Known limitations (`topology-spread-constraints.md:605-623`):
  - Constraints aren't re-checked when Pods are removed, so scaling down can leave zones uneven.
  - Zones are discovered only from existing nodes. A zone with no nodes isn't considered.
- [N] When a zone becomes unavailable, the docs don't promise rescheduling within skew. With `DoNotSchedule`, replacement Pods can stay Pending (inference from the Pending behaviour above). Recommendation: `ScheduleAnyway` for zone spread, plus spare capacity. [P] Controller-side eviction slows when a zone is unhealthy (`--secondary-node-eviction-rate`, `reference/command-line-tools-reference/kube-controller-manager.md:893-940`).

**3. Probes for slow startup**

- **Startup probe:** [C] point it at the same endpoint as liveness, with `failureThreshold × periodSeconds` longer than the worst-case startup (for example 30 × 10 s = 300 s). If it never succeeds, the container is killed and handled by `restartPolicy` (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`; `concepts/workloads/pods/pod-lifecycle.md:544-557`).
- **When the other probes start:** [G] "All other probes are disabled if a startup probe is provided, until it succeeds" (`pod-lifecycle.md:474-500`). Liveness and readiness delays only begin after startup succeeds (`configure-liveness-readiness-startup-probes.md:398-429`).
- **When traffic stops:** [G] a readiness failure removes the Pod's IP from the Service endpoints but doesn't restart the container (`pod-lifecycle.md:474-500`; `configure-liveness-readiness-startup-probes.md:398-429`).
- **When a container restarts:** [G] after `failureThreshold` consecutive liveness or startup failures (default 3), honouring `terminationGracePeriodSeconds` (`configure-liveness-readiness-startup-probes.md:398-429`).
- [C] Keep liveness cheap and independent of the database. Long requests must not cause liveness timeouts. This is inference: the docs don't cover database-dependent probes.

**4. Termination order**

1. [G] The Pod is marked Terminating (`pod-lifecycle.md:584-610`).
2. The grace-period countdown starts **before** `preStop` runs (`pod-v1.md:1688-1713`).
3. `preStop` runs. If it overruns, the kubelet allows one extra 2-second extension (`pod-lifecycle.md:584-610`).
4. TERM goes to process 1 in each container.
5. At expiry, SIGKILL goes to any remaining processes (`pod-lifecycle.md:559-582`, `612-660`).

At the same time, the endpoints are kept but marked `terminating`, with `ready=false`, so load balancers stop sending regular traffic. `serving` shows whether the Pod can still drain connections (`pod-lifecycle.md:612-660`; `concepts/services-networking/endpoint-slices.md:86-117`).

**30 seconds is not guaranteed to finish requests.** It is only the default (`pod-lifecycle.md:584-610`), and `preStop` time comes out of it. [C] Set `terminationGracePeriodSeconds` to at least preStop delay + longest request + margin. [N] The docs don't establish how fast every proxy or load balancer reacts to the endpoint change.

**5. Resources**

- [G] Requests can be exceeded. A CPU limit is enforced by throttling; a memory limit is enforced reactively by OOM kill (`concepts/configuration/manage-resources-containers.md:27-67`).
- [G] If only a limit is set, the request is copied from the limit (`manage-resources-containers.md:27-67`).
- CPU limits "can have unintended effects on auto-scaling" (`concepts/security/security-checklist.md:138-152`). A memory limit above the request can expose the whole node to OOM (`security-checklist.md:138-152`).
- [G] HPA utilization is a percentage of the request. If any container lacks a CPU request, utilization is undefined and HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-121`).
- [C] Set CPU requests on every container. Set memory request = limit. Be cautious with a CPU limit.

**6. HPA behaviour**

- **Pods excluded:** [G] Pods being deleted are ignored and failed Pods are discarded (`horizontal-pod-autoscale.md:129-165`).
- **Missing metrics:** the average is recomputed assuming 100% of target on scale-down and 0% on scale-up (`horizontal-pod-autoscale.md:167-202`).
- **Not-yet-ready Pods:** they are assumed to use 0% when scaling up. Readiness timing is set by `--horizontal-pod-autoscaler-initial-readiness-delay` (default 30 s) and the CPU initialization period (default 5 min). If the recalculated ratio reverses direction or falls within tolerance (default 0.1), nothing happens (`horizontal-pod-autoscale.md:129-165`, `167-202`).
- **Downscale stabilization:** the default window is 300 s, and HPA uses the highest recommendation from that window (`horizontal-pod-autoscale.md:433-453`, `455-486`).
- **Why scaling differs from the raw ratio:** tolerance, the dampening above, stabilization, and rate policies all change the result. [P] HPA also needs the Metrics Server or another `metrics.k8s.io` provider (`horizontal-pod-autoscale.md:89-121`).

**7. Least-privilege networking**

- [G] Pods are non-isolated by default. A policy whose `policyTypes` includes Ingress or Egress isolates that direction, and the allowed traffic is the union of all applicable policies; they are additive and never conflict. A connection needs **both** egress from the source and ingress at the destination (`concepts/services-networking/network-policies.md:51-81`).
- [C] Start with default-deny for all traffic (`network-policies.md:254-307`). Then allow:
  - ingress to the API from the Service's clients;
  - egress from the API to the database port;
  - ingress at the database from the API.
- **DNS:** [N] the NetworkPolicy page never mentions DNS (exact search: no line contains "DNS" or "53"). The DNS Service listens on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:158-181`). It is an inference that default-deny egress blocks DNS lookups, so add an explicit egress rule for it.
- **CNI support:** [P] policies have no effect unless the network plugin supports them (`network-policies.md:83-118`). Only TCP, UDP and SCTP filtering is guaranteed (`network-policies.md:254-307`).

**8. Secrets**

- **base64 is not protection.** [G] base64-encoded values are "obscured but not secret" (`concepts/configuration/secret.md:240-307`). Secrets are stored unencrypted in etcd by default (`secret.md:1-53`). Base64 Secrets committed to Git should be treated as plaintext; this is inference from the same lines.
- [C] The docs require at least: encryption at rest, least-privilege RBAC on Secrets, restricting Secret access to specific containers, and considering external Secret stores (`secret.md:1-53`). A KMS provider is preferred over a raw local key (`tasks/administer-cluster/encrypt-data.md:347-404`).
- **Why Pod-create permission matters:** anyone who can create a Pod, or a Deployment, in a namespace can read every Secret there (`secret.md:1-53`). Workload creation also grants the API access of any ServiceAccount in that namespace (`concepts/security/rbac-good-practices.md:100-120`).

**9. Storage reclaim policy**

- [G] Dynamically provisioned PVs inherit the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`). Otherwise "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`).
- [N] No supplied page says that changing a StorageClass updates existing PVs. The inference is that it doesn't, so existing PVs must be patched one by one.
- **Retain vs Delete:** with `Retain`, deleting the PVC leaves the PV "Released" and the data must be reclaimed by hand (`persistent-volumes.md:185-199`). With `Delete`, both the PV and the external storage asset are removed (`persistent-volumes.md:201-210`).
- **PVC deletion vs StatefulSet deletion/scaling:**
  - A PVC still in use by a Pod isn't removed until the Pod stops using it (`persistent-volumes.md:123-176`).
  - Deleting or scaling down a StatefulSet doesn't delete its volumes by default (`concepts/workloads/controllers/statefulset.md:47-64`).
  - `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) changes that, but needs the `StatefulSetAutoDeletePVC` feature gate. It doesn't apply when a Pod is replaced after node failure (`statefulset.md:387-436`).
- [C] Use `Retain` for database volumes.

**10. Prioritized rollout and validation checklist**

1. Move Secrets out of Git. Enable KMS encryption at rest and verify it. Scope RBAC, including who can create Pods (§8).
2. Confirm the CNI enforces NetworkPolicy. Apply default-deny plus allows for the API, the database and DNS, and test both ends of each connection (§7).
3. Set CPU and memory requests. Install the Metrics Server and verify HPA reports utilization (§5–6).
4. Add startup, readiness and liveness probes sized from measured startup times (§3).
5. Set `maxUnavailable: 0`, `maxSurge: 1`, the PDB, and `unhealthyPodEvictionPolicy: AlwaysAllow`. Rehearse a drain during a rollout (§1).
6. Add the zone spread constraint with spare capacity per zone (§2).
7. Set the grace period above the longest request, plus a `preStop` delay (§4).
8. Patch existing database PVs to `Retain` and test a restore (§9).

**Limits the documents don't guarantee, which still need validation:**

- (a) Load-balancer and proxy convergence time after an endpoint is marked terminating, compared with the `preStop` delay.
- (b) The application's real worst-case request time and SIGTERM handling.
- (c) Capacity left after losing a zone: whether the remaining zones can absorb four or more Pods while HPA dampens scale-up of not-ready Pods.
- (d) CNI behaviour for DNS, ICMP and SNAT'd database traffic (`network-policies.md:142-203`).
- (e) Database connection limits and failover behaviour under surge and HPA scale-out.
- (f) The CSI driver's support for `WaitForFirstConsumer` and zonal storage (`storage-classes.md:171-222`).