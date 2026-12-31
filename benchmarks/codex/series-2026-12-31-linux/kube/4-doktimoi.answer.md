# Decision memo — Kubernetes v1.32 production API

**Decision: Do not approve the design as proposed.** The disruption budget and rollout settings conflict, six replicas cannot maintain five immediately after losing an evenly populated zone, and the proposed security controls expose unnecessary risk. Approve deployment after the following changes and validation exercises.

All citations refer to source paths relative to `/tmp/document-task-9xg0IQ/docs/`. Recommendations and capacity calculations are engineering judgments based on the documented behavior.

## 1. Disruption budget and rolling updates

A PodDisruptionBudget (PDB) with `minAvailable: 5` provides conditional protection against voluntary disruption. It does not guarantee five available replicas in every scenario.

- **Node failure.** Involuntary disruptions cannot be prevented by a PDB, although unavailable Pods count against its budget.
- **Node drain.** With six healthy replicas, the Eviction API permits one eviction. Further evictions can be rejected until availability recovers. `kubectl drain` retries, potentially timing out. Direct Pod deletion bypasses this protection.
- **Deployment update.** Rolling updates count against the budget, but Deployment controllers are not constrained by it. `maxUnavailable: 2` permits availability to fall to four.

Keep the PDB, match its selector to the Deployment, and configure `maxUnavailable: 0`, `maxSurge: 1` for greater protection during slow startup. Reserve capacity for the additional Pod. Set the HPA minimum to at least six to preserve the intended baseline.

**Sources** — `concepts/workloads/pods/disruptions.md:92–136`; `concepts/workloads/controllers/deployment.md:1189–1212`.

## 2. Zone distribution and failure

Configure `topologySpreadConstraints` with `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, `whenUnsatisfiable: DoNotSchedule`, and a selector matching the API Pods. Verify consistent zone labels. Six scheduled replicas across three eligible zones should yield a 2/2/2 distribution.

With `DoNotSchedule`, skew measures the difference between the target domain’s matching Pod count and the global minimum. A violating placement is rejected. `ScheduleAnyway` prefers placements that reduce skew but permits imbalance.

If only two zones remain eligible, the default `minDomains: 1` allows balancing across those zones, subject to capacity. Explicitly setting `minDomains: 3` makes the global minimum zero when fewer than three domains qualify, potentially blocking replacements. An unavailable zone that remains eligible can also impede scheduling.

Losing two of six replicas leaves four. If five must survive immediate zone loss, provision **at least eight evenly distributed replicas** (3/3/2), assuming no concurrent failures.

**Sources** — `concepts/scheduling-eviction/topology-spread-constraints.md:65–145,350–354,532–571`.

## 3. Startup, readiness and liveness

Use separate HTTP health checks with distinct purposes.

- **Startup** should confirm initialization completes. Size `failureThreshold × periodSeconds` to cover measured worst-case startup. Readiness and liveness remain disabled until startup succeeds.
- **Readiness** should confirm the API can serve requests, including essential database dependencies. Failure removes the Pod from matching Service endpoints without killing the container. Traffic resumes after readiness succeeds.
- **Liveness** should detect unrecoverable conditions such as deadlock. Avoid restarting every replica during a temporary database outage.

Startup or liveness failure reaching its configured threshold causes the kubelet to kill the container, with restart governed by `restartPolicy`. Overaggressive liveness checks can cause cascading failures under load.

**Sources** — `concepts/workloads/pods/pod-lifecycle.md:476–500,514–518`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31–48,311–365,398–402`.

## 4. Graceful termination

The termination grace-period countdown begins **before** `preStop` executes. With a nonzero grace period, the kubelet runs the configured hook, then requests that the runtime send SIGTERM to process 1. An unfinished hook can receive a one-off two-second extension. Remaining processes receive SIGKILL when grace expires.

Concurrently, the control plane updates Service endpoints. Terminating endpoints remain temporarily in EndpointSlices with `ready: false`. The `serving` condition supports connection draining. With `ProxyTerminatingEndpoints` enabled and `Local` traffic policy, kube-proxy can still forward traffic when all local endpoints are terminating.

Thirty seconds is a default, not a request-completion guarantee. Implement shutdown handling that stops accepting new work, drains existing requests and closes database connections. Configure grace to cover measured hook and shutdown durations plus margin.

**Sources** — `reference/kubernetes-api/workload-resources/pod-v1.md:1008–1008`; `concepts/workloads/pods/pod-lifecycle.md:582–645`; `reference/networking/virtual-ips.md:619–634`.

## 5. Resource requests, limits and CPU autoscaling

Set measured CPU and memory requests for every container. Requests inform scheduling and resource allocation. Containers can exceed requests when resources are available.

CPU limits impose throttling, potentially increasing latency and affecting autoscaling. Memory limits are enforced reactively through out-of-memory (OOM) kills under memory pressure. Exceeding a memory limit need not cause immediate termination.

CPU-utilization HPA calculates usage relative to CPU requests. If relevant requests are missing from some containers, Pod CPU utilization is undefined and HPA takes no action for that metric. A specified limit can become the request when no other default applies. Configure requests explicitly and verify the resource metrics API, commonly supplied by Metrics Server.

**Sources** — `concepts/configuration/manage-resources-containers.md:10–67`; `concepts/security/security-checklist.md:138–152`; `tasks/run-application/horizontal-pod-autoscale.md:65–119`.

## 6. HPA behavior during startup and missing metrics

The initial replica calculation rounds up current replicas multiplied by the current-to-target metric ratio. The controller applies additional safeguards.

Missing metrics are initially excluded, then conservatively treated as 100% of target during downscaling and 0% during upscaling. For CPU scaling, the controller also sets aside initializing Pods and samples preceding readiness. During prospective scale-up, qualifying not-yet-ready Pods are assumed to consume 0%, dampening expansion.

The default initial readiness delay is 30 seconds and CPU initialization period is five minutes. A recalculated ratio reversing direction or falling within tolerance (default 10%) prevents scaling. Downscale stabilization selects the highest recommendation from the preceding five minutes by default. Reported utilization can therefore differ from the value driving scaling.

**Sources** — `tasks/run-application/horizontal-pod-autoscale.md:129–202,204–225`.

## 7. Least-privilege networking

Start with namespace-wide default-deny ingress and egress policies. Add narrowly scoped rules permitting authorized callers to reach the API port, API Pods to reach the database port, and required DNS queries. Restrict database ingress to approved API Pods and other explicitly authorized clients.

Ingress and egress isolation operate independently. Selecting a Pod for a direction activates isolation for that direction. Applicable policies combine additively, so an overly broad allow rule can defeat intended restrictions. Both source egress and destination ingress must permit a Pod-to-Pod connection. Reply traffic is implicitly allowed.

Require a CNI plugin that implements NetworkPolicy. Without support, policy resources are ignored. Test permitted and prohibited connections before production.

**Sources** — `concepts/services-networking/network-policies.md:59–90`; `concepts/security/multi-tenancy.md:215–225,231–234`.

## 8. Secret protection

Reject base64-encoded credentials in Git. Base64 is reversible encoding and provides no confidentiality. Deliver database credentials through a controlled process and rotate any credentials already exposed.

Secrets are stored unencrypted in etcd by default. Enable encryption at rest, apply least-privilege RBAC to Secret access, and expose credentials only to containers that require them.

Restrict workload creation permissions as well. Anyone authorized to create Pods in a namespace can indirectly read its Secrets, including through Deployment creation. Restricting direct Secret reads alone leaves this access path open.

**Sources** — `concepts/configuration/secret.md:35–47,242–307`.

## 9. Persistent storage and database retention

Dynamically provisioned PersistentVolumes (PVs) inherit their StorageClass reclaim policy, defaulting to `Delete`. Changing the class policy does not retroactively update existing PVs. Inspect and individually patch existing PVs where required.

After PVC deletion and release, `Retain` preserves the PV and underlying data for manual reclamation. With supporting plugins, `Delete` removes both the PV and external storage asset. Recommend `Retain` for production database volumes, with documented recovery and cleanup procedures.

If the database uses a StatefulSet, its PVC retention policy separately controls claim deletion. Both `whenDeleted` and `whenScaled` default to `Retain`. Configuring `Delete` removes all affected template claims after StatefulSet deletion or only scaled-down replicas’ claims after scale-down. Verify `StatefulSetAutoDeletePVC` support on the API server and controller manager.

**Sources** — `concepts/storage/storage-classes.md:128–135`; `concepts/storage/persistent-volumes.md:180–210`; `concepts/workloads/controllers/statefulset.md:391–422`.

## 10. Prioritized rollout and validation checklist

| Priority | Release requirement |
|---|---|
| **P0 — Security and data** | Remove exposed credentials, verify encryption and RBAC, test network isolation and DNS, inspect existing PV policies, and successfully restore a database backup. |
| **P1 — Availability** | Establish the required replica floor, verify zone distribution and surge capacity, then exercise a rolling update, node drain and simulated zone loss. |
| **P2 — Application lifecycle** | Measure cold startup, simulate database interruption and terminate Pods during long requests. Confirm readiness withdrawal, request completion and absence of unnecessary restarts. |
| **P3 — Scaling** | Load-test CPU requests and limits, inspect throttling and OOM behavior, and observe HPA decisions during missing metrics, startup and downscale stabilization. |

Production approval requires measured evidence of **startup duration, safe request-draining time, surviving-zone capacity, actual CNI enforcement and database recoverability**. The documented Kubernetes mechanisms alone establish none of those application-specific or cluster-specific outcomes.

**Sources** — `concepts/workloads/pods/disruptions.md:92–136`; `concepts/workloads/pods/pod-lifecycle.md:582–645`; `tasks/run-application/horizontal-pod-autoscale.md:129–225`; `concepts/security/multi-tenancy.md:215–234`; `concepts/storage/persistent-volumes.md:180–210`.