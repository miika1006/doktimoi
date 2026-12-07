# Decision memo: shared batch platform on Kubernetes v1.32

**Verdict:** The design can work, but several of its goals are not guarantees. The docs make each of these best-effort, configuration-dependent or something you need to test: exactly-once scheduling, yielding to interactive services, PDB protection and quota fairness. Paths below are relative to `docs/`.

## 1. CronJob: is there exactly one Job per schedule?
**No.** A CronJob creates a Job "approximately once" per scheduled time. "Two Jobs might be created, or no Job might be created", so Jobs "should be idempotent" (`concepts/workloads/controllers/cron-jobs.md:213-218`).
- **concurrencyPolicy:** `Allow` (the default) runs Jobs concurrently. `Forbid` skips the new run while the previous one is still going, though `startingDeadlineSeconds` may still start a run after the previous one finishes. `Replace` cancels the running Job (`cron-jobs.md:134-138`; `reference/kubernetes-api/workload-resources/cron-job-v1.md:59-90`). The policy only applies to Jobs from the same CronJob (`cron-jobs.md:142-143`).
- **startingDeadlineSeconds:** a run that misses this deadline is skipped and treated as failed. If it is unset, there is no deadline (`cron-jobs.md:109-126`). Values under 10 s may mean the Job is never scheduled (`cron-jobs.md:223-225`).
- **Missed schedules:** if more than 100 schedules were missed, the controller does not start the Job. Under `Forbid`, a run skipped because the previous one was still running counts as missed (`cron-jobs.md:228-244`).
- **Time zone:** without `.spec.timeZone`, the schedule uses the kube-controller-manager's local time zone (`cron-jobs.md:178-188`). An invalid zone stops Job creation with an `UnknownTimeZone` event (`cron-job-v1.md:59-90`).
- **Configuration choice:** for hours-long nightly reports, use `concurrencyPolicy: Forbid`, an explicit `timeZone`, and a `startingDeadlineSeconds` of a few hours. Use the v1.32 `batch.kubernetes.io/cronjob-scheduled-timestamp` annotation to make the report idempotent (`cron-jobs.md:220-221`).

## 2. Job failure limits
- **restartPolicy:** only `Never` or `OnFailure` is allowed (`concepts/workloads/controllers/job.md:211-221`).
- **backoffLimit:** defaults to 6, with exponential back-off capped at six minutes. Retries are counted as failed Pods, plus container restarts when `OnFailure` is used. With `OnFailure`, the Pod is terminated once the limit is reached, which makes debugging harder (`job.md:360-382`).
- **activeDeadlineSeconds:** applies to the whole Job no matter how many Pods it creates. When it is reached, Pods are terminated and the Job fails with reason `DeadlineExceeded`.
- **Which limit wins:** activeDeadlineSeconds "takes precedence over" backoffLimit. Set it at Job level, not in the Pod template (`job.md:617-658`).
- **ttlSecondsAfterFinished:** applies only after the Job is Complete or Failed. If unset, the Job is never deleted automatically (`reference/kubernetes-api/workload-resources/job-v1.md:101-107`). Finished Jobs and Pods otherwise remain (`job.md:617-622`).
- **podFailurePolicy:** an optional way to `Ignore` disruptions so they don't count toward backoffLimit. It cannot be combined with `OnFailure` (`job-v1.md:125-128,141-153`).

## 3. Keeping batch Pods on batch nodes
A taint keeps other Pods *off* the batch nodes. A toleration lets batch Pods onto them, but also onto "any other nodes". To *confine* batch Pods, add a node label plus required node affinity (`concepts/scheduling-eviction/taint-and-toleration.md:178-191`). You need both.
- **NoSchedule:** blocks new Pods without a matching toleration. Pods already running are **not** evicted (`taint-and-toleration.md:101-150`).
- **NoExecute:** also evicts running Pods that don't tolerate the taint, after `tolerationSeconds` if one is set (`taint-and-toleration.md:101-106,157-161`).
- **Required affinity is scheduling-time only:** if labels change later, the system "may or may not" evict the Pod (`reference/kubernetes-api/workload-resources/pod-v1.md:1850-1876`).
- **Prerequisite:** DaemonSets get some NoExecute tolerations automatically (`taint-and-toleration.md:261-290`), so check system Pods. The docs suggest injecting tolerations and affinity through an admission controller (`taint-and-toleration.md:178-191`).

## 4. Priority and preemption
- **PriorityClass:** give interactive services a higher `value` than batch. `globalDefault` sets the priority for Pods without a class (`reference/kubernetes-api/workload-resources/priority-class-v1.md:31-59`).
- **preemptionPolicy:** defaults to `PreemptLowerPriority`. With `Never`, Pods queue ahead of lower-priority Pods but cannot preempt, though they can still be preempted themselves (`concepts/scheduling-eviction/pod-priority-preemption.md:105-134`). Giving batch `Never` stops it from evicting other workloads.
- **Victims:** preempted Pods get their graceful termination period, 30 s by default (`pod-priority-preemption.md:218-228,313-323`). A long grace period on hours-long batch Pods delays the interactive Pod.
- **PDBs:** respected only "best effort". Preemption still happens if no victim set avoids violating a PDB (`pod-priority-preemption.md:232-238`).

## 5. ResourceQuota
- **What Pods must provide:** with cpu/memory quota in place, every new Pod must specify requests or limits for those resources, or admission may reject it. A LimitRange can supply defaults (`concepts/policy/resource-quotas.md:40-62`).
- **Pods that would exceed it:** creation fails with HTTP `403 FORBIDDEN` (`resource-quotas.md:36-37`). For a Job, this means its Pods are not created. *The docs here do not state how the Job controller retries; this is inference.*
- **Existing Pods:** "Neither contention nor changes to quota will affect already created resources." If the quotas add up to more than cluster capacity, contention is first-come-first-served (`resource-quotas.md:73-77`).

## 6. ConfigMap edits
- **Mounted volumes:** updated eventually. The delay can reach the kubelet sync period plus cache propagation delay (`concepts/configuration/configmap.md:193-204`), which defaults to about 1 min + 1 min (`tasks/configure-pod-container/configure-pod-configmap.md:745-755`). The app only sees changes if it polls or watches the files (`tutorials/configuration/updating-configuration-via-a-configmap.md:134-145`).
- **subPath mounts:** never updated.
- **Environment variables:** not updated until the Pod restarts (`configmap.md:206-209`).
- **Immutable ConfigMaps:** cannot be changed or switched back. You delete and recreate them, and Pods should be recreated too (`configmap.md:301-328`).
- **Implication:** a run that lasts hours may read mixed settings. Inference: snapshot the config at Job start, or use versioned immutable ConfigMaps referenced per run.

## 7. Node-pressure eviction
- **Order:** the kubelet ranks Pods by whether usage exceeds requests, then priority, then usage relative to requests. It does not use QoS class directly (`concepts/scheduling-eviction/node-pressure-eviction.md:323-327,338-343`).
- **What this means for batch:** Pods within their requests are not evicted, even if they are low priority (`pod-priority-preemption.md:345-369`). Batch Pods with requests equal to limits are well protected.
- **PDBs and grace period:** the kubelet does **not** respect PDBs or `terminationGracePeriodSeconds`. Soft thresholds use `eviction-max-pod-grace-period`; hard thresholds use 0 s (`node-pressure-eviction.md:21-36`; `reference/command-line-tools-reference/kubelet.md:293-298`).

## 8. Restricted Pod Security Standard
**What Pods need:**
- only the allowed volume types: configMap, csi, downwardAPI, emptyDir, ephemeral, PVC, projected and secret
- `allowPrivilegeEscalation: false`
- `runAsNonRoot: true`, and no `runAsUser: 0`
- seccomp set to `RuntimeDefault` or `Localhost`
- `capabilities.drop` including `ALL`, with only `NET_BIND_SERVICE` allowed as an addition

All of this comes on top of baseline (`concepts/security/pod-security-standards.md:313-456`). The warning text shows typical violations (`tutorials/security/cluster-level-pss.md:283-307`).

**Modes:**
- `enforce` rejects Pods that violate the policy.
- `audit` records violations in the audit log but allows the Pod.
- `warn` allows the Pod and returns a warning to the user.

A server-side dry-run of the enforce label shows existing Pods that would violate (`tasks/configure-pod-container/migrate-from-psp.md:249-272`). Cluster-wide defaults and exemptions go in the AdmissionConfiguration (`cluster-level-pss.md:161-215`). **Gap:** the corpus has no `concepts/security/pod-security-admission.md` page, so details such as how each mode treats workload templates are not established here.

## 9. API credentials
By default, Pods get a short-lived, rotating projected token for their ServiceAccount (`concepts/security/service-accounts.md:143-156`). To turn this off, set `automountServiceAccountToken: false` on the ServiceAccount or the Pod. The Pod spec takes precedence (`tasks/configure-pod-container/configure-service-account.md:69-100`). The admission controller only adds the token volume when neither field is false (`reference/access-authn-authz/service-accounts-admin.md:398-421`). Recommendation: set it to false on each namespace's `default` ServiceAccount (`concepts/security/rbac-good-practices.md:64-75`), and use a separate ServiceAccount with narrow RBAC where API access is needed.

## 10. Rollout and validation checklist
1. **Pod Security:** label namespaces `audit`/`warn=restricted` and dry-run `enforce`. Fix the Pod templates, then switch to enforce.
2. **Tokens:** set `automountServiceAccountToken: false` on default ServiceAccounts, and give the report a dedicated ServiceAccount only if it needs the API.
3. **Quotas:** add a LimitRange and ResourceQuota per namespace, and set explicit requests equal to limits for batch Pods.
4. **Batch nodes:** add the taint and label, plus toleration and required affinity, injected by admission. Check DaemonSet tolerations.
5. **Priority:** create PriorityClasses (interactive above batch, batch set to `Never`), and keep batch grace periods short.
6. **CronJob and Job:** `Forbid`, `timeZone`, `startingDeadlineSeconds`, `activeDeadlineSeconds` below the 24 h cycle, `restartPolicy: Never`, `backoffLimit`, `ttlSecondsAfterFinished`, and an idempotent report.
7. **Config:** decide whether runs pick up config edits mid-run, and avoid subPath mounts and env vars for settings that change.

**Still needs validation; the docs don't guarantee these:**
- that duplicate or missed CronJob runs are harmless (`cron-jobs.md:213-218`)
- PDB protection during preemption (best effort) and during node-pressure eviction (none)
- the real preemption delay, set by victims' grace periods
- the ConfigMap propagation delay and whether the app reloads
- checkpointing after hard eviction with a 0 s grace period
- quota contention when quotas add up to more than capacity
- the controller-manager's time-zone database
- how the Job controller reacts to quota 403s (not documented here)