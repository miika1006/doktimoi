# Decision memo: production API on Kubernetes v1.32

**Verdict:** Do not approve the design as written. The PDB and the rollout settings contradict each other. Termination and networking rely on defaults that guarantee nothing. Secrets in Git are not protected. The storage reclaim behaviour has not been checked. Paths below are relative to `docs/`.

---

### 1. Does `minAvailable: 5` guarantee five replicas?

No. It holds in only one of the three cases.

- **Node failure:** not protected. This is an involuntary disruption. PDBs "cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:130-131`). Losing a node or zone that holds two replicas leaves four.
- **Node drain:** protected, with conditions. `kubectl drain` uses the Eviction API and retries rejected evictions (`disruptions.md:107-121`). With six replicas and a minimum of five, only one Pod can be evicted at a time.
  - The PDB is bypassed if someone deletes Pods or the Deployment directly (`disruptions.md:62-65`).
  - Only Pods with `Ready=True` count as healthy (`tasks/run-application/configure-pdb.md:238-240`).
  - Under the default `IfHealthyBudget` policy, Pods that never become healthy can block a drain. The docs recommend `AlwaysAllow` (`configure-pdb.md:246-274`; `disruptions.md:138-141`).
- **Rolling update:** not protected. Workload resources "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With `maxUnavailable: 2` and six replicas, only four Pods are guaranteed to stay available (`concepts/workloads/controllers/deployment.md:1191-1199`). That contradicts `minAvailable: 5`.

**Recommendation:** set `maxUnavailable: 0` and `maxSurge: 1`. This is valid because only one of the two may be 0 (`deployment.md:1194, 1205`). Add `minReadySeconds` so a new Pod must stay ready for a while before it counts as available (`deployment.md:1325-1328`). Set `progressDeadlineSeconds` above that value (`deployment.md:1314-1321`).

### 2. Spreading replicas across zones

Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`. Optionally add a second, hostname-level constraint.

- **topologyKey:** nodes with the same label value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`). Nodes that lack the key are skipped entirely (`:480-490`).
- **maxSkew with `DoNotSchedule`:** the maximum difference from the global minimum. With this setting the scheduler refuses to place a Pod that would break the limit (`:86-91, 124-126`).
- **maxSkew with `ScheduleAnyway`:** the scheduler only prefers nodes that reduce the skew (`:92-93, 126`).
- **Defaults without explicit constraints:** the built-in defaults are soft (zone `maxSkew: 5`, `ScheduleAnyway`) (`:536-547`). They are too weak to rely on.

**Zone outage:** the docs do not fully say what happens. They do say:
- Zones are discovered only from existing nodes (`:614-619`).
- Spread is not maintained when Pods are removed (`:607-608`).
- `minDomains` makes the global minimum 0 when fewer domains are eligible (`:109-115`).

My inference: with `DoNotSchedule`, replacement Pods may stay Pending, depending on whether the failed zone's nodes still count as a domain. Test this before choosing. `ScheduleAnyway` favours capacity over balance.

### 3. Probes for slow startup

- **startupProbe:** add one that checks the same endpoint as liveness. Size it so that `failureThreshold × periodSeconds` covers the worst-case startup time, for example 30 × 10 s = 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **Other probes:** liveness and readiness are disabled until the startup probe succeeds. If the startup probe fails, the kubelet kills the container (`concepts/workloads/pods/pod-lifecycle.md:492-497`).
- **When traffic stops:** when readiness fails, the Pod's IP is removed from Service endpoints. Readiness starts as `Failure` (`:485-490`).
- **When a container restarts:** when liveness fails, the kubelet kills the container (`:479-483`).
- **Readiness and the database:** readiness may also check required back-ends such as the database (`:524-528`). Keep the database out of liveness, so a database outage does not cause restarts.

### 4. Termination order

1. The Pod is marked Terminating, and the grace-period clock starts (`pod-lifecycle.md:584-589`).
2. If a `preStop` hook exists, it runs first. If it is still running at expiry, the kubelet grants one 2-second extension (`:591-600`).
3. SIGTERM is sent to PID 1 in each container, in no guaranteed order (`:572, 603-610`).
4. At expiry, SIGKILL goes to any process still running (`:637-639`).
5. In parallel with step 2, the control plane starts removing the Pod from EndpointSlices. Terminating endpoints show `ready=false`, and a `serving` condition can be used to drain traffic (`:612-632`).

**Is 30 seconds enough?** No. 30 s is just the default (`:594`). The docs say you "must modify `terminationGracePeriodSeconds`" if `preStop` needs longer (`:599-600`). Nothing in the docs guarantees that long requests finish in 30 s. Set the grace period to longer than the worst request time plus the `preStop` delay.

### 5. Resources and HPA

- **CPU limit:** enforced by throttling, as a hard ceiling. Containers are not killed for using too much CPU (`concepts/configuration/manage-resources-containers.md:43-46, 252-254, 275-276`).
- **CPU request:** acts as a weighting when CPU is contended (`:255-257`). The scheduler fits Pods by their requests (`:503`).
- **Memory limit:** enforced reactively by OOM kills, and the container may then be restarted (`:48-53, 261-265`).
- **Memory request:** a container that exceeds its memory request risks eviction when the node runs short of memory (`:271-273`).
- **HPA without CPU requests:** HPA computes utilization against the request. If any container lacks a CPU request, utilization is undefined and "the autoscaler will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-101`). CPU requests on every container are therefore mandatory.

### 6. How HPA treats missing metrics and not-yet-ready Pods

- **The basic formula:** `ceil(current × currentMetric/desiredMetric)`, with no action inside a 0.1 tolerance (`horizontal-pod-autoscale.md:131-147`).
- **Pods set aside:** Pods with missing metrics, and Pods that are not yet ready, are set aside (`:160-178`). The initial readiness delay is 30 s and the CPU initialization period is 5 minutes.
- **Conservative recompute:**
  - For missing metrics, HPA assumes 100% use when scaling down and 0% when scaling up.
  - Not-yet-ready Pods are assumed to use 0% during a scale-up.
  - If the recomputed ratio reverses direction or falls within the tolerance, HPA does nothing (`:183-197`).
- **Status:** the status still reports the original average (`:199-202`).
- **Scale-down:** the default stabilization window is 5 minutes, and HPA uses the highest recommendation within it (`:213-218, 480-481`).

Slow startup makes all of this more noticeable, so validate scaling behaviour under load.

### 7. Least-privilege networking

- **Prerequisite:** the CNI plugin must enforce NetworkPolicy. Otherwise the objects "will have no effect" (`concepts/services-networking/network-policies.md:16, 47-49, 92-94`).
- **Isolation:** a Pod is isolated in a direction only when a policy that selects it lists that direction in `policyTypes` (`:53-73`). Policies are additive: the result is the union of everything they allow (`:75-77`).
- **Both ends:** a connection needs egress allowed at the source and ingress allowed at the destination (`:79-81`).
- **Baseline:** start with a default-deny for both ingress and egress (`:254-262`). Then allow:
  - ingress from the ingress or load-balancer path;
  - egress to the database port;
  - egress to DNS.
- **DNS:** Pods resolve names through a nameserver in `/etc/resolv.conf` (`dns-pod-service.md:42-51`), and default-deny egress blocks everything (`network-policies.md:241-242`). The docs read here do not give a DNS allow example, so the exact rule needs cluster validation.
- **Caveats:**
  - Traffic to and from the Pod's own node is always allowed (`:35-36`).
  - `ipBlock` behaviour around Services and NAT varies by plugin (`:196-206`).

### 8. Secrets

base64 is not protection. Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. Anyone who can create a Pod, or even a Deployment, in a namespace can read every Secret there (`concepts/configuration/secret.md:36-40`). The docs say `auth` values are "obscured but not secret" (`:306`).

Required steps (`secret.md:42-48`):
- Enable encryption at rest. Without `--encryption-provider-config`, or with `identity` listed first, there is no encryption (`tasks/administer-cluster/encrypt-data.md:61-66`). KMS keeps the key encryption key outside the cluster (`:322-335`).
- Grant least-privilege RBAC. `list` and `watch` also reveal Secret contents (`concepts/security/rbac-good-practices.md:93-98`).
- Treat permission to create workloads as Secret access. It also grants access to every ServiceAccount in the namespace (`:100-113`).

Remove plaintext Secret manifests from Git. Ways to manage Secrets from Git safely are outside these docs.

### 9. Reclaim policy

- **New PVs:** they take the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-132`).
- **Existing PVs:** the docs say a PV "must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:205-210`). The reclaim policy belongs to each PV. The docs do not explicitly say that editing the StorageClass rewrites existing PVs, so patch each PV and verify.
- **Retain:** after the PVC is deleted, the PV is "released" and the data stays until an administrator cleans it up (`:185-199`).
- **Delete:** removes both the PV and the backing storage asset (`:201-205`).
- **StatefulSet deletion/scaling:** `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) controls only PVCs, and only when the StatefulSet is deleted or scaled down. A Pod replaced after node failure keeps its PVC (`concepts/workloads/controllers/statefulset.md:391-423`).
- **Caveat:** deleting a PVC still triggers the PV's reclaim policy. Use `Retain` on the database PVs.

### 10. Prioritized rollout and validation checklist

1. Encrypt Secrets at rest (KMS), remove plaintext from Git, and tighten RBAC for `get`/`list`/`watch` on Secrets and for Pod creation.
2. Patch the database PVs to `Retain`, and confirm the StatefulSet retention policy.
3. Set `maxUnavailable: 0`, `maxSurge: 1`, `minReadySeconds`, and `progressDeadlineSeconds`. Keep `minAvailable: 5` and add `unhealthyPodEvictionPolicy: AlwaysAllow`.
4. Add the probes: startup sized to the worst-case startup, readiness that can check the database, liveness without the database.
5. Raise `terminationGracePeriodSeconds` and add a `preStop` drain step.
6. Set CPU and memory requests on every container, a memory limit, and decide on CPU limits based on whether throttling is acceptable.
7. Add zone spread constraints and test a zone outage.
8. Confirm the CNI enforces NetworkPolicy, then apply default-deny plus the specific allows.
9. Load-test HPA.

**Limits these docs do not guarantee (validate them):**
- Completion of long requests within any grace period.
- Availability during node or zone failure: PDBs do not apply, and you need spare capacity per zone.
- Placement of replacement Pods when a zone is down under `DoNotSchedule`.
- The exact DNS and Service-NAT egress rules for your CNI.
- Whether the storage backend supports `Delete`/`Retain` and topology-aware provisioning.
- HPA responsiveness given slow startup and the 5-minute windows.