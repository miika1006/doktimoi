# Decision memo: shared-cluster nightly batch platform (Kubernetes v1.32 docs)

**Verdict:** The design can work, but the docs guarantee very little of it. Most of the safety comes from configuration choices you have to make and then test. Four things in particular are not guaranteed: exactly-once runs, honouring PodDisruptionBudgets (PDBs) during preemption, honouring grace periods during node-pressure eviction, and settings changing in the middle of a run.

Each point below is labelled as a **Guarantee** (the docs state it), a **Config** (a choice you make), a **Prereq** (something that must be true first) or **Unestablished** (the docs don't show it).

## 1. CronJob: one Job per schedule?

- **No guarantee.** A CronJob creates a Job "approximately once" per scheduled time. Sometimes two Jobs are created, sometimes none, so Jobs "should be idempotent" (`concepts/workloads/controllers/cron-jobs.md:211-217`). Even one Job can start the same program twice (`concepts/workloads/controllers/job.md:339-341`).
- **concurrencyPolicy** (`cron-jobs.md:128-143`):
  - `Allow` is the default.
  - `Forbid` skips the new run if the previous one is still running. Note that `startingDeadlineSeconds` "may result in a new Job run" once the previous one finishes.
  - `Replace` cancels the running Job and starts a new one.
  - **Config:** use `Forbid` for hours-long reports. The policy only applies within one CronJob.
- **startingDeadlineSeconds** (`cron-jobs.md:107-126`): a run that misses its deadline is skipped and treated as failed. With no value set, there is no deadline. Values under 10 s may never schedule (`cron-jobs.md:227-229`).
- **Missed schedules:**
  - A run skipped by `Forbid` counts as missed.
  - If more than 100 runs were missed, the controller starts no Job and logs an error.
  - When a deadline is set, missed runs are counted only within the deadline window (`cron-jobs.md:232-244`).
- **Time zone:** without `.spec.timeZone`, the schedule uses kube-controller-manager's local time zone (`cron-jobs.md:176-188`). `CRON_TZ`/`TZ` inside the schedule fails validation from v1.29 (`cron-jobs.md:192-200`). An invalid zone stops Job creation with an `UnknownTimeZone` event (`reference/kubernetes-api/workload-resources/cron-job-v1.md:57-90`).
  - **Config:** set an explicit zone such as `Etc/UTC`.
- Edits to the CronJob affect only new Jobs (`cron-jobs.md:202-209`).

## 2. Failure and time limits

- **backoffLimit** defaults to 6. Retries back off exponentially (10 s, 20 s, 40 s …), capped at 6 minutes (`job.md:358-366`).
  - With `restartPolicy: OnFailure`, container restarts also count toward the limit, and the Pod is terminated when the limit is reached. That makes debugging harder, so the docs suggest `Never` (`job.md:368-382`).
  - `podFailurePolicy` cannot be combined with `OnFailure` (`reference/kubernetes-api/workload-resources/job-v1.md:120-125`).
- **activeDeadlineSeconds** covers the whole Job, however many Pods it creates. When it is reached, Pods are terminated and the Job fails with `DeadlineExceeded`.
  - **Guarantee:** it "takes precedence over" backoffLimit. Once the deadline passes, no more retries start (`job.md:615-658`).
  - Set it on the Job, not the Pod template (`job.md:656-658`).
- **ttlSecondsAfterFinished** applies after the Job is Complete or Failed. Unset means the Job is never deleted automatically; `0` means it can be deleted immediately (`job-v1.md:101-105`).
  - **Config:** make the TTL longer than your log-collection window.
- **Which limit wins:** whichever is reached first ends the Job. If both apply, the deadline takes precedence. The TTL only cleans up afterwards.

## 3. Keeping batch Pods on batch nodes

- A taint keeps Pods *off* nodes. A toleration only *allows* Pods onto tainted nodes; they can still go elsewhere.
- For dedicated nodes, the docs prescribe both together (`concepts/scheduling-eviction/taint-and-toleration.md:178-191`):
  - taint the batch nodes,
  - label them,
  - add a toleration plus a required node affinity to batch Pods, ideally injected by an admission controller.
- **Caveat on required node affinity:** if the requirement stops being met while the Pod runs, the system "may or may not" evict it (`reference/kubernetes-api/workload-resources/pod-v1.md:1850-1853`).
- **NoSchedule vs NoExecute** (`taint-and-toleration.md:152-176`):
  - `NoSchedule` leaves Pods that are already running in place.
  - `NoExecute` evicts Pods that don't tolerate it right away. `tolerationSeconds` limits how long a tolerating Pod stays.
  - Automatic not-ready/unreachable tolerations default to 300 s (`taint-and-toleration.md:275-282`).
  - **Recommendation:** use `NoSchedule` normally and `NoExecute` only for deliberate draining.
- **Prereq / Unestablished:** the docs don't say how to inject these fields automatically. You need a custom admission controller.

## 4. Priority and preemption

- **PriorityClass** is cluster-scoped. Its value is an integer up to 1 billion, and higher values mean higher priority. Pods with no class get priority 0 unless a class is marked `globalDefault` (`concepts/scheduling-eviction/pod-priority-preemption.md:51-76`).
  - **Config:** give interactive services a higher class and batch a low class.
- **preemptionPolicy** defaults to `PreemptLowerPriority`. With `Never`, Pods queue ahead of lower-priority Pods but never preempt anything, and they can still be preempted themselves (`pod-priority-preemption.md:103-128`).
  - **Recommendation:** a batch class with `Never`.
- **Victims get their graceful termination period**, which delays the preempting Pod. A shorter grace period for low-priority Pods shrinks that gap (`pod-priority-preemption.md:215-228`). The preempting Pod may still land on a different node (`:196-213`).
- **PDBs:** "supported, but not guaranteed." The scheduler honours them on a best-effort basis and will violate them if it has to (`pod-priority-preemption.md:230-238`).
- **Implication:** hours-long batch Pods can lose their work. Checkpointing is the application's job.

## 5. ResourceQuota

- **What it requires:** with a CPU/memory quota, every new Pod must set requests or limits for those resources, or admission may reject it. LimitRange can supply defaults (`concepts/policy/resource-quotas.md:39-61`).
- **Over quota:** creating or updating the Pod fails with `403 FORBIDDEN` (`resource-quotas.md:36-37`).
- **Existing Pods:** "Neither contention nor changes to quota will affect already created resources" (`resource-quotas.md:77`). Contention between namespaces is first-come-first-served (`:74-75`).
- **Implication:** a rejected Pod means the Job doesn't progress. The docs here don't say how the Job controller retries it; that needs testing.

## 6. ConfigMap edits during the day

- **Mounted volume:** keys are updated *eventually*. The delay is the kubelet sync period plus cache propagation (`concepts/configuration/configmap.md:191-204`), about 1 minute + 1 minute by default with a TTL cache (`tasks/configure-pod-container/configure-pod-configmap.md:743-756`).
- **subPath mount:** never updated (`configmap.md:206-209`).
- **Environment variables:** not updated; the Pod must restart (`configmap.md:204`; `tutorials/configuration/updating-configuration-via-a-configmap.md:245-251`).
- **Immutable ConfigMap:** cannot be changed or switched back to mutable; you can only delete and recreate it (`configmap.md:299-328`).
- **Risk:** a run lasting hours with a volume mount can see settings change partway through, with no atomicity guarantee across files beyond what the docs state.
- **Recommendation:** use env vars or a versioned immutable ConfigMap per run, so each run gets a consistent snapshot. The daytime edits then only affect the next run.

## 7. Node memory pressure

- **Eviction order** (`concepts/scheduling-eviction/node-pressure-eviction.md:318-340`):
  1. BestEffort and Burstable Pods using more than their requests, ordered by priority and then by how far over they are.
  2. Guaranteed Pods and Burstable Pods within their requests go last, ordered by priority.
- QoS class isn't used directly. A Pod within its requests isn't evicted (`pod-priority-preemption.md:343-361`).
- **PDBs and grace periods:** the kubelet respects **neither** PDBs nor `terminationGracePeriodSeconds`.
  - Soft thresholds use `eviction-max-pod-grace-period`.
  - Hard thresholds use 0 s (`node-pressure-eviction.md:31-36`).
- Evicted Pods are marked Failed (`:25-26`), so they presumably count against backoffLimit. This is inference; check whether `podFailurePolicy` can exclude disruptions.
- **Config:** set batch memory requests to match real usage.

## 8. Restricted Pod Security Standard

- **What it requires:**
  - Only the allowed volume types: configMap, csi, downwardAPI, emptyDir, ephemeral, persistentVolumeClaim, projected, secret.
  - `allowPrivilegeEscalation: false`.
  - `runAsNonRoot: true`, and `runAsUser` not 0.
  - seccomp set to `RuntimeDefault` or `Localhost`.
  - Capabilities drop `ALL`; only `NET_BIND_SERVICE` may be added back.
  - Sources: `concepts/security/pod-security-standards.md:313-456`. The warning text in `tutorials/security/cluster-level-pss.md:296-307` lists the exact fields.
- **Modes:**
  - **audit** records violations in audit logs but does not forbid them.
  - **warn** returns the warning to the user immediately.
  - **enforce** blocks violating Pods. This is inferred from the "as opposed to enforcing" contrast in `tasks/configure-pod-container/migrate-from-psp.md:264-268`.
  - A server-side dry-run label warns about existing Pods without enforcing anything (`migrate-from-psp.md:254-261`).
- **Defaults and exemptions:** cluster-wide defaults and exemptions can be set in an AdmissionConfiguration (`cluster-level-pss.md:159-215`).
- **Process gap:** new namespaces need a process that applies the labels (`migrate-from-psp.md:311-320`).
- **Unestablished:** the conceptual Pod Security Admission page wasn't found in this corpus.

## 9. API credentials

- **Default:** the ServiceAccount admission plugin defaults Pods to the `default` ServiceAccount. It mounts a token volume unless the ServiceAccount or the Pod sets `automountServiceAccountToken: false` (`reference/access-authn-authz/service-accounts-admin.md:396-421`).
- **Turning it off:** set it to false on the ServiceAccount or in the Pod spec. The Pod spec takes precedence (`tasks/configure-pod-container/configure-service-account.md:67-100`).
- **Recommendation:** set it to false on each team's default ServiceAccount, and opt in per Pod only where needed (`concepts/security/rbac-good-practices.md:62-75`).

## 10. Prioritized rollout and validation checklist

1. **Pod security:** label namespaces with restricted audit/warn and run the dry-run. Fix the Pod templates, then switch to enforce. Add namespace-creation automation (§8).
2. **Credentials:** set `automountServiceAccountToken: false` on the default ServiceAccounts (§9).
3. **Quota:** add a ResourceQuota plus LimitRange defaults, and require requests ≈ real usage (§5, §7).
4. **Priority:** create a low batch PriorityClass with `preemptionPolicy: Never` and a higher interactive class. Keep batch grace periods short (§4).
5. **Placement:** NoSchedule taint, node label, and tolerations plus required affinity injected through admission (§3).
6. **CronJob:** `timeZone: Etc/UTC`, `concurrencyPolicy: Forbid`, and a `startingDeadlineSeconds` of 10 s or more. Make Jobs idempotent using the scheduled-timestamp annotation (§1).
7. **Job limits:** `restartPolicy: Never`, an explicit `backoffLimit`, `activeDeadlineSeconds` set above the worst-case runtime, and a `ttlSecondsAfterFinished` (§2).
8. **Config:** per-run immutable or env-based configuration, and no subPath mounts if live updates are wanted (§6).

**Still to validate in the application or cluster (not guaranteed by these docs):**

- Idempotency under duplicate or missed CronJob runs (§1).
- Checkpointing for batch work lost to preemption or hard eviction, since PDBs and grace periods aren't guaranteed (§4, §7).
- Whether evictions and preemptions use up backoffLimit (unestablished).
- How Jobs behave when a quota 403 blocks a Pod (unestablished).
- Real ConfigMap propagation delay under your kubelet cache setting (§6).
- The controller-manager's time zone database, and whether the admission controller that injects tolerations and affinity actually exists (§1, §3).