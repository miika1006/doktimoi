# Decision memo: API Deployment hardening review (Kubernetes v1.32 docs only)

**Verdict:** Do not approve the design as proposed. Several of its assumptions are not guaranteed by the documentation. One setting works directly against another: the rolling update's `maxUnavailable: 2` goes past the PDB's `minAvailable: 5`. Several of the safety measures also depend on cluster features that are not confirmed (a NetworkPolicy-capable CNI, encryption at rest, Metrics Server).

Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs.

---

### 1. Does the PDB keep five replicas available?

No, it does not guarantee five in any of the three cases.

- **Node failure:** **[G]** The docs say a PDB "does not truly guarantee" the stated number. It "can only protect against voluntary evictions" (`tasks/run-application/configure-pdb.md:148-155`). Node failure is an involuntary disruption (`concepts/workloads/pods/disruptions.md:23-34`). Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:130-131`).
- **Node drain:** **[G]** `kubectl drain` goes through the Eviction API, which respects the PDB. Rejected evictions are retried until the Pods are gone or a timeout is reached (`disruptions.md:99-121`). With 6 replicas and `minAvailable: 5`, one voluntary eviction is allowed at a time. That is an inference from the 5-replica example in `disruptions.md:117-121`. Unhealthy Pods can block a drain unless the `AlwaysAllow` unhealthy-Pod eviction policy is set (`disruptions.md:138-141`). If `minAvailable` equals the replica count, the drain never completes (`configure-pdb.md:157-161`). This matters if the HPA ever scales the Deployment down to 5.
- **Rolling update:** **[G]** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). `maxUnavailable: 2` lets availability drop to 4 of 6 (`concepts/workloads/controllers/deployment.md:1191-1199`).
- **Recommendation [C]:** Use `maxUnavailable: 0` with `maxSurge: 1`. The docs allow this because 0 is forbidden only when `maxSurge` is also 0 (`deployment.md:1191-1194`). Add `unhealthyPodEvictionPolicy: AlwaysAllow`, and keep HPA `minReplicas` above 5.

### 2. How should replicas be spread across zones?

Use `topologySpreadConstraints` with `topologyKey: topology.kubernetes.io/zone` and `maxSkew: 1`.

- **[G] Definitions** (`concepts/scheduling-eviction/topology-spread-constraints.md:76-126`):
  - `maxSkew` is the largest allowed difference between a domain's matching-Pod count and the global minimum.
  - `topologyKey` names a node label. Nodes with the same value form one domain.
  - `DoNotSchedule` is the default and leaves an unsatisfiable Pod unscheduled.
  - `ScheduleAnyway` still schedules the Pod and only prefers placements that reduce skew. That preference is weighed together with other scheduling priorities (`topology-spread-constraints.md:350-354`).
- **[G] When a zone is unavailable** (`topology-spread-constraints.md:607-623`):
  - Removing Pods is not guaranteed to keep the constraints satisfied.
  - Domains are learned only from existing nodes. A node pool that scales to zero drops out of consideration.
- **[N]** The docs do not establish exactly how many Pods stay Pending during a zone outage. My inference is that, with `DoNotSchedule`, replacements may stay Pending if placing them would exceed the skew.
- **Choice:** Prefer `ScheduleAnyway` for availability, or `DoNotSchedule` plus `minDomains: 3` (`topology-spread-constraints.md:96-117`) for strict spread. If you choose strict spread, accept that some Pods may stay Pending.

### 3. Which probes fit slow startup?

- **Startup probe [C]:** Mirror the liveness check, and set `failureThreshold × periodSeconds` to cover the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-340`).
  - **[G]** While a startup probe is defined, no other probes run until it succeeds. If it fails, the container is restarted (`reference/kubernetes-api/workload-resources/pod-v1.md:1028`).
- **Readiness probe:** **[G]** A failed readiness probe removes the Pod from Service endpoints, and readiness defaults to Failure before the initial delay (`concepts/workloads/pods/pod-lifecycle.md:485-490`). The container is not restarted; `Ready` is set to false (`configure-liveness-readiness-startup-probes.md:419-422`). Traffic stops at that point.
- **Liveness probe:** **[G]** After `failureThreshold` consecutive failures, the container restarts, honoring `terminationGracePeriodSeconds` (`configure-liveness-readiness-startup-probes.md:413-418`).
- **Ordering:** **[G]** Readiness and liveness probes run in parallel and do not depend on each other (`configure-liveness-readiness-startup-probes.md:360-388`).
- **Design note:** Keep the liveness check cheap and dependency-free. Otherwise a slow database could trigger restarts. This is an inference, not something the docs state.

### 4. Termination order, and whether 30 seconds is enough

- **[G] Order** (`pod-lifecycle.md:559-640`):
  1. The Pod is marked Terminating.
  2. The kubelet runs `preStop`. The grace-period clock is already running, and `preStop` gets only a one-off 2-second extension.
  3. TERM is sent to PID 1 of each container, in arbitrary order.
  4. In parallel, the control plane marks endpoints as terminating. `ready` is always false, so load balancers stop sending regular traffic, and `serving` reflects actual readiness for draining (`concepts/services-networking/endpoint-slices.md:102-117`).
  5. When the grace period expires, SIGKILL is sent.
- **[G] Default:** The default grace period is 30 s. If `preStop` needs longer, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:591-599`).
- **[N]** The docs do not guarantee that 30 s is enough to finish long requests. Measure p99 request duration plus preStop time, then set the grace period above that.

### 5. CPU requests, limits, and memory limits

- **Throttling vs OOM:**
  - **[G]** CPU limits are enforced by throttling, and the limit is a hard cap (`concepts/configuration/manage-resources-containers.md:27-47`).
  - **[G]** Memory limits are enforced reactively by OOM kills, and only when the kernel detects memory pressure (`manage-resources-containers.md:48-54`).
  - **[G]** If a limit is set without a request, the limit is copied as the request (`manage-resources-containers.md:63-67`).
- **Effect on HPA:** **[G]** HPA utilization is a percentage of the request. If any container lacks a CPU request, utilization is undefined and the HPA "will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **[P]** `metrics.k8s.io` is usually provided by Metrics Server, which must be launched separately (`horizontal-pod-autoscale.md:113-118`).

### 6. HPA behavior: missing metrics, not-ready Pods, and scale-down

- **[G] Base ratio:** The HPA computes `ceil(current × ratio)` and skips scaling within a 0.1 tolerance (`horizontal-pod-autoscale.md:129-151`).
- **[G] Pods set aside:**
  - Pods with missing metrics are set aside.
  - For CPU, Pods that are not yet ready, or whose latest sample predates readiness, are also set aside. This uses a 30 s initial-readiness delay and a 5 min CPU-initialization period (`horizontal-pod-autoscale.md:156-182`).
- **[G] Conservative recompute:**
  - Missing-metric Pods are assumed to use 100% of the target on scale-down and 0% on scale-up.
  - Not-yet-ready Pods count as 0% on scale-up.
  - If the recomputed ratio reverses direction or falls within tolerance, nothing happens. Status still shows the raw average (`horizontal-pod-autoscale.md:184-202`).
- **[G] Default stabilization:** Scale-down uses a 300 s stabilization window. Scale-up is immediate, by up to 100% or 4 Pods per 15 s (`horizontal-pod-autoscale.md:461-486`).
- **Slow startup matters here:** Scale-ups are dampened while new Pods start, so actual scaling differs from the raw ratio.
- **[C]** Remove `spec.replicas` from the manifest so that `kubectl apply` does not fight the HPA (`horizontal-pod-autoscale.md:564-570`).

### 7. Least-privilege networking

- **[G] Isolation:** Pods are non-isolated by default. A policy that selects a Pod with `Ingress` or `Egress` in `policyTypes` isolates it in that direction. Allowed rules then combine additively, and reply traffic is implicit (`concepts/services-networking/network-policies.md:59-73`).
- **[G] Both ends:** The source's egress and the destination's ingress must both allow a connection (`network-policies.md:79-81`).
- **[C] Plan:**
  - Default-deny ingress and egress (`network-policies.md:236-242`).
  - Allow ingress from the frontend or ingress controller to the API port.
  - Allow egress from the API to the database port, and make sure the database side also allows ingress from the API.
  - Allow DNS egress to `kube-dns`, which listens on 53/UDP and 53/TCP in `kube-system` (`tasks/administer-cluster/dns-debugging-resolution.md:160-171`).
- **[N]** The retrieved docs do not provide a ready-made DNS-allow policy. Validate DNS resolution after applying default-deny.
- **[P]** Without a CNI that implements NetworkPolicy, policies "will have no effect" or are ignored (`network-policies.md:47-49`; `concepts/security/multi-tenancy.md:231-234`).

### 8. Are base64-encoded Secrets in Git enough?

No.

- **[G]** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. Anyone who can create a Pod, or a Deployment, in the namespace can read any Secret there (`concepts/configuration/secret.md:35-44`).
- **Encryption at rest:** Enable it (`secret.md:44`; `tasks/administer-cluster/securing-a-cluster.md:253-262`). It protects against etcd backup exposure.
- **RBAC:** `get`, `list` and `watch` are equivalent ways to reveal Secret data (`reference/access-authn-authz/authorization.md:93-97`; `concepts/security/rbac-good-practices.md:95-98`).
- **Namespaces:** Use them as trust boundaries, and treat in-namespace boundaries as weak (`rbac-good-practices.md:117-120`; `secret.md:669-674`).
- **[N]** The docs reviewed here do not offer a Git-side solution. Committing base64 values in Git is plaintext exposure. That is an inference: base64 is an encoding, not encryption.

### 9. Storage reclaim policy

- **[G]** Dynamically provisioned PVs take the StorageClass `reclaimPolicy` at creation, and the default is `Delete`. To change a PV after creation, you must edit or patch the PV itself (`concepts/storage/storage-classes.md:128-135`; `concepts/storage/persistent-volumes.md:203-210`). Changing the class therefore does not retroactively change existing PVs. That is my inference from these lines.
- **Delete:** When the PVC is deleted, both the PV and the external storage asset are removed (`persistent-volumes.md:203-206`).
- **Retain:** The PV becomes Released. An administrator must clean up the data and delete the asset manually (`persistent-volumes.md:187-199`).
- **PVC deletion vs StatefulSet deletion or scaling:** **[G]** By default, StatefulSet PVCs are kept until deleted manually. `persistentVolumeClaimRetentionPolicy` (`whenDeleted`, `whenScaled`, default `Retain`) applies only when the StatefulSet is deleted or scaled down, not on node failure. It requires the `StatefulSetAutoDeletePVC` feature gate (`concepts/workloads/controllers/statefulset.md:387-426`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:132`).
- **[C]** Use `Retain` for the database's volumes.

### 10. Prioritized rollout and validation checklist

1. **Confirm prerequisites:**
   - a CNI that enforces NetworkPolicy (Q7)
   - encryption at rest enabled (Q8)
   - Metrics Server present (Q5)
   - the `StatefulSetAutoDeletePVC` feature gate, if you need PVC retention policies (Q9)
2. **Secrets:** Remove them from Git and rotate them. Tighten RBAC on `get`/`list`/`watch` and on Pod/Deployment creation (Q8).
3. **Rollout:** Set `maxSurge: 1` and `maxUnavailable: 0`. Keep the PDB at `minAvailable: 5` with `AlwaysAllow`, and set HPA `minReplicas` to at least 6 (Q1, Q6).
4. **Probes:** Add a startup probe sized to worst-case startup, a readiness probe, and a cheap liveness probe (Q3).
5. **Shutdown:** Add a preStop drain, and set the grace period above the longest request plus the preStop time (Q4).
6. **Resources:** Set a CPU request on every container. Set a memory limit, and decide deliberately whether to set a CPU limit (Q5).
7. **Zones:** Add zone spread with `maxSkew: 1`, and test a zone-loss drill (Q2).
8. **Network:** Apply default-deny plus explicit API, database and DNS allows, and test both ends of each connection (Q7).
9. **Storage:** Set `Retain` on the StorageClass and patch existing PVs (Q9).

**Limits the docs do not guarantee, so they still need validation:**

- That 30 s, or any chosen grace period, is enough for in-flight long requests (Q4).
- Availability during node failure or a zone outage. The PDB does not cover it, and spread constraints are not maintained when Pods are removed (Q1, Q2).
- Real worst-case startup time, so the startup-probe threshold doesn't trigger restart loops (Q3).
- How quickly the HPA reacts during startup, given the dampening of not-ready Pods and the 300 s scale-down window (Q6).
- Database behavior under failover or connection drops. These docs do not cover it.
- CNI enforcement and DNS reachability after default-deny (Q7).
- Whether the storage backend supports `Delete` or `Retain` as expected (Q9).