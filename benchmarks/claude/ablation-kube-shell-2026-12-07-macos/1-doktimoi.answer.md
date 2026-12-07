# Decision memo: API Deployment production readiness (Kubernetes v1.32 docs)

**Verdict:** Not ready to approve as proposed. Four parts of the design work against each other or rest on assumptions the documents do not support:

- the PDB and rollout settings conflict;
- the 30-second grace period is not shown to cover long requests;
- default-allow networking is not least privilege;
- base64 Secrets in Git are unprotected.

All paths below are relative to `docs/`. Each point is labelled **Guarantee** (the docs promise this behaviour), **Config** (a choice the team makes), **Prereq** (something that must already be in place) or **Not established** (the docs do not say). Points marked *inference* are my reasoning and have no citation.

---

### 1. Does the PDB guarantee five available replicas?

- **Node failure: no.** **Guarantee:** a hardware failure, a VM disappearing, a kernel panic or a network partition is an *involuntary* disruption (`concepts/workloads/pods/disruptions.md:21-34`). PDBs "cannot be prevented" from losing these Pods, although the losses "do count against the budget" (`disruptions.md:92-145`, specifically 130-131).
- **Node drain: yes, within limits.** **Guarantee:** `kubectl drain` goes through the Eviction API, which respects PDBs. A rejected eviction is retried until it succeeds or times out (`disruptions.md:107-117`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:61-64`).
- **Rolling update: no.** **Guarantee:** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability can drop to 6 − 2 = 4, which is below the PDB's 5 (`concepts/workloads/controllers/deployment.md:1183-1199`). Terminating Pods are not counted as available (`deployment.md:327-332`).
- **Config recommendation:** set `maxUnavailable: 0` and `maxSurge: 1`. Both may not be 0 at the same time (`deployment.md:1194-1205`). *Inference:* this keeps all 6 replicas available while a seventh Pod starts, provided the cluster has spare capacity. Also add `unhealthyPodEvictionPolicy: AlwaysAllow`, which the docs recommend so drains can evict misbehaving Pods (`disruptions.md:138-141`).
- **Trade-off:** `minAvailable: 5` with 6 replicas allows only one eviction at a time. This is safe, but drains will be slow.

### 2. Spreading replicas across zones

- **Config:** use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`.
  - `maxSkew` is the largest allowed difference between a domain's Pod count and the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:76-92`).
  - A topology key's domains are the label values that nodes carry (`:118-123`).
  - Add `matchLabelKeys: [pod-template-hash]` so the old and new ReplicaSets are spread separately (`:150-160`).
- **`DoNotSchedule` vs `ScheduleAnyway`:**
  - **`DoNotSchedule`** (the default) leaves a Pod Pending if placing it would break the skew limit (`:124-126`, `:292-295`).
  - **`ScheduleAnyway`** always schedules the Pod and only prefers lower skew. That preference is weighed together with other scheduling priorities (`:350-354`).
- **When a zone is lost:**
  - The scheduler won't make an imbalanced cluster *more* imbalanced (`reference/kubernetes-api/workload-resources/pod-v1.md:228-233`). *Inference:* with `DoNotSchedule`, replacement Pods may stay Pending instead of piling into the surviving zones.
  - **Not established:** the constraint is not guaranteed to hold after Pods are removed (`topology-spread-constraints.md:605-610`).
  - Zones are discovered from existing nodes, so a node pool scaled to zero drops out of the calculation (`:614-623`).
- **Recommendation:** use `DoNotSchedule` for zones and `ScheduleAnyway` for hostname. Size the cluster so that two zones can hold all 6 replicas.

### 3. Probes for slow startup

- **Config:** a `startupProbe` on the same endpoint as liveness, with `failureThreshold × periodSeconds` set to the worst-case startup time. The documented example is 30 × 10 = 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`; `concepts/workloads/pods/pod-lifecycle.md:544-557`).
- **When the other probes begin. Guarantee:** liveness and readiness probes do not start until the startup probe succeeds (`configure-liveness-readiness-startup-probes.md:1-41`, lines 33-37). Their `initialDelaySeconds` also waits for that success (`:398-402`).
- **When traffic stops. Guarantee:** a failed readiness probe sets the Pod's Ready condition to false and removes it from Service load balancers, but the container is not restarted (`:413-423`, `:24-28`).
- **When a container restarts. Guarantee:** once a startup or liveness probe has failed `failureThreshold` times, the kubelet restarts the container and honours its grace period (`:413-418`). A startup probe that never succeeds kills the container after the configured window (`:345-347`).
- **Config:** liveness should detect only unrecoverable failures such as deadlock (`:38-41`).

### 4. Termination order, and whether 30 seconds is enough

- **Guarantee, in order:**
  1. The Pod is marked Terminating.
  2. `preStop` runs. The grace-period countdown starts *before* `preStop` (`pod-v1.md:1700`).
  3. If `preStop` is still running when the grace period expires, the kubelet adds a single 2-second extension (`pod-lifecycle.md:584-602`).
  4. TERM is sent to PID 1 in each container, in no guaranteed order (`:604-610`).
  5. When the grace period expires, KILL is sent to any remaining processes (`:571-578`).
- **Endpoints:**
  - At the same time, the endpoints of a terminating Pod stay in the EndpointSlice with `ready=false` and `serving` showing their real readiness (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:86-117`).
  - `ready=false` means load balancers stop sending it regular traffic.
- **Is 30 seconds enough? Not established.** Thirty seconds is only the default (`pod-lifecycle.md:594-595`). If `preStop` needs longer, you must raise `terminationGracePeriodSeconds` (`:598-602`).
- **Config:** measure the longest request duration plus `preStop` time, and set the grace period above that.

### 5. CPU and memory requests and limits

- **Requests. Guarantee:** the scheduler places a Pod only where the sum of requests fits the node's capacity (`concepts/configuration/manage-resources-containers.md:230-241`).
- **CPU limits. Guarantee:** CPU limits are enforced by throttling and are a hard limit (`:42-46`).
- **Memory limits. Guarantee:** exceeding a memory limit can get the container OOM-killed. Enforcement is reactive and only happens under memory pressure (`:48-53`).
- **A limit with no request:** the limit is copied in as the request (`:62-66`).
- **Security checklist warnings:** CPU limits can have unintended effects on autoscaling, and a memory limit above the request can expose the node to OOM (`concepts/security/security-checklist.md:142-152`).
- **Effect on HPA. Guarantee:** utilization is calculated as a percentage of the request. If any container lacks a CPU request, utilization is undefined and the HPA "will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-103`).
- **Config:** set a CPU request on every container, including sidecars. Set a memory request equal to the memory limit.

### 6. How HPA handles missing metrics and not-ready Pods

- **Raw formula. Guarantee:** `desired = ceil(current × currentMetric/desiredMetric)`, with a 0.1 tolerance (`horizontal-pod-autoscale.md:129-148`).
- **Which Pods are left out of the raw ratio:**
  - Pods with a deletion timestamp are ignored, and failed Pods are discarded.
  - Pods with missing metrics, and (for CPU) Pods that are not yet ready, are set aside (`:154-165`).
  - "Not yet ready" is decided using flags whose defaults are 30 s and 5 min (`:167-179`).
- **How the set-aside Pods come back in:**
  - Missing metrics are counted as 100% of the target when scaling down and 0% when scaling up.
  - Not-ready Pods are counted as 0% when scaling up.
  - If the recalculated ratio reverses direction or falls within tolerance, nothing happens (`:184-197`).
- **Status shows the raw value:** the HPA status reports the original utilization, not the adjusted one (`:199-202`).
- **Default behaviour:** scale-down uses a 300-second stabilization window. Scale-up has no window, and its policies allow adding up to 100% or 4 Pods every 15 s (`:455-486`).
- *Inference:* slow startup means new Pods count as 0% for a while, which dampens scale-up. Set `minReplicas ≥ 6` so the HPA never scales below the PDB and zone layout.

### 7. Replacing default-allow networking

- **Ingress and egress isolation. Guarantee:**
  - A Pod is isolated for a direction only when some policy selects it with that direction in `policyTypes`.
  - Policies are additive: the result is the union of what they allow.
  - A connection needs *both* egress permission on the source and ingress permission on the destination (`concepts/services-networking/network-policies.md:51-81`).
  - Reply traffic is implicitly allowed. An isolated Pod still accepts ingress from its own node (`:68-72`).
- **Config:**
  - Add a namespace-wide default deny for ingress and egress (`:254-262`).
  - Then allow ingress to the API from the Service's clients, and egress from the API to the database (`:142-203`).
- **Prereq:** NetworkPolicy has no effect unless the network plugin implements it (`:45-49`, `:92-95`). Only TCP, UDP and SCTP are guaranteed to be filtered (`:264-276`).
- **DNS. Not established:** the NetworkPolicy page contains no line mentioning "DNS". *Inference:* a default egress deny will block name resolution unless egress to the cluster DNS service is explicitly allowed. Validate this in the cluster.

### 8. Are base64 Secrets sufficient?

- **No. Guarantee:** base64 "is obscured but not secret" (`concepts/configuration/secret.md:303-305`).
- **Secrets are not encrypted by default:** they are stored unencrypted in etcd, and anyone with API or etcd access can read them (`secret.md:36-40`).
- **Creating Pods means reading Secrets:** anyone who can create a Pod, or a Deployment, in a namespace can read every Secret in that namespace (`secret.md:38-40`). Workload creation also grants the access of any ServiceAccount in the namespace (`concepts/security/rbac-good-practices.md:100-120`).
- **Config, at minimum:**
  - encryption at rest, preferably with KMS (`secret.md:42-47`; `tasks/administer-cluster/encrypt-data.md:351-365`);
  - least-privilege RBAC;
  - per-container access to Secrets;
  - a separate namespace for this workload.
- **Encryption applies on write:** existing objects are encrypted only when they are next written (`encrypt-data.md:138-143`).
- Remove the plaintext Secret manifests from Git.

### 9. Storage reclaim policy

- **Dynamically provisioned PVs take their reclaim policy from the StorageClass, which defaults to `Delete`** (`concepts/storage/storage-classes.md:126-135`).
- **Changing the StorageClass later:** the docs say that otherwise "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`). *Inference:* changing the class does not rewrite existing PVs, so patch each PV's `persistentVolumeReclaimPolicy` yourself. The linked task page is not in the indexed corpus.
- **Retain vs Delete:**
  - **Retain:** deleting the PVC leaves the PV "released", and the storage asset survives even after the PV is deleted (`persistent-volumes.md:170-199`).
  - **Delete:** removes the PV and the external storage asset (`:201-206`).
- **PVC deletion:** in-use protection only delays deleting a PVC that a Pod is using (`:123-138`).
- **StatefulSet deletion or scale-down:** this does not delete volumes by default (`concepts/workloads/controllers/statefulset.md:47-64`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) needs the `StatefulSetAutoDeletePVC` feature gate and applies only to deletion or scale-down, not to node failure (`statefulset.md:387-422`).
- **Recommendation:** use `Retain` for database data.

### 10. Prioritized rollout and validation checklist

1. Move Secrets out of Git, enable and verify encryption at rest, and restrict RBAC for Secret and Pod creation (§8).
2. Patch existing database PVs to `Retain`, and set `reclaimPolicy: Retain` on the class (§9).
3. Set requests on all containers and right-size limits (§5). Then configure HPA with `minReplicas ≥ 6` (§6).
4. Use `maxUnavailable: 0` and `maxSurge: 1`, keep the PDB, and add `AlwaysAllow` (§1).
5. Add the zone spread constraint (§2) and the startup, readiness and liveness probes (§3).
6. Set the grace period above the measured request duration plus `preStop` time (§4).
7. Confirm the CNI enforces policy, apply default-deny, then add allow rules including DNS. Test each path (§7).
8. Run game days: drain a node, roll out a release, and simulate losing a zone.

**Limits these documents do not guarantee, which must be validated in the application or cluster:**

- **Request draining:** whether in-flight requests finish within the grace period, and how the load balancer and proxy use `serving` endpoints (§4).
- **Network enforcement:** CNI enforcement and DNS reachability (§7).
- **Capacity:** spare room for the surge Pod and for two-zone survival, plus node-autoscaler awareness of zones (§2, §1).
- **Metrics:** the Metrics Server must be installed separately (`horizontal-pod-autoscale.md:114-119`).
- **Database behaviour:** connection-pool and database behaviour during scale events. The corpus does not cover this.