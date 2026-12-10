# Decision memo: six-replica API on Kubernetes v1.32

**Verdict:** Do not approve as proposed. Five parts need to change before production. The PDB plus `maxUnavailable: 2` does not keep five replicas available. A 30-second grace period is not shown to be long enough. The design has no network isolation. Secrets are only base64-encoded and sit in Git. Storage would use the default `Delete` reclaim policy. Paths below are relative to `docs/`.

Labels used: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these documents.

---

### 1. PDB `minAvailable: 5`

- **Node failure:** The PDB does not protect against node failure. PDBs cannot prevent involuntary disruptions, though those disruptions still count against the budget **[G]** (`concepts/workloads/pods/disruptions.md:21-34`, `:130-131`). A node can fail while the app is already at its minimum, which takes it below the budget (`tasks/run-application/configure-pdb.md:148-156`).
- **Node drain:** `kubectl drain` uses the Eviction API, which respects the PDB and keeps retrying rejected evictions **[G]** (`disruptions.md:107-121`). With 6 replicas and `minAvailable: 5`, only one eviction is allowed at a time. If a node has already failed, no evictions are allowed until a replacement is ready (inference). By default the drain waits for Pods to become healthy, and the docs recommend `AlwaysAllow` as the unhealthy-Pod eviction policy **[C]** (`disruptions.md:138-141`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:62-65`).
- **Rolling update:** The PDB does not limit it. A rollout's unavailable Pods count against the budget, but Deployments are not limited by PDBs; the Deployment's own strategy controls the rollout **[G]** (`disruptions.md:133-136`). `maxUnavailable: 2` lets availability drop to 4 of 6 (inference from `concepts/workloads/controllers/deployment.md:1189-1199`).
- **Recommendation [C]:** Use `maxUnavailable: 0` with `maxSurge: 1`. Both cannot be 0 at once (`deployment.md:1191-1195`, `:1203-1206`). For the PDB, use `maxUnavailable: 1` instead of `minAvailable: 5`, because it adjusts automatically when the replica count changes, which matters with HPA (`configure-pdb.md:174-176`). Expect extra Pods during a rollout, because terminating Pods are not counted (`deployment.md:327-332`).

### 2. Zone spreading

Recommended constraint **[C]**: `maxSkew: 1`, `topologyKey: topology.kubernetes.io/zone`, `whenUnsatisfiable: DoNotSchedule`, `labelSelector` matching the app, and `matchLabels: [pod-template-hash]` so the spread is calculated per rollout revision (`concepts/scheduling-eviction/topology-spread-constraints.md:76-126`, `:150-160`). Add a second constraint on `kubernetes.io/hostname` with `ScheduleAnyway`.

- **`maxSkew`:** With `DoNotSchedule`, this is the largest allowed difference between a zone's Pod count and the global minimum.
- **`topologyKey`:** The node label that defines a domain (here, a zone).
- **`DoNotSchedule` vs `ScheduleAnyway`:** `DoNotSchedule` (the default) is a hard rule: the Pod is not scheduled. `ScheduleAnyway` only prefers nodes that reduce skew (`:84-94`, `:124-126`).
- **`minDomains`:** If fewer domains are eligible than `minDomains`, the global minimum counts as 0 (`:96-117`).
- **When a zone is unavailable [N]:** The docs do not describe this case directly. Inference: with `DoNotSchedule` and `minDomains: 3`, replacement Pods may stay Pending rather than pile into the surviving zones. That favors even spread over capacity, so choose it deliberately.
- **Documented limits:** Removing Pods does not keep the spread satisfied, and scaling down can leave zones imbalanced. The scheduler only knows about zones that currently have nodes, so a node pool scaled to zero is invisible (`:605-623`). Volumes cannot attach across zones (`reference/labels-annotations-taints/_index.md:1119-1121`).

### 3. Probes for slow startup

- **Startup probe:** Use the same check as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup time. For example, 30 × 10 s = 300 s. If it never succeeds, the container is killed after that time and handled by `restartPolicy` **[G]** (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **When the other probes begin:** All other probes are disabled until the startup probe succeeds **[G]** (`concepts/workloads/pods/pod-lifecycle.md:474-500`).
- **When traffic stops:** When the readiness probe fails, the Pod's IP is removed from all matching Services' endpoints. Readiness starts as `Failure` before the initial delay.
- **When a container restarts:** When the liveness or startup probe fails, the kubelet kills the container.
- **Liveness and readiness are independent.** Readiness runs for the container's whole lifetime (`probes.md:349-388`).
- **[N]:** Real startup time and the right health endpoints. Measure them in testing.

### 4. Termination order

The documented sequence:

1. The Pod is marked as terminating.
2. The `preStop` hook runs.
3. SIGTERM is sent to process 1 in each container.
4. The default grace period is 30 s. If `preStop` is still running when it expires, the kubelet grants one extra 2 s (`pod-lifecycle.md:584-610`).
5. The grace-period countdown starts **before** `preStop` runs, so `preStop` time comes out of the same budget (`reference/kubernetes-api/workload-resources/pod-v1.md:1688-1713`).
6. At the same time, endpoints are marked `terminating` with `ready=false`. A `serving` condition shows whether the Pod is still actually ready (`pod-lifecycle.md:612-632`).
7. When the grace period expires, SIGKILL is sent (`:636-640`).

**Is 30 s enough? Not guaranteed [N].** Long requests must finish within `terminationGracePeriodSeconds`, which you set from the measured p99 request time plus `preStop` time **[C]**. Forwarding traffic to terminating endpoints is documented only for `externalTrafficPolicy: Local` (`reference/networking/virtual-ips.md:619-642`).

### 5. Resources

- **Requests vs limits:** A container can use more than its request. A CPU limit is enforced by throttling. A memory limit is enforced reactively by OOM kill, which happens only under memory pressure **[G]** (`concepts/configuration/manage-resources-containers.md:27-67`). If only a limit is set, it is copied as the request.
- **Limit trade-offs:** CPU limits can affect autoscaling. A memory limit higher than the request exposes the node to OOM risk (`concepts/security/security-checklist.md:142-152`).
- **HPA without CPU requests:** HPA measures utilization against the request. If any container lacks a CPU request, utilization is undefined and **HPA takes no action** for that metric **[G]** (`tasks/run-application/horizontal-pod-autoscale.md:89-102`, `:255-275`).
- **Recommendation [C]:** Set CPU requests on every container. Set the memory request equal to the memory limit.

### 6. HPA behavior

- **What gets set aside:** Pods being deleted are ignored and failed Pods are discarded. Pods with missing metrics are set aside, as are Pods not yet ready or whose last sample predates readiness (`horizontal-pod-autoscale.md:154-166`). Readiness timing depends on two settings: a 30 s initial-readiness delay and a 5 min CPU initialization period (`:167-178`).
- **How the ratio is adjusted:** Pods with missing metrics count as 100% of target when scaling down and 0% when scaling up. Not-ready Pods count as 0% on scale-up. If the adjusted ratio reverses direction or falls within the 0.1 tolerance, nothing happens. The status still reports the unadjusted value (`:144-148`, `:183-202`).
- **Downscale stabilization:** The default window is 300 s; HPA uses the highest recommendation in that window. Scale-up has no window (`:213-218`, `:455-486`).
- **Why this matters here:** Slow startup means new Pods hold back scale-ups.
- **Prerequisite [P]:** `metrics.k8s.io`, usually Metrics Server, which is installed separately (`:113-117`).

### 7. Networking (least privilege)

- **Defaults:** Pods are non-isolated in both directions by default. A policy that selects a Pod with `Ingress` or `Egress` in `policyTypes` isolates it in that direction. Allowed traffic is the union of matching policies, so policies are additive. A connection needs both the source's egress and the destination's ingress to allow it **[G]** (`concepts/services-networking/network-policies.md:51-81`).
- **Plan [C]:**
  1. Default-deny ingress and egress for the namespace (`:214-261`).
  2. Allow ingress to the API from its callers.
  3. Allow egress from the API to the database, plus a matching ingress rule on the database side.
  4. Allow DNS egress. The docs recommend allowing DNS queries alongside default-deny (`concepts/security/multi-tenancy.md:208-224`).
- **Limits:** Only TCP, UDP and SCTP are guaranteed; ICMP and similar protocols are undefined (`network-policies.md:263-279`).
- **Prerequisite [P]:** The CNI plugin must support NetworkPolicy, or the policies have no effect (`:45-49`).

### 8. Secrets

**Base64 is not protection.** Base64 values are "obscured but not secret" (`concepts/configuration/secret.md:240-307`). By default Secrets are stored unencrypted in etcd. Anyone who can create a Pod in a namespace can read any Secret in it, including indirectly by creating a Deployment (`secret.md:35-53`).

Required steps:

- **Encryption at rest [P]:** Enable it, and encrypt etcd backups (`tasks/administer-cluster/securing-a-cluster.md:251-265`). After enabling it, check etcd directly to confirm data is encrypted on write (`tasks/administer-cluster/kms-provider.md:339-345`).
- **Least-privilege RBAC [C].**
- **Restrict who can create workloads:** Permission to create workloads implicitly grants access to Secrets and to the namespace's ServiceAccounts. Enforce the Baseline or Restricted Pod Security Standard (`concepts/security/rbac-good-practices.md:100-120`).
- **Get plaintext-equivalent Secrets out of Git.** Consider an external secret store (`secret.md:42-50`).

### 9. Storage reclaim policy

- **Defaults:** Dynamically provisioned PVs take the StorageClass's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`).
- **`Delete`:** Removes both the PV and the underlying storage asset (`persistent-volumes.md:201-206`).
- **`Retain`:** After the PVC is deleted, the PV becomes "released" and keeps its data. It must be cleaned up manually (`:185-199`).
- **Changing the StorageClass and existing PVs [N]:** The docs do not say directly. They do say a PV that already exists "must be edited or patched after it is created" (`:206-210`). Inference: changing the class does not change existing PVs, so patch each PV's `persistentVolumeReclaimPolicy` (`reference/kubernetes-api/config-and-storage-resources/persistent-volume-v1.md:118-120`).
- **StatefulSet vs PVC deletion:** `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`) defaults to `Retain`. It applies only when the StatefulSet is deleted or scaled down, not when a node fails (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-143`, `concepts/workloads/controllers/statefulset.md:387-436`). Deleting a PVC directly triggers the PV's reclaim policy.

### 10. Rollout and validation checklist (in priority order)

1. **Network [P]:** Confirm the CNI enforces NetworkPolicy. Apply default-deny, then the DNS, ingress and database allows, and test both ends of each connection.
2. **Secrets [P]:** Enable encryption at rest and verify it in etcd. Remove Secrets from Git. Tighten RBAC and Pod-creation rights. Enforce Pod Security.
3. **Storage:** Set a `Retain` StorageClass for database data and patch existing PVs.
4. **Resources:** Set CPU requests on every container. Verify Metrics Server.
5. **Probes:** Add a startup probe sized to measured startup time, plus readiness and liveness probes.
6. **Rollout:** Use `maxUnavailable: 0` and `maxSurge: 1`. Use a PDB with `maxUnavailable: 1` and set `AlwaysAllow` as the unhealthy-Pod eviction policy.
7. **Spread:** Add the zone constraint with `matchLabelKeys`. Rehearse a zone outage.
8. **Termination:** Add `preStop`, size the grace period, and test a rolling update under load.

**Limits that still need validation (not established by these docs):**

- Whether the request drain time fits within the grace period.
- Real startup time, which determines the startup probe thresholds.
- Behavior and capacity when a zone fails with `DoNotSchedule`, and with node pools scaled to zero.
- Database failover and data durability. These docs cover only PV and PVC mechanics.
- How the CNI handles non-TCP/UDP protocols.
- HPA reaction speed with slow-starting Pods.