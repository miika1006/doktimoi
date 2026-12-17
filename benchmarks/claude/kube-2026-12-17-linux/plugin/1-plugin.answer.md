# Decision memo: six-replica API on Kubernetes v1.32

**Verdict:** Do not approve the design as written. The PDB, rollout settings, Secrets handling, networking and storage defaults all rest on assumptions the docs do not support. Every citation is a path under `docs/` with its line range. Labels used below: **[G]** documented guarantee or behaviour, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs or my own inference.

---

### 1. PDB `minAvailable: 5`
- **Node failure:** not protected. "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" **[G]** (`concepts/workloads/pods/disruptions.md:130-131`). Hardware failure and the node disappearing are examples of involuntary disruptions (`disruptions.md:26-34`). With two replicas per zone, one node loss can drop you to 4–5 replicas.
- **Node drain:** protected. `kubectl drain` uses the Eviction API, which may reject requests and retries them until a timeout **[G]** (`disruptions.md:107-116`). With 6 replicas and 5 required, only one Pod can be evicted at a time. If you set `minAvailable` equal to the replica count, a drain can never complete (`tasks/run-application/configure-pdb.md:157-161`). The docs also recommend `AlwaysAllow` for unhealthy Pod eviction (`disruptions.md:138-140`).
- **Rolling update:** not limited by the PDB. "Workload resources (such as Deployment…) are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability can fall to 4, below the PDB (`concepts/workloads/controllers/deployment.md:1191-1199`).
- **Recommendation [C]:** set `maxUnavailable: 0` and `maxSurge: 1` (or 2). The two can't both be 0 (`reference/kubernetes-api/workload-resources/deployment-v1.md:79-111`). Terminating Pods don't count toward availability, so expect extra resource use until their grace period ends (`deployment.md:327-332`).

### 2. Zone spreading
- **`topologyKey`** names a node label. Each distinct value is one domain, and nodes without the label are skipped (`concepts/scheduling-eviction/topology-spread-constraints.md:116-121, 292-295`).
- **`maxSkew`** has different meanings depending on `whenUnsatisfiable` (`topology-spread-constraints.md:78-93`):
  - `DoNotSchedule` (the default): the maximum difference between a domain's count and the global minimum.
  - `ScheduleAnyway`: the scheduler only prefers placements that reduce skew (`topology-spread-constraints.md:123-126`).
- **Recommendation [C]:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, `DoNotSchedule`, optionally with `minDomains: 3`. `minDomains` only works with `DoNotSchedule`. When fewer eligible domains exist, the global minimum is treated as 0 (`topology-spread-constraints.md:95-115`).
- **When a zone is unavailable:** with `DoNotSchedule`, a Pod that can't meet the constraint stays Pending (`topology-spread-constraints.md:292-295`). Add a node-level `ScheduleAnyway` constraint if you want it to place anyway.
- **[N] Limits:** the constraints are not guaranteed to hold after Pods are removed. The scheduler also only knows about zones that currently have nodes, which matters if a node group scales to zero (`topology-spread-constraints.md:607-623`).

### 3. Probes for slow startup
- **Startup probe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time, e.g. 30×10 s = 300 s. If it never succeeds, the container is killed and its restart policy applies (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **When the other probes begin:** all other probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:476-500`). Liveness and readiness delays don't start until then either (`configure-liveness-readiness-startup-probes.md:398-402`).
- **When traffic stops:** a failed readiness probe removes the Pod's IP from all matching Service endpoints. Readiness starts as `Failure` before the initial delay.
- **When a container restarts:** a failed liveness probe kills the container (`pod-lifecycle.md:476-500`).
- **Recommendation [C]:** use the same cheap endpoint for liveness and readiness, but give liveness a higher `failureThreshold`. The Pod then shows as not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).

### 4. Termination order
1. If `terminationGracePeriodSeconds` is not 0, `preStop` runs. The default grace period is 30 s (`pod-lifecycle.md:591-594`).
2. The grace-period countdown starts *before* `preStop` runs, so the hook's time comes out of the same budget (`reference/kubernetes-api/workload-resources/pod-v1.md:1701`).
3. SIGTERM (or the image's STOPSIGNAL) is sent. When the grace period expires, SIGKILL goes to any remaining processes (`pod-lifecycle.md:572-582, 636-645`).
4. At the same time, the endpoints for the terminating Pod are marked `ready=false`, so load balancers stop sending regular traffic. They stay in EndpointSlices with a `serving` condition for draining (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:102-117`).

**Is 30 s enough?** **[N]** No. Nothing guarantees that long requests finish within 30 s. Measure your longest request, then size the grace period to cover `preStop` plus draining. Eviction respects the grace period (`disruptions.md:142-144`).

### 5. Resources
- **CPU limits** are enforced by throttling. **Memory limits** are enforced reactively by the kernel's OOM killer, which acts only under memory pressure (`concepts/configuration/manage-resources-containers.md:32-61`).
- **CPU requests and HPA:** if any container in the Pod lacks a CPU request, CPU utilization is undefined. The HPA then "will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-105`).
- HPA utilization is measured against the request, and usage is summed across all containers in the Pod (`horizontal-pod-autoscale.md:257-281`).
- **Recommendation [C]:** set CPU and memory requests on every container, including sidecars, and set a memory limit. Load-test before setting a CPU limit, because throttling can stretch long requests.

### 6. HPA behaviour
- **Basic formula:** desired = ceil(current × ratio). No scaling happens if the ratio is within the default 0.1 tolerance.
- **Excluded Pods:** Pods being deleted are ignored, failed Pods are discarded, and Pods with missing metrics or not yet ready are set aside (`horizontal-pod-autoscale.md:131-165`).
- **Missing metrics** count as 100% of target on scale-down and 0% on scale-up. Not-yet-ready Pods count as 0% on scale-up.
- **Readiness timing:** "not yet ready" uses `initial-readiness-delay` (default 30 s) and `cpu-initialization-period` (default 5 min).
- **Why scaling can differ from the raw ratio:** after these adjustments the ratio is recalculated, and scaling is skipped if the direction reverses or it falls within tolerance. The HPA status still reports the original, unadjusted utilization (`horizontal-pod-autoscale.md:167-202`).
- **Defaults:** the scale-down stabilization window is 300 s and up to 100% of replicas can be removed per 15 s. Scale-up has no window and adds up to max(4 Pods, 100%) per 15 s (`horizontal-pod-autoscale.md:457-486`). The window picks the "safest value" (`reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:101-102`).
- **Interaction with startup:** slow startup keeps new Pods "not yet ready", which dampens scale-up. Set HPA `minReplicas` at or above 6 so the PDB and spread assumptions hold.

### 7. Least-privilege networking
- **[P] CNI support:** you need a network plugin that supports NetworkPolicy. Without one, the policies have no effect (`concepts/services-networking/network-policies.md:47-49`).
- **Isolation:** Pods are unrestricted by default. A Pod becomes isolated for egress (or ingress) only when a policy that selects it lists that direction in `policyTypes`.
- **Additive policies:** the allow lists of all applying policies combine, and reply traffic is implicitly allowed (`network-policies.md:59-65`).
- **Both ends must allow a connection:** the source's egress policy and the destination's ingress policy (`network-policies.md:79-81`).
- **Plan [C]:**
  - Add a namespace default-deny for ingress and egress (`network-policies.md:256-262`).
  - Allow ingress to the API from the ingress or load-balancer path only.
  - Allow egress from the API to the database port, and a matching ingress rule on the database.
  - Allow DNS egress to `kube-dns` on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:160-181`). That DNS needs an explicit rule under default-deny egress is my inference.
- **[N]:** with `ipBlock` and source-IP rewriting, whether rewriting happens before or after policy processing is undefined (`network-policies.md:191-199`).

### 8. Secrets
- **Base64 is not enough.** Base64 values are "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Committing them to Git is equivalent to committing plaintext (inference).
- **Default storage:** Secrets are stored unencrypted in etcd. Anyone with API or etcd access can read them.
- **Pod creation matters:** anyone who can create a Pod, or indirectly a Deployment, in a namespace can read every Secret in that namespace (`secret.md:35-42`).
- **Required steps:** encryption at rest, least-privilege RBAC, restricting Secret access to specific containers, and optionally an external secret store (`secret.md:43-50`).
- **Encryption at rest** protects etcd backups (`tasks/administer-cluster/securing-a-cluster.md:253-265`). Re-encrypting existing Secrets after a key change needs a storage version migration (`tasks/manage-kubernetes-objects/storage-version-migration.md:89-90`).
- **RBAC:** prefer namespace RoleBindings, avoid wildcards, `cluster-admin` and `system:masters` (`concepts/security/rbac-good-practices.md:27-45`).

### 9. Storage reclaim policy
- **Defaults:** dynamically provisioned PVs take their reclaim policy from the StorageClass, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`).
- **Changing the StorageClass:** existing PVs are not changed. The docs say to edit or patch the PV after it is created (`concepts/storage/persistent-volumes.md:203-210`). That later StorageClass edits leave existing PVs untouched is my inference **[N]**. Patch `persistentVolumeReclaimPolicy` on each PV (`reference/kubernetes-api/config-and-storage-resources/persistent-volume-v1.md:118-120`).
- **Delete:** deleting the PVC removes both the PV and the external storage asset (`persistent-volumes.md:203-210`).
- **Retain:** the PV becomes "Released" and the data stays. Cleanup and reuse are manual (`persistent-volumes.md:187-199`).
- **Deleting a PVC vs. deleting or scaling a StatefulSet:** deleting a PVC is what triggers the reclaim policy. StatefulSet deletion and scale-down keep PVCs by default (`Retain`), and you can change this with `persistentVolumeClaimRetentionPolicy.whenDeleted` / `whenScaled` (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-157`). Scale-down does not delete PVCs (`tasks/run-application/run-replicated-stateful-application.md:457-459`; `tutorials/stateful-application/basic-stateful-set.md:564-568`).
- **Recommendation:** use `Retain` for the database volumes.

### 10. Prioritized rollout and validation checklist
1. **Secrets:** remove them from Git and rotate them. Enable encryption at rest and verify it. Narrow RBAC, including who can create Pods and Deployments.
2. **Resources:** set CPU and memory requests on all containers and confirm the HPA reports utilization. Set HPA `minReplicas` ≥ 6.
3. **Probes:** add a startup probe sized to measured P99 startup, readiness for traffic gating, and a more tolerant liveness probe.
4. **Rollout and PDB:** `maxUnavailable: 0`, `maxSurge: 1`. Keep the PDB at `minAvailable: 5` with the `AlwaysAllow` unhealthy-eviction policy. Rehearse a node drain.
5. **Zone spread:** add the zone constraint (`maxSkew: 1`, `DoNotSchedule`) and simulate losing a zone to observe Pending Pods.
6. **Termination:** add `preStop` and size the grace period. Verify draining with the `serving` condition under long requests.
7. **Networking:** confirm the CNI enforces policy, then apply default-deny plus allows for DNS, the database and ingress. Test both ends of every connection.
8. **Storage:** set `Retain` on the StorageClass and patch existing PVs. Check the StatefulSet PVC retention policy.

**Limits that still need application or cluster validation**, because these docs do not guarantee them:
- That 30 s, or any grace period, lets your longest requests finish.
- That one node or zone failure won't drop you below five replicas. PDBs can't stop involuntary disruptions.
- That your CNI actually enforces NetworkPolicy, including how it handles `ipBlock` and NAT.
- That a node autoscaler knows about all three zones (the zero-node domain limitation).
- That the database can tolerate connection churn during rollouts and HPA scaling.