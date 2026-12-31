# Decision memo: production API design review

**Decision: do not approve as proposed.** The rollout settings contradict the availability target, 30 seconds is an unproven drain time, and the network and Secret handling are unsafe.

Paths are relative to `docs/`. **[G]** = documented behavior, **[C]** = configuration choice, **[P]** = prerequisite, **[N]** = not established by the docs. Unlabelled recommendations are my judgment.

## 1. Disruption budget and rollout

No, `minAvailable: 5` does not guarantee five replicas in all three cases.

- **Node failure:** PDBs cannot prevent involuntary disruptions, though these count against the budget [G]. A node hosting two replicas can take you to four.
- **Node drain:** Eviction is allowed only if five healthy Pods remain, so normally one at a time [G]. This requires tools that use the Eviction API; direct deletion bypasses PDBs [P].
- **Rolling update:** Deployments are not limited by PDBs [G]. `maxUnavailable: 2` permits four available.

Use `maxUnavailable: 0`, `maxSurge: 1` [C], with spare capacity for the extra Pod and for terminating Pods [P]. Prefer PDB `maxUnavailable: 1`, which tracks replica changes, and set HPA `minReplicas` to at least 6. If the HPA scaled to five, `minAvailable: 5` would block every drain.

Sources: `tasks/run-application/configure-pdb.md:131-161,174-176`; `concepts/workloads/pods/disruptions.md:62-65,107-116,130-136`; `concepts/workloads/controllers/deployment.md:327-332,1191-1211`

## 2. Zone spreading

Target 2/2/2, using [C]:

- **`topologyKey: topology.kubernetes.io/zone`:** nodes sharing a label value form one domain. Nodes must be labelled consistently [P].
- **`maxSkew: 1`:** with `DoNotSchedule`, this caps the difference between the target zone's matching Pods and the global minimum.
- **`DoNotSchedule`** leaves violating Pods Pending. **`ScheduleAnyway`** only prefers lower skew.

Add a `ScheduleAnyway` constraint on `kubernetes.io/hostname`, and `matchLabelKeys: [pod-template-hash]` so each revision spreads separately.

**Zone loss:** 2/2/2 drops to about four serving replicas. By default, Pods stay bound to failed nodes for five minutes. Replacement then depends on capacity and on how the dead zone is counted:

- `nodeTaintsPolicy` defaults to `Ignore`, so tainted nodes still count. An empty failed zone can hold the minimum at zero and leave replacements Pending (my inference).
- `Honor` excludes nodes with untolerated taints.
- `minDomains: 3` would also force the minimum to zero if only two eligible domains remain, so avoid it here.

I recommend `DoNotSchedule` with `nodeTaintsPolicy: Honor`, or `ScheduleAnyway` if recovery matters more than balance. Constraints are not re-enforced when Pods are removed.

Sources: `concepts/scheduling-eviction/topology-spread-constraints.md:82-148,179-185,256-260,350-354,605-623`; `concepts/scheduling-eviction/taint-and-toleration.md:274-282`; `concepts/architecture/nodes.md:237-261`

## 3. Probes

- **Startup:** use the same endpoint as liveness, with `failureThreshold × periodSeconds` above worst-case startup. Exhausting it kills the container, subject to `restartPolicy`.
- **Readiness:** test the ability to serve. Failure makes the Pod unready and removes it from Service endpoints; it does **not** restart the container.
- **Liveness:** test only unrecoverable failure, such as deadlock. Reaching the failure threshold triggers a restart.

Liveness and readiness start only after the startup probe succeeds [G]. Keep the database out of liveness: a database outage could otherwise restart every replica. Poor liveness probes can cause cascading failures. Readiness may check strict dependencies, but a shared database failure could then remove all endpoints (inference). Actual thresholds need measurement [N].

Sources: `concepts/workloads/pods/pod-lifecycle.md:479-497,524-528,551-557`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-47,311-347,398-422`

## 4. Termination

1. The Pod is marked Terminating and the grace-period clock starts, **before** `preStop` runs.
2. The kubelet runs `preStop`, then has SIGTERM sent to each container's process 1. Without sidecars, order across containers is arbitrary.
3. Concurrently, the control plane updates EndpointSlices. Terminating endpoints may remain listed but have `ready: false`; `serving` shows actual readiness. The one `ready` exception is `publishNotReadyAddresses`.
4. At expiry, remaining processes receive SIGKILL. A still-running `preStop` gets a single two-second extension.

**Thirty seconds is a limit, not a completion guarantee.** Set the period above `preStop` + longest permitted request + margin [C]. The application must handle SIGTERM, stop accepting work, and drain. Because endpoint updates run concurrently, some new requests may still arrive after termination starts (inference). Client and load-balancer behavior is [N].

Sources: `concepts/workloads/pods/pod-lifecycle.md:572-645`; `reference/kubernetes-api/workload-resources/pod-v1.md:1008`; `concepts/services-networking/endpoint-slices.md:91-124`

## 5. CPU and memory

- **CPU request:** used for scheduling, typically as a weight under contention, and as the HPA utilization denominator.
- **CPU limit:** a hard ceiling enforced by throttling. Runtimes do not kill containers for excessive CPU use.
- **Memory limit:** enforced reactively by OOM kills, so an overrun may not be killed immediately.

If any container in a Pod lacks the relevant request, that Pod's CPU utilization is undefined and the HPA takes no action for that metric. One exception: if a limit is set without a request, and no admission default applies, Kubernetes copies the limit as the request.

Set CPU requests on every container, including sidecars, and set memory requests and limits from load tests. Use CPU limits cautiously, since throttling may lengthen startup and requests (inference).

Sources: `concepts/configuration/manage-resources-containers.md:43-67,232-276`; `tasks/run-application/horizontal-pod-autoscale.md:89-102`

## 6. HPA behavior

The base calculation is `ceil(currentReplicas × current/target)`: six Pods at 90% against a 60% target suggests nine. The result can differ because [G]:

- Changes within the default 0.1 tolerance are skipped.
- Pods with missing metrics are assumed to use 100% of target when scaling down and 0% when scaling up.
- Not-yet-ready Pods are set aside, then counted at 0% for scale-up.
- If the recalculated ratio reverses direction or falls within tolerance, no action occurs.
- Scaling policies and replica bounds also apply.

The default 300-second downscale window uses the **highest** recommendation in that period. Scale-up has no default stabilization window.

Slow startup matters: readiness defaults are a 30-second initial delay and a five-minute CPU initialization period. The Metrics API is required, usually through a separately installed Metrics Server [P]. Remove `spec.replicas` from the manifest using the documented migration, because careless removal can temporarily drop the Deployment to one Pod. Whether CPU tracks load for long, possibly I/O-bound requests is [N].

Sources: `tasks/run-application/horizontal-pod-autoscale.md:113-118,131-218,455-486,562-589`

## 7. Networking

Pods are non-isolated in both directions by default. Apply default-deny for ingress and egress, then allow:

- **API ingress:** only from approved clients, on the serving port.
- **API egress:** only to the database port and DNS.
- **Database ingress:** only from API Pods, plus any required replication or administration traffic.

Policies are additive, so an existing broad allow defeats a narrower rule. Both the source's egress and the destination's ingress must permit a Pod-to-Pod connection; replies are implicitly allowed. Traffic from a Pod's own node is always allowed.

For DNS, allow UDP and TCP 53 to the cluster DNS Pods. Combine `namespaceSelector` and `podSelector` in **one** peer entry; separate entries mean OR. Verify the labels locally.

A network plugin that enforces NetworkPolicy is mandatory; otherwise policies have no effect [P]. Policies provide no TLS, and their effect on existing connections is implementation-defined.

Sources: `concepts/services-networking/network-policies.md:33-81,153-188,254-262,362-394,438-472`; `tasks/administer-cluster/dns-debugging-resolution.md:112-174`

## 8. Secrets

No. Base64 is a serialization format, not encryption. Remove these values from Git and its history, and **rotate them**. Encryption at rest protects API data in etcd, not Git copies.

- **Encryption at rest:** Secrets are unencrypted in etcd by default. Configure a non-`identity` provider first in the list, use identical configuration on all API servers, rewrite existing Secrets, and verify in etcd. KMS v2 avoids keeping the key-encryption key on the host; local keys do not protect against host compromise.
- **RBAC:** use namespaced, minimal grants. `list` and `watch` reveal contents, as `get` does.
- **Pod creation:** anyone who can create Pods or Deployments in a namespace can read its Secrets and use its ServiceAccounts. Restrict workload creation and separate trust levels by namespace.

Sources: `concepts/configuration/secret.md:35-51,667-674`; `reference/kubernetes-api/config-and-storage-resources/secret-v1.md:45-47`; `tasks/administer-cluster/encrypt-data.md:55-73,277-335,503-607`; `concepts/security/rbac-good-practices.md:25-36,93-120`

## 9. Storage

Dynamically provisioned PVs inherit the class's policy, `Delete` by default. Changing the class therefore should not alter existing PVs; edit or patch each PV. This is inferred from the inheritance text, and the corpus does not establish whether the class field can be edited in place [N].

After PVC deletion:

- **`Delete`:** removes the PV and backing asset, where the plugin supports it.
- **`Retain`:** keeps the PV as "released", needing manual reclamation. It is not a backup.

PVC deletion is postponed while a Pod uses the claim. By contrast, deleting or scaling down a StatefulSet retains PVCs by default. Setting `whenDeleted` or `whenScaled` to `Delete` removes the PVCs, after which the PV policy applies.

Use `Retain` for database PVs. Consider `WaitForFirstConsumer` for zonal storage, if the driver supports it.

Sources: `concepts/storage/persistent-volumes.md:123-136,178-210`; `concepts/storage/storage-classes.md:126-135,171-199`; `concepts/workloads/controllers/statefulset.md:52-54,387-423`

## 10. Prioritized checklist

**Before launch (blocking)**
1. Rotate exposed credentials, encrypt Secrets, and restrict RBAC.
2. Patch database PVs to `Retain`; complete a backup and restore test.
3. Set the rollout strategy, PDB, and HPA minimum from Q1.
4. Add probes and resource requests; confirm metrics are available.
5. Set the grace period from measured request durations.

**In staging**

6. Apply network policies; test allowed **and** denied paths, including DNS.
7. Roll out under load; confirm at least six available Pods and no dropped requests.
8. Drain a node, then simulate node and zone loss.
9. Load-test scale-up and scale-down, including database connection counts.

**In production**

10. Release gradually, with alerts on availability, throttling, OOM kills, Pending Pods, and stalled rollouts.

**Not guaranteed by these documents:**
- Long requests finish within any chosen grace period.
- Four surviving replicas can carry peak load, or surviving zones have spare capacity.
- The database fails over correctly, stays consistent, or tolerates HPA-driven connections.
- The installed CNI, CSI driver, and load balancer behave as required.
- Backups can be restored.