I found the evidence I needed and am now writing the memo.

# Decision memo: production review of the API Deployment (Kubernetes v1.32 docs only)

**Verdict:** Do not approve as proposed. Three parts conflict with the documents:
- The disruption numbers do not add up: `minAvailable: 5` with `maxUnavailable: 2`.
- Default-allow networking.
- Treating base64 as if it protected Secrets.

Paths are relative to `docs/`. Labels used: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs. Anything marked "inference" is my reasoning and has no citation.

## 1. PDB guarantees

- **Node failure:** **[G]** The PDB does not protect this case. Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:129-131`). The budget "does not truly guarantee" the minimum, because a node can fail while the set is already at its minimum (`tasks/run-application/configure-pdb.md:149-156`).
- **Node drain:** **[G]** This is the case the PDB covers. `kubectl drain` uses the Eviction API, which can reject an eviction, and drain keeps retrying (`disruptions.md:105-116`). An eviction is allowed only if `minAvailable` Pods remain afterwards (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:69-71`). With 6 replicas, only one Pod can be evicted at a time. Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:62-65`).
- **Rolling update:** **[G]** Rolling-update Pods count against the budget, but a Deployment "is not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-137`). `maxUnavailable: 2` can therefore leave 4 available Pods, below the PDB's 5 (`concepts/workloads/controllers/deployment.md:1189-1199`).

**Recommendation [C]:**
- Set the rollout to `maxUnavailable: 0, maxSurge: 1`. `maxSurge` cannot be 0 when `maxUnavailable` is 0 (`deployment.md:1201-1206`).
- Add `minReadySeconds` so a new Pod only counts as available after it has stayed ready for that time (`deployment.md:1323-1328`).
- Express the PDB as `maxUnavailable: 1`. The docs recommend this form because it adjusts when the replica count changes, which matters here because HPA changes it (`configure-pdb.md:174-176`).
- Consider `AlwaysAllow` for unhealthy-Pod eviction so a stuck Pod cannot block a drain (`disruptions.md:139-142`).

## 2. Zone spreading

**[C]** Use `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, `whenUnsatisfiable: DoNotSchedule`, and a `labelSelector` that matches the app. Add `matchLabelKeys: [pod-template-hash]` so the spread is counted per ReplicaSet during rollouts (`concepts/scheduling-eviction/topology-spread-constraints.md:150-160`).

- **maxSkew:** the maximum allowed difference between the count in a domain and the global minimum. It must be greater than 0 (`:83-92`).
- **topologyKey:** a node label. Nodes with the same value form one domain (`:115-120`).
- **DoNotSchedule** (the default) leaves the Pod pending when the constraint cannot be met. **ScheduleAnyway** still schedules the Pod and only prefers nodes that reduce skew (`:122-125`, `:293-295`).

**When a zone is unavailable [G/N]:**
- The scheduler learns domains only from existing nodes. A zone with zero nodes is not considered (`:614-623`).
- Constraints are not re-enforced when Pods are removed, so the spread can become unbalanced (`:606-608`).
- With `DoNotSchedule`, replacement Pods that would break the skew stay pending (`:293-295`).
- **[N]** The docs do not establish whether three zones have enough spare capacity to absorb a lost zone. Cluster-level defaults use `ScheduleAnyway` (`:532-546`).

## 3. Probes for slow startup

**[C]** Use the following, as documented in `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347` and `concepts/workloads/pods/pod-lifecycle.md:474-500`:

- **startupProbe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time. If it never succeeds, the container is killed and handled by its `restartPolicy`. While a startup probe is defined, the liveness and readiness probes are disabled until it succeeds.
- **readinessProbe:** a failure removes the Pod's IP from the Service endpoints. Traffic stops, but the container is not restarted.
- **livenessProbe:** a failure kills the container, which is then restarted under its restart policy.

The docs suggest using the same cheap endpoint for liveness and readiness, with a higher `failureThreshold` for liveness. The Pod is then marked not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:18-29`).

**[N]** Liveness must not depend on the database. That is inference: otherwise a database outage would restart every replica.

## 4. Termination order; is 30 s enough?

This sequence is documented in `pod-lifecycle.md:584-645`:

1. The Pod is marked Terminating, and the kubelet runs `preStop`.
2. At the same time, the control plane starts removing the Pod from EndpointSlices (`:612-634`).
3. After `preStop`, SIGTERM is sent to PID 1 of each container. Containers receive it in arbitrary order.
4. When the grace period expires, SIGKILL is sent.

Details:
- The grace-period countdown **starts before** `preStop` runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1699-1701`).
- If `preStop` is still running when the grace period expires, the kubelet grants only a one-off 2-second extension (`pod-lifecycle.md:596-602`).
- Terminating endpoints always have `ready=false`. Consumers that want to drain can read the `serving` condition (`concepts/services-networking/endpoint-slices.md:86-117`).

**Is 30 s enough? [G]** No, it is not guaranteed. 30 s is only the default, and `preStop` time comes out of it. **[C]** Set `terminationGracePeriodSeconds` above `preStop` plus the longest request you allow. **[N]** The actual request duration and how load balancers react have to be measured.

## 5. Resources

[G] These points come from `concepts/configuration/manage-resources-containers.md:27-60` and `concepts/security/security-checklist.md:142-152`:

- A container can use more than its request.
- CPU limits are enforced by **throttling**. They are a hard limit.
- Memory limits are enforced by **OOM kills**. Enforcement is reactive, so a container can briefly exceed its limit and then be killed.
- CPU limits "can have unintended effects on auto-scaling".
- A memory limit higher than the request "can expose the whole node to OOM issues".

**Effect on HPA:** if any container in a Pod lacks a CPU request, utilization is not defined for that Pod and HPA "will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).

**[C]** Set CPU requests on every container. Set the memory limit equal to the request. Use CPU limits carefully.

## 6. HPA behavior

[G] From `horizontal-pod-autoscale.md:129-202` unless noted otherwise:

- **Basic formula:** `desired = ceil(current × currentMetric/desiredMetric)`. HPA skips scaling when the ratio is within the tolerance (default 0.1).
- **Pods set aside or ignored:**
  - Pods being deleted are ignored, and failed Pods are discarded.
  - Pods with missing metrics are set aside.
  - When scaling on CPU, Pods that are not yet ready are also set aside.
- **Missing metrics:** HPA assumes 100% of target for a scale-down and 0% for a scale-up.
- **Not-yet-ready Pods:** assumed to use 0% during a scale-up.
- **When HPA does nothing:** if the recalculated ratio reverses direction or falls within the tolerance, HPA takes no action.
- **Readiness timing:** the readiness delay defaults to 30 s and the CPU-initialization period to 5 min. Both are relevant to a slow-starting app.
- **Downscale stabilization:** 300 s by default; scale-up has none (`:455-486`). The window means HPA does not scale below any recommendation it made in that period (`reference/command-line-tools-reference/kube-controller-manager.md:529-533`).

For all these reasons, the actual replica count can differ from the raw ratio.

**[P]** HPA needs `metrics.k8s.io`, usually from Metrics Server, which is deployed separately (`horizontal-pod-autoscale.md:113-118`).

## 7. Least-privilege networking

**[P]** NetworkPolicy works only with a network plugin that implements it. Without one, the policies have no effect (`concepts/services-networking/network-policies.md:45-49`).

**[G]** How policies behave (`:51-81` unless noted otherwise):
- By default, a Pod is non-isolated in both directions.
- A Pod becomes isolated for a direction once any policy that selects it lists that direction in `policyTypes`.
- Policies are additive (a union of allows). There is no explicit deny (`:458-459`).
- A connection needs both an egress allow on the source **and** an ingress allow on the destination.
- Traffic from the Pod's own node is always allowed into it.

**[C]** Steps:
1. Add a default deny for both directions (`:254-262`).
2. Allow ingress to the API only from the ingress or gateway Pods.
3. Allow egress from the API only to the database port.
4. Allow ingress to the database from the API.
5. Allow egress to cluster DNS. **[N]** The NetworkPolicy page does not mention DNS. Allowing it is inference from egress isolation. DNS runs as `kube-dns` on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:158-171`).

**Caveats:**
- A new Pod may start unprotected or without connectivity until the plugin processes the policy (`:355-380`).
- `endPort` depends on CNI support (`:300-306`).

## 8. Secrets

base64 is not protection. Values in `data` are just base64-encoded strings (`concepts/configuration/secret.md:448-463`), and base64 values are "obscured but not secret" (`secret.md:240-307`).

**[G]** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and so can anyone who can create a Pod or Deployment in the namespace (`secret.md:35-52`). That is why create permission matters: creating workloads implicitly grants access to Secrets and to every ServiceAccount's permissions in that namespace (`concepts/security/rbac-good-practices.md:100-120`).

**[C]** Required steps:
- Enable encryption at rest.
- Use least-privilege RBAC. Note that `list` and `watch` also expose Secret contents (`rbac-good-practices.md:93-98`).
- Restrict which containers can access each Secret.
- Consider external secret stores (`secret.md:42-48`).
- Remove plaintext-equivalent Secrets from Git. **[N]** The docs do not establish a GitOps encryption method.

## 9. Storage reclaim policy

**[G]**
- Dynamically provisioned PVs get the StorageClass's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`).
- The docs say that if the class was not configured correctly, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`).
- **Inference:** changing the StorageClass later does not update existing PVs. Each PV needs its own patch. The task page for this (`change-pv-reclaim-policy`) is not in the corpus, which marks this **[N]**.

**Retain vs Delete [G]** (`persistent-volumes.md:185-210`):
- **Retain:** when the PVC is deleted, the PV is kept as "Released" and has to be cleaned up manually.
- **Delete:** both the PV and the backing storage asset are removed.

**PVC deletion vs StatefulSet deletion/scaling [G]:**
- Deleting a PVC triggers the reclaim policy.
- Deleting or scaling down a StatefulSet leaves its PVCs in place under the default `Retain` retention policy (`concepts/workloads/controllers/statefulset.md:387-436`, `reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-142`).
- PVC retention is set by `persistentVolumeClaimRetentionPolicy`, which needs the `StatefulSetAutoDeletePVC` feature gate **[P]**. This is a separate control from the PV reclaim policy.

**[C]** Use `Retain` for the database's storage.

## 10. Prioritized checklist

1. Confirm the CNI enforces NetworkPolicy. Apply default-deny plus allows for the API, the database and DNS, and test both ends of each connection (§7).
2. Enable encryption at rest, tighten RBAC including Pod-create rights, and remove Secrets from Git (§8).
3. Set the rollout to `maxUnavailable: 0, maxSurge: 1` with `minReadySeconds`, and the PDB to `maxUnavailable: 1`. Test a drain (§1).
4. Add the zone spread constraint and test losing a zone (§2).
5. Tune the startup, readiness and liveness probes (§3).
6. Set the grace period above `preStop` plus the longest request (§4).
7. Add CPU requests to every container, check that Metrics Server is present, and review HPA behavior (§5–6).
8. Set the database PVs to `Retain`, patch the existing ones, and confirm the StatefulSet retention policy (§9).

**Limits still to validate, not guaranteed by the docs:**
- Whether three zones have enough capacity to absorb a lost zone and its pending Pods (§2).
- The real worst-case startup time and request duration that the probes and grace period are sized from (§3–4).
- When the CNI actually applies policies, its `endPort` support, and that DNS works under egress deny (§7).
- That HPA scaling holds during startup bursts given the not-ready set-aside rules (§6).
- That the storage backend really deletes or retains data, including the CSI finalizer behavior (`persistent-volumes.md:252-256`).
- That the database itself tolerates connection draining and reconnects. The docs do not cover this.