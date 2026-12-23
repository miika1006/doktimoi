# Decision memo: production design review for the six-replica API

**Scope.** All paths are relative to `docs/`. Each claim is tagged as a **Guarantee** (the docs say Kubernetes behaves this way), a **Config** (our choice), a **Prereq** (something the cluster must provide), or **Not established** (the docs don't settle it).

**Verdict.** Don't approve the design as written. The PDB, the rollout settings, the 30-second grace period, default-allow networking and Secrets in Git all conflict with the stated goals.

---

### 1. Does the PDB guarantee five available replicas?

No, in none of the three cases.

- **Node failure.** **Guarantee:** a PDB cannot prevent involuntary disruptions, though they do count against the budget (`concepts/workloads/pods/disruptions.md:131-132`). If a node holding two replicas fails, only four remain.
- **Node drain.** A drain is a voluntary disruption (`disruptions.md:50-51`). The Eviction API refuses any eviction that would break the budget (`disruptions.md:120-122`, example at `:196-212`). With minAvailable 5 of 6, only one Pod can be evicted at a time. A drain blocks until the replacement Pod becomes available, and with slow startup that can take a long time. If minAvailable ever equals the replica count, the drain never completes (`tasks/run-application/configure-pdb.md:157-162`). By default a drain also waits for unhealthy Pods to become healthy; the docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:138-141`).
- **Rolling update.** **Guarantee:** Deployments are not limited by PDBs during rolling updates. Pods removed by the update count against the budget, but update failures are handled by the Deployment's own settings (`disruptions.md:134-137`). With maxUnavailable 2, availability can drop to four.

**Recommendation (Config).** Use `maxUnavailable: 0` with `maxSurge: 1`, or `maxUnavailable: 1` if four running Pods plus capacity margin is acceptable. maxSurge cannot be 0 when maxUnavailable is 0 (`reference/kubernetes-api/workload-resources/deployment-v1.md:101`; strategy fields at `concepts/workloads/controllers/deployment.md:1183-1187`). Keep minAvailable 5, or use maxUnavailable 1 in the PDB, since the two are mutually exclusive (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:63-65`).

### 2. Spreading replicas across zones

- **maxSkew** limits how uneven the spread can be. With `DoNotSchedule`, it is the largest allowed difference between a zone's matching Pods and the global minimum (`reference/kubernetes-api/workload-resources/pod-v1.md:222`; `concepts/scheduling-eviction/topology-spread-constraints.md:82-84`).
- **topologyKey** is a node label. Nodes with the same label value form one domain (`topology-spread-constraints.md:117-122`).
- **DoNotSchedule** (the default) leaves a Pod unscheduled if placing it would violate the constraint. **ScheduleAnyway** schedules it anyway but prefers placements that reduce skew (`:124-126`).
- **Built-in default.** Without explicit constraints, the zone default is maxSkew 5 with ScheduleAnyway (`:532-547`). That is far too loose for six replicas.

**Config.** Set `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1` and `DoNotSchedule` (optionally `minDomains: 3`, which only works with DoNotSchedule, `:108-116`), plus a hostname constraint using ScheduleAnyway.

**Losing a zone.** The scheduler never makes the spread *more* imbalanced, but the cluster can stay imbalanced (`pod-v1.md:233`). Constraints are not re-checked when Pods are removed (`:607-611`). Domains are discovered from existing nodes, so a zone scaled to zero nodes is invisible to the scheduler (`:614-619`). **Not established:** whether replacement Pods for a lost zone stay Pending or land in the surviving zones under DoNotSchedule depends on node state. This must be tested.

### 3. Probes for slow startup

- **Startup probe.** Until it succeeds, liveness and readiness probes are disabled. If it fails, the container is killed and restarted under its restart policy (`concepts/workloads/pods/pod-lifecycle.md:492-497`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35`). Size `failureThreshold × periodSeconds` to cover the worst-case startup time (`…probes.md:311-340`).
- **Readiness probe.** When it fails, the Pod is removed from Service endpoints, which is when traffic stops. Readiness counts as failed before the initial delay (`pod-lifecycle.md:485-490`).
- **Liveness probe.** When it fails, the container is restarted (`pod-lifecycle.md:479-483`).

**Config.** Use a dependency-light liveness endpoint. Don't make liveness depend on the database: a database outage would then restart every replica. That last point is an inference, not a documented statement.

### 4. Termination order

- If a preStop hook exists, it runs first. The grace period (default 30 seconds) covers the hook. If the hook overruns, the kubelet grants one extra 2 seconds; a longer hook needs a larger `terminationGracePeriodSeconds` (`pod-lifecycle.md:590-601`).
- Next, TERM is sent to process 1 in each container, in arbitrary order (`:603-611`).
- At the same time, the control plane starts removing the Pod from EndpointSlices. Terminating endpoints get `ready=false` but may still report `serving` (`:613-635`; `concepts/services-networking/endpoint-slices.md:119-124`).
- When the grace period expires, SIGKILL is sent to anything still running (`pod-lifecycle.md:637-640`).

**Is 30 seconds enough?** Not guaranteed. The window is fixed, and long requests that outlast it are killed. **Config:** set the grace period to at least the longest request time plus the preStop time, and make the app stop accepting new work on SIGTERM.

### 5. Resources

- **CPU limits** are enforced by throttling; a container cannot exceed them (`concepts/configuration/manage-resources-containers.md:43-46`).
- **Memory limits** are enforced by OOM kills, reactively and only under memory pressure (`:48-53`).
- **No memory limit** means the container can use all of the node's memory and is more likely to be OOM-killed (`tasks/configure-pod-container/assign-memory-resource.md:304-309`).
- **HPA and CPU requests.** If any container lacks a CPU request, the Pod's CPU utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-101`). Utilization is a percentage of the requested CPU (`reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v1.md:92`).

**Config.** Set CPU requests on every container, including sidecars, and set memory requests and limits.

### 6. HPA behaviour

- **Missing metrics.** Pods without metrics are set aside at first. The HPA then recomputes conservatively, treating them as 100% of target on scale-down and 0% on scale-up (`horizontal-pod-autoscale.md:160-161`, `:183-186`).
- **Not-yet-ready Pods.** For CPU, these are set aside too, controlled by a 30-second readiness delay and a 5-minute CPU initialization period (`:163-178`). On scale-up they are assumed to use 0% (`:188-191`).
- **Why scaling differs from the raw ratio.** If the recomputed ratio reverses direction or falls within tolerance, the HPA does nothing, while status still reports the raw value (`:193-202`).
- **Default stabilization.** Scale-down uses a 300-second window. Scale-up has no window and can add up to 4 Pods or 100% per 15 seconds (`:461-486`).

With slow startup, expect scale-up to lag behind load.

### 7. Least-privilege networking

- **Prereq:** policies only work if the network plugin enforces them. A policy without a supporting plugin has no effect (`concepts/services-networking/network-policies.md:45-49`). Support for `endPort` also depends on the plugin (`:301-307`).
- **Isolation per direction.** A Pod becomes isolated for ingress or egress once a policy selecting it covers that direction. Policies are additive: the allowed traffic is the union of matching policies, and order doesn't matter (`:73-77`).
- **Both ends must allow.** The client's egress and the server's ingress must both permit a connection (`:79-81`).
- **Exceptions.** A Pod can always reach itself, and traffic to and from its own node is always allowed (`:27-36`).

**Config.** Start from default-deny for both ingress and egress (`:254-262`; egress-only variant `:234-242`). Then allow:
- ingress from the ingress controller or clients on the API port;
- egress to the database Pods or CIDR;
- ingress on the database side from the API;
- egress to cluster DNS (`kube-dns` on port 53 over UDP and TCP, `tutorials/services/connect-applications-service.md:221-232`).

### 8. Secrets

Base64 is encoding, not protection. Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and anyone who can create Pods, or Deployments, in a namespace can read every Secret in it (`concepts/configuration/secret.md:35-40`).

Required steps: enable encryption at rest, apply least-privilege RBAC, restrict which containers get the Secret, and consider an external secret store (`secret.md:42-48`). Permission to create workloads also grants access to Secrets, PersistentVolumes and any ServiceAccount in the namespace (`concepts/security/rbac-good-practices.md:100-108`).

Existing data stays unencrypted until it is next written (`tasks/administer-cluster/encrypt-data.md:139-143`). **Config:** remove plaintext Secret manifests from Git.

### 9. Reclaim policy

- **New PVs only.** Dynamically provisioned PVs take the reclaim policy of their StorageClass, which defaults to Delete (`concepts/storage/storage-classes.md:126-132`). To change an existing PV, you must edit or patch the PV itself (`concepts/storage/persistent-volumes.md:201-209`). **Inference:** changing the class's policy only affects PVs created afterwards; the docs don't state this directly.
- **Delete** removes both the PV object and the backing storage asset (`persistent-volumes.md:203-205`).
- **Retain** keeps the PV in a Released state after the PVC is deleted, and an administrator must reclaim it manually (`:185-199`).
- **StatefulSet deletion or scale-down** does not delete its volumes by default, but deleting the PVCs can delete the volumes, depending on the reclaim policy (`tutorials/stateful-application/cassandra.md:239-247`).
- **PVC retention policy** (`whenDeleted` / `whenScaled`, default Retain) applies only to StatefulSet deletion or scale-down, not to Pod replacement after node failure (`concepts/workloads/controllers/statefulset.md:400-424`).

**Config:** use Retain for database volumes.

### 10. Prioritized checklist

1. Encrypt Secrets at rest, purge them from Git, and tighten RBAC, including who can create Pods (Q8).
2. Confirm the CNI enforces NetworkPolicy. Apply default-deny plus explicit API, database and DNS rules, and test both directions (Q7).
3. Set Retain on database StorageClasses, patch existing PVs, and set the StatefulSet PVC retention policy (Q9).
4. Add startup, readiness and liveness probes sized from measured startup time (Q3).
5. Set the grace period above the longest request plus preStop time, and handle SIGTERM in the app (Q4).
6. Switch the rollout to maxSurge 1 / maxUnavailable 0, and keep the PDB at five Pods or one unavailable (Q1).
7. Spread across zones with maxSkew 1 and DoNotSchedule, and verify node capacity in each zone (Q2).
8. Set CPU and memory requests and limits on every container, then tune HPA behaviour (Q5–6).
9. Run tests for a node drain, a node kill, a full zone outage, a rollout under load, and HPA scale-up during startup.

**Limits these docs don't guarantee, which need validation:**
- **Request completion within the grace period.** This depends on how the app shuts down and on how quickly load balancers react to EndpointSlice changes.
- **Capacity for five replicas during a zone loss.** This depends on node capacity and the autoscaler; topology constraints don't rebalance Pods (`topology-spread-constraints.md:607-619`).
- **NetworkPolicy and `endPort` enforcement.** These depend on the CNI plugin.
- **Database behaviour.** Failover, connection limits during surges, and backups are outside what these docs cover.
- **The HPA target value and reaction time.** These need load testing.