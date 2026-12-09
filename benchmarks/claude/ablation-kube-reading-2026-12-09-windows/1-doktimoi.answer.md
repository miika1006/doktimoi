# Decision memo: production API on Kubernetes v1.32

**Verdict:** Don't approve the design as proposed. Two settings conflict with each other, and four are unsafe defaults.
- **Conflicts:** the rollout uses `maxUnavailable: 2` while the PDB uses `minAvailable: 5`, and the 30-second grace period is too short for long requests.
- **Unsafe defaults:** default-allow networking, plaintext Secrets in Git, storage that defaults to `Delete`, and an HPA that may have no CPU requests to work from.

The labels below mean: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs or inferred.

## 1. Does the PDB keep five replicas available?

- **Node failure: no.** PDBs can't prevent involuntary disruptions, though those disruptions do count against the budget [G] (`concepts/workloads/pods/disruptions.md:92-131`). A node can fail while the set is already at the minimum, so availability can drop below five. "The budget can only protect against voluntary evictions" (`tasks/run-application/configure-pdb.md:148-156`).
- **Node drain: yes, if the drain tool uses the Eviction API.** `kubectl drain` evicts Pods, and evictions that would break the budget are rejected and retried [G] (`disruptions.md:92-131`). Deleting Pods or Deployments directly skips the PDB (`disruptions.md:21-65`). By default, a drain waits for unhealthy Pods to become healthy, and the docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy [C] (`disruptions.md:133-145`).
- **Rolling update: no.** Pods taken down by a rolling update count against the budget, but Deployments "are not limited by PDBs when doing rolling upgrades" [G] (`disruptions.md:133-145`). With `maxUnavailable: 2`, only 4 of 6 Pods are guaranteed available during the update (`concepts/workloads/controllers/deployment.md:1186-1199`).
- **Recommendation [C]:** use `maxUnavailable: 0` with `maxSurge: 1`. These values are allowed as long as `maxSurge` isn't also 0 (`deployment.md:1186-1199`, `1201-1310`). Keep the PDB at `minAvailable: 5`, or `maxUnavailable: 1`, which allows one Pod to be evicted at a time (`disruptions.md:92-131`).

## 2. How should replicas be spread across zones?

- **Settings [C]:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`. Each zone is one topology domain, and `maxSkew` is the largest allowed difference from the global minimum (`reference/kubernetes-api/workload-resources/pod-v1.md:209-263`; `concepts/scheduling-eviction/topology-spread-constraints.md:76-93`).
- **`DoNotSchedule`** is the default. It leaves a Pod unscheduled rather than make the spread worse. **`ScheduleAnyway`** schedules the Pod anyway and only prefers zones that reduce skew. That preference is weighed together with other scheduling priorities (`pod-v1.md:209-263`; `topology-spread-constraints.md:350-354`).
- **Zone outage [N]:** the docs don't describe zone-outage behaviour directly. Under `DoNotSchedule`, replacement Pods may stay Pending if no zone placement satisfies the skew (inference from the definition of "unsatisfiable" at `pod-v1.md:209-263`). The scheduler only knows about zones that currently have nodes. Removing Pods (for example, scaling down) can leave the spread unbalanced, with no guarantee it is fixed (`topology-spread-constraints.md:605-623`).
- **Recommendation:** add a hostname-level `ScheduleAnyway` constraint. Choose `DoNotSchedule` for zones only if Pending Pods during an outage are acceptable. `minDomains` requires `DoNotSchedule` (`topology-spread-constraints.md:107-108`).

## 3. Which probes fit slow startup?

- **Startup probe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time. For example, 30 × 10 gives 300 seconds; if the probe still hasn't succeeded, the container is killed and restarted under `restartPolicy` [G] (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **When the other probes begin:** all other probes are disabled until the startup probe succeeds [G] (`concepts/workloads/pods/pod-lifecycle.md:474-500`).
- **When traffic stops:** a failed readiness probe removes the Pod's IP from the Service endpoints. Readiness starts as `Failure` before its initial delay. The container is not restarted.
- **When a container restarts:** a failed liveness probe kills the container and applies the restart policy (`pod-lifecycle.md:474-500`).
- **Recommendation [C]:** use all three probes. Readiness should check whether the API can actually serve. Liveness should be a cheap deadlock check and should not depend on the database **[N — recommendation, not documented]**.

## 4. Termination order and the 30-second grace period

1. The Pod is marked Terminating and the grace-period clock starts.
2. `preStop` runs. The default grace period is 30 seconds, and a hook that is still running when it expires gets a single extra 2 seconds (`pod-lifecycle.md:584-610`).
3. SIGTERM is sent to process 1 in each container, in no guaranteed order (`pod-lifecycle.md:559-582`, `584-610`).
4. At the same time, the endpoints remain in EndpointSlices with `ready=false`, so load balancers stop sending regular traffic. The `serving` condition shows whether the Pod can still serve while it drains (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:100-117`).
5. When the grace period expires, SIGKILL is sent to any process still running (`pod-lifecycle.md:636-645`).

**Is 30 seconds enough?** It isn't guaranteed to finish anything. `preStop` time counts against the same clock, and the docs say to raise `terminationGracePeriodSeconds` if needed (`pod-lifecycle.md:584-610`). Set it above the longest request plus the drain time [C]. The PDB eviction path honours this setting (`disruptions.md:133-145`).

## 5. CPU, memory and the HPA

- **CPU limit:** enforced by throttling. It is a hard limit (`concepts/configuration/manage-resources-containers.md:27-67`).
- **Memory limit:** enforced reactively by OOM kills, and only under memory pressure (`manage-resources-containers.md:27-67`).
- **Limit without a request:** the limit is copied as the request (`manage-resources-containers.md:27-67`).
- **Risks:** CPU limits can affect autoscaling, and a memory limit above the request can expose the node to OOM (`concepts/security/security-checklist.md:138-152`).
- **HPA dependency:** if any container lacks a CPU request, the Pod's utilization is undefined and the HPA takes no action on that metric [G] (`tasks/run-application/horizontal-pod-autoscale.md:89-121`).
- **Prerequisite [P]:** Metrics Server must be deployed separately (`horizontal-pod-autoscale.md:89-121`).
- **Recommendation [C]:** set CPU and memory requests on every container, including sidecars.

## 6. How the HPA handles missing metrics and not-yet-ready Pods

- **Missing metrics:** the HPA assumes those Pods are at 100% of the target when scaling down and 0% when scaling up.
- **Not-yet-ready Pods:** they are counted at 0% when scaling up.
- **Recalculation:** if the adjusted ratio reverses direction or falls within tolerance, the HPA does nothing.
- **Readiness windows:** the initial-readiness delay defaults to 30 seconds, and the CPU initialization period to 5 minutes (`horizontal-pod-autoscale.md:167-202`).
- **Downscale stabilization:** the default window is 300 seconds. Scale-up has no window and is limited to 4 Pods or 100% every 15 seconds (`horizontal-pod-autoscale.md:455-486`).

For this slow-starting API, the actual scaling will lag behind and be smaller than the raw ratio suggests.

## 7. Least-privilege networking

- **Isolation is per direction.** A Pod becomes isolated for ingress or egress only when some policy selects it with that `policyType`. Policies add together as a union and never conflict.
- **Both ends must allow a connection:** the source's egress and the destination's ingress (`concepts/services-networking/network-policies.md:51-81`).
- **Recommendation [C]:** a default-deny policy for ingress and egress (`network-policies.md:214-222`, `234-262`), plus explicit allows for:
  - client/ingress → API port
  - API → database port
  - database ingress from the API
- **DNS [N]:** the NetworkPolicy page I read doesn't mention DNS. Default-deny egress blocks all outbound traffic, and cluster DNS runs as `kube-dns` endpoints on port 53 (`tasks/administer-cluster/dns-debugging-resolution.md:183-201`). So you should explicitly allow egress on 53 to the DNS Pods (inference).
- **Prerequisite [P]:** you need a network plugin that enforces NetworkPolicy; without one, policies have no effect (`network-policies.md:45-49`). Only TCP, UDP and SCTP are guaranteed (`network-policies.md:264-307`). Whether IP rewriting happens before or after policy is applied is undefined (`network-policies.md:142-203`).

## 8. Secrets

- **Base64 is not protection.** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them.
- **Creating Pods matters.** Anyone allowed to create a Pod, or indirectly a Deployment, in a namespace can read every Secret in that namespace (`concepts/configuration/secret.md:1-53`). The built-in `edit` role grants Secret access and lets you run Pods as any ServiceAccount (`reference/access-authn-authz/rbac.md:667-678`).
- **Required steps [C/P]:**
  - Enable encryption at rest and verify it in etcd (`tasks/administer-cluster/kms-provider.md:339-368`).
  - Apply least-privilege RBAC, and treat Pod-creation rights as Secret-read rights.
  - Restrict which containers can access each Secret.
  - Consider an external secret store (`secret.md:1-53`).
- **Remove base64 Secrets from Git.**

## 9. StorageClass reclaim policy

- **How existing PVs get their policy:** dynamically provisioned PVs take the class's `reclaimPolicy` at creation, and the default is `Delete` (`concepts/storage/storage-classes.md:126-135`). After that, a PV must be edited or patched on its own (`concepts/storage/persistent-volumes.md:201-210`).
- **Effect of changing the class [N]:** that changing a StorageClass leaves existing PVs untouched is my inference. The task page on changing a PV's reclaim policy isn't in the corpus.
- **Delete vs Retain:**
  - `Delete` removes both the PV and the external storage asset (`persistent-volumes.md:201-210`).
  - `Retain` keeps a "released" PV, which you must clean up manually (`persistent-volumes.md:185-199`).
- **PVC vs StatefulSet deletion:** reclaim policy applies when a PVC is deleted. By default, deleting or scaling down a StatefulSet does **not** delete its volumes (`concepts/workloads/controllers/statefulset.md:47-64`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) needs the `StatefulSetAutoDeletePVC` feature gate and doesn't apply when a Pod is replaced after a node failure (`statefulset.md:387-436`).
- **Recommendation [C]:** use `Retain` for database data.

## 10. Prioritized rollout and validation checklist

1. Remove Secrets from Git, enable encryption at rest and verify it, and tighten RBAC, including Pod-creation rights (§8).
2. Confirm the CNI enforces NetworkPolicy, then apply default-deny with explicit app, database and DNS allows. Test both directions (§7).
3. Use a `Retain` class for database storage, or patch existing PVs, and check the StatefulSet retention policy (§9).
4. Set requests on every container and confirm Metrics Server is running (§5).
5. Add the startup, readiness and liveness probes (§3).
6. Raise the grace period, add a `preStop` drain, and test under load (§4).
7. Rollout settings: `maxUnavailable: 0`, `maxSurge: 1`; the PDB with `AlwaysAllow`; the zone spread constraint (§1–2).
8. Do a drain drill and a simulated zone loss, and watch for Pending Pods and the replica count.

**Limits still not guaranteed by these documents:**
- Availability during node or zone failure (`configure-pdb.md:148-156`).
- Whether 30 seconds, or any value, is enough to finish requests; this depends on the application (`pod-lifecycle.md:584-610`).
- Whether a third-party drain tool or autoscaler respects PDBs (`disruptions.md:92-131`).
- Whether the CNI enforces NetworkPolicy, and how it handles non-TCP/UDP/SCTP traffic (`network-policies.md:45-49`, `264-307`).
- Spread rebalancing after scale-down, and visibility of zones scaled to zero nodes (`topology-spread-constraints.md:605-623`).
- Database failover and stateful consistency, which these docs don't address [N].