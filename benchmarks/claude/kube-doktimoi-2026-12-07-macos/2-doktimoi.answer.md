# Decision memo: production review of the API Deployment (Kubernetes v1.32 docs)

**Recommendation: do not approve the design as proposed.** Six of the proposed settings either conflict with each other or rely on protection the docs say Kubernetes does not give. The fixes are listed below. Citations are `docs/` paths with line ranges. **[G]** marks a documented guarantee, **[C]** a configuration choice, **[P]** a prerequisite, and **[N]** something the docs do not establish. Unmarked claims that are my own reasoning are labelled *inference*.

## 1. Does the PDB keep five replicas available?

- **Node failure: no.** A node failure is an involuntary disruption. PDBs cannot prevent these, but such losses still count against the budget **[G]** (`concepts/workloads/pods/disruptions.md:21-35`, `:130-131`). The docs say a budget "does not truly guarantee" the minimum: a node can fail while the app is already at the minimum (`tasks/run-application/configure-pdb.md:147-154`).
- **Node drain: yes, for healthy Pods.** `kubectl drain` uses the Eviction API. It retries refused evictions until they succeed or a timeout expires (`disruptions.md:107-116`). With `minAvailable: 5`, an eviction is allowed only if at least 5 healthy (Ready) Pods remain (`configure-pdb.md:131-132`, `:236-240`), so with 6 replicas only one Pod can be evicted at a time. Because the app starts slowly, drains will stall until the replacement Pod is Ready (`disruptions.md:194-197`, `:224-232`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:61-64`).
- **Rolling update: no.** Deployments are not limited by PDBs during rolling updates. Pods taken down by the update do count against the budget (`disruptions.md:133-137`). With `maxUnavailable: 2`, only 4 of 6 Pods are guaranteed available (`concepts/workloads/controllers/deployment.md:1189-1199`), which is below the PDB's 5.
- **Recommended rollout [C]:** `maxUnavailable: 0` with `maxSurge: 1` or `2`. Both cannot be 0 (`deployment.md:1201-1206`). Terminating Pods are not counted as available, so expect extra resource use during the grace period (`deployment.md:327-332`). For the PDB, prefer `maxUnavailable: 1`, which adjusts as the replica count changes (`configure-pdb.md:174-176`). Also consider the `AlwaysAllow` unhealthy-Pod eviction policy so a misbehaving Pod cannot block a drain (`disruptions.md:139-142`).

## 2. Spreading replicas across zones

- **Settings [C]:** `topologyKey: topology.kubernetes.io/zone` and `maxSkew: 1`. `topologyKey` is a node label key; nodes sharing the same value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:116-120`).
- **`DoNotSchedule` vs `ScheduleAnyway`:** `DoNotSchedule` is the default and leaves a Pod unscheduled rather than break the skew limit. `ScheduleAnyway` always places the Pod but only prefers less-loaded zones, and that preference is weighed together with other scoring (`:122-126`, `:351-354`). Under `DoNotSchedule`, the scheduler won't make an imbalance worse, but the cluster can still be imbalanced (`reference/kubernetes-api/workload-resources/pod-v1.md:229-233`).
- **When a zone is unavailable [N]:** the docs give no guarantee here.
  - Domains are discovered only from nodes that exist. A zone scaled to zero nodes is not considered at all (`topology-spread-constraints.md:614-622`).
  - Spread is not maintained when Pods are removed (`:607-610`).
  - `minDomains` (with `DoNotSchedule`) treats the global minimum as 0 when fewer domains are eligible (`:95-115`). *Inference:* with `DoNotSchedule` + `minDomains: 3`, losing a zone can leave replacement Pods Pending; with `ScheduleAnyway`, they pile into the surviving zones. Choose deliberately, and check that two zones have enough capacity for six replicas.

## 3. Probes for slow startup

- **Startup probe [C]:** same endpoint as the liveness probe, with `failureThreshold × periodSeconds` covering the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **When other probes begin [G]:** liveness and readiness probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:474-500`, `configure-liveness-readiness-startup-probes.md:398-402`).
- **When traffic stops [G]:** a failing readiness probe removes the Pod's IP from Service endpoints (`pod-lifecycle.md:486-491`).
- **When the container restarts [G]:** a failing liveness probe, or a startup probe that exceeds its threshold, kills the container and applies the restart policy (`:480-497`).
- **Liveness tuning [C]:** give liveness a higher `failureThreshold` than readiness, so a Pod goes not-ready before it is killed. Liveness must indicate truly unrecoverable failure (`configure-liveness-readiness-startup-probes.md:21-23`, `:36-41`). *Inference:* the liveness check should not depend on the database, so a database outage doesn't restart every replica.

## 4. Termination order — 30 seconds is not guaranteed to be enough

1. The Pod is marked terminating and the grace period starts. That clock starts **before** `preStop` runs (`pod-lifecycle.md:584-595`; `pod-v1.md:1701`).
2. `preStop` runs. If it is still running when the grace period ends, it gets a one-off 2-second extension (`pod-lifecycle.md:592-600`).
3. TERM is sent to process 1 in each container, in no guaranteed order (`:603-610`).
4. When the grace period expires, SIGKILL is sent to any process still running (`:636-645`).

In parallel, the endpoint is kept but marked `ready=false`; `serving` shows the Pod's actual readiness (`:612-631`; `concepts/services-networking/endpoint-slices.md:86-117`).

**Conclusion [N]:** nothing guarantees that long requests finish within 30 seconds. Raise `terminationGracePeriodSeconds` **[C]** to exceed preStop time plus the longest request plus drain time, and measure that in testing.

## 5. Resources

- **CPU limit:** enforced by throttling — a hard cap **[G]**.
- **Memory limit:** enforced reactively by OOM kills, and only under memory pressure **[G]** (`concepts/configuration/manage-resources-containers.md:43-54`).
- **Limit without a request:** the limit is copied as the request (`:62-66`).
- **HPA on CPU utilization:** it divides usage by the CPU **request**. If any container lacks a request, utilization is undefined and the HPA takes no action for that metric **[P]** (`tasks/run-application/horizontal-pod-autoscale.md:89-103`). So: set CPU requests on every container, including sidecars, and set memory limits based on measured usage.

## 6. HPA behaviour

- **Ignored Pods:** Pods with a deletion timestamp are ignored and failed Pods are discarded (`horizontal-pod-autoscale.md:155-158`).
- **Missing metrics:** those Pods are recomputed as 100% of target on scale-down and 0% on scale-up (`:160-161`, `:183-186`).
- **Not-yet-ready Pods:** set aside, then assumed to use 0% on scale-up. Readiness windows are controlled by flags (30 s initial readiness delay; 5 min CPU initialization period) (`:163-191`).
- **Why scaling differs from the raw ratio:** the 0.1 tolerance (`:146-148`); no action if the adjusted ratio reverses direction (`:193-197`); and the default 300-second scale-down stabilization window plus rate policies (`:455-486`).
- **Interaction with the PDB [C]:** set `minReplicas` ≥ 6, or switch to a `maxUnavailable` PDB.

## 7. Least-privilege networking

- **Isolation [G]:** ingress and egress isolation are independent. A Pod becomes isolated in a direction once any policy selects it for that direction. Policies are additive (the union of what they allow). A connection needs both the source's egress and the destination's ingress to allow it (`concepts/services-networking/network-policies.md:51-81`).
- **Policies [C]:** start with default-deny ingress and egress (`:254-262`). Then allow: Service clients → API port; API → database port; and the database's ingress from the API.
- **DNS [N]:** the NetworkPolicy docs have no DNS-specific rule. `kube-dns` listens on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:158-172`). *Inference:* deny-all covers TCP and UDP (`network-policies.md:274-275`), so egress to DNS must be allowed explicitly.
- **Prerequisites [P]:** without a CNI plugin that enforces NetworkPolicy, policies have no effect (`:45-49`). Handling is eventual, and a new Pod may start without protection (`:355-385`). Behaviour on existing connections and for host-network Pods is implementation-defined (`:396-407`, `:464-472`).

## 8. Secrets

**Base64 is not protection.** Secrets are stored unencrypted in etcd by default, and anyone with API or etcd access can read them (`concepts/configuration/secret.md:36-39`). *Inference:* base64 in Git is effectively plaintext.

Required steps (`secret.md:41-52`):
- Enable encryption at rest **[C]**. A raw key in the EncryptionConfiguration is only a moderate improvement; KMS is preferred, and the config file must be access-restricted (`tasks/administer-cluster/encrypt-data.md:351-362`, `:494-500`).
- Grant least-privilege RBAC.
- Remember that permission to create Pods or Deployments in a namespace gives indirect read access to its Secrets and service accounts (`secret.md:39-41`; `concepts/security/rbac-good-practices.md:100-120`). Keep this app in its own namespace.

## 9. Storage reclaim policy

- **Changing the StorageClass:** its `reclaimPolicy` applies to PVs it dynamically creates, defaulting to `Delete` (`concepts/storage/storage-classes.md:126-135`). *Inference:* changing it later does not rewrite existing PVs; those must be patched individually (`concepts/storage/persistent-volumes.md:201-210`).
- **Delete:** removes both the PV and the external storage asset (`persistent-volumes.md:201-207`).
- **Retain:** keeps a "released" PV that must be reclaimed manually (`:186-199`).
- **Deleting a PVC:** triggers the reclaim policy. Deletion is postponed while a Pod is using it (`:123-136`).
- **StatefulSet deletion or scale-down:** retains PVCs by default. `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`) applies only to deletion and scale-down, not to node failure (`concepts/workloads/controllers/statefulset.md:387-436`).
- **Recommendation [C]:** use `Retain` for database volumes.

## 10. Prioritized rollout and validation checklist

1. Encrypt Secrets at rest (KMS preferred), remove plaintext Secrets from Git, and tighten RBAC and namespace boundaries (Q8).
2. Set PDB `maxUnavailable: 1` with `AlwaysAllow`; Deployment `maxUnavailable: 0`, `maxSurge: 1` (Q1).
3. Add a startup probe sized to startup time, a lightweight readiness probe, and a conservative liveness probe (Q3).
4. Size the grace period and preStop to request duration; test drains under load (Q4).
5. Set CPU requests on all containers and memory limits; HPA `minReplicas` ≥ 6 (Q5–6).
6. Add zone spread constraints and confirm two-zone capacity (Q2).
7. Confirm CNI enforcement, apply default-deny plus allow rules including DNS, and test both ends of each connection (Q7).
8. Use `Retain` for database storage, patch existing PVs, and rehearse a restore (Q9).

**Not guaranteed by these docs — must be validated in the application or cluster:**
- That long requests finish within the grace period.
- Actual startup time versus probe thresholds.
- Whether the remaining zones have capacity after losing one.
- That the CNI enforces NetworkPolicy, including DNS and existing connections.
- Database failover behaviour and data durability.
- That the HPA's metrics pipeline (Metrics Server) is installed (`horizontal-pod-autoscale.md:113-117`).