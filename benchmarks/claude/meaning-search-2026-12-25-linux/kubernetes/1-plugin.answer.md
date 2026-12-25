# Decision memo: production design review of the API Deployment (Kubernetes v1.32 docs)

**Verdict:** Do not approve the design as written. Four parts of it conflict with the documentation: the PDB combined with `maxUnavailable: 2`, the default-allow networking, the base64 Secrets in Git, and the reclaim-policy assumptions. Several other parts depend on prerequisites in the cluster or on how the application behaves.

All paths are relative to `docs/`. Tags used below: **[G]** a documented guarantee or behaviour, **[C]** a configuration choice, **[P]** a prerequisite, **[N]** something the documents do not establish. Statements marked *inference* are my own reasoning, not something I read in the docs.

---

### 1. PDB `minAvailable: 5`

- **Node failure:** not protected. **[G]** "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:130-131`). Hardware failure, kernel panic and network partition are all listed as involuntary (`disruptions.md:26-34`). The PDB "does not truly guarantee" the minimum and "can only protect against voluntary evictions" (`tasks/run-application/configure-pdb.md:148-156`).
- **Node drain:** protected. **[G]** `kubectl drain` uses the Eviction API, which retries rejected evictions until they succeed or a timeout is reached (`disruptions.md:107-116`). With 6 intended replicas and `minAvailable: 5`, one Pod can be evicted at a time (`disruptions.md:118-121`). **[C]** Setting the minimum equal to the replica count would block drains indefinitely (`configure-pdb.md:158-162`). The docs recommend `maxUnavailable` because it follows replica changes (`configure-pdb.md:174-176`), and recommend the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:138-141`).
- **Rolling update:** not limited by the PDB. **[G]** Deployments "are not limited by PDBs when doing rolling upgrades", although those Pods do count against the budget (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability can fall to 4, below the PDB's 5 (`concepts/workloads/controllers/deployment.md:1191-1200`).
- **Recommendation [C]:** use `maxUnavailable: 0` and `maxSurge: 1`. Surge Pods are added above the desired count, and the two fields cannot both be 0 (`deployment.md:1191-1212`). *Inference:* because startup is slow, the rollout will take longer, and a drain during a rollout may stall because the budget is already used up.

### 2. Spreading replicas across zones

- **[C]** Use `topologyKey: topology.kubernetes.io/zone` (or whatever zone label the nodes actually carry), `maxSkew: 1`, and a `labelSelector` that matches the Pods.
- **What the fields mean:**
  - `topologyKey` is a node-label key; nodes with the same value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`).
  - `maxSkew` is the largest allowed difference from the global minimum across domains (`:82-93`).
  - `DoNotSchedule` is the default and leaves a Pod unscheduled if placing it would break the skew. `ScheduleAnyway` only gives preference to placements that reduce skew (`:124-126`), and that preference is weighed together with other scoring (`:350-354`).
- **When a zone is unavailable [N]:** the scheduler learns which zones exist only from existing nodes. A zone with zero nodes is not considered (`:614-619`). Constraints are not re-enforced when Pods are removed (`:606-608`).
- *Inference:* with `DoNotSchedule`, replacement Pods may stay Pending instead of piling into the healthy zones. That protects the spread but costs capacity.
- **Decision:** use `DoNotSchedule` at zone level only if each zone has spare capacity. Otherwise use `ScheduleAnyway` and accept some imbalance.

### 3. Probes

- **startupProbe [G]:** "All other probes are disabled if a startup probe is provided, until it succeeds." If it fails, the container is killed and restarted under the restart policy (`concepts/workloads/pods/pod-lifecycle.md:493-498`).
- **[C]** Make `failureThreshold × periodSeconds` cover the worst-case startup time, for example 30 × 10 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-340`).
- **Readiness:** when it fails, the Pod's IP is removed from Service endpoints, so traffic stops but the container is not restarted (`pod-lifecycle.md:486-491`).
- **Liveness:** when it fails, the container is killed and restarted (`pod-lifecycle.md:480-484`). A liveness probe is only needed if the process can hang without crashing (`pod-lifecycle.md:504-510`).
- **[N]** The right thresholds depend on the application.

### 4. Termination

- **[G]** The grace-period countdown "begins before the PreStop hook is executed" (`reference/kubernetes-api/workload-resources/pod-v1.md:992-1012`).
- The default grace period is 30 s. If preStop overruns, there is one 2 s extension, and a longer hook requires raising `terminationGracePeriodSeconds` (`pod-lifecycle.md:576-601`).
- Next, SIGTERM (or the image's STOPSIGNAL) goes to process 1 in each container. Containers receive it in arbitrary order. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:559-575`, `614-640`).
- **Endpoints:** at the same time, endpoints for the terminating Pod are kept but marked `ready: false`, so regular traffic stops. Draining logic can check `serving` instead (`pod-lifecycle.md:614-640`; `concepts/services-networking/endpoint-slices.md:88-108`).
- **[N]** 30 s is **not** guaranteed to finish long requests. Set the grace period to at least preStop time plus the longest request you need to finish.

### 5. Resources

- **[G]** Containers can use more than they request. CPU limits are enforced by throttling, as a hard limit (`concepts/configuration/manage-resources-containers.md:27-47`).
- Memory limits are enforced reactively by OOM kills, and only under memory pressure (`manage-resources-containers.md:48-54`).
- If any container in the Pod lacks a CPU request, CPU utilization "will not be defined" and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`).
- **[C]** Set CPU requests on every container, and a memory limit. Be cautious with CPU limits on long requests, because throttling makes them slower (*inference*).

### 6. HPA behaviour

- **[G]** Pods with missing metrics are set aside. Pods that are not yet ready (including those whose last sample came before readiness) are also set aside when scaling on CPU (`horizontal-pod-autoscale.md:156-167`).
- The readiness window is 30 s and the CPU initialization period is 5 min (`:169-182`).
- Missing metrics are then assumed to be 100% on a scale-down and 0% on a scale-up. Not-yet-ready Pods are assumed to be 0% on a scale-up (`:187-191`).
- If the result reverses direction or falls within the 0.1 tolerance, nothing happens (`:145-148`, `193-197`). The status still reports the raw average (`:199-202`).
- **Defaults:** scale-down uses a 300 s stabilization window. Scale-up has no window, and may add up to 4 Pods or 100% every 15 s (`:480-486`).
- **Consequence:** scaling does not follow the raw ratio. Slow startup delays the effective scale-up.

### 7. Networking

- **[G]** Pods are non-isolated by default (`concepts/services-networking/network-policies.md:59-73`, `210-212`).
- A Pod becomes isolated for a direction once some policy selecting it lists that type in `policyTypes`. After that, only the union of the allow rules applies, and policies are additive (`:59-78`).
- Both the source's egress and the destination's ingress must allow a connection (`:79-81`).
- **[C]** Apply default-deny for ingress and egress (`:234-242`, `256-262`). Then allow:
  - ingress from the clients and the ingress tier;
  - egress to the database.
- **[N] DNS:** the passages I read do not explicitly cover DNS. *Inference:* a default-deny egress policy blocks DNS lookups unless you allow egress to the cluster DNS service.
- **[P]** Policies need a network plugin that implements them; "without a controller" they "will have no effect" (`:47-49`). Field support such as `endPort` varies by plugin (`:285-307`). Whether a policy change affects existing connections is implementation-defined (`:466-472`).

### 8. Secrets

- **[G] Base64 is not protection.** It is "obscured but not secret" (`concepts/configuration/secret.md:305-307`).
- Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and so can anyone allowed to create Pods or Deployments in the namespace (`secret.md:35-48`).
- **[C][P]** Encrypt Secrets at rest with an `EncryptionConfiguration`, and verify it with the `k8s:enc:` prefix in etcd (`tasks/administer-cluster/encrypt-data.md:542-577`). Also use least-privilege RBAC and consider an external secret store (`secret.md:44-48`).
- Permission to create workloads implicitly grants access to the namespace's Secrets and its ServiceAccounts' API access (`concepts/security/rbac-good-practices.md:102-120`).
- **Decision:** remove the Secrets from Git.

### 9. Storage

- **[G]** Dynamically provisioned PVs take the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`; `reference/kubernetes-api/config-and-storage-resources/storage-class-v1.md:94-96`).
- If the class does not match expectations, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`).
- *Inference:* changing the StorageClass does not change existing PVs; they have to be patched one by one.
- **Retain** keeps a released PV and its data, and reclaiming it is manual (`persistent-volumes.md:187-199`). **Delete** removes both the PV and the external storage asset (`:203-206`).
- **Deleting a PVC** triggers the reclaim policy (`:178-183`).
- **Deleting or scaling down a StatefulSet** does not delete volumes by default (`tutorials/stateful-application/cassandra.md:241-247`; `tasks/run-application/run-replicated-stateful-application.md:457-463`). Its `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) needs the `StatefulSetAutoDeletePVC` feature gate **[P]**, and does not apply when a Pod is replaced after a node failure (`concepts/workloads/controllers/statefulset.md:387-422`).
- **[C]** Use `Retain` for the database volumes.

### 10. Prioritized checklist

1. Move Secrets out of Git. Enable encryption at rest and verify it in etcd. Tighten RBAC on Secrets and on Pod/workload creation.
2. Patch the existing database PVs to `Retain`, and set `Retain` on the StorageClass.
3. Set the rollout to `maxUnavailable: 0`, `maxSurge: 1`. Change the PDB to `maxUnavailable: 1` with `AlwaysAllow`. Test a drain during a rollout.
4. Add the startup, readiness and liveness probes. Measure the worst-case startup time.
5. Add a preStop hook and set the grace period to at least preStop plus the longest request. Test that requests drain using the `serving` condition.
6. Set CPU requests on every container. Confirm the HPA reports utilization, and test scaling while new Pods are starting.
7. Add zone spread constraints. Simulate losing a zone and check for Pending Pods and remaining capacity.
8. Confirm the network plugin enforces NetworkPolicy. Apply default-deny, then allow-lists including DNS and the database. Run connectivity tests.

**Limits that still need validation, because these documents do not guarantee them:**

- Whether the application finishes long requests within the grace period (`pod-lifecycle.md:576-601`).
- Whether the network plugin enforces policies and their fields, and how it treats existing connections (`network-policies.md:47-49`, `466-472`).
- Whether each zone has enough spare capacity and the node autoscaler is aware of topology (`topology-spread-constraints.md:614-623`).
- Whether 5 Pods survive a real node failure, which the PDB cannot prevent (`configure-pdb.md:148-156`).
- The actual startup time, the HPA's reaction under real metrics delay, and the database's own failover behaviour. The docs do not cover these.