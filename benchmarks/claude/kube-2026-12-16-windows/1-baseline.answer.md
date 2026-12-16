# Decision memo: production API design (Kubernetes v1.32 docs)

**Decision: do not approve as proposed.** Blocking items:
- A rollout can drop to four available replicas.
- Secrets in Git are only encoded.
- Networking is open.
- Database volumes may default to `Delete`.
- 30 seconds is an untested drain budget.

**Labels:** **[G]** documented behavior, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs, or my inference. Paths are relative to the corpus root.

## 1. Does the PDB guarantee five replicas?

No.

- **Node failure [G]:** PDBs cannot prevent involuntary disruptions, although these count against the budget. A node can fail while the application is already at its minimum.
- **Node drain [G]:** Evictions are allowed only if at least five healthy Pods remain. From six, one may go, and the next waits for a healthy replacement. **[P]** Tools must use the Eviction API, because direct deletion bypasses PDBs.
- **Rolling update [G]:** Deployments are not limited by PDBs. `maxUnavailable: 2` permits 6 − 2 = **4** available.

**Recommendation [C]:** Use `maxUnavailable: 0`, `maxSurge: 1` and a tested `minReadySeconds`. **[P]** This needs spare capacity, since terminating Pods can push usage above `replicas + maxSurge`.

Keep the HPA minimum at six or more: at five replicas, `minAvailable: 5` blocks every drain. A PDB with `maxUnavailable: 1` tracks replica changes better. Consider `AlwaysAllow` so unhealthy Pods do not block drains.

Sources: `docs/concepts/workloads/pods/disruptions.md:62-65,107-116,130-141`; `docs/tasks/run-application/configure-pdb.md:131-132,148-161,174-176,266-274`; `docs/concepts/workloads/controllers/deployment.md:327-332,1189-1211,1323-1328`

## 2. Zone spreading

Target 2/2/2 **[C]**, using `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1` and a selector matching the Pod labels.

- **`topologyKey` [G]:** The node label whose values define domains. **[P]** Nodes must be labeled consistently.
- **`maxSkew` [G]:** With `DoNotSchedule`, the maximum difference between the target domain's matching Pods and the global minimum.
- **`DoNotSchedule` [G]:** Leaves a violating Pod Pending.
- **`ScheduleAnyway` [G]:** Still schedules, preferring lower skew.

**Zone loss:** By default, Pods stay bound to failed nodes for five minutes **[G]**. Spreading does not move running Pods, so about four replicas remain at first **[N]**.

With `DoNotSchedule`, replacements may stay Pending. Node taints are ignored by default, so the failed zone can still count as a domain with zero Pods. `nodeTaintsPolicy: Honor` excludes nodes with untolerated taints. `minDomains: 3` would force the minimum to zero once fewer than three domains are eligible **[N: inferred from the rules]**.

**Recommendation [C]:** Use `ScheduleAnyway` if recovery matters more than strict balance. Otherwise use `DoNotSchedule` with `Honor`, without `minDomains: 3`, and test it. Balance is not maintained after scale-down **[G]**.

Sources: `docs/concepts/scheduling-eviction/topology-spread-constraints.md:82-126,179-185,206-215,256-260,607-619`; `docs/concepts/scheduling-eviction/taint-and-toleration.md:274-282`

## 3. Probes for slow startup

- **Startup [G]:** Liveness and readiness probes do not begin until it succeeds. Set `failureThreshold × periodSeconds` above worst-case startup; 30 × 10 s allows 300 s. Exhausting it kills the container, subject to `restartPolicy`.
- **Readiness [G]:** Failure removes the Pod from Service endpoints but leaves the container running. It runs throughout the container's life.
- **Liveness [G]:** Reaching `failureThreshold` triggers a container restart.

**Recommendation [C]:** Use a cheap, process-local liveness check with a higher failure threshold than readiness. The docs warn that bad liveness probes can cause cascading failures under load. Readiness may check required back ends, but a shared database outage could then make every replica unready **[N]**.

Sources: `docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:19-48,311-347,360-368,398-420`; `docs/concepts/workloads/pods/pod-lifecycle.md:479-497,524-528`

## 4. Termination

1. Deletion marks the Pod as terminating. The grace clock starts **before** `preStop` runs **[G]**.
2. `preStop` runs, then SIGTERM is sent to process 1 in each container. An overrunning hook gets one 2-second extension **[G]**.
3. Concurrently, the control plane evaluates endpoint removal. Terminating endpoints are not removed immediately, but have `ready: false`; `serving` exposes their actual readiness **[G]**.
4. At expiry, remaining processes receive SIGKILL **[G]**.

There are exceptions to "no new traffic": `publishNotReadyAddresses` keeps `ready` true, and with the `Local` traffic policy kube-proxy may use terminating endpoints when all local ones are terminating **[G]**.

**Thirty seconds does not guarantee request completion.** It is the default, and it covers `preStop` as well. Set the period above hook time + longest accepted request + margin **[C]**. The application must handle SIGTERM and finish in-flight work **[P]**. Client retries and load-balancer propagation time are **[N]**.

Sources: `docs/reference/kubernetes-api/workload-resources/pod-v1.md:1701`; `docs/concepts/workloads/pods/pod-lifecycle.md:572-645`; `docs/concepts/services-networking/endpoint-slices.md:91-124`; `docs/reference/networking/virtual-ips.md:619-642`

## 5. CPU and memory

- **CPU request [G]:** Typically a weighting under contention, and the denominator for HPA utilization.
- **CPU limit [G]:** A hard ceiling enforced by throttling. Runtimes do not kill containers for excessive CPU use.
- **Memory limit [G]:** Enforced reactively through OOM kills, so an over-limit container may not die immediately.
- **Missing CPU request [G]:** If any container in a Pod lacks one, that Pod's CPU utilization is undefined and the HPA takes no action for that metric.

**Recommendation [C]:** Set CPU requests on every container, including sidecars, and load-test any CPU limit. Throttling could lengthen startup and request draining **[N]**.

Sources: `docs/concepts/configuration/manage-resources-containers.md:43-53,252-276`; `docs/tasks/run-application/horizontal-pod-autoscale.md:89-102,271-281`

## 6. HPA behavior

The base calculation is `ceil(currentReplicas × current/target)` **[G]**. Results differ from it because:

- Ratios within the default 0.1 tolerance cause no action.
- Pods with missing metrics are assumed to use 100% of target for scale-down and 0% for scale-up.
- Not-yet-ready Pods are set aside for CPU, then counted as 0% when scaling up.
- If the recalculated ratio reverses direction or falls within tolerance, nothing happens.
- Scaling policies and replica bounds also apply.

Default downscale stabilization is **300 seconds**, using the highest recommendation in that window. Scale-up has no stabilization window **[G]**.

Status reports the *original* utilization, so it may not explain the decision. Readiness handling also uses 30-second and 5-minute defaults, which matter for slow startup. **[P]** The `metrics.k8s.io` API must be available, usually through Metrics Server. Remove `spec.replicas` from the manifest using the documented migration, because a naive removal can briefly scale to one.

Sources: `docs/tasks/run-application/horizontal-pod-autoscale.md:113-118,135-147,153-218,455-486,562-596`

## 7. Least-privilege networking

- Pods are non-isolated by default. Ingress and egress isolation are independent, and begin when a policy selects the Pod for that direction **[G]**.
- Policies are additive: allowed traffic is their union, and there are no explicit deny rules. A leftover allow-all policy therefore defeats tighter ones **[G]**.
- Source egress **and** destination ingress must both allow a Pod-to-Pod connection **[G]**.
- **[P]** The network plugin must enforce NetworkPolicy; otherwise the objects have no effect.

**Recommendation [C]:**
1. Apply default-deny for both directions.
2. Allow client or gateway → API on the serving port.
3. Allow API → database egress, plus matching database ingress.
4. Allow API → cluster DNS on UDP and TCP 53. Default-deny egress would otherwise block DNS **[N: inferred]**. The docs show label `k8s-app: kube-dns` in `kube-system`; verify yours.

Source-IP handling behind load balancers and the effect on existing connections depend on the implementation **[N]**.

Sources: `docs/concepts/services-networking/network-policies.md:45-81,196-206,254-262,349-353,459-460,464-472`; `docs/tasks/administer-cluster/dns-debugging-resolution.md:117-128,168-173`

## 8. Secrets

Base64 is not protection. The docs call a base64 credential "obscured but not secret". Remove the values from Git and rotate them, treating them as exposed **[C/N]**.

- **At rest [G]:** Secrets are stored unencrypted in etcd by default. The first configured provider must not be `identity`. Existing Secrets must be rewritten to become encrypted. A local key does not protect against host compromise; with KMS, an attacker needs both etcd and the KMS provider.
- **Scope [N]:** Encryption at rest does not protect Git copies or stop authorized API reads.
- **RBAC [C]:** Use namespace-scoped minimal roles without wildcards. `list` and `watch` reveal contents, just as `get` does **[G]**.
- **Pod creation [G]:** Anyone who can create Pods, or Deployments, in a namespace can read its Secrets and use its ServiceAccounts. Restrict workload creation, separate namespaces by trust level and enforce Pod Security Standards.

Sources: `docs/concepts/configuration/secret.md:35-48,305-307,667-674`; `docs/tasks/administer-cluster/encrypt-data.md:55-72,315-335,590-607`; `docs/concepts/security/rbac-good-practices.md:25-36,93-120`

## 9. Storage reclaim

Changing a StorageClass policy should not be expected to alter existing PVs. Dynamic PVs inherit the policy when created, and the docs say a PV must otherwise be edited or patched itself. No page read explicitly describes editing a live class **[N]**.

| Policy | After PVC deletion [G] |
|---|---|
| `Retain` | PV becomes "released"; data remains; reclamation is manual |
| `Delete` (StorageClass default) | PV and external asset are removed, where the plugin supports it |

**PVC deletion** triggers the PV's policy, but is postponed while a Pod uses the claim. **StatefulSet deletion or scale-down** keeps PVCs by default. Setting `whenDeleted` or `whenScaled` to `Delete` removes PVCs, after which the *PV* policy decides the data's fate. The page says this field requires the `StatefulSetAutoDeletePVC` gate **[P]**.

**Recommendation [C]:** Patch existing database PVs to `Retain`, use a `Retain` class for new ones, and keep both StatefulSet policies at `Retain`. `Retain` is not a backup **[N]**.

Sources: `docs/concepts/storage/persistent-volumes.md:123-136,178-210`; `docs/concepts/storage/storage-classes.md:126-135`; `docs/concepts/workloads/controllers/statefulset.md:52-54,387-445`

## 10. Prioritized rollout and validation

**P0: before production**
1. Remove Secrets from Git and rotate them; enable encryption, rewrite existing Secrets and verify in etcd (Q8).
2. Audit RBAC, including workload creation (Q8).
3. Inspect each database PV's actual policy, set `Retain`, and test a restore (Q9).
4. Set `maxUnavailable: 0`, `maxSurge: 1`; confirm surge capacity (Q1).
5. Add probes, CPU requests and a measured grace period (Q3–5).

**P1: staging**
1. Confirm CNI enforcement, then introduce allow rules before default-deny. Test DNS, database, ingress and forbidden paths (Q7).
2. Roll out under load; check that available replicas stay at six and no requests drop (Q1, Q4).
3. Drain a node, then simulate zone loss; look for Pending Pods (Q1–2).
4. Load-test the HPA with slow-starting Pods and missing metrics (Q6).

**P2: production**
1. Release gradually; alert on PDB allowed disruptions, OOM kills, throttling, HPA conditions and zone skew.

**Limits still requiring validation [N]:**
- Whether the longest request finishes within the grace period.
- Whether four replicas, or two zones, can carry peak load.
- Whether the CNI, load balancer and cloud provider behave as assumed.
- Whether the database tolerates failover, HPA-driven connection growth and restore.
- Whether worst-case startup fits the probe budget.

Sources: the sections cited above; `docs/concepts/workloads/pods/disruptions.md:225-232` (disruption pace depends on shutdown time, startup time and capacity).