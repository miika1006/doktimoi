# Decision memo — Kubernetes v1.32 production API

**Decision: Do not approve the proposed configuration for production as written.** Retain the Deployment, Service, autoscaling and dynamic provisioning architecture, subject to the controls and validation below. The principal risks are insufficient failure capacity, interrupted requests, credential exposure and unintended database deletion.

All citations refer to local files relative to `/tmp/document-task-F8QHKg/docs/`. Recommendations are design choices unless identified as documented behavior.

## 1. Disruption budget and rolling updates

A PodDisruptionBudget (PDB) with `minAvailable: 5` provides different protection in three scenarios.

- **Node failure.** Involuntary disruptions cannot be prevented by a PDB, although unavailable Pods count against its budget. Multiple replicas can disappear simultaneously.
- **Node drain.** An Eviction API–respecting drain permits eviction while five selected Pods remain healthy. With six healthy replicas, one eviction is initially permissible. Further evictions can block until replacements become Ready.
- **Rolling update.** Deployment controllers are not constrained by PDBs. The proposed `maxUnavailable: 2` permits availability to fall to four during rollout.

Keep `minAvailable: 5`, set `maxUnavailable: 1` and `maxSurge: 1`, and configure HPA `minReplicas: 6`. Reserve capacity for surge Pods. These settings align planned disruptions with the availability objective, without guaranteeing survival of concurrent failures.

*Sources —* `concepts/workloads/pods/disruptions.md:106–136`; `tasks/run-application/configure-pdb.md:126–135,236–239`; `concepts/workloads/controllers/deployment.md:1186–1211`; `reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:86–88`.

## 2. Zone distribution and failure capacity

Configure a topology spread constraint selecting the API Pods, with `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1` and `whenUnsatisfiable: DoNotSchedule`. Ensure nodes carry consistent zone labels.

The topology key groups nodes by label value. With hard enforcement, skew limits the difference between the candidate domain's matching Pod count and the global minimum. Six replicas across three eligible zones should yield 2/2/2. `ScheduleAnyway` instead favors placements reducing skew while permitting imbalance.

If a zone disappears from eligible domains, the default `minDomains: 1` allows balancing across remaining eligible zones, subject to capacity. Setting `minDomains: 3` makes the global minimum zero when fewer than three domains remain, potentially blocking replacements. A failed zone might remain represented by existing nodes, so test actual eligibility behavior.

**Six replicas cannot preserve five through loss of a two-replica zone.** If immediate five-replica survival is mandatory, provision at least eight replicas under balanced 3/3/2 placement and verify distribution after scale-down.

*Sources —* `concepts/scheduling-eviction/topology-spread-constraints.md:82–130,527–529,607–619`.

## 3. Startup, readiness and liveness

Use separate HTTP health checks with distinct responsibilities.

- **Startup** should confirm initialization. Set `failureThreshold × periodSeconds` to accommodate measured worst-case startup. Liveness and readiness remain disabled until startup succeeds.
- **Readiness** should confirm the API can serve requests, including essential database dependencies. Failure removes the Pod from matching Service endpoints without requiring a restart.
- **Liveness** should detect unrecoverable application failure, such as a deadlock. Avoid making database availability a liveness condition that could trigger widespread restarts.

Consecutive startup or liveness failures reaching the configured threshold cause container termination and restart according to restart policy. Readiness recovery allows traffic to resume.

*Sources —* `concepts/workloads/pods/pod-lifecycle.md:479–497,514–527`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311–347,398–419`.

## 4. Graceful termination and long requests

The termination grace-period clock starts **before** `preStop`. The kubelet runs the configured hook, then normally requests SIGTERM delivery to the container's main process. A hook still running at expiry can receive a one-off two-second extension. Remaining processes eventually receive SIGKILL.

Concurrently, the control plane updates Service endpoints. Terminating endpoints can remain in EndpointSlices with `ready: false`, excluding them from regular traffic. Endpoint removal and local shutdown are not a strictly serialized operation.

Thirty seconds is the default grace period and provides no request-completion guarantee. Implement shutdown handling that stops accepting new work and drains existing requests. Size the grace period using measured hook duration, endpoint propagation and outstanding request completion time.

*Sources —* `reference/kubernetes-api/workload-resources/pod-v1.md:1006–1008`; `concepts/workloads/pods/pod-lifecycle.md:567–577,581–610,612–639`.

## 5. Resource requests, limits and CPU autoscaling

Set explicit CPU and memory requests for every container. The scheduler uses requests when determining node capacity. CPU requests also influence relative CPU allocation under contention.

CPU limits impose a ceiling through throttling, potentially increasing latency. Memory limits are enforced reactively through out-of-memory kills. Benchmark both limits against startup activity and peak request concurrency.

Utilization-based HPA computes CPU use relative to requested CPU. If relevant requests are missing from containers, Pod CPU utilization is undefined and HPA cannot act on that metric. Verify effective requests, including sidecars, and provide a working resource metrics API, typically through Metrics Server.

*Sources —* `concepts/configuration/manage-resources-containers.md:43–54,63–66,230–239,245–258`; `tasks/run-application/horizontal-pod-autoscale.md:91–102,112–118`.

## 6. HPA behavior under incomplete observations

The initial recommendation is current replicas multiplied by observed-to-target utilization, rounded upward. The default tolerance of 0.1 suppresses small changes.

HPA sets aside missing metrics and certain CPU observations from initializing or not-yet-ready Pods. It conservatively assumes missing Pods consume 100% of target during proposed downscaling and 0% during upscaling. Not-yet-ready Pods also contribute assumed zero utilization during proposed scale-up.

These adjustments dampen scaling. If recalculation reverses direction or enters tolerance, scaling stops. Default downscale stabilization selects the highest recommendation from the preceding five minutes, delaying reductions after load falls. Slow startup can therefore materially affect observed scaling behavior.

*Sources —* `tasks/run-application/horizontal-pod-autoscale.md:132–147,154–201,213–217`.

## 7. Least-privilege networking

Require a CNI/network plugin that enforces NetworkPolicy. Establish namespace-wide default-deny ingress and egress, then explicitly permit:

- Approved callers to reach the API's serving port.
- API Pods to reach database Pods on the database port.
- Required DNS resolution to the cluster resolver, including UDP and TCP port 53 where applicable.

Ingress and egress isolation operate independently. Applicable policies combine additively, so an overly broad allow rule can undermine the intended restrictions. Pod-to-Pod connections require both source egress and destination ingress permission. Replies to allowed connections are implicitly permitted.

Verify selectors, resolver addresses and enforcement through positive and negative connectivity tests. Creating policy objects alone establishes no enforcement guarantee.

*Sources —* `concepts/services-networking/network-policies.md:45–81,110–131,254–268`; `tasks/administer-cluster/dns-debugging-resolution.md:159–170`.

## 8. Secret protection

Reject base64-encoded credentials in Git. Base64 is reversible encoding, and repository readers could recover the credentials. Kubernetes also stores Secrets unencrypted in etcd by default.

Enable encryption at rest, rewrite existing Secrets to encrypt previously stored data, and verify encryption in storage. Restrict Secret access through least-privilege RBAC, including `get`, `list` and `watch`.

Restrict Pod and workload creation in sensitive namespaces because creators can mount namespace Secrets and obtain their contents indirectly. Expose credentials only to containers requiring them. Rotate any credentials already committed.

*Sources —* `concepts/configuration/secret.md:36–48,286–307,455–457`; `concepts/security/rbac-good-practices.md:93–105`; `tasks/administer-cluster/encrypt-data.md:523–529,574–597`.

## 9. Persistent storage and database retention

Dynamically provisioned PVs inherit their StorageClass reclaim policy at provisioning. The default is `Delete`. Changing the class configuration for future provisioning does not retroactively update existing PVs. Inspect and patch existing PVs individually.

After PVC deletion and release, `Retain` preserves the storage for manual reclamation. With supporting plugins, `Delete` removes both the PV and underlying storage asset. PVC deletion can be postponed while a Pod uses it.

If the database uses a StatefulSet, its claim-retention policy separately controls PVC deletion. Both `whenDeleted` and `whenScaled` default to `Retain`. Explicit `Delete` can remove associated claims after affected Pods are deleted, subsequently invoking PV reclamation. Verify feature availability before relying on these fields.

Choose `Retain` for database PVs and both StatefulSet retention settings, with tested recovery procedures.

*Sources —* `concepts/storage/storage-classes.md:126–135`; `concepts/storage/persistent-volumes.md:123–135,178–210`; `concepts/workloads/controllers/statefulset.md:387–423`.

## 10. Prioritized rollout and validation checklist

| Priority | Release requirement |
|---|---|
| **P0 — Security and data** | Remove Git credentials, rotate exposed values, verify encryption and RBAC, test network isolation and DNS, and confirm database PV retention and restoration. |
| **P0 — Availability** | Resolve the zone-loss capacity requirement. Configure replica minimums, topology constraints, PDB and rollout limits. Simulate node drain and zone failure separately. |
| **P1 — Application lifecycle** | Measure cold startup, validate probe behavior during database outages, and terminate Pods carrying long requests. Confirm successful draining before grace expiry. |
| **P1 — Scaling** | Load-test CPU requests, throttling, memory consumption, missing metrics, readiness delays and five-minute downscale stabilization. |
| **P2 — Release** | Perform a monitored rollout, observe available replicas and request failures, and rehearse Deployment rollback before full production adoption. |

The documents cannot establish actual startup duration, maximum request-draining time, surviving-zone capacity, CNI enforcement correctness or database recoverability. Treat each as an empirical release gate requiring application or cluster evidence.

*Sources —* `concepts/workloads/pods/disruptions.md:163–220`; `concepts/workloads/controllers/deployment.md:397–408,538–554`; `tasks/run-application/horizontal-pod-autoscale.md:183–217`; `concepts/workloads/pods/pod-lifecycle.md:619–639`; `concepts/storage/persistent-volumes.md:185–210`.