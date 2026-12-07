# Decision memo: API Deployment production review (Kubernetes v1.32 docs)

**Verdict: do not approve as proposed.** Four parts of the design conflict with the documentation: `minAvailable: 5` combined with `maxUnavailable: 2`, the default-allow network, base64 Secrets kept in Git, and relying on the default `Delete` reclaim policy for database storage. The remaining items depend on how they are configured and on validation the docs can't provide.

Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs. All paths are under `docs/`.

---

### 1. PDB coverage
- **Node failure: not covered.** A PDB "can only protect against voluntary evictions", and a node failure can push availability below the budget (`tasks/run-application/configure-pdb.md:148-156`). Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:93-131`). [G: no protection]
- **Node drain: covered, if the tool uses the Eviction API.** `kubectl drain` evicts Pods and retries rejected requests (`concepts/workloads/pods/disruptions.md:93-131`; `reference/kubectl/generated/kubectl_drain/_index.md:22-37`). With 6 replicas and `minAvailable: 5`, one Pod can be evicted at a time. Evicted Pods still get their full termination grace period (`disruptions.md:133-145`). The docs recommend the `AlwaysAllow` unhealthy-pod eviction policy so that misbehaving Pods don't block a drain (`disruptions.md:133-145`). Preemption honours PDBs only on a best-effort basis (`concepts/scheduling-eviction/pod-priority-preemption.md:230-238`).
- **Rolling update: not covered.** Deployments "are not limited by PDBs when doing rolling upgrades", although Pods taken down by the rollout count against the budget (`disruptions.md:133-145`). With `maxUnavailable: 2`, only 4 Pods may be available (`concepts/workloads/controllers/deployment.md:1183-1199`), and any drain during the rollout will be blocked.
- **Recommendation [C]:** set `maxUnavailable: 0` and `maxSurge: 1`. `maxUnavailable` can't be 0 if `maxSurge` is also 0 (`deployment.md:1183-1199`). Expect the Pod count to exceed `replicas + maxSurge` while old Pods are terminating (`deployment.md:327-332`), so leave capacity headroom.

### 2. Zone spreading
- `topologyKey` names a node label, and each value of that label is one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:95-140`). Use the zone label with `maxSkew: 1`. With `DoNotSchedule`, `maxSkew` limits the gap between any domain and the global minimum. With `ScheduleAnyway`, the scheduler only prefers placements that reduce skew (`topology-spread-constraints.md:76-93`). `DoNotSchedule` is the default (`:95-140`).
- **When a zone is unavailable:** the docs don't describe zone-outage behaviour directly [N]. They do say that domains are discovered from existing nodes, so a zone with zero nodes isn't counted (`:605-623`). Because skew is measured against the global minimum, `DoNotSchedule` can leave replacement Pods Pending; that is an inference, not stated in the docs. `ScheduleAnyway` lets replacements land in the surviving zones. Spreading is also not maintained after Pods are removed (`:605-623`).
- **Recommendation [C]:** use `DoNotSchedule` for the zone constraint only after testing how Pods behave when a zone is lost. Otherwise use `ScheduleAnyway`.

### 3. Probes for slow startup
- **Startup probe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time. The docs' example is 30 × 10 s = 300 s; after that the container is killed and subject to `restartPolicy` (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **When the other probes start:** "All other probes are disabled if a startup probe is provided, until it succeeds" (`concepts/workloads/pods/pod-lifecycle.md:474-500`).
- **When traffic stops:** a failed readiness probe removes the Pod's IP from Service endpoints. Readiness defaults to `Failure` before the initial delay (`pod-lifecycle.md:474-500`).
- **When a container restarts:** a failed liveness probe kills the container (`pod-lifecycle.md:474-500`). Give liveness a higher `failureThreshold` than readiness so the Pod is marked not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).

### 4. Termination order
- Sequence [G]: the Pod is marked Terminating, then the `preStop` hook runs, inside the grace period (default 30 s), and gets a one-time 2-second extension if it overruns. Then SIGTERM is sent, in arbitrary order across containers (`pod-lifecycle.md:584-610`). When the grace period expires, remaining processes get SIGKILL (`pod-lifecycle.md:634-660`).
- At the same time, the Pod's EndpointSlice entries stay in place but are marked `ready: false`, with `serving` showing actual readiness for draining (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:100-117`).
- **30 seconds is not guaranteed to finish requests.** The `preStop` hook and shutdown share one clock, and the docs say to raise `terminationGracePeriodSeconds` if `preStop` needs longer (`pod-lifecycle.md:584-610`). Set it from measured p99 request duration plus drain time [C].

### 5. Resources
- CPU limits are enforced by throttling and memory limits by OOM kills. Memory enforcement is reactive and happens only under memory pressure. If only a limit is set, the request is copied from it (`concepts/configuration/manage-resources-containers.md:28-67`). An over-limit container is OOMKilled and restarted (`tasks/configure-pod-container/assign-memory-resource.md:130-197`). With no memory limit, a container can use all node memory (`assign-memory-resource.md:304-314`).
- CPU limits "can have unintended effects on auto-scaling", and a memory limit higher than the request exposes the node to OOM (`concepts/security/security-checklist.md:138-152`).
- **Missing CPU requests break the HPA:** if any container in the Pod lacks a CPU request, CPU utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-121`). Set CPU requests on every container, including sidecars [P].

### 6. HPA behaviour
- **Missing metrics:** the average is recomputed assuming the affected Pods used 100% of target when scaling down and 0% when scaling up.
- **Not-yet-ready Pods:** they are treated as 0% on a scale-up. The relevant windows default to 30 s (initial readiness delay) and 5 min (CPU initialization period).
- If the recomputed ratio reverses direction or falls within tolerance, the HPA does nothing. HPA status still reports the raw value (`horizontal-pod-autoscale.md:167-202`).
- The default scale-down stabilization window is 300 s: the HPA uses the highest recommendation from the last 300 s. Scale-up has no window and is capped by policies (`horizontal-pod-autoscale.md:455-486`; `reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:90-170`). This is why actual scaling can differ from the raw ratio.
- Metrics Server is a separately installed add-on (`horizontal-pod-autoscale.md:89-121`) [P].

### 7. Least-privilege networking
- **CNI prerequisite [P]:** without a network plugin that implements NetworkPolicy, the objects have no effect (`concepts/services-networking/network-policies.md:45-49`).
- **Isolation model:** ingress and egress isolation are independent. A Pod becomes isolated in a direction once any policy selecting it lists that direction. Allow rules from multiple policies add together. A connection needs both the source's egress and the destination's ingress to allow it (`network-policies.md:51-81`).
- **Rollout:** apply default-deny for ingress and egress (`network-policies.md:214-222`, `:234-262`), then add specific allows: clients to the API port, API to the database port, and the database's ingress from the API. Guaranteed filtering covers only TCP, UDP and SCTP (`network-policies.md:254-279`).
- **DNS [N]:** the docs don't give a DNS egress example. Since egress isolation blocks everything not allowed (`:51-81`), it follows that you must explicitly allow egress to the cluster DNS service (`kube-dns` on 53/UDP and 53/TCP, `tasks/administer-cluster/dns-debugging-resolution.md:158-181`). That is an inference to test.

### 8. Secrets
- **Base64 is not protection.** Base64 values are "obscured but not secret" (`concepts/configuration/secret.md:240-307`). Secrets are stored unencrypted in etcd by default. Anyone who can create a Pod in the namespace can read any Secret there, including indirectly by creating a Deployment (`secret.md:35-53`).
- **Required steps:** enable encryption at rest, apply least-privilege RBAC, restrict which containers can access Secrets, and consider an external secret store (`secret.md:35-53`; `tasks/administer-cluster/securing-a-cluster.md:251-265`).
- **Encryption caveats:** existing objects must be re-encrypted, and a locally stored key only moderately improves security compared with KMS (`tasks/administer-cluster/encrypt-data.md:347-404`, `:590-593`).
- **Pod-create permission:** permission to create workloads implicitly grants access to Secrets and to every ServiceAccount in the namespace (`concepts/security/rbac-good-practices.md:100-120`).
- **Recommendation:** remove base64 Secrets from Git. The docs don't say what Git-side tooling to use instead [N].

### 9. Storage reclaim policy
- Dynamically provisioned PVs take the StorageClass's `reclaimPolicy`, which defaults to `Delete`. Manually created PVs keep the policy they were created with (`concepts/storage/storage-classes.md:126-135`).
- **Existing PVs:** the docs say that if the class doesn't match expectations, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`). So changing a StorageClass should not be relied on to change existing PVs; patch each PV. The linked change-reclaim-policy task page isn't in this corpus [N].
- **Retain vs Delete:** with `Retain`, the PV is kept as "Released" after its PVC is deleted, and cleanup is manual. With `Delete`, the external storage asset is removed as well (`persistent-volumes.md:185-210`).
- **StatefulSet deletion and scaling:** deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:47-64`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, both default `Retain`) can change this. It applies only to deletion and scale-down, not to Pod replacement after a node failure (`statefulset.md:387-436`). Deleting a PVC directly hands the outcome to the PV's reclaim policy.
- **Recommendation:** use `Retain` for database volumes.

### 10. Prioritized rollout and validation checklist
1. Confirm the CNI enforces NetworkPolicy. Apply default-deny, then the DNS, client, API and database allows, and test both directions of each connection (Q7).
2. Enable encryption at rest, re-encrypt existing Secrets, remove Secrets from Git, and tighten RBAC, including who can create Pods (Q8).
3. Patch database PVs to `Retain` and confirm the StatefulSet retention policy (Q9).
4. Set CPU and memory requests on every container, a memory limit equal to the request, and decide deliberately whether to set CPU limits. Confirm Metrics Server is installed (Q5, Q6).
5. Add a startup probe sized to measured worst-case startup, plus readiness and liveness probes (Q3).
6. Set `maxUnavailable: 0` and `maxSurge: 1`, keep the PDB at `minAvailable: 5` with `AlwaysAllow`, and reserve surge capacity (Q1).
7. Add zone spread constraints and run a drill that removes a zone (Q2).
8. Size the grace period and `preStop` from request-duration data, and test draining under load (Q4).

**Limits that need application or cluster validation, not covered by these docs:**
- Request durations actually finishing within the grace period.
- PDB availability during node or zone failures.
- The CNI's NetworkPolicy behaviour, including DNS and ICMP.
- Scheduling outcomes when a zone is lost or autoscaled to zero nodes.
- The database's own failover and consistency.
- HPA responsiveness given the 300 s window and not-ready dampening.
- Whether the storage backend supports `Delete`/`Retain` as expected.