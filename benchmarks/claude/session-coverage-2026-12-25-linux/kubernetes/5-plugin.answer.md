# Decision memo: API Deployment design review (Kubernetes v1.32 docs)

**Verdict:** Do not approve the design as written. Five parts conflict with the documentation: the PDB/rollout pairing, the 30 s grace period for long requests, default-allow networking, base64 Secrets in Git, and leaving the default `Delete` reclaim policy unexamined. Paths below are relative to `docs/`.

**1. Does the PDB guarantee five available replicas?** No, not in any of the three cases.
- **Node failure:** this is an involuntary disruption (`concepts/workloads/pods/disruptions.md:21-35`). A PDB cannot prevent it; such losses only count against the budget (`disruptions.md:130-131`).
- **Node drain:** this is voluntary (`disruptions.md:49-51`). The PDB is honored only by tools that use the Eviction API (`disruptions.md:107-109`). An eviction is allowed only if at least `minAvailable` Pods remain available afterwards (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:69-72`). Evicted Pods still get their grace period (`disruptions.md:143-145`).
- **Rolling update:** Deployments "are not limited by PDBs when doing rolling upgrades." Failure handling is set in the workload spec instead (`disruptions.md:133-136`).

The PDB allows 1 Pod to be unavailable, while `maxUnavailable: 2` allows 2. During a rollout, a drain will therefore stall.
- **Recommendation (configuration choice):** use `maxUnavailable: 0` with `maxSurge: 1`. Both cannot be 0 at once (`concepts/workloads/controllers/deployment.md:1189-1194`, `1201-1206`). This keeps the rollout within the PDB's intent.
- **Keep the drain working:** do not raise `minAvailable` to 6. That blocks drains forever (`tasks/run-application/configure-pdb.md:157-161`). Consider the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:138-141`).
- **Not established:** that surge capacity exists. Terminating Pods also use extra resources until their grace period ends (`deployment.md:327-332`).

**2. How should replicas be spread across zones?**
- **Settings:** `topologyKey: topology.kubernetes.io/zone` and `maxSkew: 1`. Under `DoNotSchedule`, `maxSkew` is the largest allowed difference from the global minimum. Under `ScheduleAnyway`, the scheduler only prefers placements that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:83-94`).
- **DoNotSchedule** is the default and leaves a Pod pending rather than breaking the constraint. **ScheduleAnyway** still schedules it (`topology-spread-constraints.md:124-126`, `287-295`).
- **Node labels:** nodes without the key are skipped (`topology-spread-constraints.md:476-490`).
- **Built-in defaults:** without explicit constraints, the defaults are only soft (zone `maxSkew: 5`, ScheduleAnyway) (`topology-spread-constraints.md:532-547`). So set the constraint explicitly.
- **Zone outage:** the docs do not describe it directly. Inference: with DoNotSchedule, replacement Pods may stay Pending while the zone is gone. With ScheduleAnyway, they pile into the surviving zones. A zone loss is also involuntary, so the PDB cannot protect against it (Q1). Choose based on whether capacity or balance matters more.

**3. Which probes fit slow startup?**
- **Startup probe:** use the same check with `failureThreshold × periodSeconds` covering the worst-case startup (example: 30×10 s) (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-340`).
- **When the other probes begin:** all other probes are disabled until the startup probe succeeds. If it fails, the container is killed and its restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:492-497`).
- **When traffic stops:** a failed readiness probe removes the Pod's IP from the Service endpoints. Readiness is `Failure` before the initial delay (`pod-lifecycle.md:486-490`).
- **When a container restarts:** a failed liveness probe kills the container (`pod-lifecycle.md:480-484`).
- **Recommendation:** give liveness a higher `failureThreshold` than readiness, so the Pod is marked not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).

**4. Termination order, and is 30 s enough?**
1. Deletion records the grace period. The countdown starts *before* `preStop` runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1008`).
2. The kubelet runs `preStop`. If it outruns the grace period, the kubelet grants one extra 2 s (`pod-lifecycle.md:589-601`).
3. SIGTERM is sent to PID 1 (`pod-lifecycle.md:603-604`).
4. When the period expires, SIGKILL goes to any remaining processes (`pod-lifecycle.md:572-574`, `636-640`).

At the same time, the control plane marks the endpoints as terminating. `ready` is always false for them, so load balancers stop sending regular traffic. `serving` still shows the real readiness (`pod-lifecycle.md:609-631`; `concepts/services-networking/endpoint-slices.md:102-117`).

**30 s is not guaranteed.** It is only the default (`pod-lifecycle.md:592`), and it must also cover `preStop` (`pod-lifecycle.md:599-600`). Set `terminationGracePeriodSeconds` above your longest request plus the `preStop` time, then measure.

**5. CPU and memory resources, and the effect on HPA**
- **Requests:** the scheduler places Pods by summed requests against node capacity (`concepts/configuration/manage-resources-containers.md:230-236`).
- **CPU limit:** a hard limit enforced by throttling (`manage-resources-containers.md:43-46`). Throttling can distort autoscaling (`concepts/security/security-checklist.md:142-148`).
- **Memory limit:** enforced reactively by OOM kills (`manage-resources-containers.md:48-54`). With no memory limit, a container can use all of the node's memory (`tasks/configure-pod-container/assign-memory-resource.md:304-309`).
- **HPA:** utilization is usage divided by request (`tasks/run-application/horizontal-pod-autoscale.md:263-274`). If any container lacks the request, utilization is undefined and the HPA takes no action for that metric (`horizontal-pod-autoscale.md:99-101`).
- **Recommendation:** set CPU and memory requests on every container, including sidecars.

**6. HPA with missing metrics and not-yet-ready Pods**
- **Set aside:** Pods with missing metrics, and (for CPU) not-yet-ready Pods. Pods being deleted and failed Pods are dropped entirely (`horizontal-pod-autoscale.md:153-165`).
- **Not-yet-ready windows:** the initial-readiness delay defaults to 30 s and the CPU initialization period to 5 min (`horizontal-pod-autoscale.md:167-178`).
- **Recalculation:** missing Pods are assumed to use 100% of the target when scaling down and 0% when scaling up. Not-yet-ready Pods count as 0% on scale-up. If the new ratio reverses direction or falls within tolerance, nothing happens. Status shows the original, unadjusted value (`horizontal-pod-autoscale.md:183-202`).
- **Downscale stabilization:** 300 s by default. Scale-up has no window and is capped at 100% or 4 Pods per 15 s (`horizontal-pod-autoscale.md:461-486`).
- **Result:** with slow startup, scale-up will lag the raw ratio.

**7. Least-privilege networking**
- **Default today:** with no policies in a namespace, all traffic is allowed (`concepts/services-networking/network-policies.md:208-212`).
- **Isolation:** a Pod becomes isolated for a direction once a policy selects it with that `policyType` (`network-policies.md:59-65`, `109-113`).
- **Additive:** policies never conflict; the result is the union of what they allow (`network-policies.md:73-77`).
- **Both ends:** a connection needs egress allowed at the source *and* ingress allowed at the destination (`network-policies.md:79-81`).
- **Plan:** apply default-deny for both ingress and egress (`network-policies.md:256-262`). Then allow ingress from the client/ingress Pods to the API port, and egress from the API to the database port.
- **DNS:** the docs I retrieved give no specific DNS recipe. Inference: under egress isolation, DNS lookups are blocked unless an egress rule allows them, so test name resolution.
- **CNI support:** without a network plugin that enforces NetworkPolicy, the policies have no effect (`network-policies.md:47-49`). `endPort` and SCTP need plugin support (`network-policies.md:301-307`, `270-272`). Protocols other than TCP/UDP/SCTP behave inconsistently (`network-policies.md:275-279`).

**8. Is base64 enough for Secrets?** No. Base64 "is obscured but not secret" (`concepts/configuration/secret.md:305-307`). By default Secrets are stored unencrypted in etcd. Anyone who can create a Pod, or a Deployment, in the namespace can read any Secret there (`secret.md:35-40`).
- **Required steps:** encryption at rest, least-privilege RBAC, restricted container access, and possibly an external Secret store (`secret.md:42-48`).
- **Encryption at rest:** verify it through etcd, looking for the `k8s:enc:` prefix (`tasks/administer-cluster/encrypt-data.md:574-577`).
- **RBAC:** `get`, `list` and `watch` all reveal Secret contents (`reference/access-authn-authz/authorization.md:93-97`; `concepts/security/rbac-good-practices.md:95-98`).
- **Pod creation:** permission to create workloads implicitly grants access to the namespace's Secrets and service accounts (`rbac-good-practices.md:100-108`).
- **Git:** the docs do not address Git-based secret workflows. Treat committed base64 as plaintext.

**9. StorageClass reclaim policy and existing PVs**
- **What the class sets:** dynamically provisioned PVs take the class's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-132`). The field applies when a PV is dynamically provisioned (`storage-classes.md:34-36`).
- **Existing PVs:** must be edited or patched individually (`concepts/storage/persistent-volumes.md:203-210`). Inference: changing the class affects only future PVs. The docs do not explicitly state this for retroactive changes.
- **Retain:** deleting the PVC leaves a "released" PV that needs manual reclamation (`persistent-volumes.md:185-191`).
- **Delete:** removes both the PV object and the external storage asset (`persistent-volumes.md:203-207`).
- **StatefulSet:** deleting or scaling down does not delete its volumes. Deleting the PVCs may delete them (`tutorials/stateful-application/cassandra.md:241-247`).
- **`persistentVolumeClaimRetentionPolicy`:** `whenDeleted`/`whenScaled` default to `Retain` (`concepts/workloads/controllers/statefulset.md:391-415`, `423`). This text says the field needs the `StatefulSetAutoDeletePVC` feature gate (`statefulset.md:393-395`).
- **Recommendation:** use `Retain` for database data.

**10. Prioritized rollout and validation checklist**
1. Confirm the CNI enforces NetworkPolicy. Apply default-deny plus explicit allows. Test DNS and database paths from both ends (Q7).
2. Enable and verify Secret encryption at rest. Tighten RBAC, including who can create Pods. Remove plaintext Secrets from Git (Q8).
3. Set the database PVs to `Retain` and patch existing PVs. Check the PVC retention policy (Q9).
4. Set requests on all containers. Decide on CPU limits given throttling (Q5).
5. Add startup, readiness and liveness probes sized from measured startup (Q3).
6. Set the grace period and `preStop` from measured request duration (Q4).
7. Use `maxUnavailable: 0`/`maxSurge: 1` and keep `minAvailable: 5` (Q1).
8. Add a zone spread constraint and rehearse a zone loss (Q2).
9. Load-test the HPA scale-up lag and the 300 s downscale (Q6).

**Limits the docs do not guarantee, which you still have to validate:**
- Worst-case request duration versus the grace period
- Spare surge and zone capacity during rollouts and outages
- Database tolerance of connection churn and of losing a replica
- That the CNI actually supports and enforces policy (including DNS)
- How the storage provisioner and backend behave on deletion
- That external load balancers respect terminating endpoints