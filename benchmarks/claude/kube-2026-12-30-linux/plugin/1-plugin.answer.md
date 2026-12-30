# Decision memo: production API design (Kubernetes v1.32)

**Decision: do not approve as proposed.** The rollout setting conflicts with the availability target, and 30 seconds is not a guaranteed drain time. Networking and Secret handling need replacing, and storage deletion behaviour must be made explicit.

Paths are relative to `/tmp/document-task-Stm1ym/docs/`. "Inference" marks my reasoning, not a documented statement.

## 1. Disruption budget

**No, five replicas are not guaranteed.**

- **Node failure:** A PDB cannot prevent involuntary disruptions, though they count against the budget. [`concepts/workloads/pods/disruptions.md:130-131`; `tasks/run-application/configure-pdb.md:148-155`]
- **Node drain:** `minAvailable: 5` permits an eviction only if five healthy Pods remain. This protects only tools using the Eviction API; direct deletion bypasses it. [`tasks/run-application/configure-pdb.md:131-132`; `concepts/workloads/pods/disruptions.md:61-65,107-116`]
- **Rolling update:** Deployments are not limited by PDBs. `maxUnavailable: 2` therefore permits four available Pods. [`concepts/workloads/pods/disruptions.md:133-136`; `concepts/workloads/controllers/deployment.md:1191-1199`]

**Choice:** use `maxUnavailable: 0` and `maxSurge: 1`.
**Prerequisite:** spare capacity. Terminating Pods can push consumption above `replicas + maxSurge`. [`concepts/workloads/controllers/deployment.md:327-332`]

Keep HPA `minReplicas` at six or more. At five replicas, this PDB allows no evictions and drains cannot complete. [`tasks/run-application/configure-pdb.md:157-161`]

## 2. Zone spreading

**Choice:** `maxSkew: 1`, `topologyKey: topology.kubernetes.io/zone`, targeting 2/2/2.

- `topologyKey` names the node label defining each domain. With `DoNotSchedule`, `maxSkew` caps the difference between the target domain and the global minimum. [`concepts/scheduling-eviction/topology-spread-constraints.md:82-93,117-122`]
- `DoNotSchedule` leaves violating Pods unscheduled. `ScheduleAnyway` only prefers lower skew. [`concepts/scheduling-eviction/topology-spread-constraints.md:124-126`]
- Add `matchLabelKeys: [pod-template-hash]` to calculate spread per revision. [`concepts/scheduling-eviction/topology-spread-constraints.md:134-148`]

**Zone loss (inference):** 2/2/2 becomes four Pods, below the PDB floor.

- Eviction from unreachable nodes starts after five minutes by default. [`concepts/architecture/nodes.md:221-225`]
- Tainted nodes count as eligible domains by default. If the failed zone counts as zero, `DoNotSchedule` may leave replacements Pending. [`concepts/scheduling-eviction/topology-spread-constraints.md:86-91,179-185`]
- `minDomains: 3` can have the same effect once the zone's nodes disappear. [`concepts/scheduling-eviction/topology-spread-constraints.md:109-111`]

Use `DoNotSchedule` if four Pods can carry peak load. Otherwise add replicas, or choose `ScheduleAnyway` and accept weaker placement. Balance is not maintained after Pods are removed. [`concepts/scheduling-eviction/topology-spread-constraints.md:607-611`]

## 3. Probes

- **Startup:** set `failureThreshold × periodSeconds` above worst-case startup; 30 × 10 allows 300 seconds. Readiness and liveness begin only after it succeeds. If it never succeeds, the container is killed and follows its restart policy. [`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35,313-318,342-347`]
- **Readiness:** failure removes the Pod from Service endpoints, but the container keeps running. [`concepts/workloads/pods/pod-lifecycle.md:485-490`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:419-422`]
- **Liveness:** reaching `failureThreshold` triggers a restart. A common pattern uses the same low-cost endpoint as readiness with a higher threshold. [`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:19-21,412-418`]

**Choice (inference):** exclude database health from liveness, so a database outage does not restart every replica. The docs warn that incorrect liveness probes can cause cascading failures. [`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:43-48`]

## 4. Termination

1. Deletion starts the grace period. The countdown begins **before** `preStop` runs. [`reference/kubernetes-api/workload-resources/pod-v1.md:1008`]
2. `preStop` runs, then TERM is sent. A hook still running at expiry gets one two-second extension. [`concepts/workloads/pods/pod-lifecycle.md:591-604`]
3. In parallel, the control plane updates endpoints. Terminating endpoints report `ready: false`; `serving` exposes actual readiness for draining. [`concepts/workloads/pods/pod-lifecycle.md:612-632`]
4. At expiry, remaining processes receive SIGKILL. [`concepts/workloads/pods/pod-lifecycle.md:636-640`]

**Thirty seconds does not guarantee completion.** It is a shared budget, not a drain promise. Hard node-pressure eviction uses zero seconds. [`concepts/scheduling-eviction/node-pressure-eviction.md:32-36`]

**Choice:** set the grace period above `preStop` time + longest supported request + margin. The application must handle TERM, stop accepting work and finish open requests.

## 5. Resources

- **CPU request:** typically a weighting under contention. **CPU limit:** a hard ceiling enforced by throttling; runtimes do not terminate containers for excessive CPU use. [`concepts/configuration/manage-resources-containers.md:43-46,252-257,275-276`]
- **Memory limit:** enforced reactively by OOM kills, so an over-limit container may not die immediately. [`concepts/configuration/manage-resources-containers.md:48-53`]
- **Missing CPU request:** if some of a Pod's containers lack one, its utilization is undefined and the HPA takes no action for that metric. [`tasks/run-application/horizontal-pod-autoscale.md:99-102`]

**Choice:** set CPU requests on every container, including sidecars, using load-test data. Apply CPU limits cautiously, because throttling can affect autoscaling. [`concepts/security/security-checklist.md:142-148`]

## 6. HPA behaviour

**Prerequisite:** a resource metrics API, usually Metrics Server, which is launched separately. [`tasks/run-application/horizontal-pod-autoscale.md:113-118`]

- **Missing metrics:** assumed to be 100% of target for scale-down and 0% for scale-up. **Not-yet-ready Pods:** assumed to be 0% when scaling up. [`tasks/run-application/horizontal-pod-autoscale.md:184-191`]
- **Slow startup:** readiness handling uses a 30-second initial delay and a five-minute CPU initialization period by default. Compare both with actual startup time. [`tasks/run-application/horizontal-pod-autoscale.md:164-179`]
- **Downscale:** the controller uses the highest recommendation from the past 300 seconds. [`tasks/run-application/horizontal-pod-autoscale.md:213-218,480-483`]
- **Difference from the raw ratio:** causes include the 0.1 default tolerance, the adjustments above, multiple metrics, stabilization and rate policies. Status reports the original, unadjusted utilization. [`tasks/run-application/horizontal-pod-autoscale.md:144-147,193-218,480-486`]

Remove `spec.replicas` from the manifest using the documented migration; careless removal can temporarily reduce the Deployment to one Pod. [`tasks/run-application/horizontal-pod-autoscale.md:564-592`]

## 7. Network policy

**Prerequisite:** a network plugin that enforces NetworkPolicy. Without one, policies have no effect. [`concepts/services-networking/network-policies.md:47-49`]

- Pods are non-isolated by default. Ingress and egress isolation are independent, and applicable policies combine as a union. [`concepts/services-networking/network-policies.md:53-77`]
- Both source egress and destination ingress must allow a connection. [`concepts/services-networking/network-policies.md:79-81`]

**Choice:** apply default-deny in both directions, then allow: [`concepts/services-networking/network-policies.md:256-262`]

1. Approved clients → API port.
2. API egress → database port, plus matching database ingress.
3. API egress → cluster DNS on UDP **and** TCP 53. An unspecified protocol defaults to TCP. [`tasks/administer-cluster/dns-debugging-resolution.md:158-170`; `reference/kubernetes-api/policy-resources/network-policy-v1.md:207-209`]

The DNS rule is an inference from default-deny egress. If DNS Pods are ingress-isolated, they need a matching rule too.

**Limits:** traffic to and from the Pod's own node is always allowed. Address rewriting may make `ipBlock` behaviour vary, and new Pods may briefly start unprotected. [`concepts/services-networking/network-policies.md:35-36,196-199,362-366`]

## 8. Secrets

**Base64 is not sufficient.** The docs describe a base64 credential as "obscured but not secret", and Secrets are stored unencrypted in etcd by default. [`concepts/configuration/secret.md:36-40,306-307`]

**Choice (inference):** remove Secrets from Git and rotate every committed credential. Encryption at rest does not protect Git copies. The docs suggest considering external Secret stores. [`concepts/configuration/secret.md:42-48`]

- **Encryption at rest:** the first configured provider encrypts writes, and `identity` provides no confidentiality. Rewrite existing Secrets after enabling encryption, and restrict access to the key file. [`tasks/administer-cluster/encrypt-data.md:151-154,310-311,417-422,592-609`]
- **RBAC:** restrict `get`, `list` and `watch`; all three can reveal contents. [`concepts/security/rbac-good-practices.md:95-98`]
- **Pod creation:** creating Pods or Deployments implicitly grants access to the namespace's Secrets and service-account permissions. Separate trust levels by namespace. [`concepts/security/rbac-good-practices.md:102-107,116-120`]

## 9. Storage

**Changing the class does not retroactively protect existing PVs (inference).** Dynamically provisioned PVs inherit the policy, and the docs say to edit or patch the PV if it is wrong. They do not explicitly describe editing `reclaimPolicy` on an existing class. [`concepts/storage/storage-classes.md:34-36,128-132`; `concepts/storage/persistent-volumes.md:203-210`]

| Policy | After PVC deletion |
|---|---|
| `Retain` | PV becomes "released"; data remains and needs manual reclamation |
| `Delete` (class default) | PV and backing asset are removed, where the plugin supports it |

[`concepts/storage/persistent-volumes.md:187-210`]

**PVC deletion** triggers the reclaim policy. **StatefulSet deletion or scale-down** retains PVCs by default. `whenDeleted: Delete` or `whenScaled: Delete` changes that and can lead to volume deletion; the field requires the `StatefulSetAutoDeletePVC` feature gate. [`concepts/workloads/controllers/statefulset.md:52-54,391-423,438-445`]

**Choice:** set database PVs to `Retain`, keep both StatefulSet policies at `Retain`, and use `WaitForFirstConsumer` for zonal storage if the driver supports it. [`concepts/storage/storage-classes.md:178-195`]

## 10. Rollout and validation

**P0: before production**
1. Remove and rotate Git Secrets; enable encryption, rewrite existing Secrets and tighten RBAC.
2. Patch database PVs to `Retain`; complete a backup and restore test.
3. Set `maxUnavailable: 0`, `maxSurge: 1` and HPA `minReplicas ≥ 6`.
4. Add probes, CPU requests on all containers and a measured grace period.

**P1: in staging**

5. Confirm CNI enforcement; add allow rules, then default-deny. Test DNS, database and denied paths.
6. Apply zone spreading and verify placement.
7. Under load, test a rollout, node drain, abrupt node loss and zone loss separately.
8. Test HPA with slow-starting Pods and missing metrics.

**P2: production**

9. Release gradually; monitor availability, Pending Pods, throttling, OOM kills, restarts and dropped requests.

**Not guaranteed by these documents:**
- Four or five Pods can carry peak load.
- Requests finish within any chosen grace period, or clients and load balancers drain correctly.
- Surge or replacement capacity exists, especially during zone loss.
- The database tolerates failover or the connections added by scaling and surge.
- The installed CNI and storage driver behave as required.
- Retained volumes are recoverable; `Retain` is not a backup.

**Approval condition:** all P0 items complete and all P1 tests passed.