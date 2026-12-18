# Decision memo: production readiness review of the six-replica API Deployment

**Scope:** This review uses only the Kubernetes v1.32 documentation corpus. All paths are relative to `docs/`. Each point is tagged as one of the following:

- **[G]** documented guarantee or behaviour
- **[C]** configuration choice
- **[P]** prerequisite
- **[N]** something the docs do not establish

Anything marked *inference* is my reasoning, not a quoted statement.

**Verdict:** Do not approve as proposed. The PDB and rollout settings contradict each other. The 30-second grace period is not shown to be safe for long requests. Default-allow networking and base64 Secrets in Git are not protections. The storage defaults can delete data.

---

### 1. PDB `minAvailable: 5`

- **Node failure.** **[G]** A PDB does not prevent this. "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:130-131`). The budget "does not truly guarantee" the count, and "can only protect against voluntary evictions" (`tasks/run-application/configure-pdb.md:148-156`).
- **Node drain.** **[G]** `kubectl drain` uses the Eviction API, which respects PDBs. Rejected evictions are retried until success or a timeout (`disruptions.md:107-116`). With 6 intended replicas and `minAvailable: 5`, one Pod can be evicted at a time (*inference*, based on the example at `disruptions.md:118-121`). Evicted Pods are terminated gracefully (`disruptions.md:143-145`). **[C]** The docs recommend `AlwaysAllow` as the unhealthy Pod eviction policy, so a drain is not blocked by misbehaving Pods (`disruptions.md:138-141`).
- **Rolling update.** **[G]** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-137`).
  - `maxUnavailable` sets how many Pods may be unavailable during the update (`concepts/workloads/controllers/deployment.md:1191-1199`).
  - With `maxUnavailable: 2`, availability can drop to 4, which is below the PDB's 5 (*inference*).

**Recommendation [C]:**
- Use `maxUnavailable: 0` with `maxSurge: 1`. `maxUnavailable` may be 0 as long as `maxSurge` is not 0 (`deployment.md:1191-1194`).
- Express the PDB as `maxUnavailable: 1`. The docs recommend `maxUnavailable` because it "automatically responds to changes in the number of replicas" (`configure-pdb.md:170-176`). This matters because the HPA changes the replica count.
- Note that a surge temporarily uses more resources, and terminating Pods are not counted as available (`deployment.md:327-332`).

### 2. Zone spreading

- **[G] `topologyKey`:** Nodes that share the same value for this label form one domain. With `topology.kubernetes.io/zone`, each zone is a domain (`reference/kubernetes-api/workload-resources/pod-v1.md:226`).
- **[G] `maxSkew`:** Under `DoNotSchedule`, this is the largest allowed difference between a domain's matching Pod count and the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:78-93`).
- **[G] `DoNotSchedule`** (the default) tells the scheduler not to place the Pod (`topology-spread-constraints.md:124-125`). The scheduler "won't make it *more* imbalanced" (`pod-v1.md:230-233`).
- **[G] `ScheduleAnyway`** still places the Pod, but prefers lower skew. That preference is weighed together with other scoring (`topology-spread-constraints.md:350-354`).
- **[G]** Nodes that don't match node affinity or a node selector are skipped in the skew calculation (`topology-spread-constraints.md:429-430`).

**Recommendation [C]:** Use `maxSkew: 1` on the zone key, which gives 2/2/2. Add a separate per-node constraint, since the docs show combining zone and node constraints (`topology-spread-constraints.md:380-383`).

**Zone outage:**
- **[N]** The docs reviewed here do not describe rescheduling behaviour when a zone goes down.
- *Inference:* Losing one zone removes about 2 Pods, which is an involuntary disruption below `minAvailable: 5`.
- *Inference:* Under `DoNotSchedule`, replacement Pods may stay Pending if every placement would exceed `maxSkew`. You must choose between strict spreading and available capacity, and test it.

### 3. Probes for slow startup

- **[G] Startup probe:** While a startup probe is defined, "all other probes are disabled… until it succeeds". If it fails, the container is killed and its restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:476-500`).
  - Set `failureThreshold * periodSeconds` to cover the worst-case startup time. In the docs' example, 30 × 10s gives 300s, after which the container is killed (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
  - Liveness and readiness delays begin only after the startup probe succeeds (`configure-liveness-readiness-startup-probes.md:398-406`).
- **[G] Readiness probe:** If it fails, the Pod's IP is removed from all matching Service endpoints. This is when traffic stops; the container is not restarted (`pod-lifecycle.md:476-500`).
- **[G] Liveness probe:** If it fails, the kubelet kills the container. This is when a restart happens (`pod-lifecycle.md:476-500`).

**Recommendation [C]:** Use a liveness probe with a higher `failureThreshold` than the readiness probe, so the Pod is marked not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-29`).

### 4. Termination

**[G] Order of events** (`pod-lifecycle.md:584-610`, `pod-lifecycle.md:561-582`):
1. The Pod is marked terminating.
2. `preStop` runs. It uses up part of the same grace period; the default is 30s.
3. If `preStop` is still running when the period ends, a one-time 2-second extension is granted.
4. TERM is sent to each container in arbitrary order.
5. When the grace period expires, KILL is sent.

**[G] Endpoints:** Terminating endpoints stay in EndpointSlices but always have `ready=false`, so load balancers stop sending them regular traffic. `serving` shows whether a terminating Pod is still ready (`pod-lifecycle.md:624-628`; `concepts/services-networking/endpoint-slices.md:93-117`).

**Is 30 seconds guaranteed? No.**
- **[G]** The field description says to set it "longer than the expected cleanup time" (`pod-v1.md:278-282`).
- **[G]** If `preStop` needs longer, you must raise the value (`pod-lifecycle.md:599-602`).
- **[N]** The docs do not establish how long your requests take. Measure the slowest request.

### 5. Resources

- **[G] CPU limits** are enforced by throttling. **[G] Memory limits** are enforced reactively with OOM kills (`concepts/configuration/manage-resources-containers.md:29-67`).
- **[G]** If a limit is set without a request, the limit is copied as the request (`manage-resources-containers.md:29-67`).
- **[G]** HPA utilization is calculated as a percentage of the request. If any container lacks the relevant request, "CPU utilization for the Pod will not be defined and the autoscaler will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **[P]** Every container, including any sidecars, needs a CPU request.

### 6. HPA behaviour

- **[G] Not-yet-ready Pods** are judged by `--horizontal-pod-autoscaler-initial-readiness-delay` (30s) and `cpu-initialization-period` (5 minutes) (`horizontal-pod-autoscale.md:167-178`).
- **[G] Missing metrics** are treated as 100% of the target on scale-down and 0% on scale-up. Not-yet-ready Pods count as 0% on scale-up (`horizontal-pod-autoscale.md:182-191`).
- **[G]** The ratio is then recalculated. If the direction reverses or the result is within tolerance, nothing happens. The status still reports the original utilization (`horizontal-pod-autoscale.md:193-202`).
- **[G] Defaults:** a 300s scale-down stabilization window. Scale-up has no window and can add the larger of 4 Pods or 100% every 15s (`horizontal-pod-autoscale.md:457-486`).
- So actual scaling differs from the raw ratio because of dampening, tolerance and stabilization.
- **[P]** Metrics Server must be installed separately (`horizontal-pod-autoscale.md:113-118`).
- *Inference:* Slow startup lengthens the time new Pods spend not-ready.

### 7. NetworkPolicy

- **[G] Default:** Pods are non-isolated, so all traffic is allowed (`concepts/services-networking/network-policies.md:59-73`, `210-212`).
- **[G] Isolation:** Any policy that selects a Pod and lists Ingress or Egress isolates it in that direction. Allow lists add together, and reply traffic is allowed implicitly (`network-policies.md:59-73`).
- **[G] Both ends:** The source's egress and the destination's ingress must both allow a connection (`network-policies.md:79-81`).

**Plan [C]:**
1. Apply default-deny for ingress and egress (`network-policies.md:236-262`).
2. Allow ingress to the API only from approved clients on the service port.
3. Allow egress from the API only to the database's port.
4. Make sure the database's own ingress policy also admits the API.

**DNS [N]:** The NetworkPolicy page reviewed does not document DNS. *Inference:* Under egress isolation, DNS lookups are blocked unless explicitly allowed, so add and test a DNS egress rule.

**`ipBlock` [N]:** Behaviour depends on the plugin when IPs are rewritten (`network-policies.md:192-206`).

**[P]** Policies need a network plugin that implements them. "Creating a NetworkPolicy resource without a controller that implements it will have no effect" (`network-policies.md:47-49`).

### 8. Secrets

- **Base64 is not protection.** **[G]** Base64 values are "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Committing them to Git exposes the credentials.
- **[G]** Secrets are stored unencrypted in etcd by default (`secret.md:35-53`).
- **[G] Why Pod creation rights matter:** Anyone who can create a Pod in a namespace can read every Secret in it, including indirectly by creating a Deployment (`secret.md:35-53`).

**Required steps [C]** (`secret.md:35-53`):
- Enable encryption at rest.
- Write least-privilege RBAC rules for Secrets.
- Restrict access to specific containers.
- Consider external secret stores.

**Encryption details:** **[G]** Encryption covers etcd backups (`tasks/administer-cluster/securing-a-cluster.md:253-265`). **[P]** It only applies to objects written after it is enabled, so verify with `etcdctl` (`tasks/administer-cluster/kms-provider.md:341-344`).

**Action:** Remove the Secrets from Git and rotate the credentials. This is my recommendation; the docs do not prescribe it.

### 9. Storage reclaim

- **[G] Where the policy comes from:** Dynamically provisioned PVs take the class's `reclaimPolicy`, which defaults to `Delete`. Manually created PVs keep the policy they were given (`concepts/storage/storage-classes.md:128-135`).
- **[G] Existing PVs:** "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). *Inference:* Changing the StorageClass does not rewrite existing PVs, so patch each one.
- **[G] `Retain`:** Deleting the PVC leaves the PV in a "released" state. The data survives and must be reclaimed by hand (`persistent-volumes.md:187-199`).
- **[G] `Delete`:** Removes both the PV and the external storage asset (`persistent-volumes.md:203-210`).

**PVC deletion vs. StatefulSet deletion or scaling:**
- **[G]** Separately from the reclaim policy, `persistentVolumeClaimRetentionPolicy` has `whenDeleted` and `whenScaled` settings. Both default to `Retain` (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:132-143`).
- **[P]** That field needs the `StatefulSetAutoDeletePVC` feature gate (`concepts/workloads/controllers/statefulset.md:391-404`).
- Deleting or scaling down a StatefulSet therefore deletes PVCs only under a `Delete` retention policy. Whether the data then survives depends on the PV's reclaim policy (*inference*).

**Recommendation [C]:** Use `Retain` for database volumes.

### 10. Prioritized checklist

1. Remove the Secrets from Git, rotate them, enable and verify encryption at rest, and audit RBAC, including Pod and Deployment create rights (§8).
2. Patch the database PVs to `Retain` and confirm the StatefulSet's PVC retention policy (§9).
3. Change the rollout to `maxUnavailable: 0`/`maxSurge: 1`, and the PDB to `maxUnavailable: 1` with `AlwaysAllow` (§1).
4. Add CPU and memory requests and limits to every container, and confirm Metrics Server is installed (§5–6).
5. Add a startup probe sized to the worst-case start time, plus readiness and liveness probes (§3).
6. Set `terminationGracePeriodSeconds` to at least `preStop` time plus the slowest request, and test draining (§4).
7. Add zone and per-node spread constraints and test with one zone cordoned (§2).
8. Apply default-deny NetworkPolicies, then add allow rules for clients, the database and DNS. Verify enforcement on your CNI (§7).

**Still unproven, to be tested in the application or cluster:**
- **[N]** How long the longest request takes, and whether the app finishes in-flight work after SIGTERM.
- **[N]** Worst-case startup time, which the startup probe threshold depends on.
- **[N]** Whether the CNI enforces NetworkPolicy, and how it handles DNS and `ipBlock` with NAT.
- **[N]** Whether the remaining zones have room for replacement Pods during a zone outage, given `DoNotSchedule`.
- **[N]** Whether the database survives connection churn and keeps data consistent during rollouts.
- **[N]** Whether the CSI driver supports `Delete`/`Retain` semantics.

The PDB, HPA and spread fields set intent; none of them guarantees availability on its own.