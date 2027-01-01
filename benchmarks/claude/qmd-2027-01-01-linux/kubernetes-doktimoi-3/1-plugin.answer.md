# Decision memo: API Deployment production readiness review (Kubernetes v1.32 docs)

**Verdict:** Do not approve the design as written. Four parts conflict with the documentation: the PDB/rollout pairing, the 30-second grace period for long requests, default-allow networking, and Secrets protected only by base64 encoding in Git. The other parts can work, but only after the prerequisites below are checked.

Each answer is sorted into four kinds of statement: **[G]** documented guarantee or behaviour, **[C]** configuration choice, **[P]** prerequisite, and **[N]** something the docs do not establish. Statements marked *inference* are my reasoning and have no citation.

---

### 1. Does the PDB guarantee five available replicas?

**No, not in any of the three cases.**

- **Node failure.** [G] A PDB limits only voluntary disruptions. "Involuntary disruptions … cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:100-103, 130-131`). Hardware failure, VM loss, and network partition are listed as involuntary (`disruptions.md:23-36`). *Inference:* with two Pods per zone, losing one zone leaves four.
- **Node drain.** [G] `kubectl drain` uses the Eviction API. A rejected eviction is retried until the Pods terminate or a timeout is reached (`disruptions.md:107-116`). With 6 replicas and minAvailable 5, one eviction is allowed at a time (`disruptions.md:118-121`; `reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:67-72`). [G] Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:61-64`).
- **Rolling update.** [G] Pods taken down by a rollout "do count against the disruption budget, but workload resources (such as Deployment…) are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With `maxUnavailable: 2`, the rollout may drop to 4 available Pods (`concepts/workloads/controllers/deployment.md:1191-1201`). *Inference:* during a rollout the budget is already used up, so a drain at the same time will stall.

**Recommended rollout [C]:** `maxUnavailable: 0` with `maxSurge: 1` (or 2). This is valid because only the combination of both being 0 is rejected (`deployment.md:1191-1211`). Also consider `AlwaysAllow` as the unhealthy-Pod eviction policy, so that misbehaving Pods do not block drains (`disruptions.md:138-141`). [G] Setting minAvailable equal to the replica count would make drains impossible (`tasks/run-application/configure-pdb.md:157-161`).

### 2. How should replicas be spread across zones?

- **topologyKey** [G]: nodes that share the same value for this label form one domain. Nodes without the label are skipped (`concepts/scheduling-eviction/topology-spread-constraints.md:115-121, 292-295`).
- **maxSkew with DoNotSchedule** [G]: the largest allowed gap between the Pod count in any domain and the global minimum (`topology-spread-constraints.md:82-91`).
- **DoNotSchedule** (the default) [G] leaves a Pod Pending when the constraint cannot be met. **ScheduleAnyway** [G] only gives preference to lower skew, and that preference is weighed together with other scoring (`topology-spread-constraints.md:123-126, 350-354`).

**Recommendation [C]:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`. For a hostname-level constraint, add a second, softer constraint.

**When a zone is unavailable** [G/N]:
- The docs do not guarantee that the constraint stays satisfied when Pods are removed (`topology-spread-constraints.md:607-611`).
- The scheduler only knows about zones that currently have nodes (`topology-spread-constraints.md:612-619`).
- *Inference:* with DoNotSchedule, replacement Pods may stay Pending instead of piling into the surviving zones. With ScheduleAnyway they will be placed, but unevenly.
- [N] How the docs' `minDomains` field (`topology-spread-constraints.md:95-113`) behaves during an actual zone outage has to be tested.

### 3. Which probes fit slow startup?

- **Startup probe** [G]: while it is defined, all other probes are disabled until it succeeds. If it fails, the container is killed and the restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:492-497`). Size `failureThreshold × periodSeconds` to cover the worst-case startup; the docs' example gives 30×10 = 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **Readiness probe** [G]: when it fails, the Pod's IP is removed from Service endpoints, which is when traffic stops. The container is not restarted (`pod-lifecycle.md:485-490`; `configure-liveness-readiness-startup-probes.md:413-420`).
- **Liveness probe** [G]: once `failureThreshold` failures are reached, the container restarts (`configure-liveness-readiness-startup-probes.md:413-418`).

[C] Give liveness a higher `failureThreshold` than readiness, so the Pod is marked not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`). The docs warn that badly designed liveness probes cause cascading restarts under load (`configure-liveness-readiness-startup-probes.md:43-48`). *Inference:* do not make liveness depend on the database.

### 4. Termination order, and whether 30 seconds is enough

[G] The sequence is:
1. The Pod is marked Terminating.
2. `preStop` runs.
3. SIGTERM is sent (or the image's STOPSIGNAL). Containers receive it in arbitrary order.
4. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:572-625, 634-638`).

[G] The grace-period countdown starts *before* `preStop` runs. If the hook is still running when the period ends, it gets only one 2-second extension (`reference/kubernetes-api/workload-resources/pod-v1.md:1008`; `pod-lifecycle.md:596-602`).

[G] At the same time, the control plane starts removing the Pod from EndpointSlices. Terminating endpoints show `ready=false`, and `serving` reports whether they can still drain connections (`pod-lifecycle.md:612-630`; `concepts/services-networking/endpoint-slices.md:102-117`).

**Is 30 seconds guaranteed? No [N].** 30 seconds is only the default (`pod-lifecycle.md:590-591`). Nothing in the docs ensures that long requests finish. [C] Set `terminationGracePeriodSeconds` to cover the preStop delay plus the longest request you need to complete.

### 5. Resources and HPA

- **CPU limit** [G]: enforced by throttling, as a hard cap.
- **Memory limit** [G]: enforced reactively by OOM kill, and only under memory pressure (`concepts/configuration/manage-resources-containers.md:43-53`).
- **No memory limit** [G]: the container can use all of the node's memory (`tasks/configure-pod-container/assign-memory-resource.md:304-309`).
- **Missing CPU requests** [G]: HPA utilization is a percentage of the *request*. If any container lacks a CPU request, utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102, 257-275`).

[C] Set CPU requests on **every** container, including sidecars.

### 6. HPA behaviour

[G] Before scaling, the HPA treats Pods as follows:
- Pods being deleted are ignored, and failed Pods are discarded.
- Pods with missing metrics, and on CPU, not-yet-ready Pods, are set aside (`horizontal-pod-autoscale.md:155-181`).
- Missing metrics are assumed to be 100% of target when scaling down and 0% when scaling up. Not-yet-ready Pods are assumed to be 0% (`horizontal-pod-autoscale.md:183-191`).
- The ratio is then recalculated. If the direction reverses or falls within tolerance (0.1), the HPA does nothing (`horizontal-pod-autoscale.md:142-149, 193-197`).
- The status shows the *original* utilization, not the adjusted one (`horizontal-pod-autoscale.md:199-202`).

[G] The default scale-down stabilization window is 300 s. The HPA uses the highest recommendation from that window, which approximates a rolling maximum and prevents flapping (`horizontal-pod-autoscale.md:435-453, 457-486`).

[G] Readiness timing is controlled by the initial-readiness-delay (30 s) and the CPU-initialization-period (5 min) flags (`horizontal-pod-autoscale.md:167-181`). *Inference:* slow startup makes these settings matter.

### 7. Least-privilege networking

[G] Isolation and how policies combine:
- A Pod becomes isolated for a direction as soon as any policy selecting it lists that direction in `policyTypes`.
- Allowed traffic is the union of all applicable policies. Policies are additive and never conflict (`concepts/services-networking/network-policies.md:59-77`).
- A connection needs egress allowed at the source **and** ingress allowed at the destination (`network-policies.md:79-81`).
- An egress-only or deny-egress policy must state `Egress` explicitly (`reference/kubernetes-api/policy-resources/network-policy-v1.md:67`).

[C] Plan:
- Default-deny for both ingress and egress (`network-policies.md:214-262`).
- Allow ingress to the API from its callers.
- Allow egress from the API to the database, and ingress at the database from the API.
- Allow egress to cluster DNS.

[N] The docs I retrieved give no DNS-specific rule. *Inference:* once egress is isolated, DNS lookups are blocked unless a rule allows them.

[P] A network plugin that implements NetworkPolicy is required; otherwise the policies have no effect (`network-policies.md:47-49`). Other caveats:
- Only TCP, UDP and SCTP behaviour is defined (`network-policies.md:266-279`).
- New Pods may start unprotected until the plugin has processed the policy (`network-policies.md:362-366`).
- Effects on existing connections are implementation-defined (`network-policies.md:464-470`).

### 8. Is base64 enough for Secrets?

**No.**
- [G] base64 is "obscured but not secret" (`concepts/configuration/secret.md:305-307`).
- [G] By default, Secrets are stored unencrypted in etcd (`secret.md:36-39`).
- [N] *Inference:* committing them to Git exposes them to anyone who can read the repository.

[C/P] Enable encryption at rest with EncryptionConfiguration (KMS or aescbc) and lock down the config file. Existing Secrets are only encrypted once rewritten. Remove the `identity` fallback afterwards (`tasks/administer-cluster/encrypt-data.md:417-446, 590-599`; `tasks/administer-cluster/kms-provider.md:334-344`).

[G] RBAC needs care:
- `list` and `watch` reveal Secret contents just as `get` does (`concepts/security/rbac-good-practices.md:95-98`).
- Anyone who can create Pods or Deployments in a namespace can read every Secret there and act as any ServiceAccount (`secret.md:39-41`; `rbac-good-practices.md:102-108`).
- Namespace boundaries are weak (`rbac-good-practices.md:117-120`).

### 9. Reclaim policy

[G] A StorageClass's `reclaimPolicy` applies to the PVs it dynamically provisions, and defaults to Delete (`concepts/storage/storage-classes.md:128-135`; `persistent-volumes.md:203-210`). To change it for PVs that already exist, you edit or patch each PV (`persistent-volumes.md:207-210`). *Inference:* changing the class does not change existing PVs.

[G] What happens when a PVC is deleted:
- **Retain:** the PV becomes "released", and cleanup of the storage asset is manual (`persistent-volumes.md:187-199`).
- **Delete:** both the PV and the external storage asset are deleted (`persistent-volumes.md:203-206`).

[G] StatefulSets behave differently:
- Deleting or scaling down a StatefulSet does **not** delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`).
- `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`, default Retain) requires the `StatefulSetAutoDeletePVC` feature gate (`statefulset.md:387-421`).
- Deleting the PVCs can delete the data, depending on the reclaim policy (`tutorials/stateful-application/cassandra.md:241-247`).

[C] For database PVs, use Retain.

### 10. Prioritized checklist

1. Move Secrets out of Git and enable encryption at rest (Q8).
2. Confirm the CNI enforces NetworkPolicy, then apply default-deny plus explicit allows including DNS, and test them (Q7).
3. Set `maxUnavailable: 0` and `maxSurge: 1`, and keep the PDB at minAvailable 5 or maxUnavailable 1 (Q1).
4. Add startup, readiness and liveness probes sized from measured startup time (Q3).
5. Set `preStop` and a grace period based on measured request duration (Q4).
6. Set CPU requests on every container plus a memory limit, then run a load test with the HPA (Q5–6).
7. Add zone topology spread and test a zone outage (Q2).
8. Patch database PVs to Retain and confirm backups (Q9).
9. Rehearse a drain during a rollout.

**Limits these documents do not guarantee (need application or cluster validation):**
- That requests finish within the grace period.
- That the chosen CNI enforces policy for DNS and for existing connections.
- Scheduling behaviour and capacity during a zone outage.
- The actual worst-case startup time.
- That drains finish within the tooling's timeout.
- Database failover behaviour, which is outside these documents.