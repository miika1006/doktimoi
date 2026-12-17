# Decision memo: six-replica API, three zones, Kubernetes v1.32

**Recommendation:** Don't approve the design as written. Several of its parts conflict with each other. The rollout setting breaks the disruption budget. The security posture (default-allow networking, Secrets in Git) is not acceptable. The storage design is missing a deliberate reclaim policy. All paths below are relative to `docs/`, and line ranges are inclusive.

Labels used: **[G]** a documented guarantee, **[C]** a configuration choice, **[P]** a prerequisite, **[N]** something these documents do not establish.

---

**1. Does the PDB guarantee five available replicas?** No.
- **Node failure:** this is an involuntary disruption. PDBs "cannot prevent" these, though they "do count against the budget" [G] (`concepts/workloads/pods/disruptions.md:130-131`). Losing a node, or a zone holding two Pods, can leave four or fewer.
- **Node drain:** `kubectl drain` goes through the Eviction API, which honours the PDB. With `.spec.replicas: 6` and `minAvailable: 5`, only one Pod can be evicted at a time [G] (`disruptions.md:107-121`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:62-65`). With the default `IfHealthyBudget` policy, a Pod that never becomes ready can block the drain. The docs recommend `AlwaysAllow` [C] (`disruptions.md:138-141`; `tasks/run-application/configure-pdb.md:248-273`).
- **Rolling update:** Pods taken down by a rollout count against the budget, but Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). `maxUnavailable: 2` lets availability fall to four, below the PDB [G] (`concepts/workloads/controllers/deployment.md:1191-1199`).
- **Recommendation [C]:** use `maxUnavailable: 0` and `maxSurge: 1` (or 2). Both are allowed as long as they are not both 0 (`deployment.md:1194, 1203-1211`). Add `minReadySeconds` (`deployment.md:1325`) and budget for surge capacity (`deployment.md:329-330`).

**2. How to spread across zones.** Set `topologyKey: topology.kubernetes.io/zone` and `maxSkew: 1` (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122, 527-529`).
- With `DoNotSchedule` (the default), `maxSkew` is a hard cap on the difference from the global minimum, and a Pod that would break it is not scheduled. With `ScheduleAnyway`, the scheduler only prefers placements that reduce skew [G] (`:82-93, 124-126`).
- If a zone is lost, `DoNotSchedule` may leave replacement Pods Pending. The fixes are a larger `maxSkew` or `ScheduleAnyway` (`:345-350, 422-423`).
- Domains are discovered only from existing nodes, so a zone scaled to zero nodes is invisible to the scheduler (`:614-619`). Nothing rebalances Pods after they are removed or scaled down (`:607-611`).
- **Recommendation [C]:** a zone constraint with `ScheduleAnyway`, plus a per-node constraint, so a zone outage doesn't stop Pods from being rescheduled. **[N]** The docs don't say how nodes that are NotReady but still present count toward skew; test this.

**3. Probes for slow startup.**
- **Startup probe:** set `failureThreshold × periodSeconds` to cover the worst-case startup [C] (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`). Until it succeeds, all other probes are disabled. If it fails, the container is killed [G] (`concepts/workloads/pods/pod-lifecycle.md:492-497`; probes doc `:31-35, 398-402`).
- **Readiness probe:** runs for the container's whole life. When it fails, the Pod's IP is removed from Service endpoints, so traffic stops but nothing restarts [G] (`pod-lifecycle.md:485-490`; probes doc `:360-362`).
- **Liveness probe:** a failure kills and restarts the container [G] (`pod-lifecycle.md:479-483`). Keep it limited to genuine deadlock. A careless liveness probe can cause cascading restarts under load (probes doc `:37-48`).
- Readiness may also check backend dependencies (`pod-lifecycle.md:524-528`). **[N]** Whether a database outage should mark every replica unready at once is an application decision.

**4. Termination order.**
1. Deletion records the grace period. The `preStop` hook runs first, and the grace-period clock is already running during it.
2. If `preStop` is still running when the period expires, it gets a one-off 2-second extension (`pod-lifecycle.md:584-601`).
3. Then TERM is sent to each container's process 1, in no guaranteed order across containers (`:572, 603-610`).
4. At the same time, endpoints are marked terminating. `ready` becomes false and `serving` shows the Pod's actual readiness (`:612-632`; `concepts/services-networking/endpoint-slices.md:89-115`).
5. When the period expires, SIGKILL is sent (`:636-639`).

Thirty seconds is only the default (`:594`), not a guarantee that requests finish. Long requests that run past the clock are killed. **[C]** Set `terminationGracePeriodSeconds` to at least the `preStop` delay plus the longest request plus a margin.

**5. Resources.**
- **[G]** CPU limits are enforced by throttling and memory limits by OOM kills. Memory enforcement is reactive (`concepts/configuration/manage-resources-containers.md:43-53`).
- A limit set without a request becomes the request (`:63-67`).
- If any container lacks a CPU request, CPU utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **[C]** Set CPU requests on every container, and set memory requests and limits. **[N]** The right CPU limit, given the risk of throttling long requests, has to be found by load testing.

**6. HPA behaviour.**
- Pods with missing metrics are set aside. They are then counted as using 100% of the target on scale-down and 0% on scale-up (`horizontal-pod-autoscale.md:160-161, 183-186`).
- Not-yet-ready Pods are set aside and counted as 0% on scale-up (`:163-178, 188-191`). The defaults are a 30s readiness delay and a 5-minute CPU initialization period.
- A 0.1 tolerance can suppress small changes, and a recalculated ratio that reverses direction cancels the scale action (`:145-147, 193-197`).
- Downscale stabilization defaults to 5 minutes and uses the highest recommendation in that window (`:213-218, 480-484`). So actual scaling differs from the raw ratio.
- **[P]** A metrics API must be available, usually Metrics Server (`:113-118`).
- **[C]** Set the HPA's `minReplicas` to at least 6 so the fixed `minAvailable: 5` never consumes most of the fleet.

**7. Least-privilege networking.**
- Start with default-deny ingress and egress (`concepts/services-networking/network-policies.md:234-262`).
- Isolation is per direction, and applies only once a policy selecting the Pod lists that direction (`:51-73`).
- Policies are additive; allowed traffic is the union of all applicable policies (`:75-77`). A connection needs both the source's egress and the destination's ingress to allow it (`:79-81`).
- Allow: ingress from the ingress/load-balancer tier to the API port, egress from the API to the database port, and ingress on the database from the API.
- **[N]** The network-policies document doesn't mention DNS. But default-deny egress blocks all UDP/TCP, including lookups (`:275-276`), so explicitly allow egress to the cluster DNS Pods on port 53, UDP and TCP.
- **[P]** Without a supporting CNI plugin, policies "will have no effect" (`:16, 47-49`). Enforcement can lag after a policy is created (`:362-380`). Behaviour for non-TCP/UDP traffic is undefined (`:266-279`).

**8. Secrets.** Base64 is not protection; it is "obscured but not secret" (`concepts/configuration/secret.md:306`).
- Secrets are unencrypted in etcd by default (`secret.md:35-48`).
- **[P]** Encryption at rest needs `--encryption-provider-config` with a non-`identity` first provider. `identity` gives no confidentiality, and existing data has to be migrated (`tasks/administer-cluster/encrypt-data.md:60-73, 234-235`).
- **RBAC:** `get`, `list`, and `watch` all reveal Secret contents (`concepts/security/rbac-good-practices.md:93-98`).
- Anyone who can create Pods or Deployments can read any Secret in the namespace and act as any ServiceAccount there (`secret.md:38-40`; `rbac-good-practices.md:100-113`).
- **[C]** Remove Secrets from Git and use an external store or encrypted delivery (`secret.md:48`). Narrow both Secret-read and workload-create rights.

**9. Storage reclaim.**
- Dynamically provisioned PVs inherit the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`).
- `Delete` removes the PV and the backing storage asset when the claim is released. `Retain` keeps the PV in Released state for manual cleanup (`concepts/storage/persistent-volumes.md:179-210`).
- To change an existing PV, it "must be edited or patched after it is created" (`persistent-volumes.md:207-210`). This implies a class change doesn't rewrite existing PVs. **[N]** No page in the corpus states that outright, and the linked change-PV-reclaim-policy task page isn't in the corpus.
- Deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). The optional `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) controls PVC deletion. Once a PVC is deleted, the PV's reclaim policy decides the data's fate (`statefulset.md:389-415`).
- **[C]** Use `Retain` for database volumes and patch any existing `Delete` PVs.

**10. Prioritized checklist.**
1. **[P]** Confirm the CNI enforces NetworkPolicy. Apply default-deny, then the API, database, and DNS allows. Test both ends of each connection.
2. **[P]** Enable encryption at rest and verify existing Secrets were migrated. Remove Secrets from Git. Audit RBAC for Secret access and workload creation.
3. **[C]** Set the storage class to `Retain` and patch existing PVs. Confirm the StatefulSet retention policy.
4. **[C]** Use `maxUnavailable: 0`, `maxSurge: 1-2`, `minReadySeconds`, and a PDB with `unhealthyPodEvictionPolicy: AlwaysAllow`.
5. **[C]** Configure startup, readiness, and liveness probes; `preStop`; and a grace period long enough for the longest request.
6. **[C]** Set CPU and memory requests. Set HPA `minReplicas ≥ 6` and verify the metrics pipeline.
7. **[C]** Add zone and node spread constraints, then run a drill: drain a node and simulate losing a zone.

**Limits still to validate** (these documents don't guarantee them):
- Worst-case startup time and longest request duration, which determine the probe thresholds and the grace period.
- Whether the remaining zones have capacity for surge Pods and Pods displaced from a failed zone; the docs only discuss domain discovery (`topology-spread-constraints.md:614-623`).
- Whether the application handles SIGTERM correctly, and whether load balancers respect `serving`/`terminating`.
- The database's connection limits as the HPA scales out, and its own high availability.
- How long the CNI takes to enforce policies (`network-policies.md:380`).
- What voluntary disruptions the provider runs automatically (`disruptions.md:81-89`).