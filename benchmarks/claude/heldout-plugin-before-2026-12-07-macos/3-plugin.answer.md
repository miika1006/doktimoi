# Decision memo: shared-cluster batch platform (Kubernetes v1.32 docs only)

**Recommendation:** Go ahead, with conditions. The design can be built with the documented features, but several of its goals are not guaranteed by those features. Reports may run twice or not at all. Node-pressure eviction ignores PodDisruptionBudgets (PDBs). ConfigMap edits are not atomic for running Jobs. Batch Pods only yield to interactive Pods that are allowed onto the batch nodes. The tags below mark what each claim is: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs or needs validation. All paths are under `docs/`.

## 1. CronJob: exactly one Job per schedule?

**No.** **[G]** A CronJob creates a Job "approximately once per execution time". Two Jobs or none can happen, so Jobs "should be _idempotent_" (`concepts/workloads/controllers/cron-jobs.md:213-217`).

- **concurrencyPolicy [C]:** The default is `Allow`. `Forbid` skips a new run while the previous one is still going, but `startingDeadlineSeconds` "may result in a new Job run" once the previous one finishes. `Replace` replaces the running Job (`cron-jobs.md:134-140`; `reference/kubernetes-api/workload-resources/cron-job-v1.md:89-90`). A run skipped under `Forbid` counts as missed (`cron-jobs.md:240`).
- **startingDeadlineSeconds [C]:** If unset, missed runs have no deadline. Runs that miss the deadline are skipped and treated as failed (`cron-jobs.md:109-123`). With no deadline, or a large one, plus `Allow`, Jobs run "at least once" (`cron-jobs.md:223-225`). Values under 10s may never schedule (`cron-jobs.md:227-229`).
- **Missed schedules [G]:** If more than 100 schedules were missed, the controller does not start the Job and logs an error. A deadline limits how far back it counts (`cron-jobs.md:232-248`).
- **Time zone [C]:** Set `.spec.timeZone` to a tz database name (`cron-jobs.md:183-186`). If it is unset, the kube-controller-manager's time zone is used. If the name becomes invalid, Job creation stops with an `UnknownTimeZone` event (`cron-job-v1.md:84`).

**Choice:** `Forbid`, an explicit `timeZone`, a `startingDeadlineSeconds` of a few hours, and reports written to be idempotent.

## 2. Job failure and time limits

- **restartPolicy [G]:** Must be `Never` or `OnFailure` (`concepts/workloads/controllers/job.md:220-221`). With `OnFailure` the container restarts in place. With `Never` a new Pod is created (`job.md:318-330`). A program can still start twice even with `parallelism=1` (`job.md:340-342`).
- **backoffLimit [G]:** Defaults to 6. Pods are retried with backoff of 10s, 20s, 40s and so on, capped at 6 minutes (`job.md:360-365`). When the limit is reached, the Job fails and its running Pods are terminated (`job.md:623-626`). With `OnFailure`, the failed Pod's logs are lost (`job.md:376-382`).
- **activeDeadlineSeconds [G]:** Applies to the whole Job "no matter how many Pods are created". When reached, Pods are terminated and the Job fails with reason `DeadlineExceeded` (`job.md:628-632`).
- **Which limit wins [G]:** `activeDeadlineSeconds` takes precedence over `backoffLimit` (`job.md:634-636`). In practice, whichever limit is reached first fails the Job.
- **ttlSecondsAfterFinished [G]:** Only acts after the Job has finished (Complete or Failed). When unset, the Job is never deleted automatically (`reference/kubernetes-api/workload-resources/job-v1.md:103`; `job.md:741-745`).

**Choice:** Use `restartPolicy: Never`, and set `activeDeadlineSeconds` below the schedule interval so a stuck run cannot block the next one under `Forbid`. **[N]** The right values for an hours-long report have to come from measured runtimes.

## 3. Keeping batch on batch nodes

**[G]** Node affinity *attracts* Pods to nodes. Taints *repel* Pods (`concepts/scheduling-eviction/taint-and-toleration.md:12-16`). A toleration only *allows* a Pod onto tainted nodes; it does not keep the Pod there. For true dedication you need the taint plus a node label plus required node affinity (`taint-and-toleration.md:181-191`). `requiredDuringScheduling…` is a hard rule; `preferred…` is not (`concepts/scheduling-eviction/assign-pod-node.md:109-114`).

- **NoSchedule:** Blocks new Pods without a toleration, but does not evict Pods already running (`taint-and-toleration.md:108-110`).
- **NoExecute:** Also evicts running Pods that don't tolerate it. `tolerationSeconds` limits how long a tolerating Pod can stay (`taint-and-toleration.md:101-106`, `157-161`).

**Choice:** Taint the batch nodes `NoSchedule` (or `NoExecute` to clear out existing Pods) and give batch Pods both the toleration and the required affinity. **[P]** The docs recommend adding these with an admission controller or webhook rather than trusting teams to do it (`taint-and-toleration.md:181-191`; `concepts/security/multi-tenancy.md:315-321`).

## 4. Priority and preemption

- **PriorityClass [C]:** Give batch a low-value class and interactive services a higher one. Pods with no class get priority 0 unless a `globalDefault` exists (`concepts/scheduling-eviction/pod-priority-preemption.md:68-73`). Adding a default does not change Pods that already exist (`pod-priority-preemption.md:83-85`).
- **preemptionPolicy [C]:** Defaults to `PreemptLowerPriority`. With `Never`, Pods queue ahead of lower-priority Pods but never preempt anything (`pod-priority-preemption.md:107-127`). Batch Pods can use `Never`; interactive Pods need to keep the default.
- **Victims [G]:** Preempted Pods get their full graceful termination period, so the pending Pod waits. It may also end up on a different node than the one it was nominated for (`pod-priority-preemption.md:203-228`).
- **PDBs [G]:** Honored only on a best-effort basis. If no victim can be found without violating a PDB, preemption happens anyway (`pod-priority-preemption.md:232-238`).
- **[N, inference]** Preemption only helps an interactive Pod on a node it can schedule onto. If interactive Pods do not tolerate the batch taint, batch Pods on dedicated nodes will never yield to them. The team needs to decide whether interactive Pods may use batch nodes.

## 5. ResourceQuota

- **[G]** Once a namespace has a CPU or memory quota, every new Pod must set requests or limits for that resource, or it may be rejected. A LimitRange can supply defaults (`concepts/policy/resource-quotas.md:39-41`, `48-57`).
- **[G]** A request that would go over quota fails with `403 FORBIDDEN` (`resource-quotas.md:36-37`). For Jobs, this means Pods simply don't get created, so the report doesn't run.
- **[G]** "Neither contention nor changes to quota will affect already created resources" (`resource-quotas.md:77`).
- **[C]** Quotas can be scoped per PriorityClass (`resource-quotas.md:285-303`).
- **[P]** The `ResourceQuota` admission plugin must be enabled (`reference/access-authn-authz/admission-controllers.md:776-779`).

## 6. Editing the ConfigMap during the day

- **Mounted volume [G]:** Updates arrive "eventually". The delay can be up to the kubelet sync period plus the cache propagation delay (`concepts/configuration/configmap.md:193-203`). The task doc gives about 1 minute + 1 minute as defaults (`tasks/configure-pod-container/configure-pod-configmap.md:749-754`).
- **subPath mount [G]:** Never receives updates (`configmap.md:207-209`).
- **Environment variables [G]:** Not updated; the Pod must restart (`configmap.md:205`).
- **Immutable [G]:** Cannot be edited or switched back to mutable; you can only delete it and create a new one (`configmap.md:325-328`).

**Risk:** An hours-long Job that reads a mounted file may see two configurations within one run. **Choice:** Read config once at start (environment variables or subPath), or use versioned immutable ConfigMaps referenced by the CronJob's Pod template.

## 7. Node memory pressure

- **Eviction order [G]:** Pods whose usage exceeds their requests go first, ordered by priority and then by how far over their requests they are. Guaranteed Pods, and Burstable Pods using less than their requests, go last (`concepts/scheduling-eviction/node-pressure-eviction.md:325-336`). QoS class is only an estimate of this order (`node-pressure-eviction.md:338-343`).
- **PDBs and grace period [G]:** The kubelet does **not** respect PDBs or `terminationGracePeriodSeconds`. Soft thresholds use `eviction-max-pod-grace-period`; hard thresholds use 0s (`node-pressure-eviction.md:32-36`).

**Implication:** Batch Pods should request what they actually use so they are not evicted first, and long runs should checkpoint their progress.

## 8. Restricted Pod Security Standard

- **Requirements [G]:** Everything in Baseline, plus:
  - only the allowed volume types
  - `allowPrivilegeEscalation: false`
  - `runAsNonRoot: true`, and `runAsUser` not 0
  - seccomp set to `RuntimeDefault` or `Localhost`
  - capabilities drop `ALL`, adding back only `NET_BIND_SERVICE`

  Source: `concepts/security/pod-security-standards.md:313-456`.
- **Modes [G]:**
  - `enforce` prohibits creating Pods that don't comply.
  - `audit` allows them and records an annotation.
  - `warn` allows them and returns a warning, including for objects with Pod templates such as Jobs.

  Source: `reference/labels-annotations-taints/_index.md:2377-2380`, `2409-2413`, `2442-2448`; also `tasks/configure-pod-container/migrate-from-psp.md:262-269`.
- **[N]** The Pod Security Admission concept page is not in the supplied corpus. **Inference:** because enforce acts on Pods, a non-compliant CronJob may be accepted while its Pods are rejected each night. Use `warn` to catch this when templates are applied.
- **[C]** Pin the policy version with `enforce-version` (`_index.md:2393-2396`).

## 9. API credentials

**[G]** Unless `automountServiceAccountToken: false` is set on the ServiceAccount or the Pod, admission mounts a token volume into every container (`reference/access-authn-authz/service-accounts-admin.md:405-421`). If both set it, the Pod spec wins (`tasks/configure-pod-container/configure-service-account.md:69-100`). Setting it on the ServiceAccount applies to every Pod using that account, for example `default` (`concepts/security/security-checklist.md:270-275`). Projected tokens are bound to the Pod and expire (1h by default) (`service-accounts-admin.md:262-273`).

**Choice:** Set `false` on each namespace's `default` ServiceAccount. Jobs that need the API use a dedicated ServiceAccount.

## 10. Rollout and validation checklist

1. **Admission prerequisites:** Confirm the PodSecurity, ResourceQuota and LimitRanger plugins are on. Label namespaces `warn`/`audit=restricted` and dry-run `enforce` (`migrate-from-psp.md:253-260`). Fix the templates, then turn on enforce.
2. **Credentials:** Set `automountServiceAccountToken: false` on default ServiceAccounts.
3. **Quota:** Add a LimitRange with defaults alongside each ResourceQuota. Then test that the nightly Job's Pods are admitted when the team is at quota.
4. **Placement:** Add the taint, label and required affinity through a webhook. Then check that no non-batch Pods land on batch nodes.
5. **Priority:** Create the classes. Then test that preemption works on the nodes interactive Pods can actually reach.
6. **CronJob and Job settings:** `Forbid`, `timeZone`, `startingDeadlineSeconds`, `backoffLimit`, `activeDeadlineSeconds`, `restartPolicy: Never`, and `ttlSecondsAfterFinished`.
7. **Config:** Move to versioned immutable ConfigMaps, or read config once at start.

**Limits these documents do not guarantee (need application or cluster validation):**

- **Duplicate or missed runs:** Reports must be idempotent and tolerate restarts (`cron-jobs.md:213-217`; `job.md:340-342`).
- **ConfigMap propagation delay:** Depends on the kubelet's sync and cache settings, so it is cluster-specific (`configmap.md:193-203`).
- **Eviction behavior:** Thresholds and grace periods are kubelet configuration; PDBs give no protection (`node-pressure-eviction.md:32-36`).
- **PDBs during preemption:** Best effort only (`pod-priority-preemption.md:232-238`).
- **Real deadline and backoff values:** Have to come from measured report runtimes.
- **How enforce treats Pod templates:** Needs a test run, because the Pod Security Admission concept page is missing from the corpus.