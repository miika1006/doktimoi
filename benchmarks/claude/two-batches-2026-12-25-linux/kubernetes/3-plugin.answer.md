# Decision memo: production design review for a 6-replica API on Kubernetes v1.32

**Verdict:** Don't approve the design as proposed. Several of its assumptions are not guarantees in the docs. The PDB does not hold the floor during node failures or Deployment rollouts. The Secrets handling is unsafe. Networking and storage need explicit configuration.

All citations are to `docs/`. Each claim is labelled: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs, **[I]** my inference.

---

### 1. Does the PDB (minAvailable: 5) guarantee five available replicas?

- **Node failure:** No. Hardware failure, a VM disappearing and a node partition are all "involuntary disruptions" (`concepts/workloads/pods/disruptions.md:26-34`). PDBs cannot prevent these, although they count against the budget (`disruptions.md:130-131`). **[G]**
- **Node drain:** Mostly yes. `kubectl drain` uses the Eviction API, which respects PDBs. With 6 replicas and minAvailable 5, eviction allows one Pod down at a time (`disruptions.md:94-131`). **[G]** If an involuntary loss has already used up the budget, the drain stalls. A zero-disruption budget means "the drain never completes" (`tasks/run-application/configure-pdb.md:157-161`). The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:133-145`). **[C]**
- **Rolling update:** No. Deployments "are not limited by PDBs when doing rolling upgrades", even though those Pods do count against the budget (`disruptions.md:133-136`). **[G]** With maxUnavailable: 2, the Deployment keeps only "replicas - maxUnavailable" = 4 Pods available (`concepts/workloads/controllers/deployment.md:1191-1199`, `:327-332`). That breaks the five-replica goal.
- **Recommendation:** use `maxUnavailable: 0` with `maxSurge: 1` (or 2). maxUnavailable may be 0 as long as maxSurge isn't 0 (`deployment.md:1191-1194`). **[C]** Surged Pods need spare cluster capacity, and terminating Pods keep using resources until their grace period ends (`deployment.md:327-332`). **[P]**

### 2. Spreading replicas across zones

- **Fields** (`concepts/scheduling-eviction/topology-spread-constraints.md:79-127`):
  - `topologyKey` is a node-label key. Nodes with the same value form one domain.
  - `maxSkew` (must be greater than 0) is the largest allowed difference between a domain's count and the global minimum.
  - `DoNotSchedule` (the default) refuses to place a Pod that would break the constraint. `ScheduleAnyway` places it anyway but prefers nodes that reduce skew. That preference is weighed together with other scoring factors (`:347-354`).
- **Recommendation:** zone key, `maxSkew: 1`, and a labelSelector that matches the Deployment's Pods. **[C]**
- **When a zone is unavailable:**
  - Under DoNotSchedule, replacement Pods may stay Pending instead of piling into the remaining zones. **[I]**
  - Under ScheduleAnyway they get placed, but unevenly. **[I]**
  - The scheduler learns about zones only from existing nodes. A node pool scaled to zero is not considered until it has a node (`:607-623`). **[G]**
  - Nothing rebalances Pods after removals or scale-down. The docs suggest a tool such as the Descheduler (`:607-611`). **[G]**
- **Suggestion:** use DoNotSchedule for steady state, and decide explicitly how you want zone-outage behaviour to work. **[C]**

### 3. Probes for slow startup

- **startupProbe:** while it is defined, all other probes are disabled until it succeeds. If it fails, the kubelet kills the container (`concepts/workloads/pods/pod-lifecycle.md:492-497`). Liveness and readiness delays start only after the startup probe succeeds (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:398-402`). **[G]** Size `failureThreshold × periodSeconds` to cover the worst-case startup time. **[C]**
- **readinessProbe:** when it fails, the Pod's IP is removed from Service endpoints, which is when traffic stops. Readiness defaults to Failure before the initial delay (`pod-lifecycle.md:486-490`). **[G]**
- **livenessProbe:** when it fails, the container is killed and restarted according to its restart policy (`pod-lifecycle.md:479-483`). **[G]** Keep liveness checks cheap and less sensitive than readiness so long requests don't trigger restarts. **[I]**

### 4. Termination order, and whether 30 seconds is enough

1. Deletion records the grace period. The default is 30 s (`pod-lifecycle.md:583-597`).
2. The grace-period countdown starts *before* preStop runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1701`). **[G]**
3. preStop runs. If it is still running when the grace period expires, there is a one-off 2-second extension (`pod-lifecycle.md:596-601`).
4. SIGTERM is sent to PID 1. Containers receive it in arbitrary order (`pod-lifecycle.md:603-610`).
5. When the grace period expires, remaining processes get SIGKILL (`pod-lifecycle.md:571-575`).
6. At the same time as step 1, the control plane evaluates removing the Pod from EndpointSlices (`pod-lifecycle.md:612-618`). Terminating endpoints show `ready=false`, so load balancers stop sending regular traffic. The `serving` condition can still report readiness (`pod-lifecycle.md:619-628`; `concepts/services-networking/endpoint-slices.md:102-117`).

**30 seconds is not guaranteed to finish requests.** It is a hard ceiling that includes preStop. Set `terminationGracePeriodSeconds` above "preStop delay + longest request". **[N/C]** Evictions honour the same setting (`disruptions.md:143-145`).

### 5. Resources and throttling

- Exceeding a CPU limit causes throttling, a hard limit enforced by the kernel. Exceeding a memory limit can cause an OOM kill, which happens reactively under memory pressure (`concepts/configuration/manage-resources-containers.md:36-61`). **[G]**
- Utilization-based HPA computes utilization from requests, so CPU requests "should be specified" (`tasks/run-application/horizontal-pod-autoscale.md:257-270`). **[P]**
- **Not established [N]:** the exact HPA behaviour when requests are missing (that page was not reached), and whether CPU limits are wise for latency-sensitive long requests. Load-test both.

### 6. HPA details

- Pods with missing metrics are set aside. They are then assumed to use 100% of the target when scaling down, and 0% when scaling up (`horizontal-pod-autoscale.md:160-161`, `:183-186`). **[G]**
- When scaling on CPU, Pods that are not yet ready are set aside and treated as 0% for scale-up. The defaults involved are a 30 s initial-readiness delay and a 5 min CPU-initialization period (`:163-181`, `:188-191`). **[G]**
- After this adjustment, the HPA does nothing if the ratio flips direction or falls within tolerance (`:193-198`). The reported status still shows the raw average (`:199-202`). **[G]**
- Default scale-down uses a 300 s stabilization window: the highest recommendation from the last 300 s wins (`reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:97-99`). **[G]**
- Slow startup therefore dampens and delays scale-up. **[I]**

### 7. Least-privilege networking

- **Isolation:** a Pod becomes isolated for ingress or egress only when some policy selects it with that `policyType`. Allowed traffic is then the additive union of the matching policies, and replies are implicitly allowed (`concepts/services-networking/network-policies.md:59-81`). **[G]**
- **Both ends:** a connection needs egress permission at the source *and* ingress permission at the destination (`:78-81`). **[G]**
- **Additive warning:** one allow-all policy cannot be narrowed by any other policy (`:246-252`). **[G]**
- **Plan:**
  1. Default-deny ingress and egress.
  2. Allow ingress from the clients and load balancer.
  3. Allow egress to the database port, plus a matching ingress rule on the database side.
  4. Allow egress for DNS.
- The docs I retrieved did not give a DNS rule example. The need to allow DNS follows from egress isolation. **[I/N]**
- **CNI:** policies have no effect without a network plugin that implements NetworkPolicy (`:47-49`). **[P]**

### 8. Secrets

- Base64 is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Committing it to Git exposes the values. **[I]**
- By default, Secrets are stored unencrypted in etcd. Anyone with API or etcd access can read them, and **anyone who can create Pods, or indirectly create a Deployment, in the namespace can read any Secret there** (`secret.md:35-40`). **[G]**
- Required steps (`secret.md:42-50`; `tasks/administer-cluster/securing-a-cluster.md:253-265`):
  - Enable encryption at rest. **[P]**
  - Apply least-privilege RBAC on Secrets *and* on Pod/workload creation.
  - Restrict Secret access to specific containers.
  - Consider an external secret store.
  - Encrypt etcd backups.

### 9. Storage reclaim policy

- Dynamically provisioned PVs inherit the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`). Otherwise "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). **[G]**
- So changing the StorageClass does not change existing PVs. You have to patch each one. **[I]**
- **Retain:** deleting the PVC leaves the PV "released" with its data still there; an administrator reclaims it manually (`persistent-volumes.md:187-199`).
- **Delete:** removes the PV object and the external storage asset (`:203-206`).
- **StatefulSet:** `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) applies only when the StatefulSet is deleted or scaled down, not to node-failure replacement. It needs the `StatefulSetAutoDeletePVC` feature gate (`concepts/workloads/controllers/statefulset.md:389-426`). **[P]**
- Deleting a PVC triggers the PV reclaim policy. Deleting or scaling down a StatefulSet only deletes PVCs if its retention policy says so. **[I]**
- **Recommendation:** use `Retain` for database volumes. **[C]**

### 10. Prioritized rollout and validation checklist

1. **Secrets:** remove them from Git and rotate them; enable encryption at rest; tighten RBAC for Secrets and Pod creation (Q8).
2. **Networking:** confirm the CNI enforces NetworkPolicy, then apply default-deny plus explicit allows for clients, the database (both ends) and DNS. Test that denied flows actually fail (Q7).
3. **Rollout:** set `maxUnavailable: 0` and `maxSurge ≥ 1`; keep the PDB with `AlwaysAllow`; reserve surge capacity (Q1).
4. **Probes:** add a startup probe sized to measured worst-case startup; make readiness gate traffic; keep liveness conservative (Q3).
5. **Termination:** add a preStop delay and set a grace period above preStop plus the longest request. Verify with in-flight requests during rollout and drain (Q4).
6. **Resources:** set CPU and memory requests; decide on limits based on load tests (Q5).
7. **Spreading:** zone spread with `maxSkew: 1`; choose the `whenUnsatisfiable` behaviour deliberately; rehearse losing a zone (Q2).
8. **Storage:** set the StorageClass to `Retain`, patch existing PVs, and document the reclamation steps (Q9).
9. **Autoscaling:** tune HPA bounds and behaviour; accept that 300 s scale-down stabilization is the default (Q6).

**Limits these docs do not guarantee and that still need validation:**
- How long the longest request actually takes, and whether the grace period covers it.
- Whether the remaining zones have the capacity and quota to absorb a lost zone, and whether five replicas actually survive a node or zone failure.
- How quickly endpoint removal propagates to the load balancer and clients relative to SIGTERM.
- Whether the CNI conforms on NetworkPolicy, including DNS.
- The real startup-time distribution compared with the probe thresholds.
- Whether the database tolerates connection churn during rollouts.
- Whether the storage driver supports the chosen reclaim behaviour.