# Decision memo: six-replica API on Kubernetes v1.32

**Verdict: the design is not ready for production as proposed.** The worst problems are Secrets committed to Git, a rollout setting that lets availability drop below the PDB's target, no isolation from default-allow networking, and no confirmed CPU requests for the autoscaler. Each claim below cites a path under `docs/` and is labelled **[G]** for something the docs guarantee, **[C]** for a configuration choice, **[P]** for a prerequisite, or **[N]** for something the docs do not establish. Anything marked *inference* is my reasoning, not a quoted statement.

---

### 1. The PDB (`minAvailable: 5`)
- **Node failure: no guarantee.** **[G]** A budget "does not truly guarantee" that the pods stay up. A node can fail while the collection is already at its minimum, and the budget "can only protect against voluntary evictions" (`tasks/run-application/configure-pdb.md:148-155`). Involuntary disruptions "cannot be prevented by PDBs" but they do count against the budget (`concepts/workloads/pods/disruptions.md:130-131`).
- **Node drain: protected.** **[G]** Draining a node is a voluntary disruption (`concepts/workloads/pods/disruptions.md:50`), so evictions respect the budget and honour `terminationGracePeriodSeconds` (`disruptions.md:143-145`). **[C]** If `minAvailable` equals the replica count, "the drain never completes" (`configure-pdb.md:157-161`). *Inference:* if the HPA ever runs only 5 replicas, `minAvailable: 5` would block every drain. The docs recommend `maxUnavailable` in the PDB because it "automatically responds to changes in the number of replicas" (`configure-pdb.md:174-176`). They also recommend the `AlwaysAllow` unhealthy-pod eviction policy (`disruptions.md:138-141`).
- **Rolling update: not protected.** **[G]** Deployments "are not limited by PDBs when doing rolling upgrades." Failure handling during an update is set in the workload's own spec (`disruptions.md:133-136`). Available replicas must stay between `replicas − maxUnavailable` and `replicas + maxSurge` (`concepts/workloads/controllers/deployment.md:327-332`). So `maxUnavailable: 2` permits 4 available Pods, which contradicts the goal of 5.
- **Recommendation [C]:** `maxUnavailable: 0` (or 1) with `maxSurge: 1–2` (`deployment.md:1185-1187`). A PDB with `maxUnavailable: 1` matches that. Plan for extra capacity: terminating Pods are not counted, so resource use can exceed `replicas + maxSurge` until their grace period ends (`deployment.md:327-332`).

### 2. Spreading across zones
- **[C]** Set `topologyKey: topology.kubernetes.io/zone` and `maxSkew: 1`.
  - With `DoNotSchedule`, `maxSkew` is the largest allowed difference from the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:78-93`).
  - With `ScheduleAnyway`, the scheduler only *prefers* placements that reduce skew. That preference is weighed together with other scheduling priorities (`topology-spread-constraints.md:347-354`).
  - You can combine a zone constraint with a node constraint (`topology-spread-constraints.md:380-383`).
- **Zone unavailable [N]:** The pages I retrieved don't describe what happens during a zone outage.
  - What they do say: `minDomains` sets a minimum number of *eligible* domains (`topology-spread-constraints.md:95-97`). If fewer domains than `minDomains` exist, the global minimum is treated as 0, which can make Pods unschedulable (`reference/kubernetes-api/workload-resources/pod-v1.md:251`). `nodeTaintsPolicy` controls whether tainted nodes count toward the skew (`topology-spread-constraints.md:179-183`).
  - *Inference:* `DoNotSchedule` can leave replacement Pods Pending while a zone is lost, and `ScheduleAnyway` can pile them into the surviving zones.
  - This must be tested with a zone-failure drill.

### 3. Probes for slow startup
- **[G]** If a startup probe is defined, all other probes are disabled until it succeeds. If the startup probe fails, the container is killed and its restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:476-500`).
- **[C]** Make `failureThreshold × periodSeconds` cover the worst-case startup. For example, 30 × 10 gives 300 s; if startup never succeeds, the container is killed after 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **When traffic stops:** when readiness fails, the Pod's IP is removed from the Service endpoints (`pod-lifecycle.md:487-491`). A Pod is also not ready when its Node is not Ready (`configure-liveness-readiness-startup-probes.md:23-29`).
- **When the container restarts:** only when the liveness or startup probe fails.
- **[C]** Use the same cheap endpoint for liveness and readiness, but give liveness a higher `failureThreshold`. The Pod then goes NotReady well before it is hard-killed (`configure-liveness-readiness-startup-probes.md:19-21`).

### 4. Termination order
1. The Pod is marked terminating. If a `preStop` hook exists, it runs. The default grace period is 30 s, and a hook still running when the grace period expires gets one 2-second extension (`pod-lifecycle.md:584-600`).
2. TERM is sent to PID 1 in each container, in arbitrary order (`pod-lifecycle.md:602-610`).
3. When the grace period expires, KILL is sent to any remaining processes (`pod-lifecycle.md:561-582`).
4. At the same time, the control plane marks the Pod's endpoints as terminating with `ready: false`. Draining traffic can use the `serving` condition (`pod-lifecycle.md:612-634`).

**30 s is not guaranteed to be enough [N].** The docs say only that if `preStop` needs longer, "you must modify `terminationGracePeriodSeconds`" (`pod-lifecycle.md:597-600`). Set it from the measured p99 request duration plus the `preStop` time.

### 5. Resources
- **[G]** CPU limits are enforced by throttling: a hard limit. Memory limits are enforced by OOM kills. That enforcement is *reactive*, so a container can exceed its memory limit before it is killed (`concepts/configuration/manage-resources-containers.md:29-56`).
- **[G]** If only a limit is set, Kubernetes copies it as the request (`manage-resources-containers.md:63-67`).
- **[G]** HPA utilization is a percentage of the request. If any container in the Pod lacks a CPU request, utilization "will not be defined" and the HPA "will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **[C]** Set explicit CPU and memory requests on **every** container, including sidecars.

### 6. HPA behaviour
- **[G]** Pods with missing metrics are set aside. They are then assumed to use 100% of the target on scale-down and 0% on scale-up (`horizontal-pod-autoscale.md:160-161`, `181-184`).
- **[G]** For CPU, Pods that are not yet ready are set aside and assumed to use 0% on scale-up (`horizontal-pod-autoscale.md:163-165`, `186-189`). "Not yet ready" is governed by two windows: `--horizontal-pod-autoscaler-initial-readiness-delay` (default 30 s) and `--horizontal-pod-autoscaler-cpu-initialization-period` (default 5 min) (`horizontal-pod-autoscale.md:167-178`).
- **[G]** Pods being deleted are ignored, and the default tolerance is 0.1 (`horizontal-pod-autoscale.md:144-159`).
- **[G]** If the recomputed ratio reverses direction or falls within the tolerance, the HPA does nothing. The status still reports the *original* utilization (`horizontal-pod-autoscale.md:191-202`).
- **[G]** Default scale-down stabilization is 300 s. Scale-up has no stabilization window and is capped at 4 Pods or 100% per 15 s (`horizontal-pod-autoscale.md:457-486`).
- So the actual scaling can differ from the raw ratio.
- **[P]** The Metrics Server must be deployed separately (`horizontal-pod-autoscale.md:113-118`).

### 7. Least-privilege networking
- **[P]** NetworkPolicy is enforced by the network plugin. Without one, policies "will have no effect" (`concepts/services-networking/network-policies.md:47-49`).
- **[G]** Pods are non-isolated by default. A policy whose `policyTypes` includes Ingress or Egress isolates that direction. Policies are additive (a union), and both the source's egress and the destination's ingress must allow a connection (`network-policies.md:53-81`).
- **[C]** Add namespace-wide default-deny policies (`network-policies.md:236-242`), then allow:
  - ingress to the API from the ingress or load-balancer path;
  - egress from the API to the database port;
  - ingress on the database side.
- **DNS [N]:** No retrieved page gives a DNS rule. *Inference from `network-policies.md:59-65`:* once egress is isolated, DNS must be allowed explicitly or name lookups will fail.
- **Other caveats:**
  - Only TCP, UDP and SCTP are covered; SCTP needs plugin support (`network-policies.md:266-279`).
  - When a policy takes effect is not visible through the API (`network-policies.md:380-381`).
  - Effects on existing connections depend on the implementation (`network-policies.md:466-472`).
  - Whether `ipBlock` is evaluated before or after IP rewriting is undefined (`network-policies.md:192-199`).

### 8. Secrets
- **Base64 is not protection [G].** Base64 is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default, and anyone who can create a Pod or a Deployment in the namespace can read any Secret there (`secret.md:35-41`).
- **Required steps:**
  - Enable encryption at rest **[P]** (`secret.md:43-48`; `tasks/administer-cluster/securing-a-cluster.md:253-265`). Only newly written or updated objects become encrypted, so verify with `etcdctl` (`tasks/administer-cluster/kms-provider.md:341-344`).
  - Apply least-privilege RBAC. `list` and `watch` reveal Secret contents just as `get` does (`concepts/security/rbac-good-practices.md:95-98`).
  - Workload-creation rights implicitly grant access to Secrets, PersistentVolumes and every ServiceAccount in the namespace. Enforce the Baseline or Restricted Pod Security Standard (`rbac-good-practices.md:100-116`).
  - Privileged containers can read every Secret used on their node (`secret.md:669-674`).
  - Remove the Secrets from Git and use an external secret store (`secret.md:48`).

### 9. Storage reclaim policy
- **[G]** Dynamically provisioned PVs take their reclaim policy from the StorageClass, which defaults to `Delete`. Manually created PVs keep whatever policy they were given (`concepts/storage/storage-classes.md:128-135`).
- **[G]** If the policy needs to change after a PV exists, the PV "must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). *Inference:* changing the StorageClass does not update existing PVs.
- **Retain vs Delete [G]:**
  - `Retain`: deleting the PVC leaves the PV "released", and an administrator must clean up the data and delete the storage asset manually (`persistent-volumes.md:187-199`).
  - `Delete`: removes both the PV and the external storage asset (`persistent-volumes.md:203-206`).
- **StatefulSet vs PVC deletion [G]:** Deleting or scaling down a StatefulSet does *not* delete its volumes (`concepts/workloads/controllers/statefulset.md:49-55`). The `persistentVolumeClaimRetentionPolicy` fields `whenDeleted` and `whenScaled` both default to `Retain` (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-143`). Using the field requires the `StatefulSetAutoDeletePVC` feature gate **[P]** (`statefulset.md:391-394`). Deleting a PVC is what triggers the PV's reclaim policy.
- **[C]** Use a `Retain` StorageClass for database data, and patch existing PVs.

### 10. Prioritized checklist
1. Remove Secrets from Git, rotate them, enable and verify encryption at rest, and tighten RBAC and Pod Security (§8).
2. Set CPU and memory requests on every container, and confirm the Metrics Server is running (§5, §6).
3. Change the Deployment to `maxUnavailable: 0`, `maxSurge: 1–2`, and the PDB to `maxUnavailable: 1` with `AlwaysAllow` (§1).
4. Add startup, readiness and liveness probes sized to the measured startup time (§3).
5. Add a `preStop` hook and derive the grace period from p99 request duration (§4).
6. Add zone spread constraints and decide between `DoNotSchedule` and `ScheduleAnyway` (§2).
7. Apply default-deny plus explicit allow policies, including DNS, after confirming the CNI enforces NetworkPolicy (§7).
8. Patch the reclaim policy on existing database PVs to `Retain` (§9).

**Limits the docs do not settle**, which need application or cluster testing:
- **(a)** Whether 30 s, or any chosen grace period, drains the longest real requests (`pod-lifecycle.md:597-600`).
- **(b)** Zone-outage behaviour: whether the surviving zones can hold 6+ replicas plus surge, and whether `DoNotSchedule` leaves Pods Pending.
- **(c)** That the cluster's CNI actually enforces the policies, how quickly, and what happens to existing connections (`network-policies.md:380-381`, `466-472`).
- **(d)** That the HPA's initialization windows match the real startup time (`horizontal-pod-autoscale.md:167-178`).
- **(e)** Database connection limits and data consistency during scaling and rollouts. These sources don't address them.
- **(f)** That PDB-protected drains actually complete during real node maintenance.