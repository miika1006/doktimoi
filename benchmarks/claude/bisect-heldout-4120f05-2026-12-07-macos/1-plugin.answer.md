# Decision memo: shared-cluster batch platform (Kubernetes v1.32 docs review)

**Verdict.** The design can work, but several of its assumptions are not guaranteed by the docs. A CronJob does not run exactly once per schedule. Preemption honors PodDisruptionBudgets only on a best-effort basis. Node-pressure eviction ignores PDBs and the Pod's grace period. ConfigMap edits reach Pods inconsistently. Treat each item below as a configuration choice that you still have to validate. In the text, **G** marks a documented guarantee, **C** a configuration choice, **P** a prerequisite, and **N** something the docs do not establish.

### 1. Does a CronJob create exactly one Job per schedule?
No. **G:** a CronJob creates a Job "approximately once" per scheduled time. Sometimes it creates two Jobs, sometimes none, so Jobs "should be _idempotent_" (`concepts/workloads/controllers/cron-jobs.md:211-218`).
- **concurrencyPolicy (C):**
  - `Allow` is the default and lets runs overlap.
  - `Forbid` skips a new run while the previous one is still going.
  - `Replace` replaces the running Job.
  - The policy only applies between Jobs of the same CronJob (`cron-jobs.md:128-143`).
- **Recommendation:** for runs that can last hours, use `Forbid`.
- **Missed schedules:**
  - A run that `Forbid` skips counts as missed.
  - If more than 100 schedules are missed, the controller does not start the Job and logs an error.
  - When `startingDeadlineSeconds` is set, missed runs are counted only within that window.
  - A value under 10 seconds may mean the Job never gets scheduled, because the controller checks every 10 seconds.
  - Leaving the deadline unset with `Allow` means Jobs run "at least once" (`cron-jobs.md:224-244`).
- **Time zone:**
  - Without `.spec.timeZone`, the schedule follows the kube-controller-manager's local time zone (`cron-jobs.md:176-188`).
  - `CRON_TZ`/`TZ` inside the schedule is not supported and fails validation since 1.29 (`cron-jobs.md:190-201`).
  - **C:** set `.spec.timeZone` explicitly, for example `"Etc/UTC"`.

### 2. How do the Job failure and time limits interact?
- **backoffLimit:**
  - The default is 6.
  - Failed Pods are recreated with exponential back-off (10s, 20s, 40s…), capped at six minutes.
  - Retries are counted from Pods in the `Failed` phase. With `OnFailure`, container restarts inside Pending or Running Pods also count.
  - When the limit is reached, the Job fails. With `OnFailure`, the Pod is also terminated, which makes debugging harder, so `Never` is suggested (`concepts/workloads/controllers/job.md:358-382`).
- **Which limit wins? (G):** `activeDeadlineSeconds` takes precedence over `backoffLimit`. When the deadline is reached, running Pods are terminated and the Job fails with `DeadlineExceeded`, even if retries remain (`job.md:623-640`).
- **Set the right field:** both the Job spec and the Pod template have an `activeDeadlineSeconds` field. `restartPolicy` applies to the Pod, not the Job, and a failed Job is never restarted automatically (`job.md:658-665`).
- **Cleanup:**
  - `ttlSecondsAfterFinished` deletes a finished Job (Complete or Failed) and its Pods in a cascade.
  - If it is unset, the Job is never auto-deleted (`job.md:737-779`; `reference/kubernetes-api/workload-resources/job-v1.md:101-103`).
  - In v1.31 and later, the terminal condition is added only after all Pods have terminated (`job.md:686-700`).
- **Recommendation:** set the deadline above the longest legitimate runtime, and set the TTL long enough that people can still read the logs.

### 3. Keeping batch Pods on batch nodes and other Pods off them
- **Taints keep other Pods off.** They do not attract tolerating Pods: tolerating Pods "will then be allowed to use the tainted… nodes as well as any other nodes".
- **Node affinity keeps batch Pods on.** To confine Pods to the batch nodes, also label those nodes and require node affinity, for example through an admission controller (`concepts/scheduling-eviction/taint-and-toleration.md:176-191`; `concepts/security/multi-tenancy.md:298-324`).
- **Use the hard form of affinity.** `requiredDuringScheduling…` is a hard rule, while `preferred…` is not. `IgnoredDuringExecution` means label changes do not move Pods that are already running (`concepts/scheduling-eviction/assign-pod-node.md:103-121`).
- **NoSchedule vs NoExecute:**
  - `NoSchedule` blocks new Pods that lack a toleration but does not evict running ones.
  - `NoExecute` evicts running Pods that lack a toleration. Pods that tolerate it stay forever, or for `tolerationSeconds` if set (`taint-and-toleration.md:97-111`, `158-174`).
- **P:** setting `.spec.nodeName` bypasses the scheduler and ignores `NoSchedule` (`taint-and-toleration.md:64-70`).
- **Recommendation:** taint the batch nodes with NoSchedule, and add NoExecute only when draining them deliberately.

### 4. Making batch Pods yield with priority and preemption
- **Priority (C):**
  - Give interactive services a higher-value PriorityClass and batch a lower one.
  - Only one PriorityClass may set `globalDefault` (`reference/kubernetes-api/workload-resources/priority-class-v1.md:29-59`).
  - `preemptionPolicy` defaults to `PreemptLowerPriority`. With `Never`, Pods queue ahead of lower-priority Pods but never preempt, and they can still be preempted themselves (`concepts/scheduling-eviction/pod-priority-preemption.md:103-128`).
- **Graceful termination of victims (G):** preempted Pods get their full graceful termination period, which delays placement of the higher-priority Pod. The docs suggest a short grace period for low-priority Pods (`pod-priority-preemption.md:217-231`).
- **PDBs during preemption:** honored on a best-effort basis only. If no victim set satisfies the PDBs, preemption violates them anyway (`pod-priority-preemption.md:233-241`).
- **QoS:** QoS class plays no part in choosing preemption victims (`pod-priority-preemption.md:343-353`).
- **Implication:** preempted multi-hour Jobs lose their work. Use checkpointing or idempotency. A preempted Pod may also count toward `backoffLimit`; that is an inference, and Pod failure policy was not reviewed here.

### 5. What a CPU/memory ResourceQuota requires and enforces
- **What Pods must declare (P):**
  - Every new Pod must specify requests or limits for the quota'd resource, or admission may reject it.
  - A LimitRange can set defaults (`concepts/policy/resource-quotas.md:38-62`).
  - The ResourceQuota admission controller must be enabled (`reference/access-authn-authz/admission-controllers.md:772-779`).
- **Pods that would exceed quota (G):** creation fails with `403 FORBIDDEN` (`resource-quotas.md:35-36`). For a Job, that means the Job's Pods go uncreated (an inference by analogy with `concepts/workloads/controllers/deployment.md:967-1031`).
- **Existing Pods (G):** "Neither contention nor changes to quota will affect already created resources." Quota contention is first-come-first-served (`resource-quotas.md:73-77`).
- **Optional refinements:** `Terminating` or `PriorityClass` scopes can split batch quota from interactive quota (`resource-quotas.md:215-247`). A count quota on Jobs protects against a misconfigured CronJob (`resource-quotas.md:186-191`).

### 6. Who sees ConfigMap edits, and when
- **Mounted volumes:** updated eventually. The delay is up to the kubelet sync period plus cache propagation delay, and the cache strategy is configurable (`concepts/configuration/configmap.md:191-204`). The task doc puts this at "1 minute by default" each (`tasks/configure-pod-container/configure-pod-configmap.md:743-755`).
- **subPath mounts:** never receive updates (`configmap.md:206-208`).
- **Environment variables:** not updated, so a restart is required (`configmap.md:205`).
- **Immutable ConfigMaps:** cannot be edited or reverted to mutable. They can only be deleted and recreated, and Pods should then be recreated (`configmap.md:299-328`).
- **Risk:** a multi-hour Job could read a mix of old and new values. The docs do not establish atomicity across keys (**N**).
- **Recommendation:** have each run read its configuration once at startup, or create versioned immutable ConfigMaps and reference them per run.

### 7. Node memory-pressure eviction
- **Order (G):**
  1. Pods whose usage exceeds their requests, sorted by priority, then by how far usage exceeds requests.
  2. Guaranteed Pods and Pods under their requests, last, by priority.
  - The kubelet does not use QoS class directly (`concepts/scheduling-eviction/node-pressure-eviction.md:318-343`).
  - Pods using no more than they request are not evicted, even if their priority is low (`pod-priority-preemption.md:365-369`).
- **PDBs and grace period (G):** the kubelet ignores both PDBs and `terminationGracePeriodSeconds`.
  - Soft thresholds use `eviction-max-pod-grace-period`.
  - Hard thresholds use a grace period of 0s.
  - Evicted Pods are marked `Failed` (`node-pressure-eviction.md:22-36`).
- **Recommendation:** batch Pods should request what they actually use, with memory limit ≤ request (`concepts/security/security-checklist.md:100-104`).

### 8. Restricted Pod Security Standard and its modes
- **What restricted requires from Pods:**
  - Everything in baseline, plus:
  - Only the permitted volume types.
  - No privilege escalation.
  - `runAsNonRoot` set, and no `runAsUser: 0`.
  - An explicit seccomp profile (absent or `Unconfined` is prohibited).
  - All capabilities dropped, with only `NET_BIND_SERVICE` allowed back (`concepts/security/pod-security-standards.md:313-456`).
- **Modes:**
  - `enforce` forbids violating Pods.
  - `audit` records violations in audit logs without forbidding them.
  - `warn` returns an immediate warning to the user.
  - A server dry-run label shows which existing Pods would violate (`tasks/configure-pod-container/migrate-from-psp.md:247-272`).
  - The modes can be combined, for example baseline enforce with restricted warn and audit (`tutorials/security/cluster-level-pss.md:159-205`).
- **N:** this corpus does not include the Pod Security Admission concept page (no `pod-security-admission*` file is present). Exact label syntax and workload-template behavior are therefore not verified here.
- **Caveat:** restricted does not make a Pod safe on its own. Security contexts still need a per-workload review (`security-checklist.md:127-136`).

### 9. Keeping API credentials out of Pods
- **Default behavior:** the ServiceAccount admission controller sets the `default` ServiceAccount and mounts a token, unless the ServiceAccount or the Pod sets `automountServiceAccountToken: false` (`reference/access-authn-authz/service-accounts-admin.md:396-421`).
- **Opting out (C):** set it to false on the ServiceAccount or on the Pod. The Pod setting takes precedence (`tasks/configure-pod-container/configure-service-account.md:67-100`; `concepts/security/rbac-good-practices.md:62-75`).
- **Note:** a Pod set to true can re-enable mounting, so RBAC still matters (**N** for completeness).

### 10. Prioritized rollout and validation checklist
1. Put PSA on every namespace in `audit` + `warn` for restricted, dry-run the change, fix the workloads, then switch to `enforce` (Q8).
2. Create a dedicated ServiceAccount per team with `automountServiceAccountToken: false` (Q9).
3. Taint the batch nodes NoSchedule, add a label plus required node affinity, and have admission inject both (Q3).
4. Create PriorityClasses (interactive high, batch low), give batch a short grace period, and make Jobs checkpoint (Q4).
5. Add a LimitRange plus a ResourceQuota per namespace, scoped by PriorityClass, with a Jobs count quota (Q5).
6. Configure the CronJob with `timeZone`, `Forbid`, and a `startingDeadlineSeconds` of at least 10s, and make the Job idempotent (Q1).
7. Configure the Job with `restartPolicy: Never`, an explicit `backoffLimit`, a Job-level `activeDeadlineSeconds`, and `ttlSecondsAfterFinished` (Q2).
8. Have Jobs read configuration once at start, or use versioned immutable ConfigMaps, and avoid subPath (Q6).
9. Set requests close to actual usage (Q7).

**Limits that still need cluster or application validation:**
- The real ConfigMap propagation delay, which depends on the kubelet's `configMapAndSecretChangeDetectionStrategy` and sync period.
- Whether CronJob duplicates or skips occur, and whether the Job is truly idempotent.
- Whether a preemption victim's grace period is long enough to checkpoint, and how PDBs behave in practice (best-effort only).
- The kubelet's hard and soft eviction thresholds and `eviction-max-pod-grace-period`.
- The kube-controller-manager's time-zone database.
- Whether an admission webhook reliably injects tolerations and affinity.
- Whether quota sizing fits the cluster's real capacity, since quotas can add up to more than the cluster has (`resource-quotas.md:73-75`).