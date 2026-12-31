I have enough evidence; writing the memo now.

# Decision Memo: API Deployment Design Review (Kubernetes v1.32 docs)

**Verdict:** The design should not go to production as written. The PDB does not guarantee five replicas during a node failure or a rolling update. `maxUnavailable: 2` is allowed to break the PDB's intent. Plain base64 Secrets in Git are not protection, and default-allow networking gives no isolation. Each fix below is labelled **[Guarantee]** (the docs say the system does this), **[Config]** (a choice we make), **[Prereq]** (something the cluster must have) or **[Not established]** (the docs don't settle it). All paths are relative to `docs/`.

## 1. Does the PDB guarantee five available replicas?

No, not in all three cases.

- **Node failure.** Node failure is an *involuntary* disruption (`concepts/workloads/pods/disruptions.md:26-34`). **[Guarantee]** PDBs "cannot prevent" involuntary disruptions, though those disruptions do count against the budget (`disruptions.md:130-131`). With two Pods per zone, losing a zone leaves four replicas, and the PDB cannot stop that.
- **Node drain.** This is voluntary. `kubectl drain` goes through the Eviction API, which the PDB limits. Rejected evictions are retried until the Pods are gone or a timeout is reached (`disruptions.md:107-122`). With six replicas and `minAvailable: 5`, only one eviction is allowed at a time (`disruptions.md:118-121`). If one Pod is already unhealthy, drains stall. A budget that requires zero voluntary evictions means a drain "never completes" (`tasks/run-application/configure-pdb.md:157-161`). The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:138-141`). That field is beta and depends on the `PDBUnhealthyPodEvictionPolicy` feature gate (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:91-93`). Evicted Pods still get their full `terminationGracePeriodSeconds` (`disruptions.md:143-145`).
- **Rolling update.** **[Guarantee]** Deployments "are not limited by PDBs when doing rolling upgrades." Their behaviour comes from the workload's own spec (`disruptions.md:133-136`). `maxUnavailable: 2` permits four available Pods (`concepts/workloads/controllers/deployment.md:1189-1199`).

**Recommendation [Config]:** set `maxUnavailable: 0` and `maxSurge: 1` (or 2). Both cannot be 0 together, and surge counts are rounded up (`deployment.md:1192-1194,1201-1205`). Consider `minAvailable: 4` (or `maxUnavailable: 1`) so drains can still make progress when a zone is degraded. Surge needs spare cluster capacity; that is my inference and must be validated.

## 2. Zone spreading

- `maxSkew` is required and must be greater than 0. With `DoNotSchedule` it caps how far a zone's matching-Pod count can exceed the global minimum. With `ScheduleAnyway` the scheduler only prefers placements that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:83-94`).
- `topologyKey` chooses the domain, for example zone versus node (`topology-spread-constraints.md:345-349`).
- The built-in default is a soft zone constraint, `maxSkew: 5` with `ScheduleAnyway` (`topology-spread-constraints.md:536-547`). That is too weak to rely on for this service.
- `minDomains` is only valid with `DoNotSchedule` (`topology-spread-constraints.md:107-108`).

**Recommendation [Config]:**
- Zone constraint: `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, `DoNotSchedule`.
- Hostname constraint: `ScheduleAnyway`.

**When a zone is unavailable:**
- **[Guarantee/limitation]** Constraints are not re-satisfied when Pods are removed (`topology-spread-constraints.md:607-608`).
- Zones are discovered only from existing nodes, so a zone scaled to zero nodes is ignored (`topology-spread-constraints.md:614-622`).
- With `DoNotSchedule`, replacement Pods may stay Pending if placing them would exceed the skew. This is my inference from the definition; validate it with a zone-outage test.

## 3. Probes for slow startup

- **Startup probe.** All other probes are disabled until it succeeds. If it fails, the container is killed and the restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:493-498`). Size `failureThreshold × periodSeconds` to cover the worst-case startup. The documented example is 30×10 = 300 s; after that the container is killed (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **Readiness.** Traffic stops when a readiness probe fails: the Pod IP is removed from Service endpoints. Readiness defaults to `Failure` before the initial delay (`pod-lifecycle.md:486-491`).
- **Liveness.** The container restarts when a liveness probe fails (`pod-lifecycle.md:479-483`). Give liveness a higher `failureThreshold` than readiness, so a Pod is marked not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).

The real startup time and probe endpoint behaviour are **[Not established]**; measure them.

## 4. Termination order

**[Guarantee]** sequence (`pod-lifecycle.md:559-640`):

1. The Pod is marked Terminating with a deadline.
2. The `preStop` hook runs inside the grace period. The default grace period is 30 s, and only a one-off 2 s extension is added (`:589-600`).
3. SIGTERM (or the image's `STOPSIGNAL`) is sent. Containers receive it in arbitrary order (`:571,602-608`).
4. At the same time, endpoints are marked terminating with `ready=false`, so load balancers stop sending regular traffic. `serving` shows actual readiness during draining (`:610-631`; `concepts/services-networking/endpoint-slices.md:102-117`).
5. When the grace period expires, SIGKILL is sent (`:636-640`).

**30 s is not guaranteed to finish long requests.** The `preStop` hook and the application's drain both have to fit inside the same clock. If `preStop` needs more time, you must raise `terminationGracePeriodSeconds` (`:597-600`). Set it to at least the longest request time plus the `preStop` delay **[Config]**. How fast load balancers converge is **[Not established]**.

## 5. Resources

- CPU limits are enforced by throttling, which is a hard cap (`concepts/configuration/manage-resources-containers.md:43-47`).
- Memory limits are enforced by OOM kills, and only reactively, under memory pressure (`manage-resources-containers.md:49-55`).
- **Missing CPU requests break HPA:** if any container lacks a request, the Pod's utilization is undefined and the HPA "will not take any action" for that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`). Utilization means usage divided by request, summed across containers, which can hide a single hot container (`horizontal-pod-autoscale.md:271-281`).

**[Config]** Set CPU and memory requests on every container, including sidecars. Set a memory limit. Choose a CPU limit with care, because throttling can lengthen long requests (inference).

## 6. HPA behaviour

- Pods with missing metrics are set aside, then counted as 100% of target on scale-down and 0% on scale-up (`horizontal-pod-autoscale.md:159-160,183-186`).
- When scaling on CPU, not-yet-ready Pods are set aside and treated as 0% on scale-up (`:162-165,188-191`). The readiness windows default to 30 s and 5 min (`:167-179`). A slow-starting app interacts with both windows.
- After these adjustments the ratio is recomputed. If the direction reverses, or the ratio falls within the 0.1 tolerance, nothing happens (`:144-148,193-197`). The status still reports the original average (`:199-202`).
- Default scale-down stabilization is 300 s. Scale-up has none and is capped at max(100%, 4 Pods) per 15 s (`:457-486`).

So actual scaling can differ from the raw `desiredReplicas` ratio (`:129-141`). Set HPA `minReplicas ≥ 6` so it never undercuts the PDB/zone design **[Config]**.

## 7. Least-privilege networking

- **[Prereq]** A NetworkPolicy-capable network plugin is required; otherwise policies "have no effect" (`concepts/services-networking/network-policies.md:47-49`).
- Pods are non-isolated by default. A policy that selects a Pod and lists `Egress` (or `Ingress`) in `policyTypes` isolates it in that direction. Allowed rules combine additively, and reply traffic is allowed implicitly (`network-policies.md:59-65`).
- Both ends must allow a connection: egress on the source and ingress on the destination (`network-policies.md:79-81`).
- Guarantees cover only TCP, UDP and SCTP; ICMP and similar behave differently per plugin. `endPort` and SCTP depend on plugin support (`network-policies.md:266-279,301-307`).

**[Config]**
- Default-deny ingress and egress in the namespace.
- Allow ingress from the ingress controller to the API port.
- Allow egress from the API to the database port, plus a matching ingress rule on the database side.
- Allow DNS egress.

The DNS-specific rule is **[Not established]** in the passages retrieved. It is inferred from egress isolation and must be tested.

## 8. Secrets

Base64 is not protection:
- Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and anyone who can create Pods, or Deployments, in the namespace can read any Secret there (`concepts/configuration/secret.md:35-40`).
- Base64 is "obscured but not secret" (`secret.md:305-307`).

**[Config/Prereq]**
- Enable encryption at rest for Secrets. This is separate from filesystem or etcd encryption, and mounted volume data needs its own encryption (`tasks/administer-cluster/encrypt-data.md:12-32`).
- Use namespace-scoped RoleBindings with no wildcards and no routine `cluster-admin` (`concepts/security/rbac-good-practices.md:27-40`).
- Treat workload-creation rights as Secret access: they reach Secrets, PVs and any ServiceAccount's permissions. Enforce Baseline or Restricted Pod Security (`rbac-good-practices.md:100-120`).
- Remove plaintext-equivalent Secrets from Git. The docs retrieved name no specific external store **[Not established]**.

## 9. Storage reclaim policy

- Dynamically provisioned PVs take the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`).
- The docs say PVs "must be edited or patched after it is created" if the class didn't match expectations (`concepts/storage/persistent-volumes.md:203-210`). I infer that changing the class doesn't rewrite existing PVs; patch each PV.
- `Delete` removes both the PV and the external asset (`persistent-volumes.md:203-206`). `Retain` leaves a "released" PV that must be cleaned up by hand (`persistent-volumes.md:187-199`).
- PVC deletion triggers the reclaim policy. StatefulSet deletion or scale-down deletes PVCs only under `persistentVolumeClaimRetentionPolicy`, and the default is `Retain`. The docs say this field requires the `StatefulSetAutoDeletePVC` feature gate (`concepts/workloads/controllers/statefulset.md:389-425`). Node-failure replacement keeps the existing PVC.

**[Config]** Use `Retain` for database volumes.

## 10. Prioritized rollout checklist

1. Encrypt Secrets at rest, remove Secrets from Git, and tighten RBAC and Pod Security (§8).
2. Set CPU and memory requests on all containers, then configure the HPA with `minReplicas ≥ 6` (§5–6).
3. Add a startup probe sized to the measured worst case, a readiness probe, and a less aggressive liveness probe (§3).
4. Set `terminationGracePeriodSeconds` to the longest request plus `preStop`, add a `preStop` drain delay, and verify behaviour through `serving` (§4).
5. Set `maxUnavailable: 0` and `maxSurge: 1`. Use a PDB of `minAvailable: 4` (or `maxUnavailable: 1`) with `AlwaysAllow` (§1).
6. Add the zone spread constraint (`maxSkew: 1`, `DoNotSchedule`) and a soft hostname constraint (§2).
7. Confirm the CNI enforces NetworkPolicy, apply default-deny, then the allow rules including DNS and the DB side (§7).
8. Patch existing database PVs to `Retain` and audit the StorageClass (§9).
9. Run game days: a node drain, a zone outage, a rollout under load, and an HPA burst.

**Limits that still need validation (the docs don't guarantee them):**
- That the longest request plus `preStop` finishes before SIGKILL, and how fast load balancers converge.
- Real worst-case startup time, so the startup probe doesn't restart-loop.
- Spare capacity for surge Pods and for rescheduling after losing a zone. Zone loss leaves four replicas regardless of the PDB.
- That the CNI enforces NetworkPolicy (including DNS paths) and that the database tolerates connection churn.
- The CSI driver's reclaim behaviour and the feature gates needed for StatefulSet PVC retention.