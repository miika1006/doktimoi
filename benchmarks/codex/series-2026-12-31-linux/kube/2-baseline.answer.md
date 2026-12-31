# Decision memo — Kubernetes v1.32 production readiness

**Decision — Approve only after remediation and validation.** The proposed design does not establish a five-replica availability guarantee, reliable request completion, adequate credential protection, or database recoverability. Retain the Deployment and Service architecture, subject to the following changes.

All citations refer to source lines in the supplied Kubernetes v1.32 documentation. Paths are relative to `/tmp/document-task-bOTwLF/docs/`.

## 1. Disruption budgets and rolling updates

**`minAvailable: 5` does not guarantee five available replicas across all three scenarios.**

- **Node failure.** Involuntary disruptions cannot be prevented by a PodDisruptionBudget (PDB), although unavailable Pods count against it. Losing a node hosting multiple replicas could immediately breach the target.
- **Node drain.** With six healthy replicas, a matching PDB permits one healthy Pod eviction while preserving five. Subsequent eviction requests through the Eviction API can be rejected until health recovers. A drain can therefore block or time out. Direct deletion bypasses this protection.
- **Rolling update.** Deployment controllers are not constrained by PDBs during updates, although unavailable rollout Pods consume the disruption budget. `maxUnavailable: 2` permits availability to fall to four.

Configure `maxUnavailable: 1` and `maxSurge: 1` at minimum. Prefer zero unavailable and one surge if capacity permits. Maintain HPA `minReplicas: 6` to preserve the intended baseline. Concurrent failures remain possible.

*Sources —* `concepts/workloads/pods/disruptions.md:107–136`, `tasks/run-application/configure-pdb.md:125–135,238–239`, `concepts/workloads/controllers/deployment.md:1185–1212`, `tasks/run-application/horizontal-pod-autoscale-walkthrough.md:24–30,235–244`.

## 2. Zone distribution and failure recovery

Configure `topologySpreadConstraints` with a selector matching the API Pods, `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, and initially `whenUnsatisfiable: DoNotSchedule`. Verify consistent zone labels and sufficient capacity. Six replicas should target a 2/2/2 distribution. Add hostname spreading to reduce correlated node failures.

The topology key identifies domains through node labels. With hard enforcement, skew limits the difference between a domain's matching Pod count and the global minimum. `DoNotSchedule` rejects violating placements. `ScheduleAnyway` preferentially reduces skew while permitting imbalance.

A zone failure initially leaves only four replicas under 2/2/2 placement. If the failed zone disappears from eligible domains, the default `minDomains` behavior can permit redistribution across two zones. Setting `minDomains: 3` makes the global minimum zero when fewer than three remain eligible, potentially blocking replacements. Actual eligibility depends on nodes, taints and affinity. Test this trade-off before imposing a three-domain minimum.

*Sources —* `concepts/scheduling-eviction/topology-spread-constraints.md:84–131,480–487,525–546,606–619`.

## 3. Startup, readiness and liveness

Use separate HTTP health checks with distinct application semantics.

- **Startup** should confirm initialization has completed. Set `failureThreshold × periodSeconds` to cover measured worst-case startup. For example, 30 attempts at ten-second intervals provide approximately five minutes.
- **Readiness** should indicate whether the API can accept requests, including indispensable database connectivity. Failure removes the Pod from matching Service endpoints without restarting it.
- **Liveness** should detect unrecoverable application failures such as deadlocks. Avoid making a temporary shared database outage trigger widespread restarts.

Startup suppresses readiness and liveness until its first success. Consecutive startup or liveness failures reaching the configured threshold cause container termination and restart under the Deployment's required `Always` restart policy.

*Sources —* `concepts/workloads/pods/pod-lifecycle.md:479–497`, `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311–350,412–422`, `concepts/workloads/controllers/deployment.md:1123–1125`.

## 4. Graceful termination

**Thirty seconds cannot guarantee request completion.** The default termination grace-period clock includes execution of `preStop`. The kubelet runs that hook before requesting the runtime to send SIGTERM to the container's main process. An overrunning hook can receive a one-off two-second extension. Remaining processes receive SIGKILL when grace expires. Image-defined stop signals can alter the usual TERM behavior.

Concurrently, the control plane processes endpoint changes. Terminating EndpointSlice entries can remain present with `ready: false`, excluding them from regular traffic under normal Service configuration. The `serving` condition supports draining decisions.

Implement application-level shutdown that stops accepting new work and finishes outstanding requests. Configure the grace period from measured hook duration, endpoint propagation, request duration and cleanup time.

*Sources —* `concepts/workloads/pods/pod-lifecycle.md:572–604,612–640`, `concepts/services-networking/endpoint-slices.md:89–115`.

## 5. Resource requests, limits and CPU autoscaling

Set explicit CPU and memory requests for every container, including sidecars. The scheduler uses requests for placement. Containers can exceed requests when resources are available.

On Linux, CPU limits impose throttling, potentially increasing latency and startup time. Memory limits are enforced reactively through out-of-memory kills. A container may temporarily exceed its memory limit before intervention.

CPU utilization-based HPA measures usage relative to requested CPU. Missing relevant requests in any container can leave Pod utilization undefined and prevent autoscaling on that metric. Right-size requests through load tests and verify that the resource metrics API is available, typically through Metrics Server.

*Sources —* `concepts/configuration/manage-resources-containers.md:26–54,232–239`, `tasks/run-application/horizontal-pod-autoscale.md:89–102,113–118,271–280`.

## 6. HPA behavior during startup and missing metrics

The initial recommendation rounds up current replicas multiplied by the current-to-target metric ratio. The controller then applies conservative adjustments.

Missing metrics are treated as 100% of target during downscaling and 0% during upscaling. For CPU, the controller also sets aside not-yet-ready Pods and samples preceding readiness. During potential scale-up, those Pods are assumed to consume 0% of target.

The default initial readiness delay is 30 seconds, and the CPU initialization period is five minutes. If recalculation reverses direction or falls within tolerance, scaling stops. Otherwise, the adjusted ratio determines the recommendation.

The default five-minute downscale stabilization window selects the highest recent recommendation. Consequently, observed scaling can differ substantially from the raw utilization ratio, especially during slow startup.

*Sources —* `tasks/run-application/horizontal-pod-autoscale.md:134–149,160–201,213–218`.

## 7. Least-privilege networking

Require a CNI network plugin that enforces NetworkPolicy. Creating policy resources alone provides no assurance of enforcement.

Apply namespace-wide default-deny policies for both ingress and egress. Add narrowly scoped permissions for authorized clients to reach the API port, API Pods to reach database Pods on the database port, and required DNS queries to the cluster resolver. Permit corresponding database ingress and any additional documented dependencies.

Ingress and egress isolation operate independently. Applicable policies combine additively, so remove broad existing allowances. Pod-to-Pod connections require both source egress and destination ingress permission. Replies to permitted connections are implicitly allowed. Verify resolver addresses and ports against the actual cluster.

*Sources —* `concepts/services-networking/network-policies.md:45–81,110–132,214–265`, `concepts/services-networking/dns-pod-service.md:15–26`.

## 8. Secret protection

Reject base64-encoded credentials in Git. Base64 is reversible encoding and provides no confidentiality. Remove exposed credentials and rotate them.

Kubernetes Secrets are stored unencrypted in etcd by default. Enable encryption at rest, restrict datastore access, and grant least-privilege RBAC. Limit `get`, `list`, and `watch` permissions because listing and watching can reveal Secret contents. Expose credentials only to containers that require them.

Restrict Pod creation and indirect workload creation privileges. Someone authorized to create Pods or Deployments in a namespace can use that capability to read its Secrets. Consider an external Secret store.

*Sources —* `concepts/configuration/secret.md:35–48,286–306,455–461`, `concepts/security/rbac-good-practices.md:93–106`.

## 9. Persistent storage and deletion

Dynamically provisioned PersistentVolumes (PVs) inherit their StorageClass reclaim policy at provisioning. The default is `Delete`. Changing the class policy does not retroactively update existing PVs. Inspect and patch those individually.

After PersistentVolumeClaim (PVC) deletion, `Retain` preserves the released volume and data for manual reclamation. With supporting plugins, `Delete` removes both the PV and backing storage. Active-use protection postpones PVC removal while a Pod uses it.

If the database uses a StatefulSet, its PVC retention policy separately controls claim deletion. Both `whenDeleted` and `whenScaled` default to `Retain`. Configuring `Delete` removes affected template-created claims after their Pods disappear. Verify the documented feature-gate prerequisites.

Choose `Retain` for database storage and independently validate backups and restoration.

*Sources —* `concepts/storage/storage-classes.md:126–135`, `concepts/storage/persistent-volumes.md:123–136,178–210`, `concepts/workloads/controllers/statefulset.md:388–424`.

## 10. Prioritized rollout and validation checklist

| Priority | Release requirement |
|---|---|
| P0 | Rotate exposed credentials, verify encryption and RBAC, audit existing PV reclaim policies, and successfully restore a database backup. |
| P0 | Confirm CNI enforcement. Test authorized API, database and DNS connections alongside prohibited connections. |
| P1 | Establish six minimum replicas, resource requests, rollout limits and topology constraints. Demonstrate adequate surge capacity and controlled node drains. |
| P1 | Simulate zone loss and verify replacement scheduling. Increase baseline capacity if five surviving replicas are mandatory immediately after zone loss. |
| P1 | Load-test cold starts, missing metrics, CPU throttling, memory pressure and HPA stabilization. |
| P1 | Terminate Pods during long requests and measure completion, endpoint withdrawal and forced termination. Release incrementally after passing these tests. |

The documents establish controller behavior. They cannot establish this application's worst-case startup time, request-draining duration, surviving-zone capacity, actual network enforcement, or database recovery time. Production approval depends on measured evidence for each.

*Sources —* `concepts/workloads/pods/disruptions.md:130–143`, `concepts/scheduling-eviction/topology-spread-constraints.md:606–619`, `concepts/workloads/pods/pod-lifecycle.md:591–640`, `tasks/run-application/horizontal-pod-autoscale.md:160–218`, `concepts/services-networking/network-policies.md:358–380`, `concepts/storage/persistent-volumes.md:178–210`.