I have all the evidence I need, so here is the memo.

# Decision memo: API Deployment production design (Kubernetes v1.32 docs)

**Verdict: Do not approve this design as proposed.** Four parts conflict with the documentation: `maxUnavailable: 2` against `minAvailable: 5`, default-allow networking, base64 Secrets in Git, and the default `Delete` reclaim policy. Paths below are relative to `docs/`.

---

### 1. PDB `minAvailable: 5`

- **Guarantee:** a PDB only limits *voluntary* evictions made through the Eviction API. The API allows an eviction only if at least `minAvailable` Pods are still available afterwards (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:57-79`; `tasks/run-application/configure-pdb.md:106-146`).
- **Node failure:** not protected. Hardware failure, VM loss, kernel panic and network partition are involuntary disruptions. "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:21-65`, `:92-131`).
- **Node drain:** protected. `kubectl drain` uses the Eviction API, which may reject a request, and the tool retries (`disruptions.md:92-131`). With 6 replicas, only one Pod can be evicted at a time. If a Pod is unready, a drain can stall. The default `IfHealthyBudget` policy can block drains (`configure-pdb.md:242-278`). Deleting Pods or Deployments directly bypasses PDBs (`disruptions.md:21-65`).
- **Rolling update:** not protected. Rolling-update Pods "do count against the disruption budget, but workload resources (such as Deployment…) are not limited by PDBs" (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability can drop to 4 (`concepts/workloads/controllers/deployment.md:1183-1199`).
- **Recommendation:** set `maxUnavailable: 0` and `maxSurge: 1`. `maxSurge` cannot be 0 when `maxUnavailable` is 0 (`deployment.md:1201-1212`). If HPA can scale below 6, an absolute `minAvailable: 5` can block every drain. Setting `minAvailable` to the number of replicas blocks drains completely (`configure-pdb.md:157-161`). Consider `maxUnavailable: 1` in the PDB instead. *(Inference.)*

### 2. Zone spreading

- `topologyKey`: a node label. Nodes with the same value form one domain, and the scheduler tries to balance Pods across domains (`concepts/scheduling-eviction/topology-spread-constraints.md:95-126`).
- `maxSkew`: with `DoNotSchedule`, it is the largest allowed difference from the global minimum. With `ScheduleAnyway`, it only raises the preference for domains that reduce skew (`:76-93`).
- `DoNotSchedule` (the default) refuses placement. `ScheduleAnyway` still schedules and prefers lower skew (`:95-126`). That preference is weighed together with other scoring (`:335-354`).
- `minDomains` works only with `DoNotSchedule`. If fewer eligible domains exist than `minDomains`, the global minimum is treated as 0 (`:95-126`).
- **Recommendation:** `maxSkew: 1`, the zone label as `topologyKey`, `DoNotSchedule`, and `minDomains: 3`. When a zone is down, `DoNotSchedule` with `minDomains: 3` can leave replacement Pods Pending. That is the trade-off for strict spreading. *(Inference.)*
- **Known limits:** spreading is not kept when Pods are removed, so scale-down can leave zones unbalanced. A zone with zero nodes is unknown to the scheduler. Nodes without the key are skipped (`:605-623`, `:474-499`).

### 3. Probes for slow startup

- **startupProbe:** while it runs, all other probes are disabled. If it fails, the container is killed and restarted under the Pod's restart policy (`concepts/workloads/pods/pod-lifecycle.md:474-500`). Set `failureThreshold × periodSeconds` to cover the worst-case startup time. For example, 30 × 10 gives 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **readinessProbe:** when it fails, the Pod's IP is removed from all matching Service endpoints, so traffic stops but the container is not restarted (`pod-lifecycle.md:474-500`). It runs for the container's whole lifecycle (`configure-liveness-readiness-startup-probes.md:349-388`). Use it for temporary unavailability, for example when the database is unreachable.
- **livenessProbe:** when it fails, the container is restarted (`pod-lifecycle.md:474-500`). Readiness and liveness do not depend on each other (`configure-liveness-readiness-startup-probes.md:349-388`). Do not make liveness depend on the database. *(Inference.)*

### 4. Termination

The termination order is documented in `pod-lifecycle.md:584-610`, `:612-634` and `:634-645`:

1. The Pod is marked Terminating with a deadline.
2. `preStop` runs. The grace-period clock covers it, with one 2 s extension if it overruns.
3. SIGTERM is sent to PID 1, in arbitrary order across containers.
4. When the grace period expires, SIGKILL is sent.

At the same time, the endpoint is kept in EndpointSlices but marked `terminating`, with `ready=false`. `serving` still shows actual readiness. For `externalTrafficPolicy: Local`, kube-proxy may still send traffic to terminating endpoints (`concepts/services-networking/endpoint-slices.md:86-124`; `reference/networking/virtual-ips.md:619-642`).

**30 s is not guaranteed.** It is only the default. If `preStop` needs more time, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:584-610`). Set it from the measured length of the longest request plus the `preStop` delay.

### 5. Resources

- CPU limits are enforced by throttling. Memory limits are enforced reactively by OOM kills, and only under memory pressure (`concepts/configuration/manage-resources-containers.md:27-67`).
- If only a limit is set, the request copies the limit (`manage-resources-containers.md:27-67`).
- If any container lacks the relevant request, the Pod's CPU utilization is undefined and HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`).
- **Recommendation:** set CPU requests on every container, including sidecars, and set memory limits.

### 6. HPA behaviour

- **Missing metrics:** HPA assumes 100% of target on scale-down and 0% on scale-up.
- **Not-yet-ready Pods:** on scale-up, they are assumed to use 0%. The readiness window is 30 s and the CPU initialisation period is 5 min.
- If the corrected ratio reverses direction or falls within tolerance, HPA does nothing (`horizontal-pod-autoscale.md:167-202`).
- If a metric fails while the others suggest scale-down, scaling is skipped (`:204-218`).
- **Downscale stabilization:** 300 s, using the highest recommendation within that window. Scale-up has no window and is limited to 100% or 4 Pods per 15 s (`:455-497`).
- Together, these explain why the actual replica count differs from the raw ratio.
- Slow startup combined with the 5-minute CPU initialisation period means scale-up lags. *(Inference.)*

### 7. Networking

- Pods are non-isolated by default. A Pod becomes isolated for ingress or egress once a policy selecting it lists that direction in `policyTypes`.
- Allow rules are additive, as a union, so evaluation order does not matter.
- A connection needs both the source's egress and the destination's ingress to allow it (`concepts/services-networking/network-policies.md:51-81`).
- **Recommendation:** add default-deny ingress and egress (`:224-242`), then allow only:
  - ingress from the Service's clients on the API port;
  - egress to the database Pods or CIDR on the database port;
  - egress to DNS.
  The DNS Service `kube-dns` listens on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:158-181`). DNS egress is my inference; the policy docs I retrieved do not spell it out.
- The database side needs a matching ingress allow.
- **Prerequisite:** without a NetworkPolicy-capable plugin, policies have no effect (`network-policies.md:45-49`; `concepts/security/multi-tenancy.md:208-234`). Only TCP, UDP and SCTP are guaranteed (`network-policies.md:264-307`).

### 8. Secrets

- **No, base64 is not protection.** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and so can anyone who can create a Pod, or indirectly a Deployment, in the namespace (`concepts/configuration/secret.md:1-53`).
- Required steps (`secret.md:1-53`):
  - enable encryption at rest;
  - least-privilege RBAC;
  - restrict access to specific containers;
  - consider an external store.
- Encryption at rest is optional and must be enabled (`tasks/administer-cluster/securing-a-cluster.md:251-265`; `tasks/administer-cluster/encrypt-data.md:1-32`). Existing Secrets must be rewritten to become encrypted (`encrypt-data.md:590-615`).
- Workload-creation rights implicitly grant access to Secrets and to service accounts in the namespace (`concepts/security/rbac-good-practices.md:100-120`).
- Remove plaintext Secrets from Git. The docs do not cover Git practices; this follows from the points above. *(Inference.)*

### 9. Storage reclaim

- Dynamically provisioned PVs take the StorageClass `reclaimPolicy` when they are created. The default is `Delete` (`concepts/storage/storage-classes.md:126-135`).
- Existing PVs must be edited or patched one by one (`concepts/storage/persistent-volumes.md:201-210`). So changing the class does not change existing PVs. *(Inference.)*
- **Retain:** the PV becomes "released" and must be reclaimed manually. **Delete:** both the PV and the backing storage asset are removed (`persistent-volumes.md:185-210`).
- Deleting a PVC triggers the reclaim policy. Deleting or scaling down a StatefulSet does not, by default: `persistentVolumeClaimRetentionPolicy` defaults to `Retain` for both `whenDeleted` and `whenScaled`. It applies only to deletion or scale-down, not to replacing a failed Pod (`concepts/workloads/controllers/statefulset.md:387-424`).
- **Recommendation:** use `Retain` for database volumes.

### 10. Prioritized checklist

1. Encrypt Secrets at rest, rewrite existing Secrets, remove them from Git, and tighten RBAC, including who can create Pods or Deployments (Q8).
2. Set `reclaimPolicy: Retain` and patch existing database PVs (Q9).
3. Deploy default-deny plus explicit allows, after confirming CNI support. Test DNS and database paths from both ends (Q7).
4. Set `maxUnavailable: 0` and `maxSurge: 1`. Reconcile the PDB with HPA `minReplicas` and test a drain (Q1).
5. Add zone spreading with `minDomains: 3` and test losing one zone (Q2).
6. Add startup, readiness and liveness probes (Q3).
7. Add `preStop` and a grace period sized to real requests (Q4).
8. Set CPU and memory requests and limits on every container (Q5).
9. Load-test HPA (Q6).

**Limits that still need validation**, because the docs do not guarantee them:

- Worst-case startup time, which sets `failureThreshold × periodSeconds`.
- The longest request duration, which sets the grace period. 30 s is a default, not a promise.
- Whether the CNI enforces NetworkPolicy, including non-TCP behaviour.
- Whether the storage provisioner really keeps assets under `Retain`.
- Node autoscaler awareness of zones.
- Capacity with one zone down, since a PDB does not cover node or zone failure.
- Whether the database tolerates connection churn during rollouts.