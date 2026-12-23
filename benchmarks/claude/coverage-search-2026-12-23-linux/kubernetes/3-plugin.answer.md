# Decision memo: six-replica API on Kubernetes v1.32 (review of the proposed production design)

**Recommendation: do not approve as proposed.** Five parts conflict with what the documents say. The PDB does not protect rolling updates or node failures. `maxUnavailable: 2` breaks the five-replica goal. The docs do not show that 30 seconds is enough to finish long requests. Base64-encoded Secrets in Git are not protected. Default-allow networking ignores the isolation the docs describe. Citations use the form `path:lines`, relative to `docs/`.

## 1. Does the PDB guarantee five replicas?

**No, not in all three cases.**

- **Node failure (involuntary):** PDBs cannot prevent involuntary disruptions, though those disruptions do count against the budget (`concepts/workloads/pods/disruptions.md:126-131`). There is no guarantee here.
- **Node drain (voluntary, through the Eviction API):** this is the one case where the PDB is enforced. Drain respects the budget, and a drain that would break it is blocked while the node stays cordoned (`tutorials/stateful-application/zookeeper.md:1045-1055`, `1150-1153`; `concepts/workloads/pods/disruptions.md:107-109`). With `minAvailable: 5` out of 6, only one Pod can be evicted at a time. If another Pod is already unavailable, drains stall. Setting `minAvailable` equal to the replica count would block drains completely (`tasks/run-application/configure-pdb.md:157-166`). Deleting Pods or Deployments directly bypasses the PDB (`concepts/workloads/pods/disruptions.md:58-65`).
- **Rolling update:** Pods taken down by a rollout count against the budget, but Deployments "are not limited by PDBs when doing rolling upgrades" (`concepts/workloads/pods/disruptions.md:133-136`). With `maxUnavailable: 2`, availability can fall to 4 (`concepts/workloads/controllers/deployment.md:1189-1194`).

**Recommended rollout configuration:** `maxUnavailable: 0` with `maxSurge: 1`. The docs allow `maxUnavailable` to be 0 as long as `maxSurge` is not also 0 (`deployment.md:1189-1194`). My inference: this keeps six desired Pods available while one extra Pod starts up. It needs spare capacity, and the docs advise allocating extra capacity for critical services (`zookeeper.md:1150-1153`).

## 2. Spreading replicas across zones

Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`.

- **How `maxSkew` works with `DoNotSchedule`:** it is the largest allowed difference between a zone's count of matching Pods and the global minimum across eligible zones (`concepts/scheduling-eviction/topology-spread-constraints.md:86-92`).
- **`DoNotSchedule` vs `ScheduleAnyway`:** `DoNotSchedule` is the default and refuses to place a Pod that would break the constraint. `ScheduleAnyway` places the Pod anyway and only prefers nodes that reduce skew (`topology-spread-constraints.md:124-126`; `reference/kubernetes-api/workload-resources/pod-v1.md:230-232`). Raising `maxSkew` or switching to `ScheduleAnyway` makes Pods schedulable but less evenly spread (`topology-spread-constraints.md:345-352`).
- **Built-in defaults are weaker:** if nothing is configured, the scheduler uses a zone constraint of `maxSkew: 5` with `ScheduleAnyway` (`topology-spread-constraints.md:532-547`).
- **When a zone is unavailable:** there is no guarantee the constraints stay satisfied once Pods are removed (`topology-spread-constraints.md:605-608`). My inference: with `DoNotSchedule`, replacement Pods may stay Pending instead of piling into the surviving zones.
- **Recommendation:** use `ScheduleAnyway` for zones so capacity is kept during a zone outage. Choose `DoNotSchedule` only if strict balance matters more than replica count. Either way this is a configuration choice, not a guarantee.

## 3. Probes for slow startup

- **startupProbe:** use the same check as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:312-340`; the doc's example is 30 × 10 s).
- **When the other probes begin:** all other probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:492-500`; `pod-v1.md:1028`).
- **When a container restarts:** if the startup probe or the liveness probe fails, the kubelet kills the container and applies the restart policy (`pod-lifecycle.md:479-484`, `492-500`).
- **When traffic stops:** when the readiness probe fails, the Pod's IP is removed from the Service endpoints, but the container is not restarted. Readiness counts as `Failure` before its initial delay (`pod-lifecycle.md:485-490`; `pod-v1.md:1020-1024`).
- **Recommendation:** point readiness at the database dependency and warm-up state. Keep liveness as a cheap deadlock check.

## 4. Termination order

1. On deletion, the API server records the grace period, and the kubelet runs `preStop` (`pod-lifecycle.md:584-601`).
2. **The grace-period clock includes `preStop`.** If the hook is still running when the period expires, the kubelet grants only a one-off 2-second extension. A longer hook needs a larger `terminationGracePeriodSeconds` (`pod-lifecycle.md:596-601`).
3. The kubelet then sends TERM to each container's PID 1 (`pod-lifecycle.md:603-604`).
4. At the same time, the control plane starts removing the Pod from EndpointSlices. Terminating endpoints stay listed with `ready: false` and a `serving` condition (`pod-lifecycle.md:612-630`; `concepts/services-networking/endpoint-slices.md:110-124`).
5. When the grace period expires, any process still running gets SIGKILL (`pod-lifecycle.md:636-642`).

**30 seconds is not guaranteed to finish requests.** It is just the default (`pod-lifecycle.md:594-595`). Set the grace period above the longest request time plus the `preStop` drain time, and make sure the application handles TERM.

## 5. Resources

- **CPU limits:** enforced by throttling, as a hard limit (`concepts/configuration/manage-resources-containers.md:43-46`). Throttling "can have unintended effects on auto-scaling" (`concepts/security/security-checklist.md:142-148`).
- **Memory limits:** enforced reactively with OOM kills under memory pressure (`manage-resources-containers.md:48-53`). With no memory limit, a container can use the whole node, and if the OOM killer runs it is more likely to be killed (`tasks/configure-pod-container/assign-memory-resource.md:304-309`).
- **CPU requests and the HPA:** utilization is current usage divided by the request, so requests should be set (`tasks/run-application/horizontal-pod-autoscale.md:255-274`). My inference: without CPU requests, utilization-based HPA cannot calculate its target.
- **Recommendation:** set CPU and memory requests, set a memory limit, and decide whether to use a CPU limit after load testing.

## 6. HPA behavior

- **Missing metrics:** Pods without metrics are set aside, then assumed to be at 100% of the target on scale-down and 0% on scale-up (`horizontal-pod-autoscale.md:160-162`, `183-187`).
- **Not-yet-ready Pods:** for CPU scaling, these are set aside and counted as 0% when scaling up (`horizontal-pod-autoscale.md:163-165`, `188-191`). The readiness delay defaults to 30 s and the CPU initialization period to 5 min (`horizontal-pod-autoscale.md:167-178`).
- **Why scaling differs from the raw ratio:** if the recalculated ratio reverses direction or falls within tolerance, the HPA does nothing, while its status still reports the original average (`horizontal-pod-autoscale.md:193-202`).
- **Downscale stabilization:** the default window is 300 s (`horizontal-pod-autoscale.md:461-482`).
- **Recommendation:** for slow-starting Pods, keep the window at 300 s or longer, and set HPA `minReplicas ≥ 6` (my inference) so autoscaling never drops below the PDB floor.

## 7. Network policy

- **Isolation:** Pods are non-isolated by default. A policy that selects a Pod and lists a direction in `policyTypes` isolates it in that direction. Allowed rules add together, and reply traffic is allowed (`concepts/services-networking/network-policies.md:59-81`).
- **Both ends of a connection:** the source's egress policy and the destination's ingress policy must both allow it (`network-policies.md:79-81`).
- **Approach:** start with default-deny for ingress and egress (`network-policies.md:254-262`). Then allow ingress to the API from its clients, and egress from the API to the database's Pods and port. The database side needs a matching ingress rule.
- **DNS:** my search found no DNS-specific text. My inference: once egress is denied by default, DNS is blocked unless you explicitly allow it, so add that rule.
- **Prerequisites and limits:**
  - Policies need a network plugin that implements them. Without one they have no effect (`network-policies.md:45-49`).
  - Only TCP, UDP and SCTP are guaranteed (`network-policies.md:264-279`).
  - Traffic to and from the Pod's own node is always allowed (`network-policies.md:34-36`).

## 8. Secrets

**Base64 is not sufficient.** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. Anyone who can create a Pod in the namespace, or indirectly a Deployment, can read every Secret there (`concepts/configuration/secret.md:35-41`).

Required steps (`secret.md:42-48`):
- Enable encryption at rest.
- Grant least-privilege RBAC.
- Restrict Secret access to specific containers.
- Consider an external Secret store.

After enabling encryption, rewrite existing Secrets so they are encrypted too (`tasks/administer-cluster/encrypt-data.md:590-599`). Use separate namespaces, and note that privileged containers can read every Secret on their node (`secret.md:667-674`). Committing Secret values to Git therefore has to stop.

## 9. Storage reclaim policy

- **Effect on existing PVs:** dynamically provisioned PVs inherit the StorageClass's `reclaimPolicy`, which defaults to `Delete`. If the class does not match expectations, "the PV must be edited or patched after it is created" (`concepts/storage/storage-classes.md:126-135`; `concepts/storage/persistent-volumes.md:201-210`). My inference from that wording: changing the class does not update existing PVs, so patch each one.
- **Retain:** when the PVC is deleted, the PV stays as "Released" with its data, and cleanup is manual (`persistent-volumes.md:185-199`).
- **Delete:** deletes both the PV and the external storage asset (`persistent-volumes.md:201-205`).
- **StatefulSet deletion or scale-down vs PVC deletion:** by default, neither deleting nor scaling down a StatefulSet deletes its PVCs. `whenDeleted` and `whenScaled` can be set to `Delete` (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-147`; `concepts/workloads/controllers/statefulset.md:400-415`, `447-453`). The PV's reclaim policy only comes into play once a PVC is actually deleted.
- **Recommendation:** use `Retain` for the database volumes.

## 10. Prioritized rollout and validation checklist

1. Enable encryption at rest, rewrite existing Secrets, tighten RBAC including who can create Pods, and remove Secret values from Git.
2. Patch the database PVs to `Retain`, and check the StatefulSet PVC retention policy.
3. Deployment: `maxUnavailable: 0`, `maxSurge: 1`, keep PDB `minAvailable: 5`, add capacity headroom.
4. Add startup, readiness and liveness probes, sized from measured startup time.
5. Set `terminationGracePeriodSeconds` above the longest request plus the `preStop` delay, and handle TERM in the application.
6. Set CPU and memory requests and a memory limit, with HPA `minReplicas ≥ 6` and the 300 s downscale window.
7. Add zone spread constraints.
8. Confirm the network plugin enforces NetworkPolicy, then roll out default-deny plus the DNS, client and database allows. Test both ends of each connection.
9. Test a node drain, a zone outage and a rollout under load.

**Limits these documents do not guarantee and that need application or cluster testing:**
- That 30 s, or any grace period, is long enough for the longest requests.
- Real worst-case startup time, so the startup probe threshold is right.
- That the network plugin actually enforces NetworkPolicy.
- Enough capacity in the surviving zones to reschedule Pods during a zone outage.
- How the database behaves when many connections drop or reconnect.
- How CPU throttling interacts with HPA under real load.