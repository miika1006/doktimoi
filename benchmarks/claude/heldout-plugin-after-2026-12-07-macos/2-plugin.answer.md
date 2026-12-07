# Decision memo: shared-cluster batch platform (Kubernetes v1.32)

**Scope and labels.** All paths are relative to `docs/`. Each point is tagged as **[G]** (the docs guarantee it), **[C]** (a configuration choice), **[P]** (a prerequisite) or **[N]** (the docs don't establish it). The overall verdict is that the design can work, but several of its assumptions are best-effort, not guaranteed.

### 1. CronJob: one Job per schedule?
**No.** **[G]** A CronJob creates a Job "approximately once per execution time." In some cases it creates two Jobs or none, so the Jobs you define "should be idempotent" (`concepts/workloads/controllers/cron-jobs.md:211-218`).
- `concurrencyPolicy` (`cron-jobs.md:128-143`):
  - `Allow` (the default) lets runs overlap.
  - `Forbid` skips the new run while the previous one is still running. When the previous run finishes, `startingDeadlineSeconds` is checked again and may still start a run.
  - `Replace` swaps the running Job for a new one.
  - The policy only applies between Jobs of the same CronJob.
  - **[C]** For hours-long nightly reports, use `Forbid`.
- Missed schedules (`cron-jobs.md:220-244`):
  - With `startingDeadlineSeconds` unset or large plus `Allow`, Jobs run "at least once."
  - A value under 10s may never schedule, because the controller checks every 10s.
  - More than 100 missed schedules means the controller does not start the Job and logs an error.
  - When `startingDeadlineSeconds` is set, missed runs are counted only within that window.
  - A run skipped by `Forbid` counts as missed.
- Time zone (`cron-jobs.md:176-188`): with no `.spec.timeZone`, the schedule follows kube-controller-manager's local time zone. **[C]** Set `timeZone` explicitly (for example `Etc/UTC`).
- **[G]** Since v1.32, each Job carries a `batch.kubernetes.io/cronjob-scheduled-timestamp` annotation (`cron-jobs.md:220-222`; `reference/labels-annotations-taints/_index.md:1484-1495`). Use it as the idempotency key.

### 2. Job failure and time limits
- `restartPolicy` must be `Never` or `OnFailure` (`concepts/workloads/controllers/job.md:215-224`).
  - With `OnFailure`, the container restarts inside the same Pod.
  - With `Never`, the Job starts a new Pod, so the app must clean up temporary files, locks and partial output (`job.md:316-330`).
- `backoffLimit` defaults to 6. Retries use exponential backoff (10s, 20s, 40s…) capped at 6 minutes. Retries are counted from failed Pods, and with `OnFailure` also from container restarts (`job.md:358-382`).
- `activeDeadlineSeconds` caps how long the whole Job runs, however many Pods it creates. When reached, Pods are terminated with `reason: DeadlineExceeded`.
- **Which wins:** **[G]** "`activeDeadlineSeconds` takes precedence over its `backoffLimit`" (`job.md:615-663`). Whichever limit is hit first fails the Job permanently. The Job does not restart automatically.
- Set the deadline on the Job spec, not on the Pod template (`job.md:655-656`).
- `ttlSecondsAfterFinished` only applies after the Job finishes (Complete or Failed). It deletes the Job and its Pods together. If unset, nothing is cleaned up automatically (`job.md:737-793`; `reference/kubernetes-api/workload-resources/job-v1.md:101-107`). **[C]** Make the TTL long enough for someone to read the logs of failed runs.

### 3. Keeping batch Pods on batch nodes
- **[G]** A taint plus a toleration lets tolerating Pods onto the tainted nodes, but they can still run *anywhere*. To also keep batch Pods *only* on those nodes, label the nodes and add required node affinity (`concepts/scheduling-eviction/taint-and-toleration.md:176-191`).
  - Use both: a taint keeps other Pods off; affinity keeps batch Pods on.
- **[N]** Required affinity is "IgnoredDuringExecution": if node labels change, the system "may or may not" evict the Pod (`reference/kubernetes-api/workload-resources/pod-v1.md:1850-1853`).
- `NoSchedule` vs `NoExecute`:
  - `NoSchedule` blocks new placements, but Pods already running stay (`taint-and-toleration.md:152-156`).
  - `NoExecute` evicts running Pods that don't tolerate the taint. A Pod that tolerates it can be limited with `tolerationSeconds` (`taint-and-toleration.md:157-174`).
  - **[C]** Use `NoSchedule` for steady state. Use `NoExecute` only to drain nodes.
- **[P]** Tolerations are easiest to apply with an admission controller. The `PodTolerationRestriction` controller can limit tolerations per namespace, but it is alpha (`reference/access-authn-authz/admission-controllers.md:730-762`).

### 4. Priority and preemption
- **[C]** Give batch Pods a lower-value PriorityClass and interactive services a higher one. `preemptionPolicy` defaults to `PreemptLowerPriority`. `Never` puts Pods ahead in the queue without preempting others, but they can still be preempted themselves (`concepts/scheduling-eviction/pod-priority-preemption.md:103-147`; `pod-v1.md:197-207`).
- **[G]** Preempted Pods ("victims") get their full graceful termination period. That delays scheduling of the waiting Pod, and the node it was nominated for may go to someone else (`pod-priority-preemption.md:196-228`).
  - **[C]** A short `terminationGracePeriodSeconds` on batch Pods shortens that gap.
- **PDBs:** "supported, but not guaranteed". The scheduler tries to respect PDBs, but if it finds no victim without a violation, preemption happens anyway (`pod-priority-preemption.md:230-238`). Preemption ignores QoS class (`pod-priority-preemption.md:343-353`).
- **[N]** Batch nodes are tainted, so interactive Pods only preempt batch Pods there if they tolerate the taint. That interaction is design-specific and not covered by the docs.

### 5. ResourceQuota
- **[G]** With a CPU/memory quota, every new Pod must specify requests or limits for those resources, or it may be rejected. Requests quotas require explicit requests; limits quotas require explicit limits (`concepts/policy/resource-quotas.md:39-62`, `:462-469`).
  - **[C]** Add a LimitRange to set defaults (`resource-quotas.md:41`, `:59-60`).
- A create or update that would break the quota fails with `403 FORBIDDEN` (`resource-quotas.md:36-37`). For Jobs, that means Pods just aren't created. How the Job controller retries in that case is **[N]**.
- Usage is summed across Pods in a non-terminal state (`resource-quotas.md:89-105`).
- **[G]** "Neither contention nor changes to quota will affect already created resources" (`resource-quotas.md:77`). Contention is handled first-come-first-served (`:74-75`).

### 6. ConfigMap edits
- **Mounted volumes:** updated eventually. The delay is the kubelet sync period plus cache propagation (watch by default; configurable) (`concepts/configuration/configmap.md:191-205`). The task page gives about 1 min + 1 min for the TTL cache (`tasks/configure-pod-container/configure-pod-configmap.md:743-755`).
- **subPath mounts:** never updated (`configmap.md:207-209`; `concepts/storage/volumes.md:203-205`).
- **Environment variables:** not updated; a Pod restart is required (`configmap.md:205`).
- **Immutable ConfigMaps:** can't be edited, and the flag can't be reverted. Changing them means delete and recreate, then recreate the Pods (`configmap.md:299-328`).
- **Risk:** an hours-long Job may read settings that change partway through. **[C]** Prefer versioned immutable ConfigMaps (a new name per change) that each CronJob run references.

### 7. Node memory pressure
- **[G]** Eviction order (`concepts/scheduling-eviction/node-pressure-eviction.md:318-341`):
  - First, BestEffort/Burstable Pods using more than their requests, ordered by priority and then by how far over they are.
  - Last, Guaranteed Pods and Burstable Pods under their requests, ordered by priority.
- Pods using less than their requests are not evicted, even if they have low priority (`pod-priority-preemption.md:366-369`).
- **[G]** The kubelet ignores PDBs and `terminationGracePeriodSeconds` here (`node-pressure-eviction.md:31-36`):
  - Soft thresholds use `eviction-max-pod-grace-period`.
  - Hard thresholds use 0s (immediate shutdown).
- **[C]** Set requests equal to limits so batch Pods are Guaranteed. Make Jobs resumable, because evicted Pods count as failures against `backoffLimit`.

### 8. Restricted Pod Security Standard
- **[G]** Restricted includes everything in Baseline, plus (`concepts/security/pod-security-standards.md:313-456`):
  - Only these volume types: configMap, csi, downwardAPI, emptyDir, ephemeral, PVC, projected, secret.
  - Privilege escalation disallowed.
  - `runAsNonRoot: true`, and `runAsUser` must not be 0.
  - A seccomp profile set to an allowed value (unset or `Unconfined` is prohibited).
  - Drop `ALL` capabilities; only `NET_BIND_SERVICE` may be added back.
- Modes:
  - `enforce` prohibits creating Pods that don't comply (`reference/labels-annotations-taints/_index.md:2369-2383`).
  - `audit` lets the Pod in but records the violation in the audit log (`_index.md:2401-2415`; `tasks/configure-pod-container/migrate-from-psp.md:262-266`).
  - `warn` works like audit but returns the warning to the user immediately (`migrate-from-psp.md:265-266`).
- **[C]** Pin `*-version` labels rather than `latest` (`_index.md:2385-2399`). Dry-run before enforcing: `kubectl label --dry-run=server` (`migrate-from-psp.md:254-260`).
- Configure cluster defaults for unlabeled namespaces (`migrate-from-psp.md:317-320`; `tutorials/security/cluster-level-pss.md:159-215`).

### 9. API credentials
- **[G]** Unless `automountServiceAccountToken: false` is set on the ServiceAccount or the Pod, the ServiceAccount admission controller mounts a token at `/var/run/secrets/kubernetes.io/serviceaccount` (`reference/access-authn-authz/service-accounts-admin.md:396-421`).
- Turn it off on either object. When both set it, the Pod spec wins (`tasks/configure-pod-container/configure-service-account.md:67-100`).
  - **[C]** Set `false` on each namespace's `default` ServiceAccount. Use a dedicated ServiceAccount, with an explicit Pod-level `true`, only for workloads that need the API (`concepts/security/rbac-good-practices.md:62-75`; `concepts/security/security-checklist.md:269-275`).
- **[N]** Restricted PSS does not ban token mounts (projected volumes are allowed). The two controls are independent.

### 10. Prioritized rollout and validation checklist
1. **Security baseline:** label namespaces `warn`/`audit=restricted`, dry-run `enforce`, fix the violations, then enforce with a pinned version (Q8). Disable token automount on default ServiceAccounts (Q9).
2. **Quota and defaults:** add a LimitRange before each ResourceQuota. Confirm that Job Pods without explicit resources are defaulted, not rejected (Q5).
3. **Placement:** taint batch nodes `NoSchedule`, label them, inject tolerations plus required affinity through admission, and test that non-batch Pods are kept off (Q3).
4. **Priority:** create the PriorityClasses, shorten grace periods for batch, and run a preemption drill with the cluster full (Q4).
5. **Job spec:** `restartPolicy: Never`, explicit `backoffLimit`, Job-level `activeDeadlineSeconds`, `ttlSecondsAfterFinished`, idempotent output keyed on the scheduled-timestamp annotation (Q1–2).
6. **CronJob:** `Forbid`, explicit `timeZone`, `startingDeadlineSeconds` ≥ 10s and sized so a controller outage can't hit the 100-missed limit (Q1).
7. **Configuration:** versioned immutable ConfigMaps; no subPath or env-var reliance for live settings (Q6).

**Limits that still need application or cluster validation, not just these docs:**
- **CronJob creation:** it is approximate, so duplicate or missed runs are possible. The application must prove it is idempotent.
- **PDBs during preemption:** best effort only. Interactive services may still lose replicas if their own priority tiers overlap.
- **Node-pressure eviction:** it ignores PDBs and grace periods, so the platform team must validate checkpoint/resume behavior and `backoffLimit` sizing against real eviction rates.
- **ConfigMap propagation delay:** depends on kubelet sync and cache settings; measure it on the cluster.
- **Quota contention:** first-come-first-served, and how Jobs behave after a 403 is unverified.
- **Affinity after label changes:** whether Pods are evicted is undefined.
- **PodTolerationRestriction:** alpha, so a cluster-specific admission path needs testing.