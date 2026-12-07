# Decision memo: shared-cluster batch platform (Kubernetes v1.32 docs)

**Verdict:** The design can work, but several of its key assumptions are best-effort behaviour, not guarantees. CronJob runs are approximate, PodDisruptionBudgets (PDBs) are not fully protected during preemption, and node-pressure eviction ignores both PDBs and the configured grace period. The jobs therefore have to be idempotent and able to restart from checkpoints.

Labels used below: **[G]** documented guarantee or behaviour, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs. Citations are `path:lines` under `docs/`.

---

### 1. Does a CronJob guarantee exactly one Job per schedule?
**No [G].** A CronJob creates a Job "approximately once per execution time". Sometimes two Jobs are created, sometimes none, and the docs say "the Jobs that you define should be _idempotent_" (`concepts/workloads/controllers/cron-jobs.md:213-217`).
- **concurrencyPolicy [C]:** `Allow` is the default and lets runs overlap. `Forbid` skips the new run if the previous one is still going, but `startingDeadlineSeconds` is still applied after the previous run finishes, so a late run can start then. `Replace` replaces the running Job with a new one (`cron-jobs.md:134-140`). For multi-hour reports, **Forbid** is the choice. With `Replace`, a slow run would be killed by the next schedule.
- **startingDeadlineSeconds [C]:** if the delay since the scheduled time is longer than this value, that run is skipped (`cron-jobs.md:121-123`). Missed runs count as failed (`reference/kubernetes-api/workload-resources/cron-job-v1.md:94`). A run skipped under `Forbid` counts as missed (`cron-jobs.md:240`).
- **Missed schedules [G]:** if more than 100 schedules were missed, the controller does not start the Job and logs an error (`cron-jobs.md:232`). Setting `startingDeadlineSeconds` limits that count to the deadline window, so catch-up still happens (`cron-jobs.md:246-248`).
- **Time zone [C/G]:** without `.spec.timeZone`, the schedule uses the kube-controller-manager's local time zone (`cron-jobs.md:180-181`). Set `.spec.timeZone`, for example `Etc/UTC` (`cron-jobs.md:183-186`). If the zone name becomes invalid, the controller stops creating Jobs and emits an `UnknownTimeZone` event (`cron-job-v1.md:84`).

### 2. How do Job failure and time limits interact?
- **restartPolicy [C]:** with `OnFailure`, a failed container is re-run inside the same Pod on the same node. With `Never`, a failure produces a new Pod (`concepts/workloads/controllers/job.md:318-323`).
- **backoffLimit [G]:** counts failed Pods, plus container retries when `restartPolicy` is `OnFailure`. When the limit is reached, the Job is marked failed and its running Pods are terminated (`job.md:369-371`, `job.md:623-626`). With `OnFailure`, that termination makes debugging harder, so the docs suggest `Never` or a logging system (`job.md:376-382`). A `podFailurePolicy` cannot be combined with `OnFailure` (`reference/kubernetes-api/workload-resources/job-v1.md:125`).
- **activeDeadlineSeconds wins [G]:** it takes precedence over `backoffLimit`. Once the deadline is reached, no more Pods are created even if retries remain (`job.md:634-636`, example at `job.md:640-655`).
- **ttlSecondsAfterFinished [C]:** after a Job finishes (Complete or Failed), it becomes eligible for deletion once the TTL passes. If unset, the Job is never deleted automatically (`job-v1.md:103`, `job.md:754-768`). A short TTL also removes failed Pods' evidence, so ship logs elsewhere first.

### 3. How do we keep batch Pods on batch nodes, and other Pods off them?
- A taint plus a matching toleration only **allows** batch Pods onto the tainted nodes. It does not stop them from running elsewhere. To make the nodes dedicated, also label them and give the batch Pods a required node affinity for that label (`concepts/scheduling-eviction/taint-and-toleration.md:181-191`). In short: the taint keeps other Pods off, and the affinity keeps batch Pods on.
- The docs suggest adding the tolerations and affinity automatically with an admission controller or mutating webhook (`taint-and-toleration.md:181-191`, `concepts/security/multi-tenancy.md:315-321`) [C].
- **NoSchedule vs NoExecute [G]:** NoSchedule only affects scheduling. NoExecute also evicts running Pods that don't tolerate the taint, immediately. A Pod with `tolerationSeconds` stays bound for that long, and one without it stays forever (`taint-and-toleration.md:101-106`, `157-161`; `reference/kubernetes-api/workload-resources/pod-v1.md:187`). Use NoSchedule for the dedication taint. DaemonSet Pods get NoExecute tolerations for not-ready and unreachable nodes (`taint-and-toleration.md:284-288`).

### 4. How do batch Pods yield through priority and preemption?
- **[C]** Give batch Pods a low-value PriorityClass and interactive services a higher one. `preemptionPolicy` defaults to `PreemptLowerPriority`; `Never` queues a Pod ahead of lower-priority Pods without letting it preempt anything (`reference/kubernetes-api/workload-resources/priority-class-v1.md:59`; `concepts/scheduling-eviction/pod-priority-preemption.md:107-118`, `138-147`). Batch can use `Never` so it never evicts anything itself.
- **Graceful termination [G]:** preempted Pods (victims) get their full termination grace period before the pending Pod can take the space. The docs suggest a short grace period for low-priority Pods to shorten that gap (`pod-priority-preemption.md:218-228`). `nominatedNodeName` does not guarantee where the pending Pod lands (`pod-priority-preemption.md:203-212`).
- **PDBs: best effort only [G].** The scheduler tries to avoid violating PDBs, but if it can't, preemption happens anyway (`pod-priority-preemption.md:232-238`).
- **[N]** The docs do not say whether interactive Pods would need to preempt across the dedicated batch nodes at all. With dedicated nodes, they normally don't share capacity.

### 5. What does a CPU/memory ResourceQuota require from Pods?
- **[P]** Once a namespace has quotas on `cpu` and `memory`, Pods must specify requests or limits for them, or creation may be rejected. LimitRanger can supply defaults (`concepts/policy/resource-quotas.md:39-41`). The ResourceQuota admission controller must be enabled (`reference/access-authn-authz/admission-controllers.md:776-779`).
- **[G]** A create or update that would exceed the quota fails with `403 FORBIDDEN` (`resource-quotas.md:36-37`). For a Job, this means its Pods are not created. **[N]** How the Job controller retries in that case is not covered in the passages I read.
- **[G]** "Neither contention nor changes to quota will affect already created resources" (`resource-quotas.md:77`). Running Pods keep running.

### 6. Who sees ConfigMap edits, and when?
- **Mounted volumes [G]:** updated *eventually*. The delay can be as long as the kubelet sync period plus the cache propagation delay (`concepts/configuration/configmap.md:193-203`). The application still has to re-read the file **[N]**.
- **subPath mounts [G]:** never receive updates (`configmap.md:207-209`).
- **Environment variables [G]:** not updated; the Pod has to restart (`configmap.md:205`).
- **Immutable ConfigMaps [G]:** cannot be changed or switched back to mutable; you can only delete and recreate them, and the docs recommend recreating the Pods (`configmap.md:325-328`, `303-310`).
- **Recommendation:** because operators edit during the day, a long-running Job could otherwise see settings change mid-run. Make each run's config explicit: either read it once from env at startup, or use versioned immutable ConfigMaps.

### 7. Who gets evicted first under node memory pressure?
- **Order [G]:** first BestEffort and Burstable Pods whose usage exceeds their requests, ranked by priority and then by how far usage exceeds requests. Guaranteed Pods, and Burstable Pods using less than their requests, go last, ranked by priority (`concepts/scheduling-eviction/node-pressure-eviction.md:325-336`). Low-priority batch Pods that exceed their requests are therefore early candidates.
- **[G]** The kubelet does **not** honour PDBs or `terminationGracePeriodSeconds` here. Hard thresholds use a 0s grace period. Soft thresholds use the lesser of the soft-threshold grace period and `eviction-max-pod-grace-period`, and if no maximum is set, Pods are killed immediately (`node-pressure-eviction.md:32-36`, `187-206`).

### 8. What does the restricted Pod Security Standard require?
- **[P]** On top of everything in Baseline: only these volume types (configMap, csi, downwardAPI, emptyDir, ephemeral, PVC, projected, secret); `allowPrivilegeEscalation: false`; `runAsNonRoot: true`; `runAsUser` not set to 0; seccomp `RuntimeDefault` or `Localhost`; drop `ALL` capabilities and add back at most `NET_BIND_SERVICE` (`concepts/security/pod-security-standards.md:313-456`).
- **Modes [G]:** `enforce` rejects violating Pods. `audit` records violations in the audit log without blocking. `warn` returns an immediate warning to the user (`tasks/configure-pod-container/migrate-from-psp.md:262-269`). A server-side dry-run of the `enforce` label lists existing Pods that would violate the level (`migrate-from-psp.md:253-260`); a sample output is at `tutorials/security/cluster-level-pss.md:139-153`.
- **[N]** The standards document says enforcement methods are not defined there (`pod-security-standards.md:464-465`), and the dedicated Pod Security Admission concept page was not in the index.

### 9. How do Pods avoid holding API credentials they don't need?
- **[G]** By default, the ServiceAccount admission controller sets the account to `default` and mounts a token volume, unless the ServiceAccount or the Pod sets `automountServiceAccountToken: false` (`reference/access-authn-authz/service-accounts-admin.md:405-421`). Since v1.22, the token is short-lived and rotates automatically (`concepts/security/service-accounts.md:143-148`).
- **[C]** Set `false` on each namespace's ServiceAccount (`tasks/configure-pod-container/configure-service-account.md:69-73`) or on the Pod (`service-accounts.md:154-156`). The Pod setting overrides the ServiceAccount's, so a workload that needs a token can still mount one (`concepts/security/rbac-good-practices.md:69-75`; `concepts/security/security-checklist.md:270-275`).

### 10. Prioritized rollout and validation checklist
1. **Security baseline:** label namespaces with restricted `audit`+`warn`, dry-run `enforce`, fix violations, then enforce (Q8). Disable token automount on the namespace ServiceAccounts (Q9).
2. **Quota and defaults:** add a LimitRange with default requests before the ResourceQuota (Q5). Watch for 403 failures on Job Pod creation.
3. **Placement:** NoSchedule taint, node labels and a webhook that injects the toleration and required affinity (Q3).
4. **Priority:** a low, non-preempting batch PriorityClass, a higher class for interactive services, and short batch grace periods (Q4). Set batch requests close to actual usage to delay eviction (Q7).
5. **CronJob:** `Forbid`, an explicit `timeZone` and `startingDeadlineSeconds`. `activeDeadlineSeconds` shorter than the schedule interval, `restartPolicy: Never`, a tuned `backoffLimit`, and a TTL set only after logs are shipped (Q1–2).
6. **Config:** immutable versioned ConfigMaps or env, no subPath (Q6).

**Still needs validation (not guaranteed by these docs):**
- That the jobs are idempotent and survive duplicate or missed runs, and checkpoint across preemption and 0s evictions (Q1, Q4, Q7).
- The real propagation delay for mounted ConfigMaps, and whether the application reloads the file (Q6).
- How the Job controller behaves when quota rejects its Pods, and how backoff counts that (Q5).
- Whether `backoffLimit` and `activeDeadlineSeconds` fit actual multi-hour run times and failure rates (Q2).
- That the kubelet's soft and hard eviction thresholds and `eviction-max-pod-grace-period` are actually configured (Q7).
- That the injection webhook covers every batch Pod, including Pods created by the CronJob (Q3).