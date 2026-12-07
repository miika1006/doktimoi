# Decision memo: six-replica API on Kubernetes v1.32

**Verdict: do not approve as proposed.** Four parts of the design conflict with the supplied docs:

- **PDB versus rollout.** `minAvailable: 5` combined with `maxUnavailable: 2` allows four available replicas during a rollout.
- **Networking.** Default-allow traffic means no Pod is isolated.
- **Secrets.** Base64-encoded Secrets in Git are not protected.
- **Storage.** Dynamically provisioned volumes default to `Delete`.

Every citation below is a path inside `docs/` with its line range. Each point is labelled as a **Guarantee**, **Config** (a configuration choice), **Prereq** (a prerequisite) or **Not established** (the docs don't say). Points I reasoned out rather than read are marked *(inference)*.

---

### 1. Does the PDB guarantee five replicas?

**No, in none of the three cases.**

- **Node failure.** This is an involuntary disruption. **Guarantee:** a PDB cannot prevent it, but the lost Pods count against the budget (`concepts/workloads/pods/disruptions.md:21-65`, `:92-131`, last lines). A single node holding two Pods drops the app to four. Draining is then blocked until replacements become Ready *(inference)*.
- **Node drain.** `kubectl drain` evicts Pods through the Eviction API. When an eviction would breach the budget, the request is rejected and retried (`disruptions.md:92-131`; `tutorials/stateful-application/zookeeper.md:1004-1055`, `:1136-1153`). With six replicas and `minAvailable: 5`, only one Pod can be evicted at a time. If a replacement can't schedule, the drain stalls.
  - **Config:** set the unhealthy Pod eviction policy to `AlwaysAllow`, as the docs recommend (`disruptions.md:133-145`).
  - **Not a PDB path:** deleting Pods or Deployments directly bypasses PDBs entirely (`disruptions.md:21-65`).
- **Deployment rolling update.** **Guarantee:** Deployments are not limited by PDBs during rolling upgrades (`disruptions.md:133-145`). With `maxUnavailable: 2`, availability may drop to `replicas - 2` = 4 (`concepts/workloads/controllers/deployment.md:1183-1310`).

**Recommendation:** use `maxUnavailable: 0` with `maxSurge: 1` (or 2). That is valid because `maxUnavailable` may be 0 whenever `maxSurge` is not 0 (`deployment.md:1183-1310`). Budget for extra Pods: terminating Pods aren't counted as available, so resource use can exceed `replicas + maxSurge` until their grace period expires (`deployment.md:327-332`).

### 2. Zone spreading

- **Config:** set `topologyKey: topology.kubernetes.io/zone`. The well-known label keys are recommended over private ones (`concepts/scheduling-eviction/topology-spread-constraints.md:196-245`).
- **Config:** set `maxSkew: 1` to get a 2/2/2 spread.
- **What the fields mean** (`reference/kubernetes-api/workload-resources/pod-v1.md:209-263`):
  - `maxSkew` is the largest allowed gap between a zone's matching-Pod count and the global minimum.
  - `DoNotSchedule` (the default) refuses any placement that would violate the skew.
  - `ScheduleAnyway` always schedules, but prefers zones that reduce the skew. That preference is weighed together with other scoring (`topology-spread-constraints.md:335-354`).
- **When a zone fails:**
  - The node controller taints unhealthy nodes so the scheduler avoids them. Its eviction rate changes depending on how much of the zone is unhealthy (`concepts/architecture/nodes.md:231-267`).
  - Zones are discovered only from existing nodes.
  - **Not established:** the constraints are not guaranteed to stay satisfied after Pods are removed or the Deployment scales down (`topology-spread-constraints.md:605-623`).
  - Under `DoNotSchedule`, replacement Pods may stay Pending rather than pile into the surviving zones *(inference)*. I recommend `ScheduleAnyway` for availability, and testing a zone-loss drill either way.

### 3. Probes for slow startup

**Config:**
- A `startupProbe` whose `failureThreshold × periodSeconds` covers the worst-case startup time (for example 30 × 10 s = 300 s).
- A `readinessProbe` on a cheap endpoint.
- A `livenessProbe` aimed only at unrecoverable states such as deadlocks.

(`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`, `:1-41`)

**Guarantees:**
- **When the other probes begin:** liveness and readiness are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:474-500`).
- **When traffic stops:** a failing readiness probe removes the Pod's IP from Service endpoints. Readiness runs for the container's whole lifecycle (`configure-liveness-readiness-startup-probes.md:349-375`).
- **When a container restarts:** a failing liveness or startup probe kills the container, subject to the restart policy.

A common pattern is to give liveness a higher `failureThreshold` than readiness, so the Pod is marked not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:1-41`).

### 4. Termination order

Termination runs in this order (`pod-lifecycle.md:559-582`, `:584-610`, `:612-634`):

1. The Pod is marked Terminating and the grace-period clock starts.
2. The `preStop` hook runs inside that same grace period. The kubelet grants a one-off 2-second extension if the hook is still running when time runs out.
3. Then TERM is sent to each container. Containers receive it in arbitrary order, and many runtimes send the image's configured STOPSIGNAL instead.
4. When the grace period expires, KILL is sent to any remaining processes.

At the same time, the endpoint is marked terminating:
- `ready` is always false for a terminating endpoint, so it stops getting regular traffic.
- `serving` still reports the Pod's real readiness, which lets you drain it (`concepts/services-networking/endpoint-slices.md:86-117`).

**30 seconds is not guaranteed to finish long requests.** It is only the default, and if `preStop` needs longer you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:584-610`). Size it to cover `preStop` plus your longest request. **Not established:** whether load balancers and clients honor the `serving` condition. Test that.

### 5. Resources

- **Guarantees** (`concepts/configuration/manage-resources-containers.md:27-67`):
  - CPU limits are enforced by throttling.
  - Memory limits are enforced reactively by OOM kills, and only under memory pressure.
  - A limit set without a request becomes the request.
- **Security checklist** (`concepts/security/security-checklist.md:138-152`):
  - CPU limits can have unintended effects on autoscaling.
  - A memory limit above the request can expose the node to OOM.
- **HPA:** utilization is calculated as a percentage of the CPU request. If any container lacks a CPU request, utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-121`).

**Config:** set a CPU request on every container, including sidecars. Set memory request equal to memory limit, and choose any CPU limit deliberately.

### 6. HPA behavior

- **Missing metrics:** Pods without metrics are set aside. The average is then recomputed conservatively: 100% of target on scale-down, 0% on scale-up (`horizontal-pod-autoscale.md:129-165`, `:167-202`).
- **Not-yet-ready Pods:** assumed to use 0% on scale-up. The relevant flags default to a 30 s initial-readiness delay and a 5-minute CPU initialization period.
- **Why scaling can differ from the raw ratio:** if the recalculated ratio flips direction or falls within tolerance, the HPA does nothing. The status still reports the original, uncorrected average.
- **Downscale stabilization** defaults to 300 s. Scale-up has no stabilization window and is capped at 100% or 4 Pods per 15 s, whichever is larger (`horizontal-pod-autoscale.md:455-486`).
- **Prereq:** Metrics Server must be deployed separately (`:89-121`).

Slow startup lengthens the time newly added Pods spend not ready *(inference)*.

### 7. Least-privilege networking

**Guarantees** (`concepts/services-networking/network-policies.md:51-81`):
- Pods are non-isolated by default.
- Any policy that selects a Pod with `Ingress` or `Egress` in its `policyTypes` isolates it in that direction.
- Policies are additive: the allowed set is the union of what they allow, so evaluation order doesn't matter.
- A connection needs both source egress and destination ingress to allow it.

**Config:**
- A default-deny ingress and egress policy for the namespace (`:234-242`).
- Allow ingress from the client tier only.
- Allow egress to the database on its port only.

**DNS:** the docs don't cover it here. An exact search for "DNS" in the NetworkPolicy docs found no line. The cluster DNS Service listens on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:158-181`). Under default-deny egress you must allow that explicitly *(inference)*.

**Prereq:** the network plugin must support NetworkPolicy. Without it, policies have no effect (`network-policies.md:45-49`).

**Not established:**
- New Pods may start unprotected or with no connectivity while the plugin catches up (`:355-394`).
- Whether a new policy affects existing connections is implementation-defined (`:464-472`).
- There are no explicit deny rules (`:400-462`).

### 8. Secrets

**Base64 is not protection.** The docs call base64 values "obscured but not secret" (`concepts/configuration/secret.md:240-307`). By default, Secrets are stored unencrypted in etcd. Anyone who can create a Pod in a namespace, including indirectly by creating a Deployment, can read every Secret in that namespace (`secret.md:1-53`).

**Config:**
- Turn on encryption at rest, preferably with KMS rather than a raw key (`tasks/administer-cluster/encrypt-data.md:347-404`).
- Rewrite existing Secrets so they actually get encrypted (`:590-615`).
- Remove the `identity` fallback afterwards (`:636-652`).
- Grant least-privilege RBAC. The built-in `edit` role can read Secrets and run Pods as any ServiceAccount; `view` deliberately excludes Secrets (`reference/access-authn-authz/rbac.md:667-686`).

Remove plaintext-equivalent Secrets from Git *(inference)*.

### 9. Storage reclaim policy

- **Guarantee:** dynamically provisioned PVs inherit the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`).
- **Changing the StorageClass doesn't fix existing PVs.** The docs only state that PVs are created with the class's policy, and that existing PVs must be edited or patched individually (`concepts/storage/persistent-volumes.md:201-210`). So changing the class affects only future PVs *(inference)*.
- **Retain versus Delete** (`persistent-volumes.md:178-210`):
  - `Retain` keeps a "released" PV after its PVC is deleted. An admin must clean up and reclaim it manually.
  - `Delete` removes both the PV and the external storage asset.
- **StatefulSet deletion or scale-down is a different event from deleting a PVC:**
  - By default, deleting or scaling down a StatefulSet does not delete its volumes (`concepts/workloads/controllers/statefulset.md:47-64`).
  - `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`) can delete the PVCs. It never applies to Pods replaced after a node failure (`statefulset.md:387-436`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-157`).
  - Once a PVC is deleted, the PV's reclaim policy decides what happens to the data.

### 10. Prioritized rollout and validation checklist

1. Encrypt Secrets at rest, rewrite existing ones, remove Secrets from Git, and tighten RBAC on Secrets and on Pod/Deployment creation (Q8).
2. Set `Retain` on the database StorageClass and patch existing PVs; back up the database first (Q9).
3. Confirm the CNI enforces NetworkPolicy, then roll out default-deny plus explicit allows, including DNS (Q7).
4. Rollout settings: `maxUnavailable: 0`, `maxSurge: 1`; keep the PDB; set `AlwaysAllow`; reserve spare capacity (Q1).
5. Add a startup probe sized to the measured worst case, a readiness probe, and a conservative liveness probe (Q3).
6. Set `terminationGracePeriodSeconds` to cover `preStop` plus the longest request; verify draining on the `serving` condition (Q4).
7. Set CPU requests on every container; deploy Metrics Server; tune HPA behavior (Q5–Q6).
8. Add zone spread constraints and run a zone-failure drill (Q2).

**Limits these documents do not guarantee — each needs application or cluster validation:**
- The actual worst-case startup time and longest request duration.
- Whether your load balancer honors terminating/`serving` endpoints.
- How your CNI handles policy propagation and existing connections.
- Whether scheduling capacity and topology domains survive the loss of a zone.
- That the database tolerates connection churn and keeps its data safe through restarts.