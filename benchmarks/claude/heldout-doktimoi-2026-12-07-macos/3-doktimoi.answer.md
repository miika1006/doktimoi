# Decision memo: shared-cluster batch platform (Kubernetes v1.32 docs)

All paths below are relative to the docs folder. One gap in the sources: the Pod Security Admission concept page (`concepts/security/pod-security-admission.md`) is not in the indexed corpus. My answer to Q8 relies on the label reference, the migration guide and the tutorial instead.

**Verdict:** The design can work, but several of its assumptions are not guaranteed. A CronJob does not guarantee exactly one run. Running out of memory on a node can kill batch Pods with no grace period. Pods that read settings from environment variables never see daytime ConfigMap edits.

## 1. Does a CronJob create exactly one Job per schedule?
No, and the docs say so directly. A CronJob creates a Job "approximately once per execution time". In some cases two Jobs are created, or none, so Jobs "should be _idempotent_" (`concepts/workloads/controllers/cron-jobs.md:211-218`).
- **concurrencyPolicy:** the default is `Allow`. `Forbid` skips a new run while the previous one is still running. `Replace` cancels the running Job and starts a new one. The policy only applies to Jobs from the same CronJob (`cron-jobs.md:128-143`). For runs that last hours, choose `Forbid`.
- **startingDeadlineSeconds:**
  - If unset, a late run has no deadline.
  - A run that misses its deadline is treated as failed.
  - Values under 10 s may never schedule, because the controller checks every 10 s (`cron-jobs.md:107-126`, `:221-228`).
- **Missed schedules:** if the controller counts more than 100 missed schedules, it does not start the Job. With a deadline set, it only counts misses inside the deadline window. A run skipped by `Forbid` counts as missed (`cron-jobs.md:230-244`).
- **Time zone:** without `.spec.timeZone`, the schedule follows the kube-controller-manager's local time zone. `CRON_TZ`/`TZ` inside the schedule string are rejected from v1.29 (`cron-jobs.md:176-201`).
- **Configuration choice:** set `timeZone: "Etc/UTC"` (or your business time zone) explicitly. In v1.32, Jobs also carry the `cronjob-scheduled-timestamp` annotation (`cron-jobs.md:219-221`; `reference/labels-annotations-taints/_index.md:1484-1495`), which can serve as an idempotency key.

## 2. How the Job limits interact
- **restartPolicy:** a Job must use `Never` or `OnFailure`; the default `Always` is not allowed (`concepts/workloads/controllers/job.md:209-221`).
- **backoffLimit:** the default is 6, with exponential back-off capped at 6 minutes. Retries are counted as Failed Pods, or, with `OnFailure`, as container restarts. With `OnFailure`, the Pod itself is terminated when the limit is reached, which makes debugging harder; the docs suggest `Never` (`job.md:358-382`).
- **activeDeadlineSeconds:** the docs say "`activeDeadlineSeconds` takes precedence over its `.spec.backoffLimit`". When the deadline is reached, running Pods are terminated and the Job fails with `DeadlineExceeded` (`job.md:615-658`).
- **Which limit wins:** whichever limit is reached first ends the Job, and after the deadline no new retries start.
- Set the deadline at the Job level, not the Pod level (`job.md:654-657`).
- **ttlSecondsAfterFinished:** this only matters after the Job finishes (Complete or Failed). The finished Job and its Pods are deleted, which also deletes their logs. If unset, the Job is never cleaned up automatically (`job.md:737-793`; `reference/kubernetes-api/workload-resources/job-v1.md:101-107`).
- **Recommendation:** use `restartPolicy: Never` with `podFailurePolicy`. An `Ignore` rule on `DisruptionTarget` stops preemptions and evictions from using up `backoffLimit` (`job.md:504-535`).

## 3. Keeping batch Pods on batch nodes
- **Taints and tolerations alone are not enough.** A toleration lets batch Pods onto the tainted nodes "as well as any other nodes in the cluster".
- **Dedicated nodes need both parts:**
  - a taint, which keeps other Pods off the batch nodes;
  - a node label plus required node affinity, which keeps batch Pods on them.
  
  The docs suggest an admission controller to inject both (`concepts/scheduling-eviction/taint-and-toleration.md:176-191`; `concepts/security/multi-tenancy.md:298-324`).
- **NoSchedule vs NoExecute:**
  - `NoSchedule` affects new scheduling only; Pods already running stay (`taint-and-toleration.md:152-156`).
  - `NoExecute` evicts Pods that don't tolerate the taint immediately. Pods that tolerate it with `tolerationSeconds` are evicted after that time (`taint-and-toleration.md:101-106`, `:158-174`).
- **Recommendation:** use `NoSchedule` for the dedicated-node taint. `NoExecute` would evict hours-long runs when the taint is applied.

## 4. Making batch Pods yield with priority and preemption
- **PriorityClass:**
  - It is a cluster-scoped object; values go up to 1 billion.
  - At most one PriorityClass can set `globalDefault`. Without one, Pods with no class get priority 0.
  - Adding a default does not change existing Pods (`concepts/scheduling-eviction/pod-priority-preemption.md:51-101`).
- **Recommendation:** give interactive services a higher class and batch a lower one, so the scheduler can preempt batch Pods.
- **preemptionPolicy:**
  - The default is `PreemptLowerPriority`.
  - With `Never`, Pods are queued ahead of lower-priority Pods but cannot preempt anything. They can still be preempted themselves (`pod-priority-preemption.md:103-147`).
  - Batch could use `Never` so it never displaces other workloads.
- **Victims:** preempted Pods get their graceful termination period, so the preemptor waits. `nominatedNodeName` does not guarantee where the preemptor lands (`pod-priority-preemption.md:196-228`).
- **PodDisruptionBudgets:** "supported, but not guaranteed". Preemption ignores PDBs when it can't find other victims (`pod-priority-preemption.md:230-238`).
- **Not established by the docs:** that interactive Pods can actually preempt anything. If interactive Pods can't run on the batch nodes (because of the taint), preempting batch Pods there gives them no room. *(Inference.)*

## 5. ResourceQuota on CPU and memory
- **What it requires:** with a cpu/memory quota in the namespace, every new Pod must specify requests or limits for those resources, or it may be rejected. A LimitRange can supply defaults (`concepts/policy/resource-quotas.md:39-61`).
- **Pods that would exceed it:** the request is rejected with `403 FORBIDDEN` (`resource-quotas.md:36-37`). This requires the ResourceQuota admission controller (`reference/access-authn-authz/admission-controllers.md:772-782`).
- **Existing Pods:** "Neither contention nor changes to quota will affect already created resources" (`resource-quotas.md:77`).
- **Capacity:** quota does not create cluster capacity or node isolation (`resource-quotas.md:595-613`).
- **Implication for this design** *(inference)*: a Job whose replacement Pod is rejected by quota simply does not get that Pod.

## 6. Who sees ConfigMap edits, and when
- **Mounted volumes:** updated eventually, after the kubelet sync period plus cache delay. The cache type is configurable (`concepts/configuration/configmap.md:191-205`). The task guide gives about 1 minute + 1 minute as the defaults for its TTL example (`tasks/configure-pod-container/configure-pod-configmap.md:743-756`).
- **subPath mounts:** never receive updates (`configmap.md:207-209`).
- **Environment variables:** not updated; the Pod must restart (`configmap.md:205`).
- **Immutable ConfigMaps:** the data cannot change; you must delete and recreate the ConfigMap, or create a new one, and recreate the Pods (`configmap.md:299-328`; `tutorials/configuration/updating-configuration-via-a-configmap.md:722-734`).
- **Consequence:** a long Job may read a mix of old and new settings mid-run.
- **Recommendation:** use versioned, immutable ConfigMaps, and pin each Job to one version.

## 7. Node memory pressure
- **Eviction order:**
  1. BestEffort or Burstable Pods whose usage exceeds their requests, ordered by priority, then by how far usage exceeds requests.
  2. Guaranteed Pods, and Burstable Pods below their requests, last, ordered by priority.
  
  (`concepts/scheduling-eviction/node-pressure-eviction.md:318-336`; `pod-priority-preemption.md:355-369`).
- **PDBs and grace period:** the kubelet respects neither PDBs nor `terminationGracePeriodSeconds`. Soft thresholds use `eviction-max-pod-grace-period`; hard thresholds use 0 s (`node-pressure-eviction.md:31-36`).
- **Recommendation:** set memory requests equal to limits for batch Pods.

## 8. Restricted Pod Security Standard
- **Restricted requires, beyond Baseline:**
  - only the restricted set of volume types;
  - `allowPrivilegeEscalation: false`;
  - `runAsNonRoot: true`, and `runAsUser` not 0;
  - a seccomp profile of `RuntimeDefault` or `Localhost` (unset or `Unconfined` is forbidden);
  - drop `ALL` capabilities, adding back only `NET_BIND_SERVICE`.
  
  (`concepts/security/pod-security-standards.md:313-456`).
- **The three modes:**
  - `enforce` rejects Pods that don't comply (`reference/labels-annotations-taints/_index.md:2369-2383`).
  - `warn` allows the Pod but returns a warning. Warnings also appear for objects with Pod templates, such as Jobs (`_index.md:2434-2451`).
  - `audit` allows the Pod and records the violation in the audit logs (`_index.md:2401-2416`; `tasks/configure-pod-container/migrate-from-psp.md:247-272`).
- **Why the warning on Jobs matters** *(inference)*: enforce applies to Pods. A CronJob that is accepted can still fail at night when its Pods are rejected.
- **Version pinning:** pin with the `*-version` labels (`_index.md:2385-2399`).
- **Dry run:** check existing Pods with `kubectl label --dry-run=server` (`migrate-from-psp.md:247-260`).
- **Security context beyond the standard:** the docs say Pods' security context should still be reviewed beyond what the standard requires (`concepts/security/security-checklist.md:100-136`).

## 9. Avoiding unneeded API credentials
- **Default behavior:** the ServiceAccount admission controller assigns `default` when no ServiceAccount is named. It mounts a token unless `automountServiceAccountToken: false` is set on the ServiceAccount or the Pod (`reference/access-authn-authz/service-accounts-admin.md:396-421`).
- **How to turn it off:** set `automountServiceAccountToken: false` on the ServiceAccount, on the Pod spec, or both. If both set it, the Pod value wins (`tasks/configure-pod-container/configure-service-account.md:67-100`; `concepts/security/service-accounts.md:153-156`).
- **Recommendation:** use one dedicated ServiceAccount per team with automounting off. Turn it on per Pod only where a Pod really needs API access.

## 10. Prioritized rollout and validation checklist
1. **Pod Security:** label the namespaces with restricted in `warn`/`audit` (pinned versions) and dry-run `enforce`. Fix the Job templates, then switch on `enforce` (Q8).
2. **Credentials:** create team ServiceAccounts with token automounting off (Q9).
3. **Quotas:** add a LimitRange for defaults, then the CPU/memory ResourceQuotas. Size quotas to cover retries (Q5).
4. **Batch nodes:** add a `NoSchedule` taint, labels, and required node affinity, injected by admission (Q3).
5. **Priority:** create the PriorityClasses, the batch class optionally with `preemptionPolicy: Never`. Set short grace periods on batch Pods and a `podFailurePolicy` that ignores `DisruptionTarget` (Q2, Q4).
6. **CronJob:** set `timeZone`, `concurrencyPolicy: Forbid`, `startingDeadlineSeconds` ≥ 10 s, `activeDeadlineSeconds`, and a `ttlSecondsAfterFinished` long enough to collect logs. Make Jobs idempotent (Q1, Q2).
7. **Config:** use versioned immutable ConfigMaps mounted as volumes, without subPath (Q6).
8. **Memory:** set memory requests equal to limits (Q7).

**Limits that still need application or cluster validation, because the docs don't guarantee them:**
- **CronJob runs:** exactly-once execution is not guaranteed. Duplicate or missed runs must be made safe by the application (Q1).
- **ConfigMap propagation:** the delay depends on the kubelet's sync and cache settings. Measure it on your nodes (Q6).
- **Disruptions:** PDBs are best-effort under preemption and ignored under node-pressure eviction. Checkpointing for runs that take hours has to be designed and tested (Q4, Q7).
- **Preemption:** whether interactive Pods can actually reclaim capacity depends on node topology (Q4).
- **Quota sizing:** quotas don't track cluster capacity, so whether sizing plus retries fits must be tested (Q5).
- **Pod Security across versions:** the restricted rules under a pinned or `latest` version need re-testing after upgrades (Q8).