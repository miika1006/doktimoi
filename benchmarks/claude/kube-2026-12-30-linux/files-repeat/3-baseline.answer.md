# Decision memo: production API design (Kubernetes v1.32 docs)

**Decision: do not approve as proposed.** The blockers are:
- `maxUnavailable: 2` contradicts the five-replica goal.
- Six replicas cannot keep five available after losing a zone.
- 30 seconds is unproven for long requests.
- Networking is open.
- Secrets in Git are effectively plaintext.

Paths are relative to `/tmp/document-task-ZgeCIo/docs/`. **[G]** = documented behavior, **[C]** = configuration choice, **[P]** = prerequisite, **[N]** = not established by the docs, including my inferences.

## 1. PodDisruptionBudget (PDB)

No, the PDB does not guarantee five available replicas in all three cases.

- **Node failure:** not protected. PDBs cannot prevent involuntary disruptions, though these count against the budget [G]. (`concepts/workloads/pods/disruptions.md:130-131`; `tasks/run-application/configure-pdb.md:148-155`)
- **Drain:** evictions are allowed only if five healthy pods remain, so six healthy replicas permit one at a time [G]. The tooling must use the Eviction API, because direct deletion bypasses PDBs [P]. (`concepts/workloads/pods/disruptions.md:62-65,107-116`; `tasks/run-application/configure-pdb.md:131-132`)
- **Rolling update:** Deployments are not limited by PDBs [G]. `maxUnavailable: 2` permits four available. (`concepts/workloads/pods/disruptions.md:133-136`; `concepts/workloads/controllers/deployment.md:1191-1199`)

**Recommendation [C]:** use `maxUnavailable: 0`, `maxSurge: 1`, a tested `minReadySeconds`, and a `progressDeadlineSeconds` longer than startup. Spare capacity is required, and terminating pods can push usage above the surge limit. (`concepts/workloads/controllers/deployment.md:327-332,1203-1211,1314-1328`)

Keep the autoscaler minimum above five: a `minAvailable` equal to the replica count blocks drains. (`tasks/run-application/configure-pdb.md:157-161`)

## 2. Zone spreading

Use `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, and a selector matching the pod labels, targeting 2/2/2 [C]. Nodes need consistent zone labels [P]. (`concepts/scheduling-eviction/topology-spread-constraints.md:117-132,206-211,256-260`)

- **`maxSkew`:** with `DoNotSchedule`, this is the maximum permitted difference between a zone's matching pods and the global minimum.
- **`DoNotSchedule`:** leaves violating pods pending.
- **`ScheduleAnyway`:** only prefers lower skew. (`concepts/scheduling-eviction/topology-spread-constraints.md:82-93,124-126,292-295`)

**Zone loss:** 2/2/2 drops to four. Pods stay bound to failed nodes for five minutes by default, and replacements then need capacity and startup time. (`concepts/scheduling-eviction/taint-and-toleration.md:274-282`)

By default, taints are ignored in skew calculations. I infer that a failed zone whose nodes still exist can therefore hold the minimum down and leave `DoNotSchedule` replacements pending [N]. `nodeTaintsPolicy: Honor` excludes untolerated tainted nodes. (`concepts/scheduling-eviction/topology-spread-constraints.md:179-185`)

**Choice:** use `DoNotSchedule` with `Honor` if balance matters most, or `ScheduleAnyway` if recovery does. By arithmetic, keeping five through a zone loss needs at least eight replicas spread 3/3/2. Balance is not maintained after pods are removed. (`concepts/scheduling-eviction/topology-spread-constraints.md:607-611`)

## 3. Probes

- **Startup:** set `failureThreshold × periodSeconds` above worst-case startup. Liveness and readiness begin only after it succeeds. Exhausting the threshold kills the container, subject to `restartPolicy` [G]. (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35,313-347`)
- **Readiness:** failure marks the pod unready and removes it from Service endpoints, but the container keeps running [G]. It may check required backends. (`concepts/workloads/pods/pod-lifecycle.md:485-490,524-528`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:419-422`)
- **Liveness:** reaching `failureThreshold` triggers a restart. Test only for unrecoverable failure, since poor probes can cause cascading failures. Do not include the database [C]. (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:37-48,412-418`)

## 4. Termination

1. Deletion records the grace period, and the clock starts **before** `preStop` runs.
2. `preStop` runs, then the runtime sends TERM (or the image's `STOPSIGNAL`).
3. Concurrently, the control plane updates endpoints. Terminating endpoints are not removed immediately, but their `ready` is false; `serving` exposes actual readiness.
4. At expiry, remaining processes receive SIGKILL. A `preStop` still running gets a one-off two-second extension.

(`concepts/workloads/pods/pod-lifecycle.md:572-577,584-645`; `reference/kubernetes-api/workload-resources/pod-v1.md:1008`; `concepts/services-networking/endpoint-slices.md:93-115`)

**30 seconds is a deadline, not a completion guarantee.** Set the grace period above `preStop` time plus the longest accepted request plus margin [C]. The application must stop accepting work and drain on TERM. The docs do not establish that it does, or how quickly every load balancer reacts [N].

## 5. Resources

- **CPU request:** used for scheduling, and typically a weighting under contention.
- **CPU limit:** a hard ceiling enforced by throttling; runtimes do not kill containers for excessive CPU use.
- **Memory limit:** enforced reactively by out-of-memory (OOM) kills, so a container may briefly exceed it.

(`concepts/configuration/manage-resources-containers.md:43-53,232-241,252-276`)

If any container lacks a CPU request, the pod's CPU utilization is undefined and the HorizontalPodAutoscaler (HPA) takes no action for that metric [G]. (`tasks/run-application/horizontal-pod-autoscale.md:99-102`) One exception is that a limit without a request is copied as the request, unless admission supplied a default. (`concepts/configuration/manage-resources-containers.md:63-67`)

Set CPU requests on every container, including sidecars [C].

## 6. HPA behavior

The base formula is `ceil(current replicas × current metric / target metric)`. (`tasks/run-application/horizontal-pod-autoscale.md:131-147`) The result can differ because:

- **Missing metrics** are treated as 100% of target when scaling down and 0% when scaling up.
- **Not-yet-ready pods** are set aside, then counted as 0% for scale-up.
- **No action** follows if the recalculated ratio reverses direction or falls within tolerance (0.1 by default). (`tasks/run-application/horizontal-pod-autoscale.md:160-197`)
- **Downscaling** uses the highest recommendation from the past **five minutes** by default. (`tasks/run-application/horizontal-pod-autoscale.md:213-218`)
- **Rate policies** limit scale-up by default to the greater of four pods or 100% per 15 seconds. Configured maximums also apply. (`tasks/run-application/horizontal-pod-autoscale.md:346-348,461-486`)

The resource metrics API must be available [P]. (`tasks/run-application/horizontal-pod-autoscale.md:352-361`) Remove `spec.replicas` from the manifest using the documented migration; otherwise applying it resets scale, and careless removal can drop the Deployment to one pod. (`tasks/run-application/horizontal-pod-autoscale.md:564-589`)

## 7. Network policy

Start with default-deny ingress and egress, then allow [C]:
- approved clients to the API port;
- API egress to the database port, **and** database ingress from the API;
- API egress to cluster DNS, typically UDP and TCP 53.

Ingress and egress isolation are independent. Policies are additive, so a broad allow cannot be overridden by a narrower policy. Both the source's egress and the destination's ingress must permit a pod-to-pod connection. (`concepts/services-networking/network-policies.md:53-81,224-262`; `concepts/security/multi-tenancy.md:215-220`; `tasks/administer-cluster/dns-debugging-resolution.md:168`)

The network (CNI) plugin must enforce NetworkPolicy; otherwise the objects have no effect [P]. (`concepts/services-networking/network-policies.md:45-49`) Source IP handling and the effect on existing connections vary by implementation [N]. (`concepts/services-networking/network-policies.md:196-206,464-472`)

## 8. Secrets

Base64 is not protection: the docs call an encoded value "obscured but not secret." (`concepts/configuration/secret.md:305-307`) Remove the Secrets from Git and rotate them; that is my recommendation, not a documented procedure.

- **Encryption at rest:** Secrets are unencrypted in etcd by default. Configure a non-`identity` provider first, preferably KMS v2, identically on every API server. Then rewrite existing Secrets, since only new writes are encrypted. (`tasks/administer-cluster/encrypt-data.md:55-73,277-296,508-526,590-607`)
- **RBAC:** use namespace-scoped, minimal grants. `list` and `watch` reveal contents just as `get` does. (`concepts/security/rbac-good-practices.md:27-36,93-98`)
- **Pod creation:** anyone who can create Pods or Deployments in a namespace can read its Secrets and use its service accounts. Separate trust levels by namespace. (`concepts/configuration/secret.md:35-40`; `concepts/security/rbac-good-practices.md:100-120`)

Encryption at rest does not stop authorized API reads.

## 9. Storage

Changing a StorageClass's reclaim policy should not alter existing PVs. This is inferred: dynamic PVs inherit the policy when created, and the docs say to edit or patch the PV otherwise. (`concepts/storage/persistent-volumes.md:203-210`; `concepts/storage/storage-classes.md:126-135`)

| Policy | After PVC deletion |
|---|---|
| `Retain` | PV and data remain; reclamation is manual |
| `Delete` (dynamic default) | PV and backing asset are removed, where supported |

(`concepts/storage/persistent-volumes.md:185-207`)

- **PVC deletion** triggers reclamation, but is postponed while a Pod uses the claim. (`concepts/storage/persistent-volumes.md:133-136`)
- **StatefulSet deletion or scale-down** retains PVCs by default. `whenDeleted: Delete` or `whenScaled: Delete` changes that, and the PV policy then applies. (`concepts/workloads/controllers/statefulset.md:52-54,391-423,438-445`)

Patch critical existing PVs to `Retain` [C]. For zonal storage, consider `WaitForFirstConsumer`. (`concepts/storage/storage-classes.md:177-191`) `Retain` is not a backup.

## 10. Rollout and validation checklist

1. **Secrets:** rotate, remove from Git, encrypt, rewrite, and audit RBAC and Pod-creation rights.
2. **Data:** inspect every PV's actual policy, then test backup and restore.
3. **Pods:** set requests, limits, probes and grace period from measurements.
4. **Availability:** apply 0/1 rollout settings, zone spreading, and an HPA minimum of eight if five must survive a zone loss.
5. **Network:** confirm CNI enforcement, stage DNS and database allows, then default-deny. Test both permitted and blocked paths.
6. **Exercises:** under load, test a rollout, a drain, an abrupt node loss, a zone loss, missing metrics, and scale-down during long requests.

**Not guaranteed by these documents:**
- The application drains correctly on TERM within the chosen grace period.
- Two zones have enough capacity and can carry peak load.
- Startup is fast enough for HPA to absorb spikes.
- The CNI plugin, load balancer and storage driver behave as required.
- The database tolerates failover and the connection count at maximum replicas.

Approve production only after items 1–5 are complete and item 6 meets agreed service targets.