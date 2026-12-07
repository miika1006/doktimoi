# Decision memo: production readiness of the six-replica API on Kubernetes v1.32

**Verdict: do not approve the design as proposed.** It has four blocking problems. The rollout settings break the PDB's intent. A 30-second grace period is not long enough for long requests. Networking is default-allow. Secrets in Git are only base64-encoded. Paths below are relative to `docs/`.

## 1. PDB `minAvailable: 5`

**What the docs guarantee:** a PDB limits only voluntary disruptions that go through the Eviction API. It does not prevent involuntary disruptions, but those still count against the budget (`concepts/workloads/pods/disruptions.md:92-131`). With 6 replicas and `minAvailable: 5`, only one eviction is allowed at a time (`:118-121`; `reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:57-79`).

- **Node failure:** this is an involuntary disruption (hardware failure, kernel panic, network partition), so the PDB cannot prevent it (`disruptions.md:21-35`). Losing one zone takes out about two Pods, which leaves four. That is below five, and nothing in the docs stops it.
- **Node drain:** `kubectl drain` uses eviction, which respects the PDB and retries rejected requests (`disruptions.md:111-116`). By default, eviction waits for the application's Pods to become healthy, so a drain can stall. The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy (`:137-140`). Deleting Pods or Deployments directly bypasses the PDB (`:61-65`).
- **Rolling update:** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:132-135`). With `maxUnavailable: 2`, only four Pods are guaranteed available (`concepts/workloads/controllers/deployment.md:1189-1199`). That breaks the five-Pod intent.

**Recommendation:** set `maxUnavailable: 0` and `maxSurge: 1`. `maxSurge` cannot be 0 when `maxUnavailable` is 0 (`deployment.md:1201-1206`). Terminating Pods do not count as available, so resource use can go above `replicas + maxSurge` during a rollout (`deployment.md:327-332`). Make sure there is room for that.

## 2. Spreading across zones

Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1` and `whenUnsatisfiable: DoNotSchedule`. `maxSkew` is the largest allowed difference between a zone's matching Pod count and the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:76-93`). A domain is the set of nodes that share the same value for the label key (`reference/kubernetes-api/workload-resources/pod-v1.md:209-263`).

- **DoNotSchedule** (the default) refuses any placement that would increase skew.
- **ScheduleAnyway** always places the Pod and only prefers lower skew, weighed together with other scoring (`topology-spread-constraints.md:350-354`).
- A per-node constraint (`kubernetes.io/hostname`) with ScheduleAnyway is a reasonable addition. That is a configuration choice.

**When a zone fails, there are no guarantees.** Constraints are not re-checked when Pods are removed. Zones are discovered from existing nodes, so a zone with no nodes is not counted. Pods on tainted nodes are still counted (`topology-spread-constraints.md:605-623`).

*Inference:* with DoNotSchedule, replacement Pods could stay Pending while one zone is down. Test this before relying on it.

## 3. Probes

- **startupProbe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time. For example, 30 × 10 gives 300 seconds. If startup never succeeds, the container is killed and its restart policy applies (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`). All other probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:474-500`).
- **readinessProbe:** when it fails, the Pod's IP is removed from Service endpoints, so traffic stops. The container is not restarted. Readiness starts as `Failure` (`pod-lifecycle.md:486-491`).
- **livenessProbe:** when it fails, the container is killed and restarted (`:480-484`).

Liveness should check that the process itself is responsive. *Inference:* tying liveness to the database could cause cascading restarts.

## 4. Termination

Deleting a Pod sets a grace-period deadline. The kubelet runs `preStop` first, and that time counts against the same 30-second default. If `preStop` is still running when time runs out, the kubelet adds a single 2-second extension. Then it sends TERM to PID 1 in each container, in no guaranteed order. When the grace period ends, SIGKILL is sent (`pod-lifecycle.md:559-610`, `:636-646`).

Meanwhile, the endpoints for the terminating Pod stay in EndpointSlices with `ready=false`. The `serving` and `terminating` conditions let consumers drain connections (`pod-lifecycle.md:612-633`; `concepts/services-networking/endpoint-slices.md:100-124`). Evictions honour `terminationGracePeriodSeconds` (`disruptions.md:142-145`).

**30 seconds is not guaranteed to finish long requests.** The docs say you must raise the grace period if `preStop` needs longer (`pod-lifecycle.md:598-601`). Set it to cover `preStop` plus the longest request duration.

## 5. Resources

- Usage can go above the request. Limits are enforced by the kernel.
- **CPU over the limit → throttled.** It is a hard cap.
- **Memory over the limit → possible OOM kill.** This happens reactively, under memory pressure (`concepts/configuration/manage-resources-containers.md:27-60`).
- A limit set without a request copies the limit into the request (`:62-66`).
- CPU limits "can have unintended effects on auto-scaling". A memory limit above the request exposes the whole node to OOM risk (`concepts/security/security-checklist.md:142-152`).
- HPA utilization is measured as a percentage of the request. **If any container lacks a CPU request, utilization is undefined and the HPA takes no action** (`tasks/run-application/horizontal-pod-autoscale.md:89-103`).

Set CPU requests on every container.

## 6. HPA behaviour

The base formula is `ceil(current × currentMetric/desiredMetric)`, with a default tolerance of 0.1. Several things change the result (`horizontal-pod-autoscale.md:129-165`):

- Pods that are being deleted are ignored, and failed Pods are discarded.
- Pods with missing metrics are set aside. They are then treated as using 100% of the target when scaling down and 0% when scaling up.
- Not-yet-ready Pods count as 0% during a scale-up.
- If this recalculation reverses the scaling direction or lands within tolerance, the HPA does nothing (`:180-196`).
- The "not yet ready" timing depends on the initial-readiness delay (default 30 s) and the CPU initialization period (default 5 min) (`:167-178`).

The default scale-down stabilization window is 300 seconds. Scale-up has no window and is capped at 100% or 4 Pods per 15 seconds (`:455-486`).

Metrics Server must be deployed separately (`:113-117`). That is a prerequisite.

## 7. NetworkPolicy

- Pods are non-isolated by default.
- Any policy that selects a Pod for Ingress or Egress isolates it in that direction. Allowed traffic is then the union of all applicable rules, and reply traffic is implicitly allowed. Policies are additive and never conflict.
- **A connection needs both the source Pod's egress and the destination Pod's ingress to allow it** (`concepts/services-networking/network-policies.md:51-81`).
- Start with a namespace-wide default-deny for ingress and egress (`:209-262`). Then allow only: Service clients → API ingress; API → database egress; database ingress from the API.

**Prerequisite:** a network plugin that implements NetworkPolicy. Without one, policies have no effect (`:45-49`). Enforcement on new Pods can lag, and whether existing connections are affected is implementation-defined (`:355-394`, `:464-472`).

**DNS is not covered:** the corpus has no DNS-specific guidance. *Inference:* a default-deny egress policy also blocks DNS unless you add an explicit allow rule. Validate name resolution after applying it.

## 8. Secrets

**Base64 is not protection.** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and **anyone who can create Pods or Deployments in the namespace can read every Secret in it** (`concepts/configuration/secret.md:34-50`; `tasks/administer-cluster/encrypt-data.md:53-56`).

Required steps:

- Enable encryption at rest (`encrypt-data.md:1-32`; `tasks/administer-cluster/securing-a-cluster.md:251-265`).
- Give least-privilege RBAC on Secrets.
- Restrict workload-creation rights. Creating workloads implicitly grants access to Secrets and to every ServiceAccount in the namespace (`concepts/security/rbac-good-practices.md:100-120`).
- Consider an external secret store (`secret.md:45-48`).
- Remove plaintext-equivalent Secrets from Git. *Inference:* anyone who can read the repository can decode base64.

## 9. Storage reclaim

- Dynamically provisioned PVs get the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`; `reference/kubernetes-api/config-and-storage-resources/storage-class-v1.md:96-98`).
- The class is used *when provisioning*. To change an existing PV, you must edit or patch that PV (`storage-classes.md:34-36`; `concepts/storage/persistent-volumes.md:201-210`).
- *Inference:* changing the class does not touch PVs that already exist.

**Delete vs Retain:**
- **Delete:** deleting the PVC removes the PV and the backing storage.
- **Retain:** the PV becomes "released" and the data stays. Cleanup is manual (`persistent-volumes.md:185-210`).

**StatefulSet deletion and scale-down** are handled separately, by `persistentVolumeClaimRetentionPolicy` (`whenDeleted` and `whenScaled`, both defaulting to Retain). It needs the `StatefulSetAutoDeletePVC` feature gate. A replacement Pod after a node failure keeps its existing PVC (`concepts/workloads/controllers/statefulset.md:387-436`). Deleting a PVC directly triggers the PV's own reclaim policy.

**Recommendation:** use Retain for the database volumes.

## 10. Prioritized checklist

1. Encrypt Secrets at rest, take them out of Git, and tighten RBAC, including who can create workloads (§8).
2. Confirm the CNI enforces NetworkPolicy. Apply default-deny, then add the allow rules on both ends, then test DNS (§7).
3. Set the Deployment to `maxUnavailable: 0`, `maxSurge: 1`. Keep `minAvailable: 5` and add `AlwaysAllow`. Run a drain rehearsal (§1).
4. Add startup, readiness and liveness probes based on measured startup time (§3).
5. Set the grace period to cover `preStop` plus the longest request. Test draining under load (§4).
6. Set CPU requests on every container. Decide on CPU limits. Set memory request equal to limit (§5).
7. Deploy Metrics Server. Tune HPA `behavior`. Make sure HPA `minReplicas` and node capacity allow for the surge Pod (§6).
8. Add zone spread constraints and run a zone-failure drill (§2).
9. Set the reclaim policy to Retain and patch existing PVs (§9).

**These limits still need validation in your application or cluster; the docs do not guarantee them:**
- That requests finish within the chosen grace period, and how fast clients and load balancers react to the endpoint change.
- Capacity to hold five or more Pods while one zone is down. The PDB does not cover involuntary loss.
- When NetworkPolicy enforcement takes effect, how existing connections behave, and DNS reachability.
- How Pending Pods behave with DoNotSchedule during a zone outage.
- How accurate the HPA is during slow startup, and whether CPU throttling hides real load.