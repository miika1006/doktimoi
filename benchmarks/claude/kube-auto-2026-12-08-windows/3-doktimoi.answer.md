# Decision memo: production readiness review of the six-replica API

**Scope and method.** This review uses only the supplied Kubernetes v1.32 documentation. All paths are relative to `docs/`. Each point is labelled as a **Guarantee** (behaviour the docs state), a **Config** (a choice the team makes), a **Prereq** (something that must already be in place), or **Not established** (the docs do not show it). Points marked *Inference* are my own reasoning and have no citation.

**Verdict:** The design is **not ready as proposed.** Three proposals need to change before production: the rollout setting, networking, and Secrets handling. Storage retention needs an explicit decision.

---

### 1. Does the PDB keep five replicas available?

- **Node failure:** No. **Guarantee:** a PDB cannot prevent involuntary disruptions, although they do count against the budget (`concepts/workloads/pods/disruptions.md:92-131`).
- **Node drain:** Mostly yes. **Guarantee:** a drain goes through the Eviction API, which can reject an eviction. `kubectl drain` then retries until a timeout. With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time (same lines). Evicted Pods still terminate gracefully (`disruptions.md:133-145`). **Config:** the docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy, because by default a drain waits until the Pods are healthy (same lines).
- **Rolling update:** No. **Guarantee:** a Deployment's rollout is not limited by PDBs, but the Pods it takes down count against the budget (`disruptions.md:133-145`). With `maxUnavailable: 2`, availability can drop to 4 of 6 (`concepts/workloads/controllers/deployment.md:1189-1212`).
- **Recommended rollout:** `maxUnavailable: 0` with `maxSurge: 1` (or 2). Setting `maxUnavailable` to 0 is allowed only when `maxSurge` is not 0 (`deployment.md:1189-1212`).
- **Capacity note:** Terminating Pods are not counted as available, so during a rollout total resource use can exceed `replicas + maxSurge` until the grace period ends. Budget node capacity for this (`deployment.md:327-332`).

### 2. Spreading replicas across zones

- **Config:** set `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1` and `whenUnsatisfiable: DoNotSchedule`.
  - Each zone value is one domain (`reference/kubernetes-api/workload-resources/pod-v1.md:209-263`).
  - With `DoNotSchedule`, `maxSkew` is the largest allowed difference between a zone's matching Pod count and the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:76-93`).
  - `ScheduleAnyway` only prefers zones that reduce the skew. That preference is weighed together with other scheduling priorities, so it keeps Pods schedulable but does not enforce the spread (`topology-spread-constraints.md:335-354`).
  - `DoNotSchedule` is the default (`pod-v1.md:209-263`).
- **Guarantee:** the scheduler will not make the spread *more* uneven, but the cluster can still be uneven (`pod-v1.md:209-263`).
- **Not established:** the spread is not maintained when Pods are removed. The scheduler also learns zones only from existing nodes, so a zone scaled to zero nodes is not considered (`topology-spread-constraints.md:605-623`).
- **When a zone is unavailable** (*Inference*): if the zone still counts as an eligible domain, replacement Pods under `DoNotSchedule` may stay Pending, and the PDB still cannot prevent the loss. Losing one zone takes 2 of the 6 replicas, which already breaks the five-replica target.

### 3. Probes for slow startup

- **Startup probe:** liveness and readiness probes are disabled until the startup probe succeeds. If the startup probe fails, the container is killed and its restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:474-500`).
  - **Config:** size `failureThreshold × periodSeconds` to cover the worst-case startup. For example, 30 × 10 gives 300 seconds (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **When traffic stops:** when the readiness probe fails, the Pod's IP is removed from the Service endpoints. Readiness defaults to `Failure` before its initial delay (`pod-lifecycle.md:474-500`).
- **When a container restarts:** when the liveness probe fails, the kubelet kills the container (same lines).
- **Recommendation:** use the same low-cost endpoint for liveness as for readiness, but give liveness a higher `failureThreshold`. The Pod then shows as not ready before it is killed (`configure-liveness-readiness-startup-probes.md:1-41`).
- **Caution (*Inference*):** the liveness check should not depend on the database. Otherwise a database outage would restart every replica.

### 4. Termination order, and whether 30 seconds is enough

**Guarantees** (`pod-lifecycle.md:570-610`, `636-645`):

1. The grace period starts when the Pod is marked as terminating. The default is 30 seconds.
2. The `preStop` hook runs first, inside the grace period. If the hook is still running when the period expires, the kubelet adds a one-off 2-second extension.
3. SIGTERM is sent next. Containers receive it in arbitrary order.
4. When the grace period expires, SIGKILL is sent to any remaining processes.

**Service endpoints:** in parallel, the control plane evaluates removing the Pod from EndpointSlices. A terminating endpoint has `ready=false`, so it gets no new regular traffic. Its `serving` condition shows whether it can still finish in-flight work (`pod-lifecycle.md:612-634`).

**Answer:** No, 30 seconds is not guaranteed to finish requests. If `preStop` plus draining takes longer than the grace period, `terminationGracePeriodSeconds` must be raised (`pod-lifecycle.md:570-610`). **Not established:** the longest request time, and how fast clients and load balancers react to endpoint changes.

### 5. Resources

- **CPU limits:** enforced by throttling. A container cannot use more CPU than its limit (`concepts/configuration/manage-resources-containers.md:27-67`).
- **Memory limits:** enforced reactively by OOM kills. A container can go over its limit and may then be killed (same lines).
- **Request defaulting:** if a limit is set without a request, and nothing else sets a default, the request is copied from the limit (same lines).
- **Trade-offs:** CPU limits can interfere with autoscaling, and a memory limit higher than the request exposes the node to OOM (`concepts/security/security-checklist.md:138-152`).
- **HPA dependency:** HPA computes CPU utilization as a percentage of each container's request. If any container lacks a CPU request, utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-118`).
- **Config:** set CPU requests on every container, including sidecars.

### 6. HPA behaviour

**Guarantees** (`horizontal-pod-autoscale.md:120-165`, `167-202`):

- **Pods set aside:** Pods being deleted and failed Pods are ignored. Pods with missing metrics, and (for CPU) Pods that are not yet ready, are set aside.
- **Missing metrics:** assumed to be 100% of target when scaling down and 0% when scaling up.
- **Not-yet-ready Pods:** assumed to be at 0% when scaling up.
- **No action:** if this adjustment reverses the scaling direction, or the ratio falls within the 0.1 tolerance, nothing happens.
- **Readiness windows:** the initial-readiness window is 30 seconds by default and the CPU initialization period is 5 minutes. Both interact with slow startup.
- **Reported value:** the status shows the original, unadjusted utilization.

**Default behaviour** (`horizontal-pod-autoscale.md:455-486`): scale-down uses a 300-second stabilization window. Scale-up has none, and may add up to 4 Pods or 100% of current replicas every 15 seconds.

For these reasons, actual scaling can differ from the raw `ceil(current × ratio)` value.

### 7. Least-privilege networking

- **Prereq:** NetworkPolicy works only with a network plugin that enforces it. Without one, the policies have no effect (`concepts/services-networking/network-policies.md:45-49`).
- **Isolation is per direction** (`network-policies.md:51-81`):
  - A Pod is isolated for ingress or egress only when some policy selects it with that type.
  - Policies are additive: the allowed connections are the union of all applicable policies.
  - A connection needs both the source's egress and the destination's ingress to allow it.
  - Reply traffic is allowed automatically.
- **Config:**
  - Start from a default-deny policy for both ingress and egress (`network-policies.md:254-262`).
  - Add an allow rule for DNS (`concepts/security/multi-tenancy.md:208-222`).
  - Add ingress from the Service's clients only, and egress only to the database port.
  - The database side needs a matching ingress allow.
- **Limits:**
  - Deny rules are guaranteed only for TCP, UDP and SCTP. ICMP behaviour is undefined.
  - `endPort` and SCTP depend on plugin support (`network-policies.md:264-307`).
  - By default, Pod traffic is also unencrypted (`multi-tenancy.md:208-222`).

### 8. Secrets

**Base64 is not protection.** It is encoding; the docs call such a value "obscured but not secret" (`concepts/configuration/secret.md:302-307`).

By default (`secret.md:1-53`):

- Secrets are stored unencrypted in etcd.
- Anyone with API or etcd access can read them.
- Anyone who can create a Pod in a namespace, even indirectly by creating a Deployment, can read every Secret in that namespace.

**Required steps:**

- Enable encryption at rest.
- Grant least-privilege RBAC on Secrets.
- Restrict which containers can access each Secret.
- Consider an external secret store (`secret.md:1-53`).
- For RBAC: use namespace-scoped RoleBindings, no wildcards, and avoid `cluster-admin` and `system:masters` (`concepts/security/rbac-good-practices.md:1-60`).

**Remove plaintext-equivalent Secrets from Git.** *Inference:* encryption at rest does not protect a copy stored in Git.

### 9. Reclaim policy and persistent volumes

- **New PVs:** dynamically provisioned PVs take the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`).
- **Existing PVs:** to change their policy, edit or patch each PV after it is created (`concepts/storage/persistent-volumes.md:201-210`). *Inference:* changing the StorageClass does not change existing PVs.
- **Retain:** after the PVC is deleted, the PV becomes "Released". Its data must be cleaned up by hand and the asset deleted manually (`persistent-volumes.md:185-199`).
- **Delete:** removes both the PV and the external storage asset (`persistent-volumes.md:201-210`).
- **PVC deletion:** triggers the PV's reclaim policy.
- **StatefulSet deletion or scale-down:** does not delete volumes by default (`concepts/workloads/controllers/statefulset.md:47-64`). `persistentVolumeClaimRetentionPolicy` with `whenDeleted` or `whenScaled` set to `Delete` changes this (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-157`).
- **Config:** for database data, set `Retain` and patch any existing `Delete` PVs.

### 10. Prioritized checklist

1. Confirm the network plugin enforces NetworkPolicy. Apply default-deny, then the DNS, client and database allows. Test both ends of each connection (Q7).
2. Enable encryption at rest, tighten RBAC (including who can create Pods), and remove Secrets from Git (Q8).
3. Set `maxUnavailable: 0` and `maxSurge: 1`, keep `minAvailable: 5`, and set `AlwaysAllow` for unhealthy-Pod eviction (Q1).
4. Add zone topology spread constraints (Q2).
5. Add startup, readiness and liveness probes sized to measured startup time (Q3).
6. Measure `preStop` time, draining time and the longest request, then set the grace period from those numbers (Q4).
7. Set CPU requests on every container and decide on memory limits (Q5).
8. Load-test HPA, including its behaviour while Pods start slowly (Q6).
9. Audit PV reclaim policies (Q9).
10. Validate with node drains, a zone outage, a rollout and a scale event.

**Limits that still need validation, because the docs do not guarantee them:**

- Availability during node or zone failure. A PDB cannot prevent it (`disruptions.md:92-131`).
- Whether requests finish within the grace period (`pod-lifecycle.md:570-610`).
- Whether the cluster's network plugin enforces NetworkPolicy and supports the features used (`network-policies.md:45-49`, `264-307`).
- Whether zones are discovered and the spread rebalances after scale-down (`topology-spread-constraints.md:605-623`).
- The database's own failover and connection limits. The docs do not establish these at all.