# Decision memo: API Deployment hardening review (Kubernetes v1.32 docs)

**Verdict:** Do not approve the design as proposed. Two settings conflict with each other: `minAvailable: 5` and `maxUnavailable: 2`. Three settings are unsafe defaults or rest on unstated assumptions: default-allow networking, base64 Secrets in Git, and a Delete reclaim policy. The 30-second grace period is also not proven to be long enough for long requests.

Citations are `docs/<path>:<lines>`. Labels: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs. Points I reasoned out rather than read are marked *inference*.

---

### 1. PDB `minAvailable: 5`
- **Node failure:** A node failure is an *involuntary* disruption (`concepts/workloads/pods/disruptions.md:23-65`). **[G]** A PDB cannot prevent it, but the lost Pods do count against the budget (`disruptions.md:130-131`). If a node holding two replicas fails, only four remain, and the PDB guarantees nothing here.
- **Node drain:** `kubectl drain` uses the Eviction API, which respects the PDB and retries rejected evictions until success or timeout (`disruptions.md:107-121`). An eviction is allowed only if at least five selected Pods are still available afterwards (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:70-72`). With six replicas, that allows one eviction at a time (`disruptions.md:123-125`). *Inference:* if one Pod is already unready, the drain stalls. By default a drain waits for Pods to become healthy, and the docs recommend the `AlwaysAllow` unhealthy-pod eviction policy (`disruptions.md:138-141`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:61-64`).
- **Rolling update:** Pods taken down by a rollout count against the budget, but Deployments are not limited by PDBs (`disruptions.md:133-136`). **[G]** With `maxUnavailable: 2`, availability may drop to 4 of 6 (`concepts/workloads/controllers/deployment.md:327-332, 1189-1199`). That breaks the intent of `minAvailable: 5`.
- **Recommendation [C]:** Set `maxUnavailable: 0` and `maxSurge: 1`. This is valid because only *both* being 0 is forbidden (`deployment.md:1194, 1203-1206`). Terminating Pods are not counted as available, so expect extra resource use during the grace period (`deployment.md:327-332`). Do not raise `minAvailable` to 6, because that makes every drain impossible (`tasks/run-application/configure-pdb.md:157-161`).

### 2. Zone spreading
Use `topologySpreadConstraints` with `topologyKey` set to the node's zone label, `maxSkew: 1`, and a selector that matches the Deployment's Pods. **[G]** Under `DoNotSchedule`, `maxSkew` limits how far any zone can exceed the *global minimum*. Under `ScheduleAnyway`, the scheduler only prefers placements that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:78-93`).

If `minDomains` is unset, it behaves as 1. If it is set (it requires `DoNotSchedule`) and there are fewer eligible domains than that, the global minimum is treated as 0. The scheduler then won't put more than `maxSkew` Pods in the remaining domains (`topology-spread-constraints.md:113-115`; `reference/kubernetes-api/workload-resources/pod-v1.md:249`).

**Zone unavailable:** Topology domains are discovered only from existing nodes (`topology-spread-constraints.md:607-623`). *Inference:* a zone with no nodes is not considered. With `DoNotSchedule` plus `minDomains: 3`, replacement Pods can stay Pending. With `ScheduleAnyway`, they pack into the surviving zones. Spread is not maintained after Pods are removed, for example on scale-down (`topology-spread-constraints.md:607-609`).

**Recommendation:** Use a zone constraint with `ScheduleAnyway`, or with `DoNotSchedule` and no `minDomains`, so the service keeps capacity during a zone outage. Use a separate node-level constraint (`topology-spread-constraints.md:380-383`). Test the zone-loss behaviour **[N]**.

### 3. Probes for slow startup
- **[G]** While a startup probe is defined, all other probes are disabled until it succeeds. If the startup probe fails, the container is killed and its restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:476-500`).
- **[G]** A liveness probe failure kills the container. A readiness probe failure removes the Pod IP from Service endpoints, which is when traffic stops. Readiness starts as `Failure` before its initial delay (`pod-lifecycle.md:476-500`).
- **[C]** Follow the documented pattern: a startup probe with `failureThreshold × periodSeconds` covering the worst-case startup time (the example uses 30×10 s = 300 s). Add a strict liveness probe and a separate readiness probe that checks whether the app can serve (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-340`). The actual startup time is **[N]**.

### 4. Termination
**[G]** The sequence is as follows:
1. The Pod is marked Terminating and the grace clock starts.
2. `preStop` runs inside that clock (default 30 s). If `preStop` is still running when the clock expires, the kubelet grants a one-off 2-second extension.
3. TERM is sent to the containers in arbitrary order.
4. When the grace period ends, SIGKILL is sent (`pod-lifecycle.md:561-577, 580-640`).

Endpoint removal happens *at the same time* as shutdown, not before it. Terminating endpoints stay in EndpointSlices with `ready=false` and `serving` showing the Pod's actual readiness (`pod-lifecycle.md:612-631`; `concepts/services-networking/endpoint-slices.md:102-117`). Kube-proxy forwards to terminating endpoints only under `externalTrafficPolicy: Local` when all local endpoints are terminating (`reference/networking/virtual-ips.md:621-642`).

**30 s is not guaranteed** to finish long requests, and `preStop` consumes part of it (`pod-lifecycle.md:597-600`). **[C]** Set `terminationGracePeriodSeconds` above the longest request time plus the `preStop` delay. Request duration is **[N]**.

### 5. Resources
**[G]**
- CPU limits are enforced by throttling.
- Memory limits are enforced reactively by OOM kills, and only under memory pressure, so usage can briefly exceed the limit (`concepts/configuration/manage-resources-containers.md:36-61`).
- If any container lacks the relevant request, the Pod's CPU utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-103`).
- Utilization is a percentage of requested CPU (`reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v1.md:92`).

**[C]** Set CPU requests on every container, including sidecars, and set memory limits. Treat CPU limits carefully, because throttling can make long requests even longer. That last point is *inference*.

### 6. HPA behaviour
**[G]**
- Pods count as not-yet-ready within the initial readiness delay (default 30 s) and the CPU initialization period (default 5 min) (`horizontal-pod-autoscale.md:167-178`).
- Pods with missing metrics are assumed to use 100% of target on scale-down and 0% on scale-up. Not-yet-ready Pods are assumed to use 0% on scale-up.
- The ratio is then recomputed. If the result reverses direction or falls within tolerance, the HPA does nothing.
- The status still reports the *raw* average (`horizontal-pod-autoscale.md:180-202`).
- The default scale-down stabilization window is 300 s. Scale-up has no window and is limited to the greater of 100% or 4 Pods every 15 s (`horizontal-pod-autoscale.md:457-486`).

These are the reasons scaling can differ from the raw ratio. Slow startup lengthens the period in which new Pods dampen scale-up. Set HPA `minReplicas` to at least 6 so it is consistent with the PDB (*inference*).

### 7. Network policy
**[P]** NetworkPolicy has no effect unless the network plugin implements it (`concepts/services-networking/network-policies.md:47-49, 92-94`).

**[G]**
- Pods are non-isolated by default. A policy whose `policyTypes` includes Ingress or Egress isolates the Pod in that direction.
- Policies are additive (a union), so evaluation order doesn't matter.
- A connection needs *both* the source's egress and the destination's ingress to allow it. Replies are allowed implicitly (`network-policies.md:59-81`).

**[C]** Apply default-deny for both directions (`network-policies.md:256-262`). Then add:
- ingress to the API from the ingress or load-balancer Pods only;
- egress from the API to the database Pods or CIDR on the database port;
- ingress on the database side from the API (`network-policies.md:120-140`).

**DNS:** Default-deny egress also blocks DNS. *Inference:* add an explicit DNS egress rule. The docs I searched do not give a DNS-specific policy example **[N]**.

### 8. Secrets
Base64 is not protection. Base64 values are "obscured but not secret" (`concepts/configuration/secret.md:305-307`), so committing them to Git exposes the values.

**[G]** By default, Secrets are stored unencrypted in etcd. Anyone who can create Pods in the namespace, including indirectly through a Deployment, can read every Secret in it (`secret.md:35-41`).

Required steps (`secret.md:42-53`; `tasks/administer-cluster/securing-a-cluster.md:253-265`):
- **[P]** Enable encryption at rest.
- Use least-privilege RBAC. `list` and `watch` reveal Secret contents just as `get` does (`concepts/security/rbac-good-practices.md:95-98`).
- Restrict which containers can access each Secret.
- Consider an external secret store.

Permission to create workloads grants implicit access to the namespace's Secrets and to its service accounts. Enforce Pod Security Baseline or Restricted (`rbac-good-practices.md:102-120`).

### 9. Storage reclaim
**[G]**
- Dynamically provisioned PVs inherit the StorageClass `reclaimPolicy`, which defaults to `Delete`. Manually created PVs keep whatever policy they were given at creation (`concepts/storage/storage-classes.md:128-135`).
- Existing PVs must be edited or patched individually (`concepts/storage/persistent-volumes.md:203-210`). *Inference:* changing the class affects only PVs created after the change.
- **Delete** removes both the PV and the backend storage asset, enforced by finalizers (`persistent-volumes.md:203-210, 321-328`).
- **Retain** leaves the PV in a "Released" state after its PVC is deleted. An admin must then clean up and delete it manually (`persistent-volumes.md:187-199`).
- StatefulSet `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) applies *only* when the StatefulSet is deleted or scaled down, not when a node fails (`concepts/workloads/controllers/statefulset.md:387-423`).

Deleting a PVC is what triggers the PV's reclaim policy. For database data, use a Retain class and patch any PVs that already exist.

### 10. Prioritized checklist
1. **Secrets:** Remove plaintext Secrets from Git and rotate them. Enable encryption at rest. Tighten RBAC and Pod Security (Q8).
2. **Storage:** Patch existing database PVs to Retain and create a Retain StorageClass (Q9).
3. **Rollout:** Change the strategy to `maxSurge: 1`/`maxUnavailable: 0`. Keep `minAvailable: 5` with `AlwaysAllow`. Set HPA `minReplicas` ≥ 6 (Q1, Q6).
4. **Resources:** Set CPU requests and memory limits on all containers (Q5).
5. **Probes:** Add startup, readiness and liveness probes sized from measured startup time (Q3).
6. **Termination:** Add a `preStop` hook and a grace period longer than the longest request (Q4).
7. **Zones:** Add zone and node spread constraints and run a zone-loss drill (Q2).
8. **Network:** Confirm the CNI supports NetworkPolicy. Roll out default-deny plus allow rules, including DNS, and test that the API can still reach the database (Q7).
9. **Validate:** Run a test drain and check that only one Pod is evicted at a time. Check HPA behaviour under load.

**Limits that still need application or cluster validation (not guaranteed by these docs):**
- whether in-flight long requests finish within the grace period, and whether the app handles SIGTERM correctly;
- the actual worst-case startup time and probe endpoint behaviour;
- the CNI's NetworkPolicy support and the DNS egress requirements;
- whether node autoscaling respects topology spread and recovers after a zone loss (`topology-spread-constraints.md:615-623`);
- whether external load balancers drain connections correctly (`virtual-ips.md:570-583`);
- database failover behaviour, which these docs do not cover;
- whether involuntary failures (Q1) can take availability below five Pods. The PDB cannot prevent this.