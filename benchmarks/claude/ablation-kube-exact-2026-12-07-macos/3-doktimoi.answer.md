# Decision memo: production readiness of the six-replica API (Kubernetes v1.32 docs only)

**Recommendation:** Approve once changes are made. Five parts of the design need to change: the rollout settings, the termination timing, how Secrets are handled, the network posture, and the storage reclaim policy. Most of the proposed fields are only configuration choices. These docs do not show that any of them guarantees safety.

Citation paths are relative to the `docs/` folder. Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs.

---

### 1. Does `minAvailable: 5` keep five replicas available?

- **Node failure: no.** A node failure is an involuntary disruption. PDBs "cannot be prevented by PDBs; however they do count against the budget" [G] (`concepts/workloads/pods/disruptions.md:21-34`, `:130-131`).
- **Node drain: yes, within limits.** `kubectl drain` uses the Eviction API, which respects the PDB and retries rejected evictions. With six replicas and a minimum of five, only one Pod can be evicted at a time [G] (`disruptions.md:107-121`). Some actions bypass PDBs entirely, such as deleting Pods or Deployments directly (`disruptions.md:62-65`). The default eviction behaviour waits for unhealthy Pods to become healthy, so the docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy [C] (`disruptions.md:138-141`).
- **Rolling update: no.** Deployments "are not limited by PDBs when doing rolling upgrades", although Pods taken down by the rollout still count against the budget (`disruptions.md:133-137`). `maxUnavailable: 2` lets availability fall to four Pods (`concepts/workloads/controllers/deployment.md:1189-1200`). Because those Pods count against the budget, drains would also be blocked during the rollout.

**Recommended rollout:** `maxUnavailable: 0` with `maxSurge: 1`. Both values are allowed as long as they are not both zero (`deployment.md:1189-1210`). This needs spare capacity for a seventh Pod [P] (`tutorials/stateful-application/zookeeper.md:1150-1153`).

### 2. Spreading replicas across zones

- **Settings:** `topologyKey: topology.kubernetes.io/zone`. Each label value counts as one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`).
- **`maxSkew: 1`:** with `DoNotSchedule`, this is the largest allowed difference between a zone's count of matching Pods and the global minimum (`topology-spread-constraints.md:86-91`; `reference/kubernetes-api/workload-resources/pod-v1.md:209-263`).
- **`DoNotSchedule` vs `ScheduleAnyway`:** `DoNotSchedule` leaves the Pod Pending. `ScheduleAnyway` still schedules it but prefers lower skew, and that preference is weighed against other scheduling priorities (`topology-spread-constraints.md:124-126`, `:291-295`, `:350-354`).
- **Rollouts:** add `matchLabelKeys: [pod-template-hash]` so that each revision is spread on its own (`topology-spread-constraints.md:136-160`).
- **When a zone is lost:**
  - The scheduler learns about zones only from nodes that exist. A zone with zero nodes is not considered at all [N] (`topology-spread-constraints.md:605-623`).
  - `minDomains`, which works only with `DoNotSchedule`, treats the global minimum as 0 when fewer domains are eligible. That can block scheduling (`topology-spread-constraints.md:95-116`).
  - Nothing guarantees the spread stays balanced after Pods are removed (`topology-spread-constraints.md:605-610`).
  - **Choice:** use `DoNotSchedule` if strict balance matters more than capacity. Use `ScheduleAnyway` if keeping the service up during a zone outage matters more.

### 3. Probes for slow startup

- **Startup probe:** while it is configured, all other probes are disabled until it succeeds. If it fails, the container is killed and restarted [G] (`concepts/workloads/pods/pod-lifecycle.md:474-500`). Size it so that `failureThreshold × periodSeconds` covers the worst-case startup time, for example 30×10 = 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **Readiness probe:** traffic stops when it fails, because the Pod's IP is removed from the Service endpoints. The container keeps running and probing continues (`pod-lifecycle.md:485-490`; `configure-liveness-readiness-startup-probes.md:414-423`). It runs for the container's whole lifetime (`configure-liveness-readiness-startup-probes.md:349-367`).
- **Liveness probe:** the container restarts after `failureThreshold` consecutive failures, and the kubelet honours the grace period (`configure-liveness-readiness-startup-probes.md:414-420`).
- **When the other probes begin:** liveness and readiness delays start only after the startup probe succeeds (`configure-liveness-readiness-startup-probes.md:398-402`).
- **Caution:** liveness probes must detect only failures the app cannot recover from, or they can cause cascading restarts (`configure-liveness-readiness-startup-probes.md:1-48`).

### 4. Termination order, and whether 30 seconds is enough

1. The Pod is marked Terminating with its grace period.
2. `preStop` runs. The grace-period clock is already running before the hook starts (`reference/kubernetes-api/workload-resources/pod-v1.md:1688-1713`).
3. If `preStop` is still running when the period ends, the kubelet adds a one-off 2 s extension.
4. SIGTERM is sent to PID 1. Many runtimes send the image's `STOPSIGNAL` instead (`pod-lifecycle.md:559-582`, `:584-610`).
5. When the grace period expires, remaining processes get SIGKILL (`pod-lifecycle.md:634-645`).

**Service endpoints:** at the same time as shutdown starts, terminating endpoints get `ready=false`, so load balancers stop sending regular traffic. Draining can use the `serving` condition (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:86-117`).

**Is 30 seconds guaranteed? No.** 30 s is only the default [C]. The docs say to raise it if `preStop` needs longer (`pod-lifecycle.md:594-601`). Whether long requests finish in time depends on the application [N].

### 5. Resources and HPA

- **CPU limits** are enforced by throttling. **Memory limits** are enforced reactively by OOM kills (`concepts/configuration/manage-resources-containers.md:27-67`).
- If only a limit is set, the limit is copied into the request (`manage-resources-containers.md:27-67`).
- CPU limits "can have unintended effects on auto-scaling". A memory limit above the request can expose the node to OOM (`concepts/security/security-checklist.md:138-152`).
- **HPA needs CPU requests:** utilization is calculated as a percentage of the request. If any container lacks one, utilization is undefined and the HPA "will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-103`).
- **Action:** set CPU requests on every container, including sidecars.

### 6. HPA: missing metrics, not-ready Pods, stabilization

- Pods with a deletion timestamp are ignored, and failed Pods are discarded.
- Pods with missing metrics are set aside. So are Pods that are not yet ready, or whose last metric predates readiness.
- Missing metrics are then counted as 100% of the target when scaling down and 0% when scaling up. Not-ready Pods count as 0% on scale-up (`horizontal-pod-autoscale.md:150-202`).
- The readiness window defaults to 30 s and the CPU initialization period to 5 min (`horizontal-pod-autoscale.md:167-178`).
- If the recalculated ratio flips direction, or falls within the 0.1 tolerance, the HPA does nothing (`horizontal-pod-autoscale.md:144-147`, `:188-197`).
- Downscaling uses a 300 s stabilization window by default. Scaling up has no window but is rate-limited by policies (`horizontal-pod-autoscale.md:455-486`).
- The status reports the raw utilization, not the adjusted ratio (`horizontal-pod-autoscale.md:199-202`).

### 7. Least-privilege networking

- **Isolation:** Pods allow all ingress and egress by default. A Pod becomes isolated in a direction once any policy selects it with that direction in `policyTypes` (`concepts/services-networking/network-policies.md:51-74`).
- **Additive policies:** policies are additive (their union applies) and do not conflict.
- **Both ends:** a connection needs the source Pod's egress *and* the destination Pod's ingress to allow it (`network-policies.md:76-81`).
- **Policy order:** start with default-deny for all traffic (`network-policies.md:254-262`). Then allow ingress from the clients that call the API, and egress to the database.
- **Egress-only policies:** these must list `Egress` explicitly (`reference/kubernetes-api/policy-resources/network-policy-v1.md:53-67`).
- **DNS:** the docs do not show a DNS allow rule. An exact search for `port: 53` found no matches. Inference: once egress is isolated, DNS to `kube-dns` (53/UDP+TCP, `tasks/administer-cluster/dns-debugging-resolution.md:158-171`) must be allowed explicitly [N].
- **CNI support:** without a network plugin that supports NetworkPolicy, policies "will have no effect" [P] (`network-policies.md:45-49`; `concepts/security/multi-tenancy.md:230-233`). Only TCP, UDP and SCTP are guaranteed to be filtered (`network-policies.md:264-279`).

### 8. Is base64 enough for Secrets?

**No.** Base64 is simply the required format for the `data` field (`concepts/configuration/secret.md:448-457`).

- **Stored unencrypted:** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them (`secret.md:34-48`).
- **Encryption at rest [P]:** the docs require enabling it (`tasks/administer-cluster/encrypt-data.md:1-32`). Then confirm existing Secrets were rewritten, because the setting alone does not prove migration (`encrypt-data.md:53-73`; `tasks/administer-cluster/kms-provider.md:370-381`).
- **RBAC:** `get`, `list` and `watch` each reveal Secret contents (`reference/access-authn-authz/authorization.md:93-97`; `concepts/security/rbac-good-practices.md:93-99`).
- **Pod creation:** anyone who can create Pods or Deployments in a namespace can read every Secret there and use any ServiceAccount (`secret.md:36-39`; `rbac-good-practices.md:101-120`).
- **Git:** base64 values committed to Git are not protected by encryption at rest, which covers API storage only (`encrypt-data.md:11-16`). Use an external store or encrypted secrets in Git [C].

### 9. Reclaim policy

- Dynamically provisioned PVs take the StorageClass's `reclaimPolicy`, which defaults to `Delete`. Otherwise "the PV must be edited or patched after it is created" (`concepts/storage/storage-classes.md:126-135`; `concepts/storage/persistent-volumes.md:201-210`; `reference/kubernetes-api/config-and-storage-resources/persistent-volume-v1.md:118-120`).
- **Effect on existing PVs:** inference from "inherit" and "patched after it is created": changing the class does not change existing PVs, so each one must be patched. The linked task page is not in this corpus [N].
- **Retain:** after the PVC is deleted, the PV is "Released" and its data remains. Cleanup is manual (`persistent-volumes.md:185-199`).
- **Delete:** removes both the PV object and the external storage asset (`persistent-volumes.md:201-210`).
- **StatefulSet deletion or scale-down:** volumes are **not** deleted by default (`concepts/workloads/controllers/statefulset.md:47-54`).
- **`persistentVolumeClaimRetentionPolicy`:** setting `whenDeleted`/`whenScaled` to `Delete` changes that. It applies only to those two events, not to node failure (`statefulset.md:387-436`).
- **PVC protection:** a PVC still in use is not removed until no Pod uses it (`persistent-volumes.md:123-136`).

### 10. Prioritized rollout and validation checklist

1. Confirm the CNI enforces NetworkPolicy. Apply default-deny, then the allow rules (API ingress, database egress, DNS). Test both ends of each connection (Q7).
2. Enable encryption at rest, rewrite existing Secrets, tighten RBAC including who can create Pods, and remove Secrets from Git (Q8).
3. Set `reclaimPolicy: Retain` for database data, and patch existing PVs (Q9).
4. Set CPU requests on all containers. Reconsider CPU limits (Q5).
5. Add startup, readiness and liveness probes sized to measured startup time (Q3).
6. Use `maxUnavailable: 0` with `maxSurge: 1`, keep the PDB, and add `AlwaysAllow` (Q1).
7. Add the zone spread constraint with `matchLabelKeys` (Q2).
8. Measure the longest request and drain time, then set `preStop` and the grace period above it (Q4).
9. Run a drain test, a test with one zone down, and an HPA load test.

**Limits that still need application or cluster validation:**

- Whether long requests finish within the grace period, and whether clients honour endpoint removal (Q4).
- Spare capacity for surge Pods and rescheduling, plus how the node autoscaler handles empty zones (Q1–Q2).
- That the CNI supports NetworkPolicy and `endPort`, and correctly handles protocols other than TCP, UDP and SCTP (Q7).
- That the Metrics Server is installed (it is a separate add-on) and that HPA settings are tuned to real startup time (`horizontal-pod-autoscale.md:114-119`; Q6).
- That the CSI driver honours deletion finalizers (`persistent-volumes.md:252-262`), and that database failover is safe. These docs do not cover the database.