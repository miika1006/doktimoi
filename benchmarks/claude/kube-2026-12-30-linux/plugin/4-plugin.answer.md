# Decision memo: production API design (Kubernetes v1.32)

**Decision: do not approve as proposed.** The rollout setting contradicts the availability target, and the network and Secret handling are not least-privilege. Shutdown, probes, autoscaling and storage need explicit configuration and testing.

Paths are relative to `/tmp/document-task-78SApJ/docs/`. "Inference" marks my reasoning rather than a documented statement.

## 1. Disruption budget

**No, `minAvailable: 5` does not guarantee five replicas in all three cases.**

- **Node failure:** not prevented. Involuntary disruptions count against the budget, but a PDB cannot stop them. [`concepts/workloads/pods/disruptions.md:130-131`; `tasks/run-application/configure-pdb.md:148-155`]
- **Node drain:** protected when the tool uses the Eviction API. `kubectl drain` retries rejected evictions; directly deleting Pods or Deployments does not follow that path. [`concepts/workloads/pods/disruptions.md:107-116`]
- **Rolling update:** not limited by the PDB, although unavailable Pods count against it. [`concepts/workloads/pods/disruptions.md:133-136`] With six replicas, `maxUnavailable: 2` permits four available.

**Configuration:** use `maxUnavailable: 0, maxSurge: 1`. This is valid because only one of them may be zero. [`concepts/workloads/controllers/deployment.md:1191-1209`] It needs spare capacity, and terminating Pods can push usage above `replicas + maxSurge`. [`concepts/workloads/controllers/deployment.md:327-332`]

With HPA, prefer PDB `maxUnavailable: 1`, which follows replica changes. A fixed `minAvailable` equal to the replica count blocks drains. [`tasks/run-application/configure-pdb.md:157-176`] Set HPA `minReplicas: 6` if five is the floor (inference). Consider `unhealthyPodEvictionPolicy: AlwaysAllow`, so broken Pods do not block drains. [`concepts/workloads/pods/disruptions.md:138-141`]

## 2. Zone spread

Target 2/2/2 with `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1` and a selector matching the API Pods.

- `topologyKey` names the node label whose values define domains.
- Under `DoNotSchedule`, `maxSkew` caps the difference between a target domain and the global minimum. Violating Pods are not scheduled.
- `ScheduleAnyway` only prioritizes lower skew. [`concepts/scheduling-eviction/topology-spread-constraints.md:82-127`]

**Zone loss:** 2/2/2 leaves about four Pods, below five (inference). Pods normally stay bound to not-ready or unreachable nodes for five minutes. [`concepts/scheduling-eviction/taint-and-toleration.md:275-283`]

Replacement then depends on whether the failed zone still counts. Node taints are ignored by default, so its nodes can remain in the calculation. [`concepts/scheduling-eviction/topology-spread-constraints.md:179-187`] A strict constraint may therefore leave replacements Pending (inference). `minDomains: 3` also treats the minimum as zero when fewer than three domains are eligible. [`concepts/scheduling-eviction/topology-spread-constraints.md:96-114`]

**Choice:** use `ScheduleAnyway` if recovering capacity matters more than strict balance; otherwise use `DoNotSchedule` and accept Pending Pods. To keep five Pods through a zone loss, run at least eight, spread 3/3/2 (inference). Balance is not guaranteed after Pods are removed. [`concepts/scheduling-eviction/topology-spread-constraints.md:607-612`]

## 3. Probes

- **Startup:** set `failureThreshold × periodSeconds` above worst-case startup time. Liveness and readiness probes begin only after it succeeds. If it never succeeds, the container is killed and follows `restartPolicy`. [`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35,313-347`]
- **Readiness:** failure removes the Pod from Service endpoints; it does not restart the container. [`concepts/workloads/pods/pod-lifecycle.md:485-490`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:413-420`]
- **Liveness:** failure kills the container, subject to restart policy. [`concepts/workloads/pods/pod-lifecycle.md:479-483`] Bad liveness probes can cause cascading failures. [`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:37-48`]

Keep database availability out of liveness, since restarting the API would not repair the database (inference).

## 4. Termination

1. The deletion deadline is recorded, and the grace-period countdown starts **before** `preStop` runs. [`reference/kubernetes-api/workload-resources/pod-v1.md:1008`]
2. `preStop` runs, then the main process receives TERM. If the hook is still running at expiry, the kubelet requests a one-off two-second extension.
3. Concurrently, the control plane updates endpoints. Terminating endpoints are not removed immediately, but report `ready: false`; `serving` exposes actual readiness for draining.
4. At expiry, remaining processes receive SIGKILL. [`concepts/workloads/pods/pod-lifecycle.md:583-642`]

**Thirty seconds is a limit, not a completion guarantee.** Set the grace period above `preStop` time plus the longest permitted request plus margin, and make the application drain on SIGTERM (inference). Node-pressure eviction can ignore the configured period; hard thresholds use zero seconds. [`concepts/scheduling-eviction/node-pressure-eviction.md:32-36`]

One exception to "no new traffic": with a `Local` traffic policy, kube-proxy forwards to terminating endpoints when all local endpoints are terminating. [`reference/networking/virtual-ips.md:625-632`]

## 5. Resources

- **CPU request:** the denominator for HPA utilization. [`tasks/run-application/horizontal-pod-autoscale.md:89-97`]
- **CPU limit:** a hard limit enforced by throttling.
- **Memory limit:** enforced reactively by OOM kills, so an over-limit container may not die immediately. [`concepts/configuration/manage-resources-containers.md:43-53`]
- **Missing CPU request:** if any relevant container lacks one, the Pod's utilization is undefined and HPA takes no action for that metric. [`tasks/run-application/horizontal-pod-autoscale.md:99-102`]
- **Exception:** if a limit exists and no admission-time default applies, Kubernetes copies the limit into the request. [`concepts/configuration/manage-resources-containers.md:63-67`]

Set explicit requests on every container, including sidecars. CPU limits can have unintended autoscaling effects, so load-test them. [`concepts/security/security-checklist.md:142-148`]

## 6. HPA behavior

**Prerequisite:** a resource metrics API, usually Metrics Server, which is launched separately. [`tasks/run-application/horizontal-pod-autoscale.md:113-118`]

The raw calculation is `ceil(currentReplicas × current/desired)`. Results differ because:

- Ratios within the default 0.1 tolerance cause no action. [`tasks/run-application/horizontal-pod-autoscale.md:131-147`]
- Pods with missing metrics are assumed to use 100% of the target for scale-down and 0% for scale-up.
- Not-yet-ready Pods count as 0% when scaling up.
- If the recalculated ratio reverses direction or falls within tolerance, nothing happens. Status still shows the original average. [`tasks/run-application/horizontal-pod-autoscale.md:157-202`]
- Downscaling uses the highest recommendation from the previous five minutes by default. [`tasks/run-application/horizontal-pod-autoscale.md:213-218`]
- Default scale-up is limited to the greater of four Pods or 100% per 15 seconds. [`tasks/run-application/horizontal-pod-autoscale.md:461-486`]

The CPU initialization period defaults to five minutes, so compare it with actual startup time. [`tasks/run-application/horizontal-pod-autoscale.md:167-179`]

Remove `spec.replicas` from the manifest using the documented migration; simply deleting it can temporarily reduce the Deployment to one Pod. [`tasks/run-application/horizontal-pod-autoscale.md:564-592`]

## 7. Networking

**Prerequisite:** a network plugin that enforces NetworkPolicy. Without one, policies have no effect. [`concepts/services-networking/network-policies.md:45-49`]

Ingress and egress isolation are independent. A Pod is isolated in a direction once a policy selects it for that direction. Policies are additive, and both source egress and destination ingress must allow a connection. [`concepts/services-networking/network-policies.md:51-81`]

Apply default-deny for both directions, then allow:

- approved clients → API port;
- API egress → database port, **and** database ingress ← API;
- API egress → cluster DNS. The documented DNS Service exposes 53/UDP and 53/TCP. [`tutorials/services/connect-applications-service.md:223-233`] Default-deny plus a DNS allowance is the documented multi-tenant pattern. [`concepts/security/multi-tenancy.md:215-220`]

Remove any allow-all policy, because additional policies cannot override it. [`concepts/services-networking/network-policies.md:224-252`] NetworkPolicy does not provide TLS. [`concepts/services-networking/network-policies.md:440-462`]

## 8. Secrets

**No, base64 is not sufficient.** The docs describe a base64 credential as "obscured but not secret". [`concepts/configuration/secret.md:305-307`] Treat every credential committed to Git as exposed: rotate it and remove it from the repository (inference; I found no Git-specific guidance).

- **At rest:** Secrets are unencrypted in etcd by default. [`concepts/configuration/secret.md:36-48`] KMS v2 keeps the key-encryption key outside Kubernetes, while local keys do not protect against control-plane host compromise. Existing Secrets must be rewritten to become encrypted. [`tasks/administer-cluster/encrypt-data.md:315-335,590-608`]
- **RBAC:** use namespace-scoped, minimal roles without wildcards. `get`, `list` and `watch` all reveal contents. [`concepts/security/rbac-good-practices.md:27-35,93-98`]
- **Pod creation:** creating Pods or Deployments implicitly grants access to the namespace's Secrets and service-account permissions. Restrict it and separate trust levels by namespace. [`concepts/security/rbac-good-practices.md:100-120`]

Encryption at rest does not restrict authorized API readers (inference).

## 9. Storage

A class's `reclaimPolicy` is applied to PVs it dynamically creates, defaulting to `Delete`. [`concepts/storage/storage-classes.md:126-135`] **Changing the class therefore should not alter existing PVs (inference); edit or patch each PV.** [`concepts/storage/persistent-volumes.md:203-210`] I did not find whether the class field can be edited in place.

| Action | Result |
|---|---|
| Delete PVC, PV is `Delete` | PV and external storage are removed, where the plugin supports it |
| Delete PVC, PV is `Retain` | PV is "released"; data remains; manual reclamation is needed |
| Delete or scale down StatefulSet | PVCs are retained by default |
| StatefulSet retention set to `Delete` | Affected PVCs are deleted, then the PV policy applies (last step inferred) |

[`concepts/storage/persistent-volumes.md:185-210`; `concepts/workloads/controllers/statefulset.md:387-424`]

Use `Retain` for database PVs. It is not a backup (inference). For zonal storage use `WaitForFirstConsumer`, if the CSI driver supports it; `Immediate` can produce unschedulable Pods. [`concepts/storage/storage-classes.md:171-197`]

## 10. Prioritized checklist

**Before launch (blocking)**
1. Rotate the Git credentials, enable encryption, rewrite existing Secrets and audit RBAC.
2. Patch database PVs to `Retain`, then test backup and restore.
3. Set `maxUnavailable: 0, maxSurge: 1`, and align the PDB with HPA `minReplicas`.
4. Configure probes from measured startup times and the grace period from measured request durations.
5. Set resource requests and confirm that metrics are available.

**Staging validation**

6. Apply zone spread; confirm surge capacity.
7. Introduce network policies; test allowed **and** denied paths, including DNS.
8. Under load, test a rollout, a node drain, an abrupt node failure and a zone loss. Record available replicas and failed requests.
9. Test scale-up during slow startup and scale-down during long requests.

**Production**

10. Release gradually, with rollback criteria for errors, latency, Pending Pods, OOM kills and throttling.

**Not established by these documents**
- That long requests finish, or that clients retry safely.
- That four or five replicas can carry peak load.
- That the database tolerates the connections added by HPA and surge Pods.
- That the installed CNI, CSI driver and load balancer behave as required.
- That database failover, backups and restores work.