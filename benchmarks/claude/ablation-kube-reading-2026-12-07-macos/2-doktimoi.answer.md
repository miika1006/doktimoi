# Decision memo: production review of the six-replica, three-zone API design

**Basis:** Kubernetes v1.32 documentation in the supplied `docs/` folder only. Paths below are relative to that folder. Lines marked *Inference* are my reasoning and are not quoted from the docs.

**Verdict:** Do not approve the design as written. Four parts conflict with the documents: maxUnavailable: 2 against minAvailable: 5, default-allow networking, plain base64 Secrets in Git, and relying on the default reclaim policy. The 30-second grace period and how a zone outage is handled also still need testing.

---

### 1. PDB minAvailable: 5. Is it guaranteed?

**No, not in any of the three cases.**

- **Node failure.** A PDB covers voluntary disruptions only. It limits how many Pods are down at the same time from voluntary disruptions (`concepts/workloads/pods/disruptions.md:92-131`). Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" (same lines). Hardware failure, a kernel panic and a network partition are all involuntary (`disruptions.md:21-89`).
- **Node drain.** `kubectl drain` uses the Eviction API. That API respects the PDB, and drain retries rejected evictions until it succeeds or hits a timeout (`disruptions.md:92-131`). With six replicas and minAvailable 5, only one eviction is allowed at a time (field semantics: `reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:57-93`). By default, drain waits for unhealthy Pods to become healthy. The docs recommend setting `unhealthyPodEvictionPolicy: AlwaysAllow` so drain is not blocked (`disruptions.md:133-145`; `pod-disruption-budget-v1.md:57-93`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:21-89`).
- **Rolling update.** Pods taken down by a rolling update count against the budget, but Deployments "are not limited by PDBs when doing rolling upgrades." The workload's own strategy controls this instead (`disruptions.md:133-145`). maxUnavailable: 2 lets availability drop to 4 of 6.

**Recommendation:** set `maxUnavailable: 0` and `maxSurge: 1`. These two values cannot both be 0 (`concepts/workloads/controllers/deployment.md:1189-1310`). With `maxUnavailable: 0`, a new Pod has to become available before an old one is removed (*Inference*). Also consider `minAvailable: 5` or `maxUnavailable: 1` in percentage form, because HPA changes the replica count.

### 2. Spreading across zones

Use `topologySpreadConstraints` with `topologyKey: topology.kubernetes.io/zone` and `maxSkew: 1`. The label name itself is a configuration choice; the cited lines don't establish it.

- **maxSkew** is the largest allowed difference between the zone with the most matching Pods and the global minimum (`reference/kubernetes-api/workload-resources/pod-v1.md:209-263`).
- **DoNotSchedule** is the default. It leaves a Pod Pending rather than break the constraint.
- **ScheduleAnyway** always places the Pod but prefers zones with fewer Pods. That preference is weighed together with other scheduler scores (`concepts/scheduling-eviction/topology-spread-constraints.md:335-354`).

**Limits:**
- There is no guarantee the spread still holds after Pods are removed. For example, a scale-down can leave zones unbalanced (`topology-spread-constraints.md:605-623`).
- The scheduler learns which zones exist only from existing nodes (same lines).
- *Not established by the docs:* exactly how DoNotSchedule behaves when a whole zone becomes unavailable.

*Inference:* losing one zone removes about two Pods, leaving four. That is below five, and the PDB cannot prevent it. Test replacement scheduling under both settings.

### 3. Probes for slow startup

- **startupProbe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time. The documented example is 30 × 10 s = 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`). While a startup probe is defined, all other probes are disabled until it succeeds. If it fails, the kubelet kills the container (`concepts/workloads/pods/pod-lifecycle.md:474-500`).
- **Traffic stops** when readiness fails: the Pod's IP is removed from the Service endpoints. Readiness defaults to `Failure` before its initial delay (`pod-lifecycle.md:474-500`). If a readiness probe is defined, the Pod receives no traffic until it succeeds (`pod-lifecycle.md:502-540`).
- **The container restarts** when liveness fails, according to the restart policy (`pod-lifecycle.md:474-500`).

Keep liveness checking the process itself. Let readiness also check required backends, such as the database (`pod-lifecycle.md:502-540`).

### 4. Termination order. Is 30 seconds enough?

1. The Pod is marked Terminating and the grace-period clock starts. The clock starts *before* preStop runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1688-1713`).
2. preStop runs. If it is still running when the grace period ends, the kubelet adds a one-off 2-second extension. The docs say to raise `terminationGracePeriodSeconds` if preStop needs longer (`pod-lifecycle.md:584-610`).
3. SIGTERM is sent to each container, in arbitrary order (same lines). The default grace period is 30 s.
4. When the grace period expires, the runtime sends SIGKILL to any processes still running (`pod-lifecycle.md:636-645`; `pod-lifecycle.md:559-582`).
5. In parallel, endpoints for the terminating Pod are marked terminating with `ready=false`, so load balancers stop sending regular traffic. The `serving` condition still reports actual readiness, for connection draining (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:86-117`).

**30 seconds is not guaranteed to finish long requests.** It is a hard ceiling. Measure the longest request duration and size the grace period to cover preStop time plus that duration.

### 5. Resources

- CPU limits are enforced by throttling. Memory limits are enforced reactively by OOM kills, which only happen under memory pressure (`concepts/configuration/manage-resources-containers.md:27-67`).
- If only a limit is set, the request defaults to the limit (same lines).
- CPU limits "can have unintended effects on auto-scaling." A memory limit set above the request can expose the node to OOM (`concepts/security/security-checklist.md:138-152`).
- **HPA:** if any container lacks a CPU request, the Pod's CPU utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`). Utilization is calculated as a percentage of requests (`reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:213`).

**Configuration choice:** set CPU requests on every container, and set memory requests and limits.

### 6. HPA behaviour

- Pods that are shutting down are ignored, and failed Pods are discarded. Pods with missing metrics are set aside. For CPU, Pods that are not yet ready are also set aside (`horizontal-pod-autoscale.md:140-166`).
- Missing metrics are then counted as 100% of target when scaling down and 0% when scaling up. Not-ready Pods are counted as 0% when scaling up.
- If the corrected ratio reverses the scaling direction, or falls within the tolerance (0.1 by default), nothing happens (`horizontal-pod-autoscale.md:140-202`).
- Readiness windows: a 30 s initial-readiness delay and a 5-minute CPU initialization period (`horizontal-pod-autoscale.md:167-202`). Slow startup therefore dampens scale-up.
- The default scale-down stabilization window is 300 s. Scale-up has no window and can add up to 100% or 4 Pods per 15 s, whichever is larger (`horizontal-pod-autoscale.md:455-486`).

### 7. Least-privilege networking

- A Pod becomes isolated for ingress or egress only when some policy selects it and lists that direction in `policyTypes`. Allowed traffic is the union of all applicable policies, which are additive and never conflict (`concepts/services-networking/network-policies.md:51-81`).
- A connection needs both the source Pod's egress rules and the destination Pod's ingress rules to allow it (same lines).
- Start with default-deny plus an explicit rule allowing DNS (`concepts/security/multi-tenancy.md:208-234`).
- Then allow: ingress to the API from its clients, and egress from the API to the database.

**Prerequisite:** NetworkPolicy has no effect without a network plugin that implements it (`network-policies.md:45-49`). Only TCP, UDP and SCTP are guaranteed; ICMP and other protocols are undefined. `endPort` needs CNI support (`network-policies.md:264-307`).

### 8. Secrets

**Base64 is not protection.** Secrets are stored unencrypted in etcd by default, and anyone with API or etcd access can read them (`concepts/configuration/secret.md:1-53`). The required steps (same lines):
- encryption at rest
- least-privilege RBAC
- restricting Secret access to specific containers
- considering an external secret store

Anyone who can create Pods, or Deployments, in the namespace can read any Secret there. They also gain the access of any ServiceAccount in that namespace (`secret.md:1-53`; `concepts/security/rbac-good-practices.md:100-120`). Encryption applies only on write. Verify it in etcd (`tasks/administer-cluster/encrypt-data.md:534-588`; `tasks/administer-cluster/kms-provider.md:339-344`).

*The docs reviewed do not discuss Git specifically.* Treat base64 Secrets committed to Git as plaintext (*Inference*).

### 9. Storage reclaim

- Dynamically provisioned PVs inherit the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`).
- Changing an existing class does not fix existing PVs: "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`). That changing the class leaves existing PVs untouched is *Inference* from these lines.
- **Delete** removes both the PV and the backing storage asset (`persistent-volumes.md:201-210`).
- **Retain** leaves the PV in the Released state after its claim is deleted, and requires manual cleanup (`persistent-volumes.md:185-199`).
- **Deleting a PVC** can delete the data, depending on the reclaim policy (`tutorials/stateful-application/cassandra.md:239-263`).
- **Deleting or scaling down a StatefulSet** does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:47-64`). The optional `persistentVolumeClaimRetentionPolicy` `whenDeleted` / `whenScaled` defaults to `Retain`, and applies only to deletion or scale-down, not to node failure (`statefulset.md:387-436`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-157`).

### 10. Prioritized checklist

1. **Secrets:** enable encryption at rest and verify it in etcd; remove plaintext Secrets from Git; tighten RBAC for Secrets and for Pod and workload creation.
2. **Storage:** patch existing database PVs to `Retain`; set `reclaimPolicy: Retain` on the class for new PVs.
3. **Network:** confirm the CNI enforces NetworkPolicy; apply default-deny plus DNS, then allow only the API's client ingress and its database egress. Test both ends of each connection.
4. **Rollout:** set `maxUnavailable: 0` and `maxSurge: 1`; keep the PDB; set `AlwaysAllow` for unhealthy Pod eviction.
5. **Probes:** startup probe sized to measured worst-case startup; separate readiness and liveness checks.
6. **Termination:** set the grace period to preStop time plus the longest request; test with endpoint `serving` conditions.
7. **Resources and HPA:** CPU requests on all containers; review CPU limits; tune scale behaviour.
8. **Topology spread:** zone constraint with `maxSkew: 1`; run a zone-failure drill.

**Limits that still need validation**, because the documents do not guarantee them:
- (a) Whether request draining completes within the grace period.
- (b) Capacity and scheduling of replacement Pods when a zone is lost, and staying at five available Pods during involuntary loss.
- (c) The CNI's NetworkPolicy coverage, including non-TCP/UDP protocols and `endPort`.
- (d) The database's own failover and consistency behaviour.
- (e) Whether metrics are available to the HPA and how it behaves during slow startup.
- (f) Whether the storage backend honours the reclaim policy and finalizers (`persistent-volumes.md:252-294`).