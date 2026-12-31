# Decision memo — Kubernetes v1.32 production API

**Decision: Do not approve the design as proposed.** Retain the Deployment, Service, autoscaling and dynamic provisioning, subject to the controls below. The proposed disruption settings permit availability below five replicas, the shutdown budget is unverified, and the networking and credential practices create avoidable exposure.

All citations refer to the supplied Kubernetes v1.32 documentation, relative to `/tmp/document-task-hncyXQ/docs/`. Recommendations are design decisions unless explicitly identified as documented behavior.

## 1. Availability and disruption budgets

A PodDisruptionBudget (PDB) with `minAvailable: 5` provides different protection in each scenario:

- **Node failure:** Involuntary disruptions cannot be prevented by a PDB. Failed Pods count against its budget.
- **Node drain:** An Eviction API–respecting drain can voluntarily evict one healthy Pod from six available replicas. Further evictions can block until availability recovers. Direct Pod deletion bypasses this protection.
- **Rolling update:** Deployment controllers are not constrained by PDBs. Rollout unavailability counts against the budget, but `maxUnavailable: 2` permits availability to fall to four.

Set `maxUnavailable: 1`, `maxSurge: 1`, and HPA `minReplicas: 6`. Reserve capacity for surge Pods. These settings align planned rollout availability with the objective, without guaranteeing survival of concurrent failures.

**Sources:** `concepts/workloads/pods/disruptions.md:93–143`; `reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:70–72`; `concepts/workloads/controllers/deployment.md:1186–1211`; `reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:86–88`.

## 2. Zone distribution and failure recovery

Configure a topology spread constraint selecting all API replicas, with `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, and `whenUnsatisfiable: DoNotSchedule`. Verify consistent node labels. With three eligible zones and sufficient capacity, target a 2/2/2 distribution.

For hard constraints, skew measures the difference between a domain's matching Pod count and the global minimum. `DoNotSchedule` rejects violating placements. `ScheduleAnyway` prefers reduced skew but permits imbalance.

Leave `minDomains` unset if recovery into two remaining eligible zones is required. Its effective default is one. Setting it to three makes the global minimum zero when fewer than three domains qualify, potentially blocking replacements. A zone without nodes disappears from scheduler consideration. Eligibility and remaining capacity require testing.

Losing two replicas leaves four. If five must survive immediate zone loss, provision at least eight replicas distributed 3/3/2, assuming no additional failures.

**Sources:** `concepts/scheduling-eviction/topology-spread-constraints.md:82–131,203–211,606–619`.

## 3. Probes for slow startup

Use a startup probe with `failureThreshold × periodSeconds` covering measured worst-case initialization. Until startup succeeds, Kubernetes disables readiness and liveness probes.

Use readiness to indicate whether the API can serve requests, including required database connectivity. Failed readiness removes the Pod from normal Service traffic without restarting its container. Use liveness for unrecoverable application failures such as deadlock. Avoid making a shared database outage trigger widespread restarts.

Repeated startup or liveness failures reaching the configured threshold cause container termination and restart according to the restart policy. Tune thresholds under realistic startup and load conditions.

**Sources:** `concepts/workloads/pods/pod-lifecycle.md:479–497,502–556`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313–348,401–420`.

## 4. Graceful termination and long requests

The termination grace-period clock starts before `preStop`. The kubelet runs the configured hook, then normally requests that the runtime send SIGTERM to the container's main process. An image-defined stop signal can alter this behavior. An unfinished hook may receive a one-off two-second extension. Remaining processes receive SIGKILL when shutdown time expires.

Endpoint processing occurs concurrently. Terminating endpoints can remain in EndpointSlices with `ready: false`, excluding them from regular traffic. Consumers supporting connection draining can inspect `serving`.

**Thirty seconds does not guarantee request completion.** Implement application-level draining, stop accepting new work, finish outstanding requests and close database connections. Size the grace period using measured hook duration, request duration and shutdown overhead.

**Sources:** `concepts/workloads/pods/pod-lifecycle.md:565–610,611–641`.

## 5. Resource requests, limits and CPU autoscaling

Set CPU and memory requests using representative load measurements. The scheduler uses requests to determine placement. On Linux, CPU limits impose throttling, potentially increasing latency. Memory limits are enforced reactively through out-of-memory kills, so exceeding a limit need not cause immediate termination.

CPU utilization-based HPA measures consumption relative to requested CPU. Missing relevant CPU requests in any Pod container can leave utilization undefined and prevent autoscaling on that metric. Configure requests for every container, including sidecars. Verify the resource metrics API and its provider, commonly Metrics Server.

**Sources:** `concepts/configuration/manage-resources-containers.md:17–53,230–258`; `tasks/run-application/horizontal-pod-autoscale.md:89–118`.

## 6. HPA behavior during startup and missing telemetry

The initial recommendation rounds up current replicas multiplied by the current-to-target metric ratio. The controller excludes missing samples and sets aside qualifying not-yet-ready Pods when evaluating CPU.

It then conservatively assumes missing samples consume 100% of target during downscaling and 0% during upscaling. Not-yet-ready Pods contribute 0% when reconsidering scale-up. These adjustments dampen scaling. A reversed direction or ratio within tolerance suppresses action.

Default CPU readiness and initialization windows are 30 seconds and five minutes respectively. Default downscale stabilization selects the highest recommendation from the preceding five minutes. Expect observed scaling to differ from the raw ratio, particularly during slow initialization.

**Sources:** `tasks/run-application/horizontal-pod-autoscale.md:130–147,154–202,213–218`.

## 7. Least-privilege networking

Require a CNI plugin that enforces NetworkPolicy. Establish namespace-wide default-deny ingress and egress, then add narrowly scoped permissions:

- Allow approved clients to reach the API's serving port.
- Allow API egress to database Pods on the database port and corresponding database ingress.
- Permit DNS resolution through the actual cluster DNS destination, typically UDP and TCP port 53.

Ingress and egress isolation operate independently. Policies are additive, so broad existing permissions must be removed. Both source egress and destination ingress must permit Pod-to-Pod connections. Reply traffic is implicitly allowed. Verify Service address translation and actual DNS routing with the installed plugin.

**Sources:** `concepts/services-networking/network-policies.md:45–81,109–132,190–203,254–262`; `tasks/administer-cluster/dns-debugging-resolution.md:157–174`.

## 8. Secret protection

Reject base64-encoded credentials in Git. Base64 is reversible encoding and provides no confidentiality. Kubernetes Secrets are stored unencrypted in etcd by default.

Enable and verify API server encryption at rest, including rewriting existing Secrets so encryption applies to previously stored data. Restrict Secret access through least-privilege RBAC and expose credentials only to necessary containers. Consider an external Secret store.

Restrict Pod and Deployment creation as well. Anyone authorized to create Pods in a namespace can indirectly read its Secrets by mounting them, even without direct Secret-read permission.

**Sources:** `concepts/configuration/secret.md:35–48,286–306,455–457`; `tasks/administer-cluster/encrypt-data.md:523–579,590–615`.

## 9. Persistent storage and database retention

Dynamic provisioning applies the StorageClass reclaim policy when creating PVs, defaulting to `Delete`. Changing the class configuration does not retroactively update existing PVs. Inspect and patch those separately.

After PVC deletion, `Retain` preserves the released PV and underlying storage for manual reclamation. With supporting plugins, `Delete` removes both the PV and backing storage. PVC protection delays removal while a Pod actively uses the claim.

If the database uses a StatefulSet, its PVC retention policy independently controls claim deletion through `whenDeleted` and `whenScaled`. Both default to `Retain`. Explicit `Delete` settings can trigger PVC deletion and subsequent PV reclamation. Verify feature-gate support. Prefer `Retain` for database storage and document recovery procedures.

**Sources:** `concepts/storage/storage-classes.md:32–36,126–135`; `concepts/storage/persistent-volumes.md:130–136,178–210`; `concepts/workloads/controllers/statefulset.md:387–423`.

## 10. Prioritized rollout and validation checklist

1. **Before production exposure**, remove credentials from Git, rotate exposed credentials, verify encryption and RBAC, test network enforcement, and audit existing database PV reclaim policies.
2. **Before deployment**, establish resource requests, metrics availability, probe thresholds, zone labels, surge capacity and a measured shutdown budget.
3. **In staging**, exercise rolling updates, node drains, abrupt node loss and zone loss separately. Record available replicas, pending Pods, request failures and recovery times.
4. **Under sustained load**, test slow startup, missing metrics, CPU throttling, database outages and termination during long requests. Confirm HPA behavior and successful request draining.
5. **Before approval**, demonstrate database restoration and test PVC deletion and StatefulSet scaling using disposable data.

Production approval depends on measured evidence. The documentation does not establish sufficient surviving-zone capacity, application shutdown duration, acceptable startup latency, actual CNI enforcement, or database recovery time. Define acceptance criteria for each and block rollout if testing fails.

**Sources:** `concepts/workloads/pods/disruptions.md:130–143,195–217`; `concepts/workloads/pods/pod-lifecycle.md:591–641`; `tasks/run-application/horizontal-pod-autoscale.md:154–218`; `concepts/services-networking/network-policies.md:45–81`; `concepts/storage/persistent-volumes.md:178–210`.