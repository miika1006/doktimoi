# Decision memo: API Deployment production readiness (Kubernetes v1.32 docs)

**Verdict:** Don't approve the design as proposed. Three parts conflict with what the docs say. The PDB and the rollout settings don't fit together (Q1). A 30-second grace period is not shown to be enough for long requests (Q4). base64 Secrets in Git give no confidentiality (Q8). Each answer below is tagged **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, or **[N]** not established by the docs. All paths are under `/tmp/document-task-3yYPpQ/docs/`.

### 1. PDB `minAvailable: 5`
- **Node failure:** not protected. **[G]** PDBs cannot prevent involuntary disruptions, though those disruptions still count against the budget (`concepts/workloads/pods/disruptions.md:130-131`). Hardware failure, kernel panic and node-pressure eviction are all involuntary (`disruptions.md:26-34`). The kubelet ignores PDBs when it evicts for node pressure (`concepts/scheduling-eviction/node-pressure-eviction.md:32-33`).
- **Node drain:** protected only when the tool uses the Eviction API. **[G]** `kubectl drain` evicts Pods and retries rejected evictions (`disruptions.md:107-116`). With 6 intended replicas and at least 5 required, one voluntary eviction is allowed at a time (`disruptions.md:118-121`). Deleting Pods or Deployments directly skips the PDB (`disruptions.md:62-65`), and so does drain's force-delete option (`reference/kubectl/generated/kubectl_drain/_index.md:76`).
- **Rolling update:** not limited. **[G]** Rollout Pods count against the budget, but Deployments are not limited by PDBs during rolling upgrades (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability can drop to 4 (`concepts/workloads/controllers/deployment.md:1191-1199`).
- **Recommendation [C]:** use `maxUnavailable: 0` with `maxSurge: 1`. That is allowed because `maxSurge` is not also 0 (`deployment.md:1194, 1203-1206`). Set `unhealthyPodEvictionPolicy: AlwaysAllow` (`disruptions.md:138-141`). Keep in mind that a PDB of 5 out of 6 makes drains slow. The docs show that a drain blocks until the replacement Pod becomes available (`disruptions.md:195-197`).

### 2. Zone spreading
- `topologyKey` names a node label. Nodes with the same value form one domain, and the scheduler tries to balance Pods across domains (`concepts/scheduling-eviction/topology-spread-constraints.md:117-120`).
- `maxSkew` with `DoNotSchedule` is the largest allowed gap between a domain's Pod count and the global minimum (`:82-91`). `DoNotSchedule` (the default) leaves the Pod unscheduled. `ScheduleAnyway` still places it and only favours nodes that reduce skew (`:124-126`).
- **[C]** Use `maxSkew: 1`, `topologyKey: topology.kubernetes.io/zone`, `matchLabelKeys: [pod-template-hash]` (`:142-148`), and `minDomains: 3` with `DoNotSchedule` (`:107-115`).
- **Zone loss [N/G]:** the docs don't describe a guaranteed failover. Zones are learned only from nodes that exist. A domain with zero nodes isn't counted (`:614-619`). Removing Pods can leave the spread uneven (`:607-611`). With `DoNotSchedule`, replacement Pods may stay Pending. `ScheduleAnyway` trades even spreading for capacity. Pick one deliberately.

### 3. Probes for slow startup
- **Startup probe:** liveness and readiness probes don't run until it succeeds (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35`). Their delays don't start before then either (`:398-402`). Size `failureThreshold × periodSeconds` to the worst-case startup time, for example 30 × 10 = 300 s (`:311-345`).
- **Restarts [G]:** a container restarts when the startup or liveness probe fails `failureThreshold` times in a row (`:412-418`; `reference/kubernetes-api/workload-resources/pod-v1.md:1028`).
- **Traffic [G]:** a failed readiness probe sets `Ready=false` but keeps the container running (`:419-422`). A Pod that isn't ready is removed from Service load balancers (`:23-29`).
- **[C]** Liveness should detect only unrecoverable states such as deadlock. Otherwise it can cause cascading restarts under load (`:37-48`).

### 4. Termination
1. The Pod is marked Terminating. The kubelet runs `preStop` (`concepts/workloads/pods/pod-lifecycle.md:584-597`). **[G]** The grace-period clock starts *before* `preStop` runs (`pod-v1.md:1008`). If `preStop` is still running when the period ends, the kubelet adds a one-time 2 s (`pod-lifecycle.md:596-600`).
2. Containers get SIGTERM, or the image's STOPSIGNAL (`:572, 603-610`).
3. At the same time, endpoints are marked terminating with `ready=false`, and the `serving` condition reflects actual readiness (`:612-632`).
4. When the grace period ends, remaining processes get SIGKILL (`:636-645`).

**Is 30 s guaranteed? No [N].** 30 s is just the default (`:594`). `preStop` time counts against it. How long requests take is not something the docs can establish. Set `terminationGracePeriodSeconds` to at least preStop + drain + the longest request, and measure it. Node-pressure eviction ignores the grace period entirely (`node-pressure-eviction.md:32-33`).

### 5. Resources
- **[G]** The CPU limit is enforced by throttling. The memory limit is enforced by OOM kill, reactively and under memory pressure (`concepts/configuration/manage-resources-containers.md:43-53`). Requests can be exceeded if the node has spare capacity (`:29-34`). If a limit is set without a request, the limit is copied as the request unless an admission default applies (`:63-67`).
- **[G] HPA:** if any container lacks the relevant request, the Pod's CPU utilization is undefined and HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:98-101`). Utilization scaling needs requests (`:257-260`).
- **[C]** Set CPU and memory requests on every container, including sidecars. A tight CPU limit throttles long requests. It doesn't kill them.

### 6. HPA behaviour
- **[G]** Pods that are being deleted or have failed are ignored. Pods with missing metrics are set aside (`horizontal-pod-autoscale.md:153-161`). For CPU, not-yet-ready Pods are set aside too (`:163-178`). The default readiness delay is 30 s and the CPU initialization period is 5 min (`:172-178`).
- Missing metrics are then counted as 100 % of target on scale-down and 0 % on scale-up (`:183-186`). Not-yet-ready Pods count as 0 % on scale-up (`:188-191`). No action is taken if that reverses direction or falls within the 0.1 tolerance (`:145-147, 193-197`). The status shows the original utilization (`:199-202`).
- Downscale stabilization defaults to 5 min, using the highest recommendation in that window (`:213-218`; `reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:99`).
- So slow startup makes scale-up weaker than the raw ratio suggests, and scale-down lags behind.

### 7. Network least privilege
- **[P]** Enforcement needs a network plugin that supports NetworkPolicy. Without one, the objects do nothing (`concepts/services-networking/network-policies.md:47-49, 92-95`; `concepts/security/multi-tenancy.md:233-234`).
- **[G]** Pods are non-isolated by default. A Pod becomes isolated for a direction when any policy selecting it lists that direction. Allowed traffic is the union of the rules, and replies are allowed implicitly (`:59-77`). A connection needs the source's egress **and** the destination's ingress to allow it (`:79-81`). Traffic to and from the Pod's own node is always allowed (`:35-36, 70-71`).
- **[C]** Apply a namespace-wide default deny for ingress and egress (`:254-262`). Then allow: ingress from the ingress or LB tier to the API port; egress from the API to the database port; and ingress on the database side.
- **DNS [N]:** the docs I found don't explicitly say that denying egress blocks DNS. But egress isolation allows only what's listed (`:62-65`), and cluster DNS listens on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:168`). So add an explicit egress rule to DNS and test it.
- Only TCP, UDP and SCTP are guaranteed to be blocked (`:275-279`). NAT interaction depends on the implementation (`:196-206`).

### 8. Secrets
- **No, base64 is not protection.** The stored `data` form is just base64 (`reference/kubernetes-api/config-and-storage-resources/secret-v1.md:47`). **[G]** By default, Secrets are stored unencrypted in etcd. Anyone with API or etcd access can read them (`concepts/configuration/secret.md:35-37`). Committing them to Git puts readable credentials in the repository.
- **[C]/[P]** Enable encryption at rest (`secret.md:44`; `tasks/administer-cluster/securing-a-cluster.md:258-262`). Use least-privilege RBAC: `get`, `list` and `watch` each reveal contents (`concepts/security/rbac-good-practices.md:95-98`). Consider external secret stores (`secret.md:47-48`).
- **Creating Pods matters [G].** Anyone who can create a Pod or Deployment in the namespace can read its Secrets (`secret.md:38-40`) and act as any ServiceAccount there (`rbac-good-practices.md:100-108`).

### 9. Storage reclaim
- **[G]** Dynamically provisioned PVs take `reclaimPolicy` from their StorageClass. The default is `Delete` (`concepts/storage/storage-classes.md:126-132`). Existing PVs must be edited or patched after creation (`concepts/storage/persistent-volumes.md:205-210`). So changing the StorageClass doesn't fix PVs that already exist. The docs say the class's fields apply at provisioning time (`storage-classes.md:34-36`).
- **Retain:** when the PVC is deleted, the PV becomes Released and the data stays, with manual cleanup (`persistent-volumes.md:185-199`). **Delete:** removes both the PV and the backing storage asset (`:201-205`).
- **StatefulSet:** `persistentVolumeClaimRetentionPolicy` defaults to `Retain` for both `whenDeleted` and `whenScaled`. It applies only to deleting or scaling down the StatefulSet, not to replacing a Pod after node failure (`concepts/workloads/controllers/statefulset.md:395-423`). Deleting a PVC is what triggers the PV reclaim policy. Deleting or scaling a StatefulSet deletes PVCs only if that policy says `Delete`.

### 10. Prioritized checklist
1. Move Secrets out of Git. Enable and verify encryption at rest. Audit RBAC, including who can create Pods (Q8).
2. Patch existing database PVs to `Retain` and confirm StatefulSet retention policies (Q9).
3. Confirm the CNI enforces NetworkPolicy. Apply default deny, then allow-lists including DNS, and test both ends of each connection (Q7).
4. Set requests on all containers. Confirm HPA reports utilization (Q5–6).
5. Add startup, readiness and liveness probes sized to measured startup time (Q3).
6. Set rollout to `maxSurge: 1` / `maxUnavailable: 0`. Add PDB `AlwaysAllow`. Rehearse a drain (Q1).
7. Add zone spread constraints and test losing a zone (Q2).
8. Add `preStop` and a measured grace period. Test under load (Q4).

**Still needs validation (the docs don't guarantee these):**
- That the longest request actually finishes within the grace period (`pod-lifecycle.md:599-600`).
- That the two surviving zones have capacity for rescheduled Pods (`topology-spread-constraints.md:614-619`).
- That the CNI's enforcement, DNS and NAT behaviour match the policies (`network-policies.md:196-206, 275-279`).
- That the provider's automated disruptions use the Eviction API (`disruptions.md:81-89, 107-109`).
- That the database can tolerate connection churn during rollouts. None of the documents cover this.