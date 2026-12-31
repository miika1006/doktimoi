# Decision memo — Kubernetes v1.32 production API

**Decision: Do not approve the design as proposed.** Retain the six-replica Deployment and Service architecture, but revise disruption handling, lifecycle management, resource configuration, security controls, and database storage retention before production release.

The principal availability concern is that six replicas distributed evenly across three zones leave only four surviving replicas immediately after losing one zone. If five continuously available replicas constitute a hard requirement, the architecture needs additional capacity.

All citations below refer to local files relative to `/tmp/document-task-LtxwaZ/docs/`.

## 1. Disruption budget and rolling updates

A PodDisruptionBudget (PDB) with `minAvailable: 5` provides different protection in each scenario.

- **Node failure.** Involuntary disruptions cannot be prevented by a PDB, although unavailable Pods count against its budget.
- **Node drain.** A drain using the Eviction API respects the budget. With six healthy replicas, one eviction is permitted. Further evictions may be rejected until sufficient replacements become Ready. Direct deletion bypasses this protection.
- **Rolling update.** Deployment controllers are not constrained by PDBs during updates, although unavailable replicas consume the disruption budget. The proposed `maxUnavailable: 2` permits availability to fall to four.

Configure `maxUnavailable: 1` and `maxSurge: 1` as a minimum improvement. Prefer `maxUnavailable: 0` with `maxSurge: 1` where spare capacity permits. Neither configuration protects against simultaneous infrastructure failures.

*Sources —* `concepts/workloads/pods/disruptions.md:93–136`, `tasks/run-application/configure-pdb.md:108–146,236–240`, `concepts/workloads/controllers/deployment.md:1189–1212`.

## 2. Zone distribution and failure recovery

Configure Pod topology spread constraints on the Deployment template using `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, and a selector matching the API replicas. Verify consistent node labels. Target a 2/2/2 distribution.

With `DoNotSchedule`, skew limits the difference between the prospective matching Pod count in the target zone and the global minimum across eligible zones. `ScheduleAnyway` makes balanced placement a preference, allowing greater imbalance when necessary.

Recommend `DoNotSchedule` without explicitly requiring three `minDomains`, provided recovery in two zones is acceptable. If a failed zone ceases to be eligible, replacements can potentially distribute across the remaining zones. If it remains counted but cannot accept workloads, strict spreading may block recovery. Setting `minDomains: 3` forces the global minimum to zero when fewer than three domains qualify, potentially preventing replacement placement.

Scheduling constraints also do not guarantee continued balance after Pod removal.

*Sources —* `concepts/scheduling-eviction/topology-spread-constraints.md:78–147,193–210,211–260,605–620`.

## 3. Startup, readiness, and liveness probes

Configure three independent HTTP health checks with distinct purposes.

- **Startup** should allow initialization to complete. Set `failureThreshold × periodSeconds` to cover measured worst-case startup. Readiness and liveness remain disabled until startup succeeds. Exhausting the startup failure budget causes container termination and application of its restart policy.
- **Readiness** should establish whether the API can serve requests, including database connectivity if indispensable. Failure removes the Pod from matching Service endpoints without itself restarting the container.
- **Liveness** should detect unrecoverable application failures such as deadlocks. Failure triggers container termination and restart according to policy. Avoid making database availability a liveness requirement because a database outage could otherwise provoke widespread restarts.

*Sources —* `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311–347`, `concepts/workloads/pods/pod-lifecycle.md:476–500,524–528`.

## 4. Graceful termination and long requests

The default 30-second grace period **does not guarantee request completion**.

Deletion establishes the termination deadline. The kubelet runs any configured `preStop` hook within that period, then asks the runtime to signal the container’s main process, normally using SIGTERM. An overrunning hook can receive a one-off two-second extension. Remaining processes receive SIGKILL when grace expires.

Concurrently, the control plane updates Service endpoints. Terminating endpoints can remain in EndpointSlices with `ready: false`, excluding them from regular traffic. The `serving` condition supports implementations that need connection draining.

Implement shutdown handling that stops accepting new work and finishes outstanding requests. Size the grace period using measured hook duration, endpoint propagation, request duration, and cleanup time.

*Sources —* `concepts/workloads/pods/pod-lifecycle.md:562–632,634–645`.

## 5. Resource requests, limits, and CPU autoscaling

Set explicit CPU and memory requests for every container. The scheduler uses requests to determine placement capacity. CPU requests also typically determine relative CPU allocation under contention. Containers can exceed requests when resources are available.

CPU limits impose a hard ceiling through throttling, potentially increasing request latency. Memory limits operate reactively through out-of-memory kills under memory pressure. A container exceeding its memory limit may survive temporarily before termination.

CPU-utilization HPA calculates usage relative to CPU requests. If relevant requests are missing from some containers, Pod CPU utilization is undefined and HPA takes no action for that metric. Verify effective requests and resource metrics availability, usually supplied through Metrics Server.

*Sources —* `concepts/configuration/manage-resources-containers.md:29–67,230–241,252–260`, `tasks/run-application/horizontal-pod-autoscale.md:56–121`.

## 6. HPA behavior during startup and missing telemetry

The baseline calculation rounds up the current replica count multiplied by current utilization divided by target utilization. Several adjustments affect the actual decision.

HPA disregards terminating and failed Pods and initially sets aside missing metrics and relevant not-yet-ready CPU samples. For missing metrics, it assumes 100% of target consumption when considering scale-down and 0% when considering scale-up. During potential scale-up, not-yet-ready Pods are conservatively treated as consuming 0% of target.

These adjustments dampen scaling. A reversed direction or ratio within tolerance suppresses action. Reported utilization can consequently differ from the calculation used for scaling.

The default downscale stabilization window is **five minutes**, during which HPA selects the highest recent recommendation. Configure `minReplicas: 6` to preserve the intended baseline and validate startup-related scaling delays.

*Sources —* `tasks/run-application/horizontal-pod-autoscale.md:129–202,204–222`, `reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:59–88`.

## 7. Least-privilege networking

Replace default-allow communication with namespace-wide default-deny ingress and egress policies. Add narrowly scoped permissions for authorized callers reaching the API, API connections to the database on its required port, and DNS resolution.

Ingress and egress isolation operate independently. Applicable policies combine additively, so an overly permissive rule can undermine intended restrictions. Both source egress and destination ingress must permit a Pod-to-Pod connection. Reply traffic is implicitly allowed.

Confirm that the installed CNI plugin implements NetworkPolicy. Without enforcement support, policy resources are ignored. Test both authorized and prohibited connections.

*Sources —* `concepts/services-networking/network-policies.md:53–85`, `concepts/security/multi-tenancy.md:210–234`.

## 8. Secret management

Reject base64-encoded credentials in Git. Base64 is reversible encoding and provides no confidentiality to repository readers.

Kubernetes Secrets are stored unencrypted in etcd by default. Enable encryption at rest, configure least-privilege RBAC, restrict credentials to containers that require them, and consider an external Secret store.

Review workload-creation permissions alongside direct Secret permissions. Anyone authorized to create Pods in a namespace can potentially read any Secret there by mounting it. Indirect Pod creation through Deployments presents the same exposure. Rotate any credentials already committed.

*Sources —* `concepts/configuration/secret.md:26–51,274–320`.

## 9. Database storage and reclamation

Dynamically provisioned PersistentVolumes (PVs) inherit their StorageClass reclaim policy at provisioning. The default is `Delete`. Changing the class policy does not retroactively update existing PVs. Inspect and patch those individually.

After PersistentVolumeClaim (PVC) deletion releases a volume, `Retain` preserves the PV and underlying data for manual reclamation. `Delete`, where supported by the storage plugin, removes both the PV and external storage asset. Recommend `Retain` for database volumes pending an approved disposal procedure.

If the database uses a StatefulSet, deleting or scaling down that StatefulSet retains template-created PVCs by default. Optional `whenDeleted` and `whenScaled` policies can independently request deletion of affected claims. Verify the documented `StatefulSetAutoDeletePVC` feature-gate prerequisite before relying on those controls.

*Sources —* `concepts/storage/storage-classes.md:128–135`, `concepts/storage/persistent-volumes.md:180–210`, `concepts/workloads/controllers/statefulset.md:391–426`.

## 10. Prioritized rollout and validation checklist

1. **Protect credentials and data first.** Remove repository credentials, rotate exposed values, verify encryption and RBAC, audit every database PV, and demonstrate data recovery.
2. **Establish cluster prerequisites.** Verify zone labels, spare scheduling capacity, NetworkPolicy enforcement, DNS access, resource metrics, and storage-provider behavior.
3. **Deploy revised workload controls.** Apply probes, resource requests, HPA minimums, topology constraints, PDB, conservative rollout settings, and measured termination grace.
4. **Exercise production failure scenarios before approval.** Run a slow-start rollout under load, drain a node, simulate zone loss, interrupt metrics, disrupt database connectivity, and terminate Pods serving long requests. Record Ready counts, request failures, latency, throttling, and recovery times.

**Release criteria require empirical evidence.** The documentation does not establish this application's worst-case startup time, maximum safe draining duration, surviving-zone capacity, database recovery performance, or appropriate CPU utilization target. Establish acceptance thresholds for each. If five replicas must survive immediate zone loss, increase the baseline to at least eight evenly distributed replicas, subject to validating placement and capacity.

*Sources —* `concepts/workloads/pods/disruptions.md:93–136`, `concepts/scheduling-eviction/topology-spread-constraints.md:78–147,605–620`, `concepts/workloads/pods/pod-lifecycle.md:562–645`, `tasks/run-application/horizontal-pod-autoscale.md:129–222`, `concepts/storage/persistent-volumes.md:180–210`.