# Decision memo — Kubernetes v1.32 production API

**Decision: Do not approve the design as proposed.** Retain the six-replica baseline and dynamic storage provisioning, subject to the changes and validation below. The proposed disruption budget, rollout settings, shutdown behavior and security controls leave material availability and data-protection risks.

All citations refer to source lines in the supplied Kubernetes v1.32 documentation, relative to `docs/`.

## 1. Disruption budget and rolling updates

A PodDisruptionBudget (PDB) with `minAvailable: 5` does **not guarantee five available replicas across all three scenarios**.

- **Node failure.** Involuntary disruptions cannot be prevented by a PDB, although unavailable Pods count against the budget. A failed node hosting multiple replicas could leave fewer than five healthy.
- **Node drain.** An Eviction API–respecting drain permits eviction of one healthy Pod when six are healthy. Further evictions can block until replacements become Ready. Direct Pod deletion bypasses this protection.
- **Rolling update.** Deployment controllers are not constrained by PDBs during updates. The proposed `maxUnavailable: 2` permits availability to fall to four replicas.

Configure `maxUnavailable: 1` and `maxSurge: 1`, reserve capacity for the additional Pod, and set HPA `minReplicas: 6`. Consider `maxUnavailable: 0` where maintaining additional headroom justifies the capacity cost. Concurrent failures remain possible.

**Sources:** `concepts/workloads/pods/disruptions.md:99–141`; `tasks/run-application/configure-pdb.md:131–132,236–240`; `concepts/workloads/controllers/deployment.md:1186–1212`; `reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:86–88`.

## 2. Zone distribution and failure recovery

Configure Pod topology spread constraints matching the API's labels, using `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1` and initially `whenUnsatisfiable: DoNotSchedule`. With three eligible zones and sufficient capacity, target a 2–2–2 distribution. Add hostname spreading to reduce correlated node failures.

Under `DoNotSchedule`, skew measures the difference between the target domain's matching Pod count and the global minimum. Violating placements are rejected. `ScheduleAnyway` instead favors placements that minimize skew while permitting imbalance.

If a zone becomes ineligible, the default `minDomains: 1` permits balancing across remaining eligible zones. Explicitly setting `minDomains: 3` makes the global minimum zero when fewer than three domains qualify, potentially blocking replacements. Verify taint handling because tainted nodes may still count.

Even perfect distribution leaves only four surviving replicas immediately after losing one zone. If five must survive zone loss, increase baseline capacity and validate placement.

**Sources:** `concepts/scheduling-eviction/topology-spread-constraints.md:82–130,181–194,527–529,605–619`.

## 3. Startup, readiness and liveness

Use three application-specific HTTP probes.

- **Startup** should confirm initialization has completed. Size `failureThreshold × periodSeconds` to accommodate measured worst-case startup. Readiness and liveness remain disabled until startup succeeds.
- **Readiness** should establish whether the API can serve requests, including essential database dependencies. Failure removes the Pod from matching Service endpoints while the container continues running and probing.
- **Liveness** should detect unrecoverable application failures such as deadlocks. Avoid making a temporary database outage trigger widespread container restarts.

Consecutive startup or liveness failures reaching the configured threshold cause container termination and restart according to restart policy. Readiness failure alone does not restart the container.

**Sources:** `concepts/workloads/pods/pod-lifecycle.md:479–497,512–557`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313–345,412–422`.

## 4. Graceful termination and long requests

The default 30-second grace period **does not guarantee request completion**.

The grace-period countdown begins before `preStop` executes. The hook consumes part of that budget. If it overruns, kubelet requests a one-off two-second extension. Normally, after the hook completes, the runtime sends SIGTERM to the container's main process, although an image-defined stop signal may apply. Remaining processes receive SIGKILL when grace expires.

Concurrently, the control plane updates Service endpoints. Terminating endpoints can remain in EndpointSlices with `ready: false`, excluding them from regular traffic. The `serving` condition can support explicit connection draining.

Implement application-level shutdown that stops accepting new work and completes outstanding requests. Set `terminationGracePeriodSeconds` using measured hook duration, request completion time and shutdown overhead.

**Sources:** `reference/kubernetes-api/workload-resources/pod-v1.md:1006–1008`; `concepts/workloads/pods/pod-lifecycle.md:567–577,581–639`.

## 5. Resource requests, limits and CPU autoscaling

Set realistic CPU and memory requests for every container. Kubernetes uses requests when scheduling Pods. On Linux, CPU requests also typically determine relative CPU allocation during contention.

CPU limits impose a ceiling through throttling, potentially increasing startup and request latency. Memory limits are enforced reactively through out-of-memory (OOM) kills, so exceeding a limit need not cause immediate termination.

CPU utilization-based HPA measures consumption relative to requested CPU. If containers lack the relevant request, Pod CPU utilization is undefined and HPA cannot act on that metric. Size requests and limits through load testing, including sidecars and startup peaks.

**Sources:** `concepts/configuration/manage-resources-containers.md:35–53,232–257`; `tasks/run-application/horizontal-pod-autoscale.md:89–102`.

## 6. HPA behavior during startup and missing observations

HPA initially calculates desired replicas by multiplying current replicas by the current-to-target metric ratio and rounding upward. Its default tolerance is 10%.

For CPU scaling, the controller sets aside missing observations and qualifying not-yet-ready Pods, including samples taken before readiness. It conservatively assumes missing Pods consume 100% of target during downscaling and 0% during upscaling. Not-yet-ready Pods also count as zero when evaluating potential scale-up.

These adjustments dampen scaling. If recalculation reverses direction or falls within tolerance, scaling is skipped. Downscaling uses the highest recommendation within a configurable stabilization window, defaulting to five minutes.

Verify resource metrics availability, normally supplied by Metrics Server, and test whether slow startup delays effective scaling under bursts.

**Sources:** `tasks/run-application/horizontal-pod-autoscale.md:113–118,130–147,153–201,213–218`.

## 7. Least-privilege networking

Require a CNI network plugin that enforces NetworkPolicy. Creating policies without enforcement support provides no protection.

Establish namespace-wide default-deny policies for ingress and egress, then explicitly permit:

- Approved callers to reach the API's serving port.
- API Pods to connect to database Pods on the required database port.
- Required DNS resolution to the cluster resolver, typically UDP and TCP port 53.
- Other individually justified dependencies.

Ingress and egress isolation operate independently. Applicable policies combine additively, so a permissive policy can widen access. Both source egress and destination ingress must allow a connection. Account for documented node-traffic exceptions and validate actual Service routing and DNS behavior.

**Sources:** `concepts/services-networking/network-policies.md:45–81,126–149,254–262,358–376`; `tasks/administer-cluster/dns-debugging-resolution.md:158–168`.

## 8. Secret management

Reject base64-encoded credentials in Git. Base64 is reversible encoding and provides no confidentiality. Kubernetes Secrets are also stored unencrypted in etcd by default.

Enable and verify encryption at rest, restrict Secret access through least-privilege RBAC, and expose credentials only to containers requiring them. Consider an external Secret store.

Restrict permission to create Pods and Deployments in the namespace. Such permission provides an indirect route to read namespace Secrets by mounting them into workloads. Rotate credentials if they have already been exposed through repository access.

**Sources:** `concepts/configuration/secret.md:35–48,286–306,451–457`; `tasks/administer-cluster/encrypt-data.md:523–550`.

## 9. Persistent storage and database retention

Dynamically provisioned PersistentVolumes (PVs) inherit their StorageClass reclaim policy at provisioning. The default is `Delete`. Changing the class policy does not retroactively update existing PVs. Inspect and patch existing PVs individually where necessary.

- **Retain** preserves the released storage for manual reclamation after PersistentVolumeClaim (PVC) deletion.
- **Delete** removes the PV and underlying storage asset when supported by the plugin.

PVC deletion is postponed while a Pod actively uses the claim.

For a database managed by a StatefulSet, PVC retention is a separate control. Both `whenDeleted` and `whenScaled` default to `Retain`. Configuring `Delete` removes affected template-created claims after their Pods are deleted. Verify the documented `StatefulSetAutoDeletePVC` feature prerequisite.

Choose `Retain` for database PVs and both StatefulSet retention settings unless an independently validated lifecycle requires deletion.

**Sources:** `concepts/storage/storage-classes.md:32–36,126–135`; `concepts/storage/persistent-volumes.md:123–136,178–210`; `concepts/workloads/controllers/statefulset.md:387–421`.

## 10. Prioritized rollout and validation checklist

| Priority | Release requirement |
|---|---|
| P0 — Security | Remove repository credentials, verify encryption and RBAC, and test permitted and forbidden network connections. |
| P0 — Data protection | Audit existing PV policies, verify PVC retention and demonstrate database backup restoration. |
| P1 — Availability | Apply compatible rollout settings, HPA minimum and topology constraints. Exercise node drain, node failure and zone loss separately. |
| P1 — Application lifecycle | Test slow startup, database outages and termination during long requests. Confirm readiness transitions and graceful completion. |
| P1 — Capacity | Load-test CPU throttling, memory pressure, missing metrics, burst scaling and rollout surge capacity before production release. |

Production approval requires measured evidence of **request-draining duration, recovery capacity after zone loss, application-specific probe correctness, network-policy enforcement and database recoverability**. The documented Kubernetes mechanisms alone establish none of these deployment-specific outcomes.

**Sources:** `concepts/workloads/pods/disruptions.md:130–143,195–220`; `concepts/workloads/controllers/deployment.md:327–331`; `concepts/workloads/pods/pod-lifecycle.md:619–639`; `tasks/run-application/horizontal-pod-autoscale.md:183–218`; `concepts/services-networking/network-policies.md:358–376`; `concepts/storage/persistent-volumes.md:178–210`.