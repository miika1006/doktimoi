# Decision memo: production API design review (Kubernetes v1.32)

**Decision: do not approve as proposed.** The main blockers are the rollout setting, default-allow networking, Secrets in Git, and an unproven 30-second drain. Paths are relative to `docs/`.

**Labels:**
- **Documented:** stated behaviour
- **Choice:** our recommendation
- **Prerequisite:** must be true first
- **Not established:** the docs do not settle it

## 1. Disruption budget

No. A PodDisruptionBudget (PDB) does not guarantee five available replicas.

- **Node failure (Documented):** PDBs cannot prevent involuntary disruptions, though these count against the budget. `concepts/workloads/pods/disruptions.md:130-131`, `tasks/run-application/configure-pdb.md:149-154`
- **Node drain (Documented):** evictions proceed only if five healthy Pods remain. This holds only for tools using the Eviction API; direct deletion bypasses it. `tasks/run-application/configure-pdb.md:131-132`, `concepts/workloads/pods/disruptions.md:62-65,107-116`
- **Rolling update (Documented):** Deployments are not limited by PDBs. With `maxUnavailable: 2`, availability may fall to four. `concepts/workloads/pods/disruptions.md:133-136`, `concepts/workloads/controllers/deployment.md:1191-1199`

**Choice:**
- Use `maxUnavailable: 0`, `maxSurge: 1` and a non-zero `minReadySeconds`. `concepts/workloads/controllers/deployment.md:1203-1206,1325-1327`
- Replace `minAvailable: 5` with PDB `maxUnavailable: 1`, which tracks replica changes. If the autoscaler reached five replicas, `minAvailable: 5` would block every drain. `tasks/run-application/configure-pdb.md:157-160,174-176`

**Prerequisite:** spare capacity. Terminating Pods can push usage above replicas plus surge. `concepts/workloads/controllers/deployment.md:327-332`

## 2. Zone spreading

**Choice:** target 2/2/2 with `maxSkew: 1`, `topologyKey: topology.kubernetes.io/zone`, a selector matching the Pod labels, and `matchLabelKeys: [pod-template-hash]`, so each revision spreads separately.

**Documented:**
- `topologyKey` names the node label that defines a domain. Under `DoNotSchedule`, `maxSkew` caps the difference between the target domain and the global minimum. `concepts/scheduling-eviction/topology-spread-constraints.md:82-93,117-122,134-148`
- `DoNotSchedule` leaves violating Pods pending. `ScheduleAnyway` only prefers lower skew. `concepts/scheduling-eviction/topology-spread-constraints.md:124-126,292-295,350-354`
- Constraints are not maintained when Pods are removed. `concepts/scheduling-eviction/topology-spread-constraints.md:607-611`

**Zone loss:** four Pods remain. By default, Pods stay bound for five minutes after a node becomes unreachable. `concepts/scheduling-eviction/taint-and-toleration.md:274-282`

Replacement under `DoNotSchedule` depends on whether the failed zone still counts:
- By default, node taints are ignored, so its nodes can remain eligible and hold the minimum at zero, leaving replacements pending.
- `nodeTaintsPolicy: Honor` excludes nodes with untolerated taints.
- `minDomains: 3` would force the minimum to zero once only two domains are eligible.

`concepts/scheduling-eviction/topology-spread-constraints.md:107-115,179-185`

**Choice:** use `DoNotSchedule` with `nodeTaintsPolicy: Honor` and no `minDomains`. Use `ScheduleAnyway` if recovery matters more than balance. Size two zones for full load.

## 3. Probes

**Documented:**
- **Startup:** liveness and readiness probes do not begin until it succeeds. Exhausting its threshold kills the container, which then follows `restartPolicy`.
- **Readiness:** failure removes the Pod from Service endpoints but leaves the container running.
- **Liveness:** reaching `failureThreshold` triggers a container restart.

`concepts/workloads/pods/pod-lifecycle.md:479-497`, `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35,412-422`

**Choice:**
- Set startup `failureThreshold × periodSeconds` above worst-case startup; 30 × 10 allows 300 seconds. `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`
- Keep liveness local to the process, because poor liveness probes can cause cascading failures. `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:37-48`
- Readiness may check required backends. `concepts/workloads/pods/pod-lifecycle.md:524-528` My inference: a database outage could then make all six replicas unready together.

## 4. Termination

**Documented order:**
1. Deletion records the grace period, and the countdown starts **before** `preStop`. `reference/kubernetes-api/workload-resources/pod-v1.md:1008`
2. `preStop` runs, then the runtime sends TERM. A hook still running at expiry gets a one-off two-second extension.
3. Concurrently, the control plane updates EndpointSlices. Terminating endpoints report `ready: false`, while `serving` shows actual readiness.
4. At expiry, remaining processes receive SIGKILL.

`concepts/workloads/pods/pod-lifecycle.md:584-645`, `concepts/services-networking/endpoint-slices.md:93-106`

An exception is `publishNotReadyAddresses: true`, which keeps `ready` true.

**Thirty seconds is not guaranteed to finish requests.** It is a deadline shared by the hook and application shutdown. **Choice:** set it above `preStop` time + longest permitted request + margin. **Not established:** how quickly every load balancer stops sending traffic, or whether the application drains on TERM.

## 5. CPU and memory

**Documented:**
- **CPU request:** used for scheduling, and typically as a weight under contention.
- **CPU limit:** enforced by throttling; runtimes do not kill containers for CPU use.
- **Memory limit:** enforced reactively by OOM kills, so an overrun may not be killed immediately.

`concepts/configuration/manage-resources-containers.md:43-53,232-241,252-265,275-276`

If any container lacks a CPU request, Pod utilization is undefined and the HorizontalPodAutoscaler (HPA) takes no action for that metric. `tasks/run-application/horizontal-pod-autoscale.md:99-102` However, a limit without a request is copied as the request, unless admission has already set a default. `concepts/configuration/manage-resources-containers.md:63-67`

**Choice:** set CPU requests on every container, including sidecars. Load-test before adding CPU limits, since throttling could lengthen startup and drain.

## 6. Autoscaling

**Documented:**
- **Missing metrics:** those Pods are assumed to use 100% of target when scaling down and 0% when scaling up.
- **Not-yet-ready Pods:** set aside for CPU, then counted at 0% on scale-up.
- **No action:** if the recalculated ratio reverses direction or falls within tolerance (default 0.1).
- **Downscale:** uses the highest recommendation from the last five minutes by default.

`tasks/run-application/horizontal-pod-autoscale.md:145-147,160-165,183-197,213-218`

*Example:* the target is 60%. Four ready Pods average 90% and two are starting. The raw ratio suggests nine replicas, but counting the two at 0% gives 60%, so nothing changes. Status still reports the original average. `tasks/run-application/horizontal-pod-autoscale.md:199-202`

Scaling policies and replica bounds also cause differences. `tasks/run-application/horizontal-pod-autoscale.md:345-348,455-486`

**Prerequisite:** a working `metrics.k8s.io` API, usually Metrics Server. `tasks/run-application/horizontal-pod-autoscale.md:352-361`

**Choice:** set `minReplicas: 6`, and remove `spec.replicas` from the manifest using the documented migration. `tasks/run-application/horizontal-pod-autoscale.md:564-589`

## 7. Networking

**Documented:**
- Pods are non-isolated in each direction until a policy selects them for that direction. Policies are additive, so a leftover allow-all defeats restrictions.
- Source egress **and** destination ingress must both allow a connection. Reply traffic is implicit.

`concepts/services-networking/network-policies.md:59-81,231-232`

**Choice:** apply default-deny for both directions, then allow:
- approved clients → API port
- API → database port, with matching database ingress if it runs in-cluster
- API → cluster DNS; the documented Service uses 53/UDP and 53/TCP

`concepts/services-networking/network-policies.md:254-262`, `concepts/security/multi-tenancy.md:217-220`, `tasks/administer-cluster/dns-debugging-resolution.md:166-168`

**Prerequisite:** a network plugin that enforces NetworkPolicy; otherwise the objects have no effect. `concepts/services-networking/network-policies.md:47-49` **Not established:** the effect on existing connections, which is implementation-defined. `concepts/services-networking/network-policies.md:466-472`

## 8. Secrets

Base64 is not sufficient. The docs call a base64 credential "obscured but not secret". `concepts/configuration/secret.md:305-307` They do not discuss Git directly; my inference is that repository readers can decode the values.

**Documented:**
- Secrets are unencrypted in etcd by default. `concepts/configuration/secret.md:35-48`
- Encryption at rest needs a non-`identity` first provider. Existing Secrets must be rewritten. `tasks/administer-cluster/encrypt-data.md:58-73,592-607`
- API reads still return decrypted data, so RBAC remains essential. `list` and `watch` expose contents as `get` does. `tasks/administer-cluster/encrypt-data.md:579-585`, `concepts/security/rbac-good-practices.md:95-98`
- Anyone who can create Pods, or Deployments, in a namespace can read its Secrets and use its service accounts' API access. `concepts/configuration/secret.md:38-40`, `concepts/security/rbac-good-practices.md:102-108`

**Choice:** rotate every committed credential, remove it from Git, consider an external store, and isolate the namespace.

## 9. Storage

Changing a StorageClass should not alter existing PersistentVolumes (PVs). This is an inference: dynamic PVs inherit the policy when created, and the docs say to edit or patch the PV if it is wrong. `concepts/storage/persistent-volumes.md:205-210`, `concepts/storage/storage-classes.md:126-135` **Not established:** whether `reclaimPolicy` can be edited on an existing class.

**Documented:**

| Event | Result |
|---|---|
| PVC deleted, `Retain` | PV and data remain; manual reclamation |
| PVC deleted, `Delete` | PV and backing storage removed, where the plugin supports it |
| StatefulSet deleted or scaled down | PVCs retained by default |
| Same, with `whenDeleted`/`whenScaled: Delete` | Affected PVCs deleted; the PV policy then applies |

`concepts/storage/persistent-volumes.md:187-207`, `concepts/workloads/controllers/statefulset.md:52-54,391-423,438-445`

**Choice:** patch database PVs to `Retain` and keep both StatefulSet policies at `Retain`. Consider `WaitForFirstConsumer` for zonal storage. `concepts/storage/storage-classes.md:177-191` Retention is not a backup.

## 10. Prioritized checklist

1. **Before launch, security:** rotate Secrets, verify etcd encryption, and audit Secret and workload-creation RBAC.
2. **Before launch, data:** inspect each PV's actual reclaim policy and test a restore.
3. **Workload:** set requests, probes, grace period, spread, and the 0/1 rollout.
4. **Scaling:** confirm metrics, `minReplicas: 6`, and PDB `ALLOWED DISRUPTIONS` of 1.
5. **Network:** stage the policies; test allowed and denied paths, including DNS.
6. **Failure tests under load:** roll out, drain a node, then simulate node and zone loss.
7. **Gate:** proceed only if request errors, latency and capacity meet agreed targets.

**Limits still needing validation:**
- the application drains its longest requests on TERM
- worst-case startup fits the probe budget
- two zones can carry full load
- the network plugin enforces policy, and load balancers drain promptly
- the database tolerates failover and the scaled-out connection count
- the storage driver honours reclaim and zone behaviour, and backups restore