# Decision memo: API Deployment production readiness (Kubernetes v1.32 docs)

**Verdict: Do not approve as proposed.** The PDB and the rollout settings conflict with each other. The 30 s grace period is not shown to fit long requests. Networking and Secret handling fall short of what the docs recommend. Storage reclaim behaviour has to be set on purpose.

Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs. All paths are relative to `docs/`.

---

### 1. Does minAvailable: 5 guarantee five replicas?

No, not in any of the three cases.

- **Node failure.** This is an involuntary disruption. "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:26-34, 130-131`) [G]. If one node holds two replicas, you are down to four. Pods also stay bound to an unreachable node for 300 s through tolerations that are added automatically (`concepts/scheduling-eviction/taint-and-toleration.md:274-282`) [G].
- **Node drain.** `kubectl drain` uses the Eviction API, which respects the PDB. With 6 replicas and minAvailable 5, it evicts one Pod at a time and retries rejected evictions (`disruptions.md:107-121`) [G]. Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:62-65`) [G]. Evicted Pods get the normal grace period (`disruptions.md:143-145`). The docs recommend `unhealthyPodEvictionPolicy: AlwaysAllow` so unhealthy Pods don't block a drain (`disruptions.md:138-141`) [C].
- **Rolling update.** Rollout-unavailable Pods count against the budget, but "Deployment and StatefulSet are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`) [G]. With `maxUnavailable: 2`, the old ReplicaSet can drop straight to 4 available (`concepts/workloads/controllers/deployment.md:1191-1199`). That is below the PDB, and any drain during the rollout will block.

**Recommendation [C]:** `maxSurge: 1, maxUnavailable: 0`. This is allowed because only one of the two may be 0 (`deployment.md:1194, 1203-1206`). Add a `minReadySeconds` so new Pods must stay ready before they count as available (`deployment.md:1323-1328`). Keep `progressDeadlineSeconds` (default 600) longer than the real startup time (`deployment.md:1312-1321`). Surge needs spare capacity, because total Pods can exceed `replicas + maxSurge` for a while (`deployment.md:329-330`) [P].

### 2. Spreading across zones

- **topologyKey:** use `topology.kubernetes.io/zone`. Nodes with the same label value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`).
- **maxSkew: 1:** with DoNotSchedule, this is the largest allowed gap between a domain and the global minimum (`:82-93`).
- **DoNotSchedule vs ScheduleAnyway:** DoNotSchedule (the default) leaves the Pod Pending. ScheduleAnyway places it anyway and only prefers nodes that reduce skew (`:124-126`). Pair a zone constraint with a hostname constraint so two replicas don't share one node (`:152-154, 541-546`) [C].
- **Zone unavailable:** with DoNotSchedule, replacement Pods may stay Pending when skew can't be met, so availability is traded for balance [C]. The scheduler only knows the zones that currently have nodes. A node pool scaled to zero is invisible (`:614-619`). `minDomains: 3` makes the global minimum 0 when fewer domains are eligible (`:107-115`). Spread is not kept when Pods are removed, so scale-down can leave it uneven (`:607-608`) [N: no ongoing guarantee].

### 3. Probes for slow startup

- **startupProbe:** set `failureThreshold × periodSeconds` to cover the worst-case startup. Liveness and readiness probes "do not start until it succeeds". If it never succeeds, the container is killed and handled by `restartPolicy` (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35, 311-347`) [G].
- **readinessProbe:** runs for the whole container lifecycle. When it fails, the Pod's `Ready` condition becomes false and the Pod is removed from Service load balancers. **Traffic stops; the container keeps running** (`:23-26, 356-362, 419-422`).
- **livenessProbe:** after `failureThreshold` consecutive failures, the container restarts and the grace period applies (`:412-418`). Point it only at real deadlock states. Badly designed liveness checks cause cascading restarts under load (`:37-48`). Common pattern: same endpoint as readiness, with a higher failureThreshold (`:19-21`) [C].
- **Not established [N]:** whether a readiness check that includes the database is a good idea. The docs mention dependence on external services as a readiness case (`:351-353`), but whether it fits this app needs testing.

### 4. Termination order; is 30 s enough?

The sequence (`concepts/workloads/pods/pod-lifecycle.md:567-645`):

1. The Pod is marked Terminating and the grace-period clock starts (`:584-589`).
2. `preStop` runs. If it is still running when the grace period ends, it gets a one-time 2 s extension (`:591-601`).
3. TERM is sent to PID 1, or the image's STOPSIGNAL. Containers receive it in arbitrary order (`:572, 603-610`).
4. **At the same time**, the control plane evaluates removing the Pod from EndpointSlices. Terminating endpoints have `ready=false`. `serving` can be used for draining (`:612-632`).
5. When the grace period expires, SIGKILL is sent (`:636-639`).

The preStop hook shares the same grace-period budget. **30 s is not guaranteed to finish long requests [N].** The docs say to increase `terminationGracePeriodSeconds` if preStop needs longer (`:599-600`). Set it above preStop time plus your p99 request time plus the app's drain time, and confirm with load tests.

### 5. Resources

- **CPU limit:** enforced by throttling, a hard ceiling. A container is never killed for using too much CPU (`concepts/configuration/manage-resources-containers.md:43-46, 252-254, 275-276`) [G].
- **Memory limit:** enforced reactively by OOM kill, and a PID 1 kill restarts the container (`:48-53, 261-265`) [G].
- **CPU request:** acts as a weight when CPU is contended (`:255-257`).
- **Limit without request:** if no default is applied at admission, the limit is copied into the request (`:64-65`).
- **HPA:** utilization is a percentage of the request. If any container lacks a CPU request, utilization is undefined and HPA "will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:92-101`) [G]. **CPU requests on every container are required [P].**

### 6. HPA behaviour

The base formula is `ceil(current × currentMetric/desiredMetric)`, with a 0.1 tolerance (`horizontal-pod-autoscale.md:131-147`).

- Pods that are being deleted or have failed are ignored.
- Pods with missing metrics, and CPU Pods that are not yet ready, are set aside. The not-yet-ready window is 30 s (`--horizontal-pod-autoscaler-initial-readiness-delay`) and the CPU initialization period is 5 min (`:153-178`).
- Missing metrics are then counted as 100% of target on scale-down and 0% on scale-up. Not-yet-ready Pods count as 0% on scale-up. If the adjusted ratio reverses direction or falls within tolerance, nothing happens (`:183-197`).
- Status still reports the unadjusted average (`:199-202`).
- For scale-down, HPA takes the highest recommendation from the last 5 minutes (`:213-218, 480-481`). Scale-up has no window (`:484`).
- Metrics need Metrics Server, installed separately (`:113-118`) [P].

So scaling can differ from the raw ratio because of the tolerance, the conservative handling of missing and unready Pods, and the stabilization window. Slow startup makes this worse.

### 7. Least-privilege networking

- By default Pods are non-isolated in both directions. A Pod becomes isolated once a selecting policy lists that direction in `policyTypes` (`concepts/services-networking/network-policies.md:51-73`).
- Policies are additive (a union), and evaluation order doesn't matter (`:75-77`).
- **Both ends must allow a connection:** egress on the client and ingress on the server (`:79-81`).
- Start with default deny for ingress and egress (`:254-262`). Then allow: Service clients → API port; API → database port; and API egress to cluster DNS.
- **[N]** This policy file says nothing about DNS, so you need to work out the DNS selectors and ports yourself and test them.
- **[P]** You need a network plugin that enforces NetworkPolicy. "Without a controller that implements it [it] will have no effect" (`:47-49`).
- Enforcement can lag, so Pods must cope with starting up with unexpected connectivity (`:362-386`).
- Traffic from the Pod's own node is always allowed (`:35-36, 70-71`).

### 8. Secrets

**Base64 is not protection.** It is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default (`:35-37`). Committing them to Git exposes them to anyone with repository access [N: no Git-specific guidance in these docs; this follows from the base64 note].

- **Encryption at rest:** without `--encryption-provider-config`, or with `identity` as the first provider, there is no encryption at rest (`tasks/administer-cluster/encrypt-data.md:58-73`).
- **RBAC:** `get`, `list` and `watch` all reveal Secret contents (`concepts/security/rbac-good-practices.md:93-98`).
- **Pod creation:** anyone who can create Pods, Deployments or other workloads can read every Secret in the namespace and act as any ServiceAccount there (`secret.md:38-40`; `rbac-good-practices.md:100-108`). Workload-create rights must be treated as Secret-read rights.
- Use separate namespaces, and remember that privileged containers can read every Secret on their node (`secret.md:667-674`). Consider external secret stores (`secret.md:48`) [C].

### 9. Storage reclaim

- A dynamically provisioned PV takes its reclaim policy from the StorageClass when it is created. The class default is **Delete** (`concepts/storage/storage-classes.md:126-135`).
- To change an existing PV, the docs say "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:205-210`). **[N]** The docs never directly say that editing the class rewrites existing PVs. Treat it as not doing so, patch each PV, and verify.
- **Retain:** deleting the PVC leaves the PV "Released", and the storage asset survives even after the PV is deleted (`persistent-volumes.md:185-199`).
- **Delete:** removes both the PV and the backing asset (`:201-205`).
- **StatefulSet:** deleting or scaling one down does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). The optional `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default Retain) can delete PVCs. Once a PVC is gone, the PV reclaim policy decides what happens to the data (`statefulset.md:389-413`).
- Use Retain for database data [C].

### 10. Prioritized checklist

1. **[P]** Confirm the CNI enforces NetworkPolicy, Metrics Server is installed, and encryption at rest uses a non-identity first provider.
2. Remove Secrets from Git, encrypt existing data, and restrict Secret get/list/watch and workload creation.
3. Set CPU and memory requests on all containers, and add memory limits.
4. Add startup, readiness and liveness probes sized from measured startup times.
5. Use `maxSurge: 1 / maxUnavailable: 0`, `minReadySeconds`, and a PDB with `unhealthyPodEvictionPolicy: AlwaysAllow`. Make sure there is capacity for the surge Pod.
6. Add zone and hostname spread constraints, and pick DoNotSchedule or ScheduleAnyway on purpose.
7. Set `terminationGracePeriodSeconds` and preStop from measured request duration.
8. Apply default-deny plus allow rules for clients, the database and DNS. Test them.
9. Set `reclaimPolicy: Retain` on the StorageClass and patch existing PVs.
10. Run game days: drain during a rollout, lose a whole zone, an HPA spike, and termination under load.

**Limits still to validate (not guaranteed by these docs):**
- Whether long requests finish within the grace period.
- Whether capacity is enough to survive losing a zone (involuntary loss is unbounded by the PDB).
- When NetworkPolicy becomes effective, and whether DNS works under it.
- The database's own failover and consistency behaviour.
- Whether the HPA reacts fast enough given slow startup.
- Node-autoscaler behaviour for zones scaled to zero.