# Decision memo: production API design (Kubernetes v1.32 docs)

**Decision: do not approve as proposed.** `maxUnavailable: 2` permits four available Pods, base64 in Git exposes credentials, and 30 seconds is not shown to cover long requests. Approve after the changes below.

Paths are relative to `docs/`. **Documented** means stated behavior, **Configure** a choice, **Prerequisite** a dependency, and **Not established** a gap in the docs. Items marked *inference* are my reasoning from the cited text.

## 1. Disruption budget

**Documented:**
- **Node failure:** not prevented. Involuntary disruptions count against the budget but can still take availability below it.
- **Node drain:** protected only when the tool uses the Eviction API. With six healthy Pods, one eviction is allowed; further ones are refused until a replacement is Ready. Direct deletion bypasses PDBs.
- **Rolling update:** not limited by the PDB. The Deployment strategy governs, so `maxUnavailable: 2` allows 6 − 2 = 4.

**Configure:** `maxUnavailable: 0`, `maxSurge: 1`, and a nonzero `minReadySeconds`. Keep at least six HPA replicas: at five, `minAvailable: 5` blocks drains. A PDB with `maxUnavailable: 1` tracks replica changes automatically.

**Prerequisite:** spare capacity for the surge Pod and for terminating Pods, which are not counted as available.

Sources: `concepts/workloads/pods/disruptions.md:62-65,107-116,130-136`; `tasks/run-application/configure-pdb.md:131-132,148-161,174-176`; `concepts/workloads/controllers/deployment.md:327-332,1189-1211,1323-1328`

## 2. Zone spreading

**Configure:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, and a selector matching the Pod labels, targeting 2/2/2. Add `matchLabelKeys: [pod-template-hash]` so each revision spreads separately.

**Documented:**
- `topologyKey` names the node label that defines a domain.
- Under `DoNotSchedule`, `maxSkew` caps the difference between the target domain and the global minimum; violating Pods stay Pending.
- `ScheduleAnyway` only prefers lower skew.
- Constraints act at scheduling time. Balance is not maintained when Pods are removed.

**Zone loss:** about two of six replicas go, breaching five. By default, Pods stay bound to failed nodes for five minutes. *Inference:* `nodeTaintsPolicy` defaults to `Ignore`, so failed nodes still count; an empty failed zone sets the minimum to zero, and `DoNotSchedule` blocks a third Pod in each surviving zone. `Honor` can exclude the tainted zone, but `minDomains: 3` would again force a zero minimum.

**Recommendation:** use `ScheduleAnyway` if recovery matters more than strict balance. Otherwise use `DoNotSchedule` with `Honor`, without `minDomains: 3`, and test it. To keep five Pods through a zone loss, *inference:* run at least nine, spread 3/3/3, which leaves six.

**Prerequisite:** consistent node labels and spare capacity in surviving zones.

Sources: `concepts/scheduling-eviction/topology-spread-constraints.md:82-148,179-185,256-260,292-300,605-619`; `concepts/scheduling-eviction/taint-and-toleration.md:241-243,274-282`; `concepts/architecture/nodes.md:253-267`

## 3. Probes

**Configure:**
- **Startup:** same endpoint as liveness, with `failureThreshold × periodSeconds` above worst-case startup. The docs' 30 × 10 allows 300 seconds.
- **Readiness:** a separate endpoint reporting ability to serve. It may check required back ends, but *inference:* a shared database outage could then make every replica unready.
- **Liveness:** detect only unrecoverable failure, such as deadlock. Avoid database checks here.

**Documented:**
- Readiness and liveness probes, including their initial delays, begin only after startup succeeds.
- Readiness failure removes the Pod from Service endpoints but leaves the container running.
- Startup or liveness failure at the threshold kills the container, subject to `restartPolicy`.

**Not established:** your worst-case startup time. Badly designed liveness probes can cause cascading failures under load.

Sources: `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-48,313-347,398-422`; `concepts/workloads/pods/pod-lifecycle.md:479-497,524-528`

## 4. Termination

**Documented order:**
1. Deletion is recorded with a grace period, and the clock starts **before** `preStop` runs.
2. `preStop` runs. If it is still running at expiry, the kubelet requests a one-off two-second extension.
3. SIGTERM goes to process 1 in each container. Without sidecars, order across containers is arbitrary.
4. In parallel with local shutdown, the control plane updates endpoints. Terminating endpoints are not removed immediately; they show `ready: false`, while `serving` reports actual readiness.
5. At expiry, remaining processes receive SIGKILL.

**30 seconds is a limit, not a completion guarantee.** `preStop` and request draining share it.

**Configure:** a grace period above `preStop` time + longest accepted request + margin. The application must handle SIGTERM by finishing open requests.

**Not established:** how quickly every proxy, load balancer or keep-alive client stops sending traffic.

Sources: `reference/kubernetes-api/workload-resources/pod-v1.md:1008`; `concepts/workloads/pods/pod-lifecycle.md:572-577,581-645`; `concepts/services-networking/endpoint-slices.md:93-106`

## 5. CPU and memory

**Documented:**
- **CPU request:** used for scheduling, typically as a weight under contention, and as the HPA utilization denominator.
- **CPU limit:** a hard ceiling enforced by throttling. Runtimes do not kill containers for excessive CPU use.
- **Memory limit:** enforced reactively through OOM kills, so a container may briefly exceed it.
- **Missing CPU request:** if any container lacks the relevant request, Pod utilization is undefined and the HPA takes no action for that metric. However, a CPU limit without a request is copied into the request unless admission has set a default.

**Configure:** explicit CPU requests on every container, including sidecars, plus memory requests and limits. Load-test any CPU limit: throttling can distort autoscaling.

Sources: `concepts/configuration/manage-resources-containers.md:43-53,63-67,232-236,252-276`; `tasks/run-application/horizontal-pod-autoscale.md:89-102,271-274`; `concepts/security/security-checklist.md:142-148`

## 6. HPA behavior

**Documented:**
- The base formula is `ceil(currentReplicas × currentMetric / desiredMetric)`.
- Pods with missing metrics are set aside, then assumed to use 100% of target for scale-down and 0% for scale-up.
- Not-yet-ready Pods are set aside for CPU scaling, then counted as 0% when scaling up.
- If the recalculated ratio reverses direction or falls within tolerance (default 0.1), nothing happens.
- Default downscale stabilization is **five minutes (300 seconds)**, using the highest recommendation in that window.

Results also differ from the raw ratio because deleting Pods are ignored, multiple metrics take the largest result, and rate policies and replica bounds apply. HPA status shows the original average, not the adjusted one.

**Configure:** `minReplicas` of at least six, and remove `spec.replicas` from the manifest using the documented migration, which avoids a temporary drop to one Pod. Review the CPU initialization period (default five minutes) against slow startup.

**Prerequisite:** the `metrics.k8s.io` API, usually from the separately installed Metrics Server.

**Not established:** that CPU tracks load for long, possibly database-bound requests.

Sources: `tasks/run-application/horizontal-pod-autoscale.md:113-118,135-217,455-486,562-578`

## 7. Network policy

**Documented:**
- Pods are non-isolated by default. Ingress and egress isolation are independent, each triggered by a policy selecting the Pod for that direction.
- Policies are additive: the result is the union of allows, so no policy can subtract from another.
- Pod-to-Pod traffic needs both source egress and destination ingress to allow it. Replies are implicitly allowed.
- Traffic from a Pod's own node cannot be blocked.

**Configure:**
- Default-deny both directions in the API and database namespaces.
- Allow callers to the API port.
- Allow API egress to the database port, and matching database ingress from API Pods.
- Allow API egress to cluster DNS on UDP and TCP 53. *Inference:* default-deny egress otherwise blocks lookups. If the DNS Pods are ingress-isolated, allow that side too.

**Prerequisite:** a CNI plugin that enforces NetworkPolicy; otherwise the objects have no effect.

**Not established:** source IP seen after Service rewriting, treatment of existing connections, or when a policy takes effect.

Sources: `concepts/services-networking/network-policies.md:45-81,196-206,254-262,362-383,461-472`; `tasks/administer-cluster/dns-debugging-resolution.md:158-174`

## 8. Secrets

**No.** The docs describe a base64 credential as "obscured but not secret". *Inference:* anyone who can read the repository can decode it, and etcd encryption does not protect Git. Remove the values, rotate them, and treat Git history as exposed.

**Documented:** Secrets are unencrypted in etcd by default.

**Configure:**
- **Encryption at rest:** use a non-`identity` first provider. KMS v2 is rated strongest; local keys do not protect against control-plane host compromise. Rewrite existing Secrets, since enabling encryption affects only new writes.
- **RBAC:** namespace-scoped, without wildcards. `list` and `watch` reveal contents just as `get` does.
- **Workload creation:** restrict it. Anyone who can create Pods or Deployments can read any Secret in that namespace and use its service accounts.

API readers still receive decrypted values, so encryption does not replace RBAC.

Sources: `concepts/configuration/secret.md:35-51,305-307`; `tasks/administer-cluster/encrypt-data.md:55-73,277-295,315-335,579-607`; `concepts/security/rbac-good-practices.md:25-36,93-108`

## 9. Storage reclaim

**Existing PVs:** dynamically provisioned PVs inherit the class policy when created. *Inference:* changing the class does not update them; the docs say to edit or patch the PV itself. They do not describe the class edit directly.

**Documented:**

| Action | Result |
|---|---|
| Delete PVC, PV is `Retain` | PV becomes released; data remains; manual cleanup needed before reuse |
| Delete PVC, PV is `Delete` | PV and backing storage are removed, if the plugin supports it |
| Delete or scale down StatefulSet | PVCs are retained by default |
| Same, with `whenDeleted` or `whenScaled: Delete` | Affected PVCs are deleted; the PV policy then applies |

PVC removal waits until no Pod uses it. The class default is `Delete`.

**Configure:** patch database PVs to `Retain`, use a `Retain` class for new ones, and keep both StatefulSet policies at `Retain`.

**Not established:** backup or recovery. `Retain` is neither.

Sources: `concepts/storage/storage-classes.md:126-135`; `concepts/storage/persistent-volumes.md:133-136,185-210`; `concepts/workloads/controllers/statefulset.md:52-54,391-423,438-453`

## 10. Rollout and validation

This order is my judgment, based on the sources above.

**P0: before production**
1. Remove and rotate Git credentials; enable and verify encryption; restrict Secret and workload-creation rights.
2. Confirm actual PV policies, patch to `Retain`, and test a database restore.
3. Set `maxUnavailable: 0` and `maxSurge: 1`; confirm surge capacity.
4. Set requests, probes and grace period from measurements.

**P1: in staging**

5. Confirm CNI enforcement. Apply allow rules first, then default-deny; test allowed and denied paths, including DNS.
6. Apply zone spreading, the PDB and HPA bounds.
7. Under load with long requests, run a rollout, a drain, a node failure and a zone failure. Record Ready Pods, dropped requests and Pending Pods.
8. Load-test scale-up and scale-down, including missing metrics.

**P2: production**

9. Roll out gradually with a rollback plan. Alert on Ready Pods below five, OOM kills, throttling and Pending Pods.

**Limits these documents do not settle:**
- Whether requests finish within any chosen grace period.
- Whether four or five replicas can carry peak load.
- Whether surviving zones have enough capacity.
- Whether the database tolerates connections from surge and scaled-out Pods, or survives failover.
- Whether your CNI, load balancer and storage driver behave as needed.

**Corpus gap:** the dedicated pages on safe node drains, container lifecycle hooks and changing a PV's reclaim policy are absent, so those answers rely on the related pages cited. I reviewed documentation only and tested nothing on a cluster.