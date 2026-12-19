# Decision memo: production readiness review of the six-replica API Deployment

**Basis:** Only the local Kubernetes v1.32 docs. Paths are relative to `docs/`, and `Lx–y` means source lines x to y. Each answer is tagged: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** something the docs do not establish.

**Verdict:** Not approved as proposed. The PDB, rollout, Secrets and networking settings conflict with each other or depend on things that aren't in place yet.

---

### 1. Does the PDB guarantee five available replicas?
No, in any of the three cases.
- **Node failure:** **[G]** PDBs cannot prevent involuntary disruptions such as hardware failure or a kernel panic, though these do count against the budget (`concepts/workloads/pods/disruptions.md` L21–32, L130–131). If a node holding two replicas fails, you drop to four.
- **Node drain:** **[G]** `kubectl drain` goes through the Eviction API, which respects PDBs. With six replicas and `minAvailable: 5`, only one eviction is allowed at a time, and further evictions are retried (L106–121). Two caveats:
  - Deleting Pods or Deployments directly bypasses the PDB (L62–65).
  - "Healthy" means the Pod's `Ready` condition is True (`tasks/run-application/configure-pdb.md` L236–240). Under the default `IfHealthyBudget` policy, a misbehaving app can block a drain (L242–262). The docs recommend `AlwaysAllow` (`disruptions.md` L138–141).
- **Rolling update:** **[G]** Deployments are not limited by PDBs during rolling updates (`disruptions.md` L133–136). `maxUnavailable: 2` lets availability fall to four (`concepts/workloads/controllers/deployment.md` L1191–1199).

**Recommendation [C]:** Use `maxUnavailable: 0` with `maxSurge: 1` (maxSurge cannot be 0 when maxUnavailable is 0, L1203–1205). Set `minReadySeconds` so a Pod must stay ready for a while before it counts as available (L1325–1328). Treat `minAvailable: 5` as limiting drains only, not as a floor on capacity.

### 2. Zone spreading
**[C]** Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`:
- `topologyKey` groups nodes into domains by the value of that node label (`concepts/scheduling-eviction/topology-spread-constraints.md` L117–122).
- With `DoNotSchedule`, `maxSkew` is the largest allowed gap between any zone's Pod count and the global minimum, and Pods that would break it are not scheduled (L82–91, L124–125).
- With `ScheduleAnyway`, the scheduler only prefers the placement that reduces skew (L92–93, L126).
- You can add a second hostname-level constraint (example at L541–546).

**[N]/[G] Zone outage:**
- Domains are discovered only from nodes that exist. A zone scaled to zero nodes is not considered (L614–619).
- **[G]** Spread is not maintained when Pods are removed, for example on scale-down (L607–608).
- My own inference, not a statement in the docs: if the failed zone's nodes still count as an eligible domain holding zero Pods, `DoNotSchedule` with `maxSkew: 1` could leave replacement Pods Pending.

The safer recommendation is zone-level `ScheduleAnyway`, or `DoNotSchedule` only after testing a simulated zone loss.

### 3. Probes for slow startup
- **Startup probe [C]:** Use the same endpoint as liveness, with `failureThreshold × periodSeconds` longer than the worst-case startup time. For example, 30 × 10 gives 300 seconds; the container is killed if the probe never succeeds (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md` L340–347; `concepts/workloads/pods/pod-lifecycle.md` L544–557).
- **When other probes begin [G]:** All other probes are disabled until the startup probe succeeds (`pod-lifecycle.md` L492–497).
- **When traffic stops [G]:** A failing readiness probe removes the Pod's IP from the Service endpoints, but does not restart it (L487–490). Readiness probes run for the Pod's whole lifecycle (probes task L361).
- **When the container restarts [G]:** On liveness failure, or startup-probe failure (L481–483, L495).
- **[C]** Liveness must not depend on the database; readiness may (L524–527). Otherwise a database outage would restart every replica.

### 4. Termination order
**[G]** The order is:
1. The Pod is marked Terminating with a deadline.
2. `preStop` runs, and its time counts against the same grace period. If it overruns, there is a one-time 2-second extension.
3. SIGTERM is sent to each container, in arbitrary order.
4. At the same time, the endpoint is marked terminating (`ready=false`, still `serving`), so load balancers stop sending regular traffic.
5. When the grace period expires, SIGKILL is sent.

(`pod-lifecycle.md` L567–577, L581–610, L612–632, L636–643.) Evictions honor `terminationGracePeriodSeconds` (`disruptions.md` L143–145).

**[N]** Thirty seconds is only the default (L594). Nothing guarantees long requests finish within it. Set the grace period to at least the `preStop` time plus the longest request, and measure that.

### 5. Resources
- **CPU limits [G]:** Enforced by throttling, never by killing the container (`concepts/configuration/manage-resources-containers.md` L43–46, L275–276).
- **Memory limits [G]:** Enforced reactively with OOM kills; the PID 1 container is then restarted (L48–53, L261–265).
- **CPU requests [G]:** Act as a weighting when CPU is contended (L255–257). Exceeding the memory request under node pressure risks eviction (L271–273).
- **HPA dependency [G]:** If any container lacks a CPU request, utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md` L91–101).

**[C]** Set CPU and memory requests on every container, including sidecars.

### 6. HPA behaviour
**[G]** The algorithm (`horizontal-pod-autoscale.md` L135–147, L153–202):
- **Raw ratio:** `ceil(current × actual/target)`, skipped if within the 0.1 tolerance.
- **Pods excluded:** Pods being deleted are ignored and failed Pods are discarded.
- **Missing metrics:** Treated as 100% of target when scaling down and 0% when scaling up.
- **Not-yet-ready Pods:** Treated as 0% for scale-up. The readiness window is 30 s and the CPU initialization period is 5 min (L163–178).
- **Direction check:** If these adjustments reverse the direction, nothing happens.
- **Downscale stabilization:** Defaults to 300 s, using the highest recommendation in that window (L213–218, L480–481). Scale-up has none (L484).
- **Metrics prerequisite [P]:** Requires Metrics Server, which is installed separately (L113–118).
- **Slow-start effect:** Slow startup lengthens the not-yet-ready period and dampens scale-up.

### 7. Least-privilege networking
- **[P]** A network plugin that enforces NetworkPolicy is required. Without one, policies "have no effect" (`concepts/services-networking/network-policies.md` L12–17, L46–49).
- **[G] Isolation:** Pods are non-isolated by default. A policy selecting a Pod for a direction isolates it in that direction (L59–73).
- **[G] Additive policies:** Policies are additive, as a union (L75–77).
- **[G] Both ends:** A connection needs source egress and destination ingress to both allow it (L79–81).
- **[C]** Apply default-deny for ingress and egress (L214–260). Then allow ingress from the Service's clients, egress to the database, and egress to DNS. A DNS allowance is recommended explicitly in `concepts/security/multi-tenancy.md` L215–220. The database namespace needs a matching ingress allowance.
- **[N]** Only TCP, UDP and SCTP are guaranteed to be governed (L275–279). Enforcement is eventual (L362–380).

### 8. Secrets
**No, base64 is not protection.**
- Base64 is "obscured but not secret" (`concepts/configuration/secret.md` L306–307).
- **[G]** Secrets are unencrypted in etcd by default. Anyone authorized to create Pods, or Deployments, in the namespace can read any Secret there (L34–40).
- **[C]** Enable encryption at rest (L44). The `identity` provider gives no confidentiality (`tasks/administer-cluster/encrypt-data.md` L64–66). Existing Secrets must be rewritten to be encrypted (L596–604).
- **[C] Least-privilege RBAC:** `list` and `watch` also reveal Secret contents (`concepts/security/rbac-good-practices.md` L93–97). Workload creation implies access to Secrets and ServiceAccounts (L100–108).
- **Git:** Committing base64 Secrets to Git is outside these controls entirely. Use an external store (`secret.md` L47).

### 9. Storage reclaim
- **[G] Changing the class:** Dynamically provisioned PVs take the StorageClass `reclaimPolicy`, which defaults to `Delete`. Changing the class does not affect existing PVs, which keep their assigned policy (`concepts/storage/storage-classes.md` L126–135; `concepts/storage/persistent-volumes.md` L203–210). To change an existing PV, patch the PV itself.
- **Retain:** After the PVC is deleted, the PV is Released and the data remains for manual reclamation (L185–201).
- **Delete:** Removes both the PV and the backing asset.
- **StatefulSet:** Deleting or scaling down a StatefulSet does *not* delete its volumes by default (`concepts/workloads/controllers/statefulset.md` L52–54). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) controls PVC deletion. It requires the `StatefulSetAutoDeletePVC` feature gate and does not apply to node-failure replacement (L391–423).

PVC deletion is what triggers the PV reclaim policy. **[C]** Use `Retain` for database data.

### 10. Prioritized rollout and validation checklist
1. **Secrets:** Remove them from Git and rotate them. Enable and verify encryption at rest, rewrite existing Secrets, and restrict `get/list/watch` and workload creation.
2. **Resources:** Set CPU and memory requests everywhere, then confirm the HPA reports utilization.
3. **Probes:** Add the startup probe (budget at least the measured worst-case startup time), a separate readiness probe, and a liveness probe with no database dependency.
4. **Rollout:** `maxUnavailable: 0`, `maxSurge: 1`, `minReadySeconds`.
5. **PDB:** `minAvailable: 5` plus `unhealthyPodEvictionPolicy: AlwaysAllow`. Drain a node in staging and confirm evictions go one at a time.
6. **Termination:** A `preStop` delay plus a grace period at least the longest request time. Test with in-flight long requests.
7. **Zone spread:** Apply the zone constraint and run a zone-loss drill.
8. **Networking:** Confirm the CNI enforces NetworkPolicy. Apply default-deny plus allowances for clients, the database and DNS, and test both directions.
9. **Storage:** Set `Retain` on the database StorageClass and patch existing PVs. Do a backup and restore drill.
10. **HPA:** Confirm Metrics Server is installed. Load-test scale-up timing given the slow startup and the not-yet-ready dampening.

**Limits these docs do not guarantee and that need validation:**
- Capacity during node or zone failure. The PDB cannot prevent dropping to four or fewer replicas.
- Whether long requests finish within any grace period.
- Whether the CNI actually enforces policy, how fast, and for which protocols.
- Whether surge capacity and zone capacity exist for Pending Pods.
- How the database itself tolerates connection storms during scaling.
- HPA reaction time under real startup latency.