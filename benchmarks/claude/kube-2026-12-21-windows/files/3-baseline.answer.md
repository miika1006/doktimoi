# Decision memo: production review of the API Deployment (Kubernetes v1.32 docs only)

**Verdict: do not approve the design as proposed.** Three parts of it conflict with what the docs say. The rollout can drop below the PDB floor. The 30 s grace period has not been shown to be enough for long requests. Base64 is not protection for Secrets. All paths below are relative to `docs/`.

Labels: **[G]** documented guarantee or behavior, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs.

---

### 1. PDB `minAvailable: 5`

With 6 replicas, a PDB of 5 allows one voluntary eviction at a time (`concepts/workloads/pods/disruptions.md:118-121`).

- **Node failure:** **[G]** PDBs cannot prevent involuntary disruptions, but those disruptions count against the budget (`disruptions.md:26-34`, `130-131`). Losing a node that runs two replicas leaves 4. The PDB does nothing to stop that.
- **Node drain:** **[G]** `kubectl drain` uses the Eviction API. It retries rejected evictions until the Pods are gone or a timeout is reached (`disruptions.md:107-116`). This is the only one of the three cases the PDB actually protects. **[C]** Set `unhealthyPodEvictionPolicy: AlwaysAllow`. Otherwise a drain waits for misbehaving Pods to become healthy (`disruptions.md:138-141`). **[P]** Admin tooling must call the Eviction API. Deleting Pods or Deployments bypasses PDBs (`disruptions.md:62-65`).
- **Rolling update:** **[G]** Rollouts count against the budget, but Deployments are *not limited* by PDBs (`disruptions.md:133-136`). `maxUnavailable: 2` allows 4 available Pods (`concepts/workloads/controllers/deployment.md:1191-1199`). That breaks the intent of the PDB.

**Recommendation [C]:** `maxUnavailable: 0` with `maxSurge: 1`. Both cannot be 0 at the same time (`deployment.md:1194`, `1203-1206`). Add `minReadySeconds` so a Pod only counts as available after staying ready for a while. Set `progressDeadlineSeconds` above it (`deployment.md:1314-1327`). Surge needs spare capacity (`deployment.md:329-330`).

### 2. Zone spreading

**[C]** Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`, which gives 2/2/2. **[G]** With `DoNotSchedule`, maxSkew is the largest allowed difference from the *global minimum*, and the scheduler refuses placements that would break it. `ScheduleAnyway` still schedules the Pod and only prefers placements that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:82-93`, `124-126`). Domains are node-label values (`:117-122`). Leaving `minDomains` unset behaves like 1 (`:95-115`).

**Zone outage [N]:** No doc describes this case directly. What the docs do say:

- Domains are derived from the nodes that currently exist. A zone with no nodes is not considered (`:614-619`).
- Constraints are not re-enforced when Pods are removed (`:607-608`).

From that I infer that `DoNotSchedule` can leave replacement Pods Pending while a zone's nodes still exist but cannot accept Pods. `ScheduleAnyway` keeps capacity but gives up even spread. Recommendation: `DoNotSchedule` on zone plus `ScheduleAnyway` on hostname (pattern at `:541-546`). Test what actually happens during an outage.

### 3. Probes for slow startup

- **[G] Startup probe:** It disables the other probes until it succeeds. If it fails, the container is killed (`concepts/workloads/pods/pod-lifecycle.md:492-497`). Use the liveness endpoint with `failureThreshold × periodSeconds` ≥ worst-case startup. For example, 30 × 10 gives 300 s. After the first success, liveness takes over (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`; `pod-lifecycle.md:552-557`).
- **Readiness:** When it fails, the Pod is removed from Service endpoints, so traffic stops. There is no restart (`pod-lifecycle.md:485-490`). It runs for the whole lifecycle (`probes.md:360-362`). Checking the database here is optional (`pod-lifecycle.md:524-528`). **[N]** Whether that is wise when all replicas share one database needs testing.
- **Liveness:** A failure kills the container, which then follows the restart policy (`pod-lifecycle.md:479-483`). Keep the default thresholds tight (`pod-lifecycle.md:555-557`).

### 4. Termination

**[G] Order of events** (`pod-lifecycle.md:584-645`):

1. The Pod is marked Terminating and the grace clock starts.
2. `preStop` runs. It uses up the same grace period, and gets only a one-off 2 s extension (`:591-601`).
3. TERM is sent to each container, in arbitrary order (`:603-610`).
4. At the same time, endpoints are marked terminating with `ready: false`. The `serving` condition is kept for draining (`:612-632`).
5. When the grace period ends, the remaining processes get SIGKILL (`:636-639`).

Eviction honors `terminationGracePeriodSeconds` (`disruptions.md:143-145`).

**Is 30 s enough? [N]** No. 30 s is only the default (`pod-lifecycle.md:594`). Nothing guarantees that long requests finish in it, and `preStop` time is taken from the same budget. Measure the p99 request time plus the preStop delay, and set the grace period above that.

### 5. Resources

**[G]** A container can use more than its request (`concepts/configuration/manage-resources-containers.md:29-34`). A CPU limit is a hard limit enforced by **throttling**. A memory limit is enforced reactively by **OOM kill** (`:43-53`). An OOM kill shows up as `OOMKilled` (`:901-926`).

**[G]** HPA utilization is measured as a percentage of the request. If any container lacks a CPU request, utilization is undefined and **HPA takes no action** for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).

**[C]** Set CPU requests on every container, including sidecars. Set memory limits. Treat CPU limits carefully: throttling slows long requests and can make probes fail. **[N]** Right-sizing needs load tests.

### 6. HPA behavior

- **[G]** The formula is `ceil(current × currentMetric/desiredMetric)`, with a 0.1 tolerance (`horizontal-pod-autoscale.md:131-147`).
- **[G]** Pods being deleted are ignored. Pods with missing metrics and not-yet-ready Pods are set aside (`:153-178`).
- **[G]** Missing-metric Pods are then assumed to use 100% on scale-down and 0% on scale-up. Not-yet-ready Pods are assumed to use 0% on scale-up (`:183-191`). If the result reverses direction or falls within tolerance, nothing happens (`:193-197`). The status shows the *raw* average (`:199-202`).
- **[G]** Downscale uses the highest recommendation within a **300 s** window (`:213-218`, `:480-481`). There is no upscale window (`:484`).
- **[P]** Metrics Server is installed separately (`:113-118`).

Slow startup means new Pods damp scale-up for a while. Count it into capacity planning.

### 7. Network policy

**[P]** Policies only work with a network plugin that enforces them. Without one they have no effect (`concepts/services-networking/network-policies.md:45-49`, `92-94`).

**[G] How isolation works:**

- Pods are non-isolated by default. A policy that selects a Pod and lists `Ingress`/`Egress` in `policyTypes` isolates it in that direction (`:51-73`).
- Policies are additive unions, so evaluation order does not matter (`:75-77`).
- A connection needs **both** egress on the source and ingress on the destination (`:79-81`).
- Traffic from the node is always allowed (`:35-36`, `:70-71`).

**[C] Least-privilege setup:**

1. Default-deny all (`:254-262`).
2. Allow ingress to the API only from the Service clients and ingress layer.
3. Allow egress from the API only to the database port.
4. Allow ingress at the database from the API.

**[N] DNS:** `network-policies.md` never mentions DNS. My inference is that egress default-deny blocks name resolution unless you allow it explicitly. Test it.

### 8. Secrets

**No.** **[G]** Secrets are stored unencrypted in etcd by default (`concepts/configuration/secret.md:35-37`). Base64 is "obscured but not secret" (`:306`).

**[G]** Anyone who may create Pods in the namespace, even indirectly through a Deployment, can read every Secret there (`secret.md:38-40`). Workload creation also grants every ServiceAccount's API access (`concepts/security/rbac-good-practices.md:100-108`). `list`/`watch` reveal Secret contents (`:93-98`).

**Required [C/P]:**

1. Turn on encryption at rest with a non-`identity` first provider. `identity` gives no confidentiality (`tasks/administer-cluster/encrypt-data.md:64-70`, `:310`).
2. Rewrite existing Secrets so they get encrypted (`:670-671`).
3. Apply least-privilege RBAC to secrets and Pod creation, and isolate by namespace (`secret.md:44-48`, `:667-674`).
4. Remove the plaintext-equivalent Secret manifests from Git. **[N]** The docs do not prescribe a Git workflow.

### 9. Storage reclaim

- **[G]** Dynamically provisioned PVs inherit the StorageClass `reclaimPolicy`, which defaults to `Delete`. Manually created PVs keep whatever policy they were given (`concepts/storage/storage-classes.md:126-135`).
- **[G]** Changing it on existing PVs means editing or patching each PV (`concepts/storage/persistent-volumes.md:205-210`). **[N]** No doc says that changing a StorageClass rewrites existing PVs. Assume it does not.
- **`Retain`:** after the PVC is deleted, the PV becomes "Released" and the data stays. Reclaiming it is manual (`persistent-volumes.md:185-199`).
- **`Delete`:** removes both the PV and the backing asset (`:201-205`).
- **StatefulSet vs PVC deletion:** deleting or scaling down a StatefulSet does *not* delete its volumes (`concepts/workloads/controllers/statefulset.md:52-54`). `persistentVolumeClaimRetentionPolicy` `whenDeleted`/`whenScaled` defaults to `Retain`, and its `Delete` option removes PVCs (`statefulset.md:391-415`). Under `Delete` reclaim, deleting the PVC is what destroys the data.

Use `Retain` for the database.

### 10. Prioritized checklist

1. **Secrets:** encryption at rest, rewrite existing Secrets, RBAC review covering Pod and workload creation, remove Secrets from Git.
2. **Storage:** set the database PVs to `Retain` (patch existing ones), and confirm the StatefulSet retention policy.
3. **Rollout:** `maxUnavailable: 0`, `maxSurge: 1`, `minReadySeconds`, `progressDeadlineSeconds`. Use PDB `minAvailable: 5` with `AlwaysAllow`, or a percentage that fits HPA scaling.
4. **Probes:** a startup probe sized to the worst case, readiness gating traffic, conservative liveness.
5. **Termination:** a `preStop` delay plus grace period ≥ the measured drain time.
6. **Resources:** CPU requests on every container, memory limits, a deliberate decision on CPU limits.
7. **Spreading:** zone maxSkew 1 with `DoNotSchedule`, hostname with `ScheduleAnyway`.
8. **NetworkPolicy:** default-deny, then explicit allows, including DNS. Confirm the plugin enforces policies.
9. **Validate:** a drain drill, a node-kill drill, a rollout under load, and an HPA load test.

**Limits that still need validation (not guaranteed by these docs):**

- That the grace period covers real request lengths.
- Whether `DoNotSchedule` strands Pods during a real zone outage.
- That the CNI enforces NetworkPolicy and how quickly it applies policies (`network-policies.md:362-380`).
- Whether provider or admin automation respects PDBs (`disruptions.md:58-59`, `81-87`).
- CPU throttling versus probe timeouts.
- That six replicas, minus one zone, still meet capacity.
- How the database behaves when connections are drained.