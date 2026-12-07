# Decision memo: shared batch platform on Kubernetes v1.32

**Verdict:** The design can work, but much of it depends on configuration choices you have to make and test. Several of its assumptions are not guaranteed by the docs: exactly one run per schedule, a graceful yield to interactive services, PDB protection, and live config pickup. Labels used below: **[G]** documented guarantee or behaviour, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs. All paths are under `docs/`.

## 1. CronJob: exactly one Job per schedule?

**No.** [G] A CronJob creates a Job "approximately once" per scheduled time. Sometimes it creates two Jobs or none, so Jobs "should be _idempotent_" (`concepts/workloads/controllers/cron-jobs.md:211-218`). Each Job gets the `batch.kubernetes.io/cronjob-scheduled-timestamp` annotation, which can be used to deduplicate runs (`:220-222`).

- **concurrencyPolicy** [C]: `Allow` is the default. `Forbid` skips a new run while the previous one is still going. `Replace` cancels the running Job and starts a new one. The policy only applies to Jobs from the same CronJob (`cron-jobs.md:128-143`). For multi-hour reports, use `Forbid`. `Replace` would kill a long run partway through.
- **startingDeadlineSeconds** [C]: Don't set it below 10 seconds, because the controller only checks every 10 seconds (`:228-230`). With `Forbid`, a skipped run counts as missed. If more than 100 schedules are missed, the controller logs an error and starts no Job. When `startingDeadlineSeconds` is set, missed runs are counted only within that window (`:233-244`). Even after a skip, a run can still start late once the previous Job finishes, if it is within the deadline (`:135-137`).
- **Time zone** [C]: Without `.spec.timeZone`, the schedule follows the kube-controller-manager's local time zone (`cron-jobs.md:176-188`). If the time zone name becomes invalid, the controller stops creating Jobs and emits an `UnknownTimeZone` event (`reference/kubernetes-api/workload-resources/cron-job-v1.md:57-90`). Set `timeZone` explicitly.

## 2. Job failure limits: which one wins?

- **backoffLimit** (default 6) counts Pods in the `Failed` phase. With `restartPolicy: OnFailure`, container restarts inside Pending or Running Pods also count. Retries back off exponentially, capped at 6 minutes (`concepts/workloads/controllers/job.md:358-382`).
- **restartPolicy**: a Job only allows `Never` or `OnFailure` (`reference/kubernetes-api/workload-resources/job-v1.md:65-74`). With `OnFailure`, the container restarts in place on the same node. When the limit is hit, the Pod is terminated, which makes debugging harder, so the docs suggest `Never` while debugging (`job.md:316-323`, `:377-382`).
- **activeDeadlineSeconds**: [G] It takes precedence over `backoffLimit`. When it is reached, running Pods are terminated and the Job fails with `DeadlineExceeded`, even if retries remain (`job.md:627-637`). The Pod template has its own `activeDeadlineSeconds`, so set the field at the right level (`:656-657`). Both kinds of failure are permanent and need manual intervention (`:659-662`). Suspending a Job resets the deadline timer (`job-v1.md:101-107`).
- **ttlSecondsAfterFinished**: the finished Job and its Pods become eligible for deletion after the TTL. If unset, they are not deleted automatically (`job.md:737-793`).

**Which wins:** the deadline beats `backoffLimit`, and TTL cleanup only applies after the Job finishes. Set the deadline above the longest legitimate run time.

## 3. Keeping batch Pods on batch nodes

[G] A taint plus a toleration only *allows* Pods onto the tainted nodes. Those Pods can still land on any other node. To keep them *only* on the dedicated nodes, also label the nodes and add required node affinity. The docs suggest an admission controller to inject both (`concepts/scheduling-eviction/taint-and-toleration.md:176-191`).

- **Required node affinity** is enforced at scheduling time only. If the labels later stop matching, the system "may or may not" evict the Pod (`reference/kubernetes-api/workload-resources/pod-v1.md:1850-1853`).
- **NoSchedule** blocks new Pods that lack a toleration, but does not evict Pods already running there (`taint-and-toleration.md:101-150`).
- **NoExecute** also evicts running Pods that don't tolerate it, optionally after `tolerationSeconds` (`:152-174`).

**Recommendation:** use a `NoSchedule` taint together with required node affinity [C]. Add `NoExecute` only when you need to drain non-batch Pods off the nodes.

## 4. Priority and preemption

- [C] Give batch Pods a lower PriorityClass than interactive services. `preemptionPolicy` defaults to `PreemptLowerPriority`. `Never` puts a Pod ahead in the queue but it cannot preempt others, and it can still be preempted itself (`concepts/scheduling-eviction/pod-priority-preemption.md:103-147`). Setting batch to `Never` stops batch from displacing other work.
- [G] Preemption victims get their graceful termination period, 30 seconds by default, and are then killed. That leaves a gap before the preemptor is scheduled. The docs suggest a short grace period for low-priority Pods (`:214-228`, `:311-317`).
- [G] **PDBs are best effort during preemption.** If no other victims can be found, the scheduler violates the PDB (`:230-238`).
- [N] When a batch Pod is preempted, it fails and counts toward `backoffLimit`. That is an inference: these docs don't describe how preemption interacts with Job retries. Test it.

## 5. ResourceQuota on CPU and memory

- [P] Pods must set requests or limits for the quota-covered resources, otherwise creation may be rejected. A LimitRange can supply defaults (`concepts/policy/resource-quotas.md:39-41`). The quota sums requests or limits across non-terminal Pods (`:89-105`).
- [G] Any create or update that would exceed the quota fails with `403 FORBIDDEN` (`:36-37`). For a Job, that means the Pod is never created. These docs don't describe how the Job controller retries after that [N].
- [G] "Neither contention nor changes to quota will affect already created resources" (`:74-77`). The sum of quotas can exceed cluster capacity, in which case contention is first-come-first-served (`:74-75`). A quota does not reserve capacity.

## 6. Updating the ConfigMap

- **Mounted volume:** updates arrive eventually. The delay can be up to the kubelet sync period plus cache propagation (`concepts/configuration/configmap.md:191-205`). The task page gives about 1 minute plus 1 minute with default settings (`tasks/configure-pod-container/configure-pod-configmap.md:743-755`). The application only sees the change if it re-reads the file (`tutorials/configuration/updating-configuration-via-a-configmap.md:133-138`).
- **subPath mount:** never receives updates (`configmap.md:207-209`).
- **Environment variables:** not updated, so a Pod restart is needed (`configmap.md:205`; tutorial `:245-251`).
- **Immutable ConfigMap:** the data can't be changed. You delete it and recreate it, and recreating the Pods is recommended (`configmap.md:299-328`).

**Recommendation:** each Job should read its config once at startup, from env vars or a versioned immutable ConfigMap. Then a run never sees a mix of old and new config. Daytime edits take effect at the next run.

## 7. Node memory pressure eviction

[G] The kubelet first evicts BestEffort and Burstable Pods whose usage exceeds their requests, ordered by priority and then by how far usage exceeds requests. Guaranteed Pods, and Burstable Pods under their requests, go last, ordered by priority (`concepts/scheduling-eviction/node-pressure-eviction.md:318-336`). Pods using less than their requests are not evicted for that resource (`pod-priority-preemption.md:366-369`).

[G] Node-pressure eviction **ignores PDBs and `terminationGracePeriodSeconds`**:
- Soft thresholds use `eviction-max-pod-grace-period`.
- Hard thresholds use a 0-second grace period (`node-pressure-eviction.md:31-35`).

Setting memory requests to match real usage is the main protection here.

## 8. Restricted Pod Security Standard

- **What the label does:** the `pod-security.kubernetes.io/enforce=restricted` namespace label prohibits creating Pods that don't meet the standard (`reference/labels-annotations-taints/_index.md:2369-2382`).
- **What Pods must have:**
  - only allowed volume types: configMap, csi, downwardAPI, emptyDir, ephemeral, PVC, projected and secret (`concepts/security/pod-security-standards.md:313-456`);
  - no privilege escalation, `runAsNonRoot`, and no `runAsUser` of 0 (same range);
  - seccomp set to `RuntimeDefault` or `Localhost` (same range);
  - capabilities dropping `ALL`, with only `NET_BIND_SERVICE` allowed back (`:424-452`).
  - A sample warning lists the typical missing fields (`tutorials/security/cluster-level-pss.md:283-307`).
- **Modes:**
  - `enforce` rejects violating Pods.
  - `audit` records violations in the audit log but allows the Pod.
  - `warn` returns a warning to the user immediately (`tasks/configure-pod-container/migrate-from-psp.md:247-272`).
  - A server dry-run of the label reports existing Pods that would violate the level (same range).
- **Gap [N]:** the concept page `pod-security-admission.md` is not in this corpus. How warnings apply to Job and CronJob templates, versus the Pods they create, is not established here. Check that controller-created Pods pass in a staging run.

## 9. Avoiding unneeded API credentials

- [C] Set `automountServiceAccountToken: false` on the ServiceAccount or on the Pod. If both are set, the Pod spec wins (`tasks/configure-pod-container/configure-service-account.md:67-100`).
- [G] Without that opt-out, the admission controller adds a projected token volume to the Pod (`reference/access-authn-authz/service-accounts-admin.md:396-421`). That token is time-bound (1 hour by default), refreshed, and bound to the Pod. There is no way to revoke it other than deleting the Pod (`:228-281`).
- [C] Use one dedicated ServiceAccount per team with the opt-out set. Anyone allowed to create workloads in a namespace can use any ServiceAccount there (`concepts/security/rbac-good-practices.md:100-108`). Keep RBAC for workload creation tight.

## 10. Rollout and validation checklist (in priority order)

1. **Namespaces:** start with `audit` and `warn` set to restricted, plus a server dry-run. Fix the Pod specs, then switch on `enforce` (§8).
2. **ServiceAccounts:** default to no token mount (§9).
3. **Quotas:** add ResourceQuota together with a LimitRange that sets defaults. Confirm every Job template sets requests (§5).
4. **Batch nodes:** taint `NoSchedule` and label them, inject toleration plus required affinity at admission, and verify that non-batch Pods stay off (§3).
5. **Priority:** create PriorityClasses with batch lower. Set a short `terminationGracePeriodSeconds` on batch Pods (§4).
6. **CronJob:** set `timeZone`, `concurrencyPolicy: Forbid` and `startingDeadlineSeconds` ≥ 10 s. Make the work idempotent using the scheduled-timestamp annotation (§1).
7. **Job:** use `restartPolicy: Never`, an explicit `backoffLimit`, `activeDeadlineSeconds` above the worst-case run time, and `ttlSecondsAfterFinished` (§2).
8. **Config:** snapshot it at startup, or version it with immutable ConfigMaps (§6).

**Limits the docs don't guarantee, which you still need to test:**
- **Duplicate or missed CronJob runs:** confirm the application is idempotent and alert on missed runs (§1).
- **How long preemption takes:** measure real eviction-to-schedule time, and confirm batch Pods checkpoint or restart cleanly. PDBs won't protect them (§4).
- **Interaction between preemption or eviction and `backoffLimit`:** the docs don't say whether preemption or node-pressure eviction uses up the retry budget [N].
- **Deadline sizing:** whether `activeDeadlineSeconds` covers peak data volumes (§2).
- **Quota sizing versus real cluster capacity:** quotas don't reserve resources (§5).
- **Memory requests versus actual usage under hard eviction:** hard eviction uses a 0-second grace period (§7).
- **Restricted PSS with your images:** whether they actually run as non-root with all capabilities dropped (§8).