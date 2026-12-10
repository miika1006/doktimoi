# Decision memo: six-replica API Deployment on Kubernetes v1.32

**Verdict: do not approve the design as proposed.** It has four main problems. The PDB and the rollout settings work against each other. Nothing controls zone spread. A 30-second grace period is not long enough for long requests. Secrets and network access are not protected. All paths below are relative to `docs/`.

## 1. What the PDB guarantees

- **Node failure:** the PDB gives no protection. A node failure is an involuntary disruption. PDBs cannot prevent these, although they do count against the budget (`concepts/workloads/pods/disruptions.md:21-38`, `:130-131`).
- **Node drain:** the PDB does protect against drains. `kubectl drain` uses the Eviction API, which may reject a request and retry it later (`disruptions.md:108-117`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time (`disruptions.md:119-122`). This holds only if the tools respect the PDB. Deleting Pods or Deployments directly bypasses it (`disruptions.md:61-64`). By default a drain waits for unhealthy Pods to become healthy. `AlwaysAllow` is the recommended setting (`disruptions.md:139-142`).
- **Rolling update:** the PDB gives no protection. Pods removed by a rollout count against the budget, but "Deployment and StatefulSet are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-137`). With `maxUnavailable: 2`, the rollout can drop to 4 available Pods, below the PDB's 5 (`concepts/workloads/controllers/deployment.md:1189-1199`).

**Recommendation:** set `maxUnavailable: 0` and `maxSurge: 1`. `maxSurge` cannot be 0 when `maxUnavailable` is 0 (`deployment.md:1201-1206`). My inference: the rollout then waits for each new Pod to become ready before removing an old one. That makes readiness probes critical, and with slow startup the rollout will be slow.

## 2. Spreading across zones

- **Settings:** use `topologyKey: topology.kubernetes.io/zone`. Nodes that share a value for that label form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:118-123`). Set `maxSkew: 1`. With `DoNotSchedule`, `maxSkew` is the largest allowed difference between a zone's Pod count and the global minimum (`:85-91`).
- **`DoNotSchedule` versus `ScheduleAnyway`:** `DoNotSchedule` is the default and refuses to place a Pod that would break the rule. `ScheduleAnyway` places the Pod anyway and only prefers zones that reduce the skew (`:124-126`). That preference is weighed together with other scheduler priorities (`:350-354`). The scheduler will not make an existing imbalance worse (`reference/kubernetes-api/workload-resources/pod-v1.md:209-263`).
- **When a zone is lost:** its Pods are lost as an involuntary disruption.
  - The scheduler learns which zones exist only from existing nodes (`topology-spread-constraints.md:613-619`).
  - Removing Pods does not keep the constraint satisfied (`:607-608`).
  - **Inference, not stated in the docs:** with `DoNotSchedule`, replacement Pods may stay Pending while the failed zone still counts as an eligible domain with 0 Pods.
  - Without explicit constraints, the built-in zone default is `maxSkew: 5` with `ScheduleAnyway` (`:532-546`), which is weak.
  - Test the zone-failure behaviour before choosing between `DoNotSchedule` and `ScheduleAnyway`.

## 3. Probes for slow startup

- **Startup probe:** use the same check as the liveness probe, with `failureThreshold × periodSeconds` covering the worst-case startup time. For example, 30 × 10 s = 300 s. If the startup probe never succeeds, the container is killed and then handled by `restartPolicy`. Liveness takes over after the first startup success (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-345`).
- **Readiness probe:** when it fails, the Pod stops getting traffic through Services but is not restarted. It runs for the whole life of the container (`:347-365`).
- **Liveness probe:** a liveness failure restarts the container. Readiness and liveness do not wait for each other, so to delay readiness use `initialDelaySeconds` or the startup probe (`:363-366`).
- **Tuning:** give liveness a higher `failureThreshold` than readiness so a Pod is marked not-ready before it is killed (`:19-21`).

## 4. Termination order

The documented sequence (`concepts/workloads/pods/pod-lifecycle.md:580-646`):

1. The Pod is marked Terminating and the grace-period clock starts.
2. The kubelet runs `preStop`. The default grace period is 30 s. If `preStop` is still running when the period ends, the kubelet adds a single 2 s extension.
3. TERM is sent to process 1 in each container, in no guaranteed order.
4. At the same time, the control plane updates EndpointSlices. Terminating endpoints get `ready=false`, so load balancers stop sending regular traffic to them. `serving` still shows whether the Pod can handle requests (`concepts/services-networking/endpoint-slices.md:86-124`).
5. When the grace period expires, SIGKILL is sent to anything still running.

**Is 30 s guaranteed to finish requests?** No. `preStop` uses up the same budget, and if requests run longer you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:597-603`). Evictions follow the same grace period (`disruptions.md:143-145`). Set it above `preStop` time plus the longest request time.

## 5. Resources

- **CPU limits** are enforced by throttling, a hard cap. **Memory limits** are enforced by OOM kills, reactively, when the kernel detects memory pressure (`concepts/configuration/manage-resources-containers.md:27-53`).
- If only a limit is set, it is copied as the request (`:62-66`).
- CPU limits can interfere with autoscaling (`concepts/security/security-checklist.md:142-148`). A memory limit above the request can expose the whole node to OOM (`:150-152`).
- **HPA:** utilization is measured as a percentage of the request. If any container has no CPU request, utilization is undefined and the HPA does nothing for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-103`). CPU requests are therefore required, not optional.

## 6. HPA behaviour

- **Missing metrics:** the HPA assumes 100 % of target for a scale-down and 0 % for a scale-up.
- **Not-yet-ready Pods:** they are counted as 0 % when scaling up.
- **Result:** if the adjusted ratio reverses direction or falls within tolerance, the HPA does nothing (`horizontal-pod-autoscale.md:167-202`).
- **Slow startup:** the initial-readiness delay (30 s) and CPU initialization period (5 min) affect which samples are ignored (`:167-178`).
- **Stabilization:** the default scale-down window is 300 s, using the highest recommendation in that window. Scale-up has no window (`:455-486`, `:433-453`, `reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:90-170`).
- **Consequence:** actual replica counts will differ from the raw ratio.

## 7. Network least privilege

- **Isolation:** a Pod is isolated for ingress or egress only when some policy selects it with that `policyType`. Policies are additive, and reply traffic is allowed automatically (`concepts/services-networking/network-policies.md:51-77`).
- **Both ends:** a connection works only if the source's egress and the destination's ingress both allow it (`:79-81`).
- **Plan:**
  1. Apply a namespace default-deny for ingress and egress (`:254-262`).
  2. Allow DNS for all Pods (`concepts/security/multi-tenancy.md:208-234`).
  3. Allow Service/ingress traffic into the API.
  4. Allow API egress to the database's port.
  5. Allow the database's ingress from the API.
- **Prerequisite:** the CNI plugin must enforce NetworkPolicy. Otherwise policies have no effect (`network-policies.md:45-49`, `security-checklist.md:52-57`).

## 8. Secrets

Base64 is not protection. Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. Anyone who can create a Pod, or a Deployment, in the namespace can read every Secret there (`concepts/configuration/secret.md:35-53`).

- **Encryption at rest:** enable it. It protects etcd backups (`tasks/administer-cluster/securing-a-cluster.md:251-265`, `tasks/administer-cluster/encrypt-data.md:1-32`). Check that everything is actually encrypted before removing the `identity` provider (`encrypt-data.md:617-634`).
- **RBAC:** apply least-privilege RBAC. Treat workload-creation rights as rights to Secrets and ServiceAccounts, and treat namespace boundaries as weak (`concepts/security/rbac-good-practices.md:100-120`).
- **Git:** the docs do not cover how to protect Secrets in Git. Base64 values in Git should be treated as plaintext. This is my inference from `secret.md:35-38`.

## 9. Storage reclaim policy

- **New PVs only:** dynamically provisioned PVs get the StorageClass's `reclaimPolicy` when they are created. The default is `Delete` (`concepts/storage/storage-classes.md:126-135`, `reference/kubernetes-api/config-and-storage-resources/storage-class-v1.md:83-99`). Changing the class later does not update existing PVs, which must be edited or patched one by one (`concepts/storage/persistent-volumes.md:201-210`).
- **`Delete`:** removes the PV and the external storage asset (`persistent-volumes.md:201-210`).
- **`Retain`:** keeps the PV in a "Released" state. Cleaning up or reusing it is manual (`:185-199`).
- **PVC deletion:** deleting a PVC that a Pod is using is postponed until no Pod uses it (`:123-135`).
- **StatefulSet:** `persistentVolumeClaimRetentionPolicy` (`whenDeleted`, `whenScaled`, default `Retain`) applies only when the StatefulSet is deleted or scaled down. It does not apply when a Pod is replaced after a node failure (`concepts/workloads/controllers/statefulset.md:387-422`). Setting it requires the `StatefulSetAutoDeletePVC` feature gate (`:391-394`).

## 10. Prioritized checklist

1. Encrypt Secrets at rest, remove plaintext from Git, and restrict Secret access and Pod creation through RBAC.
2. Confirm the CNI enforces NetworkPolicy. Apply default-deny plus allow rules for DNS, the Service, and the API-to-database path on both ends.
3. Set PVs holding database data to `Retain` by patching existing PVs, not only the StorageClass. Review the StatefulSet PVC retention policy.
4. Set the rollout to `maxUnavailable: 0`, `maxSurge: 1`. Keep the PDB, and consider `AlwaysAllow` for unhealthy-Pod eviction.
5. Add startup, readiness and liveness probes sized to measured startup time.
6. Set `terminationGracePeriodSeconds` above `preStop` time plus the longest request, and drain using the `serving` condition.
7. Set CPU and memory requests. Avoid or justify CPU limits. Configure HPA `behavior`.
8. Add a zone topology spread constraint and test losing a zone.

**Not guaranteed by these documents; validate in your app or cluster:**

- How long your requests actually run, and whether the app stops cleanly on SIGTERM.
- How your load balancer and ingress handle terminating endpoints.
- Whether your CNI enforces NetworkPolicy.
- Whether your storage driver supports `Delete`, `Retain` or encrypted volumes.
- Whether metrics-server is running for the HPA (`horizontal-pod-autoscale.md:113-117`).
- Whether node autoscaling and provider maintenance respect PDBs and know about zones (`topology-spread-constraints.md:613-623`, `disruptions.md:79-88`).
- Whether 5 replicas still have enough capacity during a zone outage.