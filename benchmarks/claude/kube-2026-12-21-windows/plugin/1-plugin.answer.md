I have enough evidence and am writing the memo. All paths below are relative to `docs/`.

# Decision memo: API Deployment production design (Kubernetes v1.32 docs)

**Overall decision:** Do not approve the design as proposed. The rollout settings conflict with the PDB. A 30-second grace period is not shown to be enough for long requests. Default-allow networking and base64 Secrets in Git give no protection. The storage reclaim behaviour is unspecified.

**Labels used below:** **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs.

---

### 1. Does the PDB keep five replicas available?

No, it does not in all three cases.

- **Node failure:** The PDB does not protect against this. A hardware failure or a node that disappears is an involuntary disruption (`concepts/workloads/pods/disruptions.md:23-34`). PDBs "cannot prevent" involuntary disruptions, although they "do count against the budget" (`:130-131`) **[G]**. If a whole zone holds 2 of the 6 Pods, losing it leaves 4.
- **Node drain:** This case is protected. `kubectl drain` uses the Eviction API, and eviction requests may be rejected and retried (`disruptions.md:107-117`). An eviction is allowed only if `minAvailable` Pods stay available afterwards (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:70-72`). With 6 replicas and minAvailable 5, one eviction is allowed at a time **[G]**. The default `IfHealthyBudget` policy can block a drain when Pods are not Ready. The docs recommend `AlwaysAllow` (`disruptions.md:138-141`; `tasks/run-application/configure-pdb.md:244-278`) **[C]**.
- **Rolling update:** Not protected. Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`) **[G]**. With `maxUnavailable: 2`, availability can drop to 4 (`concepts/workloads/controllers/deployment.md:1191-1199`).

**Recommendation:** Use `maxUnavailable: 0` with `maxSurge: 1`, or `maxUnavailable: 1` at most **[C]**. The two fields cannot both be 0 (`deployment.md:1191-1194`). The PDB's "intended" count comes from `.spec.replicas` (`disruptions.md:125-128`). When the HPA changes replicas, a fixed `minAvailable: 5` changes meaning. Inference: a percentage or `maxUnavailable: 1` in the PDB scales better.

### 2. Spreading replicas across zones

- **maxSkew** must be greater than 0. With `DoNotSchedule`, it caps the difference between the zone with the most matching Pods and the global minimum. With `ScheduleAnyway`, the scheduler only gives higher priority to placements that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:82-93`).
- **topologyKey** selects the node label that defines a domain. Nodes without that label are skipped (`:292-295`).
- **DoNotSchedule** leaves the Pod Pending if the constraint cannot be met (`:292-295`). **ScheduleAnyway** keeps the Pod schedulable, and the spread preference is weighed together with other scoring (`:350-354`). Conflicting constraints can leave Pods Pending (`:390-425`).

**Recommended configuration [C]:** zone key, `maxSkew: 1`, which gives 2/2/2.

**When a zone is unavailable:** The constraints are not guaranteed to stay satisfied when Pods are removed. Domains are discovered only from existing nodes, so a node group scaled to zero is not considered (`:607-623`) **[N]**. With `DoNotSchedule`, replacement Pods may stay Pending. Inference: `ScheduleAnyway` trades even spread for capacity.

### 3. Probes for slow startup

- **Startup probe:** Use the same check as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup time. The example gives 30 × 10 = 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **When the other probes begin:** Liveness and readiness are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:476-500`; `configure-liveness-readiness-startup-probes.md:31-35`). Their `initialDelaySeconds` also starts counting only after that (`:398-402`) **[G]**.
- **When traffic stops:** On readiness failure, the Pod's IP is removed from the Service endpoints (`pod-lifecycle.md:486-491`).
- **When a container restarts:** On liveness failure, or if the startup probe never succeeds, the kubelet kills the container and the restart policy applies (`pod-lifecycle.md:480-483`; `configure-liveness-readiness-startup-probes.md:345-347`).

**Recommendation [C]:** Use a separate readiness endpoint (`pod-lifecycle.md:520-522`). Do not make liveness depend on the database. Inference: that dependency would restart every replica during a database outage.

### 4. Termination order and the 30-second grace period

1. The Pod is marked Terminating.
2. The kubelet runs `preStop`. The grace-period clock is already running, because the countdown "begins before the PreStop hook" (`reference/kubernetes-api/workload-resources/pod-v1.md:1701`).
3. If `preStop` is still running when the period ends, the kubelet adds a one-off 2-second extension (`pod-lifecycle.md:584-610`).
4. SIGTERM goes to PID 1 in each container, in arbitrary order (`pod-lifecycle.md:584-610`).
5. When the grace period expires, the runtime sends SIGKILL to any processes still running (`pod-lifecycle.md:636-645`).

The default grace period is 30 s (`pod-lifecycle.md:591-594`). Eviction honours `terminationGracePeriodSeconds` (`disruptions.md:143-145`).

**Terminating endpoints:** `ready` is always false for terminating endpoints. `serving` tracks readiness while the Pod terminates (`concepts/services-networking/endpoint-slices.md:102-117`). kube-proxy forwards to terminating endpoints only when every local endpoint is terminating under `externalTrafficPolicy: Local` (`reference/networking/virtual-ips.md:621-642`).

**Is 30 s guaranteed?** No. Long requests can be cut off by SIGKILL **[N]**. Set the grace period to at least the `preStop` time plus the longest request, measured in testing **[C]**.

### 5. CPU, memory, and HPA

- **CPU limits** are enforced by throttling and are a hard limit (`concepts/configuration/manage-resources-containers.md:43-46`).
- **Memory limits** are enforced reactively by OOM kills. A container may briefly go over its limit before it is killed (`:48-54`). An OOM-killed container restarts according to its `restartPolicy` (`concepts/scheduling-eviction/node-pressure-eviction.md:456-460`).
- **Requests:** If only a limit is set, it is copied as the request (`manage-resources-containers.md:61-64`).
- **CPU limits and autoscaling:** CPU limits "can have unintended effects on auto-scaling" (`concepts/security/security-checklist.md:143-152`).
- **Missing CPU requests:** HPA utilization is calculated against requests. If any container lacks a request, CPU utilization "will not be defined and the autoscaler will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:90-102`) **[G]**.

**Recommendation [C]:** Set CPU requests on every container, including sidecars.

### 6. HPA behaviour

- **Pods excluded from the calculation:** Pods being deleted and failed Pods are ignored. Pods with missing metrics are set aside. For CPU, Pods that are not yet ready, or whose latest metric predates readiness, are also set aside (`horizontal-pod-autoscale.md:150-165`). The readiness windows default to 30 s and 5 min (`:167-178`).
- **How missing metrics are treated:** They count as 100% of target when scaling down and 0% when scaling up. Not-yet-ready Pods count as 0% (`:183-192`).
- **Why the result differs from the raw ratio:** The controller recalculates the ratio. It takes no action if the direction reverses or the ratio is within tolerance. Status still reports the original average (`:194-202`).
- **Default downscale stabilization window:** 300 s. Scale-up has no window (`:457-486`).

Inference: the slow startup lengthens the not-ready period and damps scale-up. Metrics Server is a separate add-on (`:113-117`) **[P]**.

### 7. Least-privilege networking

- **Default:** Pods are non-isolated in both directions.
- **Isolation:** A policy that selects a Pod and lists `Ingress` or `Egress` in `policyTypes` isolates that direction. Reply traffic is allowed implicitly.
- **Additive:** Policies combine as a union and do not conflict.
- **Both ends:** A connection needs the source's egress and the destination's ingress to allow it (`concepts/services-networking/network-policies.md:53-81`).

**Plan [C]:**
1. Default-deny ingress and egress in the namespace (`:256-262`).
2. Allow ingress from the Service's clients.
3. Allow egress to the database on its port only.
4. Allow ingress on the database side as well.

**Selectors and IP blocks:** Selector semantics matter, since one `from` element differs from two (`:170-188`). With `ipBlock`, whether NAT happens before or after policy processing is undefined (`:192-199`).

**CNI support [P]:** Without a network plugin that implements NetworkPolicy, policies have "no effect" (`:47-49`).

**DNS [N]:** My searches found no DNS-specific egress rule in these docs. Inference: default-deny egress will block name resolution unless you add an explicit rule, so test it.

### 8. Secrets

Base64 is not protection. It is "obscured but not secret" (`concepts/configuration/secret.md:305-307`).

- Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them.
- Anyone allowed to create Pods, including creating them indirectly through a Deployment, can read every Secret in the namespace (`secret.md:36-52`).

**Required [C/P]:**
- Encryption at rest, which protects etcd backup data too (`tasks/administer-cluster/securing-a-cluster.md:253-265`).
- Least-privilege RBAC.
- Restricting Secret access to the containers that need it.
- Considering an external secret store (`secret.md:42-48`).

**Why Pod creation matters:** Workload creation grants access to Secrets, PVs, and any ServiceAccount in the namespace. Namespace boundaries are weak, so enforce Baseline or Restricted Pod Security (`concepts/security/rbac-good-practices.md:102-120`).

**Base64 Secrets in Git [N]:** The docs do not cover this directly. Inference: treat it as plaintext exposure.

### 9. Storage reclaim policy

- **How PVs get their policy:** Dynamically provisioned PVs take `reclaimPolicy` from their StorageClass, and the class defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`). The docs say the PV "must be edited or patched after it is created" if the class does not match expectations (`concepts/storage/persistent-volumes.md:203-210`).
- **Changing the class later:** Inference: changing the class does not rewrite existing PVs, so patch each PV individually.
- **Retain:** After PVC deletion the PV becomes "released". The data stays, and reclamation is manual (`persistent-volumes.md:187-199`).
- **Delete:** Removes both the PV and the external storage asset (`:203-206`).
- **StatefulSet vs PVC deletion:** Deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). `persistentVolumeClaimRetentionPolicy` `whenDeleted` and `whenScaled` both default to `Retain` (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:132-143`). Under these docs it needs the `StatefulSetAutoDeletePVC` feature gate (`statefulset.md:391-394`) **[P]**. Deleting a PVC directly is what triggers the PV's reclaim policy.

**Recommendation [C]:** Use `Retain` for database volumes.

### 10. Prioritized rollout checklist

1. Encrypt Secrets at rest, remove them from Git, and tighten RBAC and Pod Security (Q8).
2. Set `maxUnavailable: 0`/`maxSurge: 1`, use a PDB with `AlwaysAllow`, and test a node drain (Q1).
3. Set CPU and memory requests, a memory limit, and decide on a CPU limit. Confirm the HPA reports utilization (Q5, Q6).
4. Add startup, readiness, and liveness probes. Measure worst-case startup (Q3).
5. Size the grace period and `preStop` from measured request duration (Q4).
6. Add zone spread with `maxSkew: 1`, then run a zone-loss game day (Q2).
7. Confirm CNI support, then apply default-deny plus explicit allows, including DNS and the database (Q7).
8. Patch existing PVs to `Retain` and verify (Q9).

**Limits that still need application or cluster validation:**
- Longest request duration compared with the grace period. SIGKILL is certain once it expires (Q4).
- Actual startup time compared with the startup probe budget (Q3).
- That the CNI enforces NetworkPolicy, and how DNS and NAT behave (Q7).
- Remaining zone capacity and node-autoscaler awareness of topology spread (Q2).
- Database tolerance for connection churn during rollouts and HPA scaling. The docs do not cover this.