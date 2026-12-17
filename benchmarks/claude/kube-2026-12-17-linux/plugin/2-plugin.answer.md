# Decision memo: production review of the API Deployment design (Kubernetes v1.32 docs)

**Paths below are relative to `/tmp/doktimoi-bench-2-plugin-UkOwLt/docs/`.** Each point is tagged as **[Guarantee]** (the docs say this happens), **[Config]** (a choice we make), **[Prereq]** (something that must already be in place) or **[Not established]** (the docs don't settle it). Points I reasoned out myself are marked *inference* and have no citation.

**Verdict:** Do not approve as proposed. Two settings work against each other: `minAvailable: 5` and `maxUnavailable: 2`. Three items are unsafe: Secrets in Git, default-allow networking, and the storage reclaim default. The 30-second grace period has not been checked against how long requests actually take.

---

### 1. Does the PDB keep five replicas available?

- **Node failure: no.** Hardware faults, VM loss, kernel panics, network partitions and node-pressure eviction are *involuntary* disruptions (`concepts/workloads/pods/disruptions.md:23-38`). A PDB "can only protect against voluntary evictions" and "does not truly guarantee" the count (`tasks/run-application/configure-pdb.md:148-155`). **[Not established]**
- **Node drain: yes, within limits.** `kubectl drain` goes through the Eviction API, which respects PDBs. Rejected evictions are retried until they succeed or a timeout is reached (`concepts/workloads/pods/disruptions.md:108-121`). **[Guarantee]**, but only for tools that use eviction. Deleting Pods or Deployments directly bypasses PDBs (`disruptions.md:61-64`).
- **Deployment rolling update: no.** Workload resources "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With 6 replicas, `maxUnavailable: 2` allows availability to drop to 4 (`concepts/workloads/controllers/deployment.md:1191-1199`). That breaks the stated intent of keeping 5.
- **Recommendation [Config]:** set `maxUnavailable: 0` and `maxSurge: 1`. `maxUnavailable` cannot be 0 when `maxSurge` is also 0, and `maxSurge` percentages round up (`reference/kubernetes-api/workload-resources/deployment-v1.md:101-108`). Keep `minAvailable: 5`. Be aware that this allows only one eviction at a time. If `minAvailable` equalled the replica count, drains would never finish (`configure-pdb.md:157-161`). *Inference:* if the HPA's minimum is 6 or less, a PDB of 5 can block drains whenever the Deployment runs at or below 5 replicas.

### 2. Spreading replicas across zones

- `topologyKey` is a node label key. Nodes with the same value form one domain, and the scheduler tries to balance Pods across domains (`concepts/scheduling-eviction/topology-spread-constraints.md:118-123`).
- With `DoNotSchedule` (the default), `maxSkew` is the largest allowed difference from the global minimum (`:86-91`). `DoNotSchedule` leaves a Pod unscheduled if placing it would break the constraint. `ScheduleAnyway` schedules it anyway, preferring nodes that reduce skew (`:124-126`).
- **[Config]:** use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`, which gives 2/2/2 across three zones. Use `DoNotSchedule` when strict balance matters more than getting Pods scheduled. Use `ScheduleAnyway` when capacity matters more. `minDomains` only works with `DoNotSchedule` (`:95-117`).
- **Zone loss [Not established]:** the spread is not guaranteed to hold after Pods are removed (`:607-611`). The scheduler only learns about zones from existing nodes, so a zone with no nodes is ignored (`:615-623`). *Inference:* with `DoNotSchedule`, replacement Pods can stay Pending while a zone is degraded. Test this behaviour.

### 3. Probes for slow startup

- **Startup probe:** while it is configured, all other probes are disabled until it succeeds. If it fails, the container is killed and restarted according to its restart policy (`concepts/workloads/pods/pod-lifecycle.md:476-500`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35`).
- **Readiness probe:** a failure removes the Pod's IP from the Service endpoints. This is when traffic stops; the container is not restarted.
- **Liveness probe:** a failure kills the container. This is when a restart happens.
- Liveness and readiness delays only start counting after the startup probe succeeds (`configure-liveness-readiness-startup-probes.md:398-402`).
- **[Config]:** size `failureThreshold × periodSeconds` to cover the worst-case startup time (the docs' example is 30×10s, `:322-340`). A useful pattern is to give liveness a higher `failureThreshold` than readiness, so a Pod is marked not-ready before it is killed (`:19-21`).

### 4. Termination order and the 30-second budget

1. The Pod is marked Terminating, and the kubelet runs `preStop` if one is defined. The default grace period is 30 seconds, and `preStop` runs inside that same clock. If `preStop` is still running when the period ends, the kubelet adds one 2-second extension (`pod-lifecycle.md:584-602`).
2. SIGTERM is then sent to PID 1 in each container, in no guaranteed order (`:604-610`; `:572`).
3. At the same time, the control plane starts removing the Pod from EndpointSlices. Terminating endpoints stay listed with `ready=false`, so load balancers stop sending regular traffic. A separate `serving` condition reports whether the Pod can still finish draining (`:612-632`; `concepts/services-networking/endpoint-slices.md:102-117`).
4. When the grace period runs out, SIGKILL goes to any remaining processes (`pod-lifecycle.md:636-645`).

**Is 30 seconds enough? Not guaranteed.** Requests that run past the grace period are killed. Measure the longest request time (p99.9), plus `preStop` time, and set `terminationGracePeriodSeconds` above that. **[Config]**

### 5. CPU and memory resources

- **CPU limit:** enforced by throttling. It is a hard cap.
- **Memory limit:** enforced *reactively* by OOM kills, and only when the kernel detects memory pressure (`concepts/configuration/manage-resources-containers.md:43-54`).
- **Effect on autoscaling:** if any container in a Pod has no CPU request, CPU utilization for that Pod is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`).
- **[Prereq]:** set CPU requests on every container, including sidecars. *Inference:* a tight CPU limit can make slow startup even slower.

### 6. How the HPA behaves

- **Missing metrics:** assumed to be 100% of target when scaling down and 0% when scaling up.
- **Not-yet-ready Pods:** treated as 0% when scaling up.
- If the recalculated ratio reverses direction or falls within tolerance, the HPA does nothing (`horizontal-pod-autoscale.md:183-197`).
- **Readiness windows:** CPU readings are set aside during a 30-second initial-readiness delay and a 5-minute CPU-initialization period (`:167-178`). *Inference:* this matters for a slow-starting app.
- **Scale-down stabilization** defaults to 300 seconds. It uses the highest desired replica count from that window, which works like a rolling maximum. Scale-up has no stabilization window by default (`:435-453`, `:457-486`).
- The HPA status shows the original utilization figure, not the adjusted one (`:199-202`). That is why actual scaling can differ from the raw ratio.

### 7. Least-privilege networking

- Pods are non-isolated by default. A policy whose `policyTypes` includes Egress (or Ingress) isolates the Pods it selects in that direction. Allow rules from multiple policies add together, and reply traffic is allowed implicitly (`concepts/services-networking/network-policies.md:59-65`).
- **Both ends must allow a connection:** egress from the source Pod and ingress at the destination Pod (`:79-81`).
- **[Config]:** apply a namespace-wide default deny for both directions (`:256-262`). Then add explicit allows: ingress from the Service's clients, egress to the database, and egress to DNS.
- **[Not established]:** I found no DNS-specific guidance in the docs. That DNS needs an egress allow is *inference* from egress isolation.
- **[Prereq]:** without a network plugin that implements NetworkPolicy, policies have no effect (`:47-49`). Only TCP, UDP and SCTP are guaranteed; ICMP behaviour is undefined (`:266-279`). `ipBlock` handling around NAT varies by plugin (`:192-199`).

### 8. Secrets

- **Base64 is not protection.** Secrets are stored unencrypted in etcd by default, and anyone with API access or etcd access can read them (`concepts/configuration/secret.md:35-38`).
- **Creating Pods is enough to read Secrets.** Anyone allowed to create Pods in a namespace can read every Secret there, including indirectly by creating a Deployment (`:38-41`).
- **Required steps:** encryption at rest, least-privilege RBAC, restricting Secret access to specific containers, and considering external stores (`:43-48`).
- Encryption at rest is optional and must be enabled; etcd backups should also be encrypted (`tasks/administer-cluster/securing-a-cluster.md:253-265`).
- **Recommendation:** remove the Secrets from Git and use an external secret store or encrypted delivery. Restrict both `secrets` access and Pod/Deployment creation rights. **[Config]**

### 9. Storage reclaim policy

- **Changing a StorageClass does not change existing PVs.** Dynamically provisioned PVs take the class's reclaim policy when they are created; the default is `Delete`. After that, "the PV must be edited or patched" individually (`concepts/storage/persistent-volumes.md:203-210`; `concepts/storage/storage-classes.md:128-135`).
- **Delete:** removes both the PV and the underlying storage asset.
- **Retain:** keeps a "released" PV. Reclaiming it is a manual process: delete the PV, clean the data, then delete the asset (`persistent-volumes.md:187-199`).
- **Deleting a PVC** releases the PV, and the reclaim policy then decides what happens.
- **StatefulSet deletion or scale-down** leaves PVCs alone by default (`Retain`). Setting `whenDeleted` or `whenScaled` to `Delete` removes them (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-145`; `tutorials/stateful-application/basic-stateful-set.md:564-568`). The concept page says this needs the `StatefulSetAutoDeletePVC` feature gate (`concepts/workloads/controllers/statefulset.md:391-398`). Confirm whether that applies to this cluster.
- **Recommendation:** use `Retain` for database volumes, and patch any PVs that already exist.

### 10. Prioritized rollout and validation checklist

1. Remove Secrets from Git, enable encryption at rest, and tighten RBAC on Secrets and Pod creation (Q8).
2. Set storage to `Retain` and patch existing PVs; review the StatefulSet PVC retention policy (Q9).
3. Set the rollout to `maxSurge: 1`, `maxUnavailable: 0`; keep the PDB at `minAvailable: 5` and check it against the HPA minimum (Q1).
4. Add startup, readiness and liveness probes sized to measured startup time (Q3).
5. Size `terminationGracePeriodSeconds` and `preStop` from measured request duration, and confirm clients respect `ready=false` (Q4).
6. Set CPU requests on every container, decide on CPU limits, and set memory limits (Q5–6).
7. Add zone spread constraints and choose a `whenUnsatisfiable` policy (Q2).
8. Verify the CNI supports NetworkPolicy, then roll out default-deny with explicit allows (Q7).
9. Run drills: a node drain, a zone cordon, and a rollout under load.

**Limits that still need application or cluster validation (not guaranteed by the docs):**

- **(a)** Availability during node or zone failure: a PDB doesn't cover this (Q1).
- **(b)** Whether 30 seconds or any chosen grace period completes in-flight requests (Q4).
- **(c)** Whether the CNI enforces NetworkPolicy, including DNS and NAT behaviour (Q7).
- **(d)** Zone-spread behaviour in an autoscaled node pool, and rebalancing after a zone is lost (Q2).
- **(e)** HPA responsiveness given readiness windows and stabilization, which needs load testing (Q6).
- **(f)** Feature-gate status for PVC retention, and the database's own failover behaviour (Q9). The docs don't address the database at all.