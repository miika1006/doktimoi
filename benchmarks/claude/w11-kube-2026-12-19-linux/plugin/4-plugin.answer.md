# Decision memo: six-replica API on Kubernetes v1.32

**Verdict:** Do not approve this design as written. Four parts give a false sense of safety: (a) `minAvailable: 5` combined with `maxUnavailable: 2`, (b) the fixed 30-second grace period, (c) default-allow networking, and (d) base64-encoded Secrets kept in Git. The PDB, topology spread, probe, HPA and NetworkPolicy fields only have the effects described here when their prerequisites and settings are actually in place.

Labels used below: **[G]** documented guarantee or behaviour · **[C]** configuration choice · **[P]** prerequisite · **[N]** not established by these docs.

---

### 1. PDB `minAvailable: 5`

- **Node drain (a voluntary eviction):** [G] An eviction is allowed only if at least `minAvailable` Pods stay available after it (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:70-72`). With six Pods, the budget allows one eviction at a time. An evicted Pod still gets its full `terminationGracePeriodSeconds` (`concepts/workloads/pods/disruptions.md:133-145`). [C] Setting `AlwaysAllow` for unhealthy-Pod eviction is recommended. Otherwise a drain waits for unhealthy Pods to become healthy (same lines). If `minAvailable` equals the replica count, a drain never completes (`tasks/run-application/configure-pdb.md:157-161`).
- **Node failure:** [G] Not protected. Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:26-34`, `:130-131`). Losing a node that holds two Pods leaves four, and the PDB cannot stop that.
- **Deployment rolling update:** [G] Pods removed by a rollout count against the budget, but "Deployment and StatefulSet … are not limited by PDBs when doing rolling upgrades" (`concepts/workloads/pods/disruptions.md:133-136`). So `maxUnavailable: 2` can take you down to four available Pods. The PDB does not stop this.
- **Recommendation:** [C] Use `maxUnavailable: 0` with `maxSurge: 1` (or more). `availableReplicas` must stay between `replicas - maxUnavailable` and `replicas + maxSurge`. Terminating Pods are not counted, so expect extra capacity in use until their grace periods end (`concepts/workloads/controllers/deployment.md:327-332`, `:1185-1187`). Keep `minAvailable: 5` only if the cluster has room for surge Pods. Also confirm with your provider which voluntary disruptions it triggers, such as node upgrades or autoscaler compaction (`concepts/workloads/pods/disruptions.md:81-89`).

### 2. Spreading replicas across zones

- **topologyKey:** [G] A node-label key. Nodes with the same value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:95-126`). [P] Nodes must carry a zone label. **Recommendation:** use the zone label as the key, with `maxSkew: 1`.
- **maxSkew with DoNotSchedule:** [G] `maxSkew` is the largest allowed difference between a domain's count and the global minimum (`…topology-spread-constraints.md:78-93`). `DoNotSchedule` is the default and leaves a Pod unscheduled if placing it would break the constraint. `ScheduleAnyway` still schedules it and only prefers placements that reduce skew (`:95-126`). That preference is weighed together with other scoring factors (`:350-354`).
- **minDomains:** [G] Only valid with `DoNotSchedule`. If fewer eligible domains exist than `minDomains`, the global minimum is treated as 0 (`:95-126`).
- **When a zone is unavailable:** [N] The docs do not describe this outage end to end. *Inference:* with `DoNotSchedule` and `minDomains: 3`, replacement Pods may stay Pending instead of piling into the two healthy zones. With `ScheduleAnyway`, they would be placed but the spread would be uneven.
- **Choose deliberately:** use `DoNotSchedule` with spare capacity in every zone, or `ScheduleAnyway` if availability matters more than even spread. Consider adding a second, node-level constraint (`:380-383`).

### 3. Probes for slow startup

- **Startup probe:** [G] While a startup probe is defined, all other probes are disabled until it succeeds. If it fails, the kubelet kills the container (`concepts/workloads/pods/pod-lifecycle.md:476-500`). [C] Point it at the same endpoint as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup time. For example, 30 × 10 s gives 300 s; if it never succeeds, the container is killed at 300 s and the restart policy applies (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`; `pod-lifecycle.md:544-557`).
- **When the other probes begin:** [G] The liveness and readiness `initialDelaySeconds` clocks start only after the startup probe succeeds (`…probes.md:398-402`).
- **When traffic stops:** [G] When the readiness probe fails, the Pod's IP is removed from the endpoints of matching Services. Readiness is `Failure` until the initial delay ends (`pod-lifecycle.md:476-500`).
- **When the container restarts:** [G] When the liveness probe fails, the container is killed and restarted under its restart policy (same lines).
- **Recommendation:** [C] Keep the liveness probe cheap and local. Don't make it depend on the database, so a database outage doesn't restart every replica. *(Inference.)*

### 4. Termination and the 30-second grace period

- **Order:** [G] The kubelet runs `preStop` (if the grace period is not 0); 30 s is the default grace period (`concepts/workloads/pods/pod-lifecycle.md:591-594`). If `preStop` is still running when the grace period ends, the kubelet gives one 2 s extension. The grace period must be raised if `preStop` needs longer. Then TERM is sent, in arbitrary order across containers (`:595-633`).
- **Grace-period clock:** [G] When the grace period expires, KILL goes to any remaining processes (`:572-577`). *Inference:* the excerpt does not say when the grace-period clock starts. The 2 s `preStop` extension suggests `preStop` runs within the same grace period, not before it.
- **Endpoints:** [G] At the same time as shutdown starts, the control plane evaluates removing the Pod from EndpointSlices. Terminating endpoints stay listed, with `ready: false` and a separate `serving` condition, so load balancers stop sending them regular traffic (`:595-633`).
- **Is 30 s enough?** No; nothing guarantees it. For long requests, set `terminationGracePeriodSeconds` above (longest request + `preStop` drain time). Make the app handle TERM. Remember that rollouts temporarily hold extra resources while Pods terminate (`deployment.md:327-332`).

### 5. Resources

- **CPU limits:** [G] Enforced by throttling. A container cannot use more CPU than its limit (`concepts/configuration/manage-resources-containers.md:29-61`).
- **Memory limits:** [G] Enforced reactively by OOM kills, and only when the kernel detects memory pressure (same lines).
- **Requests:** [G] A container may use more than its request if the node has spare capacity (same lines).
- **HPA dependency:** [G] Utilization is current usage divided by the request (`tasks/run-application/horizontal-pod-autoscale.md:257-281`). If any container is missing the relevant request, CPU utilization is undefined and the HPA takes no action for that metric (`:99-105`).
- **Requirement:** [C] Set CPU and memory requests on every container, sidecars included. Pod utilization is summed across containers, which can hide one hot container (`:257-281`).

### 6. HPA behaviour

- **Missing metrics:** [G] Pods with missing metrics are set aside. The average is then recomputed assuming they use 100% of target on a scale-down and 0% on a scale-up (`horizontal-pod-autoscale.md:160-165`, `:167-202`).
- **Not-yet-ready Pods:** [G] Excluded for CPU scaling and assumed to use 0% on a scale-up. The relevant windows are `--horizontal-pod-autoscaler-initial-readiness-delay` (default 30 s) and `--horizontal-pod-autoscaler-cpu-initialization-period` (default 5 min) (`:167-178`).
- **Why scaling can differ from the raw ratio:** [G] No action is taken if the recalculated ratio reverses direction or falls within tolerance. The status shows the original, unadjusted utilization (`:188-202`).
- **Default stabilization:** [G] 300 s for scale-down. Scale-up has no window and may add 4 Pods or 100% (whichever is more) every 15 s (`:457-486`).
- **Recommendation:** Slow startup means newly added capacity lags behind demand. Keep `minReplicas` at 6 or more.

### 7. Least-privilege networking

- **[P] CNI support:** The network plugin must support NetworkPolicy. Without a controller that implements it, a NetworkPolicy has no effect (`concepts/services-networking/network-policies.md:47-49`).
- **[G] Isolation and additive policies:** A Pod becomes isolated for egress when a policy with `Egress` selects it. Allowed connections are then the union of the applicable policies, and reply traffic is implicitly allowed (`:59-65`, `:75-81`).
- **[G] Both ends:** A connection needs the source's egress and the destination's ingress to allow it (`:75-81`).
- **Plan:**
  1. Default-deny ingress and egress for the namespace (`:216-222`, `:236-242`).
  2. Allow ingress to the API only from the ingress controller's or clients' Pods or namespaces (`:144-151`, `:186-188`).
  3. Allow egress to the database on its port only, plus a matching ingress rule on the database side.
  4. Allow egress to cluster DNS. *Inference:* default-deny egress blocks DNS lookups too; these excerpts don't spell out DNS.
- **[N] ipBlock:** Behaviour with source/destination address rewriting varies by plugin (`:192-199`).

### 8. Secrets

- **Base64 is not protection:** It is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default (`:35-42`). Remove them from Git.
- **[C/P] Encryption at rest:** Configure it on the API server (`tasks/administer-cluster/securing-a-cluster.md:253-265`; `concepts/security/security-checklist.md:248`) and encrypt etcd backups.
- **RBAC and Pod creation:** Anyone with API access to Secrets can read them. Anyone who can create a Pod in the namespace, including indirectly by creating a Deployment, can read any Secret in that namespace (`secret.md:35-42`). Restrict Secret `get/list/watch` and workload `create` to a narrow set of subjects.

### 9. Storage reclaim policy

- **[G] Dynamically provisioned PVs** inherit the StorageClass `reclaimPolicy`, which defaults to `Delete`. *Changing the class later does not alter existing PVs:* existing PVs must be edited or patched individually (`concepts/storage/persistent-volumes.md:203-210`; `concepts/storage/storage-classes.md:128-135`).
- **Delete:** Removes the PV and the backing storage asset (`persistent-volumes.md:203-210`, `:325-328`).
- **Retain:** After PVC deletion the PV becomes "Released". Reclaiming it is manual, and the storage asset survives PV deletion (`:187-199`).
- **PVC deletion vs StatefulSet deletion or scaling:** Deleting a PVC triggers the reclaim policy. Separately, a StatefulSet's `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`; requires the `StatefulSetAutoDeletePVC` feature gate) controls whether its PVCs are deleted at all. It applies only to StatefulSet deletion or scale-down, not to replacing a Pod after a node failure (`concepts/workloads/controllers/statefulset.md:387-423`).
- **Recommendation:** Use `Retain` for database volumes and patch any existing `Delete` PVs.

### 10. Prioritized rollout and validation checklist

1. **Secrets:** Remove them from Git and rotate them. Enable encryption at rest. Tighten RBAC on Secrets and on workload creation.
2. **Database volumes:** Patch existing PVs to `Retain`. Set the StorageClass to `Retain`. Confirm the StatefulSet PVC retention policy.
3. **Deployment rollout:** `maxUnavailable: 0`, `maxSurge: ≥1`. Keep the PDB at `minAvailable: 5` with `AlwaysAllow` unhealthy-Pod eviction, and test a node drain.
4. **Probes:** A startup probe sized to measured worst-case startup. Readiness for traffic gating. A shallow liveness probe.
5. **Termination:** Raise `terminationGracePeriodSeconds` above the longest request plus drain time. Add a `preStop` hook and TERM handling.
6. **Resources:** Requests on all containers, a memory limit, and a deliberate decision on whether to set a CPU limit (it causes throttling).
7. **HPA:** `minReplicas ≥ 6`, and test scale-up lag with a load test.
8. **Topology:** A zone spread constraint with tested capacity, and a simulated zone outage.
9. **Networking:** Confirm the CNI enforces NetworkPolicy, then apply default-deny plus allow rules for clients, the database and DNS.

**Limits these documents do not guarantee; they need application or cluster validation:**

- Actual request duration, and whether the app drains cleanly within the grace period.
- Worst-case startup time, which sets the startup-probe thresholds.
- Whether the CNI enforces NetworkPolicy, and how it handles DNS and address rewriting.
- Behaviour during a zone outage, and whether there is spare capacity for rescheduling and surge.
- The provider's voluntary-disruption behaviour (node upgrades, autoscaler compaction).
- Database failover or consistency behaviour, which is outside Kubernetes.
- Whether the storage backend supports each reclaim policy.