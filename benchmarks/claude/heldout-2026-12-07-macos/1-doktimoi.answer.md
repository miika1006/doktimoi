# Decision memo: shared-cluster batch platform (Kubernetes v1.32 docs)

**Verdict:** The design can work, but it depends on configuration, admission tooling and application behaviour. Several parts the team may assume are guaranteed are not. The biggest ones: a CronJob does not promise exactly one run, preemption honours PDBs only on a best-effort basis, and node-pressure eviction ignores both PDBs and grace periods.

Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs.

---

### 1. CronJob: exactly one Job per schedule?
**No.** [G] A CronJob creates a Job "approximately once per execution time". There are cases where two Jobs are created, or none, so Jobs "should be _idempotent_" (`concepts/workloads/controllers/cron-jobs.md:211-218`).
- **concurrencyPolicy:** `Allow` is the default. `Forbid` skips a new run while the previous one is still running. `Replace` cancels the running Job and starts a new one. The policy only applies to Jobs from the same CronJob (`cron-jobs.md:128-143`).
- **Missed schedules:** a run blocked by `Forbid` counts as missed. If more than 100 schedules are missed, the controller does not start the Job and logs an error. When `startingDeadlineSeconds` is set, missed runs are counted only within that window. A value under 10 s may mean the Job is never scheduled, because the controller checks every 10 s (`cron-jobs.md:224-244`). With `Allow` and an unset or large deadline, Jobs "will always run at least once" (`cron-jobs.md:220-222`).
- **Time zone:** if `.spec.timeZone` is unset, the schedule uses the kube-controller-manager's local time zone. [C] Set it explicitly, e.g. `Etc/UTC` (`cron-jobs.md:176-188`). If the time zone name becomes invalid, the controller stops creating Jobs and emits an `UnknownTimeZone` event (`reference/kubernetes-api/workload-resources/cron-job-v1.md:57-90`).
- **Recommendation [C]:** use `Forbid` for hours-long reports, set an explicit time zone, and set `startingDeadlineSeconds` well above 10 s. Use the v1.32 annotation `batch.kubernetes.io/cronjob-scheduled-timestamp` to deduplicate runs (`cron-jobs.md:219-221`).

### 2. Job failure limits
- [G] `backoffLimit` defaults to 6. Retries back off exponentially (10 s, 20 s, 40 s…), capped at 6 min. With `OnFailure`, container restarts inside Pending/Running Pods also count toward the limit (`concepts/workloads/controllers/job.md:358-382`).
- [G] Only `restartPolicy` `Never` or `OnFailure` is allowed (`job.md:209-221`). With `OnFailure`, the Pod is terminated once the limit is reached, which makes debugging harder (`job.md:377-382`).
- [G] **`activeDeadlineSeconds` wins over `backoffLimit`.** When the deadline is reached, running Pods are terminated, the Job fails with `DeadlineExceeded`, and no more retries start (`job.md:628-636`). Set it on the Job spec, not the Pod spec (`job.md:655-658`). Either failure is permanent and needs manual action (`job.md:660-663`).
- [G] `ttlSecondsAfterFinished` only starts counting after the Job is Complete or Failed. It then deletes the Job and its Pods together (`job.md:737-777`). CronJobs also clean up with `successfulJobsHistoryLimit` (default 3) and `failedJobsHistoryLimit` (default 1) (`cron-jobs.md:162-174`).
- [G] The same program may start twice even with parallelism=1 (`job.md:339-341`).

### 3. Pinning Pods to batch nodes
[G] A taint plus a toleration only *allows* batch Pods onto the batch nodes. It does not keep them there. To also restrict them to those nodes, add a node label and a required node affinity. The docs suggest an admission controller to inject both (`concepts/scheduling-eviction/taint-and-toleration.md:176-191`).
- **NoSchedule:** blocks new Pods without a matching toleration. Running Pods are **not** evicted.
- **NoExecute:** evicts running Pods that don't tolerate the taint. Pods with `tolerationSeconds` are evicted after that time (`taint-and-toleration.md:101-174`).
- [C] Use `NoSchedule` for the steady state. Use `NoExecute` only to clear nodes that are already occupied.

### 4. Priority and preemption
- [G] PriorityClass is cluster-scoped. User values go up to 1,000,000,000. Pods with no class get priority 0 unless a `globalDefault` class exists (`concepts/scheduling-eviction/pod-priority-preemption.md:51-76`).
- [C] Give interactive services a higher class than batch. `preemptionPolicy: Never` lets a Pod jump the queue without evicting others. Such a Pod can still be preempted itself (`pod-priority-preemption.md:103-147`).
- [G] Preemption victims get their full graceful termination period, so the preemptor waits for it. It may also land on a different node than the one nominated (`pod-priority-preemption.md:196-227`).
- [G] **PDBs are best effort during preemption.** Victims are removed even if that violates their PDB (`pod-priority-preemption.md:229-238`). Preemption does not consider QoS (`pod-priority-preemption.md:343-353`).
- [N] The docs do not show that preempting batch Pods frees interactive capacity, because batch Pods sit on tainted, dedicated nodes. Preemption only helps if interactive Pods can schedule on those nodes, which they cannot without a toleration. **This is a design conflict to resolve.**

### 5. ResourceQuota
- [G] Once a namespace has a CPU or memory quota, every new Pod must specify requests or limits for that resource, or admission may reject it. The docs suggest LimitRanger/LimitRange to set defaults (`concepts/policy/resource-quotas.md:39-61`).
- [G] A request that would exceed the quota fails with `403 FORBIDDEN` (`resource-quotas.md:36-37`). For a Job, this shows up as Pod-creation failures, not a rejected Job. The Deployment example shows this as `FailedCreate`/`exceeded quota` (`concepts/workloads/controllers/deployment.md:988-1014`).
- [G] Quota changes "will [not] affect already created resources". Contention is handled first-come-first-served (`resource-quotas.md:73-77`).
- [N] A quota does not reserve node capacity.

### 6. ConfigMap edits
- [G] **Mounted volume:** updates arrive eventually. The delay is the kubelet sync period plus the cache propagation delay (watch by default) (`concepts/configuration/configmap.md:191-209`). One task page gives defaults of 1 min + 1 min TTL (`tasks/configure-pod-container/configure-pod-configmap.md:743-761`).
- [G] **subPath mounts** never receive updates. **Environment variables** are not updated and need a Pod restart (`configmap.md:205-209`).
- [G] **Immutable ConfigMaps** cannot be edited or made mutable again. You can only delete and recreate them, and existing Pods should be recreated (`configmap.md:299-328`; `tutorials/configuration/updating-configuration-via-a-configmap.md:723-734`).
- [C] For hours-long runs, a mid-run edit can give one Job mixed settings. Read config once at start. Better still, use a versioned immutable ConfigMap per release and point the CronJob template at it.

### 7. Node memory-pressure eviction
- [G] The kubelet first evicts BestEffort/Burstable Pods whose usage exceeds their requests, ordered by priority and then by how far they exceed. Guaranteed Pods, and Burstable Pods under their requests, go last (`concepts/scheduling-eviction/node-pressure-eviction.md:318-362`). A lower-priority Pod under its requests is not evicted (`pod-priority-preemption.md:355-369`).
- [G] **PDBs and `terminationGracePeriodSeconds` are not honoured.** Soft thresholds use `eviction-max-pod-grace-period`. Hard thresholds use 0 s. Evicted Pods are marked `Failed` (`node-pressure-eviction.md:1-36`).
- Inference: a Failed Pod counts toward `backoffLimit` (see `job.md:368-371`). Setting batch requests equal to limits reduces the risk of eviction.

### 8. Restricted Pod Security Standard
- [G] Restricted includes everything in Baseline, plus:
  - only these volume types: configMap, csi, downwardAPI, emptyDir, ephemeral, PVC, projected, secret;
  - `allowPrivilegeEscalation` not allowed;
  - `runAsNonRoot` required, and `runAsUser` must not be 0;
  - seccomp set explicitly (Unconfined or unset is forbidden);
  - all capabilities dropped (`ALL`), with only `NET_BIND_SERVICE` allowed back.

  Source: `concepts/security/pod-security-standards.md:313-456`.
- [G] The modes are `enforce`, `audit` and `warn` (`tutorials/security/cluster-level-pss.md:36-40`). `audit` records violations in audit logs without blocking. `warn` returns a warning to the user straight away. A server dry-run of the `enforce` label lists existing Pods that would violate it (`tasks/configure-pod-container/migrate-from-psp.md:247-272`). `enforce` is the blocking mode.
- [N] The primary Pod Security Admission concept page is not in the index (a path search found no source). The rejection semantics and how the modes treat workload templates are therefore not verified here. Cluster-wide defaults and exemptions can be set in `AdmissionConfiguration` (`cluster-level-pss.md:159-215`; `migrate-from-psp.md:311-320`).

### 9. API credentials
- [G] By default the ServiceAccount admission controller adds a projected token volume. The token is bound to the Pod, expires (1 h default) and is refreshed by the kubelet (`reference/access-authn-authz/service-accounts-admin.md:228-275`).
- [C] To opt out, set `automountServiceAccountToken: false` on the ServiceAccount or on the Pod. The Pod setting takes precedence (`tasks/configure-pod-container/configure-service-account.md:67-100`).
- Avoid long-lived Secret-based tokens (`concepts/security/service-accounts.md:163-187`).

### 10. Rollout and validation checklist (in priority order)
1. Apply PSS `restricted` in `audit` and `warn` mode on every team namespace. Dry-run `enforce`, fix the batch Pod templates, then turn on `enforce`.
2. Create a dedicated batch ServiceAccount per namespace with `automountServiceAccountToken: false`.
3. Add a ResourceQuota and LimitRange together, and set batch requests equal to limits.
4. Taint batch nodes `NoSchedule` and label them. Inject the toleration and required affinity through admission. **Resolve the preemption/dedicated-node conflict** from Q4.
5. Create the PriorityClasses: interactive high, batch low. Set a short grace period for batch Pods so preemption gaps stay small.
6. Configure the CronJob: `Forbid`, explicit `timeZone`, `startingDeadlineSeconds` > 10 s, history limits, and an idempotent job keyed on the scheduled-timestamp annotation.
7. Configure the Job: `restartPolicy: Never`, `backoffLimit`, and `activeDeadlineSeconds` sized above the worst-case runtime plus back-off; add `ttlSecondsAfterFinished` if needed.
8. Use versioned immutable ConfigMaps, avoid subPath and env-var consumption, and read config once at start.

**Limits that still need cluster or application validation:**
- **Idempotency** and duplicate or missed runs in practice.
- **Deadline sizing:** whether `activeDeadlineSeconds` versus real runtime, plus retries, finishes within the nightly window.
- **Eviction and preemption losses:** the effect of losing a Pod without its grace period or PDB on hours of work. Checkpointing is [N].
- **Real ConfigMap propagation delay** under this cluster's kubelet cache strategy.
- **Quota headroom versus node capacity:** quotas reserve nothing.
- **Admission injection:** whether the controller that adds tolerations and affinity actually exists. The docs only suggest one.