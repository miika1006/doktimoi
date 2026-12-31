# Decision memo — Kubernetes v1.32 production API

**Decision — Do not approve the design as proposed.** Retain the Deployment, Service, autoscaling and dynamic provisioning architecture, subject to the changes below. The principal risks are insufficient availability during updates and failures, interrupted requests, credential exposure, unrestricted network access and unintended database storage deletion.

All citations refer to the supplied Kubernetes v1.32 documentation. Paths are relative to `/tmp/document-task-fgHg2i/docs/`. Recommendations are design choices unless identified as documented behavior.

## 1. Availability and disruption budgets

A PodDisruptionBudget (PDB) with `minAvailable: 5` does **not guarantee five available replicas in every circumstance**.

- **Node failure:** Involuntary disruptions cannot be prevented by a PDB. Lost replicas count against the budget, potentially restricting subsequent voluntary evictions.
- **Node drain:** A drain using the Eviction API respects the PDB. With six healthy replicas, one can be evicted initially. Further evictions may block until replacement Pods become available.
- **Rolling update:** Deployment controllers are not constrained by PDBs during updates, although unavailable replicas count against the budget. The proposed `maxUnavailable: 2` permits availability to fall to four.

Configure `maxUnavailable: 1`, `maxSurge: 1` and HPA `minReplicas: 6`. Reserve capacity for surge Pods. These settings align planned updates with the five-replica objective but cannot prevent simultaneous failures.

**Sources:** `concepts/workloads/pods/disruptions.md:103–143,195–217` · `concepts/workloads/controllers/deployment.md:1183–1211` · `reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:86–88`

## 2. Distribution across availability zones

Configure a topology spread constraint selecting the API Pods, with `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1` and `whenUnsatisfiable: DoNotSchedule`. Verify consistent zone labels. Six replicas should aim for a 2–2–2 distribution.

The topology key groups nodes by label value. Under `DoNotSchedule`, skew limits the difference between the prospective matching Pod count in a domain and the global minimum. `ScheduleAnyway` instead favors placements that reduce imbalance while allowing violations.

Normally, the minimum is calculated across eligible domains. Setting `minDomains: 3` makes it zero when fewer than three domains qualify, potentially blocking replacement Pods. Omit that setting if recovery across two remaining eligible zones takes priority. Actual eligibility depends on nodes, affinity and taint policies.

Losing one evenly populated zone immediately leaves four replicas. If five must survive a complete zone loss, increase baseline capacity and validate placement. Scheduling constraints also do not guarantee continued balance after Pod removal.

**Sources:** `concepts/scheduling-eviction/topology-spread-constraints.md:81–131,205–212,607–619`

## 3. Startup, readiness and liveness

Use separate HTTP health checks with distinct purposes.

- **Startup** should confirm initialization has completed. Size `failureThreshold × periodSeconds` to cover measured worst-case startup. Readiness and liveness probes remain disabled until startup succeeds.
- **Readiness** should indicate whether the API can serve requests. A failed readiness check removes the Pod from matching Service endpoints while the container continues running and probing continues.
- **Liveness** should detect unrecoverable application failure, such as deadlock. Avoid making a temporary database outage sufficient to restart every API replica.

Consecutive startup or liveness failures reaching the configured threshold trigger container termination and restart under the Deployment’s required `Always` restart policy.

**Sources:** `concepts/workloads/pods/pod-lifecycle.md:479–497` · `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311–318,412–422` · `concepts/workloads/controllers/deployment.md:1121–1125`

## 4. Graceful termination and long requests

The termination grace-period countdown begins **before** `preStop` executes. During normal graceful shutdown, the kubelet runs that hook and then requests that the runtime send SIGTERM to the container’s main process. An unfinished hook can prompt a one-off two-second extension. Remaining processes receive SIGKILL when grace expires.

Concurrently, the control plane updates Service endpoints. Terminating EndpointSlice entries can remain present with `ready: false`, excluding them from regular traffic. Consumers implementing draining can inspect `serving`. Endpoint changes and local shutdown are concurrent, so their precise ordering cannot be assumed.

Thirty seconds is the default, with no guarantee that outstanding requests finish. Implement SIGTERM handling, stop accepting new work, drain active requests and size the grace period for measured hook, draining and cleanup time.

**Sources:** `reference/kubernetes-api/workload-resources/pod-v1.md:1000–1008` · `concepts/workloads/pods/pod-lifecycle.md:579–609,612–640`

## 5. Resource requests, limits and CPU autoscaling

Set realistic CPU and memory requests for every container. The scheduler uses requests to determine placement. CPU requests also influence allocation under contention. CPU limits constrain CPU consumption through throttling, potentially increasing request latency.

Memory limits are enforced reactively through out-of-memory (OOM) handling. Exceeding a memory limit can lead to termination, potentially after a delay. Establish limits through load testing and monitor throttling, memory consumption and restarts.

Utilization-based HPA measures CPU usage relative to requests. If relevant container requests are missing, Pod CPU utilization is undefined and HPA takes no action for that metric. Verify that the resource metrics API is available, typically through a separately deployed Metrics Server.

**Sources:** `concepts/configuration/manage-resources-containers.md:29–53,232–259` · `tasks/run-application/horizontal-pod-autoscale.md:89–103,112–118`

## 6. HPA behavior under incomplete information

HPA initially calculates desired replicas by multiplying the current count by the current-to-target metric ratio and rounding upward. Its default tolerance is 10%.

The controller sets aside missing metrics and, for CPU, qualifying not-yet-ready Pods. It recomputes conservatively, assuming missing observations consume 100% of target during downscaling and 0% during upscaling. Not-yet-ready Pods are also assumed to consume 0% when evaluating a prospective increase.

These adjustments dampen scaling. A recalculated ratio that reverses direction or falls within tolerance prevents action. Downscale stabilization additionally selects the highest recommendation within the default five-minute window. Consequently, observed scaling can differ substantially from the raw utilization ratio, particularly during slow initialization.

**Source:** `tasks/run-application/horizontal-pod-autoscale.md:130–147,153–201,212–218`

## 7. Least-privilege networking

Require a CNI/network plugin that enforces NetworkPolicy. Establish namespace-wide default-deny policies for ingress and egress, then explicitly permit approved clients to reach the API port, API Pods to reach the database port, and required DNS resolution through the cluster’s actual DNS endpoints, typically TCP and UDP port 53.

Ingress and egress isolation operate independently. Applicable policies combine additively, so an overly broad allow rule can undermine intended isolation. Pod-to-Pod connections require permission from both source egress and destination ingress. Reply traffic is implicitly allowed.

Test permitted and prohibited connections, DNS and policy propagation before production enforcement. Creating policy objects alone provides no assurance of enforcement.

**Sources:** `concepts/services-networking/network-policies.md:45–81,254–262,358–380` · `tasks/administer-cluster/dns-debugging-resolution.md:159–170`

## 8. Secret protection

Reject base64-encoded credentials in Git. Base64 is reversible encoding and provides no confidentiality. Kubernetes Secrets are stored unencrypted in etcd by default.

Enable encryption at rest, restrict etcd access, apply least-privilege RBAC and expose credentials only to containers that require them. Restrict Secret `get`, `list` and `watch` permissions. Consider an external Secret store.

Control workload creation equally carefully. Someone authorized to create Pods, including indirectly through Deployments, can access Secrets in that namespace. Rotate credentials already exposed through repository history.

**Sources:** `concepts/configuration/secret.md:36–49,286–306,451–457` · `concepts/security/rbac-good-practices.md:90–101`

## 9. Database storage lifecycle

Choose `Retain` for database storage pending an approved recovery and disposal procedure. Dynamically provisioned PVs inherit their StorageClass reclaim policy at creation, defaulting to `Delete`. Changing the class configuration for future provisioning does not retroactively update existing PVs. Inspect and patch those individually.

After PVC deletion releases a volume, `Retain` preserves the PV and underlying data for manual reclamation. With a supporting plugin, `Delete` removes both the PV and external storage asset.

If the database uses a StatefulSet, its template-created PVCs default to retention on deletion and scale-down. The optional `persistentVolumeClaimRetentionPolicy` independently controls `whenDeleted` and `whenScaled`. Verify the documented feature-gate prerequisites. Automatic claim deletion can subsequently trigger the PV reclaim policy.

**Sources:** `concepts/storage/storage-classes.md:126–135` · `concepts/storage/persistent-volumes.md:178–210` · `concepts/workloads/controllers/statefulset.md:387–423`

## 10. Prioritized rollout and validation checklist

1. **P0 — Protect credentials and data.** Rotate exposed credentials, verify encryption and RBAC, inventory existing PV policies, and rehearse database restoration using disposable storage.
2. **P0 — Establish availability controls.** Apply compatible rollout settings, the PDB, HPA minimum and zone constraints. Exercise a drain, failed rollout and simulated zone loss independently.
3. **P1 — Validate application behavior.** Measure startup duration, test readiness withdrawal and terminate Pods during long requests. Confirm completed requests and inspect forced termination.
4. **P1 — Validate scaling and isolation.** Load-test CPU requests and limits, interrupt metrics collection, observe stabilization, and test DNS plus permitted and denied network paths.
5. **P2 — Release incrementally.** Monitor available replicas, pending Pods, latency, errors, database connectivity and restarts. Halt progression if acceptance criteria fail.

Production approval requires measured evidence of **request-draining duration, surviving-zone capacity, probe correctness, network enforcement and database recoverability**. The documented mechanisms alone establish none of these application-specific outcomes.

**Sources:** `concepts/workloads/pods/disruptions.md:130–143` · `concepts/workloads/pods/pod-lifecycle.md:619–640` · `tasks/run-application/horizontal-pod-autoscale.md:153–218` · `concepts/services-networking/network-policies.md:358–391` · `concepts/storage/persistent-volumes.md:178–210`