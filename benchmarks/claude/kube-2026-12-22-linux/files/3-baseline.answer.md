# Decision memo: six-replica API, three zones, Kubernetes v1.32

**Recommendation: do not approve the design as written.** Four parts of it conflict with what the docs say:
- The PDB (`minAvailable: 5`) does not hold during a rollout with `maxUnavailable: 2`.
- Default-allow networking leaves the Pods open.
- Base64 Secrets kept in Git are only encoded, not protected.
- Dynamically provisioned volumes get the `Delete` reclaim policy unless you set something else.

All paths below are relative to `docs/`. Each point is labelled as a **guarantee** (the docs promise it), **config** (a choice we make), **prereq** (something that must already be in place), or **not established** (the docs don't say).

---

### 1. Does the PDB keep five replicas available?

- **Node failure: no.** A hardware failure or a node dropping off the network is an "involuntary disruption" (`concepts/workloads/pods/disruptions.md:21-34`). A PDB cannot prevent these, but they still use up the budget (`:130-131`).
- **Node drain: yes, for evictions only (guarantee).** `kubectl drain` uses the Eviction API, which respects PDBs and retries rejected evictions (`:107-116`). With 6 replicas and `minAvailable: 5`, it evicts one Pod at a time (`:118-121`). Deleting Pods or Deployments directly skips the PDB (`:63-64`). By default, a drain waits for unhealthy Pods to become healthy. The docs recommend `AlwaysAllow` for the unhealthy Pod eviction policy (`:138-141`).
- **Rolling update: no.** Pods taken down by a rollout count against the budget, but Deployments are "not limited by PDBs when doing rolling upgrades" (`:133-136`). With `maxUnavailable: 2`, only 4 of 6 replicas need to be available (`concepts/workloads/controllers/deployment.md:1191-1199`). That is below 5.
- **HPA interaction (config).** The PDB's "intended" count comes from the Deployment's `.spec.replicas`, which the HPA changes (`disruptions.md:126-128`). If the HPA scales down to 5, the PDB allows zero evictions and drains will block.

**Recommendation:** set `maxUnavailable: 0` and `maxSurge: 1`. This is allowed as long as surge is non-zero (`deployment.md:1194, 1203-1206`). Also set `minReadySeconds`, and a `progressDeadlineSeconds` larger than it (`:1314-1328`). Consider `maxUnavailable: 1` in the PDB instead of `minAvailable: 5`.

### 2. Spreading replicas across zones

- **`topologyKey: topology.kubernetes.io/zone`** groups nodes into one domain per value of that label (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`).
- **`maxSkew: 1`** caps the difference between the fullest zone and the emptiest one (`:82-93`). For 6 replicas that means 2/2/2.
- **`DoNotSchedule`** (the default) leaves a Pod unscheduled rather than break the skew. **`ScheduleAnyway`** schedules it anyway, preferring nodes that reduce skew (`:124-126`).
- **Rollouts:** add `matchLabelKeys: [pod-template-hash]` so each revision is spread on its own (`:134-163`).
- **Zone loss (not established).** The two Pods in the lost zone are an involuntary loss, leaving 4 available. Whether replacements stay Pending under `DoNotSchedule` depends on:
  - whether that zone's nodes still exist, since zones are learned from existing nodes (`:614-619`);
  - `nodeTaintsPolicy`, which defaults to Ignore, so tainted nodes still count (`:179-185`).
- **Spread is not maintained after scheduling.** Constraints are not re-checked when Pods are removed, so scale-down can leave zones unbalanced (`:607-608`).

**Recommendation:** use `ScheduleAnyway` for zones (or `DoNotSchedule` with a tested zone-loss drill), plus a per-host constraint. Scale up so that losing one zone still leaves enough capacity.

### 3. Probes for slow startup

- **Startup probe.** While it is running, liveness and readiness are switched off. If it fails, the container is killed and restarted (`concepts/workloads/pods/pod-lifecycle.md:492-497`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35`).
- **Sizing (config).** Set `failureThreshold × periodSeconds` to cover the worst-case startup. For example, 30 × 10 gives 300s; if startup never succeeds, the container is killed after that (`…probes.md:311-347`). Delays on the other probes only start counting after the startup probe succeeds (`:398-402`).
- **When traffic stops.** Readiness runs for the container's whole life (`:361`). After `failureThreshold` consecutive failures, the Pod's `Ready` condition becomes false and the Pod is taken out of the Service endpoints; the container is not restarted (`:412-422`; `pod-lifecycle.md:485-490`).
- **When a container restarts.** Only when liveness (or startup) fails `failureThreshold` times (`…probes.md:415-418`). Liveness and readiness do not depend on each other (`:365-368`).
- **Avoid cascading restarts.** A badly designed liveness probe can restart containers under load (`:43-47`). Keep liveness to the app's own health. Readiness can also check the database (`pod-lifecycle.md:524-528`), and a common pattern gives liveness a higher threshold (`…probes.md:19-21`).

### 4. Termination order — are 30 seconds enough?

- **The clock.** On deletion, the API records the grace period and the kubelet starts shutdown (`pod-lifecycle.md:584-589`).
- **preStop.** It runs first, and it uses up the same grace period; if it overruns, the kubelet adds only a one-off 2 seconds (`:591-601`).
- **SIGTERM.** Sent after preStop; containers receive it in no guaranteed order (`:572, 603-610`).
- **Endpoints.** In parallel, the control plane marks the Pod's endpoints as terminating with `ready=false`. They are not removed immediately, and a `serving` condition is available for draining (`:612-632`).
- **SIGKILL.** Any process still running when the grace period ends is killed (`:636-639`). Pods evicted by a drain also get graceful termination (`disruptions.md:143-144`).

**Answer: no.** Nothing guarantees that long requests finish within 30 seconds. Measure the longest request, then set `terminationGracePeriodSeconds` to at least preStop time + longest request + margin.

### 5. Resources

- **CPU limit:** a hard ceiling. Going over it means throttling, not a kill (`concepts/configuration/manage-resources-containers.md:43-45, 252-254`).
- **CPU request:** a weighting used when CPU is contended (`:255-257`).
- **Memory limit:** enforced by OOM kills, reactively, so usage can briefly go above the limit (`:48-52`). If PID 1 is OOM-killed, the container restarts (`:261-265`).
- **HPA dependency.** The HPA measures utilization as a percentage of the request. If any container lacks a CPU request, utilization is undefined and the HPA **takes no action** (`tasks/run-application/horizontal-pod-autoscale.md:90-102`).

**Recommendation:** set CPU requests on every container, including sidecars.

### 6. HPA behavior

- **Formula:** `ceil(current × currentMetric/target)`, skipped when the ratio is within the 0.1 tolerance (`horizontal-pod-autoscale.md:135-147`).
- **What is excluded:** Pods being deleted are ignored, failed Pods are dropped, and Pods missing metrics are set aside (`:156-161`).
- **Slow starters:** for CPU, Pods that are not yet ready are set aside. This is governed by `initial-readiness-delay` (30s) and `cpu-initialization-period` (5 min) (`:163-178`).
- **Missing metrics:** these Pods are assumed to use 100% of target on scale-down and 0% on scale-up. Not-yet-ready Pods are assumed to use 0% on scale-up. If the recalculated ratio flips direction or falls within tolerance, the HPA does nothing (`:183-197`). The HPA status still shows the raw average (`:199-202`).
- **Downscale stabilization:** a 300s window; the HPA picks the highest recommendation within it (`:213-218, 480-481`).

So actual scaling can differ from the raw ratio. Slow startup also makes scale-up slower than the formula suggests.

### 7. Least-privilege networking

- **Prereq:** the CNI plugin must enforce NetworkPolicy, otherwise policies have no effect (`concepts/services-networking/network-policies.md:16, 47-49`).
- **Isolation per direction.** Pods allow all traffic until a policy selects them for that direction (`:53-73`).
- **Additive.** Policies combine as a union and never conflict (`:75-77`).
- **Both ends must allow.** The source's egress and the destination's ingress must both permit a connection (`:79-81`).

**Plan:**
- Default-deny ingress and egress (`:214-259`).
- Allow ingress from the client or ingress Pods to the API port.
- Allow egress from the API to the database port. The database's own ingress policy must allow it too.
- Allow egress to DNS. *Not established:* these docs say nothing about DNS in NetworkPolicy, but default-deny egress blocks every destination you haven't allowed.

Policies take effect after some delay and Pods may start unprotected (`:362-388`), so the app must tolerate it.

### 8. Secrets

Base64 is not protection. It is "obscured but not secret" (`concepts/configuration/secret.md:306-307`), and Secrets are stored unencrypted in etcd by default (`:36-37`). Committing them to Git exposes them to anyone with repository access.

Required steps:
- **Encryption at rest (config).** The default `identity` provider gives no confidentiality (`tasks/administer-cluster/encrypt-data.md:64-66, 310`). Secrets already stored must be rewritten to become encrypted (`:590-597`).
- **Least-privilege RBAC.** Not only `get`: `list` and `watch` also reveal Secret contents (`concepts/security/rbac-good-practices.md:93-98`).
- **Workload creation rights.** Anyone who can create Pods — or Deployments — in a namespace can read every Secret in it (`secret.md:38-40`; `rbac-good-practices.md:100-106`).
- Isolate by namespace. Privileged containers can read every Secret on their node (`secret.md:667-674`).

### 9. Storage reclaim policy

- **Dynamic volumes inherit the class policy at creation.** A StorageClass without a policy defaults to `Delete` (`concepts/storage/storage-classes.md:128-132`; `concepts/storage/persistent-volumes.md:205-210`).
- **Changing the StorageClass does not fix existing PVs.** The docs say existing PVs "must be edited or patched after it is created" (`persistent-volumes.md:207-210`). That implies, though doesn't state outright, that changing the class has no effect on PVs that already exist.
- **Retain vs Delete.** With `Retain`, deleting the PVC leaves the PV and its data "released" and needing manual cleanup (`:185-199`). With `Delete`, deleting the PVC deletes the PV and the underlying storage (`:203-206`).
- **PVC deletion vs StatefulSet deletion/scaling.** Deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). That only changes if `persistentVolumeClaimRetentionPolicy` `whenDeleted`/`whenScaled` is set to `Delete`. The default is `Retain`, and node failure is not affected (`:391-423`).

**Recommendation:** use `Retain` for database volumes, and patch existing PVs.

### 10. Prioritized rollout checklist

1. **Secrets:** take them out of Git, enable encryption at rest, rewrite existing Secrets, and audit RBAC for `get`/`list`/`watch` and workload creation.
2. **Storage:** set the StorageClass to `Retain`, patch existing PVs, and confirm the StatefulSet retention policy.
3. **Resources:** set CPU and memory requests and a memory limit on every container. Decide on a CPU limit only after load testing.
4. **Probes:** a startup probe sized to the worst-case startup, a lightweight liveness probe, and a readiness probe that checks the database.
5. **Termination:** a preStop hook, and a grace period of at least the longest request plus preStop time.
6. **Rollout:** `maxSurge: 1`, `maxUnavailable: 0`, `minReadySeconds`, and `progressDeadlineSeconds`. Use a PDB with `AlwaysAllow` for unhealthy Pods.
7. **Spread:** zone and host constraints with `matchLabelKeys`.
8. **HPA:** set `minReplicas` so a zone loss plus one eviction still leaves enough capacity, and review the scale-down behavior.
9. **NetworkPolicy:** default-deny plus allow rules for clients, the database, and DNS, after confirming the CNI enforces them.

**Still to validate in the application or cluster (the docs don't guarantee these):**
- **Request duration vs grace period.** Nothing guarantees completion within 30s (`pod-lifecycle.md:636-639`). Measure p99.9 request time under a drain.
- **Zone-loss behavior.** Pending vs rescheduled depends on node state and taints (`topology-spread-constraints.md:179-185, 614-619`). Run a zone-loss drill.
- **CNI enforcement and timing**, including how DNS behaves under default-deny (`network-policies.md:47-49, 380-381`).
- **Metrics Server availability** for the HPA (`horizontal-pod-autoscale.md:113-116`).
- **Load-balancer handling of terminating endpoints.** The docs describe what the endpoints expose (`ready=false`, `serving`), not how each load balancer drains (`pod-lifecycle.md:624-632`).
- **Database connection limits during surge.** The docs don't cover this.
- **Whether the cluster runs automated voluntary disruptions** such as node upgrades or autoscaler compaction (`disruptions.md:81-85`).