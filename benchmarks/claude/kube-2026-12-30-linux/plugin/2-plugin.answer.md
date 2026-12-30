# Decision memo: production API design on Kubernetes v1.32

**Decision: do not approve as proposed.** The main blockers are the rollout settings, Secrets in Git, open networking, and unverified drain time and storage retention.

Paths are relative to `/tmp/document-task-gniRCr/docs/`. **[G]** = documented behaviour, **[C]** = configuration choice, **[P]** = prerequisite, **[N]** = not established by the docs. *Inference* marks my own reasoning.

## 1. PDB and rollout

No, five replicas are not guaranteed in all three cases.

- **Node failure [G]:** PDBs cannot prevent involuntary disruptions, though these count against the budget (`concepts/workloads/pods/disruptions.md:130-131`). A node failure can take availability below the minimum (`tasks/run-application/configure-pdb.md:148-155`).
- **Node drain [G]:** `kubectl drain` uses evictions, which can be rejected and retried (`concepts/workloads/pods/disruptions.md:112-117`). With six healthy Pods, one can be evicted. Directly deleting Pods bypasses the PDB (`concepts/workloads/pods/disruptions.md:62-65`).
- **Rolling update [G]:** Deployments are not limited by PDBs during rollouts (`concepts/workloads/pods/disruptions.md:133-136`). `maxUnavailable: 2` therefore permits four available Pods (`concepts/workloads/controllers/deployment.md:1189-1199`).

**Recommendation [C]:** use `maxUnavailable: 0` and `maxSurge: 1`, with spare capacity for the surge. Terminating Pods can push resource use above the surge figure (`concepts/workloads/controllers/deployment.md:327-332`).

Keep HPA `minReplicas` at 6 or more. When `minAvailable` equals the replica count, drains never complete (`tasks/run-application/configure-pdb.md:157-161`). Consider `AlwaysAllow` for unhealthy Pods, which the docs recommend for drains (`concepts/workloads/pods/disruptions.md:138-141`).

## 2. Zone spreading

Target 2/2/2.

- **`topologyKey`** names the node label that defines a domain; here, `topology.kubernetes.io/zone` (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`).
- **`maxSkew: 1`** with `DoNotSchedule` caps the difference between the target zone and the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:86-91`).
- **`DoNotSchedule`** leaves a violating Pod unscheduled. **`ScheduleAnyway`** only prefers lower skew (`concepts/scheduling-eviction/topology-spread-constraints.md:124-126`).

**Zone loss:** Pods stay bound to unreachable nodes for five minutes by default (`concepts/scheduling-eviction/taint-and-toleration.md:275-283`). *Inference* for what follows:

- If the failed zone still counts as a domain with zero Pods, the global minimum is 0. A third Pod in a surviving zone then violates `maxSkew: 1` and stays Pending. Tainted nodes are counted by default (`concepts/scheduling-eviction/topology-spread-constraints.md:179-186`).
- If its nodes are gone, the zone is not considered (`concepts/scheduling-eviction/topology-spread-constraints.md:614-620`), so 3/3 is possible.
- `minDomains: 3` would then force the minimum to 0 and block that recovery (`concepts/scheduling-eviction/topology-spread-constraints.md:109-112`).

**Recommendation [C]:** use zone-level `ScheduleAnyway` if recovery matters more than strict balance, and alert on skew. Use `DoNotSchedule` if balance matters more. Neither rebalances running Pods after removals (`concepts/scheduling-eviction/topology-spread-constraints.md:607-611`).

## 3. Probes

- **Startup:** set `failureThreshold × periodSeconds` above worst-case startup (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-318`). Liveness and readiness begin only after it succeeds (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35`).
- **Readiness:** failure removes the Pod from Service endpoints (`concepts/workloads/pods/pod-lifecycle.md:485-490`). The container keeps running and being probed (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:419-422`).
- **Liveness:** reaching the failure threshold triggers a container restart, as it does for startup probes (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:412-418`).

**Recommendation [C]:** keep database checks out of liveness. The docs place back-end dependency checks in readiness (`concepts/workloads/pods/pod-lifecycle.md:522-526`) and warn that poor liveness probes can cause cascading failures (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:43-48`). *Inference:* a shared database outage could still make every replica unready.

## 4. Termination

1. The grace-period clock starts **before** `preStop` runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1008`).
2. `preStop` runs. If it outlasts the period, there is a one-off two-second extension (`concepts/workloads/pods/pod-lifecycle.md:591-601`).
3. TERM goes to process 1 in each container (`concepts/workloads/pods/pod-lifecycle.md:603-604`).
4. At expiry, remaining processes receive `SIGKILL` (`concepts/workloads/pods/pod-lifecycle.md:636-640`).

Endpoint handling runs concurrently with shutdown (`concepts/workloads/pods/pod-lifecycle.md:612-617`). Terminating endpoints are not removed immediately; they show `ready: false`, and `serving` reports their actual readiness (`concepts/workloads/pods/pod-lifecycle.md:624-632`).

**Thirty seconds is not a completion guarantee.** It is a deadline shared by `preStop` and application shutdown. Hard node-pressure eviction uses a zero-second period (`concepts/scheduling-eviction/node-pressure-eviction.md:32-36`).

**Recommendation [C]** (*inference*): set the period above `preStop` + longest accepted request + margin. The application must handle TERM and finish open requests.

## 5. CPU and memory

- **CPU request [G]:** used for scheduling (`tasks/configure-pod-container/assign-cpu-resource.md:157-159`) and typically as a weighting under contention (`concepts/configuration/manage-resources-containers.md:255-257`).
- **CPU limit [G]:** enforced by throttling (`concepts/configuration/manage-resources-containers.md:43-46`). Runtimes do not kill containers for excessive CPU use (`concepts/configuration/manage-resources-containers.md:275-276`).
- **Memory limit [G]:** enforced reactively by OOM kills, so an over-limit container *may* be killed, not necessarily at once (`concepts/configuration/manage-resources-containers.md:48-53`).
- **HPA [P]:** utilization is a percentage of the request. If any container in a Pod lacks a CPU request, that Pod's utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).

If only a limit is set, and no admission-time default applies, the limit is copied as the request (`concepts/configuration/manage-resources-containers.md:62-66`). Set requests explicitly on every container, including sidecars. Throttling may also affect autoscaling (`concepts/security/security-checklist.md:142-148`).

## 6. HPA behaviour

The raw formula is `ceil(currentReplicas × current/desired)`. Actual scaling can differ because:

- **Tolerance:** no action when the ratio is within 0.1 of 1.0, by default (`tasks/run-application/horizontal-pod-autoscale.md:145-147`).
- **Missing metrics:** those Pods are assumed at 100% of the desired value for scale-down and 0% for scale-up (`tasks/run-application/horizontal-pod-autoscale.md:183-186`).
- **Not-yet-ready Pods:** set aside for CPU, then assumed at 0% when scaling up (`tasks/run-application/horizontal-pod-autoscale.md:163-165,188-191`).
- **Recalculation:** if the new ratio reverses direction or falls within tolerance, nothing happens. HPA status still shows the original average (`tasks/run-application/horizontal-pod-autoscale.md:193-202`).
- **Stabilization:** scale-down uses the highest recommendation from the last five minutes (`tasks/run-application/horizontal-pod-autoscale.md:213-218`). Scale-up has no window but is rate-limited (`tasks/run-application/horizontal-pod-autoscale.md:480-486`).

Slow startup therefore dampens scale-up. Remove `spec.replicas` from the manifest (`tasks/run-application/horizontal-pod-autoscale.md:564-570`), but follow the documented handover, because careless removal can reset the count to one (`reference/using-api/server-side-apply.md:426-433`).

## 7. Network policy

**[P]** Without a network plugin that supports it, NetworkPolicy has no effect (`concepts/services-networking/network-policies.md:47-49`).

Pods are non-isolated by default, separately for ingress and egress. A policy selecting the Pod for a direction isolates it in that direction (`concepts/services-networking/network-policies.md:59-73`). Policies are additive, so allowed traffic is their union (`concepts/services-networking/network-policies.md:75-77`). A narrow policy cannot override a broad allow.

**Recommendation [C]:**

1. Default-deny both directions (`concepts/services-networking/network-policies.md:254-262`).
2. Allow ingress to the API only from known clients.
3. Allow API egress to the database port **and** database ingress from the API. Both ends must permit the connection (`concepts/services-networking/network-policies.md:79-81`).
4. Allow DNS egress explicitly. The cluster DNS Service uses 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:160-171`). That default-deny blocks DNS is *inference*; I found no DNS-specific policy example.

The effect on existing connections is implementation-defined (`concepts/services-networking/network-policies.md:466-472`).

## 8. Secrets

**No.** The docs call a base64 value "obscured but not secret" (`concepts/configuration/secret.md:305-307`). *Inference:* treat credentials already in Git as exposed; rotate them and remove them from the repository.

- **At rest:** Secrets are unencrypted in etcd by default (`concepts/configuration/secret.md:36-41`). The `identity` provider gives no confidentiality (`tasks/administer-cluster/encrypt-data.md:310-311`). After enabling a real provider, rewrite existing Secrets (`tasks/administer-cluster/encrypt-data.md:590-608`).
- **RBAC:** grant minimal, namespace-level rights (`concepts/security/rbac-good-practices.md:27-32`). `list` and `watch` expose contents as well as `get` (`concepts/security/rbac-good-practices.md:93-98`).
- **Pod creation:** anyone who can create Pods or Deployments in a namespace can read its Secrets (`concepts/configuration/secret.md:38-41`) and use its service accounts' API access (`concepts/security/rbac-good-practices.md:102-108`).

Encryption at rest does not restrict authorized API readers.

## 9. Storage

A StorageClass's `reclaimPolicy` is applied when a volume is dynamically provisioned, and defaults to `Delete` (`concepts/storage/storage-classes.md:34-36,128-132`). **Changing the class should not be relied on to alter existing PVs**; edit or patch each PV (`concepts/storage/persistent-volumes.md:205-210`). Whether the field can be edited in place is **[N]**.

| Event | Result |
|---|---|
| PVC deleted, PV `Retain` | PV is "released"; data remains; manual reclamation (`concepts/storage/persistent-volumes.md:187-196`) |
| PVC deleted, PV `Delete` | PV and external asset removed, where the plugin supports it (`concepts/storage/persistent-volumes.md:203-206`) |
| StatefulSet deleted or scaled down | PVCs retained by default; `whenDeleted`/`whenScaled: Delete` changes this (`concepts/workloads/controllers/statefulset.md:400-415`) |

**Recommendation [C]:** use `Retain` for database PVs and keep both StatefulSet policies at `Retain`. `Retain` is not a backup (*inference*).

## 10. Prioritized checklist

**P0: before production**
1. Rotate credentials and remove them from Git; enable and verify encryption; rewrite Secrets; audit RBAC and Pod creators.
2. Check every database PV's reclaim policy; patch to `Retain`; test a restore.
3. Set `maxUnavailable: 0`, `maxSurge: 1` and HPA `minReplicas` ≥ 6.
4. Set CPU and memory requests on every container.

**P1: in staging**

5. Tune probes from measured startup times.
6. Load-test termination with the longest requests, then set the grace period.
7. Confirm plugin enforcement; apply allow rules with default-deny; test DNS, database and denied paths.
8. Apply zone spreading.

**P2: failure drills**

9. Drain a node, kill a node, simulate a zone loss, and roll out under load, recording available replicas each time.
10. Compare HPA decisions with the raw ratio during slow startup.

**Not guaranteed by these documents [N]:**
- Requests finish within any chosen grace period.
- Four Pods, or two zones, can carry peak load.
- Clients and load balancers drain long connections correctly.
- The installed network plugin enforces policy.
- The database survives zone loss, or its volumes can attach in another zone.
- The storage driver honours `Delete`, or backups can be restored.

**Corpus gap:** the linked pages on Secrets good practices and changing a PV's reclaim policy are not in the supplied index, so I did not rely on them.