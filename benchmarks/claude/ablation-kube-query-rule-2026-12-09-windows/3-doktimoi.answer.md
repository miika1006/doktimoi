# Decision memo: production readiness of the six-replica API design

**Source:** only the Kubernetes v1.32 documentation in `docs\`. All paths are relative to that folder.

**Verdict:** The design should not go to production as proposed. Three parts conflict with the documentation: `minAvailable: 5` together with `maxUnavailable: 2`, default-allow networking, and base64 Secrets in Git. Two more need changes or proof first: the 30-second grace period and storage that uses the default `Delete` reclaim policy.

Each finding below is labelled as one of: **Guarantee** (the docs promise it), **Config** (a setting the team chooses), **Prereq** (something that must already be in place), or **Not established** (the docs do not settle it). Anything marked *inference* is my own reasoning and has no citation.

---

### 1. PDB `minAvailable: 5`

- **Node failure.** **Guarantee (negative):** a node failure is an involuntary disruption (`concepts/workloads/pods/disruptions.md:21-34`). "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:130-131`). So the PDB does not guarantee five replicas when a node fails.
- **Node drain.** **Guarantee, conditional:** a drain is voluntary (`disruptions.md:47-50`). `kubectl drain` goes through the Eviction API, which can reject an eviction and retry until a timeout (`disruptions.md:107-116`). With 6 replicas and a minimum of 5, only one Pod can be evicted at a time (`disruptions.md:118-121`). **Prereq:** the tooling must call the Eviction API and not delete Pods directly (`disruptions.md:107-109`). The docs also recommend `AlwaysAllow` as the unhealthy-Pod eviction policy, so misbehaving Pods do not block a drain (`disruptions.md:138-141`).
- **Rolling update.** **Guarantee (negative):** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability can drop to 4 of 6 (`concepts/workloads/controllers/deployment.md:1189-1199`). That directly contradicts the intent of `minAvailable: 5`.
- **Recommendation (Config):** set `maxUnavailable: 0` and `maxSurge: 1`. Surge cannot be 0 when `maxUnavailable` is 0 (`deployment.md:1201-1206`; `reference/kubernetes-api/workload-resources/deployment-v1.md:79-111`). Keep the PDB to protect against drains, and keep enough spare capacity for replacements (`tutorials/stateful-application/zookeeper.md:1136-1153`).

### 2. Spreading across zones

- **Config:**
  - `topologyKey: topology.kubernetes.io/zone`. Nodes that share the same value of this label form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:95-126`).
  - `maxSkew: 1`, which allows at most a difference of 1 from the global minimum (`topology-spread-constraints.md:76-93`). With 6 replicas this gives 2/2/2.
- **`DoNotSchedule` vs `ScheduleAnyway`:**
  - `DoNotSchedule` (the default) leaves a Pod unscheduled if placing it would break the constraint.
  - `ScheduleAnyway` still schedules the Pod and only prefers domains that reduce skew (`topology-spread-constraints.md:122-126`). That preference is weighed together with other scheduling priorities (`topology-spread-constraints.md:335-354`).
- **When a zone is unavailable:**
  - *Inference:* with `DoNotSchedule`, replacement Pods may stay Pending instead of piling into the healthy zones.
  - **Not established:** the scheduler knows zones only from existing nodes. A zone scaled to zero nodes is not considered (`topology-spread-constraints.md:605-623`).
  - **Not established:** the constraint is not guaranteed to hold after Pods are removed, for example after a scale-down (`topology-spread-constraints.md:605-609`).
  - *Option:* `minDomains: 3` with `DoNotSchedule` treats the global minimum as 0 when fewer than 3 domains are eligible (`topology-spread-constraints.md:95-117`).

### 3. Probes for slow startup

- **startupProbe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time. In the docs' example, 30 × 10 gives 300 seconds before the container is killed (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **When the other probes start (Guarantee):** liveness and readiness probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:474-500`; `reference/kubernetes-api/workload-resources/pod-v1.md:1014-1028`).
- **When traffic stops:** when the readiness probe fails, the Pod's IP is removed from the endpoints of matching Services. Before the initial delay, readiness counts as `Failure` (`pod-lifecycle.md:485-490`).
- **When the container restarts:** when the liveness or startup probe fails, the kubelet kills the container and the restart policy applies (`pod-lifecycle.md:479-497`).
- **Config:** use a readiness check that reflects whether the API can serve. Use a liveness check that detects deadlock only. *Inference:* it should not depend on the database, so a database outage does not restart all six replicas.

### 4. Termination order and the 30-second grace period

1. Deletion records the grace period. The kubelet sees the Pod is terminating and begins shutdown (`pod-lifecycle.md:565-590`).
2. The `preStop` hook runs first. The default grace period is 30 seconds. If `preStop` is still running when it expires, the kubelet grants one extra 2 seconds (`pod-lifecycle.md:592-601`).
3. SIGTERM goes to process 1 of each container, in arbitrary order (`pod-lifecycle.md:603-610`).
4. At the same time, the endpoints stay in EndpointSlices with `terminating` set and `ready=false`. `serving` still shows whether the Pod is actually ready (`pod-lifecycle.md:612-633`; `concepts/services-networking/endpoint-slices.md:86-117`).
5. When the grace period expires, the container gets SIGKILL and the Pod object is removed (`pod-lifecycle.md:636-646`).

- **Is 30 seconds enough? Not guaranteed.** The grace-period clock covers both `preStop` and SIGTERM handling. Long requests that run past it are killed. The docs say that a `preStop` needing more time requires raising `terminationGracePeriodSeconds` (`pod-lifecycle.md:599-601`).
- **Config:** set the grace period above the longest request plus the `preStop` delay, and handle SIGTERM by draining in-flight requests. Evictions honor this setting (`disruptions.md:143-145`).

### 5. Resources

- **Requests:** a container may use more than its request if the node has room (`concepts/configuration/manage-resources-containers.md:27-34`).
- **CPU limit:** enforced by throttling; it is a hard limit (`manage-resources-containers.md:43-46`).
- **Memory limit:** enforced reactively by OOM kills, only under memory pressure (`manage-resources-containers.md:48-54`).
- **Limit without a request:** the limit is copied as the request (`manage-resources-containers.md:63-67`).
- **Effect on HPA:** if any container lacks a CPU request, the Pod's CPU utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-105`).
- **Config:** set a CPU request on every container, including sidecars, and set a memory limit.

### 6. HPA behavior

- **Pods treated as not yet ready:** a Pod counts as not yet ready if it became ready within `--horizontal-pod-autoscaler-initial-readiness-delay` (default 30 seconds). Readiness transitions within `--horizontal-pod-autoscaler-cpu-initialization-period` (default 5 minutes) of start count as the first one (`horizontal-pod-autoscale.md:167-178`).
- **Missing metrics:** these Pods are assumed to use 100% of the target on a scale-down and 0% on a scale-up.
- **Not-yet-ready Pods:** on a scale-up they are assumed to use 0%.
- **Why scaling differs from the raw ratio:** after these adjustments the ratio is recalculated. If it reverses direction or falls within tolerance, nothing happens. The HPA status still reports the original, unadjusted utilization (`horizontal-pod-autoscale.md:180-202`).
- **Defaults:** scale-down uses a 300-second stabilization window. Scale-up has no window and adds up to 100% or 4 Pods every 15 seconds (`horizontal-pod-autoscale.md:455-486`).
- *Inference:* slow startup delays the capacity that a scale-up adds.

### 7. Least-privilege networking

- **Prereq:** the network plugin must implement NetworkPolicy. Without it, policies have no effect (`concepts/services-networking/network-policies.md:45-49`).
- **Isolation:** a Pod becomes isolated in a direction only when some policy selects it with that `policyType`. Allowed traffic is the union of the policies (they are additive), and reply traffic is implicitly allowed (`network-policies.md:51-78`).
- **Both ends:** a connection needs egress allowed at the source and ingress allowed at the destination (`network-policies.md:79-81`).
- **Plan:**
  - Default-deny ingress and egress (`network-policies.md:214-262`).
  - Then allow: Service clients to the API port, the API to the database port, and DNS.
  - The docs recommend a deny-by-default policy plus a rule allowing DNS (`concepts/security/multi-tenancy.md:208-224`). *Inference:* without that rule, denying egress breaks name resolution.
- **Not established:** only TCP, UDP and SCTP are guaranteed to be covered. ICMP behavior depends on the plugin (`network-policies.md:264-279`).

### 8. Secrets

- **Base64 is not protection.** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them (`concepts/configuration/secret.md:37-41`). *Inference:* base64 in Git is effectively plaintext.
- **Required steps:**
  - Enable encryption at rest.
  - Set least-privilege RBAC.
  - Restrict Secret access to specific containers.
  - Consider an external Secret store (`secret.md:44-49`).
- **Why Pod creation matters:** anyone who can create a Pod in the namespace, or indirectly a Deployment, can read every Secret in that namespace (`secret.md:41-43`). Treat workload-creation rights as Secret-read rights.

### 9. Storage reclaim policy

- **Defaults:** dynamically provisioned PVs take their reclaim policy from the StorageClass, and the default is `Delete` (`concepts/storage/storage-classes.md:126-135`).
- **Changing the StorageClass:** the docs say that if the class is not configured correctly, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`). *Inference:* changing a StorageClass does not change existing PVs; each PV must be patched. The linked task page is not in the corpus.
- **`Retain` vs `Delete`:**
  - With `Retain`, deleting the PVC leaves the PV "Released" with its data, and cleanup is manual (`persistent-volumes.md:185-199`).
  - With `Delete`, both the PV and the external storage asset are removed (`persistent-volumes.md:201-206`).
- **PVC deletion vs StatefulSet deletion or scaling:**
  - Deleting or scaling down a StatefulSet does not delete volumes by default (`concepts/workloads/controllers/statefulset.md:47-64`).
  - `persistentVolumeClaimRetentionPolicy` `whenDeleted`/`whenScaled` both default to `Retain` (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-143`).
  - These policies apply only to StatefulSet deletion or scale-down, not to replacement after a node failure (`statefulset.md:417-421`).
  - Once a PVC is deleted, the PV's reclaim policy decides what happens to the data.
- **Recommendation:** use `Retain` for the database.

### 10. Prioritized rollout and validation checklist

1. Encrypt Secrets at rest, remove them from Git, and tighten RBAC, including who can create Pods or Deployments (`secret.md:37-49`).
2. Confirm the CNI enforces NetworkPolicy. Apply default-deny, then allow ingress, the database and DNS (`network-policies.md:45-81`).
3. Set the rollout to `maxUnavailable: 0` and `maxSurge: 1`, and keep the PDB with the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:133-141`).
4. Add startup, readiness and liveness probes (`configure-liveness-readiness-startup-probes.md:311-347`).
5. Size the grace period to the longest request, and add a SIGTERM drain and a `preStop` hook (`pod-lifecycle.md:592-601`).
6. Set CPU requests on every container and a memory limit (`horizontal-pod-autoscale.md:89-105`).
7. Add a zone spread with `maxSkew: 1` (`topology-spread-constraints.md:76-126`).
8. Patch existing PVs to `Retain` and verify the reclaim policy on each PV (`persistent-volumes.md:201-210`).
9. Validate everything with a drain test, a rolling-update test, a test with one zone down, and a load test.

**Limits these documents do not guarantee (need application or cluster validation):**

- **Node failure:** the PDB cannot stop availability dropping below five (`disruptions.md:130-131`).
- **Long requests:** in-flight requests can be cut off at SIGKILL. Measure the real tail latency (`pod-lifecycle.md:636-640`).
- **Load balancers:** whether a load balancer honors `serving` on terminating endpoints depends on it (`endpoint-slices.md:105-117`).
- **Zone outage:** zone placement, and capacity during an outage or a zone scaled to zero, depend on the node autoscaler (`topology-spread-constraints.md:605-623`).
- **CNI:** protocols other than TCP, UDP and SCTP behave as the CNI decides (`network-policies.md:273-279`).
- **Database:** whether it handles connection surges from HPA scale-ups. The docs do not address this at all.