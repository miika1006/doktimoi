# Decision memo: production readiness of the six-replica API design (Kubernetes v1.32 docs only)

**Verdict: do not approve the design as proposed.** Four parts conflict with what the docs say or rely on things the docs do not promise:

- `minAvailable: 5` combined with rolling-update `maxUnavailable: 2`.
- Default-allow networking.
- Base64-encoded Secrets stored in Git.
- The default `Delete` reclaim policy for dynamically provisioned storage.

Labels used below: **G** = documented guarantee, **C** = configuration choice, **P** = prerequisite, **N** = not established by the docs.

---

### 1. Does the PDB keep five replicas available?

With 6 replicas and `minAvailable: 5`, the budget allows one disruption.

- **Node failure: not guaranteed.** Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" (G) — `concepts/workloads/pods/disruptions.md:130-131`. A node that holds two replicas drops you to 4.
- **Node drain: guaranteed for evictions.** `kubectl drain` uses the Eviction API, which respects PDBs (G) — `disruptions.md:108-121`, `tasks/run-application/configure-pdb.md:131-132`. Two limits apply:
  - Deleting Pods or the Deployment directly bypasses the PDB — `disruptions.md:63-65`.
  - The default `IfHealthyBudget` policy can block a drain when Pods are crash-looping. `AlwaysAllow` is recommended — `disruptions.md:138-141`, `configure-pdb.md:248-275`.
- **Rolling update: not guaranteed.** Deployments "are not limited by PDBs when doing rolling upgrades" — `disruptions.md:133-136`. With `maxUnavailable: 2`, availability can fall to 6 − 2 = 4 — `concepts/workloads/controllers/deployment.md:1189-1199`.

**Recommendation (C):**
- Use `maxUnavailable: 0` and `maxSurge: 1`. Both cannot be 0 at once — `deployment.md:1194, 1201-1211`.
- Set `minReadySeconds` so a new Pod must stay Ready for a while before it counts as available — `deployment.md:1323-1327`.
- Set `unhealthyPodEvictionPolicy: AlwaysAllow` on the PDB.
- Surge needs spare cluster capacity (P).

### 2. Spreading replicas across zones

- **`topologyKey`** names a node label. Each distinct value of that label is one domain — `concepts/scheduling-eviction/topology-spread-constraints.md:117-122`. Use `topology.kubernetes.io/zone`, as in the example at `:527-529`.
- **`maxSkew: 1`**: with `DoNotSchedule`, this is the largest allowed difference between a zone's matching Pod count and the global minimum — `:82-91`. For six replicas this gives 2/2/2.
- **`DoNotSchedule`** (the default) leaves a Pod unscheduled if placing it would break the constraint. **`ScheduleAnyway`** still schedules the Pod but prefers placements that lower the skew — `:92-93, 124-126`.
- **When a zone is unavailable (N / risk):**
  - The scheduler learns zones only from existing nodes — `:614-620`.
  - `nodeTaintsPolicy` defaults to Ignore, so tainted nodes still count as an eligible domain — `:179-185`.
  - So under `DoNotSchedule`, replacement Pods may stay Pending to protect the skew. The docs do not spell out this outage scenario; validate it.
  - Spreading is not maintained when Pods are removed — `:605-608`.

**Recommendation (C):** add a zone constraint with `ScheduleAnyway` (or `DoNotSchedule` only after a zone-loss test), plus a hostname constraint.

### 3. Probes for slow startup

- **Startup probe:** set `failureThreshold × periodSeconds` to cover the worst-case startup. If it never succeeds, the container is killed and handled by `restartPolicy` — `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`.
- **When the other probes begin:** liveness and readiness delays start only after the startup probe succeeds (G) — `:398-401`.
- **When traffic stops:** a failed readiness probe sets `Ready=false` and the Pod stops receiving Service traffic. The container is **not** restarted — `:351-358, 419-422`.
- **When a container restarts:** after `failureThreshold` consecutive liveness (or startup) failures — `:414-418`.
- Readiness and liveness are independent of each other — `:363-368`. Use a readiness check that reflects real ability to serve.

### 4. Termination order; is 30 s enough?

1. The Pod is marked Terminating and the grace-period deadline is recorded — `concepts/workloads/pods/pod-lifecycle.md:584-589`.
2. `preStop` runs. It runs *within* the same grace period; if it overruns, the kubelet adds a one-time 2 s extension — `:591-600`.
3. SIGTERM is sent to PID 1 of each container — `:602-603`.
4. At the same time, the endpoints are marked terminating with `ready=false`, so load balancers stop sending regular traffic. The `serving` condition can be used for draining — `:612-632`.
5. When the grace period expires, SIGKILL is sent — `:637-639`.

**30 s is not guaranteed to finish long requests (N).** The default is 30 s — `:593`. If `preStop` needs longer, you must raise `terminationGracePeriodSeconds` — `:598-600`. Set it to `preStop` time + the longest request + a margin (C), and measure the longest request.

### 5. Resources

- **CPU limit:** enforced by throttling. The container is not killed for using too much CPU — `concepts/configuration/manage-resources-containers.md:43-46, 252-254, 275-276`.
- **Memory limit:** enforced reactively by OOM kills; restartable containers are restarted — `:48-53, 261-265`.
- **CPU request:** acts as a weighting under contention — `:255-257`. Exceeding the memory request under node memory pressure risks eviction — `:271-273`.
- **Missing CPU requests:** HPA utilization is the usage percentage of the request. If a container has no request, utilization is undefined and **HPA takes no action** for that metric — `tasks/run-application/horizontal-pod-autoscale.md:90-101, 258, 272`.
- If only a limit is set, the request defaults to the limit — `manage-resources-containers.md:64-66`.

**Recommendation (C):** set CPU and memory requests on every container.

### 6. HPA behaviour

- **Missing metrics:** those Pods are set aside. They are then assumed to use 100% of the target on scale-down and 0% on scale-up — `horizontal-pod-autoscale.md:160-161, 183-186`.
- **Not-yet-ready Pods** (initial-readiness-delay 30 s, cpu-initialization-period 5 min) are set aside. On scale-up they are assumed to use 0% — `:166-191`.
- No action is taken if the recalculated ratio is within the 0.1 tolerance or reverses direction — `:145-147, 193-197`.
- **Downscale stabilization:** the controller picks the highest recommendation within a 5-minute window — `:212-218, 480-482`.
- **Why scaling differs from the raw ratio:** tolerance, set-aside Pods, the stabilization window, and policies. The reported utilization is the original value, not the adjusted one — `:199-202`.
- Slow startup lengthens the not-yet-ready period, which further dampens scale-ups (validate).

### 7. Least-privilege networking

- **P:** you need a network plugin that enforces NetworkPolicy. Otherwise policies "will have no effect" — `concepts/services-networking/network-policies.md:16, 47-49`.
- **Isolation:** a Pod becomes isolated for a direction only when some policy selects it for that direction — `:51-73`.
- **Additive:** policies combine as a union; evaluation order does not matter — `:75-77`.
- **Both ends:** the source's egress **and** the destination's ingress must both allow a connection — `:79-81`.

**Plan (C):**
- Namespace default-deny for ingress and egress — `:216-259`.
- Allow ingress to the API from the ingress or client Pods.
- Allow API egress to the database port, plus a matching ingress rule on the database side.
- Allow DNS egress.

**N:**
- These docs do not describe DNS egress explicitly. Validate that name resolution still works after default-deny.
- Policies apply eventually, and a new Pod may start with no connectivity — `:362-384`.
- `endPort` support depends on the plugin — `:303-305`.

### 8. Secrets

- **Base64 is not protection.** It is "obscured but not secret" — `concepts/configuration/secret.md:306-307`. Committing these Secrets to Git exposes them; use an external store (C) — `secret.md:47`.
- **At rest:** Secrets are stored unencrypted in etcd by default — `secret.md:36-37`. The `identity` provider gives no confidentiality — `tasks/administer-cluster/encrypt-data.md:62-66`.
  - Configure `aescbc`/`secretbox`/`kms` v2 as the first provider (P).
  - Re-write existing Secrets so they become encrypted — `encrypt-data.md:596-603`.
- **RBAC:** `get`, `list` and `watch` on Secrets all reveal their contents — `concepts/security/rbac-good-practices.md:95-98`.
- **Pod creation matters:** anyone who can create Pods or Deployments in a namespace can read every Secret in it and act as any ServiceAccount there — `secret.md:38-40`, `rbac-good-practices.md:102-108`. Limit workload-creation rights as tightly as Secret rights.

### 9. Storage reclaim

- **Retain:** after the PVC is deleted, the PV becomes "Released". The data stays and cleanup is manual — `concepts/storage/persistent-volumes.md:185-199`.
- **Delete:** the PV and the backing storage asset are both deleted — `:201-205`.
- **StorageClass default:** dynamic PVs inherit the class's `reclaimPolicy`, which defaults to `Delete` — `concepts/storage/storage-classes.md:126-132`.
- **Changing the class does not change existing PVs.** The docs say the policy is inherited, and existing PVs "must be edited or patched after [they are] created" — `persistent-volumes.md:205-210`. Patch each existing PV to `Retain` (C).

**PVC deletion vs StatefulSet deletion/scaling:**
- Deleting a PVC triggers the reclaim policy.
- Deleting or scaling down a StatefulSet keeps its PVCs by default (`Retain`) — `concepts/workloads/controllers/statefulset.md:243, 413-423`.
- `persistentVolumeClaimRetentionPolicy` `whenDeleted`/`whenScaled: Delete` deletes the PVCs, and then the PV reclaim policy applies. It does not apply to replacements after a node failure — `:389-421, 440-452`.

### 10. Prioritized rollout and validation checklist

1. **Security:** move Secrets out of Git, enable encryption at rest and re-write existing Secrets, and set least-privilege RBAC that also covers Pod/Deployment creation (§8).
2. **Data:** set the StorageClass to `Retain`, patch existing PVs, and confirm the StatefulSet PVC retention policy (§9).
3. **Network:** confirm the plugin enforces NetworkPolicy, apply default-deny, then add allows for ingress, the database (both ends) and DNS. Test connectivity (§7).
4. **Resources and probes:** set requests and limits, a startup probe sized to the worst case, plus readiness and liveness probes (§3, §5).
5. **Termination:** add a `preStop` drain and a grace period longer than the longest request (§4).
6. **Rollout:** `maxSurge: 1`, `maxUnavailable: 0`, `minReadySeconds`; PDB `minAvailable: 5` with `AlwaysAllow` (§1).
7. **Topology:** zone spread with `maxSkew: 1`, plus a hostname spread (§2).
8. **HPA:** CPU target, reviewed behaviour and stabilization window (§6).

**Limits that still need validation (not guaranteed by these docs):**
- **Zone loss and node failure:** the PDB cannot prevent dropping below 5 — test a zone loss with the chosen `whenUnsatisfiable` and with node capacity for surge and rescheduling (§1, §2).
- **Real longest request time** against the grace period, and client retry behaviour (§4).
- **The database itself:** its failover, connection limits as HPA scales, and data durability. These docs say nothing about the database's consistency.
- **Network plugin timing and DNS reachability** under default-deny (§7).
- **HPA response time** with slow startup and the metrics pipeline in place (§6).
- **Backups and restores** — `Retain` protects the volume, not the data's integrity (§9).