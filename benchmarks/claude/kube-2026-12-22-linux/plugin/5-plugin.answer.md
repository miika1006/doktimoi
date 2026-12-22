I have the evidence I need and am now writing the memo.

# Decision memo: production review of the API Deployment (Kubernetes v1.32 docs)

**Verdict:** Not approved as proposed. Five parts conflict with what the docs say or depend on things they don't promise: the PDB versus rollout settings, the 30 s grace period, default-allow networking, base64 Secrets in Git, and the default `Delete` reclaim policy. Each answer below is tagged **[Guarantee]** (documented behaviour), **[Config]** (a choice we make), **[Prereq]** (must be true in the cluster) or **[Not established]** (the docs don't say). All paths are relative to `docs/`.

---

### 1. PDB `minAvailable: 5`
- **Node failure [Guarantee]:** a PDB does not protect against this. Node failures are involuntary disruptions (`concepts/workloads/pods/disruptions.md:21-37`). PDBs "cannot" prevent them, though they "do count against the budget" (`disruptions.md:131-132`).
- **Node drain [Guarantee]:** a drain uses evictions. An eviction is allowed only if at least 5 Pods stay available afterward (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:70-72`). With 6 replicas, that means one eviction at a time (`disruptions.md:120-122`). If one Pod is already unhealthy, the default policy waits for it to become healthy, so the drain can stall. The docs recommend the `AlwaysAllow` unhealthy-pod eviction policy (`disruptions.md:138-141`). A budget that allows zero evictions blocks drains forever (`tasks/run-application/configure-pdb.md:157-161`).
- **Rolling update [Guarantee]:** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:134-137`). With `maxUnavailable: 2`, availability can drop to 4, below the PDB.
- **[Prereq]:** confirm that the platform respects PDBs (`configure-pdb.md:20-28`).
- **Recommendation [Config]:** use `maxUnavailable: 0` with `maxSurge: 1`. This is allowed because both values can't be 0 at once, and surge counts are rounded up (`concepts/workloads/controllers/deployment.md:1189-1207`). Also set `unhealthyPodEvictionPolicy: AlwaysAllow`.

### 2. Zone spreading
- **[Config]** Use `topologyKey: topology.kubernetes.io/zone` (or whatever zone label the nodes actually carry). Nodes without the key are skipped (`concepts/scheduling-eviction/topology-spread-constraints.md:118-123`, `:296-299`). Use `maxSkew: 1`, which gives 2/2/2 across three zones.
- **`DoNotSchedule` (the default)** caps the skew against the global minimum. A Pod that would break the cap stays Pending (`topology-spread-constraints.md:82-93`, `:126-128`, `:296-299`).
- **`ScheduleAnyway`** only ranks nodes by how much they reduce skew (`:90-91`, `:128`).
- **`minDomains`** works only with `DoNotSchedule`. If fewer eligible domains exist than `minDomains`, the global minimum is treated as 0 (`:95-117`).
- **When a zone is unavailable:**
  - **[Guarantee]** Domains are discovered only from existing nodes. A zone with zero nodes is not considered (`:614-620`).
  - **[Guarantee]** The constraints are not re-checked when Pods are removed (`:607-611`).
  - **[Not established]** Whether replacement Pods fit in the remaining zones. Test this: with `DoNotSchedule` plus `minDomains: 3`, replacements may stay Pending. With `ScheduleAnyway`, they will pack into the surviving zones.

### 3. Probes
- **[Config]** Add a `startupProbe` whose `failureThreshold × periodSeconds` covers the worst-case startup time. The docs' example is 30×10 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-340`).
- **[Guarantee]** Liveness and readiness probes are disabled until the startup probe succeeds. If the startup probe fails, the container is killed and its restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:493-498`).
- **[Guarantee]** Traffic stops when the readiness probe fails: the Pod IP is removed from Service endpoints. Readiness starts as `Failure` before its initial delay (`pod-lifecycle.md:486-491`).
- **[Guarantee]** A container restarts only when the liveness probe (or startup probe) fails (`pod-lifecycle.md:480-484`).
- Use readiness and liveness together (`configure-liveness-readiness-startup-probes.md:383-388`). Keep liveness checks shallow. Checking database health inside a liveness probe is my inference of a risk, not something the docs state.

### 4. Termination
- **[Guarantee]** The Pod is marked Terminating, the grace-period clock starts, and `preStop` runs (`pod-lifecycle.md:584-594`).
- **[Guarantee]** If `preStop` overruns, the kubelet adds one extra 2 s grace period. A long `preStop` therefore requires raising `terminationGracePeriodSeconds` (`:596-601`).
- **[Guarantee]** After that, TERM is sent to process 1 in each container, in arbitrary order (`:603-610`).
- **[Guarantee]** At the same time, the control plane starts removing the Pod from Service EndpointSlices. Terminating endpoints have `ready=false`, while `serving` still reflects actual readiness (`:612-633`; `concepts/services-networking/endpoint-slices.md:102-117`).
- **[Guarantee]** When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:637-640`). Evictions honour the grace period (`disruptions.md:143-145`).
- **Is 30 s enough? Not guaranteed.** 30 s is only the default (`pod-lifecycle.md:594`), and `preStop` time counts against it. Set it from the measured p99 request duration plus the `preStop` delay. The app must handle SIGTERM by finishing in-flight requests.

### 5. Resources
- **[Guarantee]** CPU limits are enforced by throttling, which is a hard limit. Memory limits are enforced reactively by OOM kills under memory pressure (`concepts/configuration/manage-resources-containers.md:43-54`).
- **[Guarantee]** Scheduling uses the sum of requests (`manage-resources-containers.md:232-241`; `tasks/configure-pod-container/assign-cpu-resource.md:153-159`).
- **[Guarantee]** If any container lacks a CPU request, the Pod's CPU utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **[Config]** Set CPU requests on every container, including sidecars, and set memory limits. Choose CPU limits knowingly: throttling slows long requests.

### 6. HPA behaviour
- **[Guarantee]** Pods with missing metrics, or not-yet-ready Pods (for CPU), are set aside. Pods being deleted are ignored, and failed Pods are discarded (`horizontal-pod-autoscale.md:154-165`).
- **[Guarantee]** The "not-yet-ready" judgement uses a 30 s initial-readiness delay and a 5 min CPU-initialization period (`:167-178`).
- **[Guarantee]** Missing Pods are counted conservatively: as 100% on scale-down and 0% on scale-up. Not-yet-ready Pods count as 0% on scale-up. If the recomputed ratio reverses direction or falls within tolerance (0.1 by default), nothing happens (`:144-147`, `:179-197`).
- **[Guarantee]** The status reports the original utilization (`:199-202`).
- **[Guarantee]** By default, scale-down uses a 300 s stabilization window. Scale-up has no window and may add up to 100% or 4 Pods every 15 s (`:461-486`).
- So with slow startup, scale-ups are damped and lag behind load.
- **[Prereq]** The Metrics Server must be deployed separately (`:112-116`).
- **[Config]** Set HPA `minReplicas ≥ 6`. Otherwise the HPA can scale below the PDB's intent. This is an inference: the PDB uses `.spec.replicas` as the intended count (`disruptions.md:127-129`).

### 7. Network policy
- **[Prereq]** Policies need a network plugin that supports NetworkPolicy. Without one, a policy "will have no effect" (`concepts/services-networking/network-policies.md:47-49`).
- **[Guarantee]** Pods are non-isolated by default. A Pod becomes isolated for a direction once any policy selecting it lists that direction in `policyTypes`. Reply traffic is allowed implicitly. Policies are additive (a union) and never conflict (`:53-77`).
- **[Guarantee]** A connection is allowed only if both the source Pod's egress and the destination Pod's ingress allow it (`:79-81`). Isolated ingress still allows traffic from the Pod's own node (`:70-72`).
- **[Config]** Start with a namespace default-deny for both directions (`:256-262`). Then allow:
  - ingress to the API from the ingress or client Pods,
  - egress from the API to the database (and ingress on the database side),
  - egress to cluster DNS.
- **DNS:** I found no DNS-specific guidance in these docs. Allowing DNS egress is my inference: once egress is isolated, everything not listed is denied (`:59-65`).
- **[Not established]** Behaviour for ICMP and other non-TCP/UDP/SCTP protocols, and how `ipBlock` interacts with NAT, both vary by plugin (`:192-199`, `:266-279`).

### 8. Secrets
- **[Guarantee]** base64 is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Committing base64 Secrets to Git is effectively committing plaintext.
- **[Guarantee]** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them (`secret.md:35-37`).
- **[Config]** The required steps are encryption at rest, least-privilege RBAC, restricting Secrets to specific containers, and considering external stores (`secret.md:42-48`).
- **[Guarantee]** Encryption applies on write, so existing Secrets must be rewritten (`tasks/administer-cluster/encrypt-data.md:139-143`; `tasks/administer-cluster/kms-provider.md:341-344`). The `identity` fallback still lets the API server read unencrypted data (`encrypt-data.md:426-443`). Etcd backups need encryption as well (`tasks/administer-cluster/securing-a-cluster.md:253-262`).
- **[Guarantee]** Permission to create Pods or Deployments implicitly grants read access to every Secret in the namespace and to every service account's permissions (`secret.md:37-40`; `concepts/security/rbac-good-practices.md:102-120`).
- **[Config]** Use a dedicated namespace, tightly scoped workload-creation rights, and Pod Security Baseline or Restricted.

### 9. Storage reclaim policy
- **[Guarantee]** Dynamically provisioned PVs take the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`; `reference/kubernetes-api/config-and-storage-resources/storage-class-v1.md:95-97`).
- **[Guarantee]** If the class doesn't match expectations, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). My inference: changing the StorageClass does not update existing PVs, so they must be patched one by one. The docs only link to the change-policy task, which I couldn't access.
- **Delete [Guarantee]:** deletes both the PV and the backing storage asset (`persistent-volumes.md:203-206`).
- **Retain [Guarantee]:** after the PVC is deleted, the PV becomes "released" and its data stays. Cleanup and deleting the asset are manual (`persistent-volumes.md:187-199`).
- **PVC deletion versus StatefulSet deletion or scaling:** these are separate. `persistentVolumeClaimRetentionPolicy` defaults to `Retain` for both `whenDeleted` and `whenScaled`. It applies only to StatefulSet deletion or scale-down, not to Pod replacement after a node failure (`concepts/workloads/controllers/statefulset.md:391-422`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-145`). Deleting a PVC is what triggers the PV's reclaim policy.
- **[Config]** Use `Retain` for database volumes.

### 10. Prioritized rollout checklist
1. Remove the Secrets from Git and rotate them. Enable encryption at rest and rewrite existing Secrets. Apply least-privilege RBAC and limit who can create Pods (Q8).
2. Patch the existing database PVs to `Retain` and set the StorageClass to `Retain`. Verify on each PV (Q9).
3. Set `maxUnavailable: 0`, `maxSurge: 1`, PDB `minAvailable: 5` with `AlwaysAllow`, and HPA `minReplicas: 6`. Confirm the platform honours PDBs (Q1, Q6).
4. Add startup, readiness and liveness probes, and size the startup budget from measured cold starts (Q3).
5. Add a `preStop` hook and SIGTERM handling, and set the grace period above p99 request time plus the `preStop` delay (Q4).
6. Set CPU requests on all containers and add memory limits. Verify that the Metrics Server is running (Q5, Q6).
7. Add the zone spread constraint and test it with one zone drained (Q2).
8. Confirm the CNI supports NetworkPolicy. Apply default-deny, then the allow rules including DNS, and test from both ends of each connection (Q7).

**Limits that still need validation (not guaranteed by these docs):**
- Whether in-flight long requests finish within the grace period. This depends on the app (`pod-lifecycle.md:594-601`).
- Whether five replicas survive a zone or node failure. PDBs can't prevent involuntary disruptions, and capacity in the remaining zones isn't promised (`disruptions.md:131-132`; `topology-spread-constraints.md:607-620`).
- Whether the CNI actually enforces policy, including non-TCP traffic and NAT/`ipBlock` behaviour (`network-policies.md:47-49`, `:192-199`, `:266-279`).
- Whether HPA reacts fast enough given slow startup and the damping rules (`horizontal-pod-autoscale.md:167-197`).
- Database connection limits as replicas scale up to the HPA maximum. The docs don't cover this.