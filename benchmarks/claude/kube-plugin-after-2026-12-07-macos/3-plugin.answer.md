# Decision memo: six-replica API design review (Kubernetes v1.32 docs)

**Recommendation:** Do not approve the design as proposed. Four parts conflict with the documentation or are unsafe as written:

- The PDB and rollout settings do not fit together.
- Secrets stored in Git as base64 are not protected.
- Default-allow networking is the opposite of least privilege.
- The default `Delete` reclaim policy puts database volumes at risk.

Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs. All paths are relative to `docs/`.

---

### 1. Does `minAvailable: 5` guarantee five replicas?

**No, not in any of the three cases.**

- **Node failure:** A PDB "does not truly guarantee" the minimum and "can only protect against voluntary evictions." A node can fail while the app is already at the minimum. **[G]** (`tasks/run-application/configure-pdb.md:148-156`). Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:130-131`).
- **Node drain:** Drain goes through the Eviction API, which the PDB does govern. With 6 replicas and `minAvailable: 5`, only one eviction is allowed at a time, and rejected evictions are retried (`disruptions.md:107-121`). Evicted Pods still get their full grace period (`disruptions.md:143-145`). Preemption honours PDBs only on a best-effort basis (`concepts/scheduling-eviction/pod-priority-preemption.md:230-238`).
- **Rolling update:** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-137`). With `maxUnavailable: 2`, availability can drop to 6 − 2 = 4 Pods (`concepts/workloads/controllers/deployment.md:1191-1201`, `327-332`).

**Recommendation [C]:**

- Rollout: `maxUnavailable: 0` with `maxSurge: 1`. Both cannot be 0 at once (`deployment.md:1194-1197`, `1205-1208`).
- PDB: use `maxUnavailable: 1` instead of `minAvailable: 5`. The docs prefer this form because it tracks replica changes (`configure-pdb.md:174-176`).
- Add `unhealthyPodEvictionPolicy: AlwaysAllow` (`disruptions.md:139-142`).
- Keep spare capacity so evicted Pods can be rescheduled straight away (`tutorials/stateful-application/zookeeper.md:1150-1153`).

### 2. How to spread replicas across zones

- **`topologyKey`** is the node label that defines a domain, for example `topology.kubernetes.io/zone`. Nodes without that label are skipped. (`concepts/scheduling-eviction/topology-spread-constraints.md:116-121`, `292-295`)
- **`maxSkew`** is the largest allowed gap between a domain's Pod count and the global minimum (`:82-91`). With `maxSkew: 1`, six replicas land 2/2/2.
- **`DoNotSchedule`** (the default) leaves a Pod Pending if placing it would break the constraint. **`ScheduleAnyway`** still schedules the Pod and only prefers placements that reduce skew. (`:123-126`, `:292-295`)
- **`minDomains`** works only with `DoNotSchedule` (`:95-115`).

**Limits:**

- Constraints are not re-checked when Pods are removed, so a scale-down can leave zones imbalanced (`:605-609`).
- The scheduler learns about zones only from nodes that exist. A zone with zero nodes is not considered at all (`:614-619`).
- **[N]** The docs do not say what happens to replacement Pods during a full zone outage. Inference: with `DoNotSchedule` they may stay Pending, and with `ScheduleAnyway` they may pile into the surviving zones.

**Suggestion:** a zone constraint using `ScheduleAnyway`, or `DoNotSchedule` only after outage testing, plus a hostname constraint. Volumes "cannot be attached across zones" (`reference/labels-annotations-taints/_index.md:1119-1121`).

### 3. Probes for slow startup

**Use a startup probe** whose `failureThreshold × periodSeconds` covers the worst-case startup time, for example 30 × 10 s = 300 s. If it never succeeds, the container is killed and its `restartPolicy` applies. (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`)

- **When the other probes begin:** liveness and readiness probes "do not start until it succeeds" (`…probes.md:31-35`; `concepts/workloads/pods/pod-lifecycle.md:494-498`).
- **When traffic stops:** when the readiness probe fails, the Pod's IP is removed from all matching Service endpoints. No container restart happens. (`pod-lifecycle.md:486-491`)
- **When a container restarts:** a liveness probe failure kills the container (`pod-lifecycle.md:480-484`).

**Recommendation [C]:** point liveness at the same cheap endpoint as readiness, but with a higher `failureThreshold`, so the Pod goes not-ready before it is killed (`…probes.md:20-22`). Liveness should detect only unrecoverable failures (`…probes.md:37-41`).

### 4. Termination order. Is 30 seconds enough?

**Order:**

1. The Pod is marked Terminating.
2. The `preStop` hook runs. The grace-period clock "begins before the PreStop hook is executed."
3. SIGTERM is sent. If `preStop` is still running at the deadline, the kubelet adds a one-off 2-second extension.
4. SIGKILL is sent when the grace period expires.

(`pod-lifecycle.md:584-610`, `559-577`; `reference/kubernetes-api/workload-resources/pod-v1.md:1701`)

**Endpoints:** at the same time, the control plane marks the Pod's endpoints `terminating` and `ready=false`. `serving` still shows whether the Pod is actually ready. (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:86-124`)

**30 seconds is the default, not a guarantee.** `preStop` time counts against the same 30 seconds, and if `preStop` needs longer "you must modify `terminationGracePeriodSeconds`" (`pod-lifecycle.md:594-602`). **[N]** How long your requests actually take has to be measured.

### 5. CPU and memory resources

| Setting | Behaviour | Source |
|---|---|---|
| CPU request | Weighting when CPU is contended | `concepts/configuration/manage-resources-containers.md:243-259` |
| CPU limit | Hard limit, enforced by throttling. Containers are never killed for CPU use | `manage-resources-containers.md:42-46`, `275-276` |
| Memory limit | Enforced reactively by OOM kill, possibly followed by a restart | `manage-resources-containers.md:48-53`, `260-265` |
| Limit set, no request | Kubernetes copies the limit as the request | `manage-resources-containers.md:63-67` |

- CPU limits "can have unintended effects on auto-scaling" (`concepts/security/security-checklist.md:146-152`).
- HPA utilization is current usage divided by the request. If any container is missing the request, utilization "will not be defined and the autoscaler will not take any action" (`tasks/run-application/horizontal-pod-autoscale.md:89-102`, `255-275`).

**[C]** Set CPU requests on every container.

### 6. HPA: missing metrics, not-ready Pods, stabilization

**[P]** HPA needs `metrics.k8s.io`, usually from Metrics Server, which is installed separately (`horizontal-pod-autoscale.md:113-118`).

- **Missing metrics:** HPA recomputes conservatively. It assumes those Pods use 100% of the target when scaling down and 0% when scaling up.
- **Not-yet-ready Pods:** treated as 0% on scale-up.
- **No action:** if the recalculated ratio reverses direction or falls within tolerance, HPA does nothing. The status still reports the unadjusted average.

(`horizontal-pod-autoscale.md:167-202`)

**Startup windows:** the readiness delay defaults to 30 s and the CPU initialization period to 5 min. Both matter for a slow-starting app.

**Why scaling differs from the raw ratio:**

- With several metrics, HPA takes the highest result.
- It skips scale-down if any metric fails.
- Scale-down stabilization defaults to **300 s**: HPA picks the highest recommendation within that window.
- Scale-up has no window, but is capped at the larger of 100% or 4 Pods per 15 s.

(`horizontal-pod-autoscale.md:204-218`, `455-487`)

### 7. Least-privilege networking

**[P]** NetworkPolicy only works if your network plugin supports it. Otherwise it "will have no effect" (`concepts/services-networking/network-policies.md:45-49`; `concepts/security/multi-tenancy.md:230-233`).

**Isolation:**

- Ingress and egress isolation are separate. A Pod becomes isolated in a direction when any policy that selects it lists that direction in `policyTypes`.
- Policies add up as a union, and evaluation order does not matter.
- A connection needs the source's egress policy **and** the destination's ingress policy to allow it.

(`network-policies.md:51-81`)

**Plan [C]:**

1. Default-deny ingress and egress (`network-policies.md:254-262`; `security-checklist.md:52-58`).
2. Allow ingress to the API only from known clients.
3. Allow API egress to the database port.
4. Allow database ingress from the API.

**DNS [N]:** the network policy page never mentions DNS (exact search: `No line … contains "DNS"`). Inference: a default-deny egress policy will also block DNS lookups unless you explicitly allow traffic to `kube-dns` on port 53 UDP/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:158-174`).

Only TCP, UDP and SCTP are guaranteed. Behaviour for ICMP and other protocols is undefined, and `endPort` needs plugin support (`network-policies.md:264-307`).

### 8. Secrets

**Base64 is not protection.** It is just the encoding the `data` field requires (`concepts/configuration/secret.md:448-456`).

- By default, Secrets are stored **unencrypted in etcd**. Anyone with API access or etcd access can read them.
- Anyone who can create Pods in a namespace, including indirectly by creating a Deployment, can read every Secret in that namespace.
- The docs list the required steps: encryption at rest, least-privilege RBAC, limiting Secret access to specific containers, and considering external stores.

(`secret.md:34-53`)

**Encryption at rest** is set up with an `EncryptionConfiguration`. Its key file must itself be locked down (`tasks/administer-cluster/encrypt-data.md:415-446`).

**RBAC:** the `edit` role can read Secrets and run Pods as any ServiceAccount, while `view` deliberately excludes Secrets (`reference/access-authn-authz/rbac.md:667-686`). Pod-creation rights deserve care for the same reason (`tasks/administer-cluster/securing-a-cluster.md:239-249`).

**[N]** The docs do not cover how to secure Git. Treat the committed Secrets as exposed and rotate them.

### 9. Storage reclaim policy

Dynamically provisioned PVs take their reclaim policy from the StorageClass **when they are created**. The default is `Delete`. To change a PV that already exists, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`; `concepts/storage/storage-classes.md:126-135`).

**Inference:** changing the StorageClass does not change existing PVs. The linked task page is not in the index.

| Policy | When the PVC is deleted | Source |
|---|---|---|
| **Retain** | The PV becomes "Released" and the data stays. Cleanup is manual | `persistent-volumes.md:185-199` |
| **Delete** | Both the PV and the underlying storage are removed | `persistent-volumes.md:201-206` |

- **Protection:** a PVC that a Pod is using is not removed until the Pod stops using it (`persistent-volumes.md:123-137`).
- **StatefulSets:** `persistentVolumeClaimRetentionPolicy` has separate `whenDeleted` and `whenScaled` settings, both defaulting to `Retain`. They apply only when the StatefulSet is deleted or scaled down, not when a node fails. (`concepts/workloads/controllers/statefulset.md:387-421`; `stateful-set-v1.md:130-143`)

**[C]** Patch the database PVs to `Retain`.

### 10. Prioritized rollout and validation checklist

1. Rotate the Secrets, take them out of Git, enable encryption at rest and verify it in etcd (`encrypt-data.md:540-544`), and tighten RBAC, including who can create Pods.
2. Patch the database PVs to `Retain`, and set `Retain` on the StorageClass.
3. Confirm the network plugin enforces NetworkPolicy. Then apply default-deny plus allow rules for clients, the database and DNS, and test each path.
4. Change the rollout to `maxSurge: 1` / `maxUnavailable: 0`, the PDB to `maxUnavailable: 1` with `AlwaysAllow`, and keep spare capacity.
5. Add startup, readiness and liveness probes. Size `terminationGracePeriodSeconds` to cover `preStop` plus draining.
6. Set CPU requests and memory limits, confirm Metrics Server is running, and review whether to keep CPU limits.
7. Add zone and hostname spread constraints. Run a drain drill and a zone outage drill.

**Limits that still need validation [N]:**

- Real worst-case startup time and request duration.
- Whether the network plugin supports NetworkPolicy, and which features.
- Behaviour during a full zone outage and node-autoscaler awareness of zones.
- How the database handles reconnects and failover.
- HPA tolerance under real load.
- Whether every eviction path respects PDBs (preemption does so only on a best-effort basis).