# Decision memo: batch platform on shared Kubernetes v1.32 cluster

**Verdict:** The design can be built, but four parts are not safe as written:

- **The CronJob does not guarantee one Job per night.** Two Jobs or none can be created, so the report must be idempotent.
- **Batch Pods cannot yield to interactive services in the current layout.** Batch runs only on tainted batch nodes, and interactive Pods cannot schedule there. Preemption only removes Pods from a node the waiting Pod could then use, so batch Pods never need to make room.
- **Daytime ConfigMap edits can reach Jobs that are already running.** A Job that mounts the ConfigMap as a volume can see new values partway through a run.
- **Node-pressure eviction ignores PodDisruptionBudgets and the termination grace period.**

All paths below are relative to `docs/`.

---

### 1. CronJob: is there exactly one Job per schedule?

**No (documented).** A CronJob creates a Job "approximately once per execution time". In some cases "two Jobs might be created, or no Job might be created", so the Jobs "should be _idempotent_" (`concepts/workloads/controllers/cron-jobs.md:211-218`). With `startingDeadlineSeconds` unset and `Allow`, Jobs "will always run at least once" (`:223-225`). That is at least once, not exactly once.

- **concurrencyPolicy:**
  - `Allow` (default) lets runs overlap.
  - `Forbid` skips the new run if the previous one is still running. The deadline can still produce a run after the previous one finishes.
  - `Replace` cancels the running Job and starts a new one.
  - The policy applies only to Jobs from the same CronJob (`cron-jobs.md:128-143`).
  - For multi-hour reports, `Replace` throws away work in progress. **Recommend `Forbid`.**
- **startingDeadlineSeconds:**
  - Unset means no deadline. Missed occurrences are treated as failed (`cron-jobs.md:107-126`).
  - Values under 10 s may never schedule, because the controller checks every 10 s (`:227-229`).
- **Missed schedules:**
  - With more than 100 missed schedules, the controller does not start the Job and logs an error.
  - With a deadline set, it counts misses only within that window.
  - Under `Forbid`, a run skipped because the previous one is still running counts as missed (`:232-244`).
- **Time zone:**
  - Without `.spec.timeZone`, the schedule uses the kube-controller-manager's local zone.
  - `TZ`/`CRON_TZ` inside `schedule` is rejected since 1.29 (`cron-jobs.md:176-201`).
  - If the zone name becomes invalid, the controller stops creating Jobs and emits `UnknownTimeZone` (`reference/kubernetes-api/workload-resources/cron-job-v1.md:57-90`).
  - Since v1.32, the scheduled timestamp is recorded as an annotation (`reference/labels-annotations-taints/_index.md:1484-1495`). The report can use it as an idempotency key (configuration choice).

### 2. Job failure and time limits

- **backoffLimit:**
  - Defaults to 6.
  - Retries use an exponential back-off of 10 s, 20 s, 40 s and so on, capped at 6 minutes.
  - With `Never`, failed Pods are counted. With `OnFailure`, container retries inside Pending or Running Pods are counted.
  - With `OnFailure`, the Pod is terminated when the limit is reached, which makes debugging harder (`concepts/workloads/controllers/job.md:358-382`).
- **activeDeadlineSeconds:**
  - Applies to the whole Job "no matter how many Pods are created".
  - When reached, the Job fails with `DeadlineExceeded`.
  - **It "takes precedence over" `backoffLimit`**: no new Pods are started after the deadline, even if retries remain (`job.md:615-658`).
  - Set it on the Job spec, not on the Pod template, which has a field with the same name (`:657-658`).
- **ttlSecondsAfterFinished:** Counts from when the Job finishes, whether Complete or Failed. It deletes the Job and its Pods together. If unset, the Job is not deleted automatically (`job.md:737-793`; `reference/kubernetes-api/workload-resources/job-v1.md:101-103`). Set it long enough to collect logs first.
- **podFailurePolicy:** Cannot be combined with `restartPolicy=OnFailure` (`job-v1.md:120-150`).

**Which limit wins:** whichever of `backoffLimit` or `activeDeadlineSeconds` is reached first fails the Job. The deadline is checked independently of the retry count. **Recommend `restartPolicy: Never`.**

### 3. Keeping batch on batch nodes

- **Taints and tolerations** keep other Pods off a node. A toleration only *allows* a Pod onto tainted nodes; it does not keep the Pod off other nodes. To make a set of nodes dedicated, also label them and add *required* node affinity (`concepts/scheduling-eviction/taint-and-toleration.md:176-191`).
- **Node affinity:**
  - `required…` is a hard rule.
  - `preferred…` can still place the Pod elsewhere.
  - `IgnoredDuringExecution` means that changing a node's labels does not move Pods already running on it (`concepts/scheduling-eviction/assign-pod-node.md:103-121`).
- **Taint effects:**
  - `NoSchedule` does not evict Pods already on the node.
  - `NoExecute` evicts Pods without a matching toleration immediately. It evicts tolerating Pods after `tolerationSeconds`, if one is set (`taint-and-toleration.md:101-115`, `:157-174`).
- **Choice:** use `dedicated=batch:NoSchedule` plus a label and required affinity, added to every batch Pod by admission. The docs suggest an admission controller or mutating webhook for this (`concepts/security/multi-tenancy.md:318-321`). Add `NoExecute` only for a planned drain of the nodes.

### 4. Priority and preemption

- **PriorityClass:**
  - Not namespaced. Values go up to 1,000,000,000.
  - At most one class can be `globalDefault`. Without a default, Pods have priority 0 (`concepts/scheduling-eviction/pod-priority-preemption.md:51-76`).
  - Give batch a low class. Give interactive services a higher class with `preemptionPolicy: PreemptLowerPriority`, which is the default.
  - `Never` only moves a Pod ahead in the scheduling queue. Such a Pod cannot preempt others and can still be preempted itself (`:103-147`).
- **Victims:** Preempted Pods get their graceful termination period, 30 s by default, and are then killed (`pod-priority-preemption.md:214-228`, `:313-316`).
- **PodDisruptionBudgets:** "Respecting PDB is best effort" during preemption. Pods are still removed if no victim without a PDB violation is found (`:230-238`).
- **Design gap (inference):** batch Pods are confined to tainted nodes, and interactive Pods cannot schedule there. Preemption on the batch nodes therefore never benefits interactive services. Priority helps only if the two kinds of Pods share nodes. Decide which of these the platform needs:
  - Strict isolation: batch nodes serve batch only, and priority does nothing between batch and interactive.
  - Shared capacity: interactive Pods tolerate the batch taint.

  The docs do not establish whether a preempted Pod counts against the Job's `backoffLimit`. Validate this.

### 5. ResourceQuota

- **Required from Pods:**
  - A CPU or memory quota means every **new** Pod must specify requests or limits for that resource, or it may be rejected (`concepts/policy/resource-quotas.md:39-60`).
  - A quota on `requests.*` requires explicit requests. A quota on `limits.*` requires explicit limits (`:462-469`).
  - Use a LimitRange to set defaults.
- **Exceeding the quota:** A request that would exceed it fails with `403 FORBIDDEN` (`:36-37`). For a Job, the effect is fewer Pods, not a queue. The docs do not show this directly; validate what the Job controller does.
- **Existing Pods:** "Neither contention nor changes to quota will affect already created resources" (`:79`).
- **Over-committed cluster:** If quotas add up to more than the cluster's capacity, contention is first-come-first-served (`:76-77`).
- **Scopes:** `Terminating` (Pods that set `activeDeadlineSeconds`) and `PriorityClass` scopes can give batch Pods a separate budget (`:215-245`).

### 6. ConfigMap edits

| Consumer | Sees edit? | When |
|---|---|---|
| Volume mount | Yes, eventually | Kubelet sync period + cache delay. With the TTL cache, about 1 min + 1 min by default (`tasks/configure-pod-container/configure-pod-configmap.md:743-756`; `concepts/configuration/configmap.md:191-205`) |
| `subPath` mount | **Never** | (`configmap.md:207-209`) |
| Environment variable | **No**; needs a Pod restart | (`configmap.md:206`) |
| Immutable | Cannot be edited; only deleted and recreated | (`configmap.md:299-328`) |

**Risk:** a multi-hour Job that mounts the ConfigMap as a volume can see a mid-day edit partway through its run. **Recommend** a versioned immutable ConfigMap per release, referenced by the CronJob's template. Changing the template has no effect on existing Pods (`concepts/workloads/pods/_index.md:197-200`).

### 7. Node memory pressure

- **Eviction order:**
  1. Pods whose usage exceeds their requests, then
  2. by priority, then
  3. by how far usage exceeds requests.

  Guaranteed Pods and Burstable Pods below their requests are evicted last (`concepts/scheduling-eviction/node-pressure-eviction.md:318-362`; `pod-priority-preemption.md:357-369`).
- **PDB and grace period:** The kubelet does **not** respect PDBs or `terminationGracePeriodSeconds`.
  - Soft thresholds use `eviction-max-pod-grace-period`.
  - Hard thresholds use a **0 s** grace period (`node-pressure-eviction.md:31-36`).
- **For batch:** set memory requests equal to limits so batch Pods stay below their requests, and make the Jobs restartable.

### 8. Restricted Pod Security Standard

- **Required from Pods** (`concepts/security/pod-security-standards.md:313-456`):
  - Only the allowed volume types: configMap, csi, downwardAPI, emptyDir, ephemeral, persistentVolumeClaim, projected and secret.
  - `allowPrivilegeEscalation: false`.
  - `runAsNonRoot: true`, and `runAsUser` must not be 0.
  - A seccomp profile set to `RuntimeDefault` or `Localhost`. An absent profile is prohibited.
  - Capabilities drop `ALL` and add back only `NET_BIND_SERVICE`.
  - Everything from the Baseline policy.
- **Modes:**
  - `enforce` *prohibits* Pods that do not comply.
  - `audit` allows them and records the violation in the audit log.
  - `warn` allows them and returns a warning to the user. Warnings also appear for objects with Pod templates, such as Jobs (`reference/labels-annotations-taints/_index.md:2370-2448`; `tasks/configure-pod-container/migrate-from-psp.md:247-272`).
- **Inference:** because enforce checks Pods, a Job or CronJob that does not comply may still be accepted while its Pods are rejected. Use `warn` to catch it when the template is created.
- **Gap:** the main Pod Security Admission concept page (`concepts/security/pod-security-admission.md`) is not in the supplied corpus.

### 9. API credentials

- **Default behaviour:** The ServiceAccount admission controller sets `default` when the Pod names no ServiceAccount. It mounts a token unless the ServiceAccount or the Pod sets `automountServiceAccountToken: false` (`reference/access-authn-authz/service-accounts-admin.md:396-421`).
- **Turning it off:** set it to `false` on the ServiceAccount or on the Pod. The Pod setting wins (`tasks/configure-pod-container/configure-service-account.md:67-100`; `concepts/security/rbac-good-practices.md:62-75`).
- **Recommendation:** set it to `false` on each namespace's `default` ServiceAccount and in the batch templates. Use dedicated ServiceAccounts only for Pods that need API access.
- **Not established by these docs:** that removing the token makes RBAC unnecessary.

### 10. Rollout and validation checklist

1. Set Pod Security labels to `restricted` in `warn` and `audit` mode, and dry-run `enforce` on existing namespaces. Fix the templates, then turn on `enforce` (`migrate-from-psp.md:247-272`).
2. Set `automountServiceAccountToken: false` on the `default` ServiceAccounts and in batch templates.
3. Add a LimitRange and ResourceQuota to each namespace, with requests equal to limits for batch memory.
4. Add the batch node taint and label. Add tolerations and required affinity through admission.
5. Create the PriorityClasses, and decide between strict isolation and shared capacity (item 4).
6. Configure the CronJob:
   - `timeZone` set explicitly.
   - `concurrencyPolicy: Forbid`.
   - `startingDeadlineSeconds` of at least 10 s.
   - An idempotent report keyed on the scheduled-timestamp annotation.
7. Configure the Job: `restartPolicy: Never`, `backoffLimit`, `activeDeadlineSeconds` on the Job spec, and `ttlSecondsAfterFinished`.
8. Use a versioned immutable ConfigMap, mounted without `subPath`.

**Limits that still need application or cluster validation:**

- That the report really is idempotent when the CronJob creates two Jobs or none.
- Whether preemption or node-pressure eviction counts against `backoffLimit`.
- Whether the Job controller behaves acceptably when Pod creation hits the quota.
- The kubelet's ConfigMap cache strategy and sync period on these nodes.
- The kube-controller-manager's time zone database.
- The soft eviction grace period configured on the batch nodes.
- That the webhook or controller that adds tolerations and affinity is actually deployed.