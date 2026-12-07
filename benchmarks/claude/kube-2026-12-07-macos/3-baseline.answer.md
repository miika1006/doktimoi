The memo below answers all ten questions. Citations are paths under `docs/` with line ranges.

---

# Decision memo: production readiness of the six-replica API design (Kubernetes v1.32 docs)

**Recommendation: do not approve as proposed.** Four parts of the design conflict with the docs: the PDB and rollout settings, the 30-second grace period, default-allow networking, and Secrets kept in Git as plain base64. The docs offer mechanisms for each of these. None of them is a guarantee unless it is configured and then validated.

Labels used below: **[G]** a documented guarantee or behaviour; **[C]** a configuration choice; **[P]** a prerequisite; **[N]** something the docs do not establish.

### 1. PDB minAvailable: 5
- **Node failure:** not protected. [G] Involuntary disruptions "cannot be prevented by PDBs" but "count against the budget" (`concepts/workloads/pods/disruptions.md:130-131`). A budget "does not truly guarantee" its count (`tasks/run-application/configure-pdb.md:148-155`).
- **Node drain:** protected, but only through the Eviction API. [G] Evictions must leave at least 5 healthy Pods (`configure-pdb.md:131-132`, `disruptions.md:107-121`). With 6 replicas that allows one eviction at a time. A node holding 2 Pods, or a Pod already lost, blocks the drain. Deleting Pods or Deployments bypasses the PDB (`disruptions.md:62-65`). [C] Under the default `IfHealthyBudget`, an unready Pod can stall the drain. The docs recommend `AlwaysAllow` (`disruptions.md:138-141`, `configure-pdb.md:244-275`).
- **Rolling update:** not limited by the PDB. [G] Rollouts "count against" the budget, but Deployments "are not limited by PDBs" (`disruptions.md:133-136`). `maxUnavailable: 2` therefore allows 4 available Pods, which is below the budget (`concepts/workloads/controllers/deployment.md:1191-1199`).
- **Recommended rollout:** `maxUnavailable: 0`, `maxSurge: 1`. This is valid because maxSurge is not 0 (`deployment.md:1194, 1203-1211`). Add `minReadySeconds` (`deployment.md:1323-1328`) and `progressDeadlineSeconds` (`deployment.md:1314-1321`). Keep HPA `minReplicas` at 6 or more; otherwise an absolute minAvailable of 5 blocks every eviction. Consider `maxUnavailable: 1` on the PDB instead.

### 2. Zone spreading
- [C] Use `topologyKey: topology.kubernetes.io/zone` (well-known label: `concepts/scheduling-eviction/topology-spread-constraints.md:196-211`) with `maxSkew: 1`. Under `DoNotSchedule`, skew is a Pod's domain count minus the global minimum (`:82-91`).
- [G] `DoNotSchedule` (the default) leaves a Pod unscheduled. `ScheduleAnyway` schedules it anyway and only prefers lower skew (`:124-126`).
- [C] Add `matchLabelKeys: [pod-template-hash]` so each revision is spread on its own (`:134-164`). Add a second hostname constraint if you want spreading across nodes as well (`:150-154`).
- **Zone unavailable:**
  - [N] The docs do not describe zone-outage behaviour directly.
  - [G] Domains come only from existing nodes (`:614-623`). Constraints are not re-checked after Pods are removed (`:607-611`).
  - [G] `minDomains` treats the global minimum as 0 when fewer domains are eligible than required (`:95-115`).
  - Implication: with `DoNotSchedule`, replacement Pods may stay Pending instead of piling into the surviving zones. With `ScheduleAnyway` they may concentrate there. Choose deliberately, and test.

### 3. Probes for slow startup
- [G] While a startupProbe is defined, all other probes are disabled until it succeeds. If it fails, the container is killed (`concepts/workloads/pods/pod-lifecycle.md:492-496`). Example: `failureThreshold 30 × periodSeconds 10` gives 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:342-347`, `pod-lifecycle.md:551-558`).
- [G] **Traffic stops** when readiness fails, because the Pod's IP is removed from Service endpoints (`pod-lifecycle.md:485-489`). Readiness keeps running for the container's whole life (`probes:360-362`).
- [G] **Restart** happens when liveness fails (`pod-lifecycle.md:479-482`).
- [C] Point liveness at a cheap deadlock check and readiness at dependency health, such as the database (`pod-lifecycle.md:524-528`). Liveness that fails under load can cascade (`probes:43-48`).

### 4. Termination
- [G] Order of events:
  1. The Pod is marked Terminating and its deadline is recorded (`pod-lifecycle.md:583-589`).
  2. preStop runs. The grace-period clock already includes it, and only a one-off 2-second extension is added (`:591-600`).
  3. TERM is sent to each container, in arbitrary order (`:604-610`).
  4. At the same time, endpoints are kept as `ready:false` with a `serving`/terminating condition (`:612-632`).
  5. SIGKILL is sent when the grace period expires (`:637-639`).
- Eviction honours `terminationGracePeriodSeconds` (`disruptions.md:143-145`).
- **Is 30 s enough?** [N] No. 30 s is only the default (`pod-lifecycle.md:594`), and nothing guarantees that long requests finish within it. [C] Set the grace period to at least preStop delay + maximum request time + margin.

### 5. Resources
- [G] A CPU limit is enforced by throttling. A memory limit is enforced reactively, by an OOM kill (`concepts/configuration/manage-resources-containers.md:43-55`). Pods are not killed for using too much CPU (`:275-276`).
- [G] The CPU request acts as a weighting under contention (`:254-256`). Exceeding the memory request makes eviction under node pressure likely (`:271-273`). An OOM kill shows as `OOMKilled` (`:922-926`).
- [G] **HPA:** if any container lacks a CPU request, utilization is undefined and the HPA does nothing for that metric (`tasks/run-application/horizontal-pod-autoscale.md:98-101`). [C] Set requests on every container, including sidecars.

### 6. HPA behaviour
- [G] Pods with missing metrics are set aside. They are then assumed to use 100% of target when scaling down and 0% when scaling up (`horizontal-pod-autoscale.md:160-161, 183-186`).
- [G] Not-yet-ready Pods are set aside and assumed to use 0% on scale-up (`:163-192`). This is governed by a 30 s initial-readiness delay and a 5 min CPU initialization period (`:167-178`).
- [G] The HPA does not act if the recomputed ratio is within tolerance (0.1) or reverses direction (`:146-147, 193-197`).
- [G] Scale-down uses a 300 s window and takes the highest recommendation in it (`:212-217, 480-486`).
- So the actual scaling differs from the raw ratio. Slow startup makes scale-up lag behind demand.

### 7. Least-privilege networking
- [P] Policies require a network plugin that enforces them. Without one they have no effect (`concepts/services-networking/network-policies.md:16, 47-49`).
- [G] Pods are non-isolated by default. Any selecting policy that lists a direction isolates that direction, and policies are additive unions (`:59-77`).
- [G] A connection needs both the source's egress and the destination's ingress to allow it (`:79-81`).
- [C] Plan:
  - default-deny ingress and egress (`:254-260`)
  - allow ingress to the API from the Service's callers
  - allow egress from the API to the database, and ingress at the database from the API
  - allow DNS: the multi-tenancy guide recommends pairing deny with a DNS allow (`concepts/security/multi-tenancy.md:216-220`)
- [N] Timing is not guaranteed. Pods may start unprotected or with no connectivity, and "there is no way to tell" when a policy is applied (`network-policies.md:362-387`). The API has no TLS, logging or explicit deny (`:438-460`).

### 8. Secrets
- [G] Base64 is not protection. It is "obscured but not secret" (`concepts/configuration/secret.md:306`). Secrets are stored unencrypted in etcd by default, and anyone who can create Pods or Deployments in the namespace can read them (`secret.md:36-40`).
- [P] Enable encryption at rest. The `identity` provider gives no confidentiality (`tasks/administer-cluster/encrypt-data.md:64-70, 98`). Existing Secrets must be rewritten to be encrypted (`:593-604`).
- [C] Use least-privilege RBAC (`secret.md:44-46`). `list` and `watch` reveal Secret contents (`concepts/security/rbac-good-practices.md:93-98`). Workload creation implicitly grants access to Secrets and to service accounts (`:100-108`). Enforce Baseline or Restricted Pod Security (`:110-114`). Privileged containers can read every Secret on their node (`secret.md:671-674`).
- **Remove plain Secrets from Git.**

### 9. Storage reclaim
- [G] Dynamically provisioned PVs take the class's `reclaimPolicy`, which defaults to `Delete`. Manually created PVs keep whatever policy they were given (`concepts/storage/storage-classes.md:126-135`).
- [G] Changing the policy for PVs that already exist means patching each PV (`concepts/storage/persistent-volumes.md:205-210`).
- [N] The docs do not state directly what editing a StorageClass does to existing PVs.
- [G] `Retain` keeps a Released PV and its storage asset, and cleanup is manual. `Delete` removes both (`persistent-volumes.md:185-210`).
- [G] Deleting a PVC is postponed while a Pod uses it (`:133-136`).
- [G] Deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`) needs a feature gate and applies only to delete and scale-down, not to node-failure replacement (`:391-423`).
- [C] Use `Retain` for database data.

### 10. Prioritized checklist
1. Encrypt Secrets at rest and rewrite existing ones. Take Secrets out of Git. Tighten RBAC for Secrets and workload creation.
2. Confirm the network plugin enforces NetworkPolicy. Apply default-deny plus allows for API, database and DNS. Test both ends of each connection.
3. Set `maxUnavailable: 0` and `maxSurge: 1` on the rollout, plus `minReadySeconds` and `progressDeadlineSeconds`. Use PDB `maxUnavailable: 1` or keep `minAvailable: 5` with HPA `minReplicas` of 6 or more. Set `unhealthyPodEvictionPolicy: AlwaysAllow`.
4. Add startup, readiness and liveness probes sized to measured startup time.
5. Add a preStop hook and a grace period longer than the longest request.
6. Set CPU and memory requests on every container, and set memory limits.
7. Add zone spread constraints. Run a test that drains a zone.
8. Put the database on `Retain` storage and verify the policy on every PV.

**Still needs validation, because the docs do not guarantee it:**
- whether real request durations fit inside the grace period
- how quickly the network plugin applies policies, and what connectivity Pods have at startup
- the zone-outage scheduling outcome and node-autoscaler behaviour
- the HPA's response under slow startup
- whether the PDB protects anything during an involuntary multi-node failure
- whether the database tolerates connection churn during rollouts

---