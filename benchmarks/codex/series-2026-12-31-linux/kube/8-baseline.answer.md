# Decision memo — Kubernetes v1.32 production API

**Decision: Do not approve the design as proposed.** Retain the Deployment and Service architecture, but revise disruption handling, shutdown behavior, resource configuration, security, and storage safeguards before production release. Six replicas provide limited redundancy against correlated failures.

All citations below reference local files relative to `/tmp/document-task-ky8izh/docs/`. Recommendations are design choices derived from the documented behavior.

## 1. Availability and disruption budgets

A PodDisruptionBudget (PDB) with `minAvailable: 5` does **not** guarantee five available replicas in every scenario.

- **Node failure:** Involuntary disruptions cannot be prevented by a PDB, although unavailable Pods count against its budget.
- **Node drain:** A drain using the Eviction API respects the PDB. With six healthy replicas, one healthy Pod can be evicted. Further evictions may block until replacements become Ready. Direct deletion bypasses this protection.
- **Rolling update:** Deployment controllers are not constrained by PDBs. The proposed `maxUnavailable: 2` permits availability to fall to four replicas.

Recommend `maxUnavailable: 1`, `maxSurge: 1`, and HPA `minReplicas: 6`. Reserve capacity for surge Pods. These settings align planned rollout availability with the objective, subject to independent failures.

*Sources:* `concepts/workloads/pods/disruptions.md:107–136`, `tasks/run-application/configure-pdb.md:131–132,236–240`, `concepts/workloads/controllers/deployment.md:1186–1211`, `reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:86–88`.

## 2. Zone distribution

Configure a topology spread constraint matching the API's Pods, with `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, and `whenUnsatisfiable: DoNotSchedule`. Verify consistent node labels. The intended six-replica distribution is 2–2–2.

For hard constraints, `maxSkew` limits the difference between the prospective domain count and the global minimum. `DoNotSchedule` rejects placements violating that limit. `ScheduleAnyway` allows placement while preferring lower skew.

Zone failure behavior depends on which domains remain eligible. With two eligible zones and default `minDomains: 1`, replacement Pods can spread across those zones if capacity permits. With `minDomains: 3`, fewer than three eligible domains makes the global minimum zero, potentially blocking replacements. Taint and affinity policies also affect eligibility.

Losing one evenly populated zone immediately leaves four replicas. If five must survive zone loss, provision at least eight evenly distributed replicas (3–3–2) and validate recovery. Spread constraints do not continuously rebalance existing Pods.

*Sources:* `concepts/scheduling-eviction/topology-spread-constraints.md:82–131,179–188,208–211,605–619`.

## 3. Startup, readiness, and liveness

Use three application-specific HTTP probes.

- **Startup:** Allow a measured worst-case initialization interval through `failureThreshold × periodSeconds`. Startup success enables readiness and liveness probing.
- **Readiness:** Check whether the API can serve requests, including indispensable database connectivity. Failure removes the Pod from matching Service endpoints without restarting its container.
- **Liveness:** Detect an unrecoverable application failure, such as a deadlock. Avoid making a temporary database outage trigger widespread restarts.

Consecutive startup or liveness failures reaching the configured threshold cause container termination and restart according to restart policy. Choose thresholds through load testing to avoid unnecessary restarts during initialization or overload.

*Sources:* `concepts/workloads/pods/pod-lifecycle.md:480–497,512–526,544–554`, `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313–342,412–422`.

## 4. Termination and long requests

The termination grace-period countdown starts **before** `preStop`. The kubelet invokes the hook when configured with a nonzero grace period, then requests container shutdown, normally through SIGTERM to process 1. An image-defined stop signal may change this behavior.

An unfinished hook can receive a one-off two-second extension. Remaining processes receive SIGKILL when grace expires.

Concurrently, the control plane updates Service endpoints. Terminating endpoints may remain in EndpointSlices with `ready: false`, excluding them from regular traffic. Consumers supporting draining can inspect `serving`.

Thirty seconds is the default and provides no request-completion guarantee. Implement shutdown handling that stops accepting new work and completes outstanding requests. Size the grace period using measured hook duration, endpoint propagation, request duration, and shutdown overhead.

*Sources:* `reference/kubernetes-api/workload-resources/pod-v1.md:1006–1008`, `concepts/workloads/pods/pod-lifecycle.md:567–577,581–610,612–641`.

## 5. Resources and CPU autoscaling

Set measured CPU and memory requests for every container. Requests guide scheduling, and CPU requests typically determine relative CPU weighting under contention. Containers can exceed requests when resources are available.

CPU limits enforce a ceiling through throttling, potentially increasing request latency. Memory limits are enforced reactively through out-of-memory (OOM) kills, so exceeding a limit need not produce immediate termination.

CPU utilization-based HPA compares usage with requested CPU. If relevant requests are missing from any container, Pod CPU utilization is undefined and HPA cannot act on that metric. Verify resource metrics availability, normally supplied by Metrics Server, before relying on autoscaling.

*Sources:* `concepts/configuration/manage-resources-containers.md:18–23,27–54,250–258`, `tasks/run-application/horizontal-pod-autoscale.md:89–102,113–118`.

## 6. HPA behavior during startup and missing metrics

The basic recommendation is the ceiling of current replicas multiplied by the current-to-target metric ratio. Kubernetes adjusts this calculation conservatively.

Missing metrics are initially set aside. During recalculation, missing Pods are assumed to consume 100% of target for downscaling and 0% for upscaling. Not-yet-ready Pods and CPU samples preceding readiness are also set aside. During potential scale-up, not-yet-ready Pods are assumed to consume 0% of target.

The default initial readiness delay is 30 seconds, and the CPU initialization period is five minutes. A recalculated ratio reversing direction or falling within tolerance prevents scaling.

Default downscale stabilization chooses the highest recommendation from the preceding five minutes. Consequently, observed scaling can differ substantially from the raw ratio, particularly during slow startup.

*Source:* `tasks/run-application/horizontal-pod-autoscale.md:130–153,156–202,213–218`.

## 7. Least-privilege networking

Require a CNI network plugin that enforces NetworkPolicy. Creating policies without enforcement support provides no isolation.

Apply namespace-wide default-deny policies for both ingress and egress, then explicitly allow:

- Approved callers to reach the API's listening port.
- API Pods to reach designated database Pods on the database port.
- Required DNS resolution through the actual cluster resolver, including UDP and TCP port 53 where applicable.

Ingress and egress isolation operate independently. Applicable policies combine additively, so an overly broad allow policy can undermine restrictions. Both source egress and destination ingress must permit a connection. Validate selectors, Service routing, DNS, and unauthorized connection rejection against the deployed network plugin.

*Sources:* `concepts/services-networking/network-policies.md:45–81,126–137,195–201,214–261`, `tasks/administer-cluster/dns-debugging-resolution.md:159–170`.

## 8. Secrets protection

Reject base64-encoded credentials in Git. Base64 is reversible encoding and provides no confidentiality. Kubernetes Secrets are stored unencrypted in etcd by default.

Enable API-server encryption at rest for Secrets and rewrite existing Secrets so previously stored data is encrypted. Apply least-privilege RBAC and expose credentials only to containers requiring them.

Restrict Pod creation and indirect workload creation rights. A principal authorized to create Pods in a namespace can use that capability to read its Secrets, including through a Deployment. Review these permissions alongside direct Secret access.

*Sources:* `concepts/configuration/secret.md:35–48,286–306,455–456`, `tasks/administer-cluster/encrypt-data.md:590–607`.

## 9. Persistent storage and reclamation

Dynamically provisioned PersistentVolumes (PVs) inherit the StorageClass reclaim policy at creation, defaulting to `Delete`. Changing provisioning policy does not retroactively update existing PVs. Inspect and patch those individually.

- **Retain:** Released storage remains available for manual administrative reclamation.
- **Delete:** Supporting plugins remove both the PV and underlying storage asset.

PVC deletion initiates reclamation after applicable usage protection ends. StatefulSet deletion and scale-down are separate lifecycle events. Their default PVC retention behavior is `Retain`. The optional `whenDeleted` and `whenScaled` policies can independently request deletion of affected claims after their Pods disappear. Verify feature availability before configuring them.

For the database, explicitly choose `Retain` for PV reclamation and both StatefulSet retention policies. Validate backup restoration separately.

*Sources:* `concepts/storage/storage-classes.md:126–135`, `concepts/storage/persistent-volumes.md:123–136,178–210`, `concepts/workloads/controllers/statefulset.md:387–423`.

## 10. Prioritized rollout and validation checklist

| Priority | Release requirement |
|---|---|
| **P0 — Security and data** | Remove credentials from Git, enable encryption, audit RBAC, enforce network isolation, inspect existing PV policies, and demonstrate database restoration. |
| **P0 — Availability** | Correct rollout settings, establish the HPA minimum, verify zone labels and surge capacity, and test node drain and zone loss separately. |
| **P1 — Application lifecycle** | Measure startup, exercise probe failures, and terminate Pods during long requests while monitoring endpoint changes and completion rates. |
| **P1 — Scaling** | Load-test resource settings, CPU throttling, memory pressure, missing metrics, delayed readiness, and stabilized downscaling. |
| **P2 — Release** | Roll out incrementally, monitor availability and latency, and halt deployment if acceptance criteria fail. |

Production approval requires demonstrated **request-draining duration, surviving-zone capacity, database recovery, network-policy enforcement, and autoscaling responsiveness**. The documentation establishes mechanisms and defaults. It provides no workload-specific guarantee for these outcomes.

*Sources:* `concepts/workloads/pods/disruptions.md:130–143`, `concepts/workloads/pods/pod-lifecycle.md:619–641`, `tasks/run-application/horizontal-pod-autoscale.md:183–218`, `concepts/services-networking/network-policies.md:45–50`, `concepts/storage/persistent-volumes.md:185–210`.