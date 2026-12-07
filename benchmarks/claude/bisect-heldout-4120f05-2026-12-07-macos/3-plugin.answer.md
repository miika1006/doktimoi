# Decision Memo: Shared-Cluster Batch Platform (Kubernetes v1.32 docs review)

**Verdict:** The design can be built, but several of its goals cannot be met by API fields alone. The documents say that CronJob scheduling is approximate, that preemption honours PodDisruptionBudgets (PDBs) only on a best-effort basis, and that node-pressure eviction ignores both PDBs and the grace period. The application and the cluster configuration have to cover these gaps.

Labels used below: **[G]** documented guarantee or behaviour · **[C]** configuration choice · **[P]** prerequisite · **[N]** not established by these docs.

---

**1. CronJob: exactly one Job per schedule?**
No. **[G]** A CronJob creates a Job "approximately once" per schedule. Sometimes it creates two Jobs or none, so Jobs "should be _idempotent_" (`concepts/workloads/controllers/cron-jobs.md:211-218`).
- **concurrencyPolicy [C]:** `Allow` is the default. `Forbid` skips the new run if the previous one is still running, but `startingDeadlineSeconds` can still trigger a run after the previous one finishes. `Replace` replaces the running Job. The policy applies only within one CronJob (`cron-jobs.md:128-143`). For multi-hour reports, choose `Forbid`.
- **startingDeadlineSeconds [C]:** When unset, a missed run has no deadline. When set, a run that misses the deadline is skipped and counted as failed (`cron-jobs.md:107-126`). A value under 10 s may stop the Job being scheduled at all, because the controller checks every 10 s. With `Forbid`, a skipped run counts as missed. If more than 100 schedules were missed, the controller starts no Job and logs an error. Setting a deadline limits the counting window (`cron-jobs.md:225-251`).
- **Time zone [C/P]:** If `.spec.timeZone` is unset, the schedule uses the kube-controller-manager's local time zone (`cron-jobs.md:176-188`). If the time zone name becomes invalid, the controller stops creating Jobs and emits `UnknownTimeZone` (`reference/kubernetes-api/workload-resources/cron-job-v1.md:57-90`). Set `timeZone` explicitly.

**2. Job failure and time limits**
- **[G]** `backoffLimit` defaults to 6, with exponential back-off between retries (10 s, 20 s, … capped at 6 min). With `restartPolicy: OnFailure`, container restarts inside a Pod also count toward the limit (`concepts/workloads/controllers/job.md:358-382`).
- **[G]** With `OnFailure`, the container is re-run on the same node. With `Never`, the Job controller creates a new Pod. In both cases the application must cope with partial output, and the same program may run twice even with parallelism=1 (`job.md:316-345`).
- **Which limit wins [G]:** `activeDeadlineSeconds` takes precedence over `backoffLimit`. Once the deadline passes, running Pods are terminated and the Job fails with `DeadlineExceeded`. Set the Job-level field, not the Pod-level one (`job.md:615-658`).
- **TTL [C]:** `ttlSecondsAfterFinished` deletes the Job and its Pods in cascade once the Job has finished, whether it succeeded or failed. If it is unset, the Job is never auto-deleted (`job.md:737-793`; `reference/kubernetes-api/workload-resources/job-v1.md:101-107`). TTL only applies after the Job finishes, so it does not stop a running Job.
- **Recommendation:** `restartPolicy: Never` (the docs suggest it for debugging, `job.md:377-382`), a modest `backoffLimit`, and an `activeDeadlineSeconds` shorter than the schedule interval.

**3. Keeping batch Pods on batch nodes**
- **[G]** Taints repel Pods. A toleration lets a Pod onto a tainted node but does not keep it off other nodes. Exclusive placement needs both a taint and a label with required node affinity, ideally added by an admission controller (`concepts/scheduling-eviction/taint-and-toleration.md:176-191`; `concepts/security/multi-tenancy.md:298-324`).
- **Node affinity [G]:** `required…` is a hard rule. `preferred…` is not: the Pod can still land elsewhere. Neither rule is re-checked if node labels change after scheduling (`concepts/scheduling-eviction/assign-pod-node.md:103-157`).
- **NoSchedule vs NoExecute [G]:** `NoSchedule` affects new Pods only; running Pods are not evicted. `NoExecute` evicts running Pods that do not tolerate the taint. A Pod that tolerates it stays forever, or for `tolerationSeconds` if set (`taint-and-toleration.md:97-174`).
- **Recommendation:** taint batch nodes `dedicated=batch:NoSchedule` and give batch Pods a matching toleration plus required affinity. Use `NoExecute` only for a one-time cleanup of nodes that are already running other Pods.

**4. Priority and preemption**
- **[C]** Give interactive services a higher-value PriorityClass and batch Pods a lower one. `preemptionPolicy` defaults to `PreemptLowerPriority`; `Never` queues a Pod ahead of others but never preempts, and such a Pod can still be preempted itself (`concepts/scheduling-eviction/pod-priority-preemption.md:103-147`; `reference/kubernetes-api/workload-resources/priority-class-v1.md:29-59`). Batch could use `Never`.
- **Graceful termination [G]:** Preemption victims get their full termination grace period, which delays the pending Pod. The docs suggest a short grace period for low-priority Pods (`pod-priority-preemption.md:217-229`).
- **PDB [G]:** PDBs are honoured only on a best-effort basis; preemption still happens if no other victim exists (`pod-priority-preemption.md:231-238`).
- **[N]** The docs do not say whether a preempted Pod counts toward `backoffLimit`; this needs testing (see `job.md:333-335` on pod failure policy).

**5. ResourceQuota**
- **[G/P]** A cpu/memory quota requires every new Pod to set requests or limits for that resource, or admission may reject it. A LimitRange can supply defaults (`concepts/policy/resource-quotas.md:39-62`).
- **[G]** A request that would exceed the quota fails with `403 FORBIDDEN` (`resource-quotas.md:36-37`). For CronJobs this means the Job exists but its Pods are refused. That is an inference: the docs do not describe Job behaviour in this case.
- **[G]** Changing a quota does not affect resources that already exist (`resource-quotas.md:77`).
- **[P]** The ResourceQuota admission controller must be enabled (`reference/access-authn-authz/admission-controllers.md:772-782`).

**6. ConfigMap edits**
- **Mounted volume [G]:** The new content arrives eventually, with a delay of up to the kubelet sync period plus cache propagation. The cache strategy is configurable (`concepts/configuration/configmap.md:191-203`). The task page gives defaults of 1 min + 1 min TTL (`tasks/configure-pod-container/configure-pod-configmap.md:743-756`).
- **subPath mounts:** never receive updates (`configmap.md:207-209`).
- **Environment variables:** not updated; the Pod must restart (`configmap.md:205`).
- **Immutable ConfigMaps:** cannot be changed or reverted, only deleted and recreated (`configmap.md:299-328`).
- **Risk:** a Job that runs for hours may read settings at different times. **Recommendation:** treat the config as fixed for each run, using env vars or an immutable, versioned ConfigMap, so that daytime edits apply to the next night's run.

**7. Node memory pressure**
- **[G]** Eviction order (`concepts/scheduling-eviction/node-pressure-eviction.md:318-362`):
  1. BestEffort and Burstable Pods whose usage exceeds their requests, ordered by priority and then by how far usage exceeds requests.
  2. Guaranteed Pods, and Burstable Pods using less than their requests, evicted last by priority.
- A Pod that stays within its requests is not evicted, even if it has low priority (`pod-priority-preemption.md:366-369`).
- **[G]** The kubelet does not respect PDBs or `terminationGracePeriodSeconds`. Soft thresholds use `eviction-max-pod-grace-period`; hard thresholds use a 0 s grace period (`node-pressure-eviction.md:31-36`). The evicted Pod is marked `Failed`.

**8. Restricted Pod Security Standard**
- **Required of Pods [G]** (`concepts/security/pod-security-standards.md:313-456`):
  - Baseline rules, plus only these volume types: configMap, csi, downwardAPI, emptyDir, ephemeral, PVC, projected, secret.
  - `allowPrivilegeEscalation: false`.
  - `runAsNonRoot: true`, and `runAsUser` not set to 0.
  - seccomp profile set explicitly (`RuntimeDefault`/`Localhost`); `Unconfined` or no profile is rejected.
  - capabilities `drop: [ALL]`, with only `NET_BIND_SERVICE` allowed back.
- **Modes [G]** (`tasks/configure-pod-container/migrate-from-psp.md:247-272`):
  - `enforce` rejects Pods that violate the policy.
  - `audit` records violations in the audit log but allows the Pod.
  - `warn` returns the warning to the user immediately.
  - A server-side dry-run of the enforce label lists existing Pods that would violate it.
- **[N]** The concept page `concepts/security/pod-security-admission.md` is not in the index. These docs therefore do not establish how enforce treats workload templates (CronJob/Job) compared with Pods. Expect a CronJob to be accepted while its Pods are rejected later; validate this.

**9. API credentials**
- **[G]** By default a Pod gets a short-lived, rotating token for its ServiceAccount (`concepts/security/service-accounts.md:141-161`).
- Set `automountServiceAccountToken: false` on the ServiceAccount (applies namespace-wide) or on the Pod. The Pod setting wins (`tasks/configure-pod-container/configure-service-account.md:67-100`; `reference/access-authn-authz/service-accounts-admin.md:396-421`; `concepts/security/security-checklist.md:269-275`).
- **[C]** Disable it on each team's `default` ServiceAccount. Give a dedicated ServiceAccount with least-privilege RBAC only to Jobs that need the API (`concepts/security/rbac-good-practices.md:62-75`).

**10. Prioritized rollout and validation checklist**
1. Label namespaces restricted in `audit`+`warn`, dry-run `enforce`, fix the Pod templates, then switch to `enforce` (Q8).
2. Set `automountServiceAccountToken: false` on default ServiceAccounts and add dedicated ServiceAccounts/RBAC (Q9).
3. Add a ResourceQuota plus a LimitRange per namespace, and confirm the admission plugins are enabled (Q5).
4. Taint batch nodes and inject toleration + required affinity through admission (Q3).
5. Create PriorityClasses: batch low with `preemptionPolicy: Never`, interactive high; give batch a short grace period (Q4).
6. CronJob: `Forbid`, explicit `timeZone`, `startingDeadlineSeconds` ≥ 10 s; Job: `activeDeadlineSeconds`, `backoffLimit`, `ttlSecondsAfterFinished`, `restartPolicy: Never` (Q1–2).
7. Config read once per run, no subPath mounts for live config (Q6).
8. Batch memory requests = limits, to reduce node-pressure eviction risk (Q7).

**Still needs application or cluster validation:**
- **Idempotency:** the report must tolerate duplicate, missed or re-run Jobs, since CronJob creation is approximate (`cron-jobs.md:211-218`).
- **Preemption progress:** preemption ignores PDBs on a best-effort basis and the grace-period gap is not bounded, so test whether interactive Pods actually get scheduled in time (`pod-priority-preemption.md:217-238`).
- **Eviction resilience:** node-pressure eviction kills Pods with 0 s grace under hard thresholds, so checkpointing must be validated (`node-pressure-eviction.md:31-36`).
- **ConfigMap timing:** propagation delay depends on the kubelet cache strategy; measure it (`configmap.md:191-203`).
- **Quota under load:** quota contention is first-come-first-served, and how Pods refused by quota interact with `backoffLimit` and the deadline is not documented (`resource-quotas.md:74-77`).