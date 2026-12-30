# Decision memo: production API on Kubernetes v1.32

**Decision: do not approve as proposed.** The rollout setting contradicts the availability target. Networking and Secrets are under-protected, and 30 seconds is an unproven drain time.

Paths are relative to `/tmp/document-task-2lJUMw/docs`. **[G]** = documented behaviour, **[C]** = configuration choice, **[P]** = prerequisite, **[N]** = not established by the docs or my inference.

## 1. PDB and rollout

No, the PDB does not guarantee five replicas in all three cases.

- **Node failure [G]:** a PDB cannot prevent involuntary disruptions, though they count against the budget. Availability can fall below five.
- **Drain [G]:** `kubectl drain` uses the Eviction API. With six healthy replicas, `minAvailable: 5` allows one eviction at a time, and blocked evictions are retried. Directly deleting Pods or Deployments bypasses the PDB.
- **Rolling update [G]:** Deployments are not limited by PDBs. `maxUnavailable: 2` permits four available.

**[C]** Use `maxUnavailable: 0`, `maxSurge: 1`. Keep the HPA minimum at six or more, because five replicas with `minAvailable: 5` allows no voluntary evictions. Consider `unhealthyPodEvictionPolicy: AlwaysAllow` so that broken Pods do not block drains. **[P]** Surge needs spare capacity.

Sources: `concepts/workloads/pods/disruptions.md:62-66,109-141`; `tasks/run-application/configure-pdb.md:148-164`; `concepts/workloads/controllers/deployment.md:1189-1213`

## 2. Zone spreading

**[C]** Use `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1` and a selector matching the API Pods. The target is 2/2/2.

- **`topologyKey` [G]:** nodes sharing the same value for this label form one domain.
- **`maxSkew` [G]:** with `DoNotSchedule`, this is the maximum permitted difference between a domain's matching Pods and the global minimum.
- **`DoNotSchedule` [G]:** leaves a violating Pod unscheduled.
- **`ScheduleAnyway` [G]:** still schedules it, preferring lower skew.

**Zone loss:** a 2/2/2 layout leaves about four replicas, below the PDB target **[N]**. Default tolerations keep Pods bound to unreachable nodes for five minutes after detection **[G]**. If the failed zone still counts as an eligible domain with zero Pods, strict spreading can leave replacements Pending. If its nodes disappear, the scheduler no longer knows the zone, although `minDomains: 3` would then set the minimum to zero **[N, inferred from the skew rules]**.

I recommend `ScheduleAnyway` if recovery matters more than strict balance. Spreading is not re-enforced when Pods are removed **[G]**.

Sources: `concepts/scheduling-eviction/topology-spread-constraints.md:78-125,605-624`; `concepts/scheduling-eviction/taint-and-toleration.md:274-282`

## 3. Probes

- **Startup [C]:** set `failureThreshold × periodSeconds` above the worst measured startup time. For example, 30 × 10 allows 300 seconds. Liveness and readiness begin only after it succeeds; if it never does, the container is killed and follows its restart policy **[G]**.
- **Readiness [G]:** failure removes the Pod from Service endpoints, but the container keeps running.
- **Liveness [G]:** reaching the failure threshold restarts the container. Poor probes can cause cascading failures under load.

**[C]** Liveness should detect only unrecoverable faults. I advise against including the database in it, since an outage could restart every replica **[N, inference]**.

Sources: `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:19-48,313-347,398-420`; `concepts/workloads/pods/pod-lifecycle.md:479-497`

## 4. Termination

1. Deletion starts the grace-period clock, **before** `preStop` runs.
2. The kubelet runs `preStop`, then has TERM sent to each container's main process.
3. In parallel, the control plane updates endpoints. Terminating endpoints are not removed immediately. They report `ready: false` (except with `publishNotReadyAddresses`), while `serving` shows actual readiness.
4. At expiry, remaining processes receive SIGKILL. A `preStop` hook still running gets a single two-second extension.

These steps are **[G]**. Thirty seconds is **not** guaranteed to finish requests: a 20-second hook leaves roughly ten. Hard node-pressure eviction uses zero seconds.

**[C]** Set the grace period above hook time, plus the longest supported request, plus margin. **[P]** The application must handle TERM and drain. **[N]** Load-balancer and client behaviour needs testing.

Sources: `concepts/workloads/pods/pod-lifecycle.md:572-650`; `reference/kubernetes-api/workload-resources/pod-v1.md:1008`; `concepts/services-networking/endpoint-slices.md:91-122`; `concepts/scheduling-eviction/node-pressure-eviction.md:32-36`

## 5. CPU and memory

- **CPU request [G]:** typically a weighting under contention, and the denominator for HPA utilization.
- **CPU limit [G]:** a hard ceiling enforced by throttling. Runtimes do not kill containers for CPU use.
- **Memory limit [G]:** enforced reactively by OOM kills, so an over-limit container may not die immediately.
- **Missing CPU request [G]:** if any of a Pod's containers lacks one, its CPU utilization is undefined and the HPA takes no action for that metric. If only a limit is set, Kubernetes copies it to the request unless admission supplied a default.

**[C]** Set CPU requests on every container, including sidecars. Load-test any CPU limit, because throttling can affect autoscaling.

Sources: `concepts/configuration/manage-resources-containers.md:36-67,252-280`; `tasks/run-application/horizontal-pod-autoscale.md:89-102`; `concepts/security/security-checklist.md:142-148`

## 6. HPA behaviour

The base calculation is `ceil(currentReplicas × current/desired)` **[G]**. The result can differ because:

- Ratios within the default 0.1 tolerance cause no action.
- Pods with missing metrics are assumed to use 100% of the target for scale-down and 0% for scale-up.
- Not-yet-ready Pods are set aside for CPU, then counted as 0% when scaling up.
- If the adjusted ratio reverses direction or falls within tolerance, nothing happens.
- Scaling policies and replica bounds also apply.

Downscaling uses the **highest recommendation from the last 300 seconds** by default. This delays reductions; it does not protect in-flight requests **[N]**.

**[P]** The `metrics.k8s.io` API must be available, usually through Metrics Server. **[C]** Compare startup time with the default five-minute CPU initialization period. Remove `spec.replicas` from the manifest using the documented migration, since careless removal can briefly reduce the Deployment to one Pod.

Sources: `tasks/run-application/horizontal-pod-autoscale.md:115-117,131-218,480-486,564-589`

## 7. Network least privilege

**[P]** The network plugin must enforce NetworkPolicy; otherwise the objects have no effect.

**[C]** Apply default-deny ingress and egress, then allow:

- approved callers to the API port;
- API egress to the database port, **and** database ingress from the API;
- API egress to cluster DNS on UDP and TCP 53, if names are used;
- any other required dependencies.

**[G]** Ingress and egress isolation are independent. Policies are additive, so a broad allow is not cancelled by a narrower policy. For Pod-to-Pod traffic, both source egress and destination ingress must allow the connection; replies are implicitly allowed.

**[N]** The effect on existing connections is implementation-defined, and the API does not show when enforcement is active. The need for a DNS rule is inferred from egress isolation. Verify your DNS labels and ports.

Sources: `concepts/services-networking/network-policies.md:45-81,254-279,347-394,464-472`; `tasks/administer-cluster/dns-debugging-resolution.md:158-174`

## 8. Secrets

No. Base64 is reversible encoding, and Secrets are stored unencrypted in etcd by default **[G]**.

- **Git [C]:** remove the values and rotate the credentials. The passages I reviewed do not discuss Git; this follows from reversibility **[N]**. API encryption at rest does not protect repository copies.
- **At rest [C]:** configure an encryption provider, preferably KMS. A locally stored key does not protect against control-plane host compromise. Rewrite existing Secrets, because encryption applies on write.
- **RBAC [C]:** grant narrow, namespaced permissions. `list` and `watch` reveal contents just as `get` does.
- **Pod creation [G]:** anyone who can create Pods, even through a Deployment, can read any Secret in that namespace. They can also gain the API access of its service accounts. Separate trust levels by namespace.

Sources: `concepts/configuration/secret.md:36-51`; `tasks/administer-cluster/encrypt-data.md:53-66,317-335,585-615`; `concepts/security/rbac-good-practices.md:27-40,93-120`

## 9. Storage

Dynamically provisioned PVs inherit the class's policy when created **[G]**. Changing the class therefore should not be expected to change existing PVs; edit or patch each PV **[N, inferred from the inheritance and patching guidance]**.

| Policy | After PVC deletion |
|---|---|
| `Retain` | PV becomes Released; data remains and reclamation is manual |
| `Delete` (class default) | PV and backing storage are removed, where the plugin supports it |

Deleting or scaling down a **StatefulSet** retains its PVCs by default. Setting `whenDeleted` or `whenScaled` to `Delete` removes them, after which the PV's reclaim policy applies.

**[C]** Use `Retain` for database PVs, and `WaitForFirstConsumer` for zone-constrained storage if the driver supports it. **[N]** Neither replaces backups, replication or tested restores.

Sources: `concepts/storage/storage-classes.md:126-135,171-200`; `concepts/storage/persistent-volumes.md:185-210`; `concepts/workloads/controllers/statefulset.md:49-56,387-423`

## 10. Prioritized checklist

**Before launch (blocking)**
1. Rotate credentials exposed in Git, encrypt and rewrite Secrets, and audit Secret and workload-creation RBAC.
2. Inspect every database PV's reclaim policy, patch to `Retain`, and complete a restore test.
3. Set `maxUnavailable: 0`, `maxSurge: 1`, and an HPA minimum of at least six.
4. Set requests on all containers and confirm metrics are available.
5. Configure probes and the grace period from measured values.

**Staging**

6. Confirm plugin enforcement, then introduce allow rules before default-deny. Test DNS, database, and denied paths.
7. Under load, test a rollout, a drain, a node loss and a zone loss separately.
8. Test HPA scale-up with slow-starting Pods, and scale-down during long requests.

**Production**

9. Roll out gradually, watching availability, restarts, throttling, OOM kills, Pending Pods and dropped requests.

**Not guaranteed by these documents**
- Long requests finish within the chosen grace period.
- Four surviving replicas can carry peak load, or remaining zones have spare capacity.
- The database survives zone loss, or tolerates the connections added by API scaling.
- The installed CNI and storage driver behave as required.
- Backups can be restored within the business's recovery targets.

Sources: sections 1–9; the unguaranteed items are inferences from their limits.