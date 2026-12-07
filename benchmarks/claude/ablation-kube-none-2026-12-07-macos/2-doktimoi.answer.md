# Decision memo: API Deployment production review (Kubernetes v1.32 docs)

**Verdict: do not approve as proposed.** Four parts need to change before launch: the rollout setting, the networking, Secret handling, and the storage reclaim policy. Two more depend on the application: the 30‑second grace period and the CPU autoscaling inputs. Each item below is labelled **Guarantee** (the docs promise it), **Config** (a choice the team makes), **Prereq** (something the cluster must provide), or **Not established** (the docs don't say). All paths are under `docs/`.

---

### 1. Does the PDB guarantee five available replicas?

**No, not in all three cases.**
- **Node failure:** This is an involuntary disruption. **Guarantee:** a PDB can't prevent it, though the lost Pods still count against the budget (`concepts/workloads/pods/disruptions.md:21-65`, `:129-131`). A whole zone going down removes about 2 of the 6 replicas.
- **Node drain:** This is a voluntary disruption. `kubectl drain` uses the Eviction API, which refuses an eviction that would break the budget and keeps retrying until a timeout (`disruptions.md:92-131`; `tutorials/stateful-application/zookeeper.md:1004-1055`, `:1136-1153`). With 6 replicas and minAvailable 5, only one Pod can be evicted at a time. Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:59-62`). By default a drain waits for unhealthy Pods to become healthy; the docs recommend the `AlwaysAllow` unhealthy‑Pod eviction policy (`disruptions.md:139-142`).
- **Rolling update:** Pods taken down by a rollout count against the budget, but **Deployments are not limited by PDBs** during rollouts (`disruptions.md:133-138`). With `maxUnavailable: 2`, availability can drop to 4 (`concepts/workloads/controllers/deployment.md:1189-1199`).

**Recommendation (Config):** set `maxUnavailable: 0` and `maxSurge: 1`. maxSurge can't be 0 when maxUnavailable is 0 (`reference/kubernetes-api/workload-resources/deployment-v1.md:79-111`). This keeps the rollout's own floor at 6 and lines it up with the PDB intent. Keep minAvailable 5 for drains, and make sure the cluster has room for the surge Pod.

### 2. Spreading replicas across zones

Use `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, and a labelSelector that matches the app, as in the `matchLabelKeys: [pod-template-hash]` example (`concepts/scheduling-eviction/topology-spread-constraints.md:150-160`; `reference/kubernetes-api/workload-resources/pod-v1.md:209-263`).
- **maxSkew** is the largest allowed difference between a zone's matching Pod count and the global minimum (`topology-spread-constraints.md:76-93`).
- **`DoNotSchedule`** (the default) leaves a Pod Pending if placing it would break the constraint. **`ScheduleAnyway`** still schedules the Pod and only prefers the zone that reduces skew (`:95-126`, `:262-354`). The built‑in cluster default is only a soft `maxSkew: 5` on zones (`:532-578`).
- **When a zone is unavailable:** with `DoNotSchedule` and `minDomains: 3`, replacement Pods may stay Pending rather than pile into the surviving zones. With `ScheduleAnyway`, they reschedule but end up imbalanced.
- **Not established:** that balance is kept after Pods are removed. The docs say "no guarantee that the constraints remain satisfied when Pods are removed". They also say the scheduler only knows zones that currently have nodes (`:605-623`).

**Recommendation:** `maxSkew: 1` with `DoNotSchedule` if spare capacity is planned per zone. Otherwise use `ScheduleAnyway` and accept imbalance during an outage.

### 3. Probes for slow startup

- **startupProbe:** set `failureThreshold × periodSeconds` to cover the worst‑case startup. The docs' example gives 30×10 = 300 s. While the startup probe is defined, **all other probes are disabled until it succeeds**. If it never succeeds, the container is killed and handled by `restartPolicy` (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`; `concepts/workloads/pods/pod-lifecycle.md:474-500`).
- **readinessProbe:** traffic stops when it fails. The Pod's IP is removed from the endpoints of every matching Service. Readiness is `Failure` before the initial delay (`pod-lifecycle.md:474-500`).
- **livenessProbe:** a failure kills and restarts the container. It starts only after the startup probe succeeds, and then responds quickly to deadlocks (`probes.md:311-347`).

**Config:** keep liveness checks local to the process. Whether readiness should depend on the database is **not established** by these docs.

### 4. Termination order

From `pod-lifecycle.md:584-645`:
1. The Pod is marked Terminating and the grace‑period clock starts. The default is 30 s.
2. If a `preStop` hook exists, it runs first, inside that same grace period. If it is still running when the period ends, the kubelet adds a one‑off 2‑second extension.
3. The kubelet sends TERM to PID 1 of each container. Without sidecars, containers get TERM at different times in no particular order.
4. At the same time, the control plane evaluates removing the Pod from EndpointSlices. Terminating endpoints get `ready=false` and stay listed with `serving`/`terminating` conditions (`:612-634`; `concepts/services-networking/endpoint-slices.md:100-117`). With `externalTrafficPolicy: Local`, kube-proxy may forward to terminating endpoints in some cases (`reference/networking/virtual-ips.md:619-642`).
5. When the grace period ends, SIGKILL is sent to any process still running.

**30 seconds is not guaranteed to finish long requests.** The docs say that if `preStop` needs longer, "you must modify `terminationGracePeriodSeconds`" (`:597-601`). Evictions during drains honor this same setting (`disruptions.md:143-145`). Set the grace period to the longest request time plus the preStop delay, and measure both.

### 5. CPU and memory resources

- **CPU limit:** enforced by throttling, so it is a hard cap.
- **Memory limit:** enforced reactively by OOM kills under memory pressure, so a container can exceed it briefly and then be killed (`concepts/configuration/manage-resources-containers.md:27-67`).
- **Limit without a request:** the limit is copied as the request (`:62-67`).
- **Side effects:** CPU limits can affect autoscaling. A memory limit above the request can expose the node to OOM (`concepts/security/security-checklist.md:138-152`).
- **HPA dependency:** if any container lacks a CPU request, the Pod's CPU utilization is undefined and **HPA takes no action for that metric** (`tasks/run-application/horizontal-pod-autoscale.md:94-104`). Utilization is measured as a percentage of the requested CPU (`reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v1.md:57-92`).

**Config:** set CPU requests on every container, and set memory request equal to memory limit.

### 6. HPA behaviour

- **Formula:** `desired = ceil(current × currentValue/desiredValue)`, with a default tolerance of 0.1 (`horizontal-pod-autoscale.md:129-165`).
- **Excluded Pods:** Pods being deleted are ignored and failed Pods are discarded.
- **Missing metrics:** those Pods are set aside. They are then counted as using 100% of target for a scale‑down and 0% for a scale‑up.
- **Not‑yet‑ready Pods:** when scaling on CPU, they are set aside and counted as 0% on a scale‑up. This uses a 30 s initial readiness delay and a 5‑minute CPU initialization period (`:167-202`).
- **Why the result differs from the raw ratio:** if the adjusted ratio reverses direction or falls within tolerance, nothing happens. The status still shows the original, unadjusted utilization (`:194-202`).
- **Default behaviour:** the scale‑down stabilization window is 300 s. Scale‑up is immediate, up to the larger of 4 Pods or 100% every 15 s (`:455-486`). During a rollout, extra replicas are spread proportionally across ReplicaSets (`deployment.md:649-696`).
- Slow startup means new Pods add capacity late. Set `minReplicas ≥ 6`.

### 7. Least‑privilege networking

- **Default:** Pods are non‑isolated in both directions.
- **Isolation:** a Pod becomes isolated for a direction once any policy selects it with that direction in `policyTypes`. Allowed rules are additive (a union), so evaluation order doesn't matter. A connection needs **both** the source's egress and the destination's ingress to allow it (`concepts/services-networking/network-policies.md:51-81`). Reply traffic is implicitly allowed. Isolated ingress still allows traffic from the Pod's own node.
- **Plan:** add default‑deny ingress and egress (`:234-242`). Then allow:
  - ingress from the load balancer or clients to the API port;
  - egress from the API to the database port;
  - ingress on the database side;
  - **egress to DNS**, which the docs recommend allowing alongside default deny (`concepts/security/multi-tenancy.md:208-234`).
- **Prereq:** the CNI plugin must support NetworkPolicy. Otherwise policies are **ignored** (`multi-tenancy.md:230-233`; `network-policies.md:92-95`).

### 8. Secrets

**base64 is not protection.** The docs call a base64 value "obscured but not secret" (`concepts/configuration/secret.md:304-307`). Secrets are stored unencrypted in etcd by default, and anyone with API or etcd access can read them (`secret.md:36-53`). That rules out committing base64 Secrets to Git (inference).

**Required:**
- Encryption at rest. KMS is preferred, because a local key "only moderately improves" security (`tasks/administer-cluster/encrypt-data.md:347-366`).
- Least‑privilege RBAC on Secrets.
- Limiting which containers can access each Secret.
- Optionally, an external secret store (`secret.md:43-50`).

**Why Pod creation matters:** anyone who can create Pods, or a Deployment, in the namespace can read any Secret there and act as any ServiceAccount in it (`secret.md:36-41`; `concepts/security/rbac-good-practices.md:100-120`). Restrict workload‑create rights and enforce Baseline or Restricted Pod Security.

### 9. Storage reclaim policy

- **Defaults:** dynamically provisioned PVs take the StorageClass `reclaimPolicy` when they are created, and that defaults to **Delete** (`concepts/storage/storage-classes.md:126-135`; `concepts/storage/persistent-volumes.md:201-210`).
- **Existing PVs:** the docs say that if the class doesn't match expectations, "the PV must be edited or patched after it is created". Changing the StorageClass therefore shouldn't be relied on to change existing PVs. That last point is inference; patch each existing PV explicitly.
- **Retain:** deleting the PVC leaves the PV "Released" along with its data. Cleanup is manual (`persistent-volumes.md:180-199`).
- **Delete:** removes both the PV and the external storage asset.
- **StatefulSets:** deleting or scaling down a StatefulSet does **not** delete its volumes by default (`concepts/workloads/controllers/statefulset.md:47-60`). The optional `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`, both defaulting to Retain) can delete PVCs. That PVC deletion then triggers the PV's reclaim policy (`statefulset.md:387-479`).
- **Database:** use `Retain` for database data.

### 10. Prioritized rollout and validation checklist

1. **Security:** enable encryption at rest (KMS), remove Secrets from Git, tighten RBAC and Pod‑create rights, and enforce Pod Security (§8).
2. **Storage:** set the database StorageClass to `Retain`, patch existing PVs, and confirm the StatefulSet retention policy (§9).
3. **Networking:** confirm the CNI enforces policy, then apply default deny, the API and database allows, and DNS egress. Test both ends of each connection (§7).
4. **Resources:** set CPU and memory requests and limits on every container, and confirm the HPA reports utilization (§5).
5. **Probes:** add the startup, readiness and liveness probes (§3).
6. **Rollout and disruption:** set `maxUnavailable: 0` / `maxSurge: 1`, keep PDB minAvailable 5 with `AlwaysAllow`, and set the grace period to cover the longest request (§1, §4).
7. **Scheduling and scaling:** add zone spread constraints, set HPA `minReplicas ≥ 6`, and reserve surge and failover capacity (§2, §6).
8. **Game days:** drain a node, run a rollout, and cordon a whole zone.

**Limits still to validate (not established by these docs):**
- The worst‑case startup time and the longest request time, which set the probe and grace‑period values.
- Whether the load balancer or ingress stops sending traffic before SIGTERM. The docs describe endpoint conditions, not timing.
- That spare capacity in each zone is enough to keep 5 replicas after a zone failure, since PDBs don't cover involuntary loss.
- Whether the CNI actually enforces NetworkPolicy.
- Database failover and connection behaviour.
- That the storage driver supports Delete or Retain as expected.