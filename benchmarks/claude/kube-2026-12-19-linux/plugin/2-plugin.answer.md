# Decision memo: six-replica API on Kubernetes v1.32

**Recommendation: do not approve the design as proposed.** Four parts contradict the documentation: the PDB/rollout combination, default-allow networking, base64 Secrets in Git, and relying on a 30-second grace period for long requests. Each answer below labels what it rests on: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs. Paths are relative to `docs/`.

### 1. Does the PDB guarantee five available replicas?

No, it does not guarantee that in any of the three cases.

- **Node failure.** **[G]** A PDB limits Pods that are down at the same time because of *voluntary* disruptions (`concepts/workloads/pods/disruptions.md:99-105`). Hardware failure, a VM being deleted, a network partition and node-pressure eviction are *involuntary* (`disruptions.md:26-35`). Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:130-131`).
- **Node drain.** **[G]** `kubectl drain` goes through the Eviction API and retries rejected evictions until the Pods are gone or a timeout is reached (`disruptions.md:107-116`). With 6 replicas and minAvailable 5, one eviction is allowed at a time (`disruptions.md:118-121`). The protection depends on the tool calling the Eviction API: deleting Pods or Deployments directly bypasses PDBs (`disruptions.md:62-65`). Setting minAvailable equal to the replica count would block drains completely (`tasks/run-application/configure-pdb.md:157-161`).
- **Rolling update.** **[G]** Deployments "are not limited by PDBs when doing rolling upgrades", although those Pods still count against the budget (`disruptions.md:133-136`). With `maxUnavailable: 2`, the Deployment may drop to 4 available Pods (`concepts/workloads/controllers/deployment.md:1191-1199`). That conflicts directly with minAvailable 5.
- **Recommendation [C].** Use `maxUnavailable: 0` with `maxSurge: 1`. The two fields cannot both be 0 (`deployment.md:1191-1194`). This needs spare capacity for the surge Pod; that capacity is **[N]** not guaranteed by the docs.
- **Unready Pods [C].** Consider `unhealthyPodEvictionPolicy`. The default, `IfHealthyBudget`, lets running-but-unready Pods be evicted only while the application is not disrupted (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:81-93`).
- **[N]** A fixed minAvailable of 5 is not reconciled with HPA scaling. Validate it when the HPA scales down toward 5 or 6 replicas.

### 2. How should replicas be spread across zones?

- **maxSkew [G].** This is the maximum allowed difference between the number of matching Pods in a domain and the global minimum. For example, with 2/2/1 and maxSkew 1, the next Pod can only go to the third zone (`concepts/scheduling-eviction/topology-spread-constraints.md:78-93`; `reference/kubernetes-api/workload-resources/pod-v1.md:222-224`).
- **topologyKey [G].** This is a node-label key. Nodes with the same value form one domain (`topology-spread-constraints.md:117-122`).
- **[P]** Every node must carry the label (`concepts/scheduling-eviction/assign-pod-node.md:262-267`).
- **DoNotSchedule vs ScheduleAnyway [G].** `DoNotSchedule` is the default and does not schedule a Pod that would violate the constraint. `ScheduleAnyway` schedules the Pod anyway and prefers placements that reduce skew (`topology-spread-constraints.md:124-126`).
- **minDomains [C].** It works only with DoNotSchedule. If there are fewer eligible domains than minDomains, the global minimum is treated as 0 (`topology-spread-constraints.md:95-116`).
- **Recommendation [C].** Use `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, `DoNotSchedule`, and `minDomains: 3`.
- **When a zone is unavailable.** *Inference:* with DoNotSchedule and minDomains 3, replacement Pods may stay Pending rather than pile into the surviving zones. That keeps the spread but can reduce capacity. ScheduleAnyway trades the spread for capacity.
- **[G] Documented limits.** Domains are discovered only from existing nodes, so a zone scaled to zero nodes is invisible to the scheduler. The constraints are also not maintained when Pods are removed (`topology-spread-constraints.md:607-623`).

### 3. Which probes fit slow startup?

- **Startup probe [G].** While a startup probe is configured and has not yet succeeded, all other probes are disabled. If it fails, the container is killed and its restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:494-499`; `pod-v1.md:1028`).
- **Sizing [C].** `failureThreshold × periodSeconds` sets the startup budget. For example, 30 × 10 gives 300 s, after which the liveness probe takes over (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:322-347`). Size it from measured worst-case startup time **[N]**.
- **When traffic stops [G].** A failing readiness probe removes the Pod IP from the Service endpoints. Readiness defaults to `Failure` before the initial delay (`pod-lifecycle.md:485-490`).
- **When a container restarts [G].** A failing liveness probe makes the kubelet kill the container (`pod-lifecycle.md:479-483`).
- **Recommendation [C].** Make the liveness check cheap and independent of the database, so a database outage does not restart every replica. This is *inference*.

### 4. How does termination work, and is 30 seconds enough?

1. **Marked terminating.** The Pod is marked Terminating with a deadline (`pod-lifecycle.md:584-589`).
2. **preStop.** The preStop hook runs if `terminationGracePeriodSeconds` is not 0; the default grace period is 30 s. If the hook is still running when the grace period expires, the kubelet grants a one-time 2 s extension (`pod-lifecycle.md:591-601`).
3. **SIGTERM.** TERM is sent to process 1 in each container. Without sidecars, containers receive it in an arbitrary order (`pod-lifecycle.md:603-610`). The runtime may send the image's STOPSIGNAL instead (`pod-lifecycle.md:572`).
4. **Endpoints, in parallel.** At the same time, the control plane evaluates removing the Pod from EndpointSlices. Terminating endpoints have `ready=false`, so load balancers stop sending them regular traffic; the `serving` condition shows actual readiness (`pod-lifecycle.md:612-631`; `concepts/services-networking/endpoint-slices.md:102-117`).
5. **SIGKILL.** When the grace period expires, SIGKILL is sent to any processes still running (`pod-lifecycle.md:636-640`).

**Is 30 seconds guaranteed?** No. The grace-period clock covers both preStop and SIGTERM handling. You must raise `terminationGracePeriodSeconds` if preStop needs longer (`pod-lifecycle.md:598-601`). Set it above the longest request plus the preStop delay **[C]**. Requests that outlive the grace period are killed **[G]**.

### 5. Resources, throttling, OOM and HPA

- **CPU limit [G].** Enforced by throttling; it is a hard kernel limit (`concepts/configuration/manage-resources-containers.md:43-46`). CPU limits can have unintended effects on autoscaling (`concepts/security/security-checklist.md:144-149`).
- **Memory limit [G].** A container that keeps exceeding its memory limit is terminated and restarted if possible (`tasks/configure-pod-container/assign-memory-resource.md:132-136`). A memory limit above the request exposes the node to OOM (`security-checklist.md:151-152`).
- **Missing CPU requests [G].** If any container lacks a CPU request, utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`). The target is a percentage of requested CPU (`reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v1.md:90-92`).
- **Recommendation [C].** Set a CPU request on every container, including sidecars. Set memory limit equal to request. Consider not setting a CPU limit, or validate throttling under load.

### 6. HPA behaviour

- **Missing metrics [G].** Pods without metrics are assumed to use 100% of the target when scaling down and 0% when scaling up.
- **Not-yet-ready Pods [G].** They are assumed to use 0% when scaling up. If the recalculated ratio reverses direction or falls within tolerance, the HPA does nothing. The status still reports the raw average. The readiness window is 30 s and the CPU initialization period is 5 min by default (`horizontal-pod-autoscale.md:167-202`).
- **Default scale-down [G].** 300 s stabilization window, with a policy allowing up to 100% removal per 15 s.
- **Default scale-up [G].** No stabilization window; up to the larger of 4 Pods or 100% per 15 s (`horizontal-pod-autoscale.md:457-486`).
- **Why scaling differs from the raw ratio.** Missing-metric and readiness adjustments, tolerance, stabilization, and policies all change the result. Slow startup therefore delays scale-up from having an effect **[N]**: measure it.

### 7. Least-privilege networking

- **[P]** NetworkPolicy needs a network plugin that supports it. Without one, policies "will have no effect" (`concepts/services-networking/network-policies.md:47-49`).
- **Isolation [G].** Pods are not isolated by default. A policy that selects a Pod with Ingress or Egress in `policyTypes` isolates that direction. Allowed connections are combined additively as a union, and reply traffic is implicitly allowed (`network-policies.md:53-77`).
- **Both ends [G].** A connection needs both egress on the source and ingress on the destination to allow it (`network-policies.md:79-81`).
- **Plan [C].**
  - Apply default-deny for both ingress and egress (`network-policies.md:256-262`).
  - Allow ingress from the client or ingress Pods only.
  - Allow egress to the database port only.
  - Allow egress to cluster DNS explicitly. *Inference:* default-deny egress also blocks name resolution; the search did not return a specific DNS policy example **[N]**.
- **[N] Implementation-defined behaviour.**
  - Whether a policy change affects existing connections is implementation-defined (`network-policies.md:466-472`).
  - `ipBlock` behaviour under NAT varies by implementation (`network-policies.md:192-203`).

### 8. Secrets

- **Base64 is not protection [G].** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. Anyone who can create a Pod, or a Deployment, in the namespace can read any Secret there (`concepts/configuration/secret.md:35-40`). Base64 decodes trivially (`secret.md:285-287`).
- **Remove plaintext from Git [C].** *Inference:* base64 Secrets in Git amount to plaintext.
- **Encryption at rest [C].** Configure an EncryptionConfiguration; KMS keeps the keys outside the cluster (`tasks/administer-cluster/encrypt-data.md:359-361`). Rewrite existing Secrets so they are encrypted too (`encrypt-data.md:592-593`). Verify the `k8s:enc:` prefix in etcd (`encrypt-data.md:574-577`).
- **RBAC [G].** `get`, `list` and `watch` on Secrets all reveal their contents (`concepts/security/rbac-good-practices.md:95-98`).
- **Why Pod creation matters [G].** Permission to create workloads implicitly grants access to Secrets and to any ServiceAccount in the namespace. Namespace boundaries are weak, so enforce Baseline or Restricted Pod Security (`rbac-good-practices.md:102-120`). Privileged containers can read every Secret on their node (`secret.md:669-674`).

### 9. Storage reclaim policy

- **Existing PVs [G].** A dynamically provisioned PV takes the StorageClass `reclaimPolicy` when it is created; the default is `Delete` (`concepts/storage/storage-classes.md:128-135`; `reference/kubernetes-api/config-and-storage-resources/storage-class-v1.md:93-95`). Otherwise "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`).
- **[N]** The docs do not establish that changing a StorageClass updates existing PVs. Treat them as unchanged and patch each PV.
- **Delete vs Retain [G].**
  - `Delete` removes both the PV and the external storage asset.
  - `Retain` leaves a Released PV with its data in place, and manual cleanup is required (`persistent-volumes.md:187-210`).
- **StatefulSet deletion and scaling [G].** Deleting or scaling down a StatefulSet does not delete its PVCs by default (`tutorials/stateful-application/cassandra.md:241-242`). `persistentVolumeClaimRetentionPolicy` (whenDeleted/whenScaled, default Retain) applies only to StatefulSet deletion or scale-down, not to node-failure replacement. It needs the `StatefulSetAutoDeletePVC` feature gate (`concepts/workloads/controllers/statefulset.md:389-423`).
- **PVC deletion [G].** Deleting a PVC is what triggers the PV reclaim policy (`persistent-volumes.md:180-183`).
- **Recommendation [C].** Use `Retain` for the database data.

### 10. Prioritized rollout and validation checklist

1. Move Secrets out of Git, enable encryption at rest, rewrite existing Secrets, and tighten RBAC and Pod Security (Q8).
2. Confirm the CNI enforces NetworkPolicy. Then apply default-deny plus explicit allows, including DNS, and test both ends of every connection (Q7).
3. Set `maxUnavailable: 0`, `maxSurge: 1`, and confirm surge capacity. Keep the PDB and only drain through the Eviction API (Q1).
4. Add zone spread: `DoNotSchedule`, `minDomains: 3`, and labelled nodes (Q2).
5. Add a startup probe sized to measured startup time, a readiness probe, and a cheap liveness probe (Q3).
6. Add a preStop drain and set `terminationGracePeriodSeconds` above the longest request (Q4).
7. Set CPU requests on all containers and memory limit equal to request (Q5).
8. Tune the HPA with Q6's dampening in mind.
9. Patch the database PVs to `Retain` (Q9).

**Limits that still need application or cluster validation [N]:**
- That the longest real request fits inside the grace period, and how long load balancers take to stop sending traffic.
- That the cluster has spare capacity for surge Pods and for surviving a lost zone, given that the scheduler cannot see zones with zero nodes.
- That the CNI enforces policy and how it handles existing connections and NAT.
- Actual startup time and HPA reaction time under load.
- The database's own failover and connection behaviour, which these documents do not cover at all.