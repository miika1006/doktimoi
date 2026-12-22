I have enough evidence and am writing the memo now.

# Decision memo: API Deployment production design (Kubernetes v1.32 docs)

**Verdict:** Not ready to approve. Four parts of the proposal conflict with the docs: a PDB of `minAvailable: 5` with `maxUnavailable: 2`, base64 Secrets kept in Git, default-allow networking, and a 30 s grace period assumed to be enough. Paths below are relative to `docs/`. Tags: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs.

---

### 1. Does the PDB guarantee five available replicas?

**No, in none of the three cases.**

- **Node failure.** A hardware failure or a node leaving the cluster is an involuntary disruption (`concepts/workloads/pods/disruptions.md:26-34`). **[G]** PDBs cannot prevent involuntary disruptions, although those disruptions do count against the budget (`disruptions.md:130-131`).
- **Node drain.** `kubectl drain` uses the Eviction API, which respects PDBs. Evictions may be temporarily rejected and are retried until done or until a timeout (`disruptions.md:107-116`). With 6 replicas and `minAvailable: 5`, only one voluntary eviction can happen at a time (`disruptions.md:118-121`). **[P]** This only holds if the tooling calls the Eviction API instead of deleting Pods directly (`disruptions.md:103-105`).
  - By default, a drain waits for Pods to become healthy. The docs recommend setting the `AlwaysAllow` unhealthy-pod eviction policy so a drain is not blocked by misbehaving Pods (`disruptions.md:138-141`).
- **Rolling update.** Pods taken down by a rollout count against the budget, but Deployments are not limited by PDBs during rolling upgrades (`disruptions.md:133-136`). With `maxUnavailable: 2`, the Deployment may go down to 4 available Pods, which breaks the five-replica assumption.

**Recommendation [C]:** set `maxUnavailable: 0` and `maxSurge: 1`.
- `maxSurge` and `maxUnavailable` cannot both be 0. Both default to 25%; percentages round down for `maxUnavailable` and up for `maxSurge` (`concepts/workloads/controllers/deployment.md:1189-1208`).
- Combined with a readiness gate (Q3), this keeps at least 6 Pods available during a rollout.
- `minAvailable: 5` of 6 makes every drain serial. Confirm that is acceptable for maintenance windows. **[N]** The docs do not establish how long that will take.

### 2. Spreading replicas across zones

Use `topologySpreadConstraints` with `topologyKey: topology.kubernetes.io/zone` and `maxSkew: 1`.
- `topologyKey` is a node label key. Nodes with the same label value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:120-125`).
- `maxSkew` must be greater than 0.
  - Under `DoNotSchedule` (the default), it is the maximum allowed difference between a domain's count and the global minimum (`:80-91`).
  - `DoNotSchedule` leaves a Pod unscheduled if placing it would break the constraint. `ScheduleAnyway` still schedules the Pod but prefers placements that lower the skew (`:127-129`, `:350-354`). That preference is weighed together with other scheduling priorities.

**[N] What the docs do not guarantee:**
- Spread is not maintained when Pods are removed; a scale-down can leave zones unbalanced (`:607-611`).
- Zones are discovered only from existing nodes. A zone with zero nodes is not considered at all (`:614-619`).
- The docs do not describe exactly what happens when a zone goes down. **Inference:** with `DoNotSchedule` and `maxSkew: 1`, replacement Pods could stay Pending rather than pile into the surviving zones; with `ScheduleAnyway`, they would schedule but unevenly.

**Recommendation [C]:** use `DoNotSchedule` for the zone constraint, plus a separate `ScheduleAnyway` constraint on hostname. `minDomains` is only allowed with `DoNotSchedule` (`:101-109`). Test a zone outage before relying on this.

### 3. Probes for slow startup

- **Startup probe.** Use the same check as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup. The docs' example is 30 × 10 s = 300 s; if the probe never succeeds, the container is killed and handled by `restartPolicy` (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **[G] Liveness and readiness do not start** until the startup probe succeeds (`:31-35`). Their `initialDelaySeconds` also only begins counting after that (`:398-402`).
- **When traffic stops:** when readiness fails, the Pod's IP is removed from all matching Service endpoints. Before the initial delay, readiness defaults to `Failure` (`concepts/workloads/pods/pod-lifecycle.md:485-490`).
- **When a container restarts:** when the liveness probe fails, together with `restartPolicy` `Always` or `OnFailure` (`pod-lifecycle.md:504-510`).
- **[C]** Make liveness use a higher `failureThreshold` than readiness. Then a Pod is marked not-ready before it is killed (`probes.md:19-21`).

### 4. Termination order and the 30-second grace period

The order is:
1. The Pod is marked Terminating with a deadline.
2. `preStop` runs if defined. If it is still running when the grace period expires, the kubelet grants one extra 2 s.
3. SIGTERM (or the image's STOPSIGNAL) is sent to each container, in arbitrary order.
4. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:559-640`).

The default grace period is 30 s. **[G]** The `preStop` hook uses up the same grace period, so if it needs more time you must raise `terminationGracePeriodSeconds` (`:596-601`).

**Service endpoints:**
- At the same time as shutdown starts, the control plane evaluates removing the Pod from EndpointSlices.
- Terminating endpoints stay listed but with `ready=false`. Consumers that need connection draining should check the `serving` condition (`pod-lifecycle.md` same section; `concepts/services-networking/endpoint-slices.md:88-89, 104-108`).

**Is 30 s enough? Not guaranteed.** Nothing in the docs ties the grace period to how long requests take. **[C]** Set the grace period above the longest request time plus the `preStop` time. **[N]** The real request-duration distribution has to be measured.

### 5. Resources

- **Requests:** a container may use more than its request if the node has capacity (`concepts/configuration/manage-resources-containers.md:27-34`).
- **[G] CPU limits** are enforced by throttling and are a hard ceiling (`:43-46`).
- **[G] Memory limits** are enforced reactively by OOM kills, and only when the kernel detects memory pressure (`:48-54`).
- **HPA:** utilization is measured against requests (`tasks/run-application/horizontal-pod-autoscale.md:257-276`). If any container lacks the relevant request, CPU utilization is undefined and the HPA takes no action for that metric (`:99-102`). Pod-level summing can also hide one hot container (`:277-281`).

**Recommendation [C]:**
- Set CPU requests on every container.
- Set memory limits.
- Treat CPU limits as a choice: throttling can slow long requests and probe responses. Leaving them off is an inference, not a documented recommendation.

### 6. HPA behaviour

- **Not counted:** Pods being deleted are ignored and failed Pods are discarded.
- **Missing metrics:** Pods without metrics are set aside, then assumed to use 100% of the target on scale-down and 0% on scale-up.
- **Not-yet-ready Pods (CPU):** they are set aside, then assumed to use 0% when scaling up. "Not yet ready" is decided using `initial-readiness-delay` (30 s) and `cpu-initialization-period` (5 min) (`horizontal-pod-autoscale.md:150-195`).
- **[G]** If recomputing reverses the scaling direction or falls within tolerance, nothing happens. The status still reports the raw average (`:197-206`).
- **Default scale-down window:** 300 s, using the highest recommendation in that window. Scale-up has no stabilization window but is limited to 4 Pods or 100% every 15 s (`:480-486`).

So scaling differs from the raw ratio. Slow startup makes this matter more: new Pods count as 0% while they start.

### 7. Least-privilege networking

- **[G]** Pods accept all traffic in both directions until a policy selecting them lists `Ingress` or `Egress` in `policyTypes`.
- Once isolated, only traffic in the union of the policies' allow rules is permitted; policies are additive and order does not matter. Reply traffic is allowed implicitly. Ingress from the Pod's own node is always allowed (`concepts/services-networking/network-policies.md:51-77`).
- **[G] Both ends must allow a connection:** the source's egress policy and the destination's ingress policy (`:79-81`).

**Plan [C]:**
1. Default-deny both directions in the namespace (`:256-262`).
2. Allow ingress to the API from its Service clients.
3. Allow egress from the API to the database port, and ingress to the database from the API. The rule structure matches the docs' example (`:115-140`).
4. Allow egress to DNS.

**[N] DNS:** the searched docs give no DNS example. Allowing DNS is an inference from default-deny egress (`:236-242`); it would otherwise block name lookups.

**[P] CNI support:** a NetworkPolicy has no effect unless the network plugin implements it (`:47-49`).

### 8. Secrets

**No, base64 is not protection.** It is "obscured but not secret" (`concepts/configuration/secret.md:305-307`).
- **[G]** By default, Secrets are stored unencrypted in etcd. Anyone with API or etcd access can read them.
- Anyone who can create a Pod in the namespace can read any Secret in it, including indirectly by creating a Deployment (`secret.md:36-41`).

**Required [P]:**
- Encryption at rest, configured with an `EncryptionConfiguration`. An `identity` fallback still allows reading unencrypted data (`tasks/administer-cluster/encrypt-data.md:426-443`).
- Least-privilege RBAC, limiting Secrets to specific containers, and optionally an external secret store (`secret.md:44-49`).
- Treat Pod/Deployment create rights as Secret-read rights.
- Remove plaintext-equivalent Secret manifests from Git. Their handling outside the cluster is **[N]**.

### 9. Storage reclaim policy

- Dynamically provisioned PVs take the StorageClass's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`).
- The docs say that if the class is wrong, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`).
- **Inference:** changing the class therefore does not rewrite existing PVs. **[N]** The docs do not state this explicitly; patch each PV.

**Retain vs Delete:**
- **Retain:** deleting the PVC leaves the PV in "Released" state. It is not reusable, and an admin must clean up the PV, data and storage asset (`persistent-volumes.md:187-199`).
- **Delete:** removes both the PV and the external storage asset (`:203-206`). Finalizers make sure the backend volume is deleted first (`:325-328`).

**PVC deletion vs StatefulSet deletion/scaling:**
- Deleting or scaling down a StatefulSet does not delete its volumes. Deleting the PVCs may delete the volumes, depending on the reclaim policy (`tutorials/stateful-application/cassandra.md:241-247`).
- `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) applies only to StatefulSet deletion or scale-down, not to node-failure replacement (`concepts/workloads/controllers/statefulset.md:387-421`). The docs state it requires the `StatefulSetAutoDeletePVC` feature gate.

**Recommendation [C]:** use `Retain` for database volumes.

### 10. Prioritized rollout checklist

1. **Secrets:** enable encryption at rest, tighten RBAC including Pod-create rights, and remove base64 Secrets from Git (Q8).
2. **Storage:** patch database PVs to `Retain` and check the reclaim policy of existing PVs (Q9).
3. **Rollout:** set `maxUnavailable: 0`, `maxSurge: 1`, keep `minAvailable: 5`, set the PDB's `AlwaysAllow` unhealthy-pod eviction policy, and confirm drain tooling uses the Eviction API (Q1).
4. **Probes:** a startup probe sized to the worst-case startup time, readiness that gates traffic, and a more tolerant liveness probe (Q3).
5. **Shutdown:** a `preStop` hook, and a grace period above the longest request plus `preStop` time (Q4).
6. **Resources and HPA:** CPU requests on all containers, memory limits, and HPA behaviour reviewed against startup time (Q5–6).
7. **Zone spread:** constraints applied, then a zone-outage test (Q2).
8. **Networking:** confirm the CNI enforces NetworkPolicy, then default-deny plus allow rules including DNS, tested from both ends (Q7).

**Limits that still need validation, because the docs do not guarantee them:**
- **(a)** Actual request duration versus the grace period, and whether the load balancer honours the `serving` condition.
- **(b)** Actual worst-case startup time under CPU throttling.
- **(c)** That the CNI enforces policies, including DNS egress.
- **(d)** Pod placement during a real zone outage, and whether the node autoscaler is aware of zones.
- **(e)** How long drains take when only one Pod can be evicted at a time.
- **(f)** Whether the database tolerates connection churn during rollouts. This is not covered by these docs.