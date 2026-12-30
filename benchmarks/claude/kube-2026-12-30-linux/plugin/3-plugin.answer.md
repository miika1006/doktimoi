# Decision memo: production API on Kubernetes v1.32

**Decision: do not approve as proposed.** The rollout setting contradicts the availability target, 30 seconds is a cutoff rather than a completion guarantee, and the network and Secret defaults are unsafe.

Paths are relative to `/tmp/document-task-ag6kIe/docs`. I assume the persistent storage belongs to the database, not the API Pods. **Inference** marks my own reasoning.

## 1. Disruption budget

No, the PDB does not guarantee five available replicas.

- **Node failure:** PDBs cannot prevent involuntary disruptions, though these count against the budget (`concepts/workloads/pods/disruptions.md:26-34,129-131`). The docs say a budget does not truly guarantee the specified count (`tasks/run-application/configure-pdb.md:148-155`).
- **Node drain:** Eviction API requests respect the budget and may be rejected and retried. With six healthy Pods, one can be evicted at a time. Direct deletion bypasses PDBs (`concepts/workloads/pods/disruptions.md:62-65,107-122`).
- **Rolling update:** Unavailable Pods count against the budget, but Deployments are not limited by it (`concepts/workloads/pods/disruptions.md:133-136`). `maxUnavailable: 2` therefore permits four available Pods.

**Choose** `maxUnavailable: 0, maxSurge: 1`, which is valid because only one may be zero (`concepts/workloads/controllers/deployment.md:1189-1211`). Terminating Pods can temporarily push resource use above the surge limit (`concepts/workloads/controllers/deployment.md:327-332`), so spare capacity is a prerequisite.

**Inference:** set HPA `minReplicas` to at least 6. At five replicas, `minAvailable: 5` blocks every voluntary eviction.

## 2. Zone spreading

**Choose** `maxSkew: 1`, `topologyKey: topology.kubernetes.io/zone`, and a selector matching the API Pods. The target is 2/2/2.

- `topologyKey` names the node label whose values define domains. Under `DoNotSchedule`, `maxSkew` is the maximum permitted difference between the target domain and the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:82-93,117-122`).
- `DoNotSchedule` leaves a violating Pod unscheduled. `ScheduleAnyway` still schedules it, preferring lower skew (`concepts/scheduling-eviction/topology-spread-constraints.md:124-126`).

**Zone loss:** 2/2/2 immediately leaves about four working replicas. By default, Pods stay bound to unreachable nodes for five minutes (`concepts/scheduling-eviction/taint-and-toleration.md:274-282`).

**Inference:** if the failed zone still counts as an eligible domain with zero matching Pods, `DoNotSchedule` can leave replacements Pending. If its nodes disappear, the scheduler no longer knows the zone, and 3/3 becomes possible unless `minDomains: 3` forces the minimum to zero. The docs confirm that domains come from existing nodes and that balance is not maintained after Pod removal (`concepts/scheduling-eviction/topology-spread-constraints.md:109-115,606-623`).

I recommend `ScheduleAnyway` if recovery matters more than strict balance. Neither mode supplies capacity.

## 3. Probes

- **Startup:** use the liveness endpoint, with `failureThreshold × periodSeconds` covering worst-case startup (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-320`). Readiness and liveness begin only after it succeeds (`:31-35`, same file).
- **Readiness:** failure removes the Pod from matching Service endpoints (`concepts/workloads/pods/pod-lifecycle.md:485-490`). The container keeps running (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:419-422`).
- **Liveness:** reaching the failure threshold triggers a container restart, as does startup failure (`:412-418`, same file). It should detect only unrecoverable failure; poor probes can cause cascading failures (`:37-48`, same file).

**Inference:** do not make liveness depend on the database, or a database outage could restart every API replica.

## 4. Termination

1. Deletion records the grace period, 30 seconds by default.
2. The kubelet runs `preStop`, then the runtime sends TERM. If the hook is still running at expiry, a one-off two-second extension is requested (`concepts/workloads/pods/pod-lifecycle.md:559-611`).
3. The clock starts **before** `preStop`, so the hook consumes request-draining time (`reference/kubernetes-api/workload-resources/pod-v1.md:1008`).
4. In parallel, the control plane updates endpoints. Terminating endpoints are not immediately removed, but have `ready: false`; `serving` exposes actual readiness for draining.
5. At expiry, remaining processes receive SIGKILL (`concepts/workloads/pods/pod-lifecycle.md:612-650`).

**No, 30 seconds does not guarantee that requests finish.** **Inference:** set the grace period above `preStop` time + longest supported request + margin, and have the application stop accepting work and drain on SIGTERM. Even then, node-pressure eviction does not respect the Pod's grace period (`concepts/scheduling-eviction/node-pressure-eviction.md:32-36`).

## 5. Resources

- **CPU request:** the denominator for HPA utilization. If any container lacks one, that Pod's CPU utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-103`). If only a limit is set and no admission default applies, Kubernetes copies the limit into the request (`concepts/configuration/manage-resources-containers.md:63-67`).
- **CPU limit:** a hard ceiling enforced by throttling, not killing.
- **Memory limit:** enforced reactively by OOM kills. A container over its limit may be killed, but not necessarily immediately (`concepts/configuration/manage-resources-containers.md:36-53`).

**Choose** explicit CPU and memory requests for every container, including sidecars. Set a memory limit from load tests. CPU limits need testing because throttling can affect autoscaling (`concepts/security/security-checklist.md:142-148`).

## 6. HPA behavior

The base calculation is `ceil(currentReplicas × currentMetric / desiredMetric)`, with no action within a default 0.1 tolerance (`tasks/run-application/horizontal-pod-autoscale.md:131-147`).

- **Missing metrics:** assumed to be 100% of the target for scale-down and 0% for scale-up.
- **Not-yet-ready Pods:** set aside initially for CPU, then counted as 0% when scaling up. If the recalculated ratio reverses direction or falls within tolerance, nothing happens (`tasks/run-application/horizontal-pod-autoscale.md:153-197`).
- **Downscale stabilization:** the highest recommendation from the previous five minutes wins (`tasks/run-application/horizontal-pod-autoscale.md:213-218`).

Results also differ from the raw ratio because of replica bounds and rate policies. By default, scale-up adds at most the greater of four Pods or 100% per 15 seconds (`tasks/run-application/horizontal-pod-autoscale.md:461-486`).

**Prerequisites:** a resource metrics API, usually Metrics Server, installed separately (`tasks/run-application/horizontal-pod-autoscale.md:113-118`). Remove `spec.replicas` from the manifest using the documented migration, since careless removal can drop the Deployment to one Pod (`tasks/run-application/horizontal-pod-autoscale.md:564-599`).

## 7. Least-privilege networking

Ingress and egress isolation are independent. Policies are additive, so there is no overriding deny. A Pod-to-Pod connection needs permission from both source egress and destination ingress (`concepts/services-networking/network-policies.md:51-81`).

**Choose:**

1. Default-deny ingress and egress (`concepts/services-networking/network-policies.md:254-262`).
2. API ingress only from approved callers on the serving port.
3. API egress to the database port, **and** matching database ingress from the API.
4. DNS egress. The docs recommend pairing default deny with a DNS allowance (`concepts/security/multi-tenancy.md:215-220`). Cluster DNS is shown on UDP and TCP 53 (`tasks/administer-cluster/dns-debugging-resolution.md:160-173`). Specify UDP explicitly, because the protocol defaults to TCP (`reference/kubernetes-api/policy-resources/network-policy-v1.md:207-209`).

Database replication and other dependencies need their own rules.

**Prerequisite:** without a supporting network plugin, policies have no effect (`concepts/services-networking/network-policies.md:45-49`). Whether changes affect existing connections is implementation-defined (`concepts/services-networking/network-policies.md:464-472`).

## 8. Secrets

**No, base64 is not sufficient.** The docs describe a base64 credential as "obscured but not secret" (`concepts/configuration/secret.md:305-307`). **Inference:** treat credentials already in Git as exposed. Rotate them and remove them from the repository.

- **Encryption at rest:** Secrets are unencrypted in etcd by default (`concepts/configuration/secret.md:37-42`). Enable a non-`identity` provider, then rewrite existing Secrets so they are encrypted too (`tasks/administer-cluster/encrypt-data.md:58-73,590-608`). A locally stored key does not protect against control-plane host compromise; with KMS, an attacker must compromise both etcd and the KMS (`tasks/administer-cluster/encrypt-data.md:317-320,333-335`). None of this protects Git copies or authorized API reads.
- **RBAC:** grant minimal, namespace-scoped permissions (`concepts/security/rbac-good-practices.md:25-34`). `list` and `watch` reveal Secret contents, just as `get` does (`:93-98`, same file).
- **Pod creation:** anyone who can create Pods, or Deployments, can read any Secret in that namespace (`concepts/configuration/secret.md:39-42`). They can also gain the API access of its service accounts (`concepts/security/rbac-good-practices.md:100-108`). Restrict workload creation and separate trust levels by namespace.

## 9. Storage

**StorageClass change:** do not expect it to alter existing PVs. Dynamically provisioned PVs inherit the class policy, defaulting to `Delete`; otherwise the PV itself "must be edited or patched" (`concepts/storage/persistent-volumes.md:203-210`). Non-retroactivity is an **inference** from that text; I found no explicit statement. Patch and verify each existing PV.

| Policy | After PVC deletion |
|---|---|
| `Retain` | PV becomes "released" and data remains; manual reclamation is required |
| `Delete` | PV and external storage asset are removed, where the plugin supports it |

Source: `concepts/storage/persistent-volumes.md:185-210`.

**StatefulSet deletion or scale-down** does not delete volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). PVCs are removed only if `whenDeleted` or `whenScaled` is `Delete`; the PV's reclaim policy then applies (`concepts/workloads/controllers/statefulset.md:387-443`).

**Choose** `Retain` for database PVs and both StatefulSet policies. For zonal storage, use `WaitForFirstConsumer` so provisioning follows Pod scheduling, if the CSI driver supports it (`concepts/storage/storage-classes.md:173-195`). `Retain` is not a backup.

## 10. Prioritized rollout and validation

**P0: before production**
1. Rotate credentials and remove them from Git; enable encryption, rewrite Secrets, and tighten RBAC and workload creation.
2. Patch database PVs to `Retain`; complete a backup and restore test.
3. Set `maxUnavailable: 0, maxSurge: 1`; confirm surge capacity.
4. Set probes and the grace period from measured startup and request durations.

**P1: before enabling autoscaling and policy enforcement**

5. Set requests on every container, verify metrics, then enable HPA with a minimum of at least 6.
6. Apply zone spreading and check actual placement.
7. Confirm CNI enforcement in staging. Add allow rules before default deny, then test permitted and forbidden paths.

**P2: failure tests under load**

8. Run a rollout, a node drain, abrupt node loss, and simulated zone loss. Record availability, errors, and Pending Pods.
9. Terminate Pods during the longest requests.
10. Test HPA with slow-starting Pods and missing metrics.

**Not established by these documents:**

- Whether four Pods, or two surviving zones, can carry peak load.
- Whether the application drains correctly and its longest requests fit the grace period.
- Whether the load balancer and clients handle terminating endpoints and retries safely.
- Whether the database tolerates failover and the connection growth caused by scaling.
- Whether the chosen CNI and CSI drivers behave as required.
- Whether backups can be restored within recovery targets.

**Approval condition:** complete P0 and P1, then pass the P2 tests against agreed service objectives.