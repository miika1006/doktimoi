# Decision memo: production API on Kubernetes v1.32

**Verdict: do not approve as proposed.** Four parts conflict with the docs or are unsafe: the PDB and rollout settings together, default-allow networking, base64 Secrets in Git, and leaving the reclaim policy at its default. The startup and termination behaviour can't be judged from the docs alone and needs load testing.

Labels used: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs. All paths are under `docs/`.

---

### 1. PDB `minAvailable: 5`
- **Node failure:** not protected. A PDB can't prevent involuntary disruptions, but they still count against the budget [G] (`concepts/workloads/pods/disruptions.md:130-131`). The docs say plainly that a budget "does not truly guarantee" the number. A node can fail while the app is already at the minimum (`tasks/run-application/configure-pdb.md:148-155`).
- **Node drain:** protected [G], but only if the tool uses the Eviction API. `kubectl drain` does, and retries rejected evictions (`disruptions.md:107-121`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:62-65`).
  - With 6 replicas, only one Pod can be evicted at a time, and only while 5 are healthy (`configure-pdb.md:131-132`).
  - Under the default `IfHealthyBudget` policy, Pods that are running but unhealthy can block a drain (`configure-pdb.md:246-264`). The docs recommend `AlwaysAllow` (`disruptions.md:138-141`).
- **Rolling update:** not protected. Deployments "are not limited by PDBs" during rolling upgrades (`disruptions.md:133-136`). With `maxUnavailable: 2`, the Deployment may drop to 4 available Pods (`concepts/workloads/controllers/deployment.md:1191-1199`). That contradicts the stated goal of 5.
- **Recommendation [C]:**
  - Rollout: `maxUnavailable: 0`, `maxSurge: 1`. Surge can't be 0 when unavailable is 0 (`deployment.md:1194,1203-1206`).
  - Add `minReadySeconds` (`deployment.md:1325`) and a `progressDeadlineSeconds` (`deployment.md:1314-1321`).
  - Consider expressing the PDB relative to scale, because the HPA changes the replica count. If the HPA scales down to 5, an absolute `minAvailable: 5` blocks every eviction (`configure-pdb.md:157`).
  - Surge Pods need spare cluster capacity [P].

### 2. Zone spreading
- **`topologyKey`** names a node label. Nodes with the same label value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`). Use `topology.kubernetes.io/zone` (example at `:527-529`).
- **`maxSkew`** is the largest allowed difference between a domain's Pod count and the global minimum (`:82-93`). Use `maxSkew: 1` for a 2/2/2 spread.
- **`DoNotSchedule`** (the default) leaves a Pod unscheduled rather than break the skew. **`ScheduleAnyway`** schedules it anyway and only prefers placements that reduce skew (`:124-126`).
- **Recommendation [C]:**
  - Zone constraint: `DoNotSchedule`.
  - Hostname constraint: `ScheduleAnyway`.
  - Add `matchLabelKeys: [pod-template-hash]` so skew is counted per revision during rollouts (`:134-159`).
- **When a zone is unavailable:**
  - With `DoNotSchedule`, replacement Pods may stay Pending (`:294-299, 345-350`).
  - Domains are discovered only from existing nodes, so a zone scaled to zero nodes is invisible to the scheduler (`:614-619`).
  - `minDomains` can force the global minimum to 0 (`:95-115`).
  - Spread is not maintained when Pods are removed, so HPA scale-down can leave zones unbalanced (`:605-611`) [N for automatic rebalancing].

### 3. Probes for slow startup
- **`startupProbe`:**
  - While it runs, the liveness and readiness probes are disabled (`concepts/workloads/pods/pod-lifecycle.md:492-497`), and their delays don't start until it succeeds (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:398-402`).
  - Set `failureThreshold × periodSeconds` above the worst-case startup time. For example, 30×10 gives 300 s; after that the container is killed (`…probes.md:311-347`; `pod-lifecycle.md:552-557`).
- **`readinessProbe`:**
  - Runs for the container's whole life (`…probes.md:360-362`).
  - When it fails, the Pod's IP is removed from Service endpoints. That is when traffic stops; the container is not restarted (`pod-lifecycle.md:485-490`; `…probes.md:419`).
  - Liveness and readiness are independent of each other (`…probes.md:364-368`).
- **`livenessProbe`:** when it fails, the container is restarted under the Pod's restart policy (`pod-lifecycle.md:479-483`). Restarts happen after `failureThreshold` consecutive failures and honour the grace period (`…probes.md:412-418`).
- **Database dependency:** don't add it to the liveness check, or a database outage restarts every replica. A readiness check *may* include backend dependencies (`pod-lifecycle.md:524-528`), but that can drain all 6 replicas at once [C, judgment].

### 4. Termination
- **Order** (`pod-lifecycle.md:584-645`):
  1. The Pod is marked Terminating, and the grace-period clock starts.
  2. `preStop` runs inside that same window. If it overruns, the kubelet grants a one-off 2 s extension.
  3. SIGTERM (or the image's STOPSIGNAL) is sent. Containers receive it in arbitrary order.
  4. When the grace period expires, SIGKILL is sent (`:572-577, 591-610, 636-640`).
- **Endpoints:** at the same time, the endpoint is marked terminating with `ready=false`, so load balancers stop sending regular traffic. The `serving` condition is still exposed for draining (`:612-632`).
- **Evictions** honour `terminationGracePeriodSeconds` (`disruptions.md:143-145`).
- **Is 30 s enough?** Not guaranteed. 30 s is simply the default (`pod-lifecycle.md:594`), and a long `preStop` requires raising the grace period (`:598-601`) [C]. Set it above the longest request time plus `preStop` time. The docs don't show how fast each proxy or load balancer actually stops routing [N].

### 5. Resources
- **CPU limits** are enforced by throttling. **Memory limits** are enforced reactively by OOM kills (`concepts/configuration/manage-resources-containers.md:36-53`).
- If you set only a limit, the request is copied from the limit (`:64-65`).
- The scheduler places Pods by summing requests (`:503`).
- **HPA without CPU requests:** utilization can't be computed for that resource, and "the autoscaler will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:99-102`). Every container needs a CPU request [P].
- Whether to set CPU limits for this latency-sensitive API depends on load testing [N].

### 6. HPA behaviour
- **Formula:** `desired = ceil(current × metric/target)`. No action is taken within the 0.1 tolerance (`horizontal-pod-autoscale.md:135-147`).
- **Pods set aside:** terminating Pods are ignored, and Pods with missing metrics are set aside. On CPU, Pods that are not yet ready are set aside too. "Not yet ready" is judged using the initial-readiness delay (default 30 s) and the CPU-initialization period (default 5 min) (`:153-178`).
- **Conservative adjustments** (`:183-197`):
  - A Pod with missing metrics counts as 100% of target on scale-down and 0% on scale-up.
  - On scale-up, not-yet-ready Pods count as 0%.
  - If the recomputed ratio reverses direction or falls within tolerance, nothing happens.
- **Downscale stabilization:** the controller picks the highest recommendation from the last 5 minutes (`:213-218`; `:480-486`). Scale-up has no stabilization window.
- **Why scaling differs from the raw ratio:** the reported utilization is the original value, not the adjusted one (`:199-202`). Slow startup therefore lengthens the period in which scale-ups are dampened.
- **Prerequisite [P]:** Metrics Server, deployed separately (`:113-118`).

### 7. Network least privilege
- **Isolation:**
  - Pods are non-isolated by default.
  - Any policy that selects a Pod with `Ingress` or `Egress` in `policyTypes` isolates it in that direction.
  - Allowed rules combine additively, and order of evaluation doesn't matter (`concepts/services-networking/network-policies.md:51-77`).
  - A connection needs both the source's egress and the destination's ingress to allow it (`:79-81`).
- **Plan [C]:**
  1. Default-deny ingress and egress for the namespace (`:214-262`).
  2. Allow ingress to the API only from the ingress or front-end tier.
  3. Allow egress from the API to the database's port.
  4. Allow the database's ingress from the API.
  5. Explicitly allow egress to cluster DNS. This document contains no DNS example, so the exact rule is [N] here.
- **Exceptions:** traffic from the Pod's own node is always allowed (`:35-36, 70-71`).
- **CNI support [P]:** a NetworkPolicy has no effect without a plugin that enforces it (`:45-49`). Enforcement is eventually consistent (`:362-380`).

### 8. Secrets
- **Base64 is not protection.** The docs call a base64 value "obscured but not secret" (`concepts/configuration/secret.md:306`). Secrets are stored unencrypted in etcd by default (`:36-37`). Committing base64 Secrets to Git therefore exposes them.
- **Encryption at rest [P]:** set `--encryption-provider-config`, with a provider other than `identity` listed first. Then verify that existing data has been migrated (`tasks/administer-cluster/encrypt-data.md:58-73`).
- **RBAC [C]:** use least privilege (`secret.md:42-48`). `list` and `watch` reveal Secret contents just like `get` does (`concepts/security/rbac-good-practices.md:93-98`).
- **Pod creation:** permission to create a Pod or Deployment lets someone read any Secret in the namespace and use any ServiceAccount there (`secret.md:38-40`; `rbac-good-practices.md:100-108`).
- Privileged containers can read every Secret on their node (`secret.md:671-673`).

### 9. Storage reclaim policy
- **When it applies:** dynamically provisioned PVs take the StorageClass `reclaimPolicy` at creation, and it defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`).
- **Existing PVs:** to change one, edit or patch the PV itself (`concepts/storage/persistent-volumes.md:205-210`). The docs imply that changing the StorageClass doesn't touch existing PVs, but they don't state it outright [N].
- **`Retain`:** after the PVC is deleted, the PV becomes Released, and the data and the backing storage stay until an admin cleans them up manually (`persistent-volumes.md:185-199`).
- **`Delete`:** removes both the PV and the storage asset (`:201-206`).
- **PVC deletion vs StatefulSet:** deleting the PVC is what triggers reclaim. Deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). Its `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) controls only PVC deletion (`:389-418`).
- **Recommendation [C]:** use `Retain` for database volumes and patch any existing PVs. The stateless API itself should not need a PV.

### 10. Prioritized checklist
1. **Secrets:** remove them from Git and rotate them. Enable and verify encryption at rest. Tighten RBAC for `get`, `list` and `watch` on Secrets and for workload creation (§8).
2. **Storage:** set database PVs to `Retain` and verify each PV's reclaim policy (§9).
3. **Resources:** set CPU and memory requests on every container, and confirm Metrics Server is running (§5, §6).
4. **Probes:** a startup probe sized to the measured worst-case startup, plus separate liveness and readiness probes (§3).
5. **Rollout and PDB:** `maxUnavailable: 0` / `maxSurge: 1`, `minReadySeconds`, a progress deadline, and a PDB with `unhealthyPodEvictionPolicy: AlwaysAllow` (§1).
6. **Spread:** a zone constraint (`DoNotSchedule`) plus `matchLabelKeys` (§2).
7. **Termination:** `preStop` plus a grace period above the longest request time (§4).
8. **Network:** confirm the CNI enforces NetworkPolicy, then apply default-deny plus allow rules, including DNS. Test connectivity from both ends (§7).
9. **Game days:** a drain, a node kill, a zone outage, a rollout under load, and an HPA scale-up and scale-down.

**Limits that still need testing, because the docs don't guarantee them:**
- That 5 replicas stay available during node or zone failure (`configure-pdb.md:148-155`).
- That in-flight long requests finish within the grace period, and how fast load balancers stop routing (`pod-lifecycle.md:572-640`).
- That capacity exists for surge Pods and for zone-constrained replacements (`topology-spread-constraints.md:614-619`).
- That the HPA reacts fast enough given slow readiness and a 5-minute downscale window (`horizontal-pod-autoscale.md:163-218`).
- That the CNI enforces policy, how quickly, and whether the DNS egress rules are correct (`network-policies.md:45-49, 362-380`).
- Database failover and connection behaviour: the docs don't cover it.