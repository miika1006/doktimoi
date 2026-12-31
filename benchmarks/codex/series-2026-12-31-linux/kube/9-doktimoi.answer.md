# Decision memo — Kubernetes v1.32 production API

**Decision — Defer production approval pending remediation and validation.** The proposed configuration permits availability to fall below five replicas, exposes database credentials, and leaves request completion and storage retention insufficiently protected. Retain the Deployment and Service architecture, subject to the changes below.

All citations refer to the supplied Kubernetes v1.32 documentation, with paths relative to `/tmp/document-task-ZnOzP0/docs/`.

## 1. Disruption budgets and rolling updates

**The PDB does not guarantee five available replicas in all three cases.**

- **Node failure.** Involuntary disruptions cannot be prevented by a PDB, although unavailable Pods count against its budget.
- **Node drain.** With six healthy replicas, `minAvailable: 5` permits one voluntary eviction. A drain using the Eviction API retries rejected requests and may stall or time out. Direct Pod deletion bypasses this protection.
- **Rolling update.** Deployment controllers are unconstrained by PDBs during updates, although unavailable replicas consume the disruption budget. `maxUnavailable: 2` permits availability to fall to four.

Configure `maxUnavailable: 1` and `maxSurge: 1`, or prefer `maxUnavailable: 0` with one surge replica where capacity permits. Set HPA `minReplicas: 6` to preserve the intended baseline. Concurrent failures can still defeat the availability objective.

Sources — `concepts/workloads/pods/disruptions.md:96-141`, `tasks/run-application/configure-pdb.md:112-114,131-135`, `concepts/workloads/controllers/deployment.md:1189-1212`, `reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:59-88`.

## 2. Zone distribution and failure recovery

Configure Pod topology spread constraints matching the API's labels, using `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1` and `whenUnsatisfiable: DoNotSchedule`. Ensure nodes carry consistent zone labels. The intended steady-state distribution is 2/2/2.

With hard enforcement, `maxSkew` limits the difference between the target domain's matching Pod count and the global minimum. `DoNotSchedule` rejects violating placements. `ScheduleAnyway` prefers placements reducing skew but permits imbalance.

If a zone becomes unavailable, two replicas may disappear simultaneously, leaving four. If only two eligible domains remain, the default `minDomains` behavior permits balancing across those domains. Explicit `minDomains: 3` makes the global minimum zero in that situation, potentially blocking replacements. Eligibility and spare capacity require verification.

If five surviving replicas immediately after losing any zone are mandatory, six evenly distributed replicas are mathematically insufficient.

Sources — `concepts/scheduling-eviction/topology-spread-constraints.md:78-93,109-139,517-531`, `reference/kubernetes-api/workload-resources/pod-v1.md:245-249`.

## 3. Startup, readiness and liveness probes

Use three probes with distinct operational purposes.

- **Startup** should allow measured worst-case initialization through appropriate `failureThreshold` and `periodSeconds` settings. Readiness and liveness probes begin only after startup succeeds.
- **Readiness** should indicate whether the API can accept requests. Failure marks the Pod unready and removes it from ordinary Service traffic while the container continues running and receiving probes.
- **Liveness** should detect unrecoverable application failures such as deadlock. Avoid making a temporary database outage trigger widespread container restarts.

Consecutive startup or liveness failures reaching the configured threshold trigger container restart. Tune thresholds against real initialization and recovery measurements.

Source — `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:13-41,398-429`.

## 4. Graceful termination and long requests

The default 30-second grace period provides **no guarantee that outstanding requests finish**.

The termination deadline is established before the kubelet runs `preStop`. The hook consumes the same grace period. If still running at expiry, the kubelet requests a one-off two-second extension. After the hook, the runtime normally sends `SIGTERM` to the container's main process, subject to image stop-signal configuration. Remaining processes receive `SIGKILL` when grace expires.

Concurrently, the control plane updates Service endpoints. Terminating endpoints can remain in EndpointSlices with `ready: false`. The `serving` condition supports draining decisions. Certain local traffic policies can still forward traffic to terminating endpoints.

Implement application-level draining, stop accepting new work, complete active requests and close database connections. Size the grace period from measured hook execution and request completion times, including a safety margin.

Sources — `concepts/workloads/pods/pod-lifecycle.md:572-641`, `reference/networking/virtual-ips.md:623-634`.

## 5. Resource requests, limits and CPU autoscaling

Set realistic CPU and memory requests for every container. Requests inform scheduling and allow resource consumption above the requested amount when capacity exists.

CPU limits impose a hard ceiling through throttling, potentially increasing latency. Memory limits are enforced reactively through out-of-memory kills under memory pressure. Exceeding memory limits does not necessarily cause immediate termination.

CPU utilization-based HPA computes consumption relative to CPU requests. If relevant requests are missing from containers, Pod CPU utilization is undefined and the autoscaler takes no action for that metric. Verify effective requests and resource metrics availability before enabling autoscaling.

Sources — `concepts/configuration/manage-resources-containers.md:12-25,29-67`, `tasks/run-application/horizontal-pod-autoscale.md:75-101`.

## 6. HPA behavior during incomplete observations

The basic HPA calculation rounds up current replicas multiplied by current metric divided by target metric. The controller applies additional safeguards.

It ignores terminating and failed Pods and initially sets aside missing metrics and qualifying not-yet-ready CPU observations. Missing metrics are conservatively assumed to equal 100% of target during downscaling and 0% during upscaling. Not-yet-ready Pods can also be treated as consuming 0% during scale-up.

The recalculated ratio can reduce scaling or suppress it entirely if direction reverses or the ratio enters tolerance, which defaults to 10%.

The default downscale stabilization window is **five minutes**. The controller chooses the highest recommendation within that window. Consequently, observed scaling can differ from both the raw ratio and reported average utilization.

Source — `tasks/run-application/horizontal-pod-autoscale.md:129-202,204-218`.

## 7. Least-privilege networking

Replace default-allow networking with namespace-level default-deny ingress and egress policies, followed by explicit allowances for authorized API callers, database connections on required ports, DNS resolution and verified operational dependencies.

Ingress and egress isolation operate independently. Selecting a Pod for isolation in one direction restricts that direction. Applicable policies combine additively, so an overly broad allowance cannot be cancelled by another restrictive policy.

Pod-to-Pod connections require both source egress and destination ingress permission. Replies to allowed connections are implicitly permitted. Account for the documented ingress exception for traffic from the Pod's node.

Confirm that the cluster's CNI plugin implements NetworkPolicy. Otherwise, these resources are ignored. Test allowed and forbidden connections before enforcement.

Sources — `concepts/services-networking/network-policies.md:59-86`, `concepts/security/multi-tenancy.md:215-234`.

## 8. Secret protection

**Reject base64-encoded Secrets in Git.** Base64 is reversible encoding and provides no confidentiality. Anyone obtaining the manifest can recover its contents.

Kubernetes Secrets are stored unencrypted in etcd by default. Enable encryption at rest, restrict Secret access through least-privilege RBAC and expose credentials only to containers that require them. Consider an external Secret store.

Restrict workload creation permissions as well. A principal authorized to create Pods in a namespace can indirectly read its Secrets by mounting them. Permission to create Deployments presents the same risk. Rotate any credentials already committed.

Source — `concepts/configuration/secret.md:35-48,242-307`.

## 9. Persistent storage and database retention

Dynamically provisioned PVs inherit their StorageClass reclaim policy, defaulting to `Delete`. Changing the class policy does not retroactively update existing PVs. Inspect and patch existing PVs individually.

After PVC deletion releases a volume, `Retain` preserves the PV and underlying data for manual reclamation. With supporting plugins, `Delete` removes both the Kubernetes PV and external storage asset. Recommend `Retain` for database storage pending an approved disposal procedure.

If the database uses a StatefulSet, deleting or scaling it down normally retains template-created PVCs. The optional `persistentVolumeClaimRetentionPolicy` independently controls `whenDeleted` and `whenScaled`. Both default to `Retain`. Verify the documented `StatefulSetAutoDeletePVC` feature-gate prerequisites before changing these settings.

Sources — `concepts/storage/storage-classes.md:128-135`, `concepts/storage/persistent-volumes.md:180-210`, `concepts/workloads/controllers/statefulset.md:391-423`.

## 10. Prioritized rollout and validation checklist

| Priority | Release condition |
|---|---|
| **P0** | Remove exposed credentials, rotate them, verify encryption and RBAC, and audit existing database PV reclaim policies. |
| **P0** | Confirm CNI enforcement, deploy required network allowances and default-deny policies, and test DNS and database connectivity. |
| **P1** | Configure compatible rollout limits, PDB selectors, HPA minimum replicas and zone spreading. Exercise node drains and simulated zone loss. |
| **P1** | Load-test startup probes, readiness transitions, long-request draining, CPU throttling, memory pressure and autoscaling with missing metrics. |
| **P2** | Rehearse database recovery, StatefulSet scaling and PVC lifecycle operations using disposable data before production rollout. |

Approval requires measured evidence of **startup duration, maximum request-draining time, surviving-zone capacity, database recovery capability and actual network enforcement**. The documentation establishes mechanisms and defaults. It does not establish these application-specific or cluster-specific outcomes.

Sources — `concepts/workloads/pods/disruptions.md:96-141`, `concepts/workloads/pods/pod-lifecycle.md:572-641`, `tasks/run-application/horizontal-pod-autoscale.md:129-218`, `concepts/security/multi-tenancy.md:215-234`, `concepts/storage/persistent-volumes.md:180-210`.