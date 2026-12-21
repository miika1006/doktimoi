# Decision memo: Kubernetes v1.32 production API design review

**Recommendation:** Do not approve the design as written. The PDB and rollout settings conflict. The 30 s grace period is not shown to be enough. The Secrets handling falls below what the docs require. "Default-allow" networking should become default-deny. Some guarantees depend on prerequisites such as a CNI plugin, metrics, encryption configuration and feature gates, and those must be verified.

Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs, **[I]** my inference.

---

### 1. PDB `minAvailable: 5`

- **Node failure:** not protected. Hardware failure, a kernel panic, a VM disappearing or a network partition are *involuntary* disruptions (`concepts/workloads/pods/disruptions.md:23-36`). A PDB only limits evictions made through the Eviction API (`disruptions.md:107-109`, `118-121`). **[G, negative]**
- **Node drain:** protected only if the drain uses the Eviction API. With 6 replicas, a PDB of 5 allows one eviction at a time (`disruptions.md:118-121`). Deleting pods or Deployments bypasses PDBs (`disruptions.md:62-65`). **[I]** If the HPA scales down to 5 replicas, `minAvailable: 5` allows zero evictions, and "the drain never completes" (`tasks/run-application/configure-pdb.md:157-161`).
- **Rolling update:** not limited. Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). `maxUnavailable: 2` allows availability to drop to 4 of 6 (`concepts/workloads/controllers/deployment.md:1191-1199`).
- **Recommendation [C]:** Use `maxUnavailable: 0` with `maxSurge: 1` (or `maxUnavailable: 1`). The value 0 is valid only when `maxSurge` is not 0 (`deployment.md:1191-1194`). Base the PDB on the HPA's minimum replica count so that drains can still proceed.

### 2. Zone spreading

- `maxSkew` is required and must be greater than 0. With `DoNotSchedule` it is the maximum allowed difference from the global minimum. With `ScheduleAnyway` it only gives higher priority to placements that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:78-93`; `reference/kubernetes-api/workload-resources/pod-v1.md:220-222`).
- `topologyKey` is a node label key. With `topology.kubernetes.io/zone`, each zone is one domain (`pod-v1.md:224-226`; `topology-spread-constraints.md:117-122`). Nodes without the label are skipped (`topology-spread-constraints.md:292-295`). **[P]** Nodes must have zone labels.
- **Zone unavailable:** with `DoNotSchedule`, a Pod that cannot satisfy the constraint "stay[s] pending" (`topology-spread-constraints.md:292-295`). `minDomains` can also block scheduling when there are fewer eligible domains than required (`pod-v1.md:251`). **[I]** If one of three zones is lost, `DoNotSchedule` with `maxSkew: 1` can leave the replacement Pods pending. `ScheduleAnyway` would place them in the surviving zones. Choose deliberately; one option is a hard constraint on zone plus a soft one on hostname.
- **Recommendation [C]:** `maxSkew: 1`, zone key, and set `labelSelector` to match the app's Pods (`pod-v1.md:237`).

### 3. Probes for slow startup

- The startup probe disables all other probes until it succeeds. If it fails, the container is killed and its restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:494-498`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35`). **[G]**
- `failureThreshold × periodSeconds` sets the startup budget, for example 30 × 10 = 300 s (`configure-liveness-readiness-startup-probes.md:322-347`). Liveness and readiness delays begin only after the startup probe succeeds (`configure-liveness-readiness-startup-probes.md:398-402`).
- **When traffic stops:** a failed readiness probe removes the Pod IP from Service endpoints. Readiness is `Failure` before the initial delay (`pod-lifecycle.md:485-490`).
- **When a container restarts:** a failed liveness probe kills the container (`pod-lifecycle.md:479-483`).
- **Recommendation [C]:** a startup probe sized to the measured worst-case startup time, a readiness probe that covers dependencies, and a cheap liveness probe. **[N]** The docs do not give the right thresholds; they must be measured.

### 4. Termination order

1. The Pod is marked Terminating with a deadline. The kubelet runs `preStop`. The default grace period is 30 s. If `preStop` is still running when the grace period expires, the kubelet grants a one-off 2 s extension (`pod-lifecycle.md:584-603`). **[I]** The grace-period clock includes `preStop` time.
2. TERM is sent to PID 1 in each container (`pod-lifecycle.md:605-610`).
3. In parallel, endpoints are marked terminating with `ready=false`; `serving` exposes actual readiness for draining (`pod-lifecycle.md:612-633`; `concepts/services-networking/endpoint-slices.md:104-106`; `reference/networking/virtual-ips.md:621-642`).
4. When the grace period expires, `SIGKILL` is sent (`pod-lifecycle.md:637-641`).

**30 s is not guaranteed** to finish long requests. The docs say to raise `terminationGracePeriodSeconds` if needed (`pod-lifecycle.md:599-602`). **[N]** How long in-flight requests actually last is application data the docs do not provide.

### 5. Resources

- Usage can exceed the request (`concepts/configuration/manage-resources-containers.md:29-34`).
- A CPU limit is enforced by throttling. A memory limit is enforced reactively by OOM kills, only under memory pressure (`manage-resources-containers.md:36-54`). CPU limits "can have unintended effects on auto-scaling", and a memory limit above the request can expose the node to OOM (`concepts/security/security-checklist.md:146-152`).
- HPA utilization is a percentage of the resource request. If any container lacks a request, utilization "will not be defined and the autoscaler will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-103`). **[P]** Every container needs a CPU request.

### 6. HPA behaviour

- Pods that are being deleted are ignored and failed Pods are discarded. Pods with missing metrics are set aside. For CPU, not-yet-ready Pods are also set aside (`horizontal-pod-autoscale.md:152-166`).
- Readiness detection uses a 30 s initial-readiness delay and a 5 min CPU initialization period (`horizontal-pod-autoscale.md:167-178`).
- Missing metrics are treated as 100 % of target on scale-down and 0 % on scale-up. Not-yet-ready Pods are treated as 0 % on scale-up. If recomputation reverses direction or falls within the tolerance, no action is taken (`horizontal-pod-autoscale.md:183-202`). The tolerance is 0.1 (`horizontal-pod-autoscale.md:140-148`).
- Default `scaleDown` stabilization is 300 s. Scale-up has no window and adds at most 4 Pods or 100 % per 15 s (`horizontal-pod-autoscale.md:461-486`).
- **[P]** Metrics Server must be deployed separately (`horizontal-pod-autoscale.md:113-117`).
- **[I]** Slow startup means new Pods stay "not yet ready" and dampen scale-up.

### 7. Network policy

- Pods are non-isolated by default. A policy that selects a Pod with Ingress or Egress in `policyTypes` isolates it in that direction. Rules combine additively, and reply traffic is allowed (`concepts/services-networking/network-policies.md:59-73`).
- Both the source's egress and the destination's ingress must allow a connection (`network-policies.md:79-81`).
- Default-deny policies are documented for ingress, egress, and both (`network-policies.md:214-262`).
- Allow DNS explicitly. Avoid an empty `namespaceSelector` (`concepts/security/multi-tenancy.md:215-222`).
- `ipBlock` should be used for external IPs; how it interacts with NAT/SNAT is undefined (`network-policies.md:192-199`).
- **[P]** Without a CNI plugin that supports NetworkPolicy, "NetworkPolicy resources will be ignored" (`multi-tenancy.md:232-234`).
- **Plan [C]:** default-deny both directions. Then allow ingress from the ingress or load-balancer source, egress to DNS, and egress to the database. Add a matching ingress rule on the database side.

### 8. Secrets

- Base64 is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default (`secret.md:35-37`). **Committing base64 Secrets to Git exposes them.**
- Required steps: encryption at rest, least-privilege RBAC, limiting Secret access to specific containers, and considering external stores (`secret.md:42-48`). Encryption at rest protects etcd backups (`tasks/administer-cluster/securing-a-cluster.md:253-265`).
- `list` and `watch` reveal Secret contents just as `get` does (`concepts/security/rbac-good-practices.md:95-98`). Privileged containers can read every Secret on their node (`secret.md:669-674`).
- **Pod-creation access matters:** anyone who can create a Pod, or indirectly a Deployment, in a namespace can read any Secret in it (`secret.md:37-40`). Namespace boundaries are weak (`rbac-good-practices.md:117-120`).

### 9. Storage reclaim

- Dynamically provisioned PVs take the class's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`). Otherwise "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). **[I]** Changing the StorageClass does not retroactively change existing PVs; patch each PV. **[N]** No document explicitly states retroactive behaviour.
- **Retain:** deleting the PVC leaves the PV "released", and an administrator cleans up manually (`persistent-volumes.md:187-199`).
- **Delete:** removes both the PV and the external storage asset (`persistent-volumes.md:203-206`).
- **StatefulSet:** deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). `persistentVolumeClaimRetentionPolicy` `whenDeleted`/`whenScaled` both default to `Retain` (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:139`, `143`). Using it requires the `StatefulSetAutoDeletePVC` feature gate (`statefulset.md:391-394`). It does not apply when a Pod is replaced after node failure (`statefulset.md:417-421`).
- **[I]** For the database, use `Retain` and patch existing PVs.

### 10. Prioritized checklist

1. Remove Secrets from Git. Enable encryption at rest. Tighten RBAC, including `list`/`watch` and Pod/Deployment creation rights (Q8).
2. Set `maxUnavailable: 0` and `maxSurge: 1`. Align the PDB with the HPA minimum. Test a drain (Q1).
3. Patch the database PVs to `Retain`. Set the StorageClass `reclaimPolicy` (Q9).
4. Confirm the CNI plugin enforces NetworkPolicy. Apply default-deny plus DNS, ingress and database allows. Test both ends of each connection (Q7).
5. Set CPU requests on all containers. Review CPU limits. Set memory request and limit (Q5).
6. Add startup, readiness and liveness probes. Raise the grace period and add a `preStop` drain (Q3–4).
7. Add zone spread constraints. Run a zone-loss drill (Q2).
8. Verify Metrics Server and HPA behaviour under load (Q6).

**Limits that still need validation, because these documents do not guarantee them:**

- the actual startup time and request duration versus the probe and grace-period values;
- whether the cluster's tooling and provider drains through the Eviction API;
- whether the CNI plugin enforces policy, and how it handles NAT;
- capacity in the remaining zones after a zone loss;
- the database's own failover and connection-drain behaviour;
- whether the storage plugin supports `Delete`/`Retain` as expected;
- whether `StatefulSetAutoDeletePVC` is enabled.

---

Doktimoi's search output also pointed to `reference/instrumentation/metrics.md`. I did not read it because it only listed metric names unrelated to these questions.