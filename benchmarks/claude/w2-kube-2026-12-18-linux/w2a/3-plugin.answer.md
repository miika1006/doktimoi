# Decision memo: production API on Kubernetes v1.32

**Verdict: do not approve the design as written.** Five parts need changes before production: the PDB/rollout combination, the 30-second grace period, plain base64 Secrets in Git, default-allow networking, and the storage reclaim policy. Each finding below is labelled as a **Guarantee** (the docs say Kubernetes does this), a **Config** (a choice we make), a **Prereq** (something that must already be in place), or **Not established** (the docs don't settle it). Points marked "Inference" are my reasoning, not quoted from the docs.

### 1. Does the PDB keep five replicas available?
- **Node failure: no.** Hardware failure, kernel panic, network partition and out-of-resource eviction are "involuntary disruptions" (`concepts/workloads/pods/disruptions.md:23-36`). A budget "can only protect against voluntary evictions" (`tasks/run-application/configure-pdb.md:148-156`).
- **Node drain: yes, within limits.** A drain is a voluntary disruption that goes through the eviction API (`disruptions.md:40-52`). Evicted Pods are terminated gracefully (`disruptions.md:143-145`). With `minAvailable: 5` and six replicas, only one Pod can be evicted at a time. That blocks the drain if any Pod is unhealthy or still starting. The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy for this case (`disruptions.md:138-141`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:61-64`).
- **Rolling update: no.** Pods removed by a rollout count against the budget, but Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`).
- **Recommendation (Config):** set `maxUnavailable: 2` → **`maxUnavailable: 0` with `maxSurge: 1`** (or `maxUnavailable: 1`). This matches the PDB's intent. `maxSurge` and `maxUnavailable` cannot both be 0, and both default to 25% (`concepts/workloads/controllers/deployment.md:1189-1212`). Consider a PDB with `maxUnavailable: 1` instead, because it adjusts automatically when the replica count changes (`configure-pdb.md:172-176`). Terminating Pods are not counted as available, so expect extra resource use during rollouts (`deployment.md:327-332`).

### 2. Zone spread
- **Config:** set `topologyKey` to the zone node label. Nodes with the same value of that label form one domain, and nodes without the label are skipped (`concepts/scheduling-eviction/topology-spread-constraints.md:116-121, 292-295`).
- `maxSkew` is the largest allowed difference between a zone's matching-Pod count and the global minimum. Use `maxSkew: 1`, which gives 2/2/2 (`topology-spread-constraints.md:82-93`).
- `DoNotSchedule` is the default. It leaves a Pod Pending rather than break the skew limit. `ScheduleAnyway` still places the Pod and only prefers less-skewed zones (`topology-spread-constraints.md:123-126, 292-295`). The scheduler will not make an existing imbalance worse (`reference/kubernetes-api/workload-resources/pod-v1.md:230-233`).
- **Zone outage:** with `DoNotSchedule`, replacement Pods may stay Pending. `minDomains` (which works only with `DoNotSchedule`) makes the global minimum count as 0 when fewer zones than that are eligible (`topology-spread-constraints.md:95-115`).
- **Not established:** exactly how scheduling behaves when an entire zone becomes unreachable. Test it.

### 3. Probes for slow startup
- **Config:** add a `startupProbe` where `failureThreshold × periodSeconds` covers the worst-case startup. The docs' example is 30 × 10 s = 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **Guarantee:** liveness and readiness probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:494-498`).
- **When things happen:**
  - If the startup probe fails, the container is killed and restarted per its restart policy (`pod-lifecycle.md:494-498`).
  - If the readiness probe fails, the Pod is removed from all matching Service endpoints, which stops traffic. It does not restart the container (`pod-lifecycle.md:487-492`).
  - If the liveness probe fails, the container is killed and restarted (`pod-lifecycle.md:480-484`).
- Keep the liveness check cheap and separate from the database. *(Inference.)*

### 4. Termination
- **Order:**
  1. The grace-period countdown starts **before** preStop runs (`pod-v1.md:1701`).
  2. preStop runs; the default grace period is 30 s (`pod-lifecycle.md:591-594`).
  3. If preStop overruns, the kubelet allows a one-time 2-second extension (`pod-lifecycle.md:596-601`).
  4. TERM is sent to process 1 in each container (`pod-lifecycle.md:603-604`).
  5. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:636-640`).
- **Endpoints:** at the same time, the control plane evaluates removing the Pod from EndpointSlices (`pod-lifecycle.md:612-618`). Terminating endpoints have `ready=false` and expose a `serving` condition so clients can drain them (`pod-lifecycle.md:624-632`; `concepts/services-networking/endpoint-slices.md:102-117`).
- **Is 30 s enough? No guarantee.** The docs say that if preStop needs more time, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:598-601`).
- **Config:** set the grace period to at least the longest request time plus preStop time.

### 5. Resources
- **CPU limit:** the kernel throttles the container; it is not killed (`concepts/configuration/manage-resources-containers.md:43-47`).
- **Memory limit:** enforced reactively by OOM kill, and only when the kernel detects memory pressure (`manage-resources-containers.md:49-55`).
- **HPA dependency:** if any container in the Pod lacks a CPU request, CPU utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **Config:** set CPU requests on every container and memory limits. Treat any CPU limit as a deliberate choice, because throttling can slow long requests. *(Inference.)*
- **Prereq:** Metrics Server, which must be deployed separately (`horizontal-pod-autoscale.md:114-118`).

### 6. HPA behaviour
- **Not-ready and missing data:** Pods being deleted are ignored, failed Pods are discarded, and Pods with missing metrics or not yet ready are set aside (`horizontal-pod-autoscale.md:154-165`).
- **Missing metrics** are assumed to be 100% of target when scaling down and 0% when scaling up. Not-ready Pods are assumed to be 0% when scaling up (`horizontal-pod-autoscale.md:183-191`).
- **Readiness timing:** the initial-readiness delay defaults to 30 s and the CPU-initialization period to 5 min (`horizontal-pod-autoscale.md:167-179`).
- **Why scaling differs from the raw ratio:** the ratio is recalculated after those adjustments. No action is taken if the direction reverses or the result is within tolerance (0.1 by default). The reported status still shows the original utilization (`horizontal-pod-autoscale.md:145-148, 193-202`).
- **Defaults:** scale-down stabilization is 300 s. Scale-up has no stabilization window and adds at most the larger of 4 Pods or 100% every 15 s (`horizontal-pod-autoscale.md:457-486`).
- A slow startup combined with the 5-minute CPU-initialization window means scale-up will lag. *(Inference.)*

### 7. Least-privilege networking
- **Prereq:** the network plugin must support NetworkPolicy. Otherwise policies "will have no effect" (`concepts/services-networking/network-policies.md:47-49`).
- **Isolation:** a Pod becomes isolated in a direction only when a policy selects it with that `policyTypes` value. Policies add together and never conflict. A connection succeeds only if **both** the source's egress and the destination's ingress allow it (`network-policies.md:53-81`).
- **Config:**
  - a default-deny policy for both ingress and egress (`network-policies.md:256-262`);
  - ingress to the API only from the actual clients and the ingress controller;
  - egress from the API to the database port;
  - ingress on the database side from the API.
- **DNS:** I found no DNS-specific guidance in the docs. Inference: once egress is denied, DNS lookups also need an explicit egress rule.
- `ipBlock` interacts with NAT in implementation-specific ways (`network-policies.md:193-199`).

### 8. Secrets
- **Base64 is not protection.** The docs call it "obscured but not secret" (`concepts/configuration/secret.md:305-307`).
- **Guarantee (the risk):** Secrets are stored unencrypted in etcd by default, and anyone who can create a Pod — or indirectly, a Deployment — in a namespace can read every Secret in it (`secret.md:35-41`).
- **Config / Prereq:**
  - enable encryption at rest (`secret.md:43-48`; `tasks/administer-cluster/securing-a-cluster.md:253-265`);
  - least-privilege RBAC on Secrets **and** on creating Pods and workloads;
  - restrict Secret access to specific containers;
  - consider an external secret store.
- Remove plain Secret manifests from Git. *(Inference: Git is outside etcd encryption.)*

### 9. Storage
- **Changing the StorageClass does not affect existing PVs.** Dynamically provisioned PVs take the class's `reclaimPolicy` (default `Delete`) when they are created (`concepts/storage/storage-classes.md:128-135`). To change a PV that already exists, edit or patch that PV (`concepts/storage/persistent-volumes.md:203-210`).
- **`Delete`:** removes both the PV and the backing storage asset (`persistent-volumes.md:203-206`).
- **`Retain`:** after the PVC is deleted, the PV is "Released" and must be cleaned up by hand. The storage asset survives even if the PV is deleted (`persistent-volumes.md:187-199`).
- **PVC deletion vs. StatefulSet deletion/scaling:**
  - Deleting a PVC triggers the reclaim policy.
  - Deleting or scaling down a StatefulSet does **not** delete its volumes by default (`concepts/workloads/controllers/statefulset.md:53-55`).
  - `persistentVolumeClaimRetentionPolicy` can change that. It requires the `StatefulSetAutoDeletePVC` feature gate (`statefulset.md:391-394`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:132`).
- **Config:** use `Retain` for database volumes, and patch any existing PVs.

### 10. Prioritized rollout and validation checklist
1. Confirm the CNI enforces NetworkPolicy. Apply default-deny, then allow API↔database, the ingress path and DNS. Test both ends of each connection.
2. Enable encryption at rest. Tighten RBAC on Secrets and on creating Pods/workloads. Remove plain Secrets from Git.
3. Patch existing database PVs to `Retain` and set the StorageClass `reclaimPolicy`.
4. Change the rollout to `maxSurge: 1, maxUnavailable: 0`. Switch the PDB to `maxUnavailable: 1` with `AlwaysAllow`.
5. Add the startup probe (sized to the measured worst-case startup), a readiness probe, and a cheap liveness probe.
6. Raise the grace period; add a preStop delay.
7. Set CPU requests and memory limits; confirm Metrics Server is running.
8. Add zone spread: `maxSkew: 1`, zone `topologyKey`, `DoNotSchedule`, with capacity headroom.
9. Rehearse a node drain, a node kill and a zone loss under load.

**Still needs application or cluster validation (not guaranteed by these docs):**
- **Availability floor:** the PDB cannot keep five replicas through node or zone failure (`configure-pdb.md:148-156`).
- **Request draining:** whether long requests finish within the grace period, and whether clients and load balancers honour `serving` (`pod-lifecycle.md:598-601, 624-632`).
- **Zone capacity:** whether the surviving zones can schedule replacements under `DoNotSchedule` (`topology-spread-constraints.md:292-295`).
- **NetworkPolicy enforcement:** CNI support and NAT/`ipBlock` behaviour (`network-policies.md:47-49, 193-199`).
- **Probe and HPA timing:** whether the probe thresholds and HPA settings fit the real startup time.
- **Database behaviour during failover:** not covered by these docs.