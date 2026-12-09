Gathering evidence is done; writing the memo now.

# Decision memo: production review of the API Deployment (Kubernetes v1.32 docs)

**Verdict:** Do not approve the design as proposed. Four items must change before production: the rollout settings conflict with the availability target, networking is default-allow, Secrets are only base64-encoded in Git, and the reclaim policy of the database's storage defaults to Delete. All paths below are relative to `docs/`.

Labels used: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs.

---

### 1. PDB `minAvailable: 5` in three cases

- **Node failure: no guarantee.** A node failure is an involuntary disruption (`concepts/workloads/pods/disruptions.md:21-34`). PDBs cannot prevent involuntary disruptions, although those disruptions count against the budget (`concepts/workloads/pods/disruptions.md:130-131`). The docs say plainly that a budget "does not truly guarantee" the minimum, because a node can fail while the workload is already at the minimum (`tasks/run-application/configure-pdb.md:148-155`).
- **Node drain: protected, with conditions [G].** `kubectl drain` uses the Eviction API, which allows an eviction only if at least 5 healthy Pods remain (`tasks/run-application/configure-pdb.md:106-146`; `concepts/workloads/pods/disruptions.md:107-121`). With 6 replicas, only one Pod can be evicted at a time. Two limits apply. Deleting Pods or Deployments directly bypasses the PDB (`concepts/workloads/pods/disruptions.md:62-65`). Evicted Pods still get only `terminationGracePeriodSeconds` to shut down (`concepts/workloads/pods/disruptions.md:143-145`).
- **Rolling update: not limited by the PDB.** Deployments are not limited by PDBs during rolling upgrades. The update spec controls failure handling instead (`concepts/workloads/pods/disruptions.md:133-136`). With `maxUnavailable: 2`, the Deployment only keeps at least `replicas − 2` = 4 Pods available (`concepts/workloads/controllers/deployment.md:1189-1199`).
- **Recommendation [C]:**
  - Rolling update: `maxUnavailable: 0`, `maxSurge: 1`. `maxUnavailable` may be 0 only if `maxSurge` is not 0 (`deployment.md:1189-1194`). Terminating Pods are not counted as available, so expect extra Pods and extra resource use during the rollout (`deployment.md:327-332`).
  - PDB: prefer `maxUnavailable: 1`, which follows replica changes (`configure-pdb.md:170-176`), so it keeps up with HPA scaling.
  - Add `unhealthyPodEvictionPolicy: AlwaysAllow` so a misbehaving Pod cannot block a drain (`concepts/workloads/pods/disruptions.md:138-141`).
  - Never use a budget that allows zero evictions, because then a drain never completes (`configure-pdb.md:157-161`).

### 2. Zone spreading

- **Fields:**
  - `topologyKey: topology.kubernetes.io/zone` makes each zone one domain (`reference/kubernetes-api/workload-resources/pod-v1.md:209-263`).
  - With `DoNotSchedule`, `maxSkew` is the largest allowed difference between a zone's matching Pods and the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:76-93`).
  - `DoNotSchedule` (the default) leaves a Pod pending if no placement satisfies the constraint. `ScheduleAnyway` always schedules the Pod and only prefers a lower skew; that preference is weighed together with other scoring (`topology-spread-constraints.md:350-354`, `:95-126`).
- **Recommendation [C]:** `maxSkew: 1`, zone key, `DoNotSchedule`, and `minDomains: 3`. `minDomains` requires `DoNotSchedule`. If fewer eligible domains exist than `minDomains`, the global minimum is treated as 0, so at most `maxSkew` Pods go into each remaining zone (`topology-spread-constraints.md:95-116`; `pod-v1.md:209-263`).
- **When a zone is lost:** replacement Pods may stay Pending under this configuration. That is a deliberate trade-off between capacity and balance.
- **[N]:**
  - The constraints are not guaranteed to stay satisfied after Pods are removed. A scale-down can leave the spread unbalanced.
  - The scheduler learns zones only from existing nodes, so a node group scaled to zero is invisible to it (`topology-spread-constraints.md:605-623`).
  - The default cluster constraints are only `ScheduleAnyway` with zone `maxSkew: 5` (`topology-spread-constraints.md:532-547`), so explicit constraints are needed.

### 3. Probes for slow startup

- **Startup probe [C]:** set `failureThreshold × periodSeconds` to cover the worst-case startup time. For example, 30 × 10 s gives 300 s. If the probe never succeeds, the container is killed after that time and restarted according to its restart policy (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **Order [G]:** all other probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:474-500`). Their `initialDelaySeconds` delays also start only after that success (`configure-liveness-readiness-startup-probes.md:398-402`).
- **When traffic stops:** when the readiness probe fails, the Pod's IP is removed from the Service endpoints. No restart happens.
- **When a container restarts:** when the liveness probe fails, the kubelet kills the container (`pod-lifecycle.md:474-500`).
- **Probe design [C]:** use a cheap endpoint, with a higher `failureThreshold` for liveness than for readiness (`configure-liveness-readiness-startup-probes.md:1-41`).
- **Database dependency:** a badly designed liveness probe can cause cascading restarts under load (`configure-liveness-readiness-startup-probes.md:43-48`). Do not make liveness depend on the database.

### 4. Termination and the 30-second grace period

- **Sequence:**
  1. The `preStop` hook runs first. The grace-period countdown starts **before** the hook runs (`pod-v1.md:1688-1713`).
  2. If `preStop` is still running when the grace period ends, the kubelet grants a one-off extension of 2 s. After `preStop`, the main process in each container receives SIGTERM (`pod-lifecycle.md:590-611`).
  3. At the same time, the endpoints become `terminating` with `ready=false`, so load balancers stop sending regular traffic to them. `serving` shows whether the Pod can still drain connections (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:86-124`).
  4. When the grace period expires, the runtime sends SIGKILL (`pod-lifecycle.md:636-645`).
- **Is 30 s guaranteed to finish requests? No.** 30 s is only the default. If `preStop` needs more time, `terminationGracePeriodSeconds` must be raised (`pod-lifecycle.md:590-601`).
- **Recommendation [C]:** set the grace period to at least the `preStop` time plus the longest request duration plus a margin.
- **[N]:** the real request duration must be measured from the application.

### 5. Resources

- **Requests:** a container may use more than its request when the node has spare resources.
- **CPU limits:** enforced by throttling, so a CPU limit is a hard cap.
- **Memory limits:** enforced reactively by the OOM killer, and only under memory pressure. Over the limit, a container *may* be killed (`concepts/configuration/manage-resources-containers.md:27-53`).
- **Limit without request:** the limit is copied and used as the request (`manage-resources-containers.md:62-66`).
- **CPU limits and autoscaling:** CPU limits can have unintended effects on autoscaling. A memory limit above the request exposes the node to OOM issues (`concepts/security/security-checklist.md:142-152`).
- **Missing CPU requests and HPA:** if any container lacks a CPU request, the Pod's CPU utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **Recommendation [C]:** set CPU requests on **every** container. Set memory request = limit. Treat any CPU limit as a deliberate, tested choice.

### 6. HPA behaviour

- **Utilization basis:** utilization is calculated against requests. Metrics come from `metrics.k8s.io`, which is usually provided by Metrics Server, deployed separately [P] (`horizontal-pod-autoscale.md:89-121`).
- **Missing metrics:** for a scale-down they count as 100% of target, and for a scale-up as 0%.
- **Not-yet-ready Pods:** on a scale-up they count as 0%. The timing settings are a 30 s initial-readiness delay and a 5 min CPU initialization period.
- **Effect on the raw ratio:** after these adjustments the ratio is recalculated. If it reverses direction or falls within tolerance, nothing happens. The HPA status still shows the original average (`horizontal-pod-autoscale.md:167-202`).
- **Defaults:**
  - Scale-down stabilization is 300 s, and the highest recommendation in that window wins.
  - Scale-up has no stabilization window, with limits of 100% or 4 Pods per 15 s (`horizontal-pod-autoscale.md:455-486`; `reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:90-170`).
- **Interaction with slow startup:** slow startup delays when new capacity counts, so scaling will trail the raw ratio.

### 7. Least-privilege networking

- **Prerequisite [P]:** the CNI plugin must support NetworkPolicy. Otherwise the policies have no effect (`concepts/services-networking/network-policies.md:45-49`; `concepts/security/multi-tenancy.md:226-230`).
- **Isolation:**
  - Pods start non-isolated in both directions.
  - A policy whose `policyTypes` includes Ingress or Egress isolates the selected Pods in that direction.
  - Allowed connections are the union of all applicable policies, and reply traffic is allowed implicitly.
  - Both ends of a connection must allow it: egress on the source and ingress on the destination (`network-policies.md:51-81`).
  - The Pod's own node can always reach it when ingress is isolated (`network-policies.md:68-72`).
- **Plan [C]:**
  1. Default-deny ingress and egress for the namespace (`network-policies.md:214-262`).
  2. Allow DNS, which the docs recommend alongside default deny (`multi-tenancy.md:208-225`).
  3. Allow ingress from the ingress/front-end source to the API port.
  4. Allow egress from the API to the database.
  5. Allow matching ingress at the database.

### 8. Secrets

- **base64 is not protection.** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them.
- **Creating Pods matters.** Anyone allowed to create Pods in a namespace (including indirectly, through Deployments) can read every Secret in that namespace.
- **Required steps:** encryption at rest, least-privilege RBAC, Secret access restricted to specific containers, and an external secret store as an option (`concepts/configuration/secret.md:35-53`).
- **RBAC detail:** the built-in `edit` role can access Secrets and run Pods as any ServiceAccount. The `view` role excludes Secrets to prevent privilege escalation (`reference/access-authn-authz/rbac.md:667-686`).
- **Decision:** remove plaintext/base64 Secrets from Git.
- **[N]:** these docs do not choose a Git-side encryption tool.

### 9. Storage reclaim policy

- **StorageClass default:** `reclaimPolicy` defaults to `Delete`. Dynamically provisioned PVs take the class's policy when they are created (`concepts/storage/storage-classes.md:126-135`; `reference/kubernetes-api/config-and-storage-resources/storage-class-v1.md:83-99`).
- **Changing the StorageClass later:** the docs say that otherwise "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`). *Inference:* changing the StorageClass does not change existing PVs, so patch each PV.
- **Retain:** after the PVC is deleted, the PV becomes Released. Cleanup and deletion of the storage asset are manual (`persistent-volumes.md:185-199`).
- **Delete:** deletes both the PV and the external storage asset (`persistent-volumes.md:201-210`).
- **PVC deletion versus StatefulSet deletion/scaling:**
  - Deleting a PVC triggers the reclaim policy.
  - StatefulSet PVCs are retained by default when the StatefulSet is deleted or scaled down.
  - `persistentVolumeClaimRetentionPolicy` with `Delete` changes this. It applies only to StatefulSet deletion or scale-down, not to node-failure replacement (`concepts/workloads/controllers/statefulset.md:387-436`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-140`).
- **Decision:** use Retain for the database's storage.

### 10. Prioritized rollout and validation checklist

1. **Secrets:** enable encryption at rest, apply least-privilege RBAC (including who can create Pods), and remove Secrets from Git (Q8).
2. **Storage:** set Retain on the StorageClass, patch existing PVs, and check the StatefulSet retention policy (Q9).
3. **Networking:** confirm the CNI enforces NetworkPolicy, then apply default-deny plus allows for DNS, ingress and the database (Q7).
4. **Resources:** set CPU and memory requests on every container, memory limit = request, and use CPU limits only after testing (Q5).
5. **Probes:** a startup probe sized to the worst-case startup, separate readiness and liveness endpoints, and liveness that does not depend on the database (Q3).
6. **Termination:** a `preStop` delay and a grace period of at least `preStop` + the longest request + a margin (Q4).
7. **Rollout and PDB:** `maxUnavailable: 0` / `maxSurge: 1`, PDB `maxUnavailable: 1`, and `AlwaysAllow` (Q1).
8. **Zone spreading:** `maxSkew: 1`, `DoNotSchedule`, `minDomains: 3` (Q2).
9. **HPA:** confirm Metrics Server is installed and decide whether the default scale-down behaviour is acceptable (Q6).
10. **Validate with:** a drain test, a rollout under load, a zone-outage drill, an HPA load test, and a NetworkPolicy deny test.

**Limits that still need application or cluster validation (not guaranteed by these docs):**

- **Node or zone failure:** the PDB does not protect against involuntary loss (`configure-pdb.md:148-155`). Spare capacity in the surviving zones is a cluster question.
- **Request completion:** whether the longest requests finish within the grace period depends on the application (`pod-lifecycle.md:590-601`).
- **Startup time:** the worst-case startup must be measured (`configure-liveness-readiness-startup-probes.md:311-318`).
- **NetworkPolicy enforcement:** depends on the CNI plugin (`network-policies.md:45-49`).
- **Node autoscaler and zones:** whether the node autoscaler knows about all zones (`topology-spread-constraints.md:613-623`).
- **Database behaviour:** connection limits and failover are not covered by these documents [N].