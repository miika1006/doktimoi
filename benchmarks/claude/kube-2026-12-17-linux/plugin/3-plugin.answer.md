# Decision memo: six-replica API Deployment on Kubernetes v1.32

**Verdict:** Do not approve this design as written. Five parts conflict with each other or depend on assumptions the docs do not support:
- The PDB is too tight for the 6-replica count.
- The rollout settings don't match the PDB.
- The 30-second grace period is not proven to be long enough.
- Networking is open by default.
- Secrets are stored in Git with only base64 encoding.

Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs. Statements marked *inference* are my own reasoning and have no citation.

### 1. Does the PDB keep five replicas available?
- **Node failure: no.** Hardware failures, lost VMs and network partitions are "involuntary disruptions" (`concepts/workloads/pods/disruptions.md:23-36`). PDBs cannot prevent these, although they do count against the budget (`disruptions.md:130-131`). The docs say plainly that a budget "does not truly guarantee" its minimum and protects only against voluntary evictions (`tasks/run-application/configure-pdb.md:148-155`). **[G, negative]**
- **Node drain: yes, as long as the drain goes through the Eviction API.** `kubectl drain` evicts Pods and retries requests that are rejected (`disruptions.md:107-115`). An eviction is allowed only if `minAvailable` Pods would still be available afterwards (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:70-72`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:60-63`). With 6 replicas and minAvailable 5, only one Pod can be evicted at a time. If one Pod is already unhealthy, the drain stalls. The docs recommend the `AlwaysAllow` unhealthy-pod eviction policy (`disruptions.md:138-141`).
- **Rolling update: no.** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-137`). With maxUnavailable: 2, the Deployment may drop to 4 available Pods (`concepts/workloads/controllers/deployment.md:1191-1199`). **[C conflict]**
- **Recommendation:** Use `maxUnavailable: 0` with `maxSurge: 1` (or more). maxUnavailable may be 0 only if maxSurge is not 0 (`deployment.md:1191-1194`). Terminating Pods are not counted as available, so expect extra Pods and extra resource use until their grace period ends (`deployment.md:327-332`). Keep minAvailable: 5 only if one-at-a-time drains are acceptable. Do not set minAvailable to 6: that blocks drains indefinitely (`configure-pdb.md:157-161`).

### 2. How should replicas be spread across zones?
- Use `topologyKey: topology.kubernetes.io/zone`. Nodes that share the same label value form one domain (`reference/kubernetes-api/workload-resources/pod-v1.md:226`).
- **maxSkew** is the largest allowed gap between a domain's matching Pod count and the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:83-93`).
- **DoNotSchedule** (the default) refuses any placement that would break the skew limit. The cluster can still end up imbalanced, but the scheduler won't make it *more* imbalanced (`pod-v1.md:230-233`).
- **ScheduleAnyway** treats the constraint as a preference only, weighed alongside other scoring (`topology-spread-constraints.md:350-354`).
- **[N]** If a zone becomes unavailable, nothing rebalances Pods automatically. There is no guarantee constraints stay satisfied as Pods are removed. Topology domains are known only from nodes that exist, so a node pool scaled to zero is invisible to the scheduler (`topology-spread-constraints.md:607-623`).
- *Inference:* With DoNotSchedule and maxSkew 1, replacement Pods may stay Pending while a zone is down.
- **Recommendation:** maxSkew 1 with DoNotSchedule, plus a zone-outage test.

### 3. Which probes fit slow startup?
- **Startup probe:** liveness and readiness probes do not start until it succeeds (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35`). Set `failureThreshold × periodSeconds` to cover the worst-case startup; for example 30 × 10 gives 300 seconds. If it never succeeds, the container is killed after that time (`…probes.md:313-347`).
- **When traffic stops:** a failed readiness probe sets Ready to false and the container keeps running (`…probes.md:413-423`). A Pod that is not Ready is removed from Service load balancers (`…probes.md:23-29`).
- **When a container restarts:** a startup or liveness probe that fails `failureThreshold` times in a row triggers a restart (`…probes.md:413-419`).
- **Recommendation:** Give liveness a higher failureThreshold than readiness (`…probes.md:19-21`). Liveness should only detect unrecoverable states such as deadlock (`…probes.md:37-41`). A slow database must not be a reason to restart the container.

### 4. What happens on termination, and is 30 seconds enough?
Order of events (`concepts/workloads/pods/pod-lifecycle.md:564-634`):
1. The Pod is marked Terminating and the grace-period clock starts.
2. The kubelet runs the preStop hook. If the hook is still running when the grace period expires, it gets one 2-second extension.
3. SIGTERM is sent to each container, in arbitrary order.
4. At the same time, the control plane starts removing the Pod from EndpointSlices. Terminating endpoints always show `ready=false`, while `serving` reports their actual readiness (`concepts/services-networking/endpoint-slices.md:102-117`).
5. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:636-640`).

preStop time counts against the same grace period; if preStop needs longer, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:596-601`).

**30 seconds is not guaranteed [N].** It is just the default. Whether long requests finish in time depends on the application. *Inference:* set the grace period to at least the longest request time plus preStop time plus margin.

### 5. CPU, memory and autoscaling
- **CPU limits** are enforced by throttling (`concepts/configuration/manage-resources-containers.md:43-46`).
- **Memory limits** are enforced reactively by OOM kills, which happen only when the kernel detects memory pressure (`manage-resources-containers.md:48-54`).
- **Missing CPU requests:** CPU utilization for the Pod is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`). Utilization is measured as a percentage of the requested CPU (`reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v1.md:92`). **[P]** CPU requests are required for every container.

### 6. HPA with missing metrics and not-yet-ready Pods
- The basic formula is `ceil(current × ratio)`, with a default tolerance of 0.1 around a ratio of 1 (`horizontal-pod-autoscale.md:129-148`).
- Pods with missing metrics and Pods that are not yet ready are set aside (`horizontal-pod-autoscale.md:159-165`). Pods being deleted are ignored.
- Not-yet-ready detection uses an initial readiness delay (default 30 seconds) and a CPU initialization period (default 5 minutes) (`horizontal-pod-autoscale.md:167-178`).
- Not-yet-ready Pods are assumed to use 0%, which dampens scale-up. If this recalculation reverses the direction, no action is taken. The status still reports the raw value (`horizontal-pod-autoscale.md:188-202`).
- Downscale stabilization defaults to 300 seconds (`horizontal-pod-autoscale.md:457-486`).
- *Inference:* slow startup plus the 5-minute initialization period will make scale-up lag behind load.

### 7. Least-privilege networking
- Pods are non-isolated by default. A policy whose `policyTypes` includes Ingress or Egress isolates the Pods it selects in that direction. Allowed traffic is the union of all applicable policies, and replies are implicitly allowed (`concepts/services-networking/network-policies.md:53-77`).
- A connection needs **both** the source's egress policy and the destination's ingress policy to allow it (`network-policies.md:79-81`).
- Start with default-deny (`network-policies.md:236-242`). Then allow the Service's clients to reach the API, and the API to reach the database port.
- Be careful with `ipBlock`: source IPs may be rewritten in ways the docs do not define (`network-policies.md:192-203`).
- **[P]** You need a network plugin that implements NetworkPolicy. Without one, policies have no effect (`network-policies.md:47-49`).
- **[N]** The documents I retrieved do not specify a DNS egress rule. *Inference:* once egress is isolated, DNS must be explicitly allowed.

### 8. Are base64 Secrets in Git safe enough?
**No.** Base64 is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default (`secret.md:35-44`).

Needed controls:
- **Encryption at rest** (`tasks/administer-cluster/securing-a-cluster.md:253-265`). Existing Secrets stay unencrypted until they are rewritten (`tasks/administer-cluster/encrypt-data.md:139-143`).
- **Least-privilege RBAC.** Anyone who can create Pods, or workloads such as Deployments, can read any Secret in that namespace and can use any ServiceAccount there (`secret.md:37-40`; `concepts/security/rbac-good-practices.md:102-120`).
- **No plaintext-equivalent Secrets in Git.**

### 9. StorageClass reclaim policy
- Dynamically provisioned PVs take their reclaim policy from the StorageClass when they are created; the default is Delete (`concepts/storage/storage-classes.md:128-135`).
- With **Delete**, both the PV and the storage asset are removed (`concepts/storage/persistent-volumes.md:203-210`). With **Retain**, the storage outlives its user and must be cleaned up separately (`concepts/storage/ephemeral-volumes.md:217-221`).
- Existing PVs "must be edited or patched after it is created" (`persistent-volumes.md:207-210`). *Inference:* changing the StorageClass does not change existing PVs.
- **StatefulSets:** deleting or scaling down a StatefulSet does not delete its volumes (`concepts/workloads/controllers/statefulset.md:49-55`). PVC retention policies are kept by default (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-145`). The `whenScaled: Delete` setting removes only the PVCs of Pods being scaled down (`statefulset.md:406-411`).
- **Deleting the PVC itself** is what triggers the PV's reclaim policy.
- Use Retain for database data.

### 10. Prioritized rollout and validation checklist
1. **Network plugin:** confirm it enforces NetworkPolicy. Then apply default-deny plus allow rules (API ingress, database egress, DNS), and test both ends of each connection.
2. **Secrets:** turn on encryption at rest and rewrite existing Secrets. Remove Secrets from Git. Restrict Secret read and Pod/workload create permissions with RBAC.
3. **Storage:** check the reclaim policy on existing PVs and patch them to Retain where needed.
4. **Resources:** set CPU and memory requests on every container. Decide on CPU limits knowing they cause throttling.
5. **Probes:** startup probe sized for the worst-case startup, a readiness probe, and a conservative liveness probe.
6. **Termination:** add a preStop hook and size the grace period to the longest request.
7. **Rollout:** maxUnavailable 0 / maxSurge 1, and a PDB with the `AlwaysAllow` unhealthy-pod eviction policy.
8. **Zone spread:** maxSkew 1 with DoNotSchedule.
9. **Failure drills:** one-node drain, node kill, zone loss, and a load spike for the HPA.

**Limits still to validate:**
- **Worst-case request duration and startup time** (application) **[N]**.
- **Zone-outage capacity and Pending behaviour** (cluster) **[N]**.
- **HPA reaction time** given the 5-minute CPU initialization period **[N]**.
- **NetworkPolicy and DNS behaviour** on the actual network plugin **[P/N]**.
- **Database tolerance for failover and reconnects** **[N]**.