# Decision memo — Kubernetes v1.32 production readiness

**Decision: Do not approve the proposed design for production as submitted.**

The principal risks are insufficient availability during failures and updates, premature termination of long requests, unreliable autoscaling, excessive network and credential exposure, and potential database storage deletion. Approve deployment only after the following changes and validation checks.

All citations refer to source lines in the supplied Kubernetes v1.32 corpus, relative to `docs/`. Recommended settings are engineering choices unless identified as documented defaults.

## 1. Disruption budget and rolling updates

A PodDisruptionBudget (PDB) with `minAvailable: 5` provides different protections depending on the disruption.

- **Node failure.** Involuntary disruptions cannot be prevented by a PDB, although unavailable Pods count against its budget. Multiple replicas can disappear simultaneously.
- **Node drain.** With six healthy replicas, an eviction respecting the PDB can remove one while leaving five healthy. Further evictions may be rejected and retried until recovery or timeout. Direct deletion bypasses this protection.
- **Rolling update.** Deployment controllers are unrestricted by PDBs during updates, although resulting unavailability counts against the budget. The proposed `maxUnavailable: 2` permits availability to fall to four.

Retain `minAvailable: 5`, match the Deployment selector, and configure `maxUnavailable: 1` with `maxSurge: 1`. Reserve capacity for the additional Pod and set HPA `minReplicas: 6` to preserve the intended baseline.

**Sources:** `concepts/workloads/pods/disruptions.md:99–136`, `tasks/run-application/configure-pdb.md:131–132,236–239`, `concepts/workloads/controllers/deployment.md:1189–1211`, `reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:86–88`.

## 2. Zone distribution and failure recovery

Configure `topologySpreadConstraints` with the API's label selector, `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, and initially `whenUnsatisfiable: DoNotSchedule`. Verify consistent node labels. Six replicas should distribute 2–2–2 when all three zones are eligible and sufficiently provisioned.

With `DoNotSchedule`, skew limits the difference between the target domain's matching Pod count and the global minimum. `ScheduleAnyway` permits placement while favoring reduced skew.

If a zone disappears entirely, the scheduler may recognize only two domains. Leaving `minDomains` unset allows balancing across those remaining domains. Explicitly setting `minDomains: 3` makes the global minimum zero when fewer than three domains qualify, potentially blocking replacements. Pod removal can also leave an imbalance.

**A complete zone loss initially leaves four replicas.** If five must survive immediately, increase baseline capacity and validate placement against that requirement.

**Sources:** `concepts/scheduling-eviction/topology-spread-constraints.md:82–130,206–211,605–619`.

## 3. Startup, readiness and liveness probes

Use three application-specific HTTP checks.

- **Startup** should confirm initialization has completed. Configure `failureThreshold × periodSeconds` to accommodate measured worst-case startup. Readiness and liveness remain disabled until startup succeeds.
- **Readiness** should establish whether the API can serve requests, including essential database functionality. Failure marks the Pod unready and removes its address from matching Service endpoints while the container continues running and receiving probes.
- **Liveness** should detect unrecoverable application failure, such as a persistent deadlock. Avoid restarting every replica during a temporary database outage.

Reaching the startup or liveness failure threshold triggers container termination and restart according to its restart policy. Probe thresholds require workload testing.

**Sources:** `concepts/workloads/pods/pod-lifecycle.md:474–497`, `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313–340,412–422`.

## 4. Graceful termination and long requests

The grace-period countdown begins before `preStop`. For a nonzero grace period, the kubelet executes the hook before requesting container termination, normally through `SIGTERM` to process 1. A hook still running at expiry can receive a one-off two-second extension. Remaining processes ultimately receive `SIGKILL`.

Concurrently, the control plane updates Service endpoints. Terminating EndpointSlice entries can remain present with `ready: false`, excluding them from regular traffic. Their `serving` condition can support connection draining.

**Thirty seconds is the default, with no request-completion guarantee.** Implement application-level draining, stop accepting new work, finish active requests, and size `terminationGracePeriodSeconds` for measured hook execution, request completion and cleanup.

**Sources:** `reference/kubernetes-api/workload-resources/pod-v1.md:1006–1008`, `concepts/workloads/pods/pod-lifecycle.md:565–577,581–609,612–639`.

## 5. Resource requests, limits and CPU autoscaling

Set realistic CPU and memory requests for every container. The scheduler uses requests when checking node capacity. Containers can exceed requests when resources are available.

CPU limits impose a hard ceiling through throttling, potentially increasing request latency. Memory limits are enforced reactively through out-of-memory (OOM) kills, so excessive consumption may cause termination without an immediate response to crossing the limit.

CPU-utilization HPA calculates usage relative to CPU requests. If relevant requests are missing from some containers, Pod CPU utilization is undefined and HPA takes no action for that metric. A limit can become the request when no other default applies, so inspect effective resource settings.

Choose resource values through load testing and verify availability of the resource metrics API, commonly provided by Metrics Server.

**Sources:** `concepts/configuration/manage-resources-containers.md:27–66,230–239`, `tasks/run-application/horizontal-pod-autoscale.md:89–102,113–118`.

## 6. HPA behavior during initialization and missing metrics

The basic recommendation is the current replica count multiplied by current metric divided by target metric, rounded upward.

HPA initially sets aside missing metrics and relevant not-yet-ready CPU samples. It recomputes conservatively, assuming missing samples consume 100% of target during downscaling and 0% during upscaling. Not-yet-ready Pods also contribute assumed zero usage when evaluating scale-up.

These adjustments dampen scaling. A reversed direction or ratio within tolerance prevents action. Reported average utilization can still reflect the original calculation.

The default initial readiness delay is 30 seconds, and the CPU initialization period is five minutes. Downscale stabilization selects the highest recommendation within a configurable window, defaulting to five minutes. Validate these settings against slow startup and traffic bursts.

**Sources:** `tasks/run-application/horizontal-pod-autoscale.md:129–143,153–202,213–216`.

## 7. Least-privilege networking

Verify that the cluster's CNI networking implementation enforces NetworkPolicy. Creating policy objects without supporting enforcement has no effect.

Apply namespace-wide default-deny policies for ingress and egress, then add narrowly scoped permissions for:

- Authorized clients or ingress components reaching the API port.
- API Pods reaching database Pods on the database port.
- Required DNS resolution to the actual cluster resolver, typically UDP and TCP port 53.

Ingress and egress isolation operate independently. Policies are additive, so an existing broad allowance can defeat intended restrictions. Both source egress and destination ingress must permit a Pod-to-Pod connection. Reply traffic is implicitly allowed, and ingress has a documented node-traffic exception.

Test permitted and prohibited connections before production cutover.

**Sources:** `concepts/services-networking/network-policies.md:45–81,254–262`, `tasks/administer-cluster/dns-debugging-resolution.md:159–170`.

## 8. Secrets and access control

Reject base64-encoded credentials in Git. Base64 is reversible encoding and provides no confidentiality. Kubernetes Secrets are stored unencrypted in etcd by default.

Enable encryption at rest for Secrets, restrict RBAC permissions to necessary identities, and expose credentials only to containers that require them. Consider an external Secret store.

Review permissions to create Pods and Deployments as carefully as direct Secret access. A principal capable of creating workloads in a namespace can arrange to read Secrets from that namespace. Rotate credentials already exposed through repository history.

**Sources:** `concepts/configuration/secret.md:35–48,286–306,451–456,658–664`.

## 9. Persistent storage and database retention

Dynamically provisioned PersistentVolumes (PVs) inherit their StorageClass reclaim policy at creation, defaulting to `Delete`. Changing the class configuration does not retroactively change existing PVs. Inspect and individually patch existing PVs where necessary.

- **Retain** preserves the released PV and underlying data after PVC deletion, requiring manual reclamation.
- **Delete** removes both the PV and backing storage asset when supported by the volume plugin.

For a database managed through a StatefulSet, PVC retention is a separate decision. `whenDeleted` and `whenScaled` default to `Retain`. Configuring `Delete` removes affected template-created PVCs after their Pods are deleted. Verify the documented feature-gate prerequisites.

Recommend `Retain` at both layers and independently test database recovery.

**Sources:** `concepts/storage/storage-classes.md:126–135`, `concepts/storage/persistent-volumes.md:178–210`, `concepts/workloads/controllers/statefulset.md:387–420`.

## 10. Prioritized rollout and validation checklist

| Priority | Release condition |
|---|---|
| **P0 — Security and data** | Remove exposed credentials, verify encryption and RBAC, enforce network policies, inspect every database PV and PVC retention setting, and demonstrate restoration. |
| **P0 — Availability** | Correct rollout settings, establish the HPA floor, verify zone placement and spare capacity, then separately exercise node drain, node failure and zone loss. |
| **P1 — Application lifecycle** | Measure cold startup, simulate database outages, and terminate Pods under long-running requests. Verify readiness transitions, draining and successful completion. |
| **P1 — Scaling** | Load-test CPU requests and limits, observe throttling and OOM behavior, and exercise HPA with delayed readiness and missing metrics. |
| **P2 — Release** | Roll out incrementally while monitoring healthy endpoints, request errors, latency, replica availability and database integrity. Halt on unacceptable degradation. |

The documentation establishes controller behavior but cannot guarantee application startup duration, successful request draining, surviving-zone capacity, actual CNI enforcement or database recoverability. Require measured acceptance criteria for each before production approval.

**Sources:** `concepts/workloads/pods/disruptions.md:107–136`, `concepts/workloads/pods/pod-lifecycle.md:591–639`, `tasks/run-application/horizontal-pod-autoscale.md:153–216`, `concepts/services-networking/network-policies.md:45–49`, `concepts/storage/persistent-volumes.md:185–210`.