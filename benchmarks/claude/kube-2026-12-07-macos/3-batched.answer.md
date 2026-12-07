# Decision memo: production readiness of the six-replica API (Kubernetes v1.32 docs)

**Verdict:** Not ready as proposed. Three parts of the design work against each other: the PDB, the rollout settings and the network and Secret posture. Paths below are relative to `docs/`.

**Key:** **[G]** = documented guarantee or behaviour · **[C]** = a configuration choice · **[P]** = prerequisite · **[N]** = the docs do not establish this

---

**1. PDB `minAvailable: 5`**
- **Node failure:** **[G]** The PDB does not protect against involuntary disruptions, but they still count against the budget (`concepts/workloads/pods/disruptions.md:130-131`). A budget "does not truly guarantee" the minimum. One node failure while the app is already at the minimum takes it below five (`tasks/run-application/configure-pdb.md:148-154`).
- **Node drain:** **[G]** The PDB is honoured only by tools that call the Eviction API, such as `kubectl drain`, which retries rejected evictions (`disruptions.md:107-121`). With six desired replicas, it allows one eviction at a time (`configure-pdb.md:131-132`). By default, a drain waits for Pods to become healthy. The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:138-141`).
- **Rolling update:** **[G]** Deployments are not limited by PDBs during rollouts, although Pods taken down by a rollout do count against the budget (`disruptions.md:133-136`). `maxUnavailable: 2` lets availability drop to four (`concepts/workloads/controllers/deployment.md:1191-1199`). This contradicts the intent of the PDB, and a drain that runs during a rollout will stall.
- **Recommendation:** **[C]** Use `maxUnavailable: 0` with `maxSurge: 1` (only one of the two may be 0; `deployment.md:1194,1205`). Set `minReadySeconds` so a new Pod must stay ready before it counts as available (`deployment.md:1325-1328`). Add `unhealthyPodEvictionPolicy: AlwaysAllow`. **[P]** Surge needs spare capacity for a seventh Pod.

**2. Zone spreading**
- **How the fields work:** `topologyKey` is a node label, and each distinct value of it forms a domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`). Under `DoNotSchedule`, `maxSkew` is the largest allowed difference between any domain and the global minimum. Under `ScheduleAnyway`, the scheduler only gives preference to placements that reduce skew (`:82-93,124-126`). `DoNotSchedule` leaves a Pod Pending when the constraint can't be met (`:292-295`).
- **Recommendation:** **[C]** Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`. That gives 2/2/2 across three zones.
- **When a zone is unavailable:** With `DoNotSchedule`, replacement Pods may stay Pending, so the app runs with four Pods. `ScheduleAnyway` places them in the surviving zones but accepts the skew (`:345-350,422-423`). Prefer `ScheduleAnyway` for zones, or a larger `maxSkew`, if capacity matters more than strict balance.
- **Limits:** **[G]** Balance is not maintained when Pods are removed, and there is no automatic rebalancing (`:605-611`). Domains are known only from existing nodes, so a node group scaled to zero is invisible to the scheduler (`:614-619`). **[N]** The docs do not spell out exactly how skew is computed while a whole zone's nodes are NotReady.

**3. Probes for slow startup**
- **Startup probe:** **[G]** While a startup probe is defined, the other probes are disabled until it succeeds. If it fails, the container is killed and restarted under its restart policy (`concepts/workloads/pods/pod-lifecycle.md:492-497`). **[C]** Size `failureThreshold × periodSeconds` to cover the worst-case startup time. The docs' example of 30×10 gives 300 seconds (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **Readiness probe (when traffic stops):** A failure removes the Pod from Service endpoints without restarting it (`pod-lifecycle.md:485-490`; `…probes.md:419-421`). Readiness runs for the container's whole life (`…probes.md:360-362`).
- **Liveness probe (when a container restarts):** After `failureThreshold` consecutive failures, the container is restarted (`…probes.md:412-418`).
- **Ordering:** Readiness and liveness do not depend on each other. Delay them with a startup probe or `initialDelaySeconds` (`…probes.md:364-368`). **[C]** Give liveness a higher `failureThreshold` than readiness, so a Pod is taken out of traffic before it is killed (`…probes.md:20-21`).

**4. Termination**
- **[G]** The order is: the Pod is marked Terminating with a deadline, the `preStop` hook runs, and SIGTERM goes to PID 1 in each container in arbitrary order (`pod-lifecycle.md:584-610`).
- **[G]** The 30-second default grace period covers `preStop` as well. A hook that is still running gets one 2-second extension (`:591-601`). When the period expires, remaining processes get SIGKILL (`:636-639`; `:572-573`).
- **[G]** Endpoint removal is evaluated in parallel with shutdown. Terminating endpoints stay listed with `ready=false`, and a separate `serving` condition supports draining (`:612-631`).
- **Is 30 seconds enough?** No, 30 seconds is not guaranteed to finish long requests. **[C]** Set `terminationGracePeriodSeconds` above the longest request time plus the `preStop` delay. **[N]** How fast load balancers stop sending traffic, and how the app handles SIGTERM, have to be validated.

**5. Resources**
- **[G]** A CPU limit is enforced by throttling. A memory limit is enforced reactively by an OOM kill under memory pressure (`concepts/configuration/manage-resources-containers.md:43-53`). If only a limit is set, it is copied into the request (`:63-66`).
- **[G]** HPA utilization is measured as a percentage of the request. If any container lacks a CPU request, utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-101,258-260`).
- **[C]** Set CPU and memory requests on every container, and set a memory limit. Treat a CPU limit with care: throttling could slow startup and long requests.

**6. HPA behaviour**
- **[G]** The HPA scales by `ceil(current × ratio)`, with a tolerance of 0.1 (`horizontal-pod-autoscale.md:135-147`). Pods being deleted are ignored, and failed Pods are discarded (`:156-158`).
- **[G]** Pods with missing metrics are set aside. They are counted as 100% for a scale-down and 0% for a scale-up (`:160-161,183-186`).
- **[G]** Not-yet-ready Pods are set aside for CPU and assumed to use 0% when scaling up. This depends on the 30-second readiness delay and the 5-minute CPU initialization period (`:163-178,188-191`). If the recomputed ratio reverses direction or falls within tolerance, nothing happens (`:193-197`). The status still reports the raw value (`:199-202`).
- **[G]** Scale-down stabilization defaults to 300 seconds and uses the highest recommendation in that window. Scale-up has no window (`:213-218,480-486`).
- **Effect here:** Slow startup means new Pods dampen scale-up, so set `minReplicas` with that in mind.

**7. Network least privilege**
- **[P]** NetworkPolicy needs a network plugin that enforces it. Without one, policies have no effect (`concepts/services-networking/network-policies.md:16,47-49`).
- **[G]** Ingress and egress isolation are independent. A Pod becomes isolated in a direction once any policy that selects it lists that direction in `policyTypes` (`:53-73`). Policies are additive unions and never conflict (`:75-77`). Both the source Pod's egress and the destination Pod's ingress must allow a connection (`:79-81`). Traffic from the Pod's own node is always allowed (`:35-36,70-71`).
- **[C]** Start with default-deny for both directions (`:254-268`). Then allow:
  - ingress only from the ingress or gateway Pods
  - egress to the database on its port, with a matching ingress rule on the database side
  - egress to DNS, which the docs recommend alongside default-deny (`concepts/security/multi-tenancy.md:217-220`)
- **[N]** Enforcement is not instant (`network-policies.md:362-380`), and protocols other than TCP, UDP and SCTP vary by plugin (`:275-279`).

**8. Secrets**
- **[G]** Base64 is not protection: it is "obscured but not secret" (`concepts/configuration/secret.md:306-307`). Secrets are stored unencrypted in etcd by default (`:36-37`).
- **[G]** Anyone who can create Pods in a namespace, including indirectly by creating a Deployment, can read every Secret in that namespace (`:38-40`).
- **[C]** Enable encryption at rest, use least-privilege RBAC, limit Secret access to specific containers, and consider an external Secret store (`:42-48`). Use separate namespaces (`:667-673`). The `identity` provider gives no confidentiality (`tasks/administer-cluster/encrypt-data.md:64-66`). Remove the Secrets from Git.

**9. Storage reclaim**
- **[G]** Dynamically provisioned PVs take the StorageClass `reclaimPolicy` when they are created, and it defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`). Existing PVs have to be edited or patched individually (`concepts/storage/persistent-volumes.md:205-209`). **[N]** No document explicitly says that changing a class leaves existing PVs unchanged. That follows from the policy being applied when a PV is created, so verify each PV.
- **[G]** With `Retain`, deleting the PVC leaves the PV "Released" with its data, and an administrator reclaims it by hand. With `Delete`, both the PV and the backing storage are removed (`persistent-volumes.md:180-207`).
- **[G]** Deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, with `Retain` as the default) controls PVC deletion and needs a feature gate (`:391-414`).
- **[C]** Use `Retain` for database volumes.

**10. Prioritized checklist**
1. Encrypt Secrets at rest, move them out of Git, and tighten RBAC, including who can create Pods and Deployments (Q8).
2. Set PV reclaim to `Retain` for the database, and check each existing PV (Q9).
3. Apply default-deny NetworkPolicy with DNS, ingress and database allowances, after confirming the plugin enforces it (Q7).
4. Set the rollout to `maxUnavailable: 0`, `maxSurge: 1` and `minReadySeconds`, and add `AlwaysAllow` to the PDB (Q1).
5. Add the startup, readiness and liveness probes. Set the grace period above the longest request time, with a `preStop` drain (Q3, Q4).
6. Set requests on every container, then the HPA `minReplicas`/`maxReplicas` and the downscale window (Q5, Q6).
7. Add the zone spread constraint, then run a drain drill and a zone-loss drill (Q2).

**Limits that still need validation** (not guaranteed by these docs)
- Whether the app finishes its longest request within the grace period, and whether load balancers respect terminating endpoints in practice.
- The real worst-case startup time, which sizes the startup probe.
- Whether the cluster has spare capacity to surge and to absorb a lost zone.
- Whether the network plugin enforces NetworkPolicy, and how quickly.
- Whether the HPA's CPU signal tracks the load from long requests.
- Database failover behaviour and connection limits as Pods scale.
- Whether any involuntary failure while at five replicas is acceptable, since no PDB can prevent it.