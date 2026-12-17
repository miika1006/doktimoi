# Decision memo: production review of the API Deployment (Kubernetes v1.32 docs)

**Verdict: not approved as proposed.** The PDB and rollout settings conflict with each other. Termination, Secrets and storage each have defaults that are unsafe here. Networking and autoscaling depend on prerequisites that nobody has verified yet. All paths below are relative to `docs/`.

Labels used: **[G]** documented guarantee or behavior · **[C]** configuration choice · **[P]** prerequisite · **[N]** not established by these docs.

---

### 1. Does `minAvailable: 5` guarantee five replicas?

No, not in any of the three cases.

- **Node failure** is an involuntary disruption. **[G]** A PDB cannot prevent it, but the lost Pods still count against the budget (`concepts/workloads/pods/disruptions.md:130-131`). If a node holding two replicas fails, only four remain.
- **Node drain** goes through the Eviction API. **[G]** With six desired replicas and `minAvailable: 5`, evictions are allowed only while five or more *healthy* Pods would remain. That means one eviction at a time (`tasks/run-application/configure-pdb.md:131-132`; `disruptions.md:117-121`). Drains retry until they succeed or time out (`disruptions.md:111-116`). **[G]** Under the default `IfHealthyBudget` policy, a drain waits for unhealthy Pods to become healthy. The docs recommend `AlwaysAllow` instead (`disruptions.md:138-141`; `configure-pdb.md:242-271`). **[N]** The PDB only binds tools that call the Eviction API; anything that deletes Pods directly bypasses it (`disruptions.md:107-109`).
- **Rolling update.** **[G]** Rollouts count against the budget, but a Deployment is *not limited* by the PDB (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability can drop to 4 of 6 (`concepts/workloads/controllers/deployment.md:1191-1201`). That directly contradicts the intent of `minAvailable: 5`.

**Recommendation [C]:** use `maxUnavailable: 0` and `maxSurge: 1`. The two fields cannot both be 0 (`deployment.md:1194,1203-1206`). Also set `minReadySeconds` so a new Pod must stay ready for a while before it counts as available (`deployment.md:1325-1328`). **[P]** Each surge Pod needs spare capacity. Consider a PDB with `maxUnavailable: 1`, which keeps working as the replica count changes (`configure-pdb.md:78`).

### 2. Spreading replicas across zones

- **[G]** `topologyKey` names a node label. Nodes that share the same value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`).
- **[G]** With `DoNotSchedule`, `maxSkew` is the largest allowed gap between any domain's Pod count and the global minimum. With `ScheduleAnyway`, skew only affects scoring (`:82-93`). `DoNotSchedule` is the default and leaves a Pod unscheduled if the constraint can't be met. `ScheduleAnyway` places the Pod anyway and just prefers lower skew (`:124-126`).

**Recommendation [C]:** `topology.kubernetes.io/zone`, `maxSkew: 1`, which gives 2/2/2 across the three zones. Add a hostname constraint with `ScheduleAnyway`.

**When a zone is unavailable:**
- **[G]** The scheduler learns about domains only from existing nodes. A zone with no nodes is simply not counted (`:614-619`).
- **[G]** If you set `minDomains: 3` and fewer than three domains are eligible, the global minimum is treated as 0. Combined with `DoNotSchedule`, replacement Pods can stay Pending (`:107-115`).
- **[G]** Spread is not maintained when Pods are removed. For example, scaling down can leave zones imbalanced (`:607-608`).
- **[N]** The docs do not establish that the surviving zones have enough headroom. Use `DoNotSchedule` only after you have validated per-zone capacity. Otherwise use `ScheduleAnyway`.

### 3. Probes for slow startup

- **[G]** While a startup probe is defined, it disables the other probes until it succeeds. If it fails, the container is killed and restarted according to its restart policy (`concepts/workloads/pods/pod-lifecycle.md:492-497`).
- **[C]** Set `failureThreshold × periodSeconds` to cover the worst-case startup time. For example, 30 × 10 gives 300 s. After the first success, liveness takes over (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:317-318,340-347`).
- **When traffic stops [G]:** a failing readiness probe removes the Pod's IP from Service endpoints, without restarting it (`pod-lifecycle.md:485-490`). Readiness runs for the container's whole life (`…probes.md:361`).
- **When a container restarts [G]:** only when liveness or startup fails (`pod-lifecycle.md:479-483`).
- **[C]** Liveness should check only for deadlock. It must not fail when the database is slow, or a database problem will restart every replica. Readiness can reflect whether dependencies are available (`…probes.md:350-358`).

### 4. Termination order

1. **[G]** The Pod is marked terminating, and the `preStop` hook runs (`pod-lifecycle.md:586-594`).
2. **[G]** The grace-period clock covers both `preStop` and SIGTERM handling. If `preStop` is still running when the period expires, there is one 2-second extension (`:596-601`).
3. **[G]** SIGTERM is then sent, in arbitrary order across containers (`:603-610`). When the grace period expires, SIGKILL is sent (`:637-639`).
4. **[G]** In parallel, terminating endpoints stay in EndpointSlices with `ready=false`, and `serving` shows whether they can still drain connections (`:612-632`).

**Is 30 s enough?** **[N]** Nothing guarantees that 30 seconds finishes long requests. 30 s is only the default (`:129,594`). **[C]** Set `terminationGracePeriodSeconds` to at least your longest request plus the `preStop` delay, and measure it. Evictions honour this setting (`disruptions.md:143-145`).

### 5. Resources

- **[G]** CPU limits are enforced by throttling. Memory limits are enforced by OOM kills under memory pressure (`concepts/configuration/manage-resources-containers.md:43-50`). Requests drive scheduling (`:230-236`).
- **[G]** If any container in the Pod has no CPU request, the Pod's CPU utilization is undefined, and the HPA takes **no action** on that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-101`).
- **[C]** Set CPU requests on every container, including sidecars, and set memory limits. Any CPU limit needs testing, because throttling stretches long requests.

### 6. HPA behavior

- **[G]** Terminating Pods are ignored and failed Pods are discarded (`horizontal-pod-autoscale.md:153-158`).
- **[G]** Pods with missing metrics are set aside. They are then assumed to use 100% of target on scale-down and 0% on scale-up (`:160-161,183-186`).
- **[G]** Not-yet-ready Pods are set aside and assumed to use 0% on scale-up (`:163-166,188-191`). The relevant flags are `initial-readiness-delay` (30 s) and `cpu-initialization-period` (5 min) (`:168-178`).
- **Why the result differs from the raw ratio [G]:** if the adjustments reverse the scaling direction or fall within the 0.1 tolerance, nothing happens (`:142-147,193-197`). Scale-down also uses the highest recommendation from a 5-minute window (`:212-218`); the `behavior` default is 300 s (`:480-484`). The status still reports the raw value (`:199-202`).
- **[N]** How well this fits slow startup is not established. Validate it under load.

### 7. Least-privilege networking

- **[P]** You need a network plugin that enforces NetworkPolicy. Without one, policies have no effect (`concepts/services-networking/network-policies.md:16,47-49`).
- **[G]** A Pod becomes isolated in a direction only when some policy that selects it lists that direction. Allowed lists combine additively as a union, so evaluation order doesn't matter (`:59-77`).
- **[G]** A connection needs both the source's egress and the destination's ingress to allow it (`:79-81`).

**Plan [C]:**
1. Default-deny ingress and egress in the namespace.
2. Allow ingress to the API from the client/ingress Pods.
3. Allow egress from the API to the database port, and ingress on the database side.
4. Allow egress to DNS (`concepts/security/multi-tenancy.md:214-219`).

**[N]** Enforcement is eventual and differs between plugins (`network-policies.md:362-390`).

### 8. Secrets

- **[G]** No, base64 is not protection. It is "obscured but not secret" (`concepts/configuration/secret.md:306`).
- **[G]** By default Secrets are stored unencrypted in etcd (`secret.md:34-39`).
- **[P]** Encryption at rest needs `--encryption-provider-config` with a provider other than `identity` listed first (`tasks/administer-cluster/encrypt-data.md:60-72`). After enabling it, rewrite existing Secrets so they get encrypted (`:596-604`).
- **[C]** Grant least-privilege RBAC on Secrets and use separate namespaces (`secret.md:41-47,667-674`).
- **[G]** Anyone allowed to create Pods or Deployments in a namespace can read every Secret there, and can act with the permissions of any ServiceAccount in it (`secret.md:37-39`; `concepts/security/rbac-good-practices.md:100-108`).
- **Decision:** remove plaintext Secrets from Git. The docs suggest external secret stores (`secret.md:47`).

### 9. Storage reclaim policy

- **[G]** A StorageClass's `reclaimPolicy` is applied *when a PV is dynamically provisioned* (`concepts/storage/storage-classes.md:34-36`). It defaults to `Delete` (`:130-132`).
- **[G]** Existing PVs keep whatever policy they inherited. You must patch each PV individually (`concepts/storage/persistent-volumes.md:205-210`). So changing the class does not protect volumes that already exist.
- **[G]** `Retain`: deleting the PVC leaves the PV "Released" with its data intact, and reclaiming it is manual (`:185-199`).
- **[G]** `Delete`: deleting the PVC removes both the PV and the backing storage asset (`:201-205`).
- **[G]** StatefulSet PVCs are kept by default when Pods or the StatefulSet are deleted (`concepts/workloads/controllers/statefulset.md:243`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) controls this (`:391-423`).
- **Distinction:** deleting a PVC triggers the PV reclaim policy. Deleting or scaling down a StatefulSet only affects PVCs if its retention policy says `Delete`.
- **[C]** Patch the database PVs to `Retain`.

### 10. Prioritized rollout checklist

1. Remove Secrets from Git. Enable and verify encryption at rest, rewrite existing Secrets, and tighten RBAC, including who can create workloads (§8).
2. Patch the database PVs to `Retain`, and use a `Retain` StorageClass for any new volumes (§9).
3. Set a startup probe sized to measured worst-case startup, a dependency-aware readiness probe, and a deadlock-only liveness probe (§3).
4. Set rollout to `maxUnavailable: 0`, `maxSurge: 1`, plus `minReadySeconds`. Change the PDB to `maxUnavailable: 1` with `AlwaysAllow` (§1).
5. Add zone and hostname spread constraints (§2).
6. Set CPU requests on all containers and memory limits; check that HPA status shows utilization (§5–6).
7. Set `preStop` and a grace period sized to your longest request (§4).
8. Confirm the network plugin enforces policy, then apply default-deny plus allows, DNS included. Test both directions (§7).
9. Run game days: a drain, a rollout under load, loss of a zone, and HPA scale-up and scale-down.

**Limits that still need application or cluster validation:**
- Whether a five-replica floor survives node failures. PDBs don't cover involuntary disruption (`disruptions.md:130-131`).
- Whether requests finish within the grace period (`pod-lifecycle.md:637-639`).
- Whether the remaining zones have room after losing one, and whether node autoscalers understand the spread constraints (`topology-spread-constraints.md:614-622`).
- Whether NetworkPolicy is actually enforced, and what it does to `hostNetwork` traffic (`network-policies.md:380-404`).
- Whether the storage driver supports `Delete`/`Retain` the way you expect (`persistent-volumes.md:203`).
- The database's own failover and connection-draining behavior, which these documents don't cover.