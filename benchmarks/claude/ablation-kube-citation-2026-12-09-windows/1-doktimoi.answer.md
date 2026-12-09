I have enough evidence and am writing the memo now.

# Decision memo: production API on Kubernetes v1.32

**Verdict:** Do not approve the design as proposed. The PDB and the rollout settings work against each other. Networking and Secrets fall short of the documented baseline. The probes, spreading, termination and storage settings are not specified yet. Paths below are relative to `docs/`.

Each point is tagged **G** (guaranteed by the docs), **C** (a configuration choice), **P** (a prerequisite) or **N** (the docs do not establish it).

---

### 1. Does the PDB guarantee five available replicas?

No, in none of the three cases.

- **Node failure (G):** This is an involuntary disruption. PDBs cannot prevent it, although it still counts against the budget (`concepts/workloads/pods/disruptions.md:21-65`, `:130-131`). The docs say a budget "does not truly guarantee" the count when a node fails at the minimum size (`tasks/run-application/configure-pdb.md:148-156`). If one zone is lost, 2 of the 6 Pods go with it.
- **Node drain (G):** `kubectl drain` goes through the Eviction API, which respects the PDB (`disruptions.md:107-121`). With minAvailable 5, only one eviction is allowed at a time (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:69-71`). Under the default `IfHealthyBudget` policy, Pods that are running but not Ready can block the drain. `AlwaysAllow` is recommended instead (`configure-pdb.md:242-278`, `disruptions.md:138-141`). Deleting a Pod directly bypasses the PDB entirely (`disruptions.md:62-65`).
- **Rolling update (G):** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-137`). maxUnavailable 2 lets availability drop to 4 (`concepts/workloads/controllers/deployment.md:1189-1199`).

**Recommendation (C):**
- Rollout: `maxUnavailable: 0`, `maxSurge: 1`. This combination is valid; the two fields just cannot both be 0 (`deployment.md:1194-1205`).
- PDB: use `maxUnavailable: 1` instead of minAvailable 5. It "automatically responds to changes in the number of replicas" when the HPA rescales (`configure-pdb.md:174-176`).
- Add `unhealthyPodEvictionPolicy: AlwaysAllow`.
- Budget for extra resources: terminating Pods do not count as available but still consume resources until their grace period ends (`deployment.md:327-332`).

### 2. Spreading replicas across zones

Use `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1` and `whenUnsatisfiable: DoNotSchedule`, which gives a 2/2/2 layout.

- **maxSkew:** With `DoNotSchedule` it is the largest allowed difference from the global minimum. With `ScheduleAnyway` it only makes the scheduler prefer placements that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:83-93`).
- **topologyKey:** Each label value is one domain. Nodes without the label are skipped (`:117-122`, `:292-295`).
- **DoNotSchedule vs ScheduleAnyway:** `DoNotSchedule` (the default) leaves a Pod Pending when the constraint cannot be met. `ScheduleAnyway` schedules it anyway, giving the spread a weight that is "jointly normalized" with other scheduling priorities (`:124-126`, `:350-354`).
- Add a second constraint with `topologyKey: kubernetes.io/hostname` and `ScheduleAnyway` so Pods also spread across nodes (`:390-425`).
- `matchLabelKeys: [pod-template-hash]` spreads each Pod revision separately during rollouts (`:150-160`).

**When a zone is unavailable:**
- **G:** The scheduler learns domains only from the nodes that exist. A zone with zero nodes is not considered at all (`:616-624`).
- **G:** If `minDomains: 3` is set and fewer than 3 domains are eligible, the global minimum is treated as 0. Each surviving zone then takes at most maxSkew Pods, so replacement Pods stay Pending (`:108-114`; worked example in `reference/kubernetes-api/workload-resources/pod-v1.md:251`).
- **G:** Removing Pods can leave the spread imbalanced, because the constraint is not re-checked after scheduling (`:608-612`).
- **C:** Whether you prefer staying at 4 Pods or crowding replacements into the surviving zones is your choice.

### 3. Probes for slow startup

- **startupProbe:** Set `failureThreshold × periodSeconds` to cover the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`). The other probes stay disabled until it succeeds. If it fails, the container is killed (`concepts/workloads/pods/pod-lifecycle.md:494-498`).
- **readinessProbe:** On failure, the Pod's IP is removed from the endpoints of matching Services. This is when traffic stops. The container is not restarted (`pod-lifecycle.md:486-491`, `probes…md:23-29`).
- **livenessProbe:** On failure, the kubelet kills the container and the restart policy applies (`pod-lifecycle.md:480-484`).
- Give liveness a higher failureThreshold than readiness, so a Pod is taken out of traffic before it is killed (`probes…md:19-21`).
- Keep long requests and slow database calls out of the liveness check. Bad liveness probes cause cascading restarts under load (`probes…md:43-48`).

### 4. Termination order

1. **G:** The Pod is marked Terminating with its grace period.
2. **G:** The preStop hook runs. The grace-period clock is already running and includes the hook (`pod-lifecycle.md:584-602`; `pod-v1.md:1699-1703`). If the hook overruns, the kubelet allows a one-time 2-second extension.
3. **G:** SIGTERM is sent to process 1 in each container, in arbitrary order (`pod-lifecycle.md:604-610`).
4. **G:** In parallel, the endpoint is marked terminating with `ready=false`. A terminating Pod can still be seen as `serving` (`pod-lifecycle.md:612-631`; `concepts/services-networking/endpoint-slices.md:86-117`).
5. **G:** When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:636-640`).

**Is 30 seconds enough? N.** Thirty seconds is only the default (`pod-lifecycle.md:594-595`). The docs say to raise `terminationGracePeriodSeconds` if preStop needs longer (`:598-601`). Nothing in the docs guarantees that in-flight long requests finish within that window. Measure your longest request (p99) plus drain time, then set the grace period from that.

### 5. CPU, memory and the HPA

- **G:** A CPU limit is enforced by throttling. A memory limit is enforced reactively by OOM kills, only under memory pressure (`concepts/configuration/manage-resources-containers.md:36-54`).
- **G:** CPU limits "can have unintended effects on auto-scaling" (`concepts/security/security-checklist.md:142-148`). Setting a memory limit higher than the request can expose the whole node to OOM issues (`:150-152`).
- **G:** HPA utilization is measured as a percentage of the request. If any container in the Pod has no CPU request, utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-103`).
- **C:** Set a CPU request on every container, including sidecars.

### 6. HPA behaviour

- **Missing metrics (G):** The HPA assumes those Pods use 100% of the target when scaling down and 0% when scaling up (`horizontal-pod-autoscale.md:182-185`).
- **Not-yet-ready Pods (G):** For CPU, they are set aside and counted as 0% when a scale-up is being considered. The related windows are a 30-second initial readiness delay and a 5-minute CPU initialization period (`:157-191`). Slow startup makes this setting-aside happen more often.
- **G:** If the adjusted ratio reverses the scaling direction, or falls within the 0.1 tolerance, the HPA does nothing. Pods being deleted are ignored (`:129-160`, `:193-202`).
- **Downscale (G):** The default stabilization window is 300 seconds. Scale-up has none and may add up to 4 Pods or 100% every 15 seconds (`:455-486`).
- **Result:** The replica count can differ from the raw `ceil(current × ratio)`.
- **P:** `metrics.k8s.io` must be available, usually through Metrics Server (`:113-117`).

### 7. Least-privilege networking

- **G:** Pods are non-isolated by default. A policy that selects a Pod with `Ingress` or `Egress` in `policyTypes` isolates it in that direction (`concepts/services-networking/network-policies.md:51-73`).
- **G:** Policies are additive, with no deny rules (`:75-77`, `:459-460`).
- **G:** A connection needs both the source's egress and the destination's ingress to allow it (`:79-81`).
- **C:** Apply a default deny for all traffic in the namespace (`:254-262`; `security-checklist.md:54-58`).
- **C:** Allow ingress to the API only from the ingress or gateway Pods.
- **C:** Allow egress only to the database port.
- **C:** Allow egress to DNS. The DNS Service is `kube-dns` in `kube-system` on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:158-181`). The NetworkPolicy page itself does not show a DNS rule (**N**), so validate this rule.
- **P:** The CNI plugin must enforce NetworkPolicy. Without that, policies have no effect (`network-policies.md:45-49`).
- **N:** Only TCP, UDP and SCTP are guaranteed. ICMP behaviour is undefined (`:274-279`). Whether a policy change affects existing connections is implementation-defined (`:464-472`).

### 8. Secrets

**Base64 is not protection (G).** By default, Secrets are stored unencrypted in etcd. Anyone with API or etcd access can read them (`concepts/configuration/secret.md:35-38`). The API server stores plain text unless an encryption provider other than `identity` is first in its list (`tasks/administer-cluster/encrypt-data.md:53-73`).

Required steps:
- Enable encryption at rest.
- Use least-privilege RBAC for Secrets.
- Restrict Secret access to specific containers.
- Consider an external secret store (`secret.md:42-48`).

**Pod creation matters (G):** Anyone allowed to create Pods, or even Deployments, in the namespace can read any Secret in it (`secret.md:38-40`).

Committing base64 Secret manifests to Git puts them outside every one of these controls. Remove them from Git. Rewriting Git history is irreversible, so plan for that, and rotate the credentials, because the old values should be treated as exposed.

### 9. Storage reclaim policy

- **G:** Dynamically provisioned PVs take the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-132`; `reference/kubernetes-api/config-and-storage-resources/storage-class-v1.md:95-97`).
- **G:** Otherwise "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:205-210`).
- **N:** The docs imply, but never state outright, that changing the StorageClass does not alter existing PVs. Verify this, and patch existing PVs explicitly.
- **Retain vs Delete (G):** With `Retain`, the PV and its data survive PVC deletion as "Released" and need manual cleanup. With `Delete`, both the PV and the external storage asset are removed (`persistent-volumes.md:178-210`).
- **PVC deletion (G):** A PVC that a Pod is still using is kept until the Pod stops using it (`:123-136`).
- **StatefulSet (G):** `persistentVolumeClaimRetentionPolicy.whenDeleted` and `whenScaled` both default to `Retain`, meaning deleting or scaling down the StatefulSet leaves its PVCs alone (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-142`; `tutorials/stateful-application/cassandra.md:239-241`).
- **Recommendation (C):** Use `Retain` for the database storage.

### 10. Prioritized rollout and validation checklist

1. **Secrets:** remove them from Git, rotate them, enable encryption at rest and check that it took effect, tighten RBAC including Pod and Deployment create rights (§8).
2. **Network:** confirm the CNI enforces NetworkPolicy, then add default-deny plus allows for the ingress source, the database and DNS (§7).
3. **Storage:** `Retain` StorageClass, patch existing PVs, set the StatefulSet retention policy (§9).
4. **Rollout:** `maxUnavailable: 0`, `maxSurge: 1`, PDB `maxUnavailable: 1` with `AlwaysAllow` (§1).
5. **Spread:** zone spread with `DoNotSchedule`, hostname spread with `ScheduleAnyway`, `pod-template-hash` (§2).
6. **Probes and termination:** startup, readiness and liveness probes, preStop, and a grace period above the measured drain time (§3–4).
7. **Resources and HPA:** CPU requests everywhere, memory limit equal to request, avoid tight CPU limits, confirm Metrics Server (§5–6).
8. **Tests:** drain a node, lose a zone, roll out under load, scale up from a cold start.

**Limits these documents do not guarantee (N):**
- Long requests finishing within the grace period (§4).
- The real worst-case startup time used to size the startupProbe (§3).
- The CNI's support for NetworkPolicy, ICMP and existing connections (§7).
- Whether the node autoscaler is aware of zones when a zone scales to zero nodes (§2).
- The database's own tolerance for many Pods connecting at once and for failover. Nothing in these docs covers it.
- Spare capacity in each zone to reschedule replacements.