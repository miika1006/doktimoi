Research is finished, so I'm writing up the memo now.

# Decision memo: production API design review

**Decision: do not approve as proposed.** The rollout setting can drop below five replicas, zone spread is unspecified, and 30 seconds is unproven for long requests. The network and Secret defaults are also unsafe.

Paths are relative to `/tmp/document-task-9ZVT0k/docs`. Labels: **Documented** (stated behavior), **Choose** (our configuration), **Prerequisite**, and **Not established** (the docs don't settle it).

## 1. PDB and rollout

**Documented:** No, not in all three cases.

- **Node failure:** PDBs cannot prevent involuntary disruptions, though these count against the budget. With six replicas, losing a node that hosts two leaves four.
- **Drain:** `kubectl drain` uses evictions, which are allowed only if five healthy Pods remain. Direct Pod deletion bypasses the PDB.
- **Rolling update:** Deployments are not limited by PDBs. `maxUnavailable: 2` permits four available replicas.

**Choose:** `maxUnavailable: 0`, `maxSurge: 1`, a tested `minReadySeconds`, and HPA `minReplicas: 6` or higher. At five replicas, `minAvailable: 5` blocks every drain. PDB `maxUnavailable: 1` adapts better to autoscaling. Consider `AlwaysAllow` so that unhealthy Pods don't block drains.

**Prerequisite:** spare capacity for surge Pods and for terminating Pods, which aren't counted as available.

*Sources:* `concepts/workloads/pods/disruptions.md:62-65,111-116,130-141`; `tasks/run-application/configure-pdb.md:131-132,148-161,174-176,266-274`; `concepts/workloads/controllers/deployment.md:327-332,1191-1211,1325-1327`

## 2. Zone spread

**Documented:**

- `topologyKey` names the node label that defines a domain.
- With `DoNotSchedule`, `maxSkew` is the maximum permitted difference between a target domain and the global minimum. Pods that would violate it stay Pending.
- `ScheduleAnyway` only prefers lower skew.
- Constraints are not re-enforced when Pods are removed.

**Choose:** `topology.kubernetes.io/zone`, `maxSkew: 1` and `DoNotSchedule`, aiming for 2/2/2. Add a `kubernetes.io/hostname` constraint with `ScheduleAnyway`. Select on the app label and use `matchLabelKeys: [pod-template-hash]`.

**Zone loss:** four replicas initially remain. By default, Pods stay bound to unreachable nodes for five minutes. What follows is my inference from the documented rules:

- `nodeTaintsPolicy` defaults to `Ignore`, so failed but still registered nodes can keep the lost zone eligible. Its minimum may fall to zero, leaving replacements Pending.
- `nodeTaintsPolicy: Honor` excludes nodes with untolerated taints, allowing 3/3.
- `minDomains: 3` would force the minimum to zero once only two domains are eligible, so omit it if recovery matters more than strict spread.

**Prerequisite:** consistent node labels, and enough capacity in two zones for the full load.

*Sources:* `concepts/scheduling-eviction/topology-spread-constraints.md:82-126,134-148,179-190,256-260,605-619`; `concepts/scheduling-eviction/taint-and-toleration.md:274-282`; `concepts/architecture/nodes.md:253-267`

## 3. Probes

**Documented:**

- **Startup:** liveness and readiness probes do not begin until it succeeds. Exhausting its `failureThreshold` kills the container, subject to `restartPolicy`.
- **Readiness:** failure at the threshold marks the Pod unready and removes it from Service endpoints. The container keeps running.
- **Liveness:** failure at the threshold restarts the container.

**Choose:** a startup `failureThreshold × periodSeconds` that exceeds the worst measured startup time. For example, 30 × 10 allows 300 seconds. Liveness should test only unrecoverable process failure. A database check there could restart healthy containers during a database outage. Readiness may include strict dependencies, but a shared database failure could then make every replica unready.

**Not established:** the right thresholds, or what happens to in-flight requests when readiness fails.

*Sources:* `concepts/workloads/pods/pod-lifecycle.md:479-497,524-528`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-48,313-347,398-422`

## 4. Termination

**Documented order:**

1. Deletion is recorded with a grace period, and the countdown starts **before** `preStop`.
2. `preStop` runs. If it is still running at expiry, the kubelet requests one extra 2-second extension.
3. The runtime sends TERM, or the image's configured `STOPSIGNAL`, to each container's process 1.
4. At expiry, SIGKILL goes to any remaining processes.

Endpoint handling runs concurrently with these steps. Terminating endpoints are not immediately removed. Their `ready` condition is false, while `serving` can still show readiness. The exceptions are `publishNotReadyAddresses` Services, and `Local` traffic policy when all of a node's local endpoints are terminating.

**Thirty seconds does not guarantee completion.** It is a shared budget for `preStop` and application shutdown.

**Choose:** a grace period longer than `preStop` time, plus the longest supported request, plus margin. The application must stop accepting work and drain on TERM.

**Not established:** external load-balancer drain timing or client retry safety.

*Sources:* `concepts/workloads/pods/pod-lifecycle.md:572-577,591-645`; `reference/kubernetes-api/workload-resources/pod-v1.md:1008`; `concepts/services-networking/endpoint-slices.md:93-115`; `reference/networking/virtual-ips.md:623-642`

## 5. Resources

**Documented:**

- **CPU request:** used for scheduling, and typically as a weight under contention.
- **CPU limit:** a hard ceiling enforced by throttling. Runtimes don't kill containers for excessive CPU use.
- **Memory limit:** enforced reactively by OOM kills, so an overrun may not be killed immediately.
- **HPA:** utilization is usage divided by request. If any container lacks a CPU request, the Pod's CPU utilization is undefined and the HPA takes no action for that metric. If only a limit is set, Kubernetes copies it as the request, unless an admission-time default applies.

**Choose:** explicit CPU and memory requests on every container, including sidecars, plus a memory limit. Set a CPU limit only after latency testing.

*Sources:* `concepts/configuration/manage-resources-containers.md:43-67,232-241,252-265,275-276`; `tasks/run-application/horizontal-pod-autoscale.md:89-102,271-281`

## 6. HPA

**Documented:** the raw calculation is `ceil(currentReplicas × currentMetric / desiredMetric)`. The result can differ because:

- Pods with missing metrics are assumed to use 100% of the target for scale-down and 0% for scale-up.
- Not-yet-ready Pods are set aside, then counted as 0% when scaling up.
- No scaling occurs if the recalculated ratio reverses direction or falls within the default 0.1 tolerance.
- Scaling policies, replica bounds and multiple metrics also affect the result.

The default downscale window is **300 seconds** and uses the highest recommendation in that period. Scale-up has no default stabilization window.

Slow startup matters because the CPU initialization period defaults to five minutes and the initial readiness delay to 30 seconds. Both are controller-manager flags.

**Choose:** `minReplicas: 6`, a tested `maxReplicas`, and removal of `spec.replicas` from the manifest using the documented migration. Simply deleting the field can briefly reduce the Deployment to one Pod.

**Prerequisite:** a working `metrics.k8s.io` API, usually provided by Metrics Server.

*Sources:* `tasks/run-application/horizontal-pod-autoscale.md:135-218,352-361,461-486,564-589`

## 7. Networking

**Documented:** Pods are non-isolated by default. A policy isolates the Pods it selects, separately for ingress and egress. Policies are additive, so a narrow policy cannot override a broad allow. A Pod-to-Pod connection needs both source egress and destination ingress to allow it.

**Choose:** default-deny in both directions, then allow only:

- approved clients to the API port;
- API egress to the database port, with matching database ingress;
- API egress to cluster DNS on UDP and TCP 53, plus DNS-side ingress if those Pods are isolated.

**Prerequisite:** a network plugin that enforces NetworkPolicy. Without one, the objects have no effect.

**Not established:** whether existing connections are cut when policy changes, or whether source IPs survive load balancing. NetworkPolicy does not provide TLS.

*Sources:* `concepts/services-networking/network-policies.md:47-81,196-206,254-262,362-394,449,466-472`; `concepts/security/multi-tenancy.md:210-220`; `tasks/administer-cluster/dns-debugging-resolution.md:168`

## 8. Secrets

**No.** The docs call a base64-encoded credential "obscured but not secret." By default, Secrets are also stored unencrypted in etcd.

**Choose:**

- Remove Secrets from Git and rotate every exposed value. This is my recommendation: the reviewed docs don't cover Git history. Consider an external secret store.
- Enable encryption at rest, preferably KMS v2, with `identity` not listed first. Then rewrite existing Secrets, because encryption applies on write.
- Restrict `get`, `list` and `watch` through namespace-scoped roles. All three can reveal contents.
- Restrict workload creation. Anyone who can create Pods or Deployments can read any Secret in that namespace and use its service accounts.

Encryption at rest protects stored API data, not against authorized API readers.

*Sources:* `concepts/configuration/secret.md:35-48,305-307`; `tasks/administer-cluster/encrypt-data.md:55-72,151-154,277-292,595-607`; `concepts/security/rbac-good-practices.md:27-36,95-120`

## 9. Storage

**Documented:** dynamically provisioned PVs inherit the class policy at creation, with `Delete` as the default. Changing the class is therefore not a way to protect existing PVs: each PV must be edited or patched. The docs imply this rather than stating it outright.

- **Retain:** after PVC deletion, the PV becomes "released" and the data remains for manual recovery.
- **Delete:** removes the PV and its backing storage, where the plugin supports it.

**PVC deletion** triggers the reclaim policy, but is postponed while a Pod uses the claim. **StatefulSet deletion or scale-down** retains PVCs by default. If `persistentVolumeClaimRetentionPolicy` is set to `Delete`, PVCs are removed and the PV's policy then applies.

**Choose:** patch existing database PVs to `Retain`, use a `Retain` class for new ones, and keep both StatefulSet policies at `Retain`. Consider `WaitForFirstConsumer` for zonal storage.

**Not established:** backup, replication or cross-zone recovery. `Retain` is not a backup.

*Sources:* `concepts/storage/storage-classes.md:34-36,126-135,177-191`; `concepts/storage/persistent-volumes.md:133-136,180-210`; `concepts/workloads/controllers/statefulset.md:52-54,391-423`

## 10. Rollout and validation

**P0: before production**

- [ ] Patch PV policies and test a database restore.
- [ ] Remove and rotate Git Secrets, enable encryption, rewrite Secrets and audit RBAC.
- [ ] Set requests, probes, grace period, spread constraints and rollout values.
- [ ] Confirm CNI enforcement, then stage DNS and database allows alongside default-deny.

**P1: staging tests**

- [ ] Roll out under load and confirm availability never falls below six without other disruptions.
- [ ] Drain a node, then fail a node and a zone separately.
- [ ] Terminate Pods during the longest requests.
- [ ] Test HPA with slow starts and missing metrics.

**P2: production**

- [ ] Release gradually, alerting on availability, Pending Pods, throttling, OOM kills and HPA conditions.

**Still requires validation:**

1. Request completion within the grace period, including load-balancer behavior.
2. Capacity and latency with only two zones.
3. Database failover, connection limits at `maxReplicas`, and restore.
4. CNI enforcement and policy-change behavior.
5. Worst-case startup time and probe accuracy.

*Sources:* sections 1–9; `concepts/workloads/pods/disruptions.md:69-79`