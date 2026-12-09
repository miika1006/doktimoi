# Decision memo: production review of the six-replica, three-zone API on Kubernetes v1.32

**Decision:** Do not approve the design as proposed. Four parts conflict with the supplied docs or are unsafe: the PDB and rollout settings work against each other, networking is default-allow, Secrets rely only on base64, and the reclaim policy for the database storage is unspecified. With the changes below it can be approved, subject to the validations in Q10.

All paths are relative to `docs/`.

---

### 1. Does `minAvailable: 5` guarantee five replicas?

**No, not in any of the three cases.**

- **Node failure.** This is an *involuntary* disruption (`concepts/workloads/pods/disruptions.md:21-34`). A PDB cannot prevent it, although it still counts against the budget (`disruptions.md:130-131`). The docs say this directly: "A disruption budget does not truly guarantee…". A node can fail while the workload is already at its minimum (`tasks/run-application/configure-pdb.md:148-156`).
- **Node drain.** This is the one case the PDB covers. `kubectl drain` uses the Eviction API and retries rejected evictions (`disruptions.md:105-116`). With six replicas and `minAvailable: 5`, one eviction at a time is allowed (`disruptions.md:118-121`; `reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:69-71`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:62-65`).
- **Rolling update.** Pods taken down by a rollout count against the budget, but "workload resources (such as Deployment…) are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). `maxUnavailable: 2` lets the rollout drop to four available Pods (`concepts/workloads/controllers/deployment.md:1189-1200`). That directly contradicts the intent of `minAvailable: 5`.

**Recommended configuration:**
- Deployment rollout: `maxUnavailable: 0`, `maxSurge: 1`. Both cannot be 0 at the same time (`deployment.md:1194-1195, 1205-1206`).
- PDB: express it as `maxUnavailable: 1`, which tracks replica changes made by the HPA (`configure-pdb.md:174-176`).
- Consider `AlwaysAllow` as the unhealthy-Pod eviction policy so a misbehaving Pod does not block a drain (`disruptions.md:138-141`).
- Do not set the budget to zero evictions, because drains would then never complete (`configure-pdb.md:157-161`).

### 2. Zone spreading

Use one constraint: `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`.

- **`topologyKey`** is a node-label key. Each distinct value is one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:116-121`).
- **`maxSkew`** with `DoNotSchedule` is the largest allowed difference between a domain's matching Pods and the global minimum (`topology-spread-constraints.md:86-91`).
- **`DoNotSchedule`** (the default) refuses placements that violate the skew. **`ScheduleAnyway`** always schedules the Pod and only prefers domains with lower skew, weighed together with other scoring (`topology-spread-constraints.md:123-126, 350-354`; `reference/kubernetes-api/workload-resources/pod-v1.md:228-232`).
- If no constraint is set, the built-in default for zones is only `maxSkew: 5` with `ScheduleAnyway` (`topology-spread-constraints.md:538-546`).
- **`minDomains`** works only with `DoNotSchedule`. When fewer eligible domains exist than `minDomains`, the global minimum is treated as 0 (`topology-spread-constraints.md:95-115`).

**When a zone is unavailable:** the docs only establish that domains are discovered from existing nodes, that a zone scaled to zero nodes is not considered, and that spreading is not maintained when Pods are removed (`topology-spread-constraints.md:605-623`). *Inference, not stated in the docs:* with `DoNotSchedule`, replacement Pods may stay Pending if placing them in the surviving zones would exceed the skew. `ScheduleAnyway` preserves capacity but accepts imbalance. Choose deliberately, and test this scenario.

### 3. Probes for slow startup

- **startupProbe:** set `failureThreshold × periodSeconds` above the worst-case startup time. In the docs' example, 30 × 10 gives 300 s; if it never succeeds, the container is killed and the restart policy applies (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **When the other probes begin:** all other probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:494-499`).
- **When traffic stops:** a failing **readinessProbe** removes the Pod from all matching Services' endpoints. The container is not restarted. Readiness defaults to Failure before the initial delay (`pod-lifecycle.md:486-492`).
- **When a container restarts:** a failing **livenessProbe** kills the container (`pod-lifecycle.md:480-484`).
- **Recommendation:** use the readiness probe for dependencies such as the database connection, and a liveness probe that detects only deadlocks. The thresholds are a configuration choice and must be measured; the docs do not supply them.

### 4. Termination order and the 30-second grace period

1. The Pod is marked Terminating with a deadline (`pod-lifecycle.md:584-589`).
2. At the same time, the control plane begins removing the Pod from EndpointSlices. Terminating endpoints keep `ready=false`, and `serving` shows actual readiness (`pod-lifecycle.md:612-631`; `concepts/services-networking/endpoint-slices.md:100-117`).
3. The `preStop` hook runs. The default grace period is 30 s. If the hook overruns, the kubelet grants a one-off 2 s extension (`pod-lifecycle.md:591-600`).
4. TERM is sent to PID 1 in each container, in arbitrary order (`pod-lifecycle.md:602-610`).
5. When the grace period expires, `SIGKILL` is sent to remaining processes (`pod-lifecycle.md:636-640`).

Evictions honor `terminationGracePeriodSeconds` (`disruptions.md:143-145`).

**Is 30 s enough?** It is not guaranteed. The docs say to raise the grace period if `preStop` needs longer (`pod-lifecycle.md:597-600`). For long requests, set the grace period to at least the maximum request time plus the `preStop` delay. The docs do not establish how quickly endpoint removal reaches load balancers; measure it.

### 5. Resources

- **Requests** are minimums; a container can use more if the node has capacity (`concepts/configuration/manage-resources-containers.md:27-34`).
- **CPU limit** is enforced by throttling. **Memory limit** is enforced reactively by OOM kills (`manage-resources-containers.md:43-54`).
- If only a limit is set, the request is copied from it (`manage-resources-containers.md:63-67`).
- CPU limits "can have unintended effects on auto-scaling" (`concepts/security/security-checklist.md:142-148`). Setting a memory limit above the request can expose the node to OOM (`security-checklist.md:150-152`).
- **HPA effect:** utilization is calculated against the request. If any container lacks a CPU request, utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-103`).
- **Recommendation:** set CPU and memory requests on every container, and a memory limit. Treat a CPU limit as optional, because throttling can affect latency and scaling.

### 6. HPA behavior

- **Missing metrics:** Pods without metrics are assumed to use 100% of the target on scale-down and 0% on scale-up.
- **Not-yet-ready Pods:** on scale-up, they are assumed to use 0%.
- **Effect:** if the recomputed ratio reverses direction or falls within tolerance, nothing happens. Status still reports the original average (`horizontal-pod-autoscale.md:167-202`). The readiness delay defaults to 30 s and the CPU initialization period to 5 min (same lines), so a slow-starting app interacts with both.
- **Defaults:** scale-down stabilization is 300 s; scale-up has no stabilization window and may add up to max(100%, 4 Pods) every 15 s (`horizontal-pod-autoscale.md:455-486`).
- **Prerequisite:** Metrics Server must be deployed separately (`horizontal-pod-autoscale.md:114-117`).
- **Manifest:** remove `spec.replicas` from the Deployment manifest, otherwise applying it fights the HPA (`horizontal-pod-autoscale.md:562-571`).
- **PDB interaction:** set HPA `minReplicas ≥ 6`. A fixed `minAvailable: 5` blocks every eviction if the HPA ever drops the workload to five replicas (*inference*).

### 7. Least-privilege networking

- **Isolation:** Pods are non-isolated by default. A policy selecting a Pod with `Ingress` or `Egress` in `policyTypes` isolates it in that direction (`concepts/services-networking/network-policies.md:51-72`).
- **Additive policies:** policies never conflict; the allowed set is the union of all applicable policies (`network-policies.md:74-76`).
- **Both ends:** a connection needs the source Pod's egress *and* the destination Pod's ingress to allow it (`network-policies.md:78-80`).
- **Plan:**
  1. Default-deny ingress and egress (`network-policies.md:254-262`).
  2. Allow ingress from the ingress or load-balancer path. Source IPs may be rewritten (`network-policies.md:194-203`).
  3. Allow egress to the database, and ingress at the database from the API.
  4. Allow DNS. The multi-tenancy guide recommends a DNS allowance alongside default deny (`concepts/security/multi-tenancy.md:217-220`).
- **CNI prerequisite:** without a NetworkPolicy-capable network plugin, policies have no effect (`network-policies.md:45-49`). Deny rules are guaranteed only for TCP, UDP and SCTP (`network-policies.md:274-279`).

### 8. Secrets

**Base64 is not protection.** It is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default (`secret.md:35-37`).

Required steps:
- **Encryption at rest.** A KMS provider is preferred over a raw key in the configuration (`tasks/administer-cluster/encrypt-data.md:355-366`).
- **Least-privilege RBAC** on Secrets (`secret.md:42-48`).
- **Limit who can create Pods.** Anyone allowed to create a Pod, or a Deployment, in the namespace can read every Secret there (`secret.md:38-40`; `concepts/security/rbac-good-practices.md:100-108`). Treat namespaces as the trust boundary (`rbac-good-practices.md:117-120`).

Committing base64 Secrets to Git leaks them to everyone with repository access. *Inference:* move them to an external store or encrypt them before they enter Git (external stores: `secret.md:47`).

### 9. Storage reclaim policy

- **Inheritance:** dynamically provisioned PVs take the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-132`).
- **Changing the class:** to change an existing PV, the docs say "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:205-210`). *Inference:* changing the StorageClass does not change existing PVs. Patch each database PV explicitly.
- **Retain:** after the PVC is deleted, the PV becomes Released and the data stays; cleanup is manual (`persistent-volumes.md:186-198`).
- **Delete:** deletes both the PV and the external storage asset (`persistent-volumes.md:202-205`).
- **StatefulSet:** `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) controls only PVCs created from the `volumeClaimTemplate`, and only when the StatefulSet is deleted or scaled down. On node failure, the existing PVC is kept (`concepts/workloads/controllers/statefulset.md:387-421`). This is separate from the PV reclaim policy, which acts only when a PVC is deleted.
- **Zonal storage:** use `WaitForFirstConsumer` so volumes are created in the zone where the Pod lands (`storage-classes.md:171-184`).
- **Unknown:** the docs do not say whether the database runs in this cluster.

### 10. Prioritized checklist

1. Confirm the CNI enforces NetworkPolicy. Apply default deny, then allow DNS, ingress and database traffic; test both ends of each connection.
2. Enable encryption at rest (KMS), take Secrets out of Git, and restrict RBAC for Secrets and Pod creation.
3. Set the database PVs and StorageClass to `Retain`, patch existing PVs, and use `WaitForFirstConsumer`.
4. Set CPU and memory requests, deploy Metrics Server, remove `spec.replicas`, and set HPA `minReplicas ≥ 6`.
5. Add the startup, readiness and liveness probes; raise the grace period and add a `preStop` hook.
6. Rollout `maxUnavailable: 0` / `maxSurge: 1`; PDB `maxUnavailable: 1` with `AlwaysAllow`.
7. Zone spread with `maxSkew: 1`; choose `DoNotSchedule` or `ScheduleAnyway` explicitly.
8. Drills: drain one node, kill one node, simulate a zone outage, run a rolling update under load with long requests, and load-test the HPA.

**Limits the docs do not guarantee and that still need validation:**
- Real worst-case startup time, and therefore the probe thresholds.
- Longest request duration, and how quickly load balancers and kube-proxy stop routing to terminating endpoints.
- Capacity in the two surviving zones during a zone outage, given the spread constraints.
- Which protocols and features the CNI actually enforces.
- Whether the storage driver honors `Delete`/`Retain` and keeps volumes in the right zone.
- How the database itself behaves on failover; the docs say nothing about it.
- Throttling and OOM behavior under real load.