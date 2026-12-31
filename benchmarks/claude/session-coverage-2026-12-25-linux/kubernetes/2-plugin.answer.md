# Decision memo: production readiness of the six-replica API

**Verdict:** The design needs changes before it goes to production. Several of its assumptions are things the docs do not guarantee: the PDB holding five replicas through every kind of disruption, 30 seconds being enough to finish requests, base64 protecting Secrets, and NetworkPolicy working without a capable CNI plugin.

How claims are labelled below:
- **[G]** a documented guarantee or behaviour
- **[C]** a configuration choice
- **[P]** a prerequisite
- **[N]** something the docs do not establish
- **Inference** my own reasoning, with no citation

---

### 1. PDB `minAvailable: 5`

- **Node failure.** [G] PDBs cannot prevent involuntary disruptions, though those disruptions do count against the budget (`concepts/workloads/pods/disruptions.md:130-131`). Losing a node, or a zone holding two replicas, can take you below five.
- **Node drain.** [G] A PDB limits voluntary disruptions. `kubectl drain` goes through the Eviction API, and rejected evictions are retried until a timeout (`disruptions.md:99-121`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time.
  - Inference: if any replica is already unready, drains will stall. A PDB that allows zero evictions makes a drain never complete (`tasks/run-application/configure-pdb.md:157-161`).
  - Keep spare capacity so evicted Pods can reschedule (`tutorials/stateful-application/zookeeper.md:1150-1153`).
- **Rolling update.** [G] Pods removed by a rollout count against the budget, but Deployments are *not limited* by PDBs. The workload's own strategy controls the update instead (`disruptions.md:133-136`). `maxUnavailable: 2` therefore allows four available Pods, which contradicts the intent of five.
- **Recommendation.** [C] Use `maxUnavailable: 0` with `maxSurge: 1` (or 25%).
  - `maxSurge` and `maxUnavailable` cannot both be 0. Absolute values are computed from percentages by rounding (`concepts/workloads/controllers/deployment.md:1189-1212`).
  - Inference: surge Pods need spare quota and node capacity.

### 2. Zone spreading

- **Fields.** [C] Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`. With `DoNotSchedule`, `maxSkew` is the largest allowed difference from the global minimum. With `ScheduleAnyway`, it only raises the priority of placements that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:80-95`).
- **DoNotSchedule vs ScheduleAnyway.** [G]
  - `DoNotSchedule` is the default. It leaves an unsatisfiable Pod Pending (`topology-spread-constraints.md:124-126`, `:290-295`).
  - `ScheduleAnyway` always schedules the Pod. Its preference is weighed together with other scheduler priorities (`:350-354`).
  - Nodes without the topology label are skipped (`:290-295`).
- **Defaults.** [G] Without explicit constraints, the built-in defaults are only `ScheduleAnyway` with zone `maxSkew: 5` (`:532-547`). That does not give an even spread.
- **Zone outage.** [N] The docs here do not describe the exact behaviour when a zone is down.
  - Inference: with `DoNotSchedule`, replacement Pods may stay Pending if putting them in the surviving zones would break the skew. With `ScheduleAnyway`, they land in the surviving zones.
  - Recommendation: zone constraint `ScheduleAnyway` (or `DoNotSchedule` plus tested capacity), plus a hostname-level constraint.

### 3. Probes for slow startup

- **startupProbe.** [G] When a startupProbe is set, all other probes are disabled until it succeeds. If it fails, the container is killed and the restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:492-497`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35`).
  - [C] Set `failureThreshold × periodSeconds` to cover the worst-case startup, for example 30×10 = 300 s (`configure-liveness-readiness-startup-probes.md:311-347`).
  - [G] Liveness and readiness delays only begin after the startup probe succeeds (`:398-402`).
- **When traffic stops.** [G] A failed readiness probe removes the Pod's IP from Service endpoints. Readiness defaults to `Failure` before the initial delay (`pod-lifecycle.md:485-490`). The container keeps running (`configure-liveness-readiness-startup-probes.md:413-420`).
- **When the container restarts.** [G] After `failureThreshold` consecutive liveness or startup failures (same lines).
- **Liveness.** [C] Reuse the same cheap endpoint as readiness, but with a higher `failureThreshold`, so the Pod is marked not-ready before it is killed (`:19-21`).
- **Database dependency.** Inference: don't put database checks in liveness, or a database outage will restart every replica.

### 4. Termination

- **Order.** [G]
  - The Pod is marked Terminating.
  - `preStop` runs. The default grace period is 30 s, and it covers the hook. If the hook is still running when time is up, there is one 2 s extension (`pod-lifecycle.md:585-602`).
  - SIGTERM goes to PID 1 of each container, in arbitrary order (`:604-611`).
  - When the grace period ends, SIGKILL goes to any processes still running (`:635-640`).
- **Endpoints.** [G] Endpoint removal happens *at the same time* as the kubelet starts shutdown. Terminating endpoints have `ready=false`, so load balancers stop sending them regular traffic. `serving` shows actual readiness during draining (`:613-634`; `concepts/services-networking/endpoint-slices.md:102-117`).
- **Is 30 s enough?** [N] Nothing guarantees that 30 s finishes long requests. If `preStop` needs more time you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:599-602`).
  - [C] Set the grace period to at least `preStop` time plus the longest request plus a margin.

### 5. Resources

- **CPU limits.** [G] Enforced by throttling, as a hard limit (`concepts/configuration/manage-resources-containers.md:43-47`).
- **Memory limits.** [G] Enforced reactively by OOM kills, only when the kernel detects memory pressure (`:49-55`). With no memory limit, a container can use all of the node's memory and is more likely to be OOM-killed (`tasks/configure-pod-container/assign-memory-resource.md:304-309`).
- **HPA and missing CPU requests.** [G] HPA utilization is usage divided by request (`tasks/run-application/horizontal-pod-autoscale.md:257-281`). If any container lacks a CPU request, utilization is undefined and HPA takes no action on that metric (`:99-102`).
  - [C] Set CPU and memory requests on every container, sidecars included.

### 6. HPA behaviour

- **Not-ready Pods and missing metrics.** [G]
  - Pods being deleted are ignored, and failed Pods are discarded.
  - Pods with missing metrics, and CPU samples from not-yet-ready Pods, are set aside. The readiness delay defaults to 30 s and the CPU initialization period to 5 min.
  - Missing metrics are then assumed to be 100% of target when scaling down and 0% when scaling up. Not-ready Pods are assumed to use 0% when scaling up.
  - If the recomputed ratio reverses direction or falls within tolerance, nothing happens (`horizontal-pod-autoscale.md:154-197`).
  - Status reports the raw average (`:199-202`).
- **Stabilization.** [G] The default scale-down stabilization window is 300 s. Scale-up has no window and can add 100% or 4 Pods every 15 s (`:457-486`).
- **Why scaling differs from the raw ratio.** Set-asides, conservative assumptions, tolerance and stabilization all change the result.
- **minReplicas.** [C] Set it to at least 6 (it defaults to 1, `reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v1.md:88`). Otherwise the PDB math in Q1 breaks down.

### 7. Least-privilege networking

- **Isolation.** [G] Pods are non-isolated by default. A policy selecting a Pod with `Ingress` or `Egress` in `policyTypes` isolates it in that direction. Allowed traffic is the additive union of the applicable policies, and replies are allowed implicitly (`concepts/services-networking/network-policies.md:59-77`).
- **Both ends.** [G] A connection needs egress allowed at the source *and* ingress allowed at the destination (`:79-81`).
- **Plan.** [C]
  - Default-deny ingress and egress (`:214-262`).
  - Allow ingress from the ingress or caller Pods on the API port.
  - Allow egress to the database port, and allow ingress on the database side.
- **DNS.** Inference: default-deny egress blocks DNS unless you allow it explicitly. The retrieved docs do not give a DNS rule [N].
- **CNI support.** [P] Policies have no effect without a network plugin that implements them (`:47-49`). `endPort` and SCTP also need plugin support (`:301-307`, `:264-273`).

### 8. Secrets

- **Base64 is not protection.** [G] Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. Anyone who can create a Pod, or indirectly a Deployment, in the namespace can read every Secret there (`concepts/configuration/secret.md:35-47`). Base64 is "obscured but not secret" (`:305-307`).
  - Inference: base64 values committed to Git are effectively plaintext.
- **Actions.** [C]
  - Enable encryption at rest with an `EncryptionConfiguration` and verify it in etcd (`tasks/administer-cluster/encrypt-data.md:574-577`). Existing data stays unencrypted until it is rewritten (`:139-143`).
  - Use least-privilege RBAC.
  - Treat permission to create workloads as Secret access and as the ability to act as any ServiceAccount. Enforce Baseline or Restricted Pod Security (`concepts/security/rbac-good-practices.md:102-120`).

### 9. Storage reclaim

- **Changing a StorageClass.** [G] Dynamically provisioned PVs take the class's `reclaimPolicy` at creation, and the default is `Delete`. Otherwise "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`; `concepts/storage/storage-classes.md:128-135`).
  - Inference: changing the class does not touch existing PVs. Patch each PV yourself.
- **Delete vs Retain.** [G] `Delete` removes both the PV and the external storage asset when the claim is released (`persistent-volumes.md:180-183`, `:203-210`). `Retain` keeps the data after the PVC is deleted (`:468-476`).
- **StatefulSet deletion or scaling.** [G] Deleting or scaling down a StatefulSet does not delete its volumes (`concepts/workloads/controllers/statefulset.md:52-54`). The optional `persistentVolumeClaimRetentionPolicy` (default `Retain`) needs the `StatefulSetAutoDeletePVC` feature gate [P], and applies only to deletion or scale-down, not to node failure (`statefulset.md:391-421`).
- **PVC deletion.** Unlike StatefulSet deletion, deleting a PVC can delete the volume, depending on reclaim policy (`tutorials/stateful-application/cassandra.md:239-247`).
- **Recommendation.** [C] Use `Retain` for database volumes.

### 10. Prioritized checklist

1. Move Secrets out of Git, enable and verify encryption at rest, and tighten RBAC and Pod Security (Q8).
2. Patch existing database PVs to `Retain` and confirm with the PV list (Q9).
3. Set requests on every container and memory limits; decide on CPU limits given throttling (Q5).
4. Add a startupProbe sized to the worst startup, a readiness probe, and a more lenient liveness probe (Q3).
5. Use rollout `maxSurge: 1` and `maxUnavailable: 0`, and HPA `minReplicas` ≥ 6 (Q1, Q6).
6. Add zone and hostname spread constraints and capacity headroom (Q2).
7. Add `preStop` and size the grace period from measured request durations (Q4).
8. Confirm CNI support for NetworkPolicy, then apply default-deny plus explicit allows, including DNS. Test both ends (Q7).
9. Run game days: drain a node, take down a zone, roll out under load, and scale HPA up and down.

**Limits these docs leave for you to validate:**
- Whether the longest request finishes inside the grace period.
- Whether three zones have enough capacity to absorb a zone loss plus surge Pods.
- That the CNI enforces policy, including DNS egress.
- Worst-case startup time against the probe thresholds.
- Behaviour when the database is unavailable.
- That the encryption provider and keys are configured and rotated correctly.
- Storage backend behaviour for `Delete` and `Retain`.