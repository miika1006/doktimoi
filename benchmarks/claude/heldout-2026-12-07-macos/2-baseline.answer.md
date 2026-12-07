# Decision memo: shared-cluster batch platform (Kubernetes v1.32 docs)

**Scope and key.** This memo uses only the supplied documentation. Citations are `path:lines`, relative to `docs/`. Each point is labelled: **[G]** a documented guarantee, **[C]** a configuration choice, **[P]** a prerequisite, **[N]** something the docs do not establish.

## 1. Does a CronJob create exactly one Job per schedule?

No. **[G]** A CronJob creates a Job "approximately once per execution time". Two Jobs or no Job can be created, so Jobs "should be _idempotent_" (`concepts/workloads/controllers/cron-jobs.md:213-217`). "At least once" holds only when `startingDeadlineSeconds` is unset or large **and** `concurrencyPolicy` is `Allow` (`:223-225`).

- **concurrencyPolicy.** `Allow` is the default. `Forbid` skips a new run while the previous one is still running. `Replace` replaces the running Job (`:130-140`). It only applies within the same CronJob (`:142-143`). **[C]** For reports that run for hours, use `Forbid`, or `Replace` only if a half-finished run is worth throwing away.
- **startingDeadlineSeconds.** A run that starts later than this is skipped and treated as failed. If the field is unset, there is no deadline (`:107-126`). Values under 10 s may never schedule, because the controller checks every 10 s (`:228`).
- **Missed schedules.** If more than 100 schedules were missed, the controller does not start the Job. With a deadline set, it counts only within that window (`:232-238`). Under `Forbid`, a skipped run counts as missed (`:240`).
- **Time zone.** With no `.spec.timeZone`, the schedule uses the kube-controller-manager's local zone (`:176-186`). `CRON_TZ`/`TZ` inside the schedule is rejected from 1.29 on (`:192-200`). **[C]** Set `timeZone` explicitly.

## 2. How backoffLimit, activeDeadlineSeconds, restartPolicy and TTL interact

- **restartPolicy.** **[G]** Only `Never` or `OnFailure` is allowed (`concepts/workloads/controllers/job.md:220-221`).
- **backoffLimit.** It defaults to 6, and retries back off 10 s, 20 s, 40 s… up to six minutes. Failures are counted as Failed Pods, plus container restarts under `OnFailure`. If either count reaches the limit, the Job fails (`:360-374`). Under `OnFailure`, the Pod is terminated when the limit is hit, which makes debugging harder (`:376-380`).
- **activeDeadlineSeconds.** It covers the whole Job however many Pods it creates. When reached, the Pods are terminated and the Job fails with `DeadlineExceeded` (`:629-632`).
- **Which wins.** **[G]** `activeDeadlineSeconds` takes precedence over `backoffLimit` (`:634-636`). Both are permanent failures, and the Job is not restarted automatically (`:660-663`). Set the Job-level field, not the Pod-level one with the same name (`:657-658`).
- **TTL.** `ttlSecondsAfterFinished` deletes a finished Job (Complete or Failed) together with its Pods. If unset, the TTL controller never cleans it up (`:737-775`). CronJobs also keep a history limit (`cron-jobs.md:164-170`).
- **Preemption counts as failure.** **[C]** By default, a preempted batch Pod counts toward `backoffLimit`. A `podFailurePolicy` can ignore disruptions such as preemption or taint eviction, and it requires `restartPolicy: Never` (`job.md:472-479, 516-517`).
- **[N]** The docs do not say what deadline suits a run of several hours that can be preempted. Size it empirically.

## 3. Keeping batch Pods on batch nodes, and other Pods off them

- **Taints and tolerations.** Taints repel Pods; affinity attracts them (`concepts/scheduling-eviction/taint-and-toleration.md:14-16`). A toleration only *permits* a Pod onto a tainted node. **[G]** To *confine* Pods to dedicated nodes, you need both a taint plus toleration **and** a label plus required node affinity (`:181-191`).
- **Node affinity.** `requiredDuringScheduling…` is a hard rule. The `preferred` form is soft. `IgnoredDuringExecution` means label changes later do not move Pods that are already running (`concepts/scheduling-eviction/assign-pod-node.md:105-120`).
- **Label safety.** **[P]** Use `node-restriction.kubernetes.io/` labels with the NodeRestriction plugin so that a compromised node cannot relabel itself (`:55-67`).
- **NoSchedule vs NoExecute.** `NoSchedule` blocks new Pods without a toleration but does not evict Pods already running. `NoExecute` evicts Pods without a toleration immediately, or after `tolerationSeconds` (`taint-and-toleration.md:96-110`). Setting `nodeName` bypasses the scheduler and ignores `NoSchedule` (`:64-70`).
- **[C]** Taint batch nodes `NoSchedule`, and add `NoExecute` only for draining. **[N]** Nothing stops a team from adding the toleration itself. The docs point to an admission controller (`:185`) but this design does not include one.

## 4. Making batch Pods yield with priority and preemption

- **PriorityClass.** **[C]** Give interactive services a higher PriorityClass than batch. At most one class can be `globalDefault`, and adding one does not change Pods that already exist (`concepts/scheduling-eviction/pod-priority-preemption.md:68-83`).
- **preemptionPolicy.** It defaults to `PreemptLowerPriority`. With `Never`, a Pod does not preempt others but can still be preempted itself (`:120-127`). **[C]** Use `Never` for batch.
- **Graceful termination of victims.** **[G]** Victims get their graceful termination period. This creates a delay before the pending Pod is scheduled, and the pending Pod may land on a different node (`:200-227`).
- **PodDisruptionBudgets.** They are respected only "best effort". **[G]** Preemption still happens even when it violates a PDB (`:230-238`).

## 5. ResourceQuota on CPU and memory

- **What Pods must declare.** **[G]** With a CPU/memory quota, every new Pod must specify requests or limits, or it may be rejected. A LimitRange can supply defaults (`concepts/policy/resource-quotas.md:39-60`).
- **Exceeding the quota.** A creation that would exceed it fails with `403 FORBIDDEN` (`:36-37`). Usage sums Pods in a non-terminal state (`:99-102`).
- **Existing Pods.** **[G]** Quota changes do not affect resources that already exist (`:77`).
- **Prerequisite and caveats.** **[P]** The ResourceQuota admission plugin must be enabled (`:81-84`). If quotas add up to more than cluster capacity, resources go first come, first served (`:73-75`). Quotas can be scoped by PriorityClass (`:281-291`).
- **[N]** The docs do not say how a Job behaves when its Pod is rejected. Validate that.

## 6. Seeing ConfigMap edits

- **Mounted volumes.** They update *eventually*. The delay is the kubelet sync period plus cache propagation (watch, TTL or none) (`concepts/configuration/configmap.md:193-203`).
- **Environment variables.** Not updated; the Pod must restart (`:205`).
- **subPath mounts.** Never updated (`:208`).
- **Immutable ConfigMaps.** Cannot be changed. You delete and recreate them, and recreating the Pods is recommended (`:299-329`).
- **[N]** No upper bound on the delay is documented. **[C]** A Job that runs for hours may read inconsistent settings in the middle of a run. Prefer reading settings once at startup, or use versioned immutable ConfigMaps referenced per CronJob revision.

## 7. Node memory-pressure eviction

- **Eviction order.** **[G]** Ranking uses three things: whether usage exceeds requests, Priority, and usage relative to requests. BestEffort/Burstable Pods over their requests go first; Guaranteed Pods and Burstable Pods under their requests go last, by Priority (`concepts/scheduling-eviction/node-pressure-eviction.md:318-336`).
- **PDBs and grace period.** **[G]** The kubelet does **not** honor PDBs or the Pod's `terminationGracePeriodSeconds`. Soft thresholds use `eviction-max-pod-grace-period`; hard thresholds use 0 s (`:32-36`).
- **[C]** Set batch requests close to real usage. Equal requests and limits give Guaranteed Pods, which are not evicted because of other Pods' usage (`:345-353`).

## 8. Restricted Pod Security Standard

- **Pod requirements.** **[G]** Restricted includes everything in Baseline, plus:
  - volumes limited to configMap, csi, downwardAPI, emptyDir, ephemeral, PVC, projected and secret
  - `allowPrivilegeEscalation: false`
  - `runAsNonRoot: true`, and no `runAsUser: 0`
  - seccomp `RuntimeDefault` or `Localhost`
  - drop `ALL` capabilities, with only `NET_BIND_SERVICE` allowed back

  Sources: `concepts/security/pod-security-standards.md:321-451` (volume types 326-342, non-root user 384-397).
- **Modes.** `enforce` blocks Pods that do not comply. `audit` allows them and records the violation. `warn` allows them and returns a warning, including for workload templates such as Jobs (`reference/labels-annotations-taints/_index.md:2377-2381, 2409-2413, 2442-2448`). Audit entries go to the audit log (`tasks/configure-pod-container/migrate-from-psp.md:262-268`).
- **Template trap.** **[G]** Enforcement applies to Pods, not templates. A non-compliant CronJob is still accepted, and only its Pods fail. `warn` is what flags the template.
- **[C]** Pin the version with `enforce-version` (`_index.md:2393-2396`).
- **[N]** The page `concepts/security/pod-security-admission` is not in the corpus, so exemptions are not covered.

## 9. Avoiding API credentials Pods don't need

- **Default behavior.** **[G]** Each namespace has a `default` ServiceAccount, assigned to Pods automatically. It has only discovery permissions under RBAC, but its credentials are still injected (`concepts/security/service-accounts.md:62-75, 150-156`).
- **Turning it off.** Set `automountServiceAccountToken: false` on the ServiceAccount or on the Pod; the Pod spec wins if both are set (`tasks/configure-pod-container/configure-service-account.md:66-100`).
- **Token lifetime.** Tokens are revoked 60 s after the Pod's deletion timestamp (`:60-64`).
- **[C]** Disable automount on each team's `default` ServiceAccount, and create dedicated, least-privilege ServiceAccounts only for Pods that call the API.

## 10. Rollout and validation checklist

1. **Security baseline.** Label namespaces `warn`+`audit=restricted` with a pinned version. Fix the CronJob templates, then switch to `enforce` (Q8). Turn off token automount (Q9).
2. **Quotas.** Add a LimitRange with defaults and the CPU/memory quota. Run a server dry-run on templates and confirm Pods are admitted (Q5).
3. **Node isolation.** Restricted labels, a `NoSchedule` taint and required node affinity. Control who can add tolerations (Q3).
4. **Priority.** A high PriorityClass for interactive services, and a low, `preemptionPolicy: Never` class for batch. A short grace period for batch, with checkpointing (Q4).
5. **Job limits.** `restartPolicy: Never`, `podFailurePolicy` ignoring disruptions, `backoffLimit`, a Job-level `activeDeadlineSeconds` and `ttlSecondsAfterFinished` (Q2).
6. **CronJob settings.** `timeZone`, `concurrencyPolicy: Forbid`, a `startingDeadlineSeconds` well over 10 s, and idempotent, deduplicated output keyed on `cronjob-scheduled-timestamp` (Q1, `cron-jobs.md:219-221`).
7. **ConfigMap.** Read settings once at start, or use versioned immutable ConfigMaps (Q6).

**Limits these documents do not guarantee, which need validation:**

- **ConfigMap timing.** The delay before mounted volumes update depends on cluster settings (kubelet sync and cache type); no bound is given (Q6).
- **CronJob duplicates.** Duplicate or missed Jobs are still possible. The application must be idempotent (Q1).
- **PDBs.** Not honored in preemption, and ignored in node-pressure eviction. Long Pods can lose work with a grace period of 0 s (Q4, Q7).
- **Deadline and backoff values.** Right values for jobs lasting hours under preemption must be measured (Q2).
- **Quota sizing.** Quota total versus actual capacity is first come, first served. Validate that interactive headroom exists (Q5).
- **Toleration control.** Stopping teams from adding the batch toleration needs an admission controller, which this design does not include (Q3).