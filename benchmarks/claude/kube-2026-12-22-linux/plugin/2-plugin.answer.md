# Decision memo: API Deployment production design review (Kubernetes v1.32 docs)

**Verdict:** The design should not go to production as proposed. Four parts conflict with the docs:

- The rollout setting (`maxUnavailable: 2`) breaks the five-replica intent.
- Default-allow networking gives no isolation.
- Base64 Secrets in Git give no confidentiality.
- The termination timing has not been proven to fit long requests.

Each item below is labelled **G** (documented guarantee), **C** (configuration choice), **P** (prerequisite) or **N** (not established by these docs). All paths are under `docs/`.

---

### 1. Does the PDB guarantee five available replicas?

- **Node failure: no (G).** Hardware failure, VM deletion, kernel panic and network partition are *involuntary* disruptions (`concepts/workloads/pods/disruptions.md:21-34`). "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:130-131`).
- **Node drain: mostly yes (G).** `kubectl drain` uses the Eviction API, which respects PDBs and retries rejected evictions (`disruptions.md:108-117`). An eviction is allowed only if at least `minAvailable` Pods stay available afterwards (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:72`). With 6 replicas and `minAvailable: 5`, one eviction at a time is allowed (`disruptions.md:119-122`). Two caveats:
  - This only holds if administrators and automation actually use the Eviction API (**P**, `disruptions.md:108-110`).
  - Evicted Pods still terminate gracefully under their grace period (`disruptions.md:143-145`).
  - Consider `AlwaysAllow` for the unhealthy Pod eviction policy so that misbehaving Pods do not block drains (**C**, `disruptions.md:138-141`).
- **Rolling update: no (G).** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). `maxUnavailable: 2` lets availability drop to 4 of 6 (`concepts/workloads/controllers/deployment.md:1189-1200`).
- **Recommendation (C):** use `maxUnavailable: 0` with `maxSurge: 1`. Both values cannot be 0, but surge-only is allowed (`deployment.md:1194, 1204-1206`). This keeps 6 ready Pods while new ones come up. It needs spare capacity for one extra Pod (**P**, inference).

### 2. How should replicas be spread across zones?

- **`maxSkew` (G):** required and greater than 0. With `DoNotSchedule`, it is the largest allowed difference between a domain's matching-Pod count and the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:82-91`).
- **`topologyKey`:** only nodes carrying that label take part; nodes without it are skipped (`topology-spread-constraints.md:292-294`).
- **`DoNotSchedule` vs `ScheduleAnyway`:** `DoNotSchedule` leaves the Pod Pending if the constraint can't be met (`:294-295`). `ScheduleAnyway` always schedules and only *prefers* lower skew, balanced against other scoring factors (`:92-93, 350-354`). `minDomains` works only with `DoNotSchedule` (`:95-108`).
- **Recommendation (C):** `topologyKey` set to the zone label, `maxSkew: 1`, which gives 2/2/2 across three zones.
- **When a zone is unavailable (N):** the docs searched do not describe a zone outage directly. *Inference:* if the dead zone's nodes are still eligible, `DoNotSchedule` may leave replacement Pods Pending, while `ScheduleAnyway` lets them pile into the surviving zones. Decide this trade-off explicitly and test it.

### 3. Which probes fit slow startup?

- **Startup probe (C):** use the same check as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup time. The docs' example, 30 × 10 s, allows 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **When the other probes begin (G):** all other probes are disabled until the startup probe succeeds once. If it never succeeds, the container is killed and its restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:493-498`; probes task `:343-347`).
- **When traffic stops (G):** when readiness fails, the Pod's IP is removed from all matching Services' endpoints. Readiness counts as Failure before the initial delay (`pod-lifecycle.md:486-491`).
- **When a container restarts (G):** when liveness fails, the kubelet kills the container (`pod-lifecycle.md:479-483`).
- **Use readiness and liveness together** (probes task `:386-388`). Keep liveness checks shallow. *Inference:* a liveness probe that checks the database could restart every replica during a database outage.

### 4. Termination order, and is 30 s enough?

1. The Pod is marked Terminating with a deadline. The kubelet starts shutdown (`pod-lifecycle.md:584-590`).
2. If a `preStop` hook exists, it runs. The grace-period clock (default 30 s) is already running and includes the hook. If the hook is still running when the period expires, there is a one-off 2 s extension (`:591-601`).
3. The kubelet then sends TERM to PID 1 of each container (`:603-610`).
4. At the same time, the control plane updates EndpointSlices. Terminating endpoints stay listed but always have `ready=false`, so load balancers stop sending regular traffic. `serving` shows actual readiness (`:612-634`; `concepts/services-networking/endpoint-slices.md:102-117`).
5. When the grace period expires, SIGKILL goes to any process still running (`pod-lifecycle.md:638-641`).

**30 s is not guaranteed (N).** It is only a default. A `preStop` hook that needs longer requires a larger `terminationGracePeriodSeconds` (`:598-601`). Set the grace period above the longest request plus any `preStop` delay, measured in testing (**C**).

### 5. CPU requests, limits, memory, and HPA

- **CPU limits (G):** enforced by kernel throttling; a hard cap (`concepts/configuration/manage-resources-containers.md:43-46`).
- **Memory limits (G):** enforced reactively by OOM kills, and only when the kernel detects memory pressure (`:48-54`). So too little CPU makes the app slow, while too little memory can kill it.
- **HPA (G):** utilization is a percentage of the container's *request*. If any container lacks the relevant request, "CPU utilization for the Pod will not be defined and the autoscaler will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **Action (P):** set CPU requests on every container, sidecars included.

### 6. HPA behavior: missing metrics, not-ready Pods, stabilization

- **Ignored and set aside (G):** Pods being deleted are ignored and failed Pods are discarded. Pods with missing metrics, or that are not yet ready (or whose last metric point predates readiness, for CPU), are set aside (`horizontal-pod-autoscale.md:153-165`).
- **Conservative recalculation (G):** missing metrics count as 100% of target on scale-down and 0% on scale-up. Not-ready Pods count as 0% on scale-up. If the recalculated ratio reverses direction or falls within tolerance, nothing happens (`:180-196`).
- **Status vs decision:** the status reports the original average, not the adjusted one (`:198-202`).
- **Stabilization (G):** the default scale-down window is 300 s. Scale-up has no window and can add the greater of 100% or 4 Pods every 15 s (`:457-486`).
- **Why scaling differs from the raw ratio:** for this slow-starting app, new Pods stay "not ready" for a long time, and the window delays scale-down, so actual scaling departs from the raw ratio.

### 7. Least-privilege networking

- **Isolation (G):** Pods are non-isolated by default. A policy whose `policyTypes` includes Ingress or Egress isolates that direction. Allowed traffic is the union of all applicable rules, which are additive, and reply traffic is implicitly allowed (`concepts/services-networking/network-policies.md:59-73`).
- **Both ends must allow (G):** both the source's egress and the destination's ingress must permit a connection (`:79-81`).
- **Recommendation (C):**
  - Start with a namespace default deny for both directions (`:256-262`).
  - Allow ingress from the Service's clients.
  - Allow egress to the database, which also needs a matching ingress rule on the database side.
- **DNS (N, inference):** the retrieved passages do not spell out DNS. Inference: once egress is denied, DNS lookups need an explicit egress rule. Test this.
- **CNI support (P):** NetworkPolicy without a supporting network plugin "will have no effect" (`:47-49`). `endPort` also needs CNI support (`:301-307`).

### 8. Is base64 enough for Secrets?

**No (G).** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them (`concepts/configuration/secret.md:35-40`). Base64 is "obscured but not secret" (`:305-307`). Base64 Secrets in Git amount to plaintext credentials in Git (inference).

Required steps (`secret.md:42-48`):

- **Encryption at rest (P):** without `--encryption-provider-config`, or with `identity` as the first provider, there is no encryption at rest (`tasks/administer-cluster/encrypt-data.md:58-66`). Verify it in etcd (`tasks/administer-cluster/kms-provider.md:341-346`).
- **Least-privilege RBAC** on Secrets.
- **Restrict which containers** can access each Secret.
- **Consider an external secret store.**

**Pod-create permission matters (G):** anyone who can create Pods, or Deployments, can read any Secret in that namespace and act as any ServiceAccount there (`secret.md:38-40`; `concepts/security/rbac-good-practices.md:102-120`). Restrict who can deploy, and enforce Baseline or Restricted Pod Security (`rbac-good-practices.md:110-114`).

### 9. StorageClass reclaim policy and existing PVs

- **Changing the class (G):** dynamically created PVs take the class's `reclaimPolicy` (default Delete) when they are created (`concepts/storage/storage-classes.md:128-135`; `reference/kubernetes-api/config-and-storage-resources/storage-class-v1.md:93-95`). Existing PVs must be edited or patched individually (`concepts/storage/persistent-volumes.md:206-210`). *Inference:* changing the class does not retroactively change existing PVs.
- **Delete (G):** removes both the PV and the external storage asset (`persistent-volumes.md:203-206`).
- **Retain (G):** after the PVC is deleted, the PV becomes "Released" and needs manual cleanup; the asset survives PV deletion (`:187-199`).
- **StatefulSet vs PVC deletion (G):** deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default Retain) needs the `StatefulSetAutoDeletePVC` feature gate (**P**, `:389-415`). It does not apply when a Pod is replaced after node failure (`:417-421`). Deleting the PVC itself is what triggers the PV's reclaim policy.
- **Recommendation (C):** use `Retain` for database volumes.

### 10. Prioritized rollout and validation checklist

1. Remove Secrets from Git. Enable and verify encryption at rest. Tighten Secret and Pod-create RBAC (§8).
2. Confirm the CNI enforces NetworkPolicy. Apply default deny, then ingress, database and DNS allows (§7).
3. Set the rollout to `maxUnavailable: 0`, `maxSurge: 1`. Keep the PDB at `minAvailable: 5`, plus `AlwaysAllow` for unhealthy Pods (§1).
4. Add a zone spread with `maxSkew: 1` (§2).
5. Add startup, readiness and liveness probes sized to measured startup time (§3).
6. Size `terminationGracePeriodSeconds` and `preStop` to the request length (§4).
7. Set CPU requests on all containers and a memory limit. Review HPA behavior (§5–6).
8. Patch existing database PVs to Retain (§9).

**Limits these docs do not guarantee and that need validation (N):**

- Worst-case startup and longest request duration, so probe thresholds and grace period are actually sufficient.
- Whether all drain and autoscaling tools in the cluster use the Eviction API (`disruptions.md:56-59`).
- Behavior during a zone outage and whether spare capacity exists for surge Pods and rescheduling.
- How the CNI enforces policy, including DNS.
- Database failover, connection draining and storage-provider Delete/Retain semantics.
- Five-replica availability during *involuntary* failures, which the PDB cannot provide.