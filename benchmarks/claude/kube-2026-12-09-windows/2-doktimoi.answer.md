I have the evidence I need and am writing the memo now.

# Decision memo: production API on Kubernetes v1.32

**Verdict:** Do not approve the design as proposed. The PDB and the rollout settings contradict each other. Default-allow networking and base64 Secrets in Git do not give least privilege. The 30-second grace period is a default, not a promise that requests finish. All paths below are relative to `docs/`.

Labels: **[G]** documented guarantee · **[C]** configuration choice · **[P]** prerequisite · **[N]** not established by these docs

---

### 1. Does the PDB guarantee five available replicas?

No, in all three cases.

- **Node failure:** this is an involuntary disruption. **[G]** A PDB cannot prevent it, but the lost Pods still count against the budget (`concepts/workloads/pods/disruptions.md:21-38`, `:92-131`).
- **Node drain:** this is a voluntary disruption. `kubectl drain` uses the Eviction API, which respects the PDB. Rejected evictions are retried until they succeed or a timeout is reached (`disruptions.md:39-61`, `:92-131`). **[G]** With `minAvailable: 5` of 6, evictions are allowed only while 5 or more *healthy* Pods remain (`tasks/run-application/configure-pdb.md:106-146`). In practice that means one eviction at a time. If a Pod is already unhealthy, the drain blocks. **[C]** The docs recommend `AlwaysAllow` for the Unhealthy Pod Eviction Policy (`disruptions.md:133-145`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:21-65`).
- **Rolling update:** **[G]** "workload resources (such as Deployment…) are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-145`). The proposed `maxUnavailable: 2` therefore allows 4 available Pods.

**Recommended rollout:** `maxUnavailable: 0, maxSurge: 1`. `maxSurge` cannot be 0 when `maxUnavailable` is 0, and the default for each is 25% (`concepts/workloads/controllers/deployment.md:1188-1206`). Together with readiness gating (Q3), this keeps 6 desired Pods available during the rollout.

**Capacity:** **[N]** The docs do not show that the cluster has room for a surge Pod in the right zone. That needs to be validated.

### 2. Zone spreading

Use `topologySpreadConstraints` with:
- `topologyKey: topology.kubernetes.io/zone`. Each label value is one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:116-126`; `reference/kubernetes-api/workload-resources/pod-v1.md:209-263`).
- `maxSkew: 1`.
- A `labelSelector` that matches the Deployment's Pods.

How the two modes differ:
- **DoNotSchedule** (the default): `maxSkew` is the largest allowed difference from the global minimum. The scheduler will not make the spread *more* uneven (`topology-spread-constraints.md:76-110`; `pod-v1.md:209-263`).
- **ScheduleAnyway:** the scheduler always places the Pod but prefers zones that reduce skew. That preference is weighed together with other scoring (`topology-spread-constraints.md:350-354`).

**[G]** Known limitations (`topology-spread-constraints.md:605-623`):
- Constraints are not re-enforced when Pods are removed.
- Zones are discovered only from existing nodes. A node pool scaled to zero is invisible until it has a node.

**When a zone is lost (inference):**
- 2 of the 6 Pods (2/2/2) are lost involuntarily. The PDB cannot prevent this.
- Under DoNotSchedule, replacement Pods may stay Pending if the failed zone still counts as an eligible domain.
- ScheduleAnyway trades that risk for imbalance.

**Choice:** DoNotSchedule for the zone key, ScheduleAnyway for hostname, plus spare capacity in each zone. **[N]** Whether a NotReady zone still counts as a domain is not established by these docs.

### 3. Probes for slow startup

- **[G]** If a `startupProbe` is set, all other probes are disabled until it succeeds. A startup or liveness failure makes the kubelet kill the container, which is then handled by its restart policy (`concepts/workloads/pods/pod-lifecycle.md:474-500`).
- **[G]** A readiness failure removes the Pod's IP from Service endpoints. That is the moment traffic stops. There is no restart. Readiness is `Failure` before the initial delay (`pod-lifecycle.md:474-500`).
- **[C]** Size the startup probe so that `failureThreshold × periodSeconds` covers the worst-case startup time. The documented example is 30 × 10 s = 300 s, after which the container is killed. Liveness takes over once startup succeeds (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`; `pod-lifecycle.md:544-549`).

**Recommendation:**
- A startup probe that covers worst-case startup.
- A readiness probe that checks whether the Pod can serve traffic.
- A cheap liveness probe that does not check the database. Making liveness depend on the database is inference: it would turn a database outage into restart loops.

### 4. Termination order

1. The Pod is marked as terminating.
2. The `preStop` hook runs. **[G]** The grace-period countdown starts *before* `preStop` runs (`pod-v1.md:1688-1713`). If the hook is still running when the grace period ends, the kubelet adds one 2-second extension (`pod-lifecycle.md:584-604`).
3. SIGTERM (or the image's STOPSIGNAL) goes to PID 1 in each container, in no guaranteed order (`pod-lifecycle.md:559-582`, `:604-610`).
4. At the same time, the endpoints become `terminating`, with `ready=false`, so load balancers stop sending regular traffic. `serving` can still show the Pod's real readiness (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:86-124`).
5. When the grace period expires, SIGKILL is sent and the Pod object is removed (`pod-lifecycle.md:636-648`).

**Is 30 seconds enough?** It is only the default (`pod-lifecycle.md:584-604`). Nothing guarantees that long requests finish. **[C]** Set `terminationGracePeriodSeconds` to at least preStop delay + longest request + margin. Evictions use the same setting (`disruptions.md:133-145`).

### 5. Resources

- **[G]** A CPU limit is enforced by throttling. A memory limit is enforced reactively by an OOM kill, which only happens under memory pressure (`concepts/configuration/manage-resources-containers.md:27-58`).
- **[G]** If only a limit is set, it is copied as the request unless an admission default applies (`manage-resources-containers.md:59-67`).
- **[G]** If any container has no CPU request, CPU utilization for the Pod is undefined and the HPA does nothing for that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-105`). Utilization is a percentage of requested CPU (`reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v1.md:57-92`).

**Recommendation:** set CPU and memory requests on *every* container, including sidecars, and set a memory limit. Whether to set a CPU limit is a choice **[C]**, and throttling it causes will lengthen long requests.

### 6. HPA behaviour

**[G]**
- Pods that are not yet ready are set aside. The readiness delay defaults to 30 s and the CPU initialization period to 5 min (`horizontal-pod-autoscale.md:167-178`).
- Pods with missing metrics are counted as 100% of target for a scale-down and 0% for a scale-up.
- During a scale-up, not-yet-ready Pods are assumed to use 0%.
- The ratio is then recalculated. If it reverses direction or falls within tolerance, nothing happens.
- The status still reports the raw average (`horizontal-pod-autoscale.md:180-202`).

**Stabilization:**
- Scale-down uses a 300-second window and takes the highest desired value from that window, roughly a rolling maximum (`horizontal-pod-autoscale.md:433-453`, `:455-486`).
- Scale-up has no window. By default it can add 4 Pods or 100% every 15 s (`:455-486`).

So the actual replica count can differ from the raw ratio. Slow startup makes scale-up lag further.

### 7. Least-privilege networking

**[G]**
- By default Pods are non-isolated in both directions.
- A policy that selects a Pod with `Ingress`/`Egress` in `policyTypes` isolates it in that direction.
- Allowed traffic is the union of all applicable policies. Policies are additive and do not conflict.
- A connection needs both the source Pod's egress and the destination Pod's ingress to allow it (`concepts/services-networking/network-policies.md:51-81`).
- **[P]** Policies have no effect unless the network plugin supports them (`network-policies.md:83-95`). Only TCP, UDP and SCTP are guaranteed. Support for `endPort` depends on the CNI (`:264-307`).

**Plan:**
1. Default-deny ingress and egress per namespace (`network-policies.md:214-262`; `concepts/security/security-checklist.md:52-70`).
2. Allow ingress from the Service's real clients.
3. Allow egress to the database, and to the database's ingress.
4. Allow egress for DNS.

**[N]** The docs searched give no DNS-specific rule. Allowing cluster DNS on port 53 is inference and must be tested. Whether NAT or rewriting happens before or after policy evaluation is undefined (`network-policies.md:142-203`).

### 8. Secrets

Base64 is not protection.

- **[G]** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them.
- Anyone who can create a Pod, or *indirectly* a Deployment, in the namespace can read every Secret in it.
- Required steps (`concepts/configuration/secret.md:1-53`):
  - Encryption at rest
  - Least-privilege RBAC
  - Per-container access
  - Consider an external secret store

Pod-creation rights are therefore Secret-read rights. Base64 Secrets in Git expose the values to everyone who can read the repository.

**[N]** The tooling for keeping Secrets out of Git is not covered by these docs.

### 9. Storage reclaim policy

- **[G]** A dynamically created PV takes the class's `reclaimPolicy` (default `Delete`). A manually created PV keeps the policy it was given (`concepts/storage/storage-classes.md:126-135`).
- Administrators set class parameters when they first create the class (`storage-classes.md:32-48`).
- An existing PV "must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`). **Inference:** changing the StorageClass does not change existing PVs. Patch each PV. **[N]** The page on changing a PV's reclaim policy is not in the corpus.

**Retain vs Delete:**
- **Retain:** after the PVC is deleted, the PV becomes "Released" with its data still there, and must be reclaimed by hand (`persistent-volumes.md:185-199`).
- **Delete:** removes both the PV and the external storage asset (`persistent-volumes.md:201-210`). A finalizer makes PV deletion wait until the backing storage is deleted (`:252-261`).

**StatefulSet:**
- Deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:47-64`).
- `persistentVolumeClaimRetentionPolicy.whenDeleted` and `whenScaled` both default to `Retain`. `Delete` removes the PVCs (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-140`; `statefulset.md:387-453`).
- Once a PVC is deleted, the PV's reclaim policy decides what happens to the data.

**Recommendation:** `Retain` for the database.

### 10. Prioritized rollout and validation checklist

1. **Secrets:** remove them from Git, rotate, enable encryption at rest, restrict RBAC including Pod and Deployment creation (Q8).
2. **Storage:** switch the database class to `Retain` and patch existing PVs. Verify each PV's policy with `kubectl describe pv` (Q9).
3. **Resources:** set requests and limits on all containers. Verify the HPA shows a utilization value (Q5).
4. **Probes:** startup, readiness and liveness. Measure worst-case startup first (Q3).
5. **Rollout and PDB:** `maxUnavailable: 0`, `maxSurge: 1`, keep the PDB, set `AlwaysAllow`. Test a drain (Q1).
6. **Spread:** set up zone spreading and reserve spare capacity (Q2).
7. **Termination:** preStop hook plus a longer grace period. Test with in-flight long requests (Q4).
8. **Networking:** confirm CNI support, then default-deny, then allow rules including DNS. Test both directions (Q7).
9. **HPA:** tune the behaviour settings. Load-test scale-up and scale-down (Q6).

**Limits that still need application or cluster validation:**
- No guarantee of availability through node or zone failure (Q1, Q2).
- Long requests may not finish within the grace period. The runtime may restart processes during shutdown (Q4).
- Enforcement of NetworkPolicy, DNS and protocols depends on the CNI (Q7).
- Spare capacity in each zone for surges and replacements, and node-autoscaler awareness of zones (Q1, Q2).
- Database behaviour (connection draining, failover, quorum) is outside these docs.