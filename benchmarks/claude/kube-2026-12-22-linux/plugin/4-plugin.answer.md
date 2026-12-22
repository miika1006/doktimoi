# Decision memo: production API on Kubernetes v1.32

**Verdict:** Do not approve the design as proposed. The rollout settings conflict with the disruption budget, 30 seconds is not shown to be enough for long requests, and the security settings (default-allow networking, base64 Secrets in Git) do not provide protection. The storage defaults can delete data.

In this memo, "guarantee" means the docs state the behaviour outright. "Config" means a choice the team makes. "Prereq" means something that must already be in place. "Not established" means the docs do not answer it, and any reasoning of mine there is marked *(inference)*. All paths are relative to `docs/`.

---

### 1. Does the PDB guarantee five available replicas?

No, in two of the three cases.

- **Node failure.** This is an involuntary disruption (`concepts/workloads/pods/disruptions.md:26-34`). The docs say these disruptions "cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:130-131`). No guarantee.
- **Node drain.** This is the only case where the PDB actually applies. `kubectl drain` uses the Eviction API. That API may reject a request, and the tool then retries until a timeout (`disruptions.md:107-116`). With six intended replicas and `minAvailable: 5`, the API allows one eviction at a time (example of the same logic at `disruptions.md:118-121`). Prereq: the operator must use eviction. Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:62-65`).
- **Deployment rolling update.** Deployments "are not limited by PDBs when doing rolling upgrades", although those Pods still count against the budget (`disruptions.md:133-136`). With `maxUnavailable: 2`, the Deployment can drop to four available Pods. The old ReplicaSet can be scaled down right away by that amount (`concepts/workloads/controllers/deployment.md:1191-1201`). That breaks the intent of minAvailable: 5.
- **Recommendation (config).** Use `maxUnavailable: 0` with `maxSurge: 1`. Both cannot be 0 at the same time (`deployment.md:1193-1196, 1205-1207`). Surge Pods need spare capacity, which must be validated.

### 2. Spreading replicas across zones

- **topologyKey:** use the zone label so the spread is per zone (changing it to a node label spreads per node instead, `concepts/scheduling-eviction/topology-spread-constraints.md:347-349`).
- **maxSkew: 1** with `DoNotSchedule` is a hard limit. It caps how far any zone can exceed the global minimum (`topology-spread-constraints.md:83-91`). This gives 2/2/2 across three zones.
- **ScheduleAnyway** is only a preference. It is balanced against other scoring factors, and the Pod is always schedulable (`topology-spread-constraints.md:92-93, 350-354`).
- **When a zone is unavailable:** losing it is involuntary, so two Pods are lost and the PDB cannot prevent it (Q1). Known limitations (`topology-spread-constraints.md:607-623`):
  - Constraints are not re-enforced after Pods are removed.
  - Zones are discovered only from nodes that currently exist, so a node group scaled to zero is invisible to the scheduler.
- *(inference)* With `DoNotSchedule`, replacement Pods may stay Pending instead of piling into the two surviving zones. The team must choose between strict balance and keeping six replicas.
- Cluster-level default constraints apply only if the Pod defines none (`topology-spread-constraints.md:503-507`).

### 3. Probes for slow startup

- **Startup probe.** Add one using the same check, with `failureThreshold × periodSeconds` covering the worst-case startup time. In the docs' example, 30 × 10 s gives 300 s; if the probe never succeeds, the container is killed and handled by `restartPolicy` (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **When the other probes begin.** Liveness and readiness probes do not start until the startup probe succeeds (`configure-liveness-readiness-startup-probes.md:31-35, 398-402`).
- **When traffic stops.** A failing readiness probe removes the Pod's IP from the endpoints of every matching Service. Readiness starts as Failure until the initial delay passes (`concepts/workloads/pods/pod-lifecycle.md:485-490`).
- **When a container restarts.** A failing liveness probe makes the kubelet kill the container, subject to restart policy (`pod-lifecycle.md:479-483`).
- **Config.** Give liveness a higher failureThreshold than readiness, so a Pod is marked not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`). Liveness checks should not depend on the database, because a bad liveness probe can cause cascading restarts under load (`configure-liveness-readiness-startup-probes.md:43-48`). The database point is my *(inference)*.

### 4. Termination order

1. **Grace-period clock starts.** The Pod is marked Terminating and the deadline is recorded (`pod-lifecycle.md:578-584`).
2. **preStop runs** if defined. The default grace period is 30 s. If preStop is still running when time runs out, there is a single 2 s extension. If preStop needs longer, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:586-601`).
3. **SIGTERM is sent.** It goes to PID 1 of each container, in arbitrary order (`pod-lifecycle.md:603-609`). The runtime may send the image's STOPSIGNAL instead (`pod-lifecycle.md:572`).
4. **Endpoints change at the same time.** The control plane evaluates removing the Pod from EndpointSlices while shutdown starts. The terminating endpoint stays listed with `ready=false`, so load balancers stop sending regular traffic, and `serving` shows whether it can still drain (`pod-lifecycle.md:611-628`, `concepts/services-networking/endpoint-slices.md:104-108`).
5. **SIGKILL** is sent to anything still running when the grace period expires (`pod-lifecycle.md:636-640`).

**Is 30 s guaranteed to finish requests?** No. The time is shared by preStop and the app's own shutdown, and the docs give no bound on request length. Set the grace period above preStop time plus the longest request.

### 5. Resources

- **Requests are not a cap.** A container may use more than its request if the node has room (`concepts/configuration/manage-resources-containers.md:29-34`).
- **CPU limits** are a hard limit, enforced by throttling (`manage-resources-containers.md:43-46`).
- **Memory limits** are enforced reactively by OOM kills, only when the kernel detects memory pressure (`manage-resources-containers.md:48-54`).
- **Effect on HPA.** Utilization is usage divided by request (`tasks/run-application/horizontal-pod-autoscale.md:271-274`). If any container lacks a CPU request, utilization is undefined and the HPA takes no action for that metric (`horizontal-pod-autoscale.md:99-102`). Every container, including sidecars, needs a CPU request.

### 6. HPA behaviour

- **Missing metrics.** Pods without metrics are set aside. The average is then recomputed assuming they use 100% of target for a scale-down and 0% for a scale-up (`horizontal-pod-autoscale.md:159-160, 183-186`).
- **Not-yet-ready Pods.** For CPU, Pods that are not yet ready, or whose last metric predates readiness, are set aside. The defaults are a 30 s initial-readiness delay and a 5 min CPU-initialization period (`horizontal-pod-autoscale.md:163-178`). On a scale-up they are assumed to be at 0% (`horizontal-pod-autoscale.md:188-191`).
- **Why scaling differs from the raw ratio:**
  - A ratio within the 0.1 tolerance causes no action (`horizontal-pod-autoscale.md:141-147`).
  - If the corrected ratio reverses direction, there is no action (`horizontal-pod-autoscale.md:193-197`).
  - The status shows the original, uncorrected utilization (`horizontal-pod-autoscale.md:199-202`).
  - Scale-down uses a 300 s stabilization window. Scale-up has no window, but is limited to the larger of 100% or 4 Pods per 15 s (`horizontal-pod-autoscale.md:461-486`).
- *(inference)* Slow startup means new Pods add capacity late, while being counted at 0% dampens scale-up. Set `minReplicas ≥ 6` so the HPA cannot work against the PDB and zone spread.

### 7. Least-privilege networking

- **Prereq: a CNI plugin that supports NetworkPolicy.** Without one, policies "have no effect" (`concepts/services-networking/network-policies.md:47-49`).
- **Isolation per direction.** A Pod becomes isolated for egress, or ingress, only when some policy selects it with that type. Allowed rules then combine additively, and reply traffic is implicitly allowed (`network-policies.md:59-65`).
- **Both ends must allow.** The source's egress and the destination's ingress must both permit a connection (`network-policies.md:79-81`).
- **Plan:**
  1. Apply a namespace default-deny for all ingress and egress (`network-policies.md:256-262`).
  2. Allow ingress to the API only from the ingress layer.
  3. Allow egress from the API only to the database port. The database namespace's ingress policy must allow it too.
  4. Allow egress to cluster DNS. The `kube-dns` Service serves 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:160-171`). *(inference)* Egress default-deny blocks DNS unless allowed. The docs I retrieved give no DNS policy example.

### 8. Secrets

- **base64 is not protection.** It "is obscured but not secret" (`concepts/configuration/secret.md:305-307`).
- **Unencrypted by default.** Secrets are stored unencrypted in etcd by default (`secret.md:35-37`).
- **Pod creation matters.** Anyone who can create a Pod in a namespace, including indirectly through a Deployment, can read every Secret there (`secret.md:37-40`).
- **Required steps:**
  - Turn on encryption at rest (`secret.md:42-46`). A raw key in EncryptionConfig is only a moderate improvement, so prefer KMS (`tasks/administer-cluster/encrypt-data.md:355-367`). Check for the `k8s:enc:` prefix in etcd to confirm it works (`encrypt-data.md:574-577`).
  - Apply least-privilege RBAC. `list` and `watch` reveal Secret contents just as `get` does (`concepts/security/rbac-good-practices.md:95-98`).
- **Git.** Committing base64 Secrets to Git is outside these docs. Treat it as plaintext exposure.

### 9. Storage reclaim policy

- **Defaults.** Dynamically provisioned PVs take the StorageClass's `reclaimPolicy`, which defaults to **Delete** (`concepts/storage/storage-classes.md:128-133`).
- **Existing PVs.** If the class wasn't set up as needed, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). *(inference)* So changing the class does not rewrite existing PVs; patch each PV.
- **Delete vs Retain.**
  - **Delete** removes the PV and the external storage asset (`persistent-volumes.md:203-206`).
  - **Retain** keeps the PV as "released" when the PVC is deleted, and clean-up is manual (`persistent-volumes.md:187-199`).
- **PVC deletion vs StatefulSet deletion or scaling.**
  - Deleting a PVC is what triggers reclamation (`persistent-volumes.md:180-183`).
  - Deleting or scaling down a StatefulSet does not delete its volumes (`concepts/workloads/controllers/statefulset.md:52-54`). The optional `persistentVolumeClaimRetentionPolicy` changes that only on deletion or scale-down, not on node-failure replacement (`statefulset.md:389-394, 417-421`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:132,143`).
- **Recommendation.** Use Retain for database volumes.

### 10. Prioritized rollout and validation checklist

1. **Secrets:** remove Secrets from Git, enable encryption at rest (KMS), and tighten RBAC on Secrets and Pod creation (Q8).
2. **Storage:** Retain StorageClass, and patch existing PVs (Q9).
3. **Rollout:** `maxUnavailable: 0` and `maxSurge: 1`. Keep the PDB, and require drains through the Eviction API (Q1).
4. **Probes:** startup, then readiness, then liveness, sized from measured startup (Q3).
5. **Termination:** preStop plus a grace period above the longest request, verified by watching the `serving` condition during drains (Q4).
6. **Resources:** CPU requests on every container, and memory limits sized from profiling (Q5–6).
7. **Zone spread:** maxSkew 1 across zones, with a deliberate DoNotSchedule/ScheduleAnyway choice (Q2).
8. **Networking:** default-deny plus specific allows, including DNS, after confirming CNI support (Q7).

**Limits these documents do not guarantee (need validation):**

- Actual request durations and shutdown behaviour versus the grace period.
- Real startup time under load, which sets the startup probe budget.
- Spare node and zone capacity for surge Pods and zone-loss rescheduling.
- Whether the cluster's CNI enforces NetworkPolicy.
- Whether the storage provisioner supports Delete, and its zonal behaviour.
- HPA response latency, given slow startup.
- Database connection limits as replicas scale. *(not addressed by the docs)*