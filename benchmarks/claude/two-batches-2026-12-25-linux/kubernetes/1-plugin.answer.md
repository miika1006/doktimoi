# Decision memo: six-replica API on Kubernetes v1.32

**Recommendation: don't approve the design as proposed.** The PDB and rollout settings can't both hold. Secrets in Git, open networking and the 30-second grace period each need changes. The storage reclaim behaviour needs an explicit decision. Each answer below sorts its claims into four kinds: **Guarantee** (documented behaviour), **Config** (a choice the team makes), **Prereq** (something that must exist first) and **Not established** (the docs don't say).

---

### 1. Does `minAvailable: 5` hold during node failure, drain and rollout?

- **Node failure: no.** Hardware loss, VM deletion, kernel panic and network partition are *involuntary* disruptions (`concepts/workloads/pods/disruptions.md:26-34`). PDBs can't prevent them, though they count against the budget (`disruptions.md:130-131`).
- **Node drain: yes, in practice.** `kubectl drain` uses the Eviction API, which respects the PDB and retries rejected evictions (`disruptions.md:107-121`). With 6 replicas and 5 required, only one Pod can be evicted at a time. Evicted Pods still get their full termination grace period (`disruptions.md:143-145`).
  - By default (`IfHealthyBudget`), the drain waits for Pods to become healthy. The docs recommend `AlwaysAllow` so unhealthy Pods can be evicted (`disruptions.md:137-141`; `reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:81-93`).
  - If the PDB demands zero evictions, the drain never finishes (`tasks/run-application/configure-pdb.md:157-161`).
- **Rolling update: no.** Deployments "are not limited by PDBs when doing rolling upgrades." Rollout pods still count against the budget, but the Deployment's own strategy controls the update (`disruptions.md:133-136`).
  - `maxUnavailable: 2` explicitly allows 4 of 6 available, which breaks the intent of `minAvailable: 5` (`concepts/workloads/controllers/deployment.md:1189-1199`).
- **Recommended config:** `maxUnavailable: 0`, `maxSurge: 1` (or 2). `maxUnavailable` may be 0 only if `maxSurge` isn't (`deployment.md:1194, 1201-1206`). Budget for the extra capacity: terminating Pods aren't counted as available, so resource use can go above `replicas + maxSurge` until their grace period ends (`deployment.md:327-332`).

### 2. Spreading replicas across zones

- **Config:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, plus a `labelSelector`. Add `matchLabelKeys: [pod-template-hash]` so each revision is spread on its own (`concepts/scheduling-eviction/topology-spread-constraints.md:80-160`).
- **`maxSkew`** with `DoNotSchedule` is the largest allowed gap between a zone's matching-Pod count and the global minimum (`:82-91`).
- **`DoNotSchedule`** (the default) leaves a Pod unscheduled if placing it would break the constraint. **`ScheduleAnyway`** always schedules the Pod and only prefers zones that reduce skew, weighed against other scoring (`:120-122`; `:347-354`).
- **When a zone is unavailable:**
  - With `DoNotSchedule`, replacement Pods can stay Pending rather than pile into the surviving zones. **This is my inference, not stated in the docs.**
  - Domains are known only from existing nodes. A zone scaled to zero nodes isn't considered at all (`:614-623`).
  - Constraints aren't re-enforced when Pods are removed, so scale-down can leave zones imbalanced (`:607-611`).
- **Recommendation:** use `DoNotSchedule` with spare capacity per zone, or `ScheduleAnyway` if availability matters more than an even spread. The docs don't establish which is right for this service.

### 3. Probes for a slow-starting app

- **Startup probe:** use the same check as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup time. In the docs' example, 30 × 10 gives 300 s. If the probe never succeeds, the container is killed and handled by `restartPolicy` (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **When the other probes begin:** liveness and readiness don't start until the startup probe succeeds (`:31-35`).
- **When traffic stops:** when readiness fails, the Pod's `Ready` condition becomes false and it's removed from Service load balancers (`:22-29`).
- **When a container restarts:** liveness failure makes the kubelet restart the container. The docs suggest giving liveness a higher `failureThreshold` than readiness, so the Pod shows as not ready before it's killed (`:13-21`).
- **Not established:** the actual thresholds. Measure p99 startup time and dependency (database) behaviour first.

### 4. Termination order, and is 30 seconds enough?

**Order** (`concepts/workloads/pods/pod-lifecycle.md:559-640`):
1. The Pod is marked Terminating. The grace-period clock starts *before* `preStop` runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1701`).
2. `preStop` runs. If it's still running when the grace period expires, there's a one-time 2-second extension.
3. TERM is sent. Containers receive it in arbitrary order, and the image's `STOPSIGNAL` may replace it.
4. **At the same time**, the control plane marks the Pod's endpoints as terminating. Their `ready` becomes `false`, so load balancers stop sending regular traffic. `serving` still shows actual readiness for draining (`concepts/services-networking/endpoint-slices.md:102-117`).
5. When the grace period expires, `SIGKILL` is sent.

**30 seconds is not guaranteed to be enough.** It's only the default. If `preStop` needs longer, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:590-601`). Set the grace period above preStop time plus the longest request, and validate it.

### 5. Requests, limits and HPA

- **Guarantee:** a container can use more than its request if the node has room (`concepts/configuration/manage-resources-containers.md:29-30`).
- **CPU limit:** enforced by throttling. It's a hard cap (`:43-46`).
- **Memory limit:** enforced reactively by OOM kills, and only under memory pressure (`:48-54`).
- **Missing CPU requests:** if any container in the Pod has no CPU request, CPU utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`).
- **Summed usage:** HPA adds up usage across all containers, which can hide one container running hot (`:257-281`).
- **Config:** set CPU requests on *every* container, including sidecars.

### 6. How HPA handles missing metrics and not-ready Pods

- **Not-ready and missing-metric Pods are set aside**, and Pods being deleted are ignored (`horizontal-pod-autoscale.md:154-165`).
- **Missing metrics** are then filled in conservatively: assumed 100% of target when scaling down and 0% when scaling up. Not-ready Pods are assumed to be at 0% for a scale-up (`:167-202`).
- **Readiness windows:** the initial-readiness delay is 30 s and the CPU initialization period is 5 min (`:167-179`).
- **No action** if the adjusted ratio reverses direction or falls within tolerance. Tolerance defaults to 0.1 (`:146-148`; `reference/command-line-tools-reference/kube-controller-manager.md:550-555`).
- **Downscale stabilization:** 300 s by default. The highest recommendation from the last 300 s is used, and scale-up has none (`reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:99, 131`).
- **Why scaling differs from the raw ratio:** the reported status shows the *original* utilization, not the adjusted ratio actually used (`:199-202`).
- **Prereq:** a metrics API, usually Metrics Server, which must be deployed separately (`:112-117`).

### 7. Least-privilege networking

- **Guarantee:** Pods are non-isolated by default. A policy listing Egress or Ingress in `policyTypes` isolates the Pods it selects in that direction, and reply traffic is implicitly allowed (`concepts/services-networking/network-policies.md:53-73`).
- **Additive:** policies never conflict; the allowed set is the union of all applicable policies. A connection needs **both** egress allowed on the source **and** ingress allowed on the destination (`:75-81`).
- **Config:**
  - Start with a namespace-wide default deny for ingress and egress (`:256-262`).
  - Allow ingress to the API from its callers.
  - Allow egress from the API to the database by Pod/namespace labels (or CIDR).
  - Allow DNS to the cluster DNS service. The docs recommend this alongside default deny (`concepts/security/multi-tenancy.md:210-234`).
  - You can't target Services by name or write explicit deny rules (`network-policies.md:440-462`).
- **Prereq:** the network plugin must support NetworkPolicy. Without one, policies have no effect (`:47-49`; `multi-tenancy.md:232-234`).

### 8. Is base64 enough for Secrets?

**No.** By default, Secrets are stored unencrypted in etcd. Anyone with API or etcd access can read them, and **anyone allowed to create Pods in the namespace (even indirectly, via a Deployment) can read any Secret there** (`concepts/configuration/secret.md:35-40`).

Required steps (`secret.md:42-48`):
- **Encryption at rest:** configure `EncryptionConfiguration` (`tasks/administer-cluster/encrypt-data.md:12-32`). Keep the `identity` provider until existing data has been re-encrypted, then remove it (`tasks/administer-cluster/kms-provider.md:334`).
- **Least-privilege RBAC:** `list` and `watch` reveal Secret contents just as `get` does (`concepts/security/rbac-good-practices.md:95-98`).
- **Restrict Pod creation** in the namespace, for the reason above.
- **Avoid privileged containers:** they can read every Secret on the node (`secret.md:669-674`).
- **Remove plaintext Secrets from Git** and consider an external secret store (`secret.md:48`).

### 9. Reclaim policy and storage

- **Guarantee:** dynamically provisioned PVs inherit the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`).
- **Existing PVs:** the docs say a PV must be "edited or patched after it is created" if the class didn't match expectations (`concepts/storage/persistent-volumes.md:203-210`). **My inference:** changing the StorageClass doesn't change existing PVs, so patch each one.
- **`Delete`:** deleting the PVC removes the PV object *and* the backing storage asset (`:203-206`).
- **`Retain`:** after PVC deletion the PV is "Released" and keeps its data until an administrator reclaims it manually (`:187-199`).
- **StatefulSets:** deleting or scaling down a StatefulSet doesn't delete its volumes. Deleting the PVCs might, depending on the reclaim policy (`tutorials/stateful-application/cassandra.md:241-247`).
  - `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`, default `Retain`) needs the `StatefulSetAutoDeletePVC` feature gate (`concepts/workloads/controllers/statefulset.md:389-415`).
- **Config:** use `Retain` for database volumes.

### 10. Prioritized rollout checklist

1. Remove Secrets from Git. Enable encryption at rest, tighten RBAC (get/list/watch and Pod creation), then rotate the exposed credentials (Q8).
2. Fix the rollout: `maxUnavailable: 0`, `maxSurge: 1`. Keep PDB `minAvailable: 5` and add `unhealthyPodEvictionPolicy: AlwaysAllow`. Confirm capacity for the surge Pods (Q1).
3. Add CPU and memory requests on every container, and decide whether to set CPU limits at all given throttling (Q5).
4. Add startup, readiness and liveness probes based on measured startup time (Q3).
5. Set the grace period and `preStop` from measured drain time. Test with in-flight long requests (Q4).
6. Add zone spread constraints and test with one zone cordoned (Q2).
7. Confirm the CNI enforces policy. Apply default deny, then allows for callers, the database and DNS. Test both directions (Q7).
8. Set `Retain` on the StorageClass, patch existing PVs, and confirm backups (Q9).
9. Load-test HPA, including the scale-down delay and the not-ready startup window (Q6).

**Limits these docs don't guarantee, so validate them:**
- Whether the longest requests finish within any grace period.
- Real startup time and how it varies with database availability.
- Whether one zone's outage leaves enough capacity in the other two (under `DoNotSchedule`, Pods may stay Pending).
- Whether the CNI actually enforces NetworkPolicy, and whether the storage provisioner supports `Delete`/`Retain`.
- Data durability and backups for the database. Reclaim policy isn't a backup.