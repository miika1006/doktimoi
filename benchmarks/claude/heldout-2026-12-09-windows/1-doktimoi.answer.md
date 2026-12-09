# Decision memo: shared-cluster batch platform (Kubernetes v1.32 docs review)

**Verdict:** The design can work, but several of its goals are not guaranteed by Kubernetes itself. Exactly-once runs, batch Pods yielding to interactive services, and protection from disruption all depend on configuration choices and on validation in this cluster. All paths below are relative to `docs/`.

Labels used: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs, **[Inference]** my own reasoning, not stated in the docs.

---

### 1. Does a CronJob create exactly one Job per schedule?

No.
- **[G]** A CronJob creates a Job only "approximately once" per scheduled time. Sometimes two Jobs are created, sometimes none, so the docs say Jobs should be idempotent (`concepts/workloads/controllers/cron-jobs.md:211-218`).
- **[C] concurrencyPolicy:**
  - `Allow` (the default) lets runs overlap.
  - `Forbid` skips a new run while the previous one is still running.
  - `Replace` cancels the running Job and starts a new one (`cron-jobs.md:128-143`).
  - The policy only applies within one CronJob. Jobs from different CronJobs always run concurrently (`cron-jobs.md:142-143`).
  - For a report that runs for hours, use `Forbid`. `Replace` would throw away hours of work.
- **[C] startingDeadlineSeconds:**
  - Unset means missed runs have no deadline. A run that misses its deadline is treated as failed (`cron-jobs.md:107-126`).
  - A value under 10 s may stop the CronJob from being scheduled at all, because the controller checks every 10 s (`cron-jobs.md:226-228`).
  - With `Forbid`, the deadline still applies after the previous run finishes, so a late run can still start (`cron-jobs.md:135-137`).
- **[G] Missed schedules:**
  - If more than 100 schedules were missed, the controller does not start the Job and logs an error.
  - When `startingDeadlineSeconds` is set, only misses within that window are counted.
  - A run skipped by `Forbid` counts as missed (`cron-jobs.md:231-244`).
- **[C] Time zone:**
  - Without `.spec.timeZone`, the schedule uses the kube-controller-manager's local time zone (`cron-jobs.md:176-188`).
  - `TZ` or `CRON_TZ` inside the schedule string is rejected since v1.29 (`cron-jobs.md:192-201`).
  - If a time-zone name becomes invalid, the controller stops creating Jobs and emits an `UnknownTimeZone` event (`reference/kubernetes-api/workload-resources/cron-job-v1.md:57-90`).
  - v1.32 adds the annotation `batch.kubernetes.io/cronjob-scheduled-timestamp`, which records the intended run time (`cron-jobs.md:220-222`). Use it to detect duplicate runs.

### 2. How do the Job failure and time limits interact?

- **[G]** Only `restartPolicy` `Never` or `OnFailure` is allowed in a Job (`concepts/workloads/controllers/job.md:209-221`).
- **[G] backoffLimit:**
  - Defaults to 6. Retries are delayed with exponential back-off (10 s, 20 s, 40 s …), capped at six minutes.
  - Retries are counted as failed Pods. With `OnFailure`, container restarts in Pending or Running Pods also count (`job.md:358-374`).
  - With `OnFailure`, the Pod is terminated when the limit is reached, which makes debugging harder (`job.md:376-382`).
- **[G] activeDeadlineSeconds:**
  - Applies to the whole Job, however many Pods it creates. When reached, running Pods are terminated and the Job gets `reason: DeadlineExceeded`.
  - **It takes precedence over `backoffLimit`**: no further retries start once the deadline passes (`job.md:615-635`).
  - Set it on the Job spec, not the Pod template, which has a field with the same name (`job.md:655-658`).
  - Suspending a Job resets the deadline timer (`reference/kubernetes-api/workload-resources/job-v1.md:101-107`).
- **[G] ttlSecondsAfterFinished:**
  - Deletes finished Jobs (Complete or Failed) and their Pods. Unset means no automatic cleanup (`job.md:737-778`).
  - Set it long enough to collect logs first.
- **[G]** The same program may sometimes start twice, even with `parallelism=1`, `completions=1` and `restartPolicy=Never` (`job.md:339-341`). This is another reason the job must be idempotent.

### 3. Keeping batch Pods on batch nodes, and other Pods off them

- **[G]** A taint with a matching toleration *allows* Pods onto the tainted nodes, but those Pods can still run anywhere else.
- **[G]** Dedicating nodes needs both parts (`concepts/scheduling-eviction/taint-and-toleration.md:176-191`):
  - a taint plus toleration, to keep other Pods off the batch nodes;
  - a node label plus required node affinity, to keep batch Pods on them.
- **[C]** The docs suggest an admission controller or mutating webhook to add both automatically (`concepts/security/multi-tenancy.md:298-324`).
- **[G] NoSchedule vs NoExecute:**
  - `NoSchedule` keeps new Pods off but leaves already-running Pods in place.
  - `NoExecute` evicts running Pods that do not tolerate the taint. With `tolerationSeconds`, a tolerating Pod stays only for that long (`taint-and-toleration.md:101-106,152-174`).
  - Kubernetes adds `not-ready` and `unreachable` tolerations of 300 s automatically (`taint-and-toleration.md:275-282`).
- **Recommendation:** use `NoSchedule` for dedication. `NoExecute` would kill long-running batch Pods when taints change.

### 4. Making batch Pods yield with priority and preemption

- **[C] PriorityClass:**
  - Cluster-scoped. Values go up to 1,000,000,000.
  - Pods without a class get priority 0, unless a class with `globalDefault` exists (`concepts/scheduling-eviction/pod-priority-preemption.md:51-76`).
  - Adding a `globalDefault` does not change Pods that already exist (`pod-priority-preemption.md:78-89`).
  - Give interactive services a higher class and batch a lower one.
- **[C] preemptionPolicy:**
  - `Never` puts Pods ahead in the scheduling queue but stops them from preempting anyone. Such Pods can still be preempted (`pod-priority-preemption.md:103-134`).
  - Use it for batch Pods.
- **[G] Graceful termination of victims:**
  - Preempted Pods get their full termination grace period. This delays scheduling of the higher-priority Pod.
  - The docs suggest a short grace period for low-priority Pods (`pod-priority-preemption.md:214-228`).
  - This trades interactive latency against lost batch work, so the batch job needs checkpointing.
- **[G] PodDisruptionBudgets** are "supported, but not guaranteed": preemption still happens if every candidate would violate a PDB (`pod-priority-preemption.md:230-238`).
- **[Inference]** If interactive Pods cannot tolerate the batch taint, they can never be placed on batch nodes, so they can never preempt batch Pods there. In that layout, "yield" only means scheduling-queue order. Decide which nodes are shared.
- **[N]** The retrieved documents do not say whether a preempted Pod counts against `backoffLimit`.

### 5. ResourceQuota on CPU and memory

- **[P]** Once a namespace has a CPU or memory quota, every new Pod must set requests or limits for that resource, or admission may reject it. A LimitRange can supply defaults (`concepts/policy/resource-quotas.md:39-64`).
- **[G]** A create or update that would exceed the quota fails with `403 FORBIDDEN` (`resource-quotas.md:36-37`).
  - **[Inference]** For a Job, this means the Job controller cannot create its Pods.
- **[G]** If the sum of quotas exceeds cluster capacity, resources go first-come-first-served (`resource-quotas.md:74-75`). **A quota is not a capacity reservation.**
- **[N]** Whether a new quota affects Pods already running is not stated in the retrieved quota text.
  - The only related statement concerns LimitRange: its changes do not affect Pods created earlier (`tasks/administer-cluster/manage-resources/memory-constraint-namespace.md:227-231`).
  - Treat the quota case as unverified.

### 6. Who sees ConfigMap edits, and when

- **[G] Mounted volume:** updated *eventually*.
  - The delay can be up to the kubelet sync period plus the cache propagation delay. The cache can be watch, TTL or direct `Get` (`concepts/configuration/configmap.md:191-206`).
  - The task page gives defaults of about 1 min plus 1 min (`tasks/configure-pod-container/configure-pod-configmap.md:743-755`).
- **[G] subPath mounts** never receive updates (`configmap.md:208-209`).
- **[G] Environment variables** are not updated and need a Pod restart (`configmap.md:206`).
- **[G] Immutable ConfigMaps** cannot be changed or switched back to mutable; they can only be deleted and recreated, and the docs recommend recreating the Pods that use them (`configmap.md:299-328`).
- **Consequence:** a report that runs for hours may read *mixed* settings mid-run if they come from a volume.
- **Recommendation [C]:** snapshot settings when the run starts (read them once, or use env vars), or use versioned immutable ConfigMaps per run.

### 7. Node memory pressure

- **[G] Eviction order** (`concepts/scheduling-eviction/node-pressure-eviction.md:318-341`):
  1. BestEffort and Burstable Pods whose usage exceeds their requests, ordered by priority, then by how far usage exceeds requests.
  2. Guaranteed Pods, and Burstable Pods under their requests, last, by priority.
- **[G]** QoS class is not itself the ranking key (`node-pressure-eviction.md:337-341`).
- **[G]** The kubelet does **not** respect PDBs or `terminationGracePeriodSeconds` (`node-pressure-eviction.md:32-36`):
  - soft thresholds use `eviction-max-pod-grace-period`;
  - hard thresholds use a **0 s** grace period.
- **[G]** Evicted Pods get phase `Failed` (`node-pressure-eviction.md:27-28`).
  - **[Inference]** They would count as failed Pods toward `backoffLimit`.

### 8. Restricted Pod Security Standard

- **[P] Pods must** (`concepts/security/pod-security-standards.md:313-456`):
  - use only these volume types: configMap, csi, downwardAPI, emptyDir, ephemeral, PVC, projected, secret;
  - set `allowPrivilegeEscalation: false`;
  - set `runAsNonRoot: true` and not use UID 0;
  - set seccomp to `RuntimeDefault` or `Localhost`;
  - drop `ALL` capabilities, adding back only `NET_BIND_SERVICE`.
- **[G] Modes:**
  - `enforce` prohibits creating non-compliant Pods.
  - `audit` allows them and records the violation in the audit log.
  - `warn` allows them and returns a warning to the user. Warnings also appear for objects with Pod templates, such as Jobs (`reference/labels-annotations-taints/_index.md:2369-2451`; `tasks/configure-pod-container/migrate-from-psp.md:247-281`).
- **Key risk [Inference]:** `enforce` acts on Pods, so a non-compliant CronJob is still accepted, and its Pods are rejected at night. Roll out with `warn`/`audit` first, then validate with server dry-run (`migrate-from-psp.md:254-259`).
- **[N]** The concept page `concepts/security/pod-security-admission` is linked but not in the indexed corpus.

### 9. Avoiding unneeded API credentials

- **[G]** The ServiceAccount admission controller sets `default` when no account is named. Unless `automountServiceAccountToken: false` is set on the ServiceAccount or the Pod, it injects a token volume at `/var/run/secrets/kubernetes.io/serviceaccount` (`reference/access-authn-authz/service-accounts-admin.md:396-421`).
- **[C]** Set `automountServiceAccountToken: false` on the per-team ServiceAccount, the Pod template, or both. **The Pod spec takes precedence** (`tasks/configure-pod-container/configure-service-account.md:67-100`; `concepts/security/rbac-good-practices.md:62-75`).
  - A Pod setting `true` therefore overrides a ServiceAccount set to `false`. Use admission policy to block this.

### 10. Prioritized rollout and validation checklist

1. Label team namespaces `warn`/`audit=restricted`. Fix the CronJob templates (Q8). Dry-run, then switch to `enforce`.
2. Create per-team ServiceAccounts with automounting off, and check that no Pod spec overrides it (Q9).
3. Set up ResourceQuota plus LimitRange defaults per namespace. Check that batch requests fit inside the quota (Q5).
4. Taint the batch nodes `NoSchedule`, add the label and required affinity, and inject both through admission (Q3).
5. Create PriorityClasses: interactive high, batch low with `preemptionPolicy: Never`. Decide whether interactive Pods may use batch nodes (Q4).
6. Configure the CronJob with `Forbid`, an explicit `timeZone`, and a `startingDeadlineSeconds` of 10 s or more. Make the job idempotent using the scheduled-timestamp annotation (Q1).
7. Configure the Job with `restartPolicy: Never`, a `backoffLimit` that allows for evictions and preemptions, a Job-level `activeDeadlineSeconds`, and a `ttlSecondsAfterFinished` long enough to collect logs (Q2).
8. Snapshot configuration per run, with no subPath (Q6).
9. Set requests equal to limits for memory where possible, and add checkpointing (Q7).

**Limits that still need validation (not guaranteed by these docs):**
- **Duplicate or missed runs:** CronJob creation is only approximate, and a Job's program may start twice. Validate the idempotency of the report output.
- **Lost batch work:** under preemption and hard-threshold eviction there is no PDB protection, and hard eviction gives 0 s grace. Validate checkpoint and resume.
- **Settings drift during a run:** mounted-ConfigMap update timing depends on kubelet sync and cache settings. Validate what a multi-hour run actually reads.
- **Quotas on running Pods:** whether a new quota touches existing Pods is not established, and quotas do not reserve capacity. Validate in a test namespace.
- **Preemption and the retry budget:** whether preemption consumes `backoffLimit` is not established. Validate on the cluster.

Searches covered the indexed v1.32 corpus only. The Pod Security Admission concept page was absent, so Q8 relies on the label reference, the PSP migration task and the standards page.