# Decision memo: production readiness of the six-replica API design

All paths are relative to `docs/`. Line ranges are in `[brackets]`. Each point is tagged: **G** means the docs guarantee it, **C** means it is a configuration choice, **P** means it depends on a prerequisite, and **N** means the docs do not establish it.

**Verdict:** Do not approve the design as written. Four problems block it:

- The PDB and `maxUnavailable: 2` contradict each other.
- Networking is default-allow.
- Secrets are protected only by base64 and stored in Git.
- The storage reclaim policy is not specified.

---

### 1. PDB `minAvailable: 5`

- **Node failure.** The PDB does not protect against it. "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" `concepts/workloads/pods/disruptions.md [130-131]`. **G**
- **Node drain.** `kubectl drain` uses the Eviction API, which the PDB does limit. With 6 replicas and a budget of 5, only one Pod can be evicted at a time [111-121]. **G** The cluster tooling must actually call the Eviction API instead of deleting Pods directly [107-109]. **P**
- **Rolling update.** Rollout Pods count against the budget, but "Deployment and StatefulSet are not limited by PDBs when doing rolling upgrades" [133-136]. With `maxUnavailable: 2`, availability can drop to replicas − 2 = 4 `concepts/workloads/controllers/deployment.md [1191-1199]`, which is below the PDB's 5.
- **Recommendation.** Use `maxUnavailable: 0`, `maxSurge: 1` (or 2). Surge cannot be 0 when unavailable is 0 [1203-1206]. Add `minReadySeconds` [1325-1328] and a `progressDeadlineSeconds` longer than worst-case startup [1314-1321]. **C**
- Consider `unhealthyPodEvictionPolicy: AlwaysAllow` so Pods that never become healthy cannot block drains `tasks/run-application/configure-pdb.md [254-274]`, `disruptions.md [138-141]`. **C**
- Never set `minAvailable` equal to the replica count. That blocks all voluntary evictions `configure-pdb.md [157-158]`.
- Keep HPA `minReplicas` at 6 or more so the budget always leaves room for one eviction. **C**

### 2. Zone spreading

- **maxSkew** is the largest allowed difference between the Pod count in any zone and the global minimum `concepts/scheduling-eviction/topology-spread-constraints.md [82-91]`.
- **topologyKey** is the node label that defines each domain [117-122]. Use `topology.kubernetes.io/zone`.
- **DoNotSchedule** (the default) refuses to place a Pod that would break the skew. **ScheduleAnyway** places it anyway but prefers nodes that reduce skew [124-126].
- **Recommendation.** Set `maxSkew: 1` on zone with `DoNotSchedule` for strict 2/2/2 placement, plus a hostname constraint with `ScheduleAnyway` [541-546]. **C**
- **When a zone is lost:** **N** for any automatic recovery.
  - With `DoNotSchedule`, replacement Pods may stay Pending.
  - The scheduler knows about zones only through existing nodes [614-619].
  - Removing Pods does not rebalance them [607-611].
  - `minDomains` makes the global minimum count as 0 when there are fewer eligible domains than required [107-115].
  - Choose deliberately: keep capacity at 4 Pods (the PDB needs 5) or accept a skew trade-off.

### 3. Probes for slow startup

- **startupProbe.** While it runs, all other probes are disabled. If it fails, the kubelet kills the container `concepts/workloads/pods/pod-lifecycle.md [492-497]`. **G**
  - Size `failureThreshold × periodSeconds` to cover worst-case startup. 30 × 10 gives 300 s, after which the container is killed and restarted `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md [311-347]`.
- **readinessProbe.** If it fails, the Pod is removed from Service endpoints; it is not restarted `pod-lifecycle.md [485-490]`.
  - It runs for the container's whole lifetime `probes.md [360-362]`.
  - It can include a database dependency check `pod-lifecycle.md [524-528]`. **C**
- **livenessProbe.** If it fails, the kubelet kills the container and the restart policy applies [479-483]. Keep it fast and independent of the database.
- Readiness and liveness do not depend on each other [364-368].

### 4. Termination

The sequence `pod-lifecycle.md [565-644]`:

1. Deletion sets the grace-period clock.
2. `preStop` runs inside that clock [591-597]. If it overruns, the kubelet grants only one extra 2 s [596-597].
3. SIGTERM is sent; containers without sidecars receive it in arbitrary order [603-610].
4. At the same time, the endpoint is marked terminating with `ready=false` and can still be checked through `serving` [612-631].
5. When the grace period expires, SIGKILL is sent [636-639].

**30 seconds is not guaranteed to finish requests.** 30 s is simply the default [594]. If `preStop` needs more time, the grace period must be raised [599-600]. Set `terminationGracePeriodSeconds` to at least `preStop` + longest request + margin. **C** How quickly load balancers stop sending traffic is **N** and must be measured.

### 5. Resources

- **Requests** drive scheduling and are reserved for the container `concepts/configuration/manage-resources-containers.md [18-23]`.
- **CPU limit:** the container is throttled, not killed [43-46].
- **Memory limit:** the container may be OOM-killed, and only reactively under memory pressure [48-53].
- A limit with no request copies the limit as the request [64-66].
- **HPA impact.** If any container in the Pod lacks a CPU request, CPU utilization is undefined and the HPA takes no action `tasks/run-application/horizontal-pod-autoscale.md [91-101]`. **G**
- **Recommendation.** Set CPU and memory requests on every container, including sidecars. **C**

### 6. HPA behaviour

- The formula is `ceil(current × ratio)` with a 0.1 tolerance [131-147].
- **Missing metrics.** Pods without metrics are set aside. The calculation then assumes 100% usage on scale-down and 0% on scale-up [160-161, 183-186].
- **Not-yet-ready Pods.** On CPU metrics they are set aside and treated as 0% for scale-up [163-191]. The relevant windows default to 30 s (initial readiness delay) and 5 min (CPU initialization period) [167-178].
- If adjustments reverse the scaling direction, nothing happens [193-197].
- Status reports the unadjusted utilization [199-202].
- **Downscale stabilization** defaults to 300 s and uses the highest recommendation in that window [213-218, 480-481]. Scale-up has no stabilization window [484].
- **Consequence.** With slow startup, scale-out happens late and conservatively. Measure it under load. **N**

### 7. Least-privilege networking

- **P:** NetworkPolicy works only if the network plugin enforces it. Without one, policies "have no effect" `concepts/services-networking/network-policies.md [45-49]`.
- Ingress and egress isolation are independent. A Pod becomes isolated in a direction once any policy that selects it lists that `policyType` [51-73].
- Policies are additive (a union), and their order does not matter [75-77].
- Both ends must allow a connection: egress on the source and ingress on the destination [79-81].
- **Plan:**
  1. Default-deny ingress and egress in the namespace [254-262].
  2. Allow ingress from the ingress/load-balancer Pods.
  3. Allow API egress to the database port, plus ingress on the database Pods.
  4. Explicitly allow egress to the cluster DNS (UDP/TCP 53). **N:** the NetworkPolicy doc does not cover DNS (no match found), so this rule is an inference from default-deny egress.
- Policy rollout is eventually consistent [362-380]. Validate with real connection tests.

### 8. Secrets

- **Base64 is not protection:** it "is obscured but not secret" `concepts/configuration/secret.md [306]`. Secrets are stored unencrypted in etcd by default [36-37]. Base64 Secrets in Git are therefore plaintext credentials.
- **Required steps** [42-48]:
  - Enable encryption at rest. The first provider must not be `identity`, and existing data must be migrated `tasks/administer-cluster/encrypt-data.md [60-73]`. **P**
  - Grant least-privilege RBAC on Secrets.
  - Restrict Secret access to specific containers.
  - Consider an external secret store.
- **Pod-create permission matters.** Anyone who can create a Pod or Deployment in a namespace can read every Secret there `secret.md [38-40]` and use any ServiceAccount there `concepts/security/rbac-good-practices.md [100-108]`.
- Privileged containers can read all Secrets on their node `secret.md [671-673]`.
- Remove the Secrets from Git and rotate the database credentials.

### 9. Storage reclaim

- Dynamically provisioned PVs take the StorageClass `reclaimPolicy`, which defaults to `Delete` `concepts/storage/storage-classes.md [128-132]`.
- **N:** the docs do not say that changing the class later affects existing PVs. They say manually created PVs keep the policy they were created with [134-135]. Patch each existing PV `concepts/storage/persistent-volumes.md [205-210]`.
- **Retain:** after PVC deletion the PV becomes "released" and the data stays; reclamation is manual [185-199].
- **Delete:** both the PV and the backing storage asset are removed [201-205].
- **PVC deletion** triggers the reclaim policy.
- **StatefulSet deletion or scale-down** does *not* delete volumes by default `concepts/workloads/controllers/statefulset.md [52-54]`.
  - `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) can delete PVCs [391-414].
  - Deleting a PVC under a `Delete` policy then deletes the data.
- **Recommendation for the database:** use `Retain` plus backups. **C**

### 10. Prioritized checklist

1. Remove Secrets from Git, rotate credentials, verify encryption at rest, and audit RBAC for Secret and Pod-create rights (§8).
2. Set `maxUnavailable: 0` and `maxSurge: 1`, `minReadySeconds`, HPA `minReplicas` ≥ 6, and `unhealthyPodEvictionPolicy: AlwaysAllow` (§1).
3. Add startup, readiness and liveness probes sized from measured startup (§3).
4. Set requests on every container and a memory limit; decide on a CPU limit consciously (§5).
5. Raise the grace period above the longest request, add `preStop`, and test draining (§4).
6. Confirm the CNI enforces NetworkPolicy, then apply default-deny plus allow rules for DNS and the database (§7).
7. Add zone spread constraints and a capacity plan for losing one zone (§2).
8. Set the StorageClass and existing PVs to `Retain`, and test a restore (§9).
9. Run game days: drain a node, take a zone down, roll out during load, run an HPA load test.

**Limits that still need validation (not guaranteed by these docs):**

- Availability during node or zone failure. A PDB cannot prevent involuntary disruptions, and spreading cannot recover without spare capacity.
- Whether in-flight long requests finish within the grace period, and how fast load balancers stop routing to terminating endpoints.
- How quickly the HPA reacts given slow startup, missing metrics, and stabilization windows.
- Whether the CNI actually enforces NetworkPolicy, how fast it converges, and DNS reachability under default-deny.
- Whether the database tolerates connection churn, and whether backup and restore work.