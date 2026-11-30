# Decision memo: Kubernetes v1.32 shared batch platform

**Verdict:** Approve the design only with the conditions below. The docs promise less than the design assumes in five places: exactly-once scheduling, PDBs during preemption, PDBs and grace periods during node-pressure eviction, hot reload of ConfigMap settings, and Pods yielding automatically. Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs.

## 1. CronJob: is there exactly one Job per schedule?

- **[G] No.** A CronJob creates a Job only "approximately once" per scheduled time. Sometimes two Jobs are created, sometimes none, so Jobs "should be _idempotent_" (`concepts/workloads/controllers/cron-jobs.md:211-218`).
- **[C] concurrencyPolicy:**
  - `Allow` is the default and lets runs overlap.
  - `Forbid` skips the new run while the previous one is still running. `startingDeadlineSeconds` can still start a run after the previous one finishes.
  - `Replace` stops the running Job and starts the new one.
  - The policy applies only to Jobs from the same CronJob (`cron-jobs.md:128-143`).
  - For multi-hour nightly runs, use `Forbid`. `Replace` would throw away hours of work.
- **startingDeadlineSeconds and missed runs:**
  - **[G]** With `Allow` and the deadline unset or large, Jobs run "at least once".
  - **[G]** Values under 10 s may never schedule, because the controller checks every 10 s.
  - **[G]** More than 100 missed schedules stops Job creation. When the deadline is set, missed runs are counted only within that window.
  - **[G]** With `Forbid`, a run skipped because the previous one is still running counts as missed (`cron-jobs.md:220-244`).
- **Time zone:**
  - **[G]** Without `.spec.timeZone`, the schedule follows the kube-controller-manager's local time zone (`cron-jobs.md:176-188`).
  - **[G]** `CRON_TZ`/`TZ` inside the schedule is rejected since 1.29 (`cron-jobs.md:190-201`).
  - **[G]** If the zone becomes invalid, Job creation stops with an `UnknownTimeZone` event (`reference/kubernetes-api/workload-resources/cron-job-v1.md:57-90`).
  - **[C]** Set `timeZone` explicitly.
  - **[N]** The docs do not cover behaviour across DST changes.

## 2. Job failure and time limits

- **[G] Retries:** `backoffLimit` defaults to 6. Failed Pods are recreated with exponential back-off (10 s, 20 s, 40 s …, capped at 6 min). With `OnFailure`, container restarts also count toward the limit, and the Pod is terminated once the limit is reached (`concepts/workloads/controllers/job.md:358-382`).
- **[G] restartPolicy:** A Job accepts only `OnFailure` or `Never`; the Pod default is `Always` (`job.md:1186-1194`).
- **[G] Which limit wins:** `activeDeadlineSeconds` covers the whole Job, however many Pods it creates.
  - When it is reached, running Pods are terminated and the Job fails with reason `DeadlineExceeded`.
  - It "takes precedence over" `backoffLimit`, so the deadline wins even when retries remain.
  - Set it on the Job spec, not the Pod template (`job.md:615-658`).
- **[G] Cleanup:** `ttlSecondsAfterFinished` deletes a finished Job (Complete or Failed) and its Pods. It does not cap run time. Unset means the Job is never auto-deleted (`job.md:737-793`; `reference/kubernetes-api/workload-resources/job-v1.md:101-107`).
- **[C] Settings:**
  - Use `restartPolicy: Never` so failed Pods and their logs are kept for debugging.
  - Set the deadline above the longest expected run plus back-off time.
  - Set a TTL long enough for log collection.

## 3. Keeping batch Pods on batch nodes

- **[G] Taints alone are not enough.** A taint plus toleration lets batch Pods onto the dedicated nodes "as well as any other nodes". To make them use *only* those nodes, also label the nodes and add a required node affinity (`concepts/scheduling-eviction/taint-and-toleration.md:176-191`).
- **[G] NoSchedule vs NoExecute** (`taint-and-toleration.md:101-150`):
  - `NoSchedule` blocks new Pods without a toleration but does **not** evict running ones.
  - `NoExecute` also evicts Pods already running, either immediately or after `tolerationSeconds`.
  - `PreferNoSchedule` is only a preference.
- **[G] Required affinity is checked only at scheduling time.** If a node's labels change later, the Pod "may or may not" be evicted (`reference/kubernetes-api/workload-resources/pod-v1.md:1850-1876`).
- **[C] Recommendation:**
  - Taint batch nodes `NoSchedule` and add the label.
  - Give batch Pods the toleration plus required affinity.
  - Use `NoExecute` only when draining, because it kills multi-hour runs.
- **[P]** The docs suggest an admission controller to add these settings (`taint-and-toleration.md:176-191`). Otherwise every team's template must carry them.

## 4. Priority and preemption

- **[G] PriorityClass:** cluster-scoped. Values go up to 1 000 000 000, and the `system-` prefix is reserved. Without a `globalDefault` class, Pods get priority 0 (`concepts/scheduling-eviction/pod-priority-preemption.md:51-76`).
- **[C]** Give interactive services a higher class than batch.
- **[G] preemptionPolicy:** `Never` puts a Pod ahead in the queue but it cannot preempt. Such Pods can still be preempted. The default is `PreemptLowerPriority` (`pod-priority-preemption.md:103-134`; `reference/kubernetes-api/workload-resources/priority-class-v1.md:29-59`).
- **[G] Victims get their graceful termination period.** This creates a delay before the preemptor runs, and the preemptor may end up on a different node (`pod-priority-preemption.md:196-228`).
- **[G] PDBs during preemption are best effort.** Preemption still happens if no victim avoids a PDB violation (`pod-priority-preemption.md:230-238`).
- **[G]** Preemption ignores QoS class (`pod-priority-preemption.md:343-369`).
- **[N] Taints limit who yields.** Batch nodes are tainted, so interactive Pods that lack the toleration cannot preempt onto them. Batch Pods therefore only yield where both kinds of Pod can schedule. The docs do not cover this combination, so it needs testing.

## 5. ResourceQuota

- **[G] Every new Pod must declare CPU and memory.** With a CPU/memory quota, each new Pod must set requests or limits for those resources, or it may be rejected. A LimitRange or the `LimitRanger` admission controller can supply defaults (`concepts/policy/resource-quotas.md:38-60`).
- **[G] Pods over quota are rejected** with `403 FORBIDDEN` (`resource-quotas.md:35-36`).
- **[G] Contention is first come, first served.** "Neither contention nor changes to quota will affect already created resources", so a new quota does not evict running Pods (`resource-quotas.md:72-77`).
- **[G] Scoped quotas** can target `Terminating`/`NotTerminating` (Pods with or without `activeDeadlineSeconds`) or a `PriorityClass` (`resource-quotas.md:215-279`).
- **[N] Rejection is not visible as a failed Job.** When the Job controller's Pod creation is refused, the CronJob still shows success. Validate how quota rejections surface for Jobs.

## 6. ConfigMap edits during the day

| Consumer | Sees the change? | Source |
|---|---|---|
| Mounted volume | **[G]** Yes, "eventually": after the kubelet sync period plus cache delay. With TTL-based caching this is up to about 1 min + 1 min by default. | `tasks/configure-pod-container/configure-pod-configmap.md:743-761`; `concepts/configuration/configmap.md:191-209` |
| subPath mount | **[G]** Never | same ranges |
| Environment variables | **[G]** No; needs a Pod restart | `configmap.md:191-209` |
| Immutable ConfigMap | **[G]** Cannot change; create a new name and switch Pods to it | `tutorials/configuration/updating-configuration-via-a-configmap.md:548-605`; `concepts/configuration/secret.md:607-618` |

- **Risk:** A multi-hour run reading a mounted file could see mixed settings partway through.
- **[N]** The docs do not say whether the application re-reads the file.
- **[C] Recommendation:** Use versioned immutable ConfigMaps, so each run is pinned to one version.

## 7. Node memory pressure

- **[G] Eviction order:** The kubelet first evicts Pods whose usage exceeds their requests, ordered by priority and then by how far over their requests they are. Guaranteed Pods and Burstable Pods under their requests go last, by priority. QoS class is not used directly (`concepts/scheduling-eviction/node-pressure-eviction.md:318-362`; `pod-priority-preemption.md:343-369`).
- **[G] PDBs and grace periods are not honored.** The kubelet ignores PDBs and `terminationGracePeriodSeconds`.
  - Soft thresholds use `eviction-max-pod-grace-period`.
  - Hard thresholds use 0 s (`node-pressure-eviction.md:1-36`).
  - Without a configured maximum grace period, soft eviction kills Pods immediately (`node-pressure-eviction.md:185-206`).
- **[C] Batch nodes:** Set memory requests equal to limits so batch Pods are not the first to be evicted.

## 8. Restricted Pod Security Standard

- **[G] What Pods must set:**
  - `runAsNonRoot: true`
  - `allowPrivilegeEscalation: false`
  - `capabilities.drop` including `ALL`
  - seccomp `RuntimeDefault` or `Localhost`
  - only allowed volume types (configMap, projected, secret, emptyDir, PVC, and similar)

  Sources: `concepts/security/pod-security-standards.md:320-345`, `:362-369`, `:403-408`, `:433-442`; the warning example in `tutorials/security/cluster-level-pss.md:283-307`.
- **[G] Modes:**
  - **enforce** rejects violating Pods.
  - **audit** records violations in audit logs without blocking.
  - **warn** returns the warning to the user immediately (`tasks/configure-pod-container/migrate-from-psp.md:247-272`).
  - Warnings also appear for Job and CronJob templates (`reference/labels-annotations-taints/_index.md:2453-2468`).
- **[N] Enforce checks Pods, not templates.** A non-compliant CronJob can be created, and its Pods are rejected later at night.
- **[P] Missing page:** The Pod Security admission concept page is not in the corpus. Exemptions and version pinning are documented only in the tutorial (`cluster-level-pss.md:159-215`).
- **[P]** The docs also recommend a separate review of security contexts (`concepts/security/security-checklist.md:100-136`).

## 9. ServiceAccount tokens

- **[G] Two places to turn it off:** Set `automountServiceAccountToken: false` on the ServiceAccount or on the Pod. If both set a value, the Pod spec wins (`tasks/configure-pod-container/configure-service-account.md:67-100`).
- **[G] Default behaviour:** The admission controller assigns `default` when no ServiceAccount is named. It mounts the token volume unless either field is `false` (`reference/access-authn-authz/service-accounts-admin.md:396-421`).
- **[C] Recommendation:**
  - Set `false` on each namespace's `default` ServiceAccount and in the batch Pod templates.
  - Create a dedicated ServiceAccount only for jobs that actually need the API.

## 10. Prioritized rollout checklist

1. Apply PSS `warn` + `audit` = restricted on team namespaces, then dry-run `enforce`, then enforce (`migrate-from-psp.md:247-272`).
2. Disable token automount on the `default` ServiceAccounts and in templates (`configure-service-account.md:67-100`).
3. Add a LimitRange with defaults before the quotas, then apply ResourceQuotas (`resource-quotas.md:38-60`).
4. Create PriorityClasses: interactive high; batch low, possibly with `preemptionPolicy: Never` (`pod-priority-preemption.md:51-134`).
5. Taint and label batch nodes. Add tolerations and required affinity through admission or templates (`taint-and-toleration.md:176-191`).
6. Configure the CronJob: `Forbid`, a `startingDeadlineSeconds` well above 10 s, and an explicit `timeZone`. Make the job idempotent (`cron-jobs.md:128-244`).
7. Configure the Job: `restartPolicy: Never`, tuned `backoffLimit`, `activeDeadlineSeconds`, `ttlSecondsAfterFinished` (`job.md:358-382`, `615-658`, `737-793`).
8. Use versioned immutable ConfigMaps (`updating-configuration-via-a-configmap.md:548-605`).

**Limits that still need validation (not guaranteed by these docs):**

- **(a)** Duplicate or missing CronJob runs. The report must be idempotent; test controller downtime and restarts.
- **(b)** PDBs are best effort during preemption and ignored during node-pressure eviction. Test with load.
- **(c)** Whether interactive Pods can actually preempt batch Pods given the taint layout.
- **(d)** Whether the application re-reads mounted config, and what kubelet cache delay this cluster really has.
- **(e)** Whether checkpointing is needed. Multi-hour jobs can be preempted or evicted with a 0 s grace period, and the docs do not show any resume behaviour.
- **(f)** How quota rejections of Job Pods surface in monitoring.
- **(g)** Whether CronJob Pods pass restricted admission at run time, not just at template creation.