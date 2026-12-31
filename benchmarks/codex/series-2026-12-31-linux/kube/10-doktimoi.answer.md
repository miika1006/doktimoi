# Decision memo — Kubernetes v1.32 production API

**Decision: Do not approve the design as proposed.** The rollout permits excessive unavailability, the shutdown period is unvalidated, and credential and network protections are inadequate. Approve deployment after the following changes and validation exercises.

All citations refer to the supplied Kubernetes v1.32 documentation, with paths relative to `/tmp/document-task-jeP2ei/docs/`. Recommendations are design choices unless explicitly identified as documented behavior.

## 1. Availability and disruption budgets

Keep `minAvailable: 5` with a selector matching the Deployment, but understand its scope.

- **Node failure:** A PDB cannot prevent involuntary disruptions. Unavailable Pods count against the budget, and availability can fall below five.
- **Node drain:** An eviction-based drain respects the PDB. With six healthy replicas, one voluntary disruption is permitted. Further evictions can block until availability recovers. Direct Pod deletion bypasses this protection.
- **Rolling update:** Deployment controllers are unrestricted by PDBs, although unavailable rollout Pods count against the budget. The proposed `maxUnavailable: 2` permits availability to fall to four.

Configure `maxUnavailable: 1` and `maxSurge: 1`, or use zero unavailable with one surge when spare capacity permits. Set HPA `minReplicas: 6` to preserve the intended baseline. Concurrent failures can still defeat the availability objective.

**Sources:** `concepts/workloads/pods/disruptions.md:93–136`, `concepts/workloads/controllers/deployment.md:1185–1212`, `reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:59–88`.

## 2. Zone distribution and failure

Configure `topologySpreadConstraints` with an API-specific label selector, `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, and initially `whenUnsatisfiable: DoNotSchedule`. Verify consistent node labels and adequate capacity across all three zones. The intended distribution is 2–2–2.

With `DoNotSchedule`, skew limits the difference between the target domain’s matching Pod count and the global minimum. Violating placements are rejected. `ScheduleAnyway` instead favors placements that reduce skew while permitting imbalance.

A failed zone can leave only four surviving replicas. Recovery depends on eligible domains and capacity. Domains without existing nodes disappear from scheduler consideration. Setting `minDomains: 3` makes the global minimum zero when fewer than three domains qualify, potentially blocking replacements. Leave it unspecified if recovery across two eligible zones is preferred. Existing distribution can also become imbalanced after removals.

**Sources:** `concepts/scheduling-eviction/topology-spread-constraints.md:78–125,503–531,607–623`.

## 3. Probes for slow startup

Use three separate health checks.

- **Startup:** Allow sufficient initialization time through `failureThreshold` and `periodSeconds`. For example, 30 attempts at ten-second intervals provide a 300-second startup allowance. Measure the actual requirement.
- **Readiness:** Check whether the API can serve requests, including indispensable database connectivity. Traffic begins after success. Failure removes the Pod from matching Service endpoints without itself restarting the container.
- **Liveness:** Detect an unrecoverable application condition such as deadlock. Avoid making database availability a liveness requirement, which could cause unnecessary restarts during a database outage.

Startup suppresses both other probes until it succeeds. Startup or liveness failure causes container termination and subsequent handling according to its restart policy.

**Sources:** `concepts/workloads/pods/pod-lifecycle.md:475–500,514–528`, `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:342–347`.

## 4. Graceful termination

The default 30 seconds provides **no guarantee that long requests finish**.

The termination countdown starts before `preStop`. With a nonzero grace period, the kubelet runs the configured hook, then normally requests SIGTERM for the container’s main process. An image-defined stop signal may change this behavior. An unfinished hook can receive a one-off two-second extension. Remaining processes receive SIGKILL when grace expires.

Concurrently, the control plane marks terminating endpoints as terminating and `ready: false`. They can remain in EndpointSlices temporarily. The `serving` condition supports draining decisions.

Implement application-level shutdown that stops accepting new work and completes outstanding requests. Size the grace period using measured hook duration, request completion time and shutdown overhead.

**Sources:** `reference/kubernetes-api/workload-resources/pod-v1.md:1008–1008`, `concepts/workloads/pods/pod-lifecycle.md:566–604,612–642`.

## 5. Resource requests and limits

Specify realistic CPU and memory requests for every container. The scheduler uses CPU requests to determine placement. CPU limits impose kernel throttling, potentially increasing latency. Memory limits are enforced reactively through OOM kills under memory pressure, so exceeding a limit need not cause immediate termination.

CPU-utilization HPA calculates usage relative to requests. If relevant container requests are missing, Pod utilization is undefined and HPA takes no action for that metric. Kubernetes can copy a specified limit into an omitted request when admission has supplied no default. Explicit requests make scaling assumptions clearer.

Validate resource sizing under representative concurrency and confirm the resource metrics API is operational, typically through Metrics Server.

**Sources:** `tasks/configure-pod-container/assign-cpu-resource.md:153–211`, `concepts/configuration/manage-resources-containers.md:32–67`, `tasks/run-application/horizontal-pod-autoscale.md:89–119`.

## 6. Autoscaling behavior

HPA initially calculates desired replicas by rounding up the current replica count multiplied by current utilization divided by target utilization. Several safeguards modify that result.

Missing metrics are conservatively treated as 100% of target during downscaling and 0% during upscaling. For CPU, HPA sets aside not-yet-ready Pods and samples preceding readiness. During potential scale-up, it assumes those initializing Pods consume 0% of target, damping expansion.

The default initial readiness delay is 30 seconds, and the CPU initialization period is five minutes. A recalculated ratio that reverses direction or falls within tolerance, normally 10%, prevents scaling. Downscale stabilization selects the highest recommendation from the preceding five minutes by default. Reported utilization can therefore differ from the value driving scaling.

**Sources:** `tasks/run-application/horizontal-pod-autoscale.md:129–202,204–224`.

## 7. Least-privilege networking

Require a CNI networking implementation that enforces NetworkPolicy. Creating policy objects alone has no effect without enforcement.

Apply namespace-wide default-deny policies for both ingress and egress, then explicitly allow:

- Authorized callers to reach the API port.
- API Pods to reach database Pods on the database port.
- Required DNS resolution through the actual cluster resolver, commonly TCP and UDP port 53.

Ingress and egress isolation operate independently. Policies are additive, so an existing broad allowance can undermine restrictions. Pod-to-Pod connections require both source egress and destination ingress permission. Replies to permitted connections are implicitly allowed. Test DNS and both permitted and prohibited connections.

**Sources:** `concepts/services-networking/network-policies.md:37–49,53–85,234–262`, `tasks/administer-cluster/dns-debugging-resolution.md:160–181`.

## 8. Secret protection

Reject base64-encoded credentials in Git. Base64 is reversible and provides no confidentiality. Remove exposed credentials from deployment manifests and rotate any already disclosed.

Kubernetes stores Secrets unencrypted in etcd by default. Enable API-server encryption at rest for Secrets and verify its operation. Restrict RBAC permissions for `get`, `list` and `watch`, since all can expose contents.

Restrict Pod and Deployment creation as well. A principal capable of creating workloads can mount namespace Secrets and access their contents indirectly. Separate workloads with different trust requirements into different namespaces.

**Sources:** `concepts/configuration/secret.md:31–46,242–307`, `concepts/security/rbac-good-practices.md:87–120`, `tasks/administer-cluster/securing-a-cluster.md:253–265`.

## 9. Database storage lifecycle

Choose a StorageClass configured with `Retain` for database storage. Dynamically provisioned PVs inherit the class reclaim policy at provisioning, defaulting to `Delete`. Changing the class configuration does not retroactively update existing PVs. Inspect and patch those individually.

After PVC deletion, `Retain` preserves the released PV and underlying data for manual reclamation. With supporting plugins, `Delete` removes both the PV and external storage asset.

StatefulSet deletion and scale-down are separate decisions. Template-generated PVCs default to retention. The optional `persistentVolumeClaimRetentionPolicy` independently controls `whenDeleted` and `whenScaled`. Selecting `Delete` removes applicable claims after their Pods terminate, exposing volumes to their reclaim policies. Verify the documented `StatefulSetAutoDeletePVC` feature-gate prerequisites before relying on this field.

**Sources:** `concepts/storage/storage-classes.md:34–48`, `concepts/storage/persistent-volumes.md:180–210`, `concepts/workloads/controllers/statefulset.md:391–419`.

## 10. Prioritized rollout and validation checklist

| Priority | Release requirement |
|---|---|
| **P0 — Security and data** | Remove Git credentials, rotate exposed values, verify encryption and RBAC, test network isolation and DNS, inspect existing PV policies, and demonstrate database restoration. |
| **P1 — Availability** | Configure rollout limits, PDB, HPA minimum and zone spreading. Exercise a drain, rolling update and zone outage separately. Measure surviving capacity and replacement scheduling. |
| **P2 — Application behavior** | Load-test startup, readiness, database failure and termination during long requests. Verify request completion and absence of unnecessary restarts. |
| **P3 — Scaling** | Test CPU saturation, throttling, memory pressure, missing metrics and stabilization. Observe replica counts and request latency before expanding production traffic. |

Release approval requires measured evidence. The documentation does not establish this application's maximum startup duration, safe request-draining interval, surviving-zone capacity, database recovery performance or acceptable CPU target. In particular, if five replicas must remain available immediately after losing any zone, the proposed six-replica distribution is insufficient and requires additional capacity.

**Sources:** `concepts/workloads/pods/disruptions.md:93–136`, `concepts/scheduling-eviction/topology-spread-constraints.md:607–623`, `concepts/workloads/pods/pod-lifecycle.md:612–642`, `tasks/run-application/horizontal-pod-autoscale.md:129–224`, `concepts/storage/persistent-volumes.md:180–210`.