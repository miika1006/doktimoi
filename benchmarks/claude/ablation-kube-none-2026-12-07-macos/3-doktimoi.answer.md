I have evidence for all ten questions. Two points are not covered by the docs: DNS rules in NetworkPolicy, and whether changing a StorageClass's reclaim policy affects existing PVs. The memo says so where they come up.

# Decision memo: API Deployment production readiness (Kubernetes v1.32 docs)

**Verdict:** Do not approve the design as proposed. The PDB and rollout settings contradict each other. The 30-second grace period is not a guarantee for long requests. The networking and Secrets choices fall short of what the docs recommend. All paths below are relative to `docs/`.

Labels used: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs.

---

### 1. Does the PDB guarantee five available replicas?

No, not in any of the three cases.

- **Node failure:** This is an involuntary disruption. A PDB cannot prevent it, although the loss still counts against the budget **[G]** (`concepts/workloads/pods/disruptions.md:21-35`, `:130-131`). A node can fail while the app is already at its minimum, which takes it below the PDB number (`tasks/run-application/configure-pdb.md:148-155`).
- **Node drain:** `kubectl drain` goes through the Eviction API, so the PDB is respected. Rejected evictions are retried until a timeout is reached **[G]** (`disruptions.md:107-116`). With 6 replicas and minAvailable 5, only one Pod can be evicted at a time (`disruptions.md:118-121`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:61-64`).
- **Rolling update:** Deployments are *not limited* by PDBs. Pods taken down by the rollout still use up budget, and the rollout's own safety comes from the workload's spec **[G]** (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability can fall to 4. Availability must stay between `replicas - maxUnavailable` and `replicas + maxSurge`, and terminating Pods are not counted (`concepts/workloads/controllers/deployment.md:327-332`, `:1189-1199`).

**Recommendation [C]:**
- Set `maxUnavailable: 0, maxSurge: 1`. `maxSurge` must be non-zero when `maxUnavailable` is 0 (`deployment.md:1201-1206`).
- Express the PDB as `maxUnavailable: 1`. This form is recommended because it follows changes to the replica count (`configure-pdb.md:174-176`), which matters once HPA starts changing it.
- Set `unhealthyPodEvictionPolicy: AlwaysAllow`. Under the default `IfHealthyBudget`, a Pod that never becomes ready can block drains (`disruptions.md:139-142`; `configure-pdb.md:242-272`).
- Inference: while a rollout is using up the budget, drains will stall. Schedule node maintenance outside rollouts.

### 2. Zone spreading

Set `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1` **[C]**.

- `topologyKey` names a node label. Each distinct value of that label is one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:76-126`).
- With `DoNotSchedule` (the default), `maxSkew` is a hard limit on how far any domain can be above the global minimum. With `ScheduleAnyway`, the scheduler only prefers lower skew, and that preference is weighed against other scoring factors (`:76-126`, `:345-354`).
- Add `matchLabelKeys: [pod-template-hash]` so each ReplicaSet revision is spread on its own (`:150-160`).

**When a zone is unavailable [N/limits]:**
- Spread is not maintained when Pods are removed; for example, scaling down can leave zones unbalanced (`:605-610`).
- The scheduler only knows about zones that currently have nodes. A zone scaled to zero nodes is not counted (`:611-619`).

The docs do not describe what a hard constraint does during a zone outage. Inference: under `DoNotSchedule`, the global minimum is taken over eligible domains, so replacement Pods can still be placed. Test this with a zone-failure drill. Use `ScheduleAnyway` if being able to schedule matters more than strict balance.

### 3. Probes for slow startup

Add a `startupProbe` and size `failureThreshold × periodSeconds` to cover the worst-case startup time. The docs' example is 30 × 10s, giving 300s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).

**[G] behaviour:**
- **When the other probes start:** Liveness and readiness probes do not run until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:474-500`; `…probes.md:30-34`).
- **When traffic stops:** A failed readiness probe removes the Pod's IP from all matching Services. Readiness is `Failure` until the first successful check (`pod-lifecycle.md:486-491`).
- **When a container restarts:** A failed liveness probe, or a startup probe that never succeeds, kills the container, which is then handled by its restart policy (`pod-lifecycle.md:480-484`, `:493-497`).

Liveness should only detect unrecoverable failures, such as deadlocks. A common pattern is to use the same endpoint as readiness with a higher `failureThreshold` (`…probes.md:20-22`, `:36-41`). Do not make liveness depend on the database **[C]**.

### 4. Termination order. Is 30 seconds enough?

1. The Pod is marked terminating, which starts the grace-period clock. The kubelet runs `preStop` inside that clock. The default is 30s. If `preStop` is still running when the clock runs out, the kubelet adds a single 2-second extension (`pod-lifecycle.md:584-602`).
2. The kubelet then sends TERM to PID 1 in each container. The order across containers is arbitrary (`:604-610`).
3. When the grace period expires, the kubelet sends SIGKILL to anything still running (`:636-640`).
4. At the same time as step 1, the endpoint is marked terminating in EndpointSlices. `ready` is set to false, so load balancers stop sending it new regular traffic. The `serving` condition can still be used to drain connections (`:612-631`; `concepts/services-networking/endpoint-slices.md:86-117`).
5. Evictions also respect `terminationGracePeriodSeconds` (`disruptions.md:144-145`).

**Not guaranteed.** Anything still running at the deadline is killed. Set the grace period to at least `preStop` + the longest request + shutdown time **[C]**. Measure this; it is an application-specific value **[N]**.

### 5. Resources

- CPU limits are enforced by throttling. Memory limits are enforced by OOM kills, and only reactively under memory pressure (`concepts/configuration/manage-resources-containers.md:27-60`).
- If only a limit is set, the request is copied from it (`:62-66`).
- CPU limits can interfere with autoscaling. A memory limit higher than the request exposes the node to OOM (`concepts/security/security-checklist.md:142-152`).
- **Most important for this design:** if any container in the Pod has no CPU request, CPU utilization is undefined and HPA takes no action on that metric **[G]** (`tasks/run-application/horizontal-pod-autoscale.md:89-103`).

Set CPU requests on every container **[C]**.

### 6. HPA behaviour

- **Missing metrics:** Pods without metrics are treated as using 100% of the target on scale-down and 0% on scale-up (`horizontal-pod-autoscale.md:184-187`).
- **Not-yet-ready Pods:** On scale-up, they are assumed to use 0%. This is controlled by the readiness delay (30s) and the CPU initialization period (5 minutes) (`:167-179`, `:189-192`).
- **Why scaling differs from the raw ratio:** The ratio is recalculated after these adjustments. No action is taken if the direction reverses or the result is within tolerance. The status field still reports the unadjusted value (`:194-202`).
- **Downscale stabilization:** 300s by default. Scale-up has no stabilization window by default (`:455-486`).

Slow startup combined with the 5-minute CPU initialization period will damp scale-up. Load-test it **[N]**.

### 7. Least-privilege networking

**[P]** NetworkPolicy only works if the network plugin enforces it. Without that, the objects have no effect (`concepts/services-networking/network-policies.md:45-49`; `concepts/security/multi-tenancy.md:231-234`).

**[G] semantics:**
- Ingress and egress isolation are independent.
- A Pod becomes isolated in a direction once any policy that selects it lists that direction in `policyTypes`.
- Policies only add allowed traffic, so the effective rule set is their union.
- A connection needs both egress allowed on the source Pod and ingress allowed on the destination Pod (`:51-81`).
- `policyTypes` must include `Egress` for an egress-deny policy to work (`reference/kubernetes-api/policy-resources/network-policy-v1.md:53-67`).
- Only TCP, UDP and SCTP are guaranteed to be filtered (`:264-279`).

**Plan [C]:**
1. Default-deny ingress and egress in the namespace (`:254-262`).
2. Allow ingress to the API only from the ingress or load-balancer path.
3. Allow egress from the API only to the database port.
4. Allow ingress on the database from the API's labels.

**DNS [N]:** `network-policies.md` has no line containing "DNS" or "53". Inference: a deny-all egress policy will also block DNS lookups unless you add an explicit rule. Validate this against your CNI.

### 8. Secrets

Base64 is not protection. Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and so can anyone who can create a Pod or Deployment in the namespace (`concepts/configuration/secret.md:35-52`).

**Required [C]:**
- Encryption at rest (`tasks/administer-cluster/encrypt-data.md:1-32`; `tasks/administer-cluster/securing-a-cluster.md:251-265`). Prefer KMS: keeping the raw key in the EncryptionConfig only moderately improves security (`encrypt-data.md:355-366`).
- Least-privilege RBAC for Secrets.
- Restrict Secret access to specific containers.

Permission to create workloads implicitly grants access to the namespace's Secrets and to any of its ServiceAccounts. Treat the namespace as a weak boundary (`concepts/security/rbac-good-practices.md:100-120`).

Remove base64 Secrets from Git. Storing them in Git is outside these docs' guarantees **[N]**.

### 9. Storage reclaim policy

- Dynamically provisioned PVs take the StorageClass `reclaimPolicy` when they are created. The default is `Delete` (`concepts/storage/storage-classes.md:126-135`).
- If the class does not match expectations, each PV "must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`).
- The docs do not say that changing the StorageClass updates existing PVs. Inference: it does not, so patch PVs that already exist **[N]**.
- **Delete:** removes both the PV and the external storage asset.
- **Retain:** the PV becomes "released" and must be reclaimed manually (`persistent-volumes.md:178-210`).
- **PVC deletion:** a PVC still in use by a Pod is not removed until it is no longer in use (`:123-137`). Once it is gone, the PV's reclaim policy decides what happens to the data.
- **StatefulSet deletion or scale-down:** neither deletes volumes by default (`concepts/workloads/controllers/statefulset.md:47-53`). `persistentVolumeClaimRetentionPolicy` (whenDeleted/whenScaled, default `Retain`) can change that, and it applies only to deletion or scale-down, not to node failure (`statefulset.md:387-421`).

Use `Retain` for the database.

### 10. Prioritized rollout and validation checklist

1. Enable encryption at rest (KMS), take Secrets out of Git, and tighten RBAC and workload-creation rights (Q8).
2. Set CPU requests on every container, and decide memory and CPU limits deliberately (Q5).
3. Add startup, readiness and liveness probes sized to measured startup time (Q3).
4. Use `maxUnavailable: 0`, `maxSurge: 1`, PDB `maxUnavailable: 1`, and `AlwaysAllow` (Q1).
5. Add zone spread with `pod-template-hash` (Q2).
6. Add `preStop` and set the grace period from measured request length (Q4).
7. Confirm the CNI enforces NetworkPolicy, apply default-deny, then add allows for the API, database and DNS (Q7).
8. Set `Retain` on the database StorageClass and patch existing PVs (Q9).
9. Drills: drain a node, run a rolling update, simulate a zone outage, and run an HPA load test.

**Limits that still need application or cluster validation:**
- **Whether long requests finish within the grace period:** the app has to drain them, and SIGKILL is certain at the deadline (Q4).
- **Capacity during a node failure:** a failure can drop the app below 5 replicas, and the zone layout after an outage is not guaranteed (Q1–Q2).
- **CNI behaviour:** whether policies are enforced, what happens to existing connections (`network-policies.md:464-472`), and DNS (Q7).
- **HPA response time:** set by metrics-server availability (`horizontal-pod-autoscale.md:113-118`) and the startup delay (Q6).
- **Database:** failover and consistency are not covered by any of these documents.