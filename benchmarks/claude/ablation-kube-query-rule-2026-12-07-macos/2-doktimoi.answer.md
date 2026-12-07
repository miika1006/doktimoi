# Decision memo: six-replica API Deployment (Kubernetes v1.32 docs)

**Verdict: do not approve as proposed.** Five items need changes before go-live: the rollout setting, the termination timing, Secret handling, network policy, and storage reclaim settings. In the answers below, **[G]** marks something the docs guarantee, **[C]** a configuration choice, **[P]** a prerequisite, and **[N]** something the docs do not establish. Paths are relative to the `docs/` folder.

### 1. Does the PDB hold five replicas?
- **Node failure: no.** PDBs cannot prevent involuntary disruptions like hardware failure, kernel panic or a network partition, though those disruptions still count against the budget [G] (`concepts/workloads/pods/disruptions.md:21-65`, `:92-131`). The docs say plainly that a budget "does not truly guarantee" that the set number of Pods stays up (`tasks/run-application/configure-pdb.md:148-176`).
- **Node drain: yes, but only for voluntary evictions.** `kubectl drain` uses the Eviction API and retries rejected evictions. With 6 replicas and minAvailable 5, it evicts one Pod at a time [G] (`disruptions.md:92-131`). This works only if the tools in use call the Eviction API rather than deleting Pods directly [P] (same lines). The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy, so a misbehaving Pod doesn't stall a drain [C] (`disruptions.md:133-145`).
- **Rolling update: no.** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). Availability during a rollout must stay between `replicas - maxUnavailable` and `replicas + maxSurge` (`concepts/workloads/controllers/deployment.md:327-332`). So maxUnavailable: 2 allows only **4** available Pods.
- **Recommendation [C]:** set `maxUnavailable: 0, maxSurge: 1`. This is valid because maxSurge cannot be 0 only when maxUnavailable is 0 (`deployment.md:1201-1206`). Consider using PDB `maxUnavailable: 1` instead of minAvailable, since it follows replica-count changes such as HPA scaling (`configure-pdb.md:148-176`). Pods still terminating are not counted as available, so expect extra resource use while they drain (`deployment.md:327-332`).

### 2. Spreading across zones
- `topologyKey` names a node label, and nodes with the same value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:95-130`).
- With `DoNotSchedule` (the default), `maxSkew` is the largest allowed gap between any domain and the global minimum. A Pod that would break it stays Pending (`:76-93`, `:262-333`).
- With `ScheduleAnyway`, the scheduler only prefers lower skew, and that preference is weighed together with other scoring (`:335-354`).
- **Recommendation [C]:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, which gives 2/2/2.
- **When a zone is unavailable:** under DoNotSchedule, replacement Pods may stay Pending. The scheduler only knows zones that currently have nodes, so a node group scaled to zero is invisible (`:605-630`). Constraints are also not re-enforced when Pods are removed (`:605-630`). Choosing between strict spread and capacity during a zone outage is a deliberate trade-off [C].

### 3. Probes for slow startup
- **Startup probe [C]:** set `failureThreshold × periodSeconds` to cover the worst-case startup time. If it never succeeds, the container is killed and handled by `restartPolicy` (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **When the other probes begin [G]:** liveness and readiness probes, including their `initialDelaySeconds`, don't start until the startup probe succeeds (`:1-41`, `:398-429`).
- **When traffic stops [G]:** a failed readiness probe sets Ready=false and the Pod is removed from Service load balancers, but the container keeps running (`:1-41`, `:398-429`).
- **When a container restarts [G]:** after `failureThreshold` consecutive liveness or startup failures (`:398-429`).
- Make liveness check only for unrecoverable states such as deadlock, and give it a higher failureThreshold than readiness (`:1-41`). Don't let it depend on the database [inference].

### 4. Termination order
1. The Pod is marked Terminating.
2. preStop runs, and **the grace-period clock is already running** when it starts. If preStop is still running when the grace period ends, the kubelet adds a one-off 2-second extension (`concepts/workloads/pods/pod-lifecycle.md:584-610`; `reference/kubernetes-api/workload-resources/pod-v1.md:992-1012`).
3. TERM is sent to PID 1 in each container (`pod-lifecycle.md:584-610`).
4. At the same time, the endpoints are marked terminating with `ready: false`, so load balancers stop sending regular traffic. `serving` shows actual readiness for draining (`:610-635`).
5. When the grace period expires, SIGKILL goes to any remaining processes (`:635-647`).

**Is 30 seconds enough? Not guaranteed.** 30 seconds is just the default [G]. If preStop needs longer, the docs say you must raise `terminationGracePeriodSeconds` (`:584-610`). Set it to at least the longest request time plus preStop time [C]. Whether your requests actually finish in time is **[N]**.

### 5. Resources and HPA
- **CPU limits** are enforced by throttling. **Memory limits** are enforced by reactive OOM kills under memory pressure [G] (`concepts/configuration/manage-resources-containers.md:27-67`).
- If only a limit is set, Kubernetes copies it into the request (same lines).
- HPA utilization is a percentage of the request. If a container has no request, utilization is undefined and **the HPA takes no action for that metric** (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **Recommendation [C]:** set a CPU request on every container, including sidecars, and a memory limit. Load-test any CPU limit, because throttling stretches long requests [inference].

### 6. HPA behaviour
- **Not-yet-ready Pods:** set aside when scaling on CPU (`horizontal-pod-autoscale.md:129-165`). They are judged using flags: `initial-readiness-delay` (default 30s) and `cpu-initialization-period` (default 5 min) (`:167-202`).
- **Missing metrics:** assumed to be 100% of target when scaling down and 0% when scaling up. Not-yet-ready Pods are counted as 0% when scaling up. If the result flips direction or falls within tolerance, nothing happens. The status still shows the unadjusted average (`:167-202`).
- **Scaling down:** default stabilization window of 300 seconds, using the highest recommendation from that window. **Scaling up:** no window, limited to 100% or 4 Pods per 15 seconds, whichever is larger (`:455-497`; `reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:90-170`).
- So actual scaling can differ from the raw ratio. Slow startup makes this dampening stronger.

### 7. Least-privilege networking
- By default Pods are non-isolated in both directions. A policy that selects a Pod and lists Ingress or Egress isolates it in that direction. Allowed connections are the union of all matching policies, which never conflict. Reply traffic is allowed implicitly (`concepts/services-networking/network-policies.md:51-81`).
- **Both ends must allow a connection:** egress at the source and ingress at the destination (same lines).
- **Recommendation [C]:** a namespace default-deny for both directions (`:214-270`), then explicit allows for Service clients → API port, API → database port (which needs ingress allowed on the database side too), and API → DNS.
- **DNS:** the network-policy page never mentions DNS (exact search found no "DNS" or "53" there). The DNS Service listens on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:158-201`), so the need for an explicit DNS allow is **inference**.
- **CNI support [P]:** a NetworkPolicy without a plugin that implements it has no effect (`network-policies.md:45-49`).

### 8. Secrets
Base64 in Git is not protection. Secrets are stored **unencrypted in etcd by default**. Anyone with API or etcd access can read them. Anyone who can create Pods, or indirectly create them (for example by creating a Deployment), can read every Secret in that namespace (`concepts/configuration/secret.md:1-53`). Required [C]: enable encryption at rest (`tasks/administer-cluster/encrypt-data.md:1-32`), least-privilege RBAC on Secrets *and* on Pod and workload creation, restrict which containers get each Secret, and consider an external store (`secret.md:1-53`). Removing plaintext from Git needs a separate tool, which these docs do not cover **[N]**.

### 9. Storage reclaim policy
- Dynamically provisioned PVs take the class's `reclaimPolicy` **when they are created**, and the default is Delete (`concepts/storage/storage-classes.md:126-135`).
- Existing PVs "must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`). Changing the StorageClass does not change existing PVs; this is **inference** from those lines.
- **Retain:** after the PVC is deleted, the PV is Released, and the data and storage asset stay until cleaned up by hand (`persistent-volumes.md:180-199`).
- **Delete:** removes both the PV and the external storage asset (`:201-210`).
- **PVC vs StatefulSet:** deleting or scaling down a StatefulSet does not delete its volumes. Deleting PVCs may delete them, depending on the reclaim policy (`tutorials/stateful-application/cassandra.md:239-263`). `persistentVolumeClaimRetentionPolicy` defaults to Retain, needs the `StatefulSetAutoDeletePVC` feature gate, and applies only when the StatefulSet is deleted or scaled down, not when a Pod is replaced after node failure (`concepts/workloads/controllers/statefulset.md:387-436`).
- **Recommendation:** use Retain for database data and patch existing PVs.

### 10. Prioritized rollout and validation checklist
1. Encrypt Secrets at rest, take plaintext out of Git, and tighten RBAC on Secrets and Pod creation (Q8).
2. Patch database PVs to Retain and set a Retain class (Q9).
3. Confirm the CNI enforces NetworkPolicy. Apply default-deny plus allows for clients, database and DNS. Test both ends of each path (Q7).
4. Set rollout to `maxUnavailable: 0, maxSurge: 1`. Use PDB `maxUnavailable: 1` with `AlwaysAllow` (Q1).
5. Add zone spread with maxSkew 1 and decide DoNotSchedule vs ScheduleAnyway (Q2).
6. Add startup, readiness and liveness probes sized to measured startup (Q3).
7. Add preStop and a grace period of at least longest request plus preStop (Q4).
8. Set CPU requests on all containers and a memory limit. Tune HPA behaviour (Q5–Q6).
9. Rehearse: a drain, a rollout, a zone loss, and an HPA scale-up.

**Limits the docs don't guarantee, which need testing [N]:**
- That the application finishes long requests and handles SIGTERM within the grace period (`pod-lifecycle.md:584-647`).
- That there is enough spare capacity in the remaining zones, and that the node autoscaler understands topology (`topology-spread-constraints.md:605-630`).
- That the provider's automated voluntary disruptions use the Eviction API (`disruptions.md:67-89`, `:92-131`).
- The real startup time and metric delay that drive probe thresholds and HPA dampening.
- How the database and its client behave during failover and reconnects. No source here covers this.