# Decision memo: production API design (Kubernetes v1.32 docs)

**Decision: do not approve as proposed.** Change the rollout strategy, network policy, Secret handling and storage policy first. Derive probe, grace-period and resource values from measurements.

Labels: **[G]** documented behavior, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs. Paths are relative to `docs/`.

## 1. Disruption budget

**No, the PDB does not guarantee five available replicas.**

- **Node failure [G]:** PDBs cannot prevent involuntary disruptions, though these count against the budget. If a failed node hosts two replicas, four remain. (`concepts/workloads/pods/disruptions.md:130-131`; `tasks/run-application/configure-pdb.md:148-155`)
- **Drain [G]:** Evictions through the Eviction API are allowed only if five healthy Pods remain. With six healthy, that means one at a time. `kubectl drain` retries rejected requests until it finishes or times out. Direct deletion is not the protected path. (`tasks/run-application/configure-pdb.md:132-133`; `concepts/workloads/pods/disruptions.md:106-117`)
- **Rolling update [G]:** Deployments are not limited by PDBs during rollouts, but unavailable Pods still count against the budget. `maxUnavailable: 2` therefore permits four available. (`concepts/workloads/pods/disruptions.md:133-136`; `concepts/workloads/controllers/deployment.md:1194-1203`)

**Recommendation [C]:** use `maxUnavailable: 0` and `maxSurge: 1`. Surge needs spare capacity, and terminating Pods can push resource use above `replicas + maxSurge`. (`concepts/workloads/controllers/deployment.md:1205-1215,327-332`)

Set the HPA minimum to at least six. At five replicas, `minAvailable: 5` blocks drains. Consider `unhealthyPodEvictionPolicy: AlwaysAllow` so broken Pods do not block them either. (`tasks/run-application/configure-pdb.md:157-161`; `concepts/workloads/pods/disruptions.md:138-141`)

## 2. Zone spreading

**Target two replicas per zone [C]:** `maxSkew: 1` and `topologyKey: topology.kubernetes.io/zone`, plus a softer hostname constraint.

- `topologyKey` names the node label defining each domain. Consistent labels are a prerequisite **[P]**. (`concepts/scheduling-eviction/topology-spread-constraints.md:119-125,196-215,255-260`)
- With `DoNotSchedule`, `maxSkew` is the maximum difference between a target domain and the global minimum. Violating Pods are not scheduled. `ScheduleAnyway` only prefers lower skew. (`concepts/scheduling-eviction/topology-spread-constraints.md:83-93,127-129`)

**Zone loss:**

- Pods stay bound to unreachable nodes for five minutes by default **[G]**. (`concepts/scheduling-eviction/taint-and-toleration.md:274-282`)
- *Inference:* if the failed zone still counts as a domain with zero Pods, strict skew 1 blocks a third Pod in either surviving zone. Tainted nodes are counted by default. If its nodes are removed, only two domains remain and 3/3 is possible, unless `minDomains: 3` forces the global minimum to zero. (`concepts/scheduling-eviction/topology-spread-constraints.md:107-117,180-186,611-618`)

I recommend `ScheduleAnyway` if recovering capacity matters more than strict balance; otherwise accept Pending Pods. Neither option rebalances after Pods are removed. (`concepts/scheduling-eviction/topology-spread-constraints.md:605-610`)

## 3. Probes

- **Startup:** set `failureThreshold × periodSeconds` above the worst-case startup time. Liveness and readiness begin only after it succeeds **[G]**. If it never succeeds, the container is killed and handled under `restartPolicy`. (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:32-36,313-318,342-347`)
- **Readiness:** test the ability to serve. After `failureThreshold` consecutive failures, the Pod becomes unready and leaves Service load balancing, but the container keeps running. (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:24-30,412-423`)
- **Liveness:** detect only unrecoverable failure, such as deadlock. Reaching the threshold restarts the container, and poor probes can cause cascading failures. (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:38-48,412-419`)

*Recommendation (inference):* keep database availability out of liveness, since a database outage could otherwise restart every replica. Thresholds must come from measured startup times **[N]**.

## 4. Termination

1. Deletion records a deadline. The grace-period clock starts **before** `preStop` runs. (`reference/kubernetes-api/workload-resources/pod-v1.md:1008`)
2. The kubelet runs `preStop`, then has TERM sent to process 1 in each container. If the hook outlasts the grace period, there is a single two-second extension. (`concepts/workloads/pods/pod-lifecycle.md:589-605`)
3. Concurrently, the control plane updates EndpointSlices. Terminating endpoints are not removed immediately. They report `ready: false`, so load balancers do not use them for regular traffic, while `serving` exposes actual readiness for draining. (`concepts/workloads/pods/pod-lifecycle.md:613-637`)
4. At expiry, remaining processes receive SIGKILL. (`concepts/workloads/pods/pod-lifecycle.md:641-645`)

**Thirty seconds is a limit, not a completion guarantee.** Set the grace period above `preStop` time, plus the longest supported request, plus margin **[C]**. The application must handle TERM and finish open work **[P]**. Node-pressure eviction can ignore this setting entirely. (`concepts/scheduling-eviction/node-pressure-eviction.md:32-36`)

## 5. Resources

- **CPU request:** used for scheduling, and typically as a weighting under contention. (`tasks/configure-pod-container/assign-cpu-resource.md:153-159`; `concepts/configuration/manage-resources-containers.md:255-257`)
- **CPU limit:** a hard ceiling enforced by throttling. (`concepts/configuration/manage-resources-containers.md:43-46`)
- **Memory limit:** enforced reactively by OOM kills, so an overrun may not be killed immediately. (`concepts/configuration/manage-resources-containers.md:48-53`)
- **HPA:** utilization is a percentage of the request. If any container lacks the relevant request, the Pod's CPU utilization is undefined and the HPA takes no action for that metric. (`tasks/run-application/horizontal-pod-autoscale.md:89-103`)

If only a CPU limit is given, Kubernetes assigns a matching request. Set requests explicitly on every container, including sidecars **[C]**. (`tasks/configure-pod-container/assign-cpu-resource.md:227-230`)

## 6. Autoscaling

The raw calculation is `ceil(currentReplicas × currentMetric / desiredMetric)`. Results can differ because: (`tasks/run-application/horizontal-pod-autoscale.md:134-151`)

- No action is taken near a ratio of 1.0; the default tolerance is 0.1.
- Missing metrics count as 100% of target when scaling down and 0% when scaling up.
- Not-yet-ready Pods count as 0% when scaling up.
- If the recalculated ratio reverses direction or falls within tolerance, no scaling occurs. (`tasks/run-application/horizontal-pod-autoscale.md:183-197`)

Readiness-related CPU handling uses a 30-second initial-readiness delay and a five-minute CPU initialization period by default, so slow startup matters here. (`tasks/run-application/horizontal-pod-autoscale.md:165-179`)

The default downscale window is 300 seconds, and the **highest** recommendation within it wins. Scale-up has no stabilization window but is rate-limited by policy. (`tasks/run-application/horizontal-pod-autoscale.md:213-218,480-486`)

**Prerequisites [P]:** a metrics API, usually the separately launched Metrics Server. Also remove `spec.replicas` from the manifest using the documented migration, because careless removal can temporarily reduce the Deployment to one Pod. (`tasks/run-application/horizontal-pod-autoscale.md:113-117,564-577`)

## 7. Networking

Start with a namespace-wide default deny for ingress and egress, then allow: (`concepts/services-networking/network-policies.md:254-262`)

- approved clients → API port;
- API → database port, with matching ingress on the database if it runs as Pods;
- API → cluster DNS on 53/UDP and 53/TCP, the ports shown for the DNS Service. (`tasks/administer-cluster/dns-debugging-resolution.md:158-174`)

**Documented semantics [G]:**

- Ingress and egress isolation are independent, and policies are additive.
- Pod-to-Pod traffic needs permission from both source egress and destination ingress.
- Replies to allowed connections are implicitly allowed. (`concepts/services-networking/network-policies.md:53-81`)

*Inference:* default-deny egress also blocks DNS unless it is allowed.

**Prerequisite [P]:** without a network plugin that implements NetworkPolicy, these objects have no effect. (`concepts/services-networking/network-policies.md:47-49`)

NetworkPolicy does not provide TLS. The effect of policy changes on existing connections is implementation-defined, which matters for long requests. (`concepts/services-networking/network-policies.md:447-450,466-472`)

## 8. Secrets

**Base64 is not sufficient.** The docs call a base64 credential "obscured but not secret." Treat credentials already committed to Git as exposed: remove and rotate them *(recommendation)*. (`concepts/configuration/secret.md:305-307`)

- **Encryption at rest:** Secrets are stored unencrypted in etcd by default. Configure a non-`identity` provider first in the list; KMS v2 is preferred over v1. Then rewrite existing Secrets, because enabling encryption affects new writes only. This does not protect Git copies *(inference)*. (`tasks/administer-cluster/encrypt-data.md:55-73,590-608`; `tasks/administer-cluster/kms-provider.md:10-13`)
- **RBAC:** use namespace-scoped, minimal permissions. `get`, `list` and `watch` can all reveal Secret contents. (`concepts/security/rbac-good-practices.md:27-36,93-98`)
- **Pod creation:** anyone who can create a Pod, even indirectly through a Deployment, can read any Secret in that namespace. They can also use its service accounts' API access. Restrict workload creation and separate trust levels by namespace. (`concepts/configuration/secret.md:35-40`; `concepts/security/rbac-good-practices.md:102-120`)

## 9. Storage

**Changing the class policy does not update existing PVs.** Dynamically provisioned PVs inherit the policy at creation, with `Delete` as the default; afterwards the PV itself must be edited or patched. That existing PVs stay unchanged is my reading of this text. (`concepts/storage/persistent-volumes.md:203-210`; `concepts/storage/storage-classes.md:128-132`)

| Event | Result |
|---|---|
| PVC deleted, PV `Retain` | PV is "released"; data remains for manual reclamation |
| PVC deleted, PV `Delete` | PV and backing asset are removed, where the plugin supports it |
| StatefulSet deleted or scaled down | PVCs are retained by default |

(`concepts/storage/persistent-volumes.md:185-207`; `concepts/workloads/controllers/statefulset.md:413-423`)

`persistentVolumeClaimRetentionPolicy` can instead delete PVCs through `whenDeleted` or `whenScaled`; the PV's reclaim policy then applies. (`concepts/workloads/controllers/statefulset.md:391-411,438-443`)

**Recommendation [C]:** patch existing database PVs to `Retain`, and use a `Retain` class for new ones. Use `WaitForFirstConsumer` if the driver supports it, because immediate binding can leave Pods unschedulable on zone-constrained storage. `Retain` is not a backup *(inference)*. (`concepts/storage/storage-classes.md:173-195`)

## 10. Prioritized rollout and validation

1. **Protect data and credentials:** patch PVs, test a database restore, rotate Git-exposed credentials, encrypt and rewrite Secrets, and tighten RBAC.
2. **Confirm prerequisites:** NetworkPolicy enforcement, metrics API, zone labels, CSI topology support and surge capacity.
3. **Fix the workload:** requests on every container, three separate probes, TERM handling and a measured grace period.
4. **Fix availability:** `maxUnavailable: 0`, `maxSurge: 1`, zone spreading, and HPA minimum of at least six.
5. **Stage network policies:** test DNS, database and client paths, plus connections that should be denied.
6. **Run failure tests under load:** rollout, drain, abrupt node loss, zone loss, missing metrics and database failover.
7. **Promote gradually:** set abort criteria for errors, latency, unavailable replicas and database connections.

**Still requiring validation [N]:**

- Longest request duration, and whether the application drains correctly.
- Whether four Pods, or two zones, can carry peak load.
- Database connection capacity during surge and HPA scale-out.
- Database replication, failover, backup and restore.
- Load-balancer and network-plugin behavior for long-lived connections.
- Actual scheduling behavior during a zone outage.