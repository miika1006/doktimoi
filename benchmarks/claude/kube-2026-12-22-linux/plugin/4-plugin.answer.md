# Decision memo: API Deployment production review (Kubernetes v1.32 docs)

**Verdict: Do not approve the design as proposed.** Six problems block approval:

- The PDB does not protect against node failure or rolling updates.
- `minAvailable: 5` conflicts with `maxUnavailable: 2`.
- Nothing has been shown to make 30 s enough for long requests.
- Default-allow networking is not least privilege.
- Base64 Secrets in Git are not protected.
- The reclaim policy of the dynamically provisioned storage is `Delete` by default.

All paths below are relative to `docs/`. Each point is labeled **[G]** documented guarantee/behavior, **[C]** configuration choice, **[P]** prerequisite, or **[N]** not established by the docs.

---

### 1. Does the PDB keep five replicas available?

- **Node failure: no.** **[G]** Hardware failure, kernel panic, VM loss, network partition and node-pressure eviction are *involuntary* disruptions (`concepts/workloads/pods/disruptions.md:26-34`). PDBs "cannot prevent" these, though they do count against the budget (`disruptions.md:130-131`). The task guide says a budget "does not truly guarantee" the number and "can only protect against voluntary evictions" (`tasks/run-application/configure-pdb.md:148-155`).
- **Node drain: yes, within limits.** **[G]** A drain evicts through the Eviction API, so the PDB applies. With 6 replicas, minAvailable 5 lets only one Pod be evicted at a time. Each eviction honors `terminationGracePeriodSeconds` (`disruptions.md:143-145`). If minAvailable equals the replica count, the drain never completes (`configure-pdb.md:157-161`). By default, a drain waits for unhealthy Pods to become healthy; the docs recommend the `AlwaysAllow` unhealthy-pod eviction policy instead (`disruptions.md:138-141`). Deleting Pods or Deployments bypasses PDBs (`disruptions.md:62-65`).
- **Rolling update: no.** **[G]** Rolling-update Pods count against the budget, but "Deployment and StatefulSet are not limited by PDBs when doing rolling upgrades." Update safety comes from the workload spec (`disruptions.md:133-136`). With `maxUnavailable: 2`, the old ReplicaSet can drop to 4 available Pods immediately (`concepts/workloads/controllers/deployment.md:1189-1200`).
- **Recommendation [C]:** use `maxUnavailable: 0` with `maxSurge: 1` (or 25%, which rounds up to 2). maxUnavailable may be 0 only if maxSurge is non-zero (`deployment.md:1192-1195, 1202-1206`). Keep `minAvailable: 5` for drains and add `unhealthyPodEvictionPolicy: AlwaysAllow`.

### 2. How should replicas spread across zones?

- **Fields [G]:**
  - `topologyKey` is a node label key. Each distinct value is one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:115-120`).
  - `maxSkew` is the maximum allowed difference from the global minimum under `DoNotSchedule` (`topology-spread-constraints.md:82-91`).
  - `DoNotSchedule` (the default) refuses to place a Pod that breaks the constraint. `ScheduleAnyway` places it anyway and only prefers nodes that reduce skew (`topology-spread-constraints.md:122-126`). That preference is weighed together with other scoring factors (`topology-spread-constraints.md:350-354`).
- **Defaults [G]:** with no constraints configured, the built-in defaults include zone `maxSkew: 5, ScheduleAnyway` (`topology-spread-constraints.md:536-547`). For 6 replicas, that is effectively no zone guarantee.
- **Recommendation [C]:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, and `minDomains: 3` (allowed only with `DoNotSchedule`; `topology-spread-constraints.md:95-113`). Add a hostname constraint with `ScheduleAnyway`.
- **Zone unavailable [G]:**
  - Domains are discovered only from existing nodes. A zone with zero nodes is not considered until it has a node (`topology-spread-constraints.md:614-623`).
  - Constraints are not re-enforced when Pods are removed (`topology-spread-constraints.md:607-611`).
  - Under `DoNotSchedule`, replacement Pods may stay Pending rather than pile into the surviving zones. Under `ScheduleAnyway`, they would land unevenly.
- **[N]** The docs do not say whether 4 Pods in two zones can carry the load. That is a capacity decision for the team.

### 3. Probes for slow startup

- **Startup probe [G]:** while a startup probe is defined, all other probes are disabled until it succeeds. If it fails, the container is killed and its restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:492-497`). Set `failureThreshold × periodSeconds` to cover the worst-case startup time. For example, 30×10 gives 300 s, after which liveness takes over (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-345`).
- **When traffic stops [G]:** when the readiness probe fails, the Pod's IP is removed from the endpoints of every matching Service. Readiness starts as Failure (`pod-lifecycle.md:485-490`).
- **When the container restarts [G]:** when the liveness probe fails, the kubelet kills the container (`pod-lifecycle.md:480-484`).
- **Recommendation [C]:**
  - A startup probe sized from measured P99 startup time.
  - A readiness probe that checks the app's own ability to serve.
  - A liveness probe on a cheap endpoint with a higher failureThreshold than readiness, so the Pod is marked not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).
  - Do not make liveness depend on the database. Bad liveness probes cause cascading restarts under load (`configure-liveness-readiness-startup-probes.md:43-48`).

### 4. Termination order

**Order [G]:**
1. The Pod is marked Terminating, and the grace-period clock starts.
2. `preStop` runs if defined. The default grace period is 30 s. If preStop is still running when the period ends, the kubelet grants a one-time 2 s extension. If preStop needs more time, raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:584-601`).
3. Each container receives TERM, in arbitrary order (`pod-lifecycle.md:603-610`).
4. When the grace period expires, KILL is sent to any remaining processes (`pod-lifecycle.md:572-574`).

**Endpoints [G]:** at the same time, the endpoints are marked terminating with `ready=false`, so load balancers stop sending them regular traffic. `serving` shows actual readiness for draining (`pod-lifecycle.md:612-632`; `concepts/services-networking/endpoint-slices.md:102-117`).

**Is 30 s guaranteed to finish requests? No.** **[G]** 30 s is a hard deadline for preStop plus shutdown together. **[N]** Whether long requests finish in time is not established by the docs. Set the grace period to at least the longest request time plus preStop delay plus margin, and handle SIGTERM in the application.

### 5. Resources

- **CPU vs memory limits [G]:** a CPU limit is enforced by throttling. A memory limit is enforced reactively by OOM kills, which happen only when the kernel detects memory pressure (`concepts/configuration/manage-resources-containers.md:43-54`).
- **Missing CPU requests break HPA [G]:** if any container lacks a CPU request, the Pod's CPU utilization is undefined and HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`). Utilization is a percentage of *requested* CPU (`reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v1.md:92`).
- **Recommendation [C]:** set CPU requests on every container, including sidecars, and memory limits. Decide on CPU limits only after measuring tail latency, because throttling can stretch long requests.

### 6. HPA behavior

**Missing metrics and not-ready Pods [G]:**
- Pods that are being deleted are ignored, and failed Pods are discarded.
- Pods missing metrics are set aside.
- For CPU, not-yet-ready Pods are set aside. The windows are `initial-readiness-delay` (default 30 s) and `cpu-initialization-period` (default 5 min).
- When recomputing, missing Pods are assumed to use 100% of the target on scale-down and 0% on scale-up. Not-ready Pods are assumed to use 0% on scale-up.
- If the recomputed ratio reverses direction or falls within tolerance, nothing scales (`horizontal-pod-autoscale.md:155-196`).
- The default tolerance is 0.1 (`horizontal-pod-autoscale.md:141-147`).

**Default behavior [G]:** scale-down uses a 300 s stabilization window. Scale-up has no window and may add up to 100% or 4 Pods every 15 s, whichever is larger (`horizontal-pod-autoscale.md:457-486`).

So scaling differs from the raw ratio because of tolerance, set-aside Pods, conservative assumptions and stabilization. Slow startup also delays new capacity.

### 7. Networking (least privilege)

- **Isolation [G]:** Pods accept all traffic in both directions until a policy selects them for Ingress or Egress. After that, only allowed connections pass, reply traffic is implicitly allowed, and policies combine additively without conflicts (`concepts/services-networking/network-policies.md:59-77`).
- **Both ends [G]:** a connection needs egress permission on the source *and* ingress permission on the destination (`network-policies.md:79-81`).
- **Recommendation [C]:**
  - Start from default deny for ingress and egress (`network-policies.md:256-262`).
  - Allow ingress to the API from the ingress controller's namespace and Pods only.
  - Allow egress from the API to the database Pods or CIDR on the database port.
  - Allow ingress on the database side from the API.
  - Allow DNS egress.
- **DNS [N]:** the docs I retrieved do not explicitly discuss DNS. That egress deny blocks name resolution is my inference.
- **CNI [P]:** the network plugin must support NetworkPolicy. Without one, policies "have no effect" (`network-policies.md:47-49`). The `endPort` field also needs CNI support (`network-policies.md:301-307`).

### 8. Secrets

- **Base64 is not protection [G].** Secrets are stored unencrypted in etcd by default, and anyone with API or etcd access can read them (`concepts/configuration/secret.md:35-38`).
- **Steps [P/C]:**
  - Enable encryption at rest (`secret.md:42-44`; `tasks/administer-cluster/encrypt-data.md:12-17`). Restrict the encryption config file, which may hold keys (`encrypt-data.md:417-422`). An `identity` fallback still reads plaintext (`encrypt-data.md:441-442`).
  - Use least-privilege RBAC (`secret.md:45-47`). `get`, `list` and `watch` all reveal Secret contents (`concepts/security/rbac-good-practices.md:95-98`; `reference/access-authn-authz/authorization.md:93-97`).
- **Why Pod-create permission matters [G]:** anyone who can create Pods or Deployments in a namespace can read any Secret in it (`secret.md:38-40`). They also gain the API access of any ServiceAccount there (`rbac-good-practices.md:102-109`). Enforce Baseline or Restricted Pod Security (`rbac-good-practices.md:110-115`), and isolate with namespaces (`secret.md:669-674`).
- **[N]** The docs do not cover how to keep Secrets out of Git. That is an organizational control the team needs to define.

### 9. Storage reclaim

- **Default is Delete [G]:** dynamically provisioned PVs take the class's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`). Delete removes both the PV and the external storage asset (`concepts/storage/persistent-volumes.md:203-207`). Retain keeps the volume in "Released" state for manual cleanup (`persistent-volumes.md:187-199`).
- **Changing the class does not fix existing PVs.** The docs say that otherwise "the PV must be edited or patched after it is created" (`persistent-volumes.md:207-210`). My reading, inferred from that text: changing the StorageClass does not rewrite existing PVs, so they must be patched individually.
- **PVC deletion vs StatefulSet deletion/scaling [G]:**
  - Deleting a PVC triggers the PV's reclaim policy.
  - StatefulSet scale-down does not delete PVCs by default (`tasks/run-application/run-replicated-stateful-application.md:457-459`).
  - `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default Retain) applies only to StatefulSet deletion or scale-down (`concepts/workloads/controllers/statefulset.md:387-420`).
  - The docs' text on that field still names the `StatefulSetAutoDeletePVC` feature gate as a requirement (`statefulset.md:391-394`). **[P]** Confirm it is enabled in the cluster.

### 10. Prioritized rollout and validation checklist

1. Change Secrets: remove them from Git, enable encryption at rest, scope RBAC, and enforce Pod Security.
2. Set the reclaim policy to Retain for database volumes and patch existing PVs.
3. Set `maxUnavailable: 0` and `maxSurge: 1`; keep `minAvailable: 5` with `AlwaysAllow`.
4. Add startup, readiness and liveness probes; set the grace period from measured request durations and add a preStop delay.
5. Set CPU requests on all containers; tune HPA `behavior`.
6. Add zone spread with `maxSkew: 1`, `DoNotSchedule` and `minDomains: 3`.
7. Confirm CNI support, then apply default-deny plus explicit allows, including DNS.
8. Validate in staging: drain a node, run a rollout under load, kill a zone, run an HPA load test, and confirm the database can't be reached from unrelated Pods.

**Limits that still need application or cluster validation:**
- Whether 4 Pods (a lost zone) or 5 Pods carry peak load.
- Real worst-case startup time and request duration, which determine whether probe thresholds and the grace period are long enough.
- CNI enforcement of NetworkPolicy, including DNS and database paths.
- Whether the node autoscaler is topology-aware and recovers empty zones.
- That the CSI/storage provisioner honors Retain and how it behaves on zone failure.
- That the database tolerates connection churn during rollouts.