# Decision memo: production API design (Kubernetes v1.32)

**Decision: do not approve as proposed.** The blockers are the rollout setting, default-allow networking, and Secrets in Git. The grace period, probes, and storage policy need evidence first.

Paths are relative to `docs/`. Claims marked *Inference* are my reasoning, not documented statements.

## 1. PDB and rollout

No. The PDB protects only one of the three cases.

- **Node failure:** not protected. PDBs cannot prevent involuntary disruptions, although these count against the budget. A failure at the minimum can take availability below five. [`concepts/workloads/pods/disruptions.md:130-131`; `tasks/run-application/configure-pdb.md:148-155`]
- **Node drain:** protected if the tool uses the Eviction API. `kubectl drain` retries rejected evictions until success or timeout; directly deleting Pods is not the recommended path. [`concepts/workloads/pods/disruptions.md:107-121`]
- **Rolling update:** not limited by the PDB. The Deployment strategy governs it. [`concepts/workloads/pods/disruptions.md:133-136`] With six replicas, `maxUnavailable: 2` permits four available.

**Choice:** set `maxUnavailable: 0, maxSurge: 1`. `maxSurge` must be nonzero when `maxUnavailable` is 0. [`concepts/workloads/controllers/deployment.md:1191-1207`] Terminating Pods are not counted as available, so reserve resources beyond one surge Pod. [`concepts/workloads/controllers/deployment.md:327-332`]

*Inference:* if HPA reduces the Deployment to five, `minAvailable: 5` blocks every healthy-Pod eviction. Keep `minReplicas` at six or higher. Alternatively, use PDB `maxUnavailable: 1`, which the docs recommend because it follows replica changes. [`tasks/run-application/configure-pdb.md:157-176`]

## 2. Zone spreading

Target 2/2/2 with `maxSkew: 1` and `topologyKey: topology.kubernetes.io/zone`.

- `topologyKey` names the node label that defines a domain.
- With `DoNotSchedule` (the default), `maxSkew` caps the difference between the target domain and the global minimum. Violating Pods stay unscheduled.
- `ScheduleAnyway` only prioritizes lower skew. [`concepts/scheduling-eviction/topology-spread-constraints.md:82-95,117-128`]

**Zone outage:** Pods normally stay bound to unreachable nodes for five minutes. [`concepts/scheduling-eviction/taint-and-toleration.md:274-282`] Tainted nodes count in skew by default. [`concepts/scheduling-eviction/topology-spread-constraints.md:179-185`]

*Inference:* while failed nodes remain registered, their zone can hold the minimum at zero, so replacements stay Pending under `DoNotSchedule`. `minDomains: 3` can have the same effect once the zone disappears.

**Choice:** use `ScheduleAnyway` if recovery matters more than strict balance. Use `DoNotSchedule` only if Pending replacements are acceptable. Neither rebalances Pods after removals, and the scheduler knows only zones with existing nodes. [`concepts/scheduling-eviction/topology-spread-constraints.md:608-623`]

## 3. Probes

- **Startup:** set `failureThreshold × periodSeconds` above the worst-case startup time. Liveness and readiness begin only after it succeeds. If it never succeeds, the container is killed and follows `restartPolicy`. [`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35,313-347`]
- **Readiness:** failure removes the Pod from Service endpoints; it does not restart the container.
- **Liveness:** failure kills the container, subject to `restartPolicy`. [`concepts/workloads/pods/pod-lifecycle.md:479-497`]

**Choice:** give liveness a higher failure threshold than readiness, so the Pod becomes unready before it is killed. [`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:19-21`] *Inference:* do not make liveness depend on the database, or a database outage could restart every replica.

## 4. Termination

1. The grace-period clock starts **before** `preStop` runs. [`reference/kubernetes-api/workload-resources/pod-v1.md:1008-1008`]
2. The kubelet runs `preStop`, then SIGTERM is sent to process 1. A hook still running at expiry gets a one-off two-second extension. [`concepts/workloads/pods/pod-lifecycle.md:591-604`]
3. Concurrently, the control plane updates the endpoints. Terminating endpoints may remain in EndpointSlices with `ready: false`; `serving` exposes actual readiness for draining. [`concepts/workloads/pods/pod-lifecycle.md:612-632`]
4. At expiry, remaining processes receive SIGKILL. [`concepts/workloads/pods/pod-lifecycle.md:636-640`]

Thirty seconds is the default, **not a completion guarantee**. *Inference:* set the period above `preStop` time + longest supported request + margin. The application must handle SIGTERM by refusing new work and finishing active requests.

## 5. Resources

- **CPU request:** the denominator for HPA utilization. If any container lacks the relevant request, Pod utilization is undefined and HPA takes no action for that metric. [`tasks/run-application/horizontal-pod-autoscale.md:85-99`]
- **CPU limit:** a hard limit enforced by throttling.
- **Memory limit:** enforced reactively by OOM kills under memory pressure, so an overage may not be killed immediately. [`concepts/configuration/manage-resources-containers.md:38-54`]
- **Exception:** if only a limit is set and no admission default applies, Kubernetes copies it into the request. [`concepts/configuration/manage-resources-containers.md:63-67`]

**Choice:** set explicit CPU and memory requests on every container, including sidecars. Load-test CPU limits, since throttling could lengthen requests and startup (*inference*).

## 6. HPA behavior

**Prerequisite:** a resource metrics API, usually Metrics Server, which is launched separately. [`tasks/run-application/horizontal-pod-autoscale.md:110-115`]

The raw calculation is `ceil(currentReplicas × current/desired)`, skipped within a default 0.1 tolerance. [`tasks/run-application/horizontal-pod-autoscale.md:127-147`] The result can differ because:

- Pods missing metrics are assumed to use 100% of the target for scale-down and 0% for scale-up.
- Not-yet-ready Pods are assumed to use 0% during scale-up.
- If the recalculated ratio reverses direction or falls within tolerance, no scaling occurs. [`tasks/run-application/horizontal-pod-autoscale.md:160-197`]
- Scale-down uses the highest recommendation in a default **300-second** window. Scale-up has no default window but is rate-limited. [`tasks/run-application/horizontal-pod-autoscale.md:213-218,480-486`]

Remove `spec.replicas` from the manifest using the documented migration. Careless removal can temporarily reduce the Deployment to one Pod. [`tasks/run-application/horizontal-pod-autoscale.md:564-594`]

## 7. Networking

**Prerequisite:** a network plugin that implements NetworkPolicy; otherwise policies have no effect. [`concepts/services-networking/network-policies.md:47-49`]

Pods are non-isolated by default. Ingress and egress isolation are independent, and policies are additive: they form a union of allows. A Pod-to-Pod connection needs both source egress and destination ingress to allow it. [`concepts/services-networking/network-policies.md:53-81`]

**Choice:**

1. Default-deny both directions. [`concepts/services-networking/network-policies.md:254-262`]
2. Allow DNS queries. [`concepts/security/multi-tenancy.md:218-222`] The documented DNS Service example exposes 53/UDP and 53/TCP. [`tasks/administer-cluster/dns-debugging-resolution.md:165-172`]
3. Allow API ingress only from approved callers.
4. Allow API egress to the database port, with matching database ingress.

Remove any broad allow policy, because additional policies cannot override it. [`concepts/services-networking/network-policies.md:244-252`] Source-IP filtering through load balancers varies by implementation. [`concepts/services-networking/network-policies.md:193-206`]

## 8. Secrets

No. The docs call a base64 credential "obscured but not secret". [`concepts/configuration/secret.md:305-307`] *Inference:* anyone with repository access can decode these values, so remove them from Git and rotate them. etcd encryption does not protect Git copies.

- **At rest:** storage is plaintext by default. Configure `--encryption-provider-config` with a non-`identity` provider first. [`tasks/administer-cluster/encrypt-data.md:55-73`] Use identical configuration on all API servers, then rewrite existing Secrets. [`tasks/administer-cluster/encrypt-data.md:503-521,592-608`]
- **RBAC:** grant minimal, namespace-scoped rights without wildcards. [`concepts/security/rbac-good-practices.md:26-37`] `list` and `watch` reveal contents, as `get` does. [`concepts/security/rbac-good-practices.md:95-98`]
- **Pod creation:** anyone who can create Pods, even indirectly through Deployments, can read any Secret in that namespace. [`concepts/configuration/secret.md:35-40`] Restrict CI and workload-creation rights accordingly.

## 9. Storage

Dynamically provisioned PVs inherit the class policy, which defaults to `Delete`. If that is wrong, the docs say the PV itself must be edited or patched. [`concepts/storage/persistent-volumes.md:203-210`] *Inference:* changing or replacing a StorageClass does not retroactively protect existing PVs. Inspect and patch each one.

| Policy | After PVC deletion |
|---|---|
| `Retain` | PV becomes "released"; data remains for manual reclamation |
| `Delete` | PV and external storage asset are removed, where the plugin supports it |

[`concepts/storage/persistent-volumes.md:187-206`]

Deletion of an in-use PVC is postponed until no Pod uses it. [`concepts/storage/persistent-volumes.md:134-137`] By default, deleting or scaling down a StatefulSet retains its PVCs, so PV reclaim is not triggered. `whenDeleted: Delete` or `whenScaled: Delete` changes that. [`concepts/workloads/controllers/statefulset.md:394-424`]

**Choice:** use `Retain` for both layers. For zonal storage, use `WaitForFirstConsumer` if the CSI driver supports it. [`concepts/storage/storage-classes.md:177-200`] `Retain` is not a backup (*inference*).

## 10. Prioritized checklist

**P0: before production**
- [ ] Remove Git Secrets and rotate them; enable encryption and rewrite stored Secrets; audit RBAC and Pod creators.
- [ ] Patch database PVs to `Retain`; test backup and restore.
- [ ] Set `maxUnavailable: 0, maxSurge: 1`; confirm surge capacity.
- [ ] Confirm CNI enforcement; stage DNS and application allows before default-deny.

**P1: before load**
- [ ] Set requests on every container; verify metrics and HPA `minReplicas` ≥ 6.
- [ ] Tune probes from measured startup times.
- [ ] Set the grace period from measured request durations.
- [ ] Apply zone spreading.

**P2: prove it**
- [ ] Roll out under load; require at least five available Pods and no dropped requests.
- [ ] Drain a node, then simulate node and zone loss.
- [ ] Test permitted and denied connections from both ends.

**Not guaranteed by these documents:**
1. Long requests finish within any chosen grace period.
2. Surviving zones have capacity for replacements.
3. The installed CNI and CSI drivers support the required features.
4. The database tolerates failover or the connections created by HPA and surge Pods.
5. Clients and load balancers stop sending traffic before shutdown.