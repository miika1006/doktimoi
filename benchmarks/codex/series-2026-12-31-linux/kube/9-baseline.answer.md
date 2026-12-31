# Decision memo — Kubernetes v1.32 production API

**Decision — Defer production approval pending configuration changes and validation.**

The proposed design has several independent availability and security risks. Six replicas provide limited failure tolerance, the rollout strategy conflicts with the five-replica availability objective, and the proposed credential handling exposes database access. Dynamic storage also requires an explicit data-retention decision.

All references below are to the supplied Kubernetes v1.32 documentation, with paths relative to `/tmp/document-task-xhtUcF/docs/`.

## 1. Disruption budgets and rolling updates

A PodDisruptionBudget (PDB) with `minAvailable: 5` does **not guarantee five available replicas across all three scenarios**.

- **Node failure:** Involuntary disruptions cannot be prevented by a PDB. Lost replicas count against the budget, potentially blocking subsequent voluntary evictions.
- **Node drain:** A drain using the Eviction API respects the PDB. With six healthy matching Pods, one eviction is permitted. Further evictions may be rejected until sufficient replacements become healthy. Direct deletion bypasses this protection.
- **Rolling update:** Deployment controllers are not constrained by PDBs during updates, although unavailable rollout Pods count against the budget. The proposed `maxUnavailable: 2` permits availability to fall to four.

Configure `maxUnavailable: 1`, `maxSurge: 1`, and HPA `minReplicas: 6`. Reserve capacity for the surge replica. This aligns planned rollout behavior with the availability objective, but concurrent failures can still breach it.

*Sources — `concepts/workloads/pods/disruptions.md:107–116,130–141`; `tasks/run-application/configure-pdb.md:131–132,236–239`; `concepts/workloads/controllers/deployment.md:1185–1211`; `reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:86–88`.*

## 2. Replica placement across zones

Configure a topology spread constraint matching the API Pods, using `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, and `whenUnsatisfiable: DoNotSchedule`. Verify consistent zone labels. The intended steady-state distribution is two replicas per zone.

For hard constraints, skew measures the difference between a domain's matching Pod count and the global minimum. `DoNotSchedule` rejects placements violating the constraint. `ScheduleAnyway` allows placement while favoring nodes that reduce imbalance.

Zone failure requires an explicit trade-off. If only two eligible domains remain, the default `minDomains` behavior can permit redistribution across them. Setting `minDomains: 3` makes the global minimum zero when fewer than three domains qualify, potentially blocking replacements. A failed zone that remains eligible can also constrain scheduling.

Prefer recovery across surviving zones unless strict separation is mandatory. Losing two replicas simultaneously leaves only four, so increase baseline capacity if five must survive a complete zone outage.

*Sources — `concepts/scheduling-eviction/topology-spread-constraints.md:82–98,107–130,480–485,527–529,607–619`.*

## 3. Startup, readiness and liveness

Use three separate application health checks.

- **Startup:** Allow `failureThreshold × periodSeconds` to cover measured worst-case initialization. Other probes remain disabled until startup succeeds.
- **Readiness:** Check whether the application can safely accept requests, including essential database dependencies. Failure removes the Pod from matching Service endpoints without restarting the container.
- **Liveness:** Detect unrecoverable application failures such as deadlocks. Avoid making a temporary database outage trigger widespread restarts.

When startup or liveness reaches its consecutive failure threshold, the kubelet terminates the container and applies its restart policy. Tune thresholds using observed startup and recovery behavior.

*Sources — `concepts/workloads/pods/pod-lifecycle.md:479–497,550–557`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313–318,412–420`.*

## 4. Graceful termination and long requests

The termination grace-period countdown begins **before** `preStop` executes. With a nonzero grace period, the kubelet runs the configured hook, then normally requests SIGTERM delivery to the container's main process. An image-defined stop signal may change that behavior.

An unfinished hook can receive a one-off two-second extension. When the grace period expires, remaining processes are forcibly terminated with SIGKILL.

Concurrently, the control plane updates Service endpoints. Terminating endpoints can remain in EndpointSlices with `ready: false`, excluding them from regular traffic. The `serving` condition supports more advanced draining.

Thirty seconds is the default, with no guarantee that long requests will finish. Implement application-level draining, stop accepting new work, complete outstanding database operations, and measure the combined hook and shutdown duration before selecting the grace period.

*Sources — `reference/kubernetes-api/workload-resources/pod-v1.md:1006–1008`; `concepts/workloads/pods/pod-lifecycle.md:567–572,581–609,612–639`.*

## 5. Resource requests, limits and CPU autoscaling

Set CPU and memory requests for every container, including sidecars. Requests inform scheduling, and CPU requests influence allocation under contention. Containers can exceed requests when resources are available.

On Linux, CPU limits impose a hard ceiling through throttling, potentially increasing request latency. Memory limits are enforced reactively through out-of-memory kills. Excess memory use can therefore terminate a container.

CPU utilization-based HPA measures consumption relative to requested CPU. If relevant requests are missing from some containers, Pod CPU utilization is undefined and HPA cannot act on that metric. Establish requests through load testing and tune limits against measured latency and memory peaks.

*Sources — `concepts/configuration/manage-resources-containers.md:14–30,38–54,252–258`; `tasks/run-application/horizontal-pod-autoscale.md:91–102`.*

## 6. HPA behavior under incomplete information

HPA initially calculates desired replicas from the current replica count multiplied by the current-to-target metric ratio, rounded upward. Its default tolerance is 10%.

Missing metrics and startup behavior modify that calculation. The controller sets aside missing samples and certain not-yet-ready Pods. It conservatively assumes missing Pods consume 100% of target during downscaling and 0% during upscaling. Not-yet-ready Pods are also treated as consuming 0% during potential scale-up.

If recalculation reverses direction or falls within tolerance, scaling stops. During downscaling, HPA selects the highest recent recommendation within a configurable stabilization window, defaulting to five minutes.

Consequently, observed scaling can differ from the raw ratio. Verify the resource metrics API, typically supplied by separately deployed Metrics Server, and test slow-start behavior under load.

*Sources — `tasks/run-application/horizontal-pod-autoscale.md:112–118,130–147,153–201,213–217`.*

## 7. Least-privilege networking

Require a CNI plugin that enforces NetworkPolicy. Establish namespace-wide default-deny policies for both ingress and egress, then explicitly allow:

- Approved callers to reach the API's serving port.
- API Pods to reach database Pods on the required database port.
- Required DNS queries to the cluster's configured resolvers.

Ingress and egress isolation are independent. Policies combine additively, so an overly broad allowance can undermine intended restrictions. Pod-to-Pod connections require both source egress and destination ingress permission. Replies to permitted connections are implicitly allowed.

Validate actual resolver addresses, Service routing and enforcement through positive and negative connectivity tests. Creating policy objects alone does not establish enforcement.

*Sources — `concepts/services-networking/network-policies.md:14–17,47–81,110–127,214–222,234–261`; `concepts/services-networking/dns-pod-service.md:28–49`.*

## 8. Secrets and database credentials

Reject base64-encoded Secrets in Git. Base64 is reversible encoding and provides no confidentiality. Kubernetes Secrets are also stored unencrypted in etcd by default.

Enable encryption at rest, restrict credentials to the containers requiring them, and consider an external Secret store. Apply least-privilege RBAC to `get`, `list`, and `watch`, since each can expose Secret contents.

Restrict Pod and Deployment creation as well. A principal capable of creating workloads in a namespace can mount its Secrets and obtain their contents indirectly. Rotate any credentials already committed to the repository.

*Sources — `concepts/configuration/secret.md:35–48,286–306,455–456`; `concepts/security/rbac-good-practices.md:93–107`.*

## 9. Persistent storage and reclamation

Dynamically provisioned PersistentVolumes (PVs) inherit their StorageClass reclaim policy at creation. The default is `Delete`. Changing the class policy does not retroactively update existing PVs. Inspect and patch those separately.

- **Retain** preserves the released storage asset for manual reclamation after PersistentVolumeClaim (PVC) deletion.
- **Delete** removes the PV and underlying storage asset where the volume plugin supports deletion.

Choose `Retain` for database storage pending verified recovery procedures.

If the database uses a StatefulSet, deleting or scaling down that controller retains PVCs by default. Optional `whenDeleted` and `whenScaled` policies can independently request claim deletion, subject to the documented feature-gate prerequisite. Once a PVC is deleted, the PV reclaim policy governs storage disposition.

*Sources — `concepts/storage/storage-classes.md:126–135`; `concepts/storage/persistent-volumes.md:178–210`; `concepts/workloads/controllers/statefulset.md:387–423`.*

## 10. Prioritized rollout and validation checklist

| Priority | Release condition |
|---|---|
| **P0 — Security and data** | Remove credentials from Git, rotate exposed values, verify encryption and RBAC, test network isolation, inspect existing PV policies, and demonstrate database restoration. |
| **P1 — Availability** | Configure rollout limits, PDB, replica minimum and topology constraints. Exercise a drain, failed rollout, node failure and zone outage. Record healthy endpoints and replacement scheduling. |
| **P2 — Application lifecycle** | Load-test cold starts, dependency outages and termination during long requests. Confirm readiness withdrawal, restart behavior and successful request completion. |
| **P3 — Scaling** | Verify metrics availability, CPU requests, throttling, memory behavior, HPA scale-up and stabilized downscaling before increasing production traffic. |

Production approval requires measured evidence of **surviving-zone capacity, maximum safe shutdown duration, sustainable CPU targets, network-policy enforcement and database recoverability**. The documented mechanisms do not establish these application-specific or cluster-specific outcomes.

*Sources — `concepts/workloads/pods/disruptions.md:130–143`; `concepts/workloads/pods/pod-lifecycle.md:612–639`; `tasks/run-application/horizontal-pod-autoscale.md:153–217`; `concepts/services-networking/network-policies.md:47–81`; `concepts/storage/persistent-volumes.md:178–210`.*