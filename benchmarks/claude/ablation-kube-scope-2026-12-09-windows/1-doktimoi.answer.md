Evidence is collected. Here is the memo.

---

# Decision memo: production readiness of the API Deployment (Kubernetes v1.32)

**Verdict:** Not approved as proposed. Three parts of the design conflict with each other or with the documentation: the PDB combined with `maxUnavailable: 2`, base64 Secrets kept in Git, and default-allow networking. The fixed 30-second grace period and the storage defaults also need changes. All paths below are relative to `docs/`.

## 1. PDB `minAvailable: 5` across failure, drain and rollout

- **Node failure (documented limit).** A PDB "does not truly guarantee" the minimum. A node can fail while the app is already at the minimum. Budgets protect only against voluntary evictions (`tasks/run-application/configure-pdb.md:148-176`). Involuntary disruptions cannot be prevented, but they still count against the budget (`concepts/workloads/pods/disruptions.md:92-131`).
- **Node drain (documented guarantee, with a prerequisite).** `kubectl drain` uses the Eviction API and retries rejected evictions until a timeout (`disruptions.md:92-131`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time. By default, unhealthy Pods block the drain; `AlwaysAllow` is recommended (`disruptions.md:133-145`). The guarantee holds only for tools that call the Eviction API, not for direct Pod deletion.
- **Rolling update (no guarantee).** "Workload resources (such as Deployment…) are not limited by PDBs when doing rolling upgrades." Pods taken down by the rollout still count against the budget (`disruptions.md:133-145`). `maxUnavailable: 2` lets availability fall to 4 (`concepts/workloads/controllers/deployment.md:1189-1199`), which is below the PDB minimum. While that lasts, the budget blocks any drain.
- **Recommendation (configuration choice):** use `maxUnavailable: 0` with `maxSurge: 1`. Both cannot be 0 at the same time (`reference/kubernetes-api/workload-resources/deployment-v1.md:79-111`). Express the PDB as `maxUnavailable: 1`, because the docs recommend it "as it automatically responds to changes in the number of replicas" (`configure-pdb.md:148-176`). That matters here because HPA changes the replica count. Plan for extra capacity: terminating Pods are not counted as available, so resource use can exceed `replicas + maxSurge` (`deployment.md:327-332`).

## 2. Zone spreading

`topologyKey: topology.kubernetes.io/zone` makes each zone one domain (`reference/kubernetes-api/workload-resources/pod-v1.md:209-263`). With `DoNotSchedule`, `maxSkew` is the largest allowed difference between a domain's count of matching Pods and the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:76-93`). `DoNotSchedule` is the default. `ScheduleAnyway` still schedules the Pod and only prefers nodes that lower the skew (`topology-spread-constraints.md:95-126`), and that preference is weighed against other scoring (`:350-354`). The built-in default for zones is only `maxSkew: 5` with `ScheduleAnyway` (`:532-578`), so set the constraint explicitly: `maxSkew: 1`, `DoNotSchedule`, which gives 2/2/2. `minDomains` works only with `DoNotSchedule`. When there are fewer eligible domains than `minDomains`, the global minimum is treated as 0 (`:95-126`). That limits how many Pods can pile into the remaining zones.

**Zone outage:** the docs do not say exactly how a lost zone is scored. My inference is that with `DoNotSchedule` some replacement Pods may stay Pending, while `ScheduleAnyway` would accept the imbalance. Losing one zone leaves 4 of 6 Pods, already below `minAvailable: 5`.

## 3. Probes for slow startup

- **startupProbe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time. For example, 30 × 10 gives 300 s. If it never succeeds, the container is killed and handled by `restartPolicy` (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **When the other probes begin:** "All other probes are disabled if a startup probe is provided, until it succeeds" (`concepts/workloads/pods/pod-lifecycle.md:474-500`).
- **When traffic stops:** when readiness fails, the Pod IP is removed from the endpoints of matching Services. Readiness reads Failure before the initial delay (`pod-lifecycle.md:474-500`).
- **When a container restarts:** when liveness fails, the kubelet kills the container (`pod-lifecycle.md:474-500`).
- **Configuration choice:** use a cheap liveness check so that a slow database does not cause restarts. Put dependency checks in readiness.

## 4. Termination order

1. The Pod is marked Terminating.
2. `preStop` runs. The grace-period countdown "begins before the PreStop hook is executed" (`pod-v1.md:1688-1713`). If the hook is still running when the grace period ends, it gets a one-off 2-second extension (`pod-lifecycle.md:584-610`).
3. TERM goes to PID 1 of each container (`pod-lifecycle.md:584-610`).
4. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:636-645`).

At the same time, endpoints of the terminating Pod stay in the EndpointSlice with `ready: false`. Load balancers stop using them for regular traffic, and `serving` still shows real readiness (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:100-117`).

**30 s is not guaranteed** to finish long requests. The default is 30 s, and the docs say to raise `terminationGracePeriodSeconds` when needed (`pod-lifecycle.md:584-610`). Set it above preStop time plus the longest request.

## 5. Resources

Limits are enforced by the kernel. CPU over the limit is throttled. Memory over the limit can cause an OOM kill, but enforcement is reactive and depends on memory pressure. If a limit is set without a request, the request is set equal to the limit (`concepts/configuration/manage-resources-containers.md:27-67`). CPU limits "can have unintended effects on auto-scaling", and a memory limit above the request "can expose the whole node to OOM issues" (`concepts/security/security-checklist.md:138-152`).

HPA computes utilization as a percentage of the request. If any container lacks a CPU request, utilization is undefined and HPA "will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-121`). **Required:** set a CPU request on every container, and set memory request equal to memory limit.

## 6. HPA behaviour

Missing metrics are treated as 100% of target when scaling down and 0% when scaling up. When scaling up, not-yet-ready Pods count as 0%. If the recalculated ratio reverses direction or falls within tolerance, nothing happens. Status still shows the raw average. A Pod counts as not yet ready based on `--horizontal-pod-autoscaler-initial-readiness-delay` (30 s) and `--horizontal-pod-autoscaler-cpu-initialization-period` (5 min) (`horizontal-pod-autoscale.md:167-202`). The scale-down stabilization window defaults to 300 s. Scale-up has no window, and its policies allow 100% or 4 Pods per 15 s (`horizontal-pod-autoscale.md:455-486`). For a slow-starting app, scaling will therefore lag behind the raw ratio. Metrics Server is a separate add-on (`horizontal-pod-autoscale.md:89-121`).

## 7. Least-privilege networking

**Prerequisite:** the network plugin must support NetworkPolicy. Without that, policies "will have no effect" (`concepts/services-networking/network-policies.md:45-81`). Pods are non-isolated by default. A Pod becomes isolated for a direction once a policy selects it with that direction in `policyTypes`. Policies are additive (a union), and a connection needs both egress from the source and ingress at the destination (`network-policies.md:51-81`).

Plan:

- Apply a namespace default-deny for both directions (`network-policies.md:254-262`). Specify `policyTypes: [Egress]` explicitly (`reference/kubernetes-api/policy-resources/network-policy-v1.md:53-67`).
- Allow ingress from the client's or load balancer's source only.
- Allow egress to the database's Pods or CIDR and port, with a matching ingress rule on the database side.
- `ipBlock` is meant for cluster-external IPs, and its behaviour around SNAT varies by plugin (`network-policies.md:142-203`).

**DNS:** the searched docs give no specific DNS rule. A default-deny egress policy blocks all egress (`network-policies.md:234-242`). My inference is that an explicit egress rule to the cluster DNS Pods is needed, and it must be tested.

## 8. Secrets

base64 is not protection. Secrets are stored unencrypted in etcd by default, and anyone with API or etcd access can read them. Required steps: encryption at rest, least-privilege RBAC, restricting Secrets to specific containers, and optionally an external store (`concepts/configuration/secret.md:1-53`). Encryption applies to new or updated objects on write (`tasks/administer-cluster/encrypt-data.md:523-588`). A local key does not protect against a compromised host (`encrypt-data.md:313-320`).

`list` and `watch` reveal Secret contents. The right to create Pods or Deployments implicitly grants access to the namespace's Secrets and service accounts (`concepts/security/rbac-good-practices.md:93-120`; `secret.md:1-53`). Remove the base64 Secrets from Git. That Git risk is my inference: the documents treat base64 only as an encoding.

## 9. Storage reclaim policy

Dynamically provisioned PVs get the StorageClass `reclaimPolicy` when they are created, and the default is `Delete` (`concepts/storage/storage-classes.md:126-135`). Existing PVs must be "edited or patched after it is created" (`concepts/storage/persistent-volumes.md:178-210`). My inference from this is that changing the StorageClass does not change existing PVs.

- **Retain:** deleting the PVC leaves the PV "Released". Cleanup and deleting the asset are manual.
- **Delete:** removes both the PV and the external storage asset (`persistent-volumes.md:178-210`).

Deleting a PVC is what triggers reclaim. For a StatefulSet, `persistentVolumeClaimRetentionPolicy` `whenDeleted`/`whenScaled` defaults to Retain and applies only when the StatefulSet is deleted or scaled down, not when a node fails (`concepts/workloads/controllers/statefulset.md:387-436`). For the database, patch its PVs to `Retain`.

## 10. Prioritized checklist

1. Enable encryption at rest, check etcd for the `k8s:enc:` prefix, tighten RBAC for Secrets and Pod creation, and purge Secrets from Git.
2. Confirm the CNI enforces NetworkPolicy, then apply default-deny with explicit app, database and DNS rules. Test each path from both ends.
3. Set a CPU request on every container, and confirm Metrics Server and HPA status.
4. Measure worst-case startup, then add the startup, readiness and liveness probes.
5. Set grace period ≥ preStop + longest request, and confirm terminating endpoints drain.
6. Change the rollout to `maxSurge: 1`/`maxUnavailable: 0`, change the PDB to `maxUnavailable: 1` with `AlwaysAllow`, and rehearse a drain during a rollout.
7. Add the zone spread constraint and run a zone-loss drill.
8. Patch the database PVs to `Retain`.

**Limits these documents do not guarantee and you still need to validate:**

- (a) The application's own drain and request-completion time.
- (b) Spare capacity across the surviving zones; the docs only advise extra capacity (`tutorials/stateful-application/zookeeper.md:1136-1153`).
- (c) Whether the CNI enforces NetworkPolicy, and how it handles SNAT for `ipBlock`.
- (d) The database's own consistency during failover.
- (e) How HPA lag, given the 5-minute initialization period and slow startup, affects behaviour under load.