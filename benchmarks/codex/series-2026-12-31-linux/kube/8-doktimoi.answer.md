# Decision memo — Kubernetes v1.32 production API

**Decision: Do not approve the proposed design for production as submitted.** The rollout permits availability below the intended minimum, zone failure can remove two replicas, and the proposed security controls expose credentials and network access. Approve deployment after the following changes and validation checks.

All citations refer to the supplied Kubernetes v1.32 documentation, relative to `/tmp/document-task-LNNRok/docs/`.

## 1. Disruption budget and rolling updates

Keep the PodDisruptionBudget (PDB) at `minAvailable: 5`, with a selector matching the API Pods. Its protection depends on the disruption mechanism.

- **Node failure:** Involuntary disruptions cannot be prevented by a PDB, although unavailable Pods count against its budget.
- **Node drain:** Evictions through the Eviction API must leave five healthy Pods. With six healthy replicas, one eviction is permitted. Further evictions may be rejected and retried. Direct deletion bypasses this protection.
- **Rolling update:** Deployment controllers are not constrained by PDBs. The proposed `maxUnavailable: 2` permits availability to fall to four.

Use `maxUnavailable: 1` and `maxSurge: 1`, or preferably `maxUnavailable: 0` with `maxSurge: 1` where spare capacity exists. Set the HPA minimum to six to preserve the intended baseline. Concurrent failures can still defeat the availability objective.

*Sources — `concepts/workloads/pods/disruptions.md:92–136`, `tasks/run-application/configure-pdb.md:108–146,236–240`, `concepts/workloads/controllers/deployment.md:1189–1211`, `reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v1.md:88–90`.*

## 2. Zone distribution and failure tolerance

Configure `topologySpreadConstraints` using `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, an API-specific label selector and `whenUnsatisfiable: DoNotSchedule`. Verify consistent node labels and adequate capacity.

The topology key groups nodes by zone. Under hard enforcement, skew measures the difference between the target domain’s matching Pod count and the global minimum. Six replicas should distribute 2/2/2 under suitable conditions. `ScheduleAnyway` instead prefers placements that reduce skew while permitting imbalance.

When a zone becomes ineligible, the default `minDomains: 1` permits balancing across remaining eligible zones. Explicitly requiring three domains makes the global minimum zero when fewer remain, potentially blocking replacements. Actual eligibility depends on scheduling constraints and taints.

**Losing one evenly populated zone leaves four replicas.** If five must survive immediately, provision at least eight replicas distributed 3/3/2, assuming no additional failures. This is capacity arithmetic, not a Kubernetes guarantee.

*Sources — `concepts/scheduling-eviction/topology-spread-constraints.md:76–149,347–354,517–531`, `reference/kubernetes-api/workload-resources/pod-v1.md:251–253`.*

## 3. Startup, readiness and liveness

Configure three distinct health checks.

- **Startup** should allow measured worst-case initialization through an appropriate `failureThreshold × periodSeconds`. Other probes remain disabled until startup succeeds. Exhausting the failure threshold kills the container, subject to its restart policy.
- **Readiness** should establish whether the API can serve requests, including essential database dependencies. Failure removes the Pod from matching Service endpoints without requiring a restart.
- **Liveness** should detect unrecoverable application failures such as deadlocks. Failure triggers container termination and the configured restart policy.

Avoid making transient database outages or overload trigger liveness failures. Restarting otherwise functional replicas can amplify an outage.

*Sources — `concepts/workloads/pods/pod-lifecycle.md:476–514`, `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:43–48,315–363`.*

## 4. Graceful termination

**Thirty seconds does not guarantee request completion.** The termination grace-period countdown begins before `preStop` executes. With a nonzero grace period, the kubelet runs the configured hook before requesting that the runtime send SIGTERM to the container’s main process. An unfinished hook may receive a one-off two-second extension. Remaining processes receive SIGKILL when grace expires.

Concurrent with shutdown, the control plane updates Service endpoints. Terminating endpoints can remain in EndpointSlices with `ready: false`, excluding them from regular traffic. The `serving` condition supports implementations that need connection draining.

Implement SIGTERM handling that stops accepting new work, completes outstanding requests and closes database connections. Size `terminationGracePeriodSeconds` using measured hook duration, request completion time and shutdown overhead.

*Sources — `reference/kubernetes-api/workload-resources/pod-v1.md:1008–1008`, `concepts/workloads/pods/pod-lifecycle.md:580–645`.*

## 5. Resource requests, limits and CPU autoscaling

Set realistic CPU and memory requests for every container. The scheduler uses requests for placement, and containers may consume more than their requests when resources permit.

On Linux, CPU limits impose throttling, potentially increasing request latency. Memory limits are enforced reactively through out-of-memory kills. A container exceeding its memory limit may survive temporarily before the kernel terminates it.

CPU utilization-based HPA calculates consumption relative to CPU requests. If relevant requests are missing from some containers, Pod CPU utilization is undefined and HPA takes no action for that metric. Verify effective requests after admission because Kubernetes can copy a specified limit into an omitted request.

*Sources — `concepts/configuration/manage-resources-containers.md:12–66`, `tasks/run-application/horizontal-pod-autoscale.md:75–101`.*

## 6. HPA behavior under incomplete observations

HPA initially sets aside Pods with missing metrics and, for CPU scaling, qualifying not-yet-ready Pods or observations preceding readiness. It computes a preliminary ratio from the remaining observations.

For missing metrics, recalculation assumes 100% of target consumption during downscaling and 0% during upscaling. Not-yet-ready Pods are also assigned 0% when considering an increase. These assumptions dampen scaling. A reversed direction or recalculated ratio within tolerance prevents action.

The default downscale stabilization window is **300 seconds**. HPA selects the highest recommendation within that window. Consequently, observed scaling can differ from the raw utilization ratio and reported average. Validate resource metrics availability and startup behavior under realistic load.

*Sources — `tasks/run-application/horizontal-pod-autoscale.md:75–101,150–202,212–218,480–486`.*

## 7. Least-privilege networking

Replace default-allow networking with namespace-wide default-deny ingress and egress policies. Add narrowly scoped permissions for authorized API clients, API-to-database connections on the required port, DNS resolution and other verified dependencies.

Ingress and egress isolation operate independently. Applicable policies combine additively, so a permissive rule can undermine restrictive rules. A Pod-to-Pod connection requires both source egress and destination ingress permission. Replies to permitted connections are implicitly allowed.

Explicitly accommodate the cluster’s actual DNS path, including any node-local DNS cache. Verify that the installed CNI/network plugin implements NetworkPolicy. Creating policy objects without an enforcing implementation has no effect.

*Sources — `concepts/services-networking/network-policies.md:30–81,120–124,236–262`, `tasks/administer-cluster/nodelocaldns.md:25–32`.*

## 8. Secret protection

Reject base64-encoded credentials in Git. Base64 is reversible encoding, and the documentation demonstrates decoding Secret values. Anyone obtaining the committed data can recover the credentials.

Kubernetes Secrets are stored unencrypted in etcd by default. Enable encryption at rest, restrict etcd access, apply least-privilege RBAC and expose credentials only to containers that require them. Prefer controlled Secret injection or mounted Secret volumes.

Restrict Pod and Deployment creation in the namespace. A principal capable of creating Pods can indirectly read namespace Secrets by arranging for a Pod to consume them. Rotate credentials already exposed through Git.

*Sources — `concepts/configuration/secret.md:35–47`, `reference/kubectl/quick-reference.md:239–242`, `concepts/security/security-checklist.md:245–268`.*

## 9. Persistent storage and database retention

Configure a dedicated StorageClass with `reclaimPolicy: Retain` for database storage. Dynamically provisioned PersistentVolumes (PVs) inherit the class policy at creation, defaulting to `Delete`. Changing the class configuration does not retroactively update existing PVs. Inspect and patch those individually.

After PersistentVolumeClaim (PVC) deletion, `Retain` preserves the released volume and data for manual reclamation. `Delete`, where supported, removes both the PV and backing storage. Active PVC removal is postponed until Pods release it.

If the database uses a StatefulSet, deleting or scaling it down normally retains template-generated PVCs. Optional `whenDeleted` and `whenScaled` policies can independently request deletion after affected Pods terminate. Verify the documented `StatefulSetAutoDeletePVC` feature prerequisite. PVC deletion then invokes the separate PV reclaim policy.

*Sources — `concepts/storage/storage-classes.md:126–135`, `concepts/storage/persistent-volumes.md:125–176,187–210`, `concepts/workloads/controllers/statefulset.md:387–425`.*

## 10. Prioritized rollout and validation checklist

| Priority | Required action and acceptance test |
|---|---|
| **P0 — Security** | Remove committed credentials, rotate exposed values, verify encryption and RBAC, and test permitted and forbidden network connections, including DNS. |
| **P0 — Data protection** | Audit existing PV policies. Exercise PVC deletion, StatefulSet scaling and database restoration using disposable test data. |
| **P1 — Availability** | Apply rollout limits, PDB and topology constraints. Simulate node drain, node loss and zone loss separately. Record healthy replicas and replacement scheduling. |
| **P1 — Request integrity** | Test cold starts, database outages and termination during long requests. Measure failures, restarts and unfinished requests. |
| **P2 — Scaling** | Load-test CPU requests, throttling, memory pressure, missing metrics and HPA stabilization before progressively increasing production traffic. |

Release approval requires measured evidence of **startup duration, safe request-draining time, surviving-zone capacity, network-policy enforcement and database recoverability**. The Kubernetes documentation describes mechanisms and defaults. It does not establish these application-specific or cluster-specific outcomes.

*Sources — `concepts/workloads/pods/disruptions.md:92–136`, `concepts/workloads/pods/pod-lifecycle.md:580–645`, `concepts/services-networking/network-policies.md:43–81`, `concepts/storage/persistent-volumes.md:187–210`, `tasks/run-application/horizontal-pod-autoscale.md:150–218`.*