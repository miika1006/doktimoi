# Decision memo: production readiness of the six-replica API (Kubernetes v1.32 docs)

**Recommendation: do not approve the design as proposed.** Several of its assumptions are not guaranteed by the documentation. Some are only configuration choices, and others depend on prerequisites in the cluster that nobody has checked yet. Each answer below is labelled with these tags:
- **[G]** the docs guarantee it
- **[C]** it is a configuration choice
- **[P]** it needs a prerequisite in place
- **[N]** the docs do not establish it
- **[Inference]** my own reasoning, not quoted from the docs

---

### 1. Does the PDB keep five replicas available?

No. Each of the three cases behaves differently.

- **Node failure:** this is an involuntary disruption (`concepts/workloads/pods/disruptions.md:23-36`). **[G]** A budget "does not truly guarantee" that the specified number of Pods stays up, and it "can only protect against voluntary evictions" (`tasks/run-application/configure-pdb.md:148-155`). **[Inference]** If zones are balanced at 2/2/2, losing one node can drop the Deployment to 4 or fewer replicas.
- **Node drain:** this is a voluntary disruption (`disruptions.md:47-49`), and the PDB does limit evictions here. **[Inference]** With 6 replicas and `minAvailable: 5`, only one eviction is allowed at a time, so drains are slow. If any replica is unhealthy, a drain can stall. The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy for this reason (`disruptions.md:138-141`). Evicted Pods still get their termination grace period (`disruptions.md:143-145`). Deleting Pods or Deployments directly bypasses PDBs (`disruptions.md:62-65`).
- **Rolling update:** **[G]** Deployments "are not limited by PDBs when doing rolling upgrades", even though Pods removed during the rollout count against the budget (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability can drop to 4 by design (`concepts/workloads/controllers/deployment.md:327-332`). That note also says terminating Pods are not counted as available, so the rollout temporarily uses more resources than `replicas + maxSurge`.

**Recommendation [C]:** set the rollout to `maxUnavailable: 0` with `maxSurge: 1` or `2` (`deployment.md:1185-1187`). For the PDB, use `maxUnavailable: 1` rather than `minAvailable`, because it adjusts automatically when the replica count changes (`configure-pdb.md:174-176`). This matters because the HPA will change the replica count.

### 2. Zone spreading

- **`topologyKey: topology.kubernetes.io/zone`** makes each zone one domain (`reference/kubernetes-api/workload-resources/pod-v1.md:226-228`; `concepts/scheduling-eviction/topology-spread-constraints.md:117-123`).
- **`maxSkew: 1`** caps the difference between any zone and the zone with the fewest matching Pods (the "global minimum") (`topology-spread-constraints.md:82-93`).
- **`DoNotSchedule`** is the default. It refuses to place a Pod that would break the constraint. **`ScheduleAnyway`** still places the Pod and only prefers lower skew, and that preference is weighed against other scheduling priorities (`topology-spread-constraints.md:124-126, 350-354`).
- **`minDomains`** works only with `DoNotSchedule` (`topology-spread-constraints.md:95-116`).

When a zone is unavailable, things get weaker:
- **[N]** The docs give no guarantee that the spread is kept or restored. "There's no guarantee that the constraints remain satisfied when Pods are removed" (`topology-spread-constraints.md:607-611`).
- Zones are discovered only from nodes that currently exist. A zone scaled to zero nodes is not considered at all (`topology-spread-constraints.md:614-623`).
- Nodes that are missing the topology label are skipped by the scheduler (`topology-spread-constraints.md:478-490`).

**[Inference]** With `DoNotSchedule`, `maxSkew: 1` and `minDomains: 3`, replacement Pods may stay Pending while a zone is down. With `ScheduleAnyway`, availability comes first and the spread may become uneven. Pick one deliberately.

### 3. Probes for slow startup

- **startupProbe:** give it a `failureThreshold × periodSeconds` that covers the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`). **[G]** While it runs, all other probes are disabled. If it fails, the kubelet kills the container (`concepts/workloads/pods/pod-lifecycle.md:476-500`).
- **readinessProbe:** when it fails, the Pod's IP is removed from the Service endpoints, which stops traffic but does not restart the container (`pod-lifecycle.md:486-491`; `configure-liveness-readiness-startup-probes.md:23-29`).
- **livenessProbe:** when it fails, the container is killed and restarted according to its restart policy (`pod-lifecycle.md:480-484`). It takes over once the startup probe has succeeded (`configure-liveness-readiness-startup-probes.md:341-347`).
- **[C]** The liveness probe should have a higher `failureThreshold` than readiness, so the Pod is marked not-ready before it is hard-killed (`configure-liveness-readiness-startup-probes.md:19-21`). It should detect only unrecoverable failures, such as a deadlock (`:37-41`).
- **[Inference]** Do not make liveness depend on the database. If you do, a database outage restarts every replica.

### 4. Termination order

The documented sequence is:
1. The Pod is marked Terminating, and **[G]** the grace-period countdown starts *before* `preStop` runs (`pod-v1.md:1701`; `pod-lifecycle.md:585-590`).
2. `preStop` runs. The default grace period is 30 seconds. If `preStop` overruns, the kubelet allows one extra 2 seconds (`pod-lifecycle.md:591-601`).
3. TERM is sent to process 1 in each container, in an arbitrary order (`pod-lifecycle.md:603-610`).
4. At the same time, the control plane evaluates removing the Pod from EndpointSlices. Terminating endpoints report `ready=false`, while the `serving` condition can still show actual readiness (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:102-117`).
5. When the grace period expires, `SIGKILL` is sent to anything still running (`pod-lifecycle.md:636-640`).

**Is 30 seconds enough? No — nothing guarantees it [N].** The `preStop` time comes out of the same 30 seconds. If a hook needs longer, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:598-601`). **[C]** Set the grace period above the longest request duration plus the `preStop` delay, and measure both.

### 5. Resources

- **CPU limits** are enforced by throttling. **Memory limits** are enforced by OOM kills, reactively, when the kernel detects memory pressure (`concepts/configuration/manage-resources-containers.md:36-55`).
- HPA utilization is computed as a percentage of the container's **request**. If any container lacks the relevant request, "CPU utilization for the Pod will not be defined and the autoscaler will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **[C]** Set CPU requests on every container, including sidecars.
- **[Inference]** Tight CPU limits may slow down startup and long requests. Validate this under load.

### 6. HPA behaviour

- **[P]** Resource metrics usually come from Metrics Server, which has to be installed separately (`horizontal-pod-autoscale.md:113-118`; `horizontal-pod-autoscale-walkthrough.md:42-48`).
- Pods that are not yet ready, or whose metric sample predates readiness, are set aside. The readiness delay defaults to 30 s and the CPU initialization period to 5 min (`horizontal-pod-autoscale.md:163-178`).
- Missing metrics are counted as 100% of target for a scale-down and 0% for a scale-up. If the adjusted ratio reverses direction or falls within tolerance, no action is taken. The HPA status still reports the *unadjusted* average (`horizontal-pod-autoscale.md:183-202`).
- The default scale-down stabilization window is 300 s. Scale-up has no window and is capped at 4 Pods or 100% per 15 s (`horizontal-pod-autoscale.md:457-486`).
- So actual scaling can differ from the raw ratio. **[Inference]** Because startup is slow, new replicas count as not-ready for a while, which dampens the scale-up further.

### 7. Least-privilege networking

- Pods are not isolated by default. A Pod becomes isolated for a direction only when some policy selecting it lists that direction in `policyTypes`. Policies combine additively (`concepts/services-networking/network-policies.md:53-65`).
- **Both ends must allow a connection:** egress on the source and ingress on the destination (`network-policies.md:79-81`).
- Start with default-deny policies for egress and for ingress (`network-policies.md:236-242`), then add allow rules: Service clients → API, API → database, and API → DNS.
- **[Inference]** DNS has to be allowed explicitly once egress is denied. The DNS docs show `kube-dns` on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:160-171`). I found no NetworkPolicy text in the docs that addresses DNS directly.
- `ipBlock` behaviour under SNAT varies by plugin (`network-policies.md:192-203`).
- **[P]** A NetworkPolicy "will have no effect" without a network plugin that supports it (`network-policies.md:47-49`).

### 8. Secrets

- **Base64 is not protection.** It is "obscured but not secret" (`concepts/configuration/secret.md:305-307`).
- Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, as can anyone allowed to create a Pod, or a Deployment, in the namespace (`secret.md:35-41`).
- **Required steps:**
  - Enable encryption at rest (`secret.md:44`; `tasks/administer-cluster/securing-a-cluster.md:258-262`).
  - Grant least-privilege RBAC. `get`, `list` and `watch` all reveal Secret data (`reference/access-authn-authz/authorization.md:93-96`; `concepts/security/rbac-good-practices.md:95-98`).
  - Restrict who can create workloads. That permission implicitly grants access to Secrets and to service-account permissions (`rbac-good-practices.md:102-120`).
  - Consider an external secret store (`secret.md:42-48`).
- **[Inference]** Storing base64 Secrets in Git exposes them to everyone with repository access. Remove them from Git and rotate them.

### 9. Storage reclaim policy

- Dynamically provisioned PVs take the StorageClass `reclaimPolicy` "specified" at creation, and the default is `Delete` (`concepts/storage/storage-classes.md:128-135`).
- Otherwise "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`).
- **[Inference]** Changing the StorageClass therefore does not change PVs that already exist. Patch each existing PV.
- **Retain:** after the PVC is deleted, the PV is "released" and its data stays; cleanup is manual (`persistent-volumes.md:186-200`).
- **Delete:** removes both the PV and the external storage asset (`persistent-volumes.md:203-206`).
- **StatefulSets:** deleting or scaling down a StatefulSet does *not* delete its volumes by default (`concepts/workloads/controllers/statefulset.md:53-55`). Its PVC retention policy defaults to `Retain` for both `whenDeleted` and `whenScaled` (`statefulset.md:391-423`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:137-143`).
- Deleting a PVC directly is what triggers the PV's reclaim policy.

### 10. Prioritized checklist

1. Encrypt Secrets at rest, remove them from Git and rotate them, and tighten RBAC and workload-creation rights (Q8).
2. Set `Retain` on the database PVs by patching existing PVs, and confirm the backup path (Q9).
3. Confirm the CNI enforces NetworkPolicy, then apply default-deny plus allow rules (clients, database, DNS), and test both directions (Q7).
4. Change the rollout to `maxSurge: 1`/`maxUnavailable: 0` and the PDB to `maxUnavailable: 1` with `AlwaysAllow`, then rehearse a node drain (Q1).
5. Add zone spread constraints, choose `DoNotSchedule` or `ScheduleAnyway` deliberately, and verify node labels (Q2).
6. Add startup, readiness and liveness probes, sized from measured startup time (Q3).
7. Set the grace period above the measured longest request plus the `preStop` delay (Q4).
8. Set CPU requests on all containers, confirm Metrics Server is running, and load-test HPA behaviour (Q5–6).

**Limits that still need application or cluster validation:**
- **Availability during involuntary failures, including a whole zone going down:** the PDB does not cover these (`configure-pdb.md:148-155`).
- **Whether real requests finish within the grace period:** nothing guarantees it (`pod-lifecycle.md:591-601, 636-640`).
- **Whether the CNI actually enforces policy and how it handles SNAT** (`network-policies.md:47-49, 196-199`).
- **Whether the spread recovers after a zone loss or scale-down** (`topology-spread-constraints.md:607-623`).
- **Actual HPA responsiveness for a slow-starting app** (`horizontal-pod-autoscale.md:163-202`).
- **Database failover and data durability:** the reviewed docs do not cover these.