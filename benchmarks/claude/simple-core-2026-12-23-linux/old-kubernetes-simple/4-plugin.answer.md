# Decision memo: production review of the API Deployment (Kubernetes v1.32 docs)

**Verdict: not ready to approve as proposed.** Five parts of the design are unsafe or work against each other:
- `maxUnavailable: 2` conflicts with the PodDisruptionBudget (PDB).
- Networking is default-allow.
- Secrets in Git are only base64-encoded.
- Storage uses the default `Delete` reclaim policy.
- The 30-second grace period hasn't been checked against real request lengths.

Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs. Unlabelled design reasoning is my inference.

### 1. PDB `minAvailable: 5`
- **Node failure:** **[G]** The PDB cannot prevent it. "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:130-131`). Hardware failure, kernel panic and network partition are listed as involuntary (`disruptions.md:29-34`). With two replicas per zone, losing one zone leaves four.
- **Node drain:** **[G]** The PDB is respected when the tool calls the Eviction API (`disruptions.md:107-109`). `kubectl drain` retries rejected evictions until done or timed out (`disruptions.md:110-117`). With 6 replicas and `minAvailable: 5`, one eviction at a time is allowed (`disruptions.md:119-122`). Direct Pod deletion skips this.
- **Rolling update:** **[G]** Deployments "are not limited by PDBs when doing rolling upgrades", but those Pods still count against the budget (`disruptions.md:133-136`). `maxUnavailable: 2` lets availability fall to 4 (`concepts/workloads/controllers/deployment.md:1189-1200`). A drain during a rollout would also be blocked.
- **Recommendation [C]:** use `maxUnavailable: 0` with `maxSurge: 1` or `2`. Both can't be 0, and `maxSurge` caps extra Pods (`deployment.md:1194, 1202-1211`). Keep spare capacity so evicted Pods can reschedule (`tutorials/stateful-application/zookeeper.md:1150-1153`). Don't set the PDB to require zero evictions, or drains never finish (`tasks/run-application/configure-pdb.md:157-163`).

### 2. Spreading across zones
- **maxSkew:** **[G]** With `DoNotSchedule`, it is the largest allowed difference between a zone's matching Pods and the global minimum (`reference/kubernetes-api/workload-resources/pod-v1.md:222`; `concepts/scheduling-eviction/topology-spread-constraints.md:82-84`).
- **topologyKey:** nodes sharing the label value form one domain (`topology-spread-constraints.md:118-123`).
- **DoNotSchedule vs ScheduleAnyway:** `DoNotSchedule` (the default) refuses placements that break the constraint. `ScheduleAnyway` places the Pod anyway and only prefers lower skew (`topology-spread-constraints.md:124-126`).
- **Built-in default:** the zone constraint is `maxSkew: 5` with `ScheduleAnyway`, which is weak for 6 replicas (`topology-spread-constraints.md:532-547`).
- **Recommendation [C]:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`. Use `DoNotSchedule` if strict balance matters more than being able to schedule every Pod.
- **Zone unavailable [N]:** zones are only known from existing nodes, so a zone with no nodes is ignored until it has one (`topology-spread-constraints.md:613-620`). `minDomains` (only with `DoNotSchedule`) treats the global minimum as 0 when too few domains are eligible (`topology-spread-constraints.md:95-117`). There's no guarantee the spread holds after Pods are removed (`topology-spread-constraints.md:605-608`). Whether the cluster has room to replace a lost zone is not established.

### 3. Probes for slow startup
- **Startup probe [C]:** use the same check as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup (example: 30 × 10 s) (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-340`).
- **When the other probes begin [G]:** all other probes are disabled until the startup probe succeeds. If the startup probe fails, the container is killed and restarted per its restart policy (`concepts/workloads/pods/pod-lifecycle.md:491-497`).
- **When traffic stops [G]:** a failing readiness probe removes the Pod's IP from all matching Services. Readiness counts as `Failure` before the initial delay (`pod-lifecycle.md:485-490`).
- **When a container restarts [G]:** a failing liveness probe kills the container (`pod-lifecycle.md:479-483`).
- **Recommendation:** keep the liveness check cheap so long requests don't trigger restarts. Tune thresholds against measured startup times **[N]**.

### 4. Termination order
- **[G]** Deletion records a deadline. The kubelet runs `preStop` (default grace period 30 s). If `preStop` is still running when the grace period ends, the kubelet adds one 2-second extension, and longer hooks require a larger `terminationGracePeriodSeconds` (`pod-lifecycle.md:583-601`).
- **[G]** TERM then goes to PID 1 in each container, in no fixed order (`pod-lifecycle.md:603-610`).
- **[G]** At the same time, the control plane stops treating the Pod as an in-service endpoint. Terminating endpoints stay listed with `ready=false`, while `serving` shows actual readiness (`pod-lifecycle.md:612-635`; `reference/kubernetes-api/service-resources/endpoint-slice-v1.md:77-81`).
- **[G]** When the grace period ends, SIGKILL goes to anything still running (`pod-lifecycle.md:637-640`).
- **Is 30 s enough?** **[N]** No. 30 s is a deadline, not a promise that requests finish. Set the grace period above (`preStop` drain time + longest request), and handle SIGTERM in the app.

### 5. Resources
- **CPU limits [G]:** enforced by throttling, a hard limit (`concepts/configuration/manage-resources-containers.md:42-46`).
- **Memory limits [G]:** enforced reactively by OOM kills under memory pressure (`manage-resources-containers.md:48-53`). With no memory limit, a container can use all node memory and is more likely to be OOM-killed (`tasks/configure-pod-container/assign-memory-resource.md:304-309`).
- **HPA [P]:** utilization-based scaling needs resource requests set, because utilization is measured against them (`tasks/run-application/horizontal-pod-autoscale.md:255-261`). Without CPU requests, the HPA has no basis for CPU utilization. Usage is summed across containers, which can hide one hot container (`horizontal-pod-autoscale.md:276-281`).
- **Recommendation [C]:** set CPU requests on every container plus a memory limit. Apply CPU limits carefully, since throttling slows long requests.

### 6. HPA behaviour
- **Missing metrics and not-ready Pods [G]:** Pods without metrics are set aside. For CPU, so are not-yet-ready Pods (initial readiness delay 30 s, CPU initialization period 5 min) (`horizontal-pod-autoscale.md:160-178`).
- **Conservative recompute [G]:** missing Pods count as 100% of target when scaling down and 0% when scaling up. Not-ready Pods count as 0% to dampen scale-up. No action is taken if the direction reverses or the ratio is within tolerance (`horizontal-pod-autoscale.md:183-197`).
- **Status [G]:** the status reports the original average, not the adjusted one (`horizontal-pod-autoscale.md:199-202`).
- **Downscale window [G]:** the default is 300 s (`horizontal-pod-autoscale.md:461-482`).
- **Why results differ from the raw ratio:** the base formula is `ceil(current × metric/target)` (`horizontal-pod-autoscale.md:129-139`). Set-asides, tolerance and stabilization all shift the result. Slow startup makes the not-ready effect stronger.

### 7. Networking
- **Isolation [G]:** a Pod becomes isolated in a direction only when some policy selects it with that `policyType`. Reply traffic is allowed automatically (`concepts/services-networking/network-policies.md:52-72`).
- **Additive policies [G]:** policies combine as a union and never conflict (`network-policies.md:73-77`).
- **Both ends [G]:** the source's egress and the destination's ingress must both allow a connection (`network-policies.md:79-81`).
- **Recommendation [C]:** default-deny ingress and egress (`network-policies.md:254-262`). Then allow ingress from the Service's clients, egress from the API to the database, and ingress on the database from the API.
- **DNS [N]:** cluster DNS runs on 53/UDP and 53/TCP (`tutorials/services/connect-applications-service.md:221-232`). The policy page I retrieved has no DNS rule, so a DNS egress allowance is my inference and must be tested.
- **CNI [P]:** without a network plugin that supports NetworkPolicy, policies "will have no effect" (`network-policies.md:45-49`). Support for fields such as `endPort` varies by plugin (`network-policies.md:301-307`).

### 8. Secrets
- **Base64 is not protection [G]:** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and so can anyone allowed to create Pods or Deployments in the namespace (`concepts/configuration/secret.md:35-40`). Committing them to Git adds exposure.
- **Required steps:** enable encryption at rest, use least-privilege RBAC, restrict Secret access to specific containers, and consider an external secret store (`secret.md:44-48`; `tasks/administer-cluster/encrypt-data.md:12-19`).
- **Why Pod creation matters:** permission to create workloads gives implicit access to Secrets, PVs and every ServiceAccount's permissions in the namespace (`concepts/security/rbac-good-practices.md:100-108`). Privileged containers can read all Secrets on their node (`secret.md:671-673`).

### 9. Storage
- **Reclaim policy [G]:** dynamically provisioned PVs take their reclaim policy from the StorageClass, which defaults to `Delete`. Otherwise the PV "must be edited or patched after it is created" (`concepts/storage/storage-classes.md:126-135`; `concepts/storage/persistent-volumes.md:201-210`). My reading is that changing the StorageClass later doesn't rewrite existing PVs, so patch each one. The docs don't say this explicitly **[N]**.
- **Retain vs Delete:** `Retain` keeps a released PV and its data for manual cleanup (`persistent-volumes.md:185-199`). `Delete` removes the PV and the external storage asset (`persistent-volumes.md:203-206`).
- **PVC deletion vs StatefulSet deletion/scaling:** in-use protection delays PVC/PV deletion while they are in use (`reference/access-authn-authz/admission-controllers.md:811-818`). StatefulSet PVCs are kept by default. `whenDeleted` / `whenScaled: Delete` deletes them on StatefulSet deletion or scale-down (`concepts/workloads/controllers/statefulset.md:400-415`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-141`).
- **Recommendation [C]:** use `Retain` for database volumes, plus backups.

### 10. Prioritized checklist
1. Remove Secrets from Git, enable encryption at rest, and tighten RBAC, including who can create Pods (Q8).
2. Patch database PVs to `Retain` and confirm the StatefulSet retention policy (Q9).
3. Set rollout to `maxUnavailable: 0`, `maxSurge: 1–2`. Keep `minAvailable: 5` and spare capacity (Q1).
4. Add requests and limits, then the HPA (Q5–6).
5. Add startup, readiness and liveness probes (Q3).
6. Size the grace period and `preStop`; handle SIGTERM (Q4).
7. Add zone spread with `maxSkew: 1` (Q2).
8. Confirm the CNI supports NetworkPolicy, then roll out default-deny plus allows, DNS included (Q7).
9. Run a drain test, a zone-failure test and a rollout under load.

**Still needs validation (not guaranteed by these docs):**
- Whether the longest requests finish within the grace period.
- Worst-case startup time against probe thresholds.
- Capacity to absorb a lost zone (four Pods can't satisfy `minAvailable: 5`).
- Whether the CNI actually enforces policy, and whether DNS is allowed.
- Whether the storage provisioner honours `Retain` / `Delete`.
- How the database behaves when connections are cut on SIGKILL.