# Decision memo: shared-cluster nightly batch platform (Kubernetes v1.32)

**Decision:** Go ahead with the design, with the changes below. Nothing in it relies on a guarantee the docs don't give, but several of its goals (one run per night, yielding to interactive work, safe config edits) are only met through specific settings, a few required setup steps and application behaviour. All citations are paths under `docs/` with source line ranges.

Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[U]** not established by these docs.

---

### 1. CronJob: exactly one Job per schedule?

**No.** [G] A CronJob creates a Job "approximately once per execution time". Two Jobs or no Job can be created, so Jobs should be idempotent (`concepts/workloads/controllers/cron-jobs.md:211-218`).

- **concurrencyPolicy** [C]: `Allow` is the default. `Forbid` skips the new run while the previous one is still running. `Replace` cancels the running Job and starts a new one. The policy only covers Jobs from the same CronJob (`cron-jobs.md:128-143`). For multi-hour reports, use `Forbid`. `Replace` would discard hours of work.
- **startingDeadlineSeconds** [C]: if it is set, a run that starts later than the deadline is skipped and counted as failed. If it is unset, a late run has no deadline. Values under 10 s may never schedule, because the controller checks every 10 s (`cron-jobs.md:107-126`, `:225-228`).
- **Missed schedules** [G]: a run that `Forbid` skips counts as missed. If more than 100 schedules are missed, the controller does not start the Job and logs an error. When `startingDeadlineSeconds` is set, missed runs are counted only inside that window (`cron-jobs.md:230-244`).
- **Time zone** [C]: without `.spec.timeZone`, the schedule follows the kube-controller-manager's local time zone (`cron-jobs.md:176-188`). If the zone name becomes invalid, the controller stops creating Jobs and emits `UnknownTimeZone` (`reference/kubernetes-api/workload-resources/cron-job-v1.md:57-90`). Set `timeZone` explicitly.
- [U] The docs don't say how DST transitions affect a nightly schedule.

### 2. backoffLimit, activeDeadlineSeconds, restartPolicy, ttlSecondsAfterFinished

- [G] `backoffLimit` defaults to 6. Retries back off exponentially (10 s, 20 s, 40 s…), capped at 6 minutes. With `OnFailure`, container restarts also count toward the limit, and the Pod is terminated once the limit is reached (`concepts/workloads/controllers/job.md:358-382`).
- [G] `restartPolicy: OnFailure` re-runs the container on the same node. `Never` gets a new Pod. Even with parallelism=1 and completions=1, the same program may start twice (`job.md:316-345`).
- [G] **`activeDeadlineSeconds` takes precedence over `backoffLimit`.** At the deadline, running Pods are terminated and the Job fails with `DeadlineExceeded`, even if retries remain. It must be set at the Job level, not the Pod-template level (`job.md:615-658`). Whichever limit is reached first ends the Job. If both could apply, the deadline wins.
- [G] `ttlSecondsAfterFinished` only starts counting after the Job is Complete or Failed. It deletes the Job and its Pods together. If unset, the Job is never auto-deleted (`job.md:737-793`, `reference/kubernetes-api/workload-resources/job-v1.md:101-107`). It does not limit run time.
- [C] Choose `Never` for easier debugging (`job.md:376-381`). Set the deadline below the 24 h schedule interval so `Forbid` does not skip the next night's run.

### 3. Keeping batch Pods on batch nodes, and others off

[G] A taint only *repels* Pods that don't tolerate it. Pods that do tolerate it can still land anywhere. To get exclusive *and* confined placement, the docs prescribe a taint plus a matching node label and required node affinity, ideally added by an admission controller (`concepts/scheduling-eviction/taint-and-toleration.md:176-191`).

- **NoSchedule** keeps new non-tolerating Pods off and does not evict running ones. **NoExecute** also evicts running non-tolerating Pods, either immediately or after `tolerationSeconds` (`taint-and-toleration.md:101-150`).
- [G] Required node affinity is enforced only at scheduling time ("IgnoredDuringExecution"). If node labels change later, the system "may or may not" evict (`reference/kubernetes-api/workload-resources/pod-v1.md:1850-1876`).
- [C] Use `dedicated=batch:NoSchedule` plus required affinity. Use NoExecute only when clearing nodes deliberately.
- [P] Toleration and affinity injection needs an admission controller or a template convention.

### 4. Priority and preemption

- [G] A PriorityClass is cluster-scoped, with values up to 1 billion. If no `globalDefault` class exists, Pods without a class get priority 0 (`concepts/scheduling-eviction/pod-priority-preemption.md:51-76`). [C] Give interactive services a higher class and batch a lower one.
- [G] `preemptionPolicy: Never` places a Pod ahead in the queue but stops it from preempting. Such Pods can still be preempted themselves (`pod-priority-preemption.md:103-134`). Batch should use `Never`.
- [G] Preemption victims get their full graceful termination period. A short period narrows the gap before the preemptor is scheduled (`pod-priority-preemption.md:196-228`).
- [G] **PDBs are honoured only on a best-effort basis.** If no PDB-respecting victim exists, Pods are preempted anyway (`pod-priority-preemption.md:230-238`).
- [U] The docs don't establish that interactive Pods can actually preempt batch Pods. Batch runs on tainted nodes, so interactive Pods that don't tolerate the taint can't use those nodes. Preemption only frees space on nodes the preemptor can schedule onto. This needs to be checked on the cluster.

### 5. ResourceQuota on CPU and memory

- [G] Every new Pod must specify requests or limits for the quota-covered resource, or it may be rejected. LimitRange can inject defaults (`concepts/policy/resource-quotas.md:1-77`).
- [G] A create that would exceed the quota fails with `403 FORBIDDEN` (`resource-quotas.md:1-46`). For a Job, this means its Pods won't be created.
- [G] "Neither contention nor changes to quota will affect already created resources." When the sum of quotas exceeds cluster capacity, contention is first-come-first-served (`resource-quotas.md:69-77`).
- [P] Deploy a LimitRange in each namespace.

### 6. ConfigMap edits during the day

- **Mounted volume** [G]: eventually updated. The delay is up to the kubelet sync period plus the cache propagation delay (`concepts/configuration/configmap.md:191-209`), which is about 1 min + 1 min with the TTL cache (`tasks/configure-pod-container/configure-pod-configmap.md:743-761`).
- **subPath mount** [G]: never receives updates.
- **Environment variables** [G]: not updated. A Pod restart is required (`configmap.md:191-209`).
- **Immutable** [G]: the setting can't be reverted and the data can't be changed. You can only delete and recreate the ConfigMap (`configmap.md:299-328`).
- [U] Whether an edit lands mid-run, and whether the app re-reads files, is application behaviour. [C] Read settings as environment variables or an immutable, versioned ConfigMap, so each Job sees one consistent snapshot.

### 7. Node memory pressure

- [G] The ranking order is: does usage exceed requests, then priority, then usage relative to requests. BestEffort and Burstable Pods that exceed their requests go first. Pods using less than their requests go last (`concepts/scheduling-eviction/node-pressure-eviction.md:318-362`). Pods within their requests are not evicted, even if they have low priority (`pod-priority-preemption.md:343-369`).
- [G] **This eviction ignores both PDBs and `terminationGracePeriodSeconds`.** Soft thresholds use `eviction-max-pod-grace-period`. Hard thresholds use 0 s (`node-pressure-eviction.md:1-36`).
- [C] Set batch memory requests equal to realistic usage. An evicted Pod counts as a failure under item 2.

### 8. Restricted Pod Security Standard

- [G] Requirements: `allowPrivilegeEscalation: false`, `runAsNonRoot: true`, `runAsUser` not 0, seccomp `RuntimeDefault` or `Localhost`, capabilities dropping `ALL` (only `NET_BIND_SERVICE` may be added back), and only permitted volume types such as configMap, projected, secret and emptyDir (`concepts/security/pod-security-standards.md:330-440`).
- [G] Modes:
  - `enforce` prohibits creating any non-compliant Pod (`reference/labels-annotations-taints/_index.md:2366-2383`).
  - `audit` allows the Pod but records the violation for auditing (`_index.md:2400-2415`). The migration guide says violations land in audit logs (`tasks/configure-pod-container/migrate-from-psp.md:247-272`).
  - `warn` allows the Pod and returns a warning. Warnings also appear for Pod templates such as Jobs (`_index.md:2433-2451`).
- [U] The PSA concept page is not in this corpus. For example, a Job or CronJob object can be accepted while its Pods are rejected under `enforce`. Find this by testing, because no warning may show up when the Job controller creates the Pods.

### 9. ServiceAccount tokens

- [G] Unless the ServiceAccount or the Pod sets `automountServiceAccountToken: false`, the admission controller adds a token volume and mounts it at `/var/run/secrets/kubernetes.io/serviceaccount`. A Pod with no ServiceAccount set uses `default` (`reference/access-authn-authz/service-accounts-admin.md:396-421`).
- [G] Opt out on the ServiceAccount or on the Pod. The Pod spec takes precedence (`tasks/configure-pod-container/configure-service-account.md:67-100`).
- [C] Create a dedicated batch ServiceAccount per namespace with automount set to false. Because the Pod setting wins, a Pod-level `true` overrides it, so also check it at admission.

### 10. Rollout and validation checklist (by priority)

1. Label team namespaces with `warn` and `audit` set to restricted. Dry-run `enforce` and switch to it only when there are no violations (`migrate-from-psp.md:247-272`).
2. Create a no-automount ServiceAccount per namespace and audit Pod-level overrides (item 9).
3. Add a LimitRange and ResourceQuota to each namespace, sized so a full nightly Job fits (item 5).
4. Taint and label the batch nodes, and add tolerations plus required affinity through admission (item 3).
5. Create PriorityClasses: interactive high, batch low with `preemptionPolicy: Never`. Keep batch grace periods short (item 4).
6. CronJob settings: `Forbid`, explicit `timeZone`, `startingDeadlineSeconds` ≥ 10 s and sized to the useful window. Job settings: `restartPolicy: Never`, an explicit `backoffLimit`, `activeDeadlineSeconds` under 24 h, and `ttlSecondsAfterFinished` (items 1–2).
7. Use snapshot ConfigMaps, with no subPath for anything expected to update live (item 6).

**Limits that need cluster or application validation, because the docs don't guarantee them:**
- **Idempotency:** the report must tolerate duplicate or missing runs and a Pod starting twice (`cron-jobs.md:211-218`, `job.md:316-345`).
- **Interactive capacity:** check that interactive workloads really get capacity, given the taint isolation and best-effort PDBs (item 4).
- **Eviction behaviour:** batch Pods must survive or recover from 0 s hard eviction under memory pressure (item 7).
- **Restricted compatibility:** the batch image must run as non-root, with seccomp `RuntimeDefault`, all capabilities dropped and only the allowed volume types (item 8).
- **Long runs and Forbid:** check how long runs interact with `Forbid` and `startingDeadlineSeconds` near the 24 h boundary (item 1).
- **Config reload:** check when settings are reloaded during a long run (item 6).