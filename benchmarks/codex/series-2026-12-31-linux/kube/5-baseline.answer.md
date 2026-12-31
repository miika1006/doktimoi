# Decision memo — Kubernetes v1.32 production API

**Decision — Defer production approval pending remediation and validation.**

The proposed design permits availability below five replicas, exposes database credentials, and risks interrupting requests and deleting persistent data. Retain the Deployment and Service architecture, subject to the controls below.

All citations refer to the supplied Kubernetes v1.32 documentation. Paths are relative to `/tmp/document-task-KlhqTT/docs`, followed by inclusive source line ranges.

## 1. Disruption budget and rolling updates

A PodDisruptionBudget (PDB) with `minAvailable: 5` provides different protection in three scenarios.

- **Node failure:** Involuntary disruptions cannot be prevented by a PDB, although unavailable Pods count against its budget. Losing two replicas leaves four.
- **Node drain:** With six healthy replicas, the Eviction API permits one healthy eviction. Further evictions can be rejected until availability recovers. `kubectl drain` retries and may time out. This protection requires eviction-aware operations.
- **Rolling update:** Deployment controllers are not constrained by PDBs. The proposed `maxUnavailable: 2` permits availability to fall to four. Rollout unavailability nevertheless counts against the PDB.

Keep `minAvailable: 5`, configure `maxUnavailable: 1` and `maxSurge: 1`, and reserve surge capacity. Set HPA `minReplicas: 6` to preserve the intended baseline. Concurrent failures can still breach five.

*Sources:* `concepts/workloads/pods/disruptions.md:26–34,100–141`; `tasks/run-application/configure-pdb.md:131–132,238–239`; `concepts/workloads/controllers/deployment.md:1186–1211`; `reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:86–88`.

## 2. Zone distribution and failure recovery

Configure a Pod topology spread constraint using the API's matching label selector, `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, and `whenUnsatisfiable: DoNotSchedule`. Verify consistent node labels. With six replicas and three eligible, adequately provisioned zones, target a 2/2/2 distribution.

For hard constraints, skew measures the difference between the prospective matching Pod count in a domain and the global minimum. `DoNotSchedule` rejects violating placements. `ScheduleAnyway` permits them while favoring lower skew.

Leave `minDomains` at its effective default of one if recovery across surviving zones is preferred. If a failed zone disappears from eligible domains, replacements can spread across two remaining zones. With `minDomains: 3`, the global minimum becomes zero when fewer than three domains qualify, potentially blocking replacements. Failed nodes that remain represented can complicate scheduling.

Losing one balanced zone initially leaves four replicas. If five must survive immediately, increase baseline capacity and validate placement.

*Sources:* `concepts/scheduling-eviction/topology-spread-constraints.md:82–130,203–211,606–619`.

## 3. Startup, readiness and liveness

Use separate HTTP health checks with distinct purposes.

- **Startup:** Allow measured worst-case initialization through `failureThreshold × periodSeconds`. Other probes remain disabled until startup succeeds.
- **Readiness:** Check whether the API can serve requests, including indispensable database connectivity. Failure removes the Pod from normal Service traffic while the container continues running and probing.
- **Liveness:** Detect unrecoverable application failures such as deadlock. Avoid restarting every replica during a shared database outage.

Consecutive startup or liveness failures reaching the configured threshold trigger container termination and restart under the applicable restart policy. Readiness failure alone does not restart the container.

*Sources:* `concepts/workloads/pods/pod-lifecycle.md:478–497,509–527,544–557`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313–340,412–422`.

## 4. Graceful termination and long requests

The grace-period countdown begins **before** `preStop`. During ordinary graceful termination, the kubelet runs the hook, then requests container shutdown, normally through `SIGTERM`. Image-configured stop signals can differ. An unfinished hook may receive a one-off two-second extension. Remaining processes receive `SIGKILL` when forced shutdown occurs.

Concurrently, the control plane updates Service endpoints. Terminating endpoints can remain in EndpointSlices with `ready: false`, excluding them from regular traffic. Drain-aware consumers can examine `serving`.

Thirty seconds is the default grace period, with no guarantee that requests finish. Implement application shutdown that stops accepting new work, drains existing requests and closes database connections. Size the grace period from measured hook duration, request completion and cleanup time.

*Sources:* `reference/kubernetes-api/workload-resources/pod-v1.md:1006–1008`; `concepts/workloads/pods/pod-lifecycle.md:567–574,591–609,612–640`.

## 5. Resource requests, limits and CPU autoscaling

Set explicit CPU and memory requests for every container. Requests guide scheduling. CPU requests also typically determine relative CPU weighting under contention, and containers may use spare capacity above their requests.

CPU limits enforce a ceiling through throttling, potentially increasing request latency. Memory limits are enforced reactively through OOM kills, so exceeding a limit may cause termination without immediate enforcement.

CPU utilization-based HPA measures consumption relative to CPU requests. Missing relevant requests in any container leave Pod utilization undefined and prevent autoscaling action for that metric. Verify effective requests, including sidecars. A configured limit can become the request when no other default applies.

*Sources:* `concepts/configuration/manage-resources-containers.md:18–53,64–66,251–258`; `tasks/run-application/horizontal-pod-autoscale.md:89–102`.

## 6. HPA behavior during startup and missing telemetry

The basic recommendation is the current replica count multiplied by current-to-target utilization, rounded upward. Actual behavior includes safeguards.

The controller discards failed Pods, ignores terminating Pods, and sets aside missing metrics and relevant pre-readiness CPU samples. During recalculation, missing samples count as 100% of target for downscaling and 0% for upscaling. Not-yet-ready Pods also count as zero during prospective scale-up.

These adjustments dampen scaling. A reversed direction or ratio within tolerance (default 10%) cancels scaling. Reported utilization can still reflect the original average.

Default CPU readiness and initialization windows are 30 seconds and five minutes respectively. Downscale stabilization selects the highest recommendation from the preceding five minutes by default. Verify the resource metrics API and separately deployed Metrics Server or equivalent provider.

*Source:* `tasks/run-application/horizontal-pod-autoscale.md:76–80,113–118,129–202,213–218`.

## 7. Least-privilege networking

Require a CNI plugin that enforces NetworkPolicy. Establish namespace-wide default-deny ingress and egress, then explicitly permit:

- Approved clients or ingress components to reach the API port.
- API Pods to reach database Pods on the database port.
- Required DNS resolution through the actual cluster DNS destination, typically UDP and TCP port 53.

Ingress and egress isolation operate independently. Applicable policies combine additively, so a permissive policy can undermine restrictions. Pod-to-Pod connections require both source egress and destination ingress permission. Replies to permitted connections are implicitly allowed. Account for documented node-traffic exceptions and validate actual Service routing.

*Sources:* `concepts/services-networking/network-policies.md:47–81,110–127,194–201,254–262`; `tasks/administer-cluster/dns-debugging-resolution.md:159–170`.

## 8. Secret protection

Reject base64-encoded credentials in Git. Base64 is reversible encoding and provides no confidentiality. Rotate credentials already exposed and deliver Secret values through a protected deployment process.

Secrets are stored unencrypted in the underlying datastore by default. Enable API-server encryption at rest, rewrite existing Secrets and verify encryption. Restrict Secret access through least-privilege RBAC and expose credentials only to containers requiring them.

Restrict Pod creation and equivalent workload creation privileges in the namespace. Someone authorized to create Pods can indirectly read namespace Secrets by mounting them, even without direct Secret-read permission.

*Sources:* `concepts/configuration/secret.md:36–49,280–306,455–457`; `tasks/administer-cluster/encrypt-data.md:600–614,623–634`.

## 9. Persistent storage and database retention

Dynamically provisioned PersistentVolumes (PVs) inherit their StorageClass reclaim policy, defaulting to `Delete`. Changing the class configuration does not retroactively update existing PVs. Inspect and patch existing PVs individually.

After PersistentVolumeClaim (PVC) deletion, `Retain` preserves the released PV and underlying storage for manual reclamation. With supporting plugins, `Delete` removes both the PV and backing storage. Choose `Retain` for database data.

If the database uses a StatefulSet, its PVC retention policy separately controls claim deletion. Both `whenDeleted` and `whenScaled` default to `Retain`. Setting either to `Delete` removes affected template-created claims after their Pods disappear, potentially triggering PV reclamation. Verify the documented `StatefulSetAutoDeletePVC` feature prerequisite before relying on that field.

*Sources:* `concepts/storage/storage-classes.md:126–135`; `concepts/storage/persistent-volumes.md:178–210`; `concepts/workloads/controllers/statefulset.md:387–423`.

## 10. Prioritized rollout and validation checklist

1. **Protect credentials and data first.** Rotate exposed credentials, verify encryption and RBAC, inventory PV policies, and demonstrate database restoration using disposable test resources.
2. **Establish cluster prerequisites.** Verify zone labels, surviving-zone and surge capacity, metrics availability, NetworkPolicy enforcement, permitted DNS and database connectivity, and rejection of unauthorized connections.
3. **Validate application behavior.** Load-test CPU throttling, memory peaks, startup duration and HPA response. Simulate database failure and terminate Pods during long requests.
4. **Exercise availability controls.** Deploy the revised rollout settings, observe Ready replicas during updates and drains, then simulate zone loss. Approve production only when measured outcomes satisfy the agreed availability and recovery objectives.

**Outstanding limits:** The documentation establishes neither application-specific shutdown duration, sufficient surviving-zone capacity, suitable CPU scaling targets, nor database recovery correctness. These require empirical validation before approval.

*Sources:* `concepts/workloads/pods/disruptions.md:193–220`; `concepts/workloads/controllers/deployment.md:326–331`; `concepts/workloads/pods/pod-lifecycle.md:619–640`; `tasks/run-application/horizontal-pod-autoscale.md:153–202`; `concepts/storage/persistent-volumes.md:185–210`.