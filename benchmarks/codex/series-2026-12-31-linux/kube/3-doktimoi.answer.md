# Decision memo — Kubernetes v1.32 production API

**Decision: Do not approve the design as proposed.** The current configuration permits availability below five replicas, exposes database credentials, and leaves request completion and storage recovery insufficiently protected. Approve production deployment after the following changes and validation exercises.

All citations refer to source lines in the supplied Kubernetes v1.32 documentation, relative to `/tmp/document-task-UKQnSJ/docs/`.

## 1. Disruption budget and rolling updates

Keep `minAvailable: 5` with a selector matching the API Pods. Its protection depends on the disruption mechanism.

- **Node failure.** Involuntary disruptions cannot be prevented by a PodDisruptionBudget (PDB). Failed replicas count against the budget, but availability can fall below five.
- **Node drain.** With six healthy replicas, the Eviction API permits one healthy Pod eviction while preserving five. Subsequent evictions may be rejected until replacements become Ready. A drain can consequently block or time out. Direct Pod deletion bypasses this protection.
- **Rolling update.** Deployment controllers are not constrained by PDBs during updates, although unavailable Pods count against the budget. The proposed `maxUnavailable: 2` permits availability to fall to four.

Configure `maxUnavailable: 1` and `maxSurge: 1`, reserve capacity for the additional Pod, and set HPA `minReplicas: 6`. These choices preserve the intended rollout margin under normal conditions. Concurrent failures can still defeat it.

*Sources —* `concepts/workloads/pods/disruptions.md:93–141`, `tasks/run-application/configure-pdb.md:108–146,238–240`, `concepts/workloads/controllers/deployment.md:1189–1212`, `reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:59–88`.

## 2. Zone distribution and failure recovery

Configure `topologySpreadConstraints` with `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, and a label selector matching the API. Verify consistent node labels. Target two replicas per zone.

With `DoNotSchedule`, skew limits the difference between the target domain’s matching Pod count and the global minimum across eligible domains. Placements exceeding the limit are rejected. `ScheduleAnyway` prefers placements that reduce imbalance while permitting violations.

Recommend `DoNotSchedule` initially, leaving `minDomains` at its effective default of one. If an unavailable zone ceases to be eligible, replacements can potentially spread across the remaining two zones. Setting `minDomains: 3` makes the global minimum zero when fewer than three domains qualify, potentially blocking replacements. A failed zone that remains counted can also impede scheduling.

An evenly distributed six-replica deployment immediately loses two replicas during complete zone loss. If five surviving replicas are mandatory, increase baseline capacity and validate placement. Scheduling constraints also do not guarantee continued balance after Pod removal.

*Sources —* `concepts/scheduling-eviction/topology-spread-constraints.md:76–135,517–531,605–620`.

## 3. Startup, readiness and liveness probes

Use three distinct checks.

- **Startup** should confirm initialization has completed. Size `failureThreshold × periodSeconds` for measured worst-case startup. Until startup succeeds, readiness and liveness probes remain disabled. Exhausting the startup failure allowance kills the container, subject to its restart policy.
- **Readiness** should establish whether the API can serve requests, including database availability if that dependency is essential. Failure removes the Pod from matching Service endpoints without itself restarting the container.
- **Liveness** should detect unrecoverable application failures such as deadlocks. Repeated failure triggers container termination and restart according to policy. Avoid making a shared database outage trigger widespread API restarts.

*Sources —* `concepts/workloads/pods/pod-lifecycle.md:474–500,524–528`, `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31–35,342–347`.

## 4. Graceful termination and long requests

The termination grace-period countdown begins before `preStop`. The kubelet runs the hook, then normally requests SIGTERM delivery to the container’s main process. An image-defined stop signal can alter this behavior. An unfinished hook may receive a one-off two-second extension.

Concurrently, the control plane updates Service endpoints. Terminating endpoints can remain in EndpointSlices with `ready: false`, excluding them from regular traffic. Drain-aware consumers can inspect `serving`. Once grace expires, remaining processes receive SIGKILL.

**Thirty seconds does not guarantee request completion.** Implement application-level draining that stops accepting new work and finishes outstanding requests. Measure hook duration, endpoint propagation and request completion time, then configure `terminationGracePeriodSeconds` with sufficient margin.

*Sources —* `reference/kubernetes-api/workload-resources/pod-v1.md:1008–1008`, `concepts/workloads/pods/pod-lifecycle.md:560–645`.

## 5. Resource requests, limits and CPU autoscaling

Set explicit, measured CPU and memory requests for every container. Requests inform scheduling and resource allocation. Containers can exceed requests when resources are available.

CPU limits impose a hard ceiling through throttling, potentially increasing API latency. Memory limits are enforced reactively through out-of-memory kills under memory pressure. Excessive memory consumption may therefore cause termination without an immediate response at the configured threshold.

CPU utilization-based HPA calculates usage relative to CPU requests. If a relevant container lacks an effective CPU request, Pod utilization is undefined and HPA takes no action for that metric. Verify effective requests after admission and ensure the resource metrics API is operational, typically through Metrics Server.

*Sources —* `concepts/configuration/manage-resources-containers.md:16–72`, `tasks/run-application/horizontal-pod-autoscale.md:75–116,257–274`.

## 6. HPA behavior during startup and missing metrics

The basic recommendation is the current replica count multiplied by current utilization divided by target utilization, rounded upward. Actual decisions include several safeguards.

HPA initially sets aside missing measurements and qualifying not-yet-ready Pods. For missing metrics, it assumes 100% of target consumption during downscaling and zero during upscaling. During potential scale-up, not-yet-ready Pods are also conservatively assigned zero consumption.

These adjustments dampen scaling. A recalculated ratio that reverses direction or enters tolerance produces no action. The default tolerance is 10%. Reported utilization can differ from the adjusted calculation.

The default downscale stabilization window is five minutes. HPA selects the highest recent recommendation, reducing premature scale-down. Test these behaviors against prolonged startup and traffic bursts.

*Sources —* `tasks/run-application/horizontal-pod-autoscale.md:130–202,204–225`.

## 7. Least-privilege networking

Establish default-deny ingress and egress policies. Explicitly allow approved callers to reach the API port, API Pods to reach the database port, and required DNS queries to the cluster resolver. Restrict database ingress to authorized API Pods.

Ingress and egress isolation operate independently. Applicable policies combine additively, so a permissive rule can undermine otherwise restrictive policies. Both source egress and destination ingress must permit a Pod-to-Pod connection. Reply traffic is implicitly allowed.

Confirm that the installed CNI plugin implements NetworkPolicy. Creating policy objects alone provides no enforcement without a supporting implementation. Test permitted connections and attempted unauthorized access.

*Sources —* `concepts/services-networking/network-policies.md:36–81`, `concepts/security/multi-tenancy.md:210–234`.

## 8. Secret protection

Reject base64-encoded database credentials in Git. Base64 is reversible encoding and provides no confidentiality. Kubernetes Secrets are stored unencrypted in etcd by default.

Enable API-server encryption at rest for Secrets, verify encrypted storage, and rewrite existing Secrets so encryption applies retrospectively. Keep credentials outside ordinary version-controlled manifests.

Apply least-privilege RBAC to `get`, `list` and `watch`, all of which can expose Secret contents. Restrict Pod and Deployment creation because authorized workload creators can mount namespace Secrets indirectly. Separate trust boundaries using namespaces and expose credentials only to containers requiring them.

*Sources —* `concepts/configuration/secret.md:31–55`, `concepts/security/rbac-good-practices.md:95–120`, `tasks/administer-cluster/encrypt-data.md:574–612`.

## 9. Persistent storage and database retention

Dynamically provisioned PersistentVolumes (PVs) inherit their StorageClass reclaim policy at creation, defaulting to `Delete`. Changing the class policy does not retroactively update existing PVs. Inspect and patch existing PVs individually.

After PersistentVolumeClaim (PVC) deletion and release, `Retain` preserves the volume and data for manual reclamation. `Delete`, where supported, removes both the PV and underlying storage asset.

If the database uses a StatefulSet, deleting or scaling it down retains template-created PVCs by default. Optional `whenDeleted` and `whenScaled` policies can independently request deletion of affected claims. Verify the documented `StatefulSetAutoDeletePVC` feature-gate prerequisites before using these controls.

Recommend `Retain` for database PVs and PVCs, alongside tested recovery procedures.

*Sources —* `concepts/storage/storage-classes.md:126–135`, `concepts/storage/persistent-volumes.md:180–210`, `concepts/workloads/controllers/statefulset.md:387–423`.

## 10. Prioritized rollout and validation checklist

1. **Protect credentials and data first.** Remove credentials from Git, verify encryption and RBAC, inspect existing PV policies, and successfully restore a database backup.
2. **Establish cluster prerequisites.** Verify zone labels, spare scheduling capacity, NetworkPolicy enforcement, DNS connectivity and resource metrics availability.
3. **Validate application behavior.** Load-test resource settings, slow startup, database outages, probe thresholds, throttling and graceful completion of long requests.
4. **Exercise disruptions before promotion.** Perform a rolling update, controlled node drain, simulated node failure and zone-loss exercise. Observe Ready replicas, pending replacements, request errors and HPA recommendations.
5. **Promote only after acceptance criteria pass.** Require five healthy replicas during isolated planned maintenance and ordinary rollouts. Establish a separate, explicitly tested zone-failure objective.

The documentation does not establish this application's worst-case shutdown duration, sufficient surviving-zone capacity, actual autoscaling response under load, or database recovery time. These remain production validation requirements.

*Sources —* `concepts/workloads/pods/disruptions.md:93–141`, `concepts/workloads/pods/pod-lifecycle.md:584–645`, `concepts/scheduling-eviction/topology-spread-constraints.md:605–620`, `tasks/run-application/horizontal-pod-autoscale.md:130–225`, `concepts/storage/persistent-volumes.md:180–210`.