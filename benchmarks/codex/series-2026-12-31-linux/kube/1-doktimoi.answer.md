# Decision memo — Kubernetes v1.32 production API

**Decision: Do not approve the design as proposed.** Retain the Deployment, Service, autoscaling and dynamic provisioning architecture, subject to the changes below. The principal risks are insufficient failure capacity, interrupted requests, ineffective autoscaling, credential exposure and accidental database deletion.

All citations refer to source paths relative to `/tmp/document-task-JbDtAK/docs/` in the supplied Kubernetes v1.32 documentation.

## 1. Availability and disruption budgets

A PodDisruptionBudget (PDB) with `minAvailable: 5` does **not guarantee five available replicas in every circumstance**.

- **Node failure.** Involuntary disruptions cannot be prevented by a PDB, although unavailable Pods count against its budget.
- **Node drain.** With six healthy matching Pods, the Eviction API permits one healthy eviction while preserving five. Further evictions can be rejected until availability recovers. A drain can consequently stall or time out. Direct Pod deletion bypasses this protection.
- **Rolling update.** Deployment controllers are not constrained by PDBs during updates. The proposed `maxUnavailable: 2` permits availability to fall to four. Updating Pods also count against the disruption budget.

Configure `maxUnavailable: 1` and `maxSurge: 1`, or preferably `maxUnavailable: 0` with `maxSurge: 1` where spare capacity permits. Set the HPA minimum to at least six to preserve the intended baseline.

*Sources —* `concepts/workloads/pods/disruptions.md:93–141`, `tasks/run-application/configure-pdb.md:108–146`, `concepts/workloads/controllers/deployment.md:1189–1212`.

## 2. Zone distribution and failure capacity

Configure `topologySpreadConstraints` with the API's Pod label selector, `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1` and `whenUnsatisfiable: DoNotSchedule`. Ensure nodes carry accurate zone labels.

The topology key groups nodes into zones. Under hard enforcement, skew measures the difference between the matching Pod count in the target zone and the global minimum across eligible zones. Six replicas should distribute 2/2/2 given suitable capacity.

`DoNotSchedule` rejects placements violating the constraint. `ScheduleAnyway` prefers balanced placement while allowing greater imbalance.

If a zone becomes ineligible, the default `minDomains` behavior allows calculations across remaining eligible zones. Explicitly setting `minDomains: 3` makes the global minimum zero when fewer than three remain, potentially blocking replacement Pods. A failed zone that remains eligible can also impede scheduling.

**Capacity implication:** losing two of six replicas leaves four. If five must survive an entire zone failure immediately, provision at least eight evenly distributed replicas (3/3/2), subject to validated placement and capacity.

*Sources —* `concepts/scheduling-eviction/topology-spread-constraints.md:78–140,350–354`, `reference/kubernetes-api/workload-resources/pod-v1.md:220–226,247–251`.

## 3. Startup, readiness and liveness

Configure three application-specific HTTP probes.

- **Startup** should allow `failureThreshold × periodSeconds` sufficient for measured worst-case initialization. Until it succeeds, readiness and liveness probes do not begin. Exhausting its failure allowance kills the container, subject to its restart policy.
- **Readiness** should indicate whether the API can serve requests, including essential database availability where appropriate. Failure removes the Pod from normal Service traffic without itself restarting the container.
- **Liveness** should detect unrecoverable conditions such as deadlock and trigger a restart after repeated failures. Avoid treating a temporary shared database outage as a liveness failure, which could restart every replica.

*Sources —* `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:13–41,313–347`.

## 4. Termination and long requests

The termination grace-period countdown begins **before** `preStop`. The kubelet runs that hook when configured with a nonzero grace period, then normally requests that the runtime send SIGTERM to container process 1. A still-running hook can receive a one-off two-second extension. Remaining processes receive SIGKILL upon forced shutdown.

Concurrently, the control plane updates Service endpoints. Terminating endpoints can remain in EndpointSlices with `ready: false`, excluding them from regular traffic. Drain-aware consumers can examine `serving`.

Thirty seconds is the default, with no guarantee that long requests will finish. Implement graceful shutdown that stops accepting new work and completes existing requests. Size the grace period using measured hook duration, request completion time and shutdown overhead.

*Sources —* `reference/kubernetes-api/workload-resources/pod-v1.md:1008–1008`, `concepts/workloads/pods/pod-lifecycle.md:582–641`.

## 5. Resource requests, limits and CPU autoscaling

Set realistic CPU and memory requests for every container. The scheduler uses requests for placement. Containers can consume more than their requests when resources are available.

CPU limits impose a hard ceiling through throttling, potentially increasing request latency. Memory limits are enforced reactively through out-of-memory kills under memory pressure. Exceeding a memory limit does not necessarily cause immediate termination.

CPU utilization-based HPA measures consumption relative to CPU requests. If relevant requests are missing from some containers, Pod CPU utilization is undefined and HPA takes no action for that metric. Verify effective requests, including sidecars, and ensure the resource metrics API is available, typically through separately deployed Metrics Server.

*Sources —* `concepts/configuration/manage-resources-containers.md:13–66`, `tasks/run-application/horizontal-pod-autoscale.md:75–119`.

## 6. HPA behavior under incomplete observations

The initial recommendation is current replicas multiplied by current-to-target utilization, rounded upward. The default tolerance is 10%.

HPA sets aside missing metrics and, for CPU scaling, qualifying not-yet-ready Pods or samples preceding readiness. It conservatively assumes missing observations represent 100% of target during downscaling and 0% during upscaling. Not-yet-ready Pods are also treated as consuming 0% when evaluating potential scale-up.

These adjustments dampen scaling. A recalculated ratio that reverses direction or falls within tolerance prevents action. Reported utilization can still reflect the original average.

The default five-minute downscale stabilization window selects the highest recent recommendation. Slow startup, incomplete metrics and stabilization can therefore produce materially different behavior from the raw ratio.

*Sources —* `tasks/run-application/horizontal-pod-autoscale.md:131–202,212–218`.

## 7. Least-privilege networking

Introduce namespace-wide default-deny policies for both ingress and egress. Explicitly permit approved clients to reach the API port, API Pods to reach the database port, and required DNS queries. Restrict peers using trusted namespace and Pod labels.

Ingress and egress isolation are independent. Policies selecting a Pod for a direction combine additively, so an overly permissive policy can reopen access. Both source egress and destination ingress must permit a Pod-to-Pod connection. Reply traffic is implicitly allowed, and ingress has a documented local-node exception.

Confirm that the installed CNI plugin implements NetworkPolicy. Otherwise, these resources are ignored. Test allowed and prohibited connections before enforcement.

*Sources —* `concepts/services-networking/network-policies.md:59–81`, `concepts/security/multi-tenancy.md:215–234`.

## 8. Secrets and access control

Reject base64-encoded credentials in Git. Base64 is reversible encoding, providing no confidentiality. Keep credential values outside source control and consider an external Secret store.

Kubernetes stores Secrets unencrypted in etcd by default. Enable API-server encryption at rest for Secrets and verify the resulting storage configuration. This protection does not secure copies committed to Git.

Apply least-privilege RBAC to `get`, `list` and `watch`, since all can expose Secret contents. Restrict Pod and Deployment creation as well. A principal capable of creating workloads can arrange access to Secrets in that namespace. Expose credentials only to containers requiring them.

*Sources —* `concepts/configuration/secret.md:31–50,314–337`, `tasks/administer-cluster/access-cluster-api.md:93–127`, `concepts/security/rbac-good-practices.md:95–98`, `tasks/administer-cluster/encrypt-data.md:12–17`.

## 9. Database storage lifecycle

Dynamically provisioned PersistentVolumes (PVs) inherit their StorageClass reclaim policy at creation, defaulting to `Delete`. Changing the class policy does not retroactively update existing PVs. Inspect and patch those individually.

After PersistentVolumeClaim (PVC) deletion and release:

- `Retain` preserves the PV and underlying data for manual reclamation.
- `Delete`, with a supporting plugin, removes both the PV and backing storage asset.

Choose `Retain` for production database volumes and establish explicit recovery procedures.

If the database uses a StatefulSet, its template-created PVCs are retained by default during deletion and scale-down. Optional `whenDeleted` and `whenScaled` policies can independently request claim deletion. The documentation identifies the `StatefulSetAutoDeletePVC` feature gate on the API server and controller manager as a prerequisite. Subsequent PV reclamation remains a separate decision.

*Sources —* `concepts/storage/storage-classes.md:126–135`, `concepts/storage/persistent-volumes.md:180–210`, `concepts/workloads/controllers/statefulset.md:387–425`.

## 10. Prioritized rollout and validation checklist

| Priority | Release condition |
|---|---|
| P0 | Remove Git credentials, rotate exposed values, verify encryption and RBAC, inspect existing PV policies and demonstrate database restoration. |
| P0 | Confirm CNI enforcement, deploy explicit network allowances and default-deny policies, and test DNS and database connectivity. |
| P1 | Establish replica minimums, zone placement, spare capacity, PDB selectors and conservative rollout settings. Exercise node drains and simulated zone loss. |
| P1 | Load-test startup, readiness, deadlock recovery and termination with long-running requests. Adjust probe thresholds and grace periods. |
| P2 | Validate CPU requests, throttling, memory pressure, metrics availability and HPA behavior during bursts and recovery. Roll out incrementally while monitoring errors and latency. |

These are recommended acceptance tests. The documentation cannot establish actual startup duration, maximum request-draining time, surviving-zone capacity, database recovery success or installed CNI enforcement. Production approval should depend on measured evidence for each.

*Sources —* `concepts/workloads/pods/disruptions.md:108–141`, `concepts/workloads/pods/pod-lifecycle.md:582–641`, `tasks/run-application/horizontal-pod-autoscale.md:131–218`, `concepts/security/multi-tenancy.md:215–234`, `concepts/storage/persistent-volumes.md:180–210`.