# Decision memo: production API design (Kubernetes v1.32)

**Decision: do not approve as proposed.** Approve after the P0 items in section 10 pass.

Paths are relative to `/tmp/document-task-G5rKON/docs`. **Documented** means stated in the docs. **Choose** is a configuration recommendation, **Prerequisite** is a dependency, and **Not established** is a gap. Inferences are marked.

## 1. PDB and rollout

No, five available replicas are not guaranteed in all three cases.

- **Node failure (documented):** PDBs cannot prevent involuntary disruptions, though these count against the budget. Availability can fall below five.
- **Drain (documented):** Eviction API requests respect the budget, so six healthy Pods permit one eviction at a time. Direct deletion bypasses PDBs, as does `kubectl drain --disable-eviction`.
- **Rolling update (documented):** Deployments are not limited by PDBs. `maxUnavailable: 2` permits four available replicas.

**Choose:** `maxUnavailable: 0`, `maxSurge: 1`. **Prerequisite:** spare capacity, including for terminating Pods, which can push usage above `replicas + maxSurge`.

Also replace `minAvailable: 5` with PDB `maxUnavailable: 1`, which follows replica changes. If the HPA shrinks the Deployment to five, `minAvailable: 5` blocks drains entirely.

Sources: `concepts/workloads/pods/disruptions.md:62-65,107-136`; `tasks/run-application/configure-pdb.md:148-161,174-176`; `reference/kubectl/generated/kubectl_drain/_index.md:72-77`; `concepts/workloads/controllers/deployment.md:327-332,1189-1211`

## 2. Zone spreading

**Documented:**
- `topologyKey` names the node label that defines domains. Use `topology.kubernetes.io/zone`.
- With `DoNotSchedule`, `maxSkew` caps the difference between a zone's matching Pods and the global minimum. Violating Pods stay pending.
- `ScheduleAnyway` only prefers lower skew.
- Constraints are not maintained when Pods are removed.

**Choose:** `maxSkew: 1` with `DoNotSchedule`, targeting 2/2/2, plus `matchLabelKeys: [pod-template-hash]` so each revision spreads separately. Add a hostname constraint with `ScheduleAnyway`.

**Zone loss (inference):** four replicas remain. `nodeTaintsPolicy` defaults to `Ignore`, so failed but registered nodes can still count as a domain. Replacements may then stay pending. `Honor` excludes nodes with untolerated taints and should allow 3/3. `minDomains: 3` would work against this, because the minimum becomes zero when fewer domains are eligible.

If strict placement matters less than recovery, use `ScheduleAnyway`. By default, Pods remain bound to unreachable nodes for five minutes, so replacement is not immediate.

Sources: `concepts/scheduling-eviction/topology-spread-constraints.md:84-160,180-189,292-295,605-623`; `concepts/scheduling-eviction/taint-and-toleration.md:275-283`

## 3. Probes

**Documented:**
- **Startup:** liveness and readiness probes do not begin until it succeeds. If it exhausts its threshold, the container is killed, subject to `restartPolicy`.
- **Readiness:** failure removes the Pod from Service endpoints. The container keeps running and probing continues.
- **Liveness:** reaching `failureThreshold` triggers a container restart.

**Choose:** a startup probe where `failureThreshold × periodSeconds` exceeds worst-case startup (30 × 10s allows 300s). Use readiness for the ability to serve, and a more tolerant liveness check for unrecoverable faults only. I advise against checking the database in liveness: an outage could restart every replica (inference). The docs warn that poor liveness probes cause cascading failures under load.

**Not established:** your actual startup time.

Sources: `concepts/workloads/pods/pod-lifecycle.md:479-497`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:19-48,311-347,413-422`

## 4. Termination

**Documented order:**
1. Deletion sets the grace deadline. The clock starts **before** `preStop`.
2. `preStop` runs. If it is still running at expiry, it gets one two-second extension.
3. The runtime sends TERM to each container's process 1.
4. Remaining processes receive SIGKILL at expiry.

Endpoint changes begin concurrently with shutdown. Terminating endpoints are not removed immediately. They report `ready: false` (except with `publishNotReadyAddresses`), while `serving` exposes actual readiness for draining.

**No, 30 seconds does not guarantee completion.** It is the default budget, shared by `preStop` and the application.

**Choose:** grace period > `preStop` + longest supported request + margin. **Prerequisite:** the application handles SIGTERM by draining. **Not established:** how your load balancer and clients treat open connections. Hard node-pressure eviction uses a zero-second grace period.

Sources: `concepts/workloads/pods/pod-lifecycle.md:572-649`; `reference/kubernetes-api/workload-resources/pod-v1.md:1008`; `concepts/services-networking/endpoint-slices.md:91-124`; `concepts/scheduling-eviction/node-pressure-eviction.md:32-36`

## 5. Resources

**Documented:**
- **CPU request:** used for scheduling, and the denominator for HPA utilization.
- **CPU limit:** a hard limit enforced by throttling.
- **Memory limit:** enforced reactively by OOM kills. A container over its limit may be killed, but not necessarily at once.
- **Missing CPU request:** if any container in a Pod lacks one, that Pod's utilization is undefined and the HPA takes no action for that metric. If a limit exists without a request, and no admission default applies, Kubernetes copies the limit into the request.

**Choose:** explicit CPU and memory requests on every container, including sidecars, and a memory limit with tested headroom. Set CPU limits only after latency testing, since throttling can have unintended autoscaling effects.

Sources: `concepts/configuration/manage-resources-containers.md:18-23,36-67`; `tasks/run-application/horizontal-pod-autoscale.md:85-99`; `concepts/security/security-checklist.md:142-148`

## 6. HPA behaviour

**Documented:**
- **Raw formula:** `ceil(currentReplicas × current/desired)`, skipped within the default 0.1 tolerance.
- **Missing metrics:** assumed to be 100% of the desired value for scale-down and 0% for scale-up.
- **Not-yet-ready Pods:** set aside initially, then counted as 0% on scale-up. If the recalculated ratio reverses direction or falls within tolerance, nothing happens.
- **Downscale:** uses the highest recommendation from the last 300 seconds. Scale-up has no default stabilization.

*Worked example (my arithmetic):* six Pods, 60% target, four ready at 90%. The raw ratio suggests nine replicas. Counting two unready Pods as zero gives 60%, so no scaling occurs.

Rate policies, replica bounds and multiple metrics also cause differences. Slow startup therefore dampens scale-up when capacity is needed.

**Choose:** `minReplicas: 6` or more, and remove `spec.replicas` from the manifest using the documented migration, because careless removal can drop the Deployment to one Pod. **Prerequisite:** a resource metrics API, usually Metrics Server.

Sources: `tasks/run-application/horizontal-pod-autoscale.md:112-117,129-218,459-486,562-599`

## 7. Networking

**Documented:**
- Pods are non-isolated by default. Ingress and egress isolation are independent.
- Policies are additive: allowed traffic is the union, so a leftover allow-all policy defeats restrictions.
- Source egress **and** destination ingress must both allow a connection. Replies are implicitly allowed.
- Without a supporting network plugin, NetworkPolicy has **no effect**.

**Choose:** default-deny in both directions, then allow:
- approved clients → API port;
- API → database port, with matching database ingress if it runs in-cluster;
- API → cluster DNS on UDP and TCP 53.

Default-deny egress also blocks DNS unless it is allowed (inference). Policy `protocol` defaults to TCP, so specify UDP explicitly.

**Not established:** plugin support, your DNS labels, the effect on existing connections, and `ipBlock` behaviour after address rewriting.

Sources: `concepts/services-networking/network-policies.md:45-81,192-206,226-262,264-279,464-472`; `reference/kubernetes-api/policy-resources/network-policy-v1.md:207-209`; `tasks/administer-cluster/dns-debugging-resolution.md:158-174`

## 8. Secrets

**No, base64 is not sufficient.** It is reversible encoding. The docs call a base64 registry credential "obscured but not secret".

**Documented:**
- Secrets are stored unencrypted in etcd by default, and the `identity` provider adds no confidentiality.
- After enabling encryption, existing Secrets must be rewritten.
- Local keys protect against etcd compromise but not host compromise. KMS keeps the key-encryption key outside Kubernetes.
- `get`, `list` and `watch` all reveal Secret contents.
- Anyone who can create Pods, even indirectly through Deployments, can read any Secret in that namespace. They also gain the access of its ServiceAccounts.

**Choose:** remove Secrets from Git and rotate every committed credential, because etcd encryption does not protect repository copies (inference). Use KMS v2 or an external store, namespace-scoped RBAC, and tightly restricted workload creation.

**Not established:** I found no explicit guidance on Secrets in Git. The linked good-practices page did not appear in my searches.

Sources: `concepts/configuration/secret.md:35-53,305-307,667-674`; `tasks/administer-cluster/encrypt-data.md:55-73,317-335,590-607`; `tasks/administer-cluster/kms-provider.md:10-13`; `concepts/security/rbac-good-practices.md:28-33,93-108`

## 9. Storage

**Documented:** dynamically provisioned PVs inherit the class's policy, which defaults to `Delete`. Changing the class therefore affects future PVs. Existing PVs must be edited or patched individually.

| Action | `Retain` | `Delete` |
|---|---|---|
| PVC deleted | PV becomes Released; data remains; manual reclamation | PV and backing asset removed, where the plugin supports it |

Deleting or scaling down a StatefulSet does **not** delete its volumes by default. `persistentVolumeClaimRetentionPolicy` can change that through `whenDeleted` and `whenScaled`. If it deletes a PVC, the PV's reclaim policy then applies.

**Choose:** `Retain` on database PVs, both retention settings at `Retain`, and `WaitForFirstConsumer` for zonal storage. **Not established:** `Retain` is not a backup, and volumes cannot be attached across zones, so database failover needs its own design.

Sources: `concepts/storage/storage-classes.md:126-135,168-190`; `concepts/storage/persistent-volumes.md:185-210`; `concepts/workloads/controllers/statefulset.md:54-56,387-420`; `reference/labels-annotations-taints/_index.md:1118-1120`

## 10. Prioritized rollout and validation

**P0: before production**
1. Remove Secrets from Git and rotate them. Enable encryption, rewrite existing Secrets, and audit RBAC and Pod-creation rights (section 8).
2. Patch existing database PVs to `Retain`, then test a restore (section 9).
3. Confirm plugin enforcement. Stage DNS and application allow rules with default-deny, testing allowed and denied paths (section 7).
4. Set CPU requests on all containers and verify metrics (sections 5–6).
5. Configure probes, SIGTERM draining and a measured grace period (sections 3–4).

**P1: availability**

6. Apply `maxUnavailable: 0`, `maxSurge: 1`, the revised PDB and zone spreading (sections 1–2).
7. Under load, test a rollout, a drain, abrupt node loss and zone loss. Record available replicas, pending Pods and failed requests.

**P2: tuning**

8. Load-test HPA reaction, including startup delay and downscaling.

**Still requires validation, not guaranteed by these documents:**
- Whether long requests finish within the grace period, including load balancer and client behaviour.
- Whether four surviving replicas carry peak load after a zone loss, and whether spare capacity exists.
- Whether the database tolerates connections from surge, terminating and autoscaled Pods.
- Database consistency, failover and backup recovery.
- Network plugin enforcement and storage driver behaviour.

**Go/no-go:** proceed only when P0 is complete and step 7 meets your agreed availability and error targets.