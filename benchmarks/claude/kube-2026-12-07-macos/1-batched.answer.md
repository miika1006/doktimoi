# Decision memo: production review of the API Deployment (Kubernetes v1.32 docs)

**Verdict: do not approve as written.** Three parts conflict with what the docs say: the PDB together with `maxUnavailable: 2`, the default-allow networking, and the base64 Secrets kept in Git. Several other parts depend on prerequisites that nobody has checked yet. All paths below are relative to `docs/`. Each point is labelled **[G]** (documented guarantee), **[C]** (configuration choice), **[P]** (prerequisite) or **[N]** (not established by these docs).

### 1. PDB `minAvailable: 5`
- **Node failure:** not protected. **[G]** PDBs cannot prevent involuntary disruptions, but those disruptions still count against the budget (`concepts/workloads/pods/disruptions.md:130-131`). The docs say plainly that a budget "does not truly guarantee" its number. A node failure while the app is already at the minimum takes it below the minimum (`tasks/run-application/configure-pdb.md:148-155`).
- **Node drain:** protected only if the tool uses the Eviction API. `kubectl drain` does, and it retries evictions that are rejected (`disruptions.md:107-116`). With 6 replicas and `minAvailable: 5`, only one healthy Pod can be evicted at a time (`configure-pdb.md:131-132`; `disruptions.md:118-121`). **[N]** Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:63-64`). The default `IfHealthyBudget` policy can block a drain if Pods are crash-looping, so the docs recommend `AlwaysAllow` (`disruptions.md:138-141`; `configure-pdb.md:254-273`).
- **Rolling update:** not limited by the PDB. **[G]** Deployments ignore PDBs during rollouts, although the Pods they take down still count against the budget (`disruptions.md:133-136`). With `maxUnavailable: 2`, the floor during a rollout is 4 Pods (`concepts/workloads/controllers/deployment.md:1191-1199`). That breaks the "five available" goal, and it also uses up the whole budget, so a drain at the same moment would be blocked.
- **Recommendation [C]:** set `maxUnavailable: 0` and `maxSurge: 1`. maxUnavailable may be 0 when maxSurge is not (`deployment.md:1194, 1203-1206`). Add `minReadySeconds` and `progressDeadlineSeconds` (`deployment.md:1314-1325`). Also consider a PDB of `maxUnavailable: 1`, which counts against the controller's current scale and so follows HPA changes (`configure-pdb.md:126-129, 137-138`).

### 2. Zone spreading
- **[C]** Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`. Under `DoNotSchedule`, maxSkew is the largest allowed difference between a zone's Pod count and the global minimum. `ScheduleAnyway` only prefers placements that lower the skew (`concepts/scheduling-eviction/topology-spread-constraints.md:82-93, 117-126`).
- `DoNotSchedule` is the default and leaves a Pod unscheduled rather than break the constraint (`:124-126`). Add `matchLabelKeys: [pod-template-hash]` so the skew is counted per revision during a rollout (`:134-147`). One option is zone `DoNotSchedule` plus hostname `ScheduleAnyway`. The docs show both constraint types used together (`:527-546`).
- **Zone unavailable:** **[N]** the constraint is not guaranteed to hold once Pods are removed (`:607-611`). Domains are only known from nodes that exist, so a zone with zero nodes is not counted (`:614-623`). With `DoNotSchedule`, replacement Pods for a lost zone may stay Pending. `minDomains` (DoNotSchedule only) treats the global minimum as 0 when fewer domains are eligible (`:95-115`). Whether that is acceptable has to be tested.

### 3. Probes for slow startup
- **[G]** While a startup probe is defined, all other probes are disabled until it succeeds. If it fails, the container is killed (`concepts/workloads/pods/pod-lifecycle.md:492-497`). Size `failureThreshold × periodSeconds` to cover the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`). Delays for the liveness and readiness probes start only after the startup probe succeeds (`:398-402`).
- **Traffic stops** when the readiness probe fails: the Pod's IP is removed from Service endpoints and the container keeps running (`pod-lifecycle.md:485-490`; `…probes.md:419-420`). Readiness runs for the whole life of the container (`…probes.md:360-362`).
- **A restart happens** after `failureThreshold` consecutive liveness or startup failures (`…probes.md:412-418`; `pod-lifecycle.md:479-483`).
- **[C]** Use readiness for dependency or overload states and keep liveness for deadlock only. The two probes do not depend on each other (`…probes.md:364-368`).

### 4. Termination
- **Order [G]:** the Pod is marked Terminating. The kubelet then runs `preStop`, and the hook's time counts against the grace period, which defaults to 30 s. A hook that is still running at expiry gets a one-off 2 s extension. Next comes TERM, in arbitrary order across containers. When the grace period expires, the runtime sends SIGKILL (`pod-lifecycle.md:572-577, 581-610, 636-644`).
- **Endpoints:** removal is evaluated at the same moment shutdown starts. Terminating endpoints stay in EndpointSlices with `ready=false`. Consumers can check `serving` (`pod-lifecycle.md:612-632`; `concepts/services-networking/endpoint-slices.md:89-123`).
- **Is 30 s enough? [N]** No. Nothing guarantees that long requests finish. If `preStop` needs longer, `terminationGracePeriodSeconds` has to be raised (`pod-lifecycle.md:599-601`). Set it from the measured p99 request time plus the drain delay.

### 5. Resources
- **[G]** CPU limits are enforced by throttling, and the container is not killed for CPU use (`concepts/configuration/manage-resources-containers.md:43-46, 275-276`). Memory limits are enforced reactively by OOM kills (`:48-53, 261-265`). CPU requests set the weighting under contention (`:255-257`). A container that uses more memory than it requested risks eviction when the node runs short of memory (`:271-273`).
- **HPA [G]:** utilization is a percentage of the request. If a container has no request set, utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`). **[C]** Every container, sidecars included, must set a CPU request. The HPA doc's own advice is to set requests (`:258`).

### 6. HPA behaviour
- **[G]** Pods missing metrics are set aside. They are then counted as 100% of target on scale-down and 0% on scale-up. On CPU, not-yet-ready Pods are set aside and assumed to be at 0% when scaling up. Pods with a deletion timestamp are ignored (`horizontal-pod-autoscale.md:153-197`). No action is taken within the 0.1 tolerance (`:145-147`). The reported status still shows the raw average (`:199-202`).
- The readiness window is 30 s and the CPU initialization period is 5 min (`:167-178`), so slow startup changes the calculation. Scale-down stabilization defaults to 300 s and uses the highest recommendation in that window. Scale-up has no stabilization by default (`:213-218, 480-486`). **[P]** Metrics Server must be installed (`:113-118`).

### 7. Least-privilege networking
- **[P]** NetworkPolicy needs a CNI plugin that enforces it. Without one, the objects have no effect (`concepts/services-networking/network-policies.md:16, 45-49`).
- **[G]** Pods are non-isolated by default. A Pod becomes isolated in a direction as soon as any policy that selects it lists that direction in `policyTypes`. Allow rules add up (their union applies) and order does not matter (`:51-77`). A connection needs the source's egress **and** the destination's ingress to allow it (`:79-81`).
- **[C]** Apply default-deny for ingress and egress (`:254-262`). Then allow ingress from the clients and the ingress tier, and egress to the database. The database side also needs a matching ingress allow.
- **DNS:** a default-deny egress policy also blocks DNS unless it is allowed. The kube-dns Service listens on 53/UDP and 53/TCP in kube-system (`tasks/administer-cluster/dns-debugging-resolution.md:168`). **[N]** The NetworkPolicy page has no DNS example. Traffic to and from the Pod's own node is always allowed (`:35-36`). Policies take effect asynchronously (`:362-380`).

### 8. Secrets
- **[G]** base64 is not protection. The docs call it "obscured but not secret" (`concepts/configuration/secret.md:306-307`). By default Secrets are stored unencrypted in etcd. Anyone who can create a Pod or Deployment in the namespace can read every Secret there (`secret.md:35-53`). Committing them to Git puts plaintext-equivalent values in Git as well.
- **[C]** Configure `--encryption-provider-config` with a provider other than `identity` listed first. `identity` gives no confidentiality (`tasks/administer-cluster/encrypt-data.md:55-73`). Existing data must be migrated and checked (`:71-73`).
- Grant least-privilege RBAC. `list` and `watch` reveal Secret contents just as `get` does (`concepts/security/rbac-good-practices.md:93-98`). The right to create workloads implicitly grants access to the namespace's Secrets and to any ServiceAccount's API permissions (`:100-113`).

### 9. Storage reclaim
- **[G]** A StorageClass's `reclaimPolicy` is applied to PVs when they are dynamically provisioned, and it defaults to `Delete` (`concepts/storage/storage-classes.md:34-36, 128-135`). Existing PVs keep the policy they already have. Changing them means editing or patching each PV (`concepts/storage/persistent-volumes.md:205-210`). **[N]** The docs do not show existing PVs being updated when the class changes.
- **Retain** keeps the PV and the backing asset after the PVC is deleted, and cleanup is manual. **Delete** removes both the PV and the asset (`persistent-volumes.md:180-210`).
- Deleting a PVC triggers the reclaim policy. Deleting or scaling down a StatefulSet does **not** delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) controls PVC deletion, and the documented page says it needs a feature gate (`statefulset.md:389-418`). **[C]** Use `Retain` for database volumes.

### 10. Prioritized rollout and validation checklist
1. Encrypt Secrets at rest, remove Secrets from Git, and audit RBAC for get/list/watch and workload creation (Q8).
2. Confirm the CNI enforces NetworkPolicy. Apply default-deny, then allow ingress, DB egress, matching DB ingress and DNS. Test connections from both ends (Q7).
3. Set the rollout to `maxSurge: 1, maxUnavailable: 0`. Use a PDB of `maxUnavailable: 1` or `minAvailable: 5` with `AlwaysAllow` (Q1).
4. Add zone spreading with `matchLabelKeys` and test a full zone loss (Q2).
5. Measure startup and set the startup, readiness and liveness probes from it (Q3).
6. Add a `preStop` drain and set the grace period from measured request durations (Q4).
7. Set CPU and memory requests on every container, and confirm Metrics Server is working (Q5–6).
8. Patch existing PVs to `Retain`. Rehearse a restore (Q9).

**Limits the docs do not guarantee, which still need validation:**
- (a) whether long requests finish within the grace period (Q4);
- (b) Pod placement and capacity during a zone outage, including Pending Pods under `DoNotSchedule` (Q2);
- (c) whether HPA reacts fast enough given slow startup and the 5-minute windows (Q6);
- (d) how quickly the CNI enforces policies and whether it supports the needed fields (Q7);
- (e) whether node failure during a drain or rollout leaves fewer than five Pods (Q1);
- (f) database failover and retry behaviour, which these docs do not cover at all.