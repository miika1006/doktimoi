# Decision memo: Deployment design review against the Kubernetes v1.32 docs

**Verdict:** Don't approve the design as written. Three parts are unsafe:
- the rollout settings break the PDB's intent (`maxUnavailable: 2` against `minAvailable: 5`);
- Secrets are only base64-encoded and kept in Git;
- networking is default-allow.

Other parts depend on cluster setup or settings you choose, not on anything Kubernetes guarantees. Each point below is tagged **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, or **[N]** not established by the docs.

---

### 1. PDB `minAvailable: 5` with six replicas

- **Node drain:** **[G]** A PDB limits simultaneous voluntary disruptions through the Eviction API. `kubectl drain` retries rejected evictions until they succeed or it times out (`concepts/workloads/pods/disruptions.md:99-121`). With 6 replicas and `minAvailable: 5`, only one eviction is allowed at a time.
  - **[C]** If one Pod is already unhealthy, the drain stalls. The default waits for Pods to become healthy; the docs recommend the `AlwaysAllow` unhealthy-pod eviction policy (`disruptions.md:138-141`). A budget equal to the replica count means a drain "never completes" (`tasks/run-application/configure-pdb.md:157-161`).
- **Node failure:** **[G]** The PDB offers no protection here. "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:130-131`). Hardware loss, VM deletion, partitions and node-pressure eviction are all involuntary (`disruptions.md:26-34`). The kubelet ignores PDBs during node-pressure eviction (`concepts/scheduling-eviction/node-pressure-eviction.md:32-36`). Losing a node or zone that holds two replicas leaves four.
- **Rolling update:** **[G]** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). `maxUnavailable: 2` (`concepts/workloads/controllers/deployment.md:1189-1194`) lets availability drop to four, below the budget.
- **Recommendation [C]:** Use `maxUnavailable: 0` and `maxSurge: 1`. `maxUnavailable` can be 0 only if `maxSurge` is not 0 (`deployment.md:1189-1194`), and surge keeps the total at most desired plus the surge (`deployment.md:1208-1211`). This needs spare capacity for one extra Pod **[P]**.

### 2. Zone spreading

- **[G]** With `DoNotSchedule` (the default), `maxSkew` is the largest allowed difference between a zone's matching-Pod count and the global minimum. `ScheduleAnyway` only prefers placements that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:86-93,124-126`; `reference/kubernetes-api/workload-resources/pod-v1.md:222`).
- **[C]** Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1` and `DoNotSchedule` to get 2/2/2. Pair it with a hostname-level constraint, because changing `topologyKey` changes which domains are counted (`topology-spread-constraints.md:345-352`).
- **[G]** Without explicit constraints, the scheduler's built-in defaults are only `ScheduleAnyway`, with zone skew 5 (`topology-spread-constraints.md:532-547`). That doesn't guarantee a spread.
- `minDomains` treats the global minimum as 0 when there are fewer eligible domains than it asks for, and it requires `DoNotSchedule` (`pod-v1.md:247-253`; `topology-spread-constraints.md:95-115`).
- **Zone unavailable [N]:** The docs don't describe zone-outage behaviour directly.
  - *Inference:* with `DoNotSchedule`, replacement Pods may stay Pending if placing them in the two surviving zones would exceed the skew. `ScheduleAnyway` keeps them schedulable but unevenly spread.
  - Whether the failed zone's nodes still count as eligible depends on node selectors and taint policy (`pod-v1.md:261`). Test this.

### 3. Probes for slow startup

- **[G]** "All other probes are disabled if a startup probe is provided, until it succeeds." A startup probe that fails leads to a container kill under the restart policy (`concepts/workloads/pods/pod-lifecycle.md:492-497`).
- **[G]** In the documented example, `failureThreshold: 30` × `periodSeconds: 10` allows 300 s to start. After that the liveness probe takes over (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:322-347`).
- **When traffic stops:** when the readiness probe fails, the Pod's IP is removed from Service endpoints (`pod-lifecycle.md:485-490`; `configure-liveness-readiness-startup-probes.md:22-29`).
- **When the container restarts:** only when liveness or startup probes fail `failureThreshold` times in a row. A failing readiness probe never restarts the container (`configure-liveness-readiness-startup-probes.md:405-420`; `pod-lifecycle.md:479-483`).
- **[C]** Size the startup budget above the worst measured startup time. Use a cheap liveness endpoint with a higher `failureThreshold` than readiness, so a Pod goes not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`). Don't make liveness depend on the database.
  - *Inference:* if liveness checked the database, a database outage would restart every replica.

### 4. Termination

- **[G] Order:** deletion records a grace period, and the kubelet runs `preStop` (the default grace period is 30 s). If `preStop` is still running when the grace period ends, the kubelet grants a one-off 2 s extension. Then TERM is sent to process 1 in each container, in arbitrary order. KILL follows once the grace period has expired (`pod-lifecycle.md:570-611`).
  - The grace-period clock includes `preStop`. If the hook needs longer, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:596-601`).
- **[G] Endpoints:** at the same time, the control plane evaluates removing the Pod from EndpointSlices. Terminating endpoints stay listed, with `ready: false` so load balancers skip them for regular traffic; `serving` shows readiness while terminating (`pod-lifecycle.md:612-628`; `concepts/services-networking/endpoint-slices.md:104-108`).
- **Is 30 s enough? [N]** The docs don't guarantee that 30 s finishes long requests. Node-pressure hard eviction uses a 0 s grace period (`node-pressure-eviction.md:32-36`), and node shutdown uses its own budget (`concepts/cluster-administration/node-shutdown.md:65-71,86-90`).
- **[C]** Set the grace period to `preStop` delay + longest request + margin, measured under load.

### 5. Resources

- **[G]** CPU limits are enforced by throttling: a hard limit, and the container is slowed, not killed. Memory limits are enforced reactively by OOM kills under memory pressure (`concepts/configuration/manage-resources-containers.md:43-54`). With no memory limit, the container can use all of the node's memory and is more likely to be OOM-killed (`tasks/configure-pod-container/assign-memory-resource.md:304-309`).
- **[G]** CPU limits "can have unintended effects on auto-scaling" (`concepts/security/security-checklist.md:142-148`).
- **HPA and missing requests:** HPA utilization is "the ratio between the current usage of resource to the requested resources," so requests "should be specified" (`tasks/run-application/horizontal-pod-autoscale.md:257-274`).
  - **[N]** The exact behaviour with a missing CPU request isn't described. *Inference:* utilization can't be computed meaningfully.
- **[C]** Set CPU requests on every container. Set a memory limit. Treat a CPU limit as optional, and test how throttling affects latency. Pod-level summing can hide one hot container; `ContainerResource` targets a single container (`horizontal-pod-autoscale.md:276-311`).

### 6. HPA behaviour

- **[G]** The base formula is `ceil(currentReplicas × current/desired)`, and scaling is skipped within a tolerance of 0.1 (`horizontal-pod-autoscale.md:129-147`).
- **[G] Pods set aside:** Pods with missing metrics are set aside. So are CPU-scaled Pods that aren't ready, or whose last sample came before they became ready. The windows for this are a 30 s initial-readiness delay and a 5 min CPU-initialization period.
- **[G] Recomputation:** missing Pods are assumed to use 100% on scale-down and 0% on scale-up, and not-ready Pods 0% on scale-up. If the recomputed ratio reverses direction or falls within tolerance, nothing happens. Status reports the *original* utilization (`horizontal-pod-autoscale.md:160-202`).
- **[G]** If some metrics can't be fetched, scale-down is skipped (`horizontal-pod-autoscale.md:204-211`).
- **[G] Defaults:** 300 s scale-down stabilization; no stabilization on scale-up; at most 4 Pods or 100% added per 15 s (`horizontal-pod-autoscale.md:461-486`). So actual scaling differs from the raw ratio.
- **[P]** Slow startup means scale-up is damped, and the extra capacity arrives late.

### 7. Least-privilege networking

- **[P]** NetworkPolicy has no effect without a network plugin that supports it (`concepts/services-networking/network-policies.md:47-49`). `endPort` and SCTP support also vary by plugin (`network-policies.md:264-273,301-307`).
- **[G] Isolation:** a Pod becomes isolated for ingress or egress only when a selecting policy lists that type in `policyTypes`. Allowed traffic is then the additive union of the matching rules, with replies implied (`network-policies.md:59-77`).
  - Egress-only and deny-egress policies must list `Egress` explicitly (`reference/kubernetes-api/policy-resources/network-policy-v1.md:67`).
  - Traffic to and from the Pod's own node is always allowed (`network-policies.md:30-36`).
- **[G] Both ends:** the source's egress policy *and* the destination's ingress policy must both allow a connection (`network-policies.md:79-81`).
- **[C]** Start with default-deny for ingress and egress (`network-policies.md:236-262`). Then allow:
  - ingress from the ingress or client namespace on the API port;
  - egress from the API to the database port;
  - ingress on the database from the API.
- **DNS [N]:** the docs supplied contain no DNS allow example. *Inference:* once egress is denied, DNS must be explicitly allowed, or name lookups fail.
- **[N]** Pods created before the plugin processes a policy "may be started unprotected" (`network-policies.md:362-366`).

### 8. Secrets

- **[G]** base64 isn't protection. Secrets are "stored unencrypted" in etcd by default. Anyone with API or etcd access can read them, and so can anyone allowed to create Pods or Deployments in the namespace (`concepts/configuration/secret.md:34-40`).
- **[C]** Keep plaintext-equivalent Secrets out of Git.
- **Encryption at rest:** configure `EncryptionConfiguration`. Without `--encryption-provider-config`, or with `identity` listed first, there's no encryption (`tasks/administer-cluster/encrypt-data.md:58-66,417-446`).
  - Existing data stays unencrypted until it's rewritten (`encrypt-data.md:139-143`).
  - With KMS, remove the `identity` fallback after migration (`tasks/administer-cluster/kms-provider.md:334-337`).
  - Restrict the config file, since it holds the keys (`encrypt-data.md:417-422`).
- **RBAC:** use least-privilege RBAC (`secret.md:45-46`). `list` and `watch` also reveal Secret contents (`concepts/security/rbac-good-practices.md:95-98`). Workload-creation rights give implicit access to Secrets and ServiceAccounts, so enforce Baseline or Restricted Pod Security and separate namespaces (`rbac-good-practices.md:102-120`).

### 9. Storage reclaim

- **[G]** Dynamically provisioned PVs take the StorageClass `reclaimPolicy` at creation, and the default is `Delete` (`concepts/storage/storage-classes.md:128-135`). Otherwise "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`).
  - *Inference:* changing the class doesn't change existing PVs; patch each PV.
- **Retain:** after the PVC is deleted, the PV is "released." Its data remains, and cleanup is manual (`persistent-volumes.md:185-199`).
- **Delete:** removes both the PV and the external storage asset, for plugins that support it (`persistent-volumes.md:203-206`).
- **PVC deletion versus StatefulSet deletion or scaling:** deleting a PVC triggers the reclaim policy. StatefulSet PVC retention (`whenDeleted` / `whenScaled`, default `Retain`) needs the `StatefulSetAutoDeletePVC` feature gate. It applies only to StatefulSet deletion or scale-down, not to node-failure replacement (`concepts/workloads/controllers/statefulset.md:387-424`; `tasks/run-application/run-replicated-stateful-application.md:457-459`).
- **[C]** Use `Retain` for database volumes.
- **[N]** Whether the provisioner releases the underlying storage varies (`run-replicated-stateful-application.md:524-529`).

### 10. Prioritized checklist

1. Move Secrets out of Git, enable and verify encryption at rest, then audit RBAC for get, list, watch and create-Pod rights.
2. Confirm the CNI enforces NetworkPolicy, then apply default-deny with explicit allows (including DNS). Test both ends of every connection.
3. Set the Deployment to `maxUnavailable: 0`, `maxSurge: 1`. Keep the PDB, with `unhealthyPodEvictionPolicy: AlwaysAllow`, and rehearse a node drain.
4. Add startup, readiness and liveness probes sized from measured startup time.
5. Add a `preStop` hook and set `terminationGracePeriodSeconds` from measured request length.
6. Set CPU requests and memory limits, and decide on CPU limits after load tests.
7. Set HPA `minReplicas` of at least 6. Review stabilization and scale-up policies against startup time.
8. Add zone and host topology spread constraints, and run a zone-loss game day.
9. Patch existing database PVs to `Retain` and verify the backup and restore path.

**Limits that still need validation, because the docs don't guarantee them:**
- That 30 s, or any grace period, finishes long requests.
- How fast load balancers actually stop sending to terminating endpoints.
- Where replacements get scheduled when a zone is lost.
- That the CNI enforces policies, including `endPort`.
- That DNS keeps working after egress denial.
- That the cluster has surge and zone capacity.
- How the provisioner handles deletion.
- How long HPA takes to respond, given slow startup.