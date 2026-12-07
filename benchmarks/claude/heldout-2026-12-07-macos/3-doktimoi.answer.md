# Decision memo: shared-cluster batch platform (Kubernetes v1.32 docs only)

**Bottom line.** The design can be built, but several of its goals are not guaranteed by the docs. CronJob runs are approximate, not exactly-once. Batch Pods are not protected under node memory pressure. "Yield to interactive services" only works if interactive Pods can actually reach the nodes where batch Pods run. Treat the items below as configuration choices that need validation, not as safety guarantees.

Every citation below is a path under `docs/`. Labels used: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs.

---

### 1. CronJob: one Job per schedule?
**No.** [G] A CronJob creates a Job "approximately once" per scheduled time. Sometimes it creates two Jobs, sometimes none, so Jobs "should be _idempotent_" (`concepts/workloads/controllers/cron-jobs.md:211-244`).
- `concurrencyPolicy` [C]: `Allow` is the default. `Forbid` skips the new run while the previous one is still going. `Replace` cancels the running Job and starts a new one. The policy only applies to Jobs from the same CronJob (`cron-jobs.md:128-143`). For runs that last hours, use `Forbid` so a failing run is not killed by the next night's run. `Replace` is the riskier choice.
- `startingDeadlineSeconds` [C]: if a Job misses its start time by more than this, that run is skipped and counted as failed. With no value set there is no deadline (`cron-jobs.md:107-126`; `reference/kubernetes-api/workload-resources/cron-job-v1.md:92-106`). Values under 10 s may never schedule, because the controller checks every 10 s.
- Missed schedules [G]: if more than 100 runs were missed, the controller does not start the Job and logs an error. The missed count covers the `startingDeadlineSeconds` window when that field is set. A run skipped under `Forbid` counts as missed (`cron-jobs.md:211-244`).
- Time zone [G/C]: with no `.spec.timeZone`, the schedule uses the kube-controller-manager's local time zone (`cron-jobs.md:176-188`). If the zone name becomes invalid, the controller stops creating Jobs and raises an `UnknownTimeZone` event (`cron-job-v1.md:57-90`). Set `timeZone` explicitly.

### 2. Job failure and time limits
- `restartPolicy` [C]: with `OnFailure`, the container is re-run inside the same Pod. With `Never`, the whole Pod fails and the Job controller creates a new one. Even with parallelism=1 and completions=1, the same program "may sometimes be started twice" (`concepts/workloads/controllers/job.md:316-342`).
- `backoffLimit` [G]: defaults to 6. Retries use exponential back-off (10s, 20s, 40s, …) capped at 6 minutes. Failures are counted as failed Pods, or as container restarts under `OnFailure`. When the limit is reached, the Job fails and its running Pods are terminated (`job.md:358-382`, `job.md:615-658`).
- **Which limit wins** [G]: "`activeDeadlineSeconds` takes precedence over its `.spec.backoffLimit`". When the deadline is reached, all running Pods are terminated and the Job fails with `reason: DeadlineExceeded`, even if retries remain. Set this on the Job spec; the Pod template has a field with the same name (`job.md:615-658`).
- `ttlSecondsAfterFinished` [C]: applies only after the Job has finished (Complete or Failed). The Job is then deleted together with its Pods (`job.md:729-793`; `reference/kubernetes-api/workload-resources/job-v1.md:101-107`). CronJob history limits also keep 3 successful and 1 failed Job by default (`cron-jobs.md:162-174`). Pick a TTL long enough to read the logs.

### 3. Keeping batch on batch nodes
[G] Taints repel Pods: a toleration *allows* a Pod onto a tainted node but does not *require* it to go there. To dedicate nodes and also make sure the Pods use *only* those nodes, the docs say to add a matching label plus required node affinity (`concepts/scheduling-eviction/taint-and-toleration.md:176-191`; `concepts/security/multi-tenancy.md:298-324`).
- Required node affinity is a hard rule at scheduling time. `IgnoredDuringExecution` means that if node labels change later, the Pod keeps running (`concepts/scheduling-eviction/assign-pod-node.md:103-157`).
- `NoSchedule` blocks new Pods that don't tolerate the taint but does not evict running ones. `NoExecute` also evicts running Pods that don't tolerate it, after `tolerationSeconds` if one is set (`taint-and-toleration.md:101-150`, `152-174`).
- Recommendation [C]: use the `NoSchedule` taint plus required affinity. Have admission (a webhook) inject both, because tenants control their own Pod specs.

### 4. Priority and preemption
[G] A PriorityClass maps a name to an integer value. `preemptionPolicy` defaults to `PreemptLowerPriority` (`reference/kubernetes-api/workload-resources/priority-class-v1.md:29-59`). Pods with `preemptionPolicy: Never` cannot preempt others but "may still be preempted" (`concepts/scheduling-eviction/pod-priority-preemption.md:103-147`). Give batch a low-value, `Never` class and interactive services a higher one [C].
- Victims get their graceful termination period (30 s by default), so there is a delay before the preempting Pod is placed. That Pod may also end up on a different node (`pod-priority-preemption.md:196-228`, `311-323`).
- PDBs: "supported, but not guaranteed". If no victim can be found without violating a PDB, preemption happens anyway (`pod-priority-preemption.md:230-238`).
- **Design tension** (inference): preemption only frees capacity on nodes where the preempting Pod is allowed to run. If interactive Pods cannot tolerate the batch taint, batch Pods never compete with them, so "yield when the cluster is full" has no effect. Decide whether interactive services may spill onto batch nodes.

### 5. ResourceQuota on CPU and memory
[G/P] With a CPU or memory quota in place, every new Pod must set requests or limits for those resources, or admission may reject it. LimitRanger/LimitRange can fill in defaults. A request that would exceed the quota fails with `403 FORBIDDEN`. "Neither contention nor changes to quota will affect already created resources." If the quotas add up to more than the cluster's capacity, contention is first-come-first-served (`concepts/policy/resource-quotas.md:1-77`). Scopes (`Terminating`, `PriorityClass`) can split batch and interactive budgets (`resource-quotas.md:215-279`). [N] The docs read here do not say how a Job behaves when its Pod creation is rejected by quota.

### 6. ConfigMap edits
- Mounted volume [G]: the files are updated *eventually*. The delay is the kubelet sync period plus the cache propagation delay (`concepts/configuration/configmap.md:191-209`). The task page puts this at 1 min + 1 min TTL by default (`tasks/configure-pod-container/configure-pod-configmap.md:743-761`). The application only sees the change if it re-reads the files (`tutorials/configuration/updating-configuration-via-a-configmap.md:92-145`).
- `subPath` mounts: never receive updates (`configmap.md:191-209`).
- Environment variables: are not updated and need a Pod restart (`configmap.md:191-209`).
- Immutable ConfigMaps: cannot be changed back to mutable or edited. You can only delete and recreate them (`configmap.md:299-328`; tutorial `723-734`).
- Recommendation [C] (inference): a report running for hours with daytime edits would see mixed settings. Use per-run immutable or versioned ConfigMaps read once at startup, or env vars.

### 7. Node memory-pressure eviction
[G] Pods whose usage exceeds their requests (BestEffort/Burstable) are evicted first, ordered by priority and then by how far usage exceeds requests. Guaranteed Pods, and Burstable Pods under their requests, go last (`concepts/scheduling-eviction/node-pressure-eviction.md:318-362`). The kubelet does **not** respect PDBs or `terminationGracePeriodSeconds`. Soft thresholds use `eviction-max-pod-grace-period`; hard thresholds use a 0 s grace period (`node-pressure-eviction.md:1-36`, `185-206`). Low-priority batch Pods that use more than their requests are the first victims. Set requests equal to real usage.

### 8. Restricted Pod Security Standard
[P] Pods must:
- set `allowPrivilegeEscalation=false`;
- set `runAsNonRoot=true` and not use `runAsUser` 0;
- set a seccomp profile of `RuntimeDefault` or `Localhost`;
- drop `ALL` capabilities (only `NET_BIND_SERVICE` may be added back);
- use only the allowed volume types (configMap, secret, projected, emptyDir, PVC, csi, ephemeral, downwardAPI).

Sources: `concepts/security/pod-security-standards.md:313-456`; `tutorials/security/cluster-level-pss.md:283-307`.

[G] Modes:
- `enforce` *prohibits* creating Pods that don't comply.
- `audit` allows them and records the violation in the audit log.
- `warn` allows them and returns a warning to the user. Warnings also appear for workload objects with Pod templates, such as Jobs.

Sources: `reference/labels-annotations-taints/_index.md:2370-2451`; `tasks/configure-pod-container/migrate-from-psp.md:247-272`.

Practical consequence (inference): enforcement applies to Pods, so a CronJob can be accepted while every Pod it creates is rejected. [N] The main concept page (`concepts/security/pod-security-admission.md`) is not in the index, so exemptions and version pinning are not verified.

### 9. API credentials
[C] Set `automountServiceAccountToken: false` on the ServiceAccount or on the Pod spec. If both are set, the Pod spec wins (`tasks/configure-pod-container/configure-service-account.md:67-100`). Anyone who can create workloads can use any ServiceAccount in the namespace (`concepts/security/rbac-good-practices.md:100-120`). Give each Job its own ServiceAccount with no automount and minimal RBAC.

### 10. Prioritized rollout and validation checklist
1. **Label namespaces** with `restricted` in warn and audit mode, and run the server-side dry run. Fix the Job templates, then switch on `enforce` (Q8).
2. **Turn off token automounting** on the default ServiceAccounts. Create per-job ServiceAccounts with minimal RBAC (Q9).
3. **Add LimitRange defaults plus ResourceQuota per namespace.** Size requests to measured usage (Q5, Q7).
4. **Add batch-node taint plus label, and an admission webhook** that injects the toleration and required affinity (Q3).
5. **Create PriorityClasses** (interactive high; batch low with `Never`). Decide whether interactive Pods may land on batch nodes (Q4).
6. **CronJob settings:** `timeZone`, `concurrencyPolicy: Forbid`, `startingDeadlineSeconds` ≥ 10 s, idempotent output keyed on `cronjob-scheduled-timestamp` (Q1).
7. **Job settings:** `restartPolicy: Never`, explicit `backoffLimit`, Job-level `activeDeadlineSeconds` longer than the worst-case runtime, `ttlSecondsAfterFinished` (Q2).
8. **ConfigMap strategy:** use versioned or immutable ConfigMaps per run (Q6).

**Limits that still need validation in your cluster or application:**
- **Duplicate or skipped runs:** the docs allow both. Test that the report is idempotent.
- **Preemption delay and PDB violations:** these depend on grace periods and the scheduler. Measure them under load.
- **Kubelet eviction:** settings (soft/hard thresholds, `eviction-max-pod-grace-period`) are cluster-specific. A hard eviction kills Pods with 0 s grace.
- **ConfigMap propagation delay:** depends on kubelet configuration.
- **Quota rejection of Job Pods:** how the Job controller retries is not documented in the pages read here.
- **PSA exemptions/version pinning:** the concept page is not available.
- **`activeDeadlineSeconds` value:** must be set from measured run times. Too short a value fails good runs.