# Decision memo: production API design (Kubernetes v1.32)

**Decision: do not approve as proposed.** The main blockers are the rollout budget, the unproven 30-second drain, open networking, Secrets in Git, and an unspecified storage reclaim policy.

Paths are relative to `docs/`. "Inference" marks my reasoning from the cited text.

## 1. Disruption budget

**No, the PDB does not guarantee five available replicas.**

- **Node failure:** PDBs cannot prevent involuntary disruptions, though these count against the budget. Losing a two-replica node leaves four.
- **Node drain:** Evictions through the Eviction API are refused if fewer than five healthy Pods would remain. Direct deletion bypasses this.
- **Rolling update:** Deployments are not limited by PDBs. `maxUnavailable: 2` permits four available.

**Choice:** use `maxUnavailable: 0`, `maxSurge: 1`, and a tested `minReadySeconds`. This needs spare capacity, and concurrent failures can still reduce availability.

Prefer PDB `maxUnavailable: 1`, which tracks replica changes. If HPA scales to five, `minAvailable: 5` blocks every voluntary eviction. Consider `AlwaysAllow` so that unhealthy Pods do not block drains.

Sources: `concepts/workloads/pods/disruptions.md:62-65,107-141`; `tasks/run-application/configure-pdb.md:131-161,174-176,266-274`; `concepts/workloads/controllers/deployment.md:1189-1211,1323-1328`

## 2. Zone spreading

**Choice:** start with `maxSkew: 1`, `topologyKey: topology.kubernetes.io/zone`, and a selector matching the API Pods. The target is 2/2/2.

- **`maxSkew`** under `DoNotSchedule` caps the difference between a target zone's matching Pods and the global minimum.
- **`topologyKey`** names the node label that defines a domain. Consistent node labels are a prerequisite.
- **`DoNotSchedule`** leaves violating Pods pending. **`ScheduleAnyway`** only prefers lower skew.

**Zone loss:** four replicas remain at first. By default, Pods stay bound to failed nodes for five minutes. If the failed nodes remain registered and their matching count reaches zero, the minimum is zero. `DoNotSchedule` then blocks a third Pod in either healthy zone (inference), because taints are ignored by default. `nodeTaintsPolicy: Honor` excludes those nodes, but `minDomains: 3` would restore the block.

I recommend `ScheduleAnyway` if recovery matters more than strict balance. Keeping five replicas through a zone loss needs at least eight, spread 3/3/2 (inference). Spreading is not maintained after Pods are removed.

Sources: `concepts/scheduling-eviction/topology-spread-constraints.md:82-126,179-185,256-260,605-619`; `concepts/scheduling-eviction/taint-and-toleration.md:274-282`

## 3. Probes

- **Startup:** set `failureThreshold × periodSeconds` above the worst measured startup time. Liveness and readiness begin only after it succeeds. Exhausting the threshold kills the container, which then follows its restart policy.
- **Readiness:** failure makes the Pod unready and removes it from Service endpoints. The container keeps running and being probed.
- **Liveness:** reaching the failure threshold restarts the container. Test only for unrecoverable faults, and use a higher threshold than readiness.

Readiness may check required backends, but liveness should not depend on the database. A shared database outage could make every replica unready (inference).

**Not established:** your startup time, or whether your endpoints detect real failures.

Sources: `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:19-47,311-347,398-422`; `concepts/workloads/pods/pod-lifecycle.md:479-497,524-528`

## 4. Termination

1. Deletion records the grace deadline, so **the clock is already running** during `preStop`.
2. The kubelet runs `preStop`. If it is still running at expiry, the kubelet requests a one-off two-second extension.
3. The runtime sends TERM to process 1 in each container. An image may define a different stop signal.
4. In parallel, the control plane updates EndpointSlices. Terminating endpoints report `ready: false`, while `serving` shows their actual readiness.
5. At expiry, remaining processes receive SIGKILL.

**Thirty seconds does not guarantee that requests finish.** Set the grace period above `preStop` time plus the longest permitted request plus margin. The application must stop accepting work and drain on TERM.

Regular load balancing should avoid terminating endpoints. However, with a `Local` traffic policy, kube-proxy can use them when all of a node's local endpoints are terminating. The reviewed pages give no time bound for every proxy or client to stop sending traffic.

Sources: `concepts/workloads/pods/pod-lifecycle.md:572-640`; `concepts/services-networking/endpoint-slices.md:91-124`; `reference/networking/virtual-ips.md:619-642`

## 5. Resources

- **CPU request:** used for scheduling, and typically as a weight under contention.
- **CPU limit:** a hard ceiling enforced by throttling. Runtimes do not kill containers for excessive CPU use.
- **Memory limit:** enforced reactively by OOM kills, so an over-limit container may not die immediately.

HPA utilization is a percentage of the request. If any container lacks a CPU request, the Pod's CPU utilization is undefined and HPA takes no action on that metric. If only a limit is set, and no admission default applies, Kubernetes copies the limit as the request.

**Choice:** set CPU and memory requests on every container, including sidecars, plus a memory limit. Add a CPU limit only after latency testing.

Sources: `concepts/configuration/manage-resources-containers.md:36-67,230-276`; `tasks/run-application/horizontal-pod-autoscale.md:89-102`

## 6. HPA behavior

**Prerequisite:** the `metrics.k8s.io` API, usually supplied by Metrics Server.

- **Missing metrics:** affected Pods are assumed to use 100% of target when scaling down and 0% when scaling up.
- **Not-yet-ready Pods:** set aside at first for CPU, then counted as 0% when scaling up.
- **Example (inference):** four ready Pods at 90% against a 60% target suggest a ratio of 1.5. Two unready Pods lower the average to 60%, so nothing happens.

The default 300-second downscale window uses the highest recommendation from that period. Results also differ from the raw ratio because of the 10% default tolerance, rounding up, rate policies, replica bounds, and multiple metrics.

Startup beyond the default five-minute CPU initialization period needs specific testing. Set `minReplicas` to at least six, and remove `spec.replicas` using the documented migration procedure to avoid a temporary drop to one Pod.

Sources: `tasks/run-application/horizontal-pod-autoscale.md:113-118,141-218,455-486,562-589`

## 7. Networking

**Prerequisite:** a network plugin that enforces NetworkPolicy. Without one, policies have no effect.

Pods are non-isolated by default, separately for ingress and egress. Apply default-deny in both directions, then allow:

- approved clients → API port;
- API → database port, as API **egress** and database **ingress**;
- API → cluster DNS, commonly port 53 over UDP and TCP;
- other verified dependencies.

Policies are additive: allowed traffic is the union of all applicable rules, and there is no explicit deny rule. A Pod-to-Pod connection must be allowed at both ends, while replies are allowed implicitly. If the database is external, use `ipBlock` and test it, because address rewriting varies.

NetworkPolicy does not provide TLS. Its effect on existing connections is implementation-defined.

Sources: `concepts/services-networking/network-policies.md:45-81,192-206,254-262,438-472`; `concepts/security/multi-tenancy.md:217-234`; `tasks/administer-cluster/dns-debugging-resolution.md:158-173`

## 8. Secrets

**No. Base64 is encoding, not protection:** the docs call such a value "obscured but not secret." Remove these values from Git and rotate them, because history may retain them (my judgment). Consider an external secret store.

- **Encryption at rest:** Secrets are unencrypted in etcd by default. Configure a non-`identity` provider first in the list, preferably KMS v2. Use the same configuration on every control-plane node, then rewrite existing Secrets. This protects API data in etcd, not copies in Git.
- **RBAC:** grant namespace-scoped, minimal access. `get`, `list`, and `watch` can all reveal contents.
- **Pod creation:** anyone who can create Pods, or Deployments, in a namespace can read its Secrets through them. They can also use its service accounts. Restrict workload creation and separate trust levels by namespace.

Sources: `concepts/configuration/secret.md:35-51,305-307`; `tasks/administer-cluster/encrypt-data.md:21-32,55-73,277-292,508-521,590-607`; `concepts/security/rbac-good-practices.md:25-36,93-120`

## 9. Storage

**Changing the class policy should not be expected to change existing PVs.** Dynamically provisioned PVs inherit the policy at creation, so existing PVs must be patched individually. The default is `Delete`.

| Policy | After PVC deletion |
|---|---|
| `Retain` | PV becomes "released"; data remains and needs manual reclamation |
| `Delete` | PV and backing asset are removed, where the plugin supports it |

- **PVC deletion** triggers reclamation, but is postponed while a Pod uses the claim.
- **StatefulSet deletion or scale-down** retains PVCs by default, so reclamation does not start. An optional `persistentVolumeClaimRetentionPolicy` of `Delete` removes PVCs, after which the PV policy applies.

**Choice:** use `Retain` for the database. For zonal storage, use `WaitForFirstConsumer` if the driver supports it. `Retain` is not a backup.

Sources: `concepts/storage/persistent-volumes.md:123-136,178-210`; `concepts/storage/storage-classes.md:126-135,171-195`; `concepts/workloads/controllers/statefulset.md:52-54,387-423`

## 10. Prioritized checklist

**P0: before production**
1. Remove and rotate Git Secrets; enable and verify encryption; audit RBAC and Pod creators.
2. Patch database PVs to `Retain`; complete a restore test.
3. Set the rollout to 0 unavailable/1 surge and correct the PDB.
4. Measure startup and request durations; set probes and the grace period.

**P1: staging**

5. Set resource requests; confirm metrics and HPA behavior during slow starts.
6. Confirm CNI enforcement; apply allow rules with default-deny; test DNS, database, and blocked paths.
7. Apply zone spreading; confirm surge and zone-loss capacity.

**P2: failure tests under load**

8. Separately test a rollout, a drain, a node loss, and a zone loss.
9. Canary the release, with rollback criteria based on errors, latency, and availability.

**Still requiring validation**
- Whether long requests finish within the grace period, and clients retry safely.
- Whether surviving zones have enough capacity.
- Whether the CNI enforces these policies, and how it treats existing connections.
- Whether the database keeps quorum, fails over, and restores correctly.
- Whether the storage driver supports the chosen reclaim and topology behavior.
- Whether CPU tracks load for long, possibly I/O-bound requests.