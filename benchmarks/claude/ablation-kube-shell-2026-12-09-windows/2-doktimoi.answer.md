# Decision memo: production readiness of the six-replica API design (Kubernetes v1.32 docs)

**Verdict:** The design is **not ready as proposed**. Four of its choices clash with what the supplied documentation says:

- A rolling update with `maxUnavailable: 2` is not stopped by the PDB.
- A 30-second grace period does not guarantee that long requests finish.
- Base64 Secrets are not protected.
- Default-allow networking is the documented default, but it gives no isolation.

All paths below are relative to the `docs` folder. Labels used: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** something the docs do not establish. **[Inference]** marks my own reasoning, with no citation.

## 1. Does the PDB guarantee five available replicas?

No.

- **Node failure [G].** A PDB "can only protect against voluntary evictions." A node can fail while the collection is already at its minimum (`tasks/run-application/configure-pdb.md:148-156`). Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:92-131`). Hardware and VM failures are involuntary (`disruptions.md:22-61`).
- **Node drain [G].** `kubectl drain` uses the Eviction API. Rejected evictions are retried until the Pods are gone or a timeout is reached (`disruptions.md:92-131`). With 6 replicas and `minAvailable: 5`, one Pod can be evicted at a time [Inference]. Under the default `IfHealthyBudget` policy, unhealthy running Pods can be evicted only if the application is not already disrupted; `AlwaysAllow` is recommended (`configure-pdb.md:242-278`; `disruptions.md:133-145`). Deleting Pods or Deployments directly bypasses PDBs (`disruptions.md:21-65`). Preemption respects PDBs only "best effort" (`concepts/scheduling-eviction/pod-priority-preemption.md:230-238`).
- **Rolling update [G].** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). `maxUnavailable: 2` permits 4 available Pods out of 6 (`concepts/workloads/controllers/deployment.md:1187-1199`), which is below 5.
- **Recommendation [C].** Use `maxUnavailable: 0` with `maxSurge: 1` (or higher). `maxSurge` cannot be 0 when `maxUnavailable` is 0 (`deployment.md:1201-1206`). Consider expressing the PDB as `maxUnavailable: 1`, because it "automatically responds to changes in the number of replicas" (`configure-pdb.md:174-176`). An absolute `minAvailable: 5` combined with HPA scale-down is a risk area; that is my inference.

## 2. Zone spreading

- **[C]** Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`.
  - `maxSkew` is the permitted difference from the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:76-93`).
  - Each zone label value is one domain (`topology-spread-constraints.md:95-126`; `reference/kubernetes-api/workload-resources/pod-v1.md:209-263`).
- **[C]** Add `matchLabelKeys: [pod-template-hash]` so each rollout revision is spread on its own (`topology-spread-constraints.md:150-160`).
- **`DoNotSchedule` vs `ScheduleAnyway`.** `DoNotSchedule` (the default) leaves a Pod pending when the constraint cannot be met (`topology-spread-constraints.md:262-295`). `ScheduleAnyway` always schedules and only prefers lower skew, and that preference is weighed together with other scoring (`topology-spread-constraints.md:335-354`).
- **Built-in defaults [G].** The cluster defaults are only `ScheduleAnyway` with `maxSkew: 5` for zones (`topology-spread-constraints.md:532-578`), so they are no substitute for explicit constraints.
- **Zone unavailable [G/N].**
  - The scheduler learns domains only from existing nodes; a zone scaled to zero is not considered until it has a node (`topology-spread-constraints.md:605-623`).
  - There is no guarantee constraints stay satisfied when Pods are removed (same lines).
  - `minDomains` treats the global minimum as 0 when fewer eligible domains exist (`topology-spread-constraints.md:95-126`).
  - **[N]** Whether replacement Pods land in the two surviving zones, or stay pending, during a partial zone outage is not established. It must be tested.

## 3. Probes for slow startup

- **[C]** Add a `startupProbe` with `failureThreshold × periodSeconds` covering the worst-case startup; for example 30 × 10 s gives 300 s. If it never succeeds, the container is killed and its `restartPolicy` applies (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **[G]** Liveness and readiness probes do not start until the startup probe succeeds (`configure-liveness-readiness-startup-probes.md:1-41`; `concepts/workloads/pods/pod-lifecycle.md:474-500`).
- **When traffic stops.** A readiness failure removes the Pod IP from Service endpoints, and readiness runs for the container's whole lifecycle (`pod-lifecycle.md:474-500`; `configure-liveness-readiness-startup-probes.md:349-388`).
- **When a container restarts.** Only on a liveness or startup failure (`pod-lifecycle.md:474-500`).
- **[C]** Liveness should detect only unrecoverable states such as deadlock, and should tolerate failure longer than readiness does (`configure-liveness-readiness-startup-probes.md:1-41`).

## 4. Termination order

1. The Pod is marked terminating. The kubelet runs `preStop` (`pod-lifecycle.md:584-610`).
2. The grace countdown "begins before the PreStop hook is executed" (`reference/kubernetes-api/workload-resources/pod-v1.md:1701-1703`). An overrunning hook gets a one-off 2-second extension (`pod-lifecycle.md:584-610`).
3. TERM is sent to PID 1 of each container (`pod-lifecycle.md:584-610`).
4. In parallel, the control plane evaluates endpoint removal. Terminating endpoints get `ready: false`, so they receive no regular traffic, but `serving` can still be true (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:86-117`).
5. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:636-648`).

Evictions also honour `terminationGracePeriodSeconds` (`disruptions.md:143-145`).

**Is 30 seconds enough? No [G].** 30 s is only the default. A hook needing longer requires raising `terminationGracePeriodSeconds` (`pod-lifecycle.md:584-610`). **[N]** Long-request duration and how quickly the load balancer reacts are not established by the docs.

## 5. Resources and throttling versus OOM

- **[G] CPU limits** are enforced by throttling, as a hard limit.
- **[G] Memory limits** are enforced reactively by OOM kills under memory pressure.
- **[G]** A limit with no request copies the limit as the request.

Sources for the three points above: `concepts/configuration/manage-resources-containers.md:27-67`.

- **[G]** CPU limits "can have unintended effects on auto-scaling." A memory limit above the request can expose the node to OOM (`concepts/security/security-checklist.md:138-152`).
- **[G]** If any container lacks the relevant request, CPU utilization "will not be defined and the autoscaler will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-121`).
- **[C]** Set CPU requests on every container, and set memory requests and limits deliberately.

## 6. HPA behaviour

- **Formula.** `desiredReplicas = ceil(current × ratio)`, with a 0.1 tolerance. Pods being deleted are ignored, and failed Pods are discarded (`horizontal-pod-autoscale.md:129-160`).
- **Set-aside Pods.** Pods with missing metrics are set aside. For CPU, so are unready Pods and Pods whose last metric predates readiness. The defaults are a 30 s initial-readiness delay and a 5-minute CPU initialization period (`horizontal-pod-autoscale.md:155-178`).
- **Dampening.** Missing metrics are assumed to be 100% on scale-down and 0% on scale-up, and not-yet-ready Pods are assumed to be 0%. If the recomputed ratio reverses direction or falls within tolerance, nothing happens. The status still shows the original value (`horizontal-pod-autoscale.md:167-202`).
- **Scale-down window.** The default is 300 s, using the highest desired state in that window, which approximates a rolling maximum. Scale-up has no window, at up to 100% or 4 Pods per 15 s (`horizontal-pod-autoscale.md:433-486`).
- **Slow startup.** This lengthens the not-ready period, so scale-up is dampened [Inference].

## 7. Least-privilege networking

- **Isolation [G].** Pods are non-isolated by default in both directions. A policy that selects a Pod and lists `Ingress` or `Egress` in `policyTypes` isolates that direction.
- **Additive policies [G].** Policies combine as a union.
- **Both ends [G].** A connection needs the source's egress and the destination's ingress to allow it. Reply traffic is implicitly allowed.

Sources for the three points above: `concepts/services-networking/network-policies.md:51-81`.

- **[C]** Start from default-deny for all ingress and egress (`network-policies.md:254-262`). Then allow ingress to the API from its clients, egress from the API to the database, and ingress at the database from the API.
- **[G]** Only TCP, UDP and SCTP are guaranteed to be filtered; ICMP and similar protocols are undefined (`network-policies.md:264-280`).
- **[P] CNI support.** A policy without a plugin that implements it "will have no effect" (`network-policies.md:45-49`). `endPort` needs plugin support too (`network-policies.md:282-307`).
- **DNS [Inference/N].** Once egress is isolated, DNS lookups need an explicit egress allowance; this follows from lines 51-81. The cluster DNS Service is `kube-dns` on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:158-181`). No retrieved document gives a DNS NetworkPolicy recipe.

## 8. Secrets

- **Base64 is not protection [G].** Data values are just base64-encoded strings (`concepts/configuration/secret.md:448-463`). Base64 is described as "obscured but not secret" (`secret.md:302-305`). Secrets are stored unencrypted in etcd by default. Anyone who can create a Pod, or indirectly a Deployment, in the namespace can read every Secret there (`secret.md:35-48`).
- **Committing them to Git therefore exposes them [Inference].**
- **[C/P] Required steps:**
  - Encryption at rest (`tasks/administer-cluster/encrypt-data.md:1-32`; `tasks/administer-cluster/securing-a-cluster.md:251-265`), then removing `identity` once everything is encrypted (`encrypt-data.md:617-634`). KMS v2 is preferred, since v1 is deprecated (`tasks/administer-cluster/kms-provider.md:1-13`).
  - Least-privilege RBAC on Secrets, and restricting them to specific containers (`secret.md:42-48`).
- **Why Pod creation matters [G].** Workload-creation rights implicitly grant access to Secrets, ConfigMaps, PVs and every ServiceAccount in the namespace. Namespace boundaries should be considered weak (`concepts/security/rbac-good-practices.md:100-120`).

## 9. Storage reclaim

- **[G]** Dynamically provisioned PVs take the class's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`).
- **Changing the class [Inference].** It does not rewrite existing PVs. The docs say a PV "must be edited or patched after it is created" if the class didn't match expectations (`concepts/storage/persistent-volumes.md:201-210`). **[N]** That page links to a task for changing a PV's reclaim policy, but that task is not in the supplied corpus.
- **Retain vs Delete.**
  - `Retain` leaves a "released" PV and the external asset, and cleanup is manual.
  - `Delete` removes both the PV and the external asset (`persistent-volumes.md:185-210`).
- **[G]** In-use protection delays PVC/PV removal but does not prevent it (`persistent-volumes.md:123-135`).
- **StatefulSet behaviour.** Deleting a StatefulSet or scaling it down retains PVCs by default. `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`) can delete them and needs the `StatefulSetAutoDeletePVC` gate [P]. Node-failure replacement keeps the PVC (`concepts/workloads/controllers/statefulset.md:387-436`; `tutorials/stateful-application/basic-stateful-set.md:543-568`).
- **The real risk.** Deleting a PVC whose PV has `Delete` destroys the data [Inference].
- **[C]** Use `Retain` for database volumes.

## 10. Prioritized rollout and validation checklist

1. **Security first:** enable and verify encryption at rest, remove Secrets from Git, apply least-privilege RBAC, and restrict Pod-creation rights (§8).
2. **Storage:** confirm `reclaimPolicy: Retain` on the database PVs; patch existing PVs (§9).
3. **Rollout:** `maxUnavailable: 0`, `maxSurge: ≥1`, PDB `maxUnavailable: 1`, `unhealthyPodEvictionPolicy: AlwaysAllow` (§1).
4. **Probes:** a startup probe sized to the measured worst case; a readiness probe; a conservative liveness probe (§3).
5. **Termination:** raise `terminationGracePeriodSeconds` above `preStop` plus the longest request; drain using the `serving` condition (§4).
6. **Resources:** CPU requests on every container; no casual CPU limits; deliberate memory limits (§5).
7. **Spreading:** a zone spread constraint with `matchLabelKeys`, then test a zone loss (§2).
8. **Networking:** confirm the CNI enforces NetworkPolicy, apply default-deny, add allow rules including DNS, and test both ends of each connection (§7).
9. **HPA:** validate scale-up during slow startup and the 300 s scale-down window (§6).

**Limits that still need application or cluster validation, not guaranteed by these documents:**

- Actual startup and longest-request times versus the grace period, and load-balancer drain latency (§3, §4).
- Whether the installed CNI enforces NetworkPolicy, `endPort` and DNS egress (§7).
- Scheduling and capacity behaviour during a real zone outage, including node-autoscaler awareness (§2).
- PDB protection against node failure and preemption (§1).
- How the database tolerates connection churn during rollouts and failover (**[N]**: not covered).