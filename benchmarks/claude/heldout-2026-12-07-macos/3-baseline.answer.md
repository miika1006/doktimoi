# Decision memo: shared batch platform on Kubernetes v1.32

**Recommendation:** go ahead, but treat the design as a set of configuration choices that still need testing, not as guarantees. Every path below is relative to `docs/`. The labels mean: **[G]** the docs guarantee it, **[C]** it is a configuration choice, **[P]** it is a prerequisite, **[N]** the docs do not establish it.

## 1. CronJob: is there exactly one Job per schedule?

**No.** A CronJob creates a Job "approximately once per execution time". Two Jobs, or none, can sometimes be created, so Jobs must be idempotent [G] (`concepts/workloads/controllers/cron-jobs.md:213-217`).

- **concurrencyPolicy** [C]: `Allow` is the default. `Forbid` skips a new run while the previous one is still going. `Replace` swaps the running Job for a new one (`:130-140`). The policy only applies to Jobs from the same CronJob (`:142-143`).
- **What it guarantees:** with `Allow` and a large or unset deadline, each run happens "at least once" (`:223-225`).
- **startingDeadlineSeconds** [C]: a run that misses its deadline is skipped and counted as a failed Job (`:109-123`). Values under 10s may never schedule, because the controller checks every 10s (`:227-228`).
- **Missed schedules:** if more than 100 schedules were missed, no Job starts. Setting a deadline narrows the window that gets counted (`:232-248`). Under `Forbid`, a run blocked by a still-running Job counts as missed (`:240`). When a suspended CronJob with no deadline is resumed, all missed runs start immediately (`:156-159`).
- **Time zone** [C]: without a setting, the schedule follows kube-controller-manager's local time zone. Set `.spec.timeZone` (`:180-186`). `TZ`/`CRON_TZ` inside the schedule string fails validation (`:192-199`).

**Choice:** `concurrencyPolicy: Forbid`, an explicit `timeZone`, and `startingDeadlineSeconds` of several hours.

## 2. Job failure limits: which one wins?

- **backoffLimit** defaults to 6. Retries back off exponentially (10s, 20s, 40s…), capped at six minutes [G] (`concepts/workloads/controllers/job.md:362-365`).
- **restartPolicy changes what counts as a failure.**
  - With `Never`, each failed Pod counts and a new Pod is started (`:325-328`).
  - With `OnFailure`, container restarts inside the Pod also count (`:367-374`), and the Pod is terminated when the limit is reached, which makes debugging harder (`:376-381`).
- **activeDeadlineSeconds overrides backoffLimit.** At the deadline all Pods are terminated and the Job fails with `reason: DeadlineExceeded`, even if retries remain [G] (`:629-636`).
  - Set it on the Job, not the Pod template (`:657-658`).
  - Either failure is permanent: there is no automatic Job restart (`:660-663`).
- **Late completion:** terminal conditions are added only after all Pods have terminated, so `terminationGracePeriodSeconds` delays them (`:689-712`).
- **ttlSecondsAfterFinished** only deletes the finished Job and its Pods (`:741-775`). It is not a runtime limit.
- **Preemption retries:** a `podFailurePolicy` can stop preemption-caused failures from using up `backoffLimit` (`:475-479`).
- **Rerun safety:** a Pod may start twice even with parallelism 1 (`:340-342`).

## 3. Keeping batch Pods on batch nodes

- **Taints and tolerations only repel.** Tolerations allow scheduling but do not guarantee it (`concepts/scheduling-eviction/taint-and-toleration.md:18-21`). The docs' dedicated-node pattern needs both [C] (`:181-191`):
  - a taint plus tolerations, to keep other Pods off;
  - a label plus required node affinity, to keep batch Pods on.
- **Hard vs soft affinity:** `requiredDuringScheduling…` is hard and `preferred…` is soft. Neither evicts a Pod when node labels change later (`concepts/scheduling-eviction/assign-pod-node.md:105-119`).
- **Label safety** [P]: use `node-restriction.kubernetes.io/` labels with NodeRestriction enabled, so a node cannot relabel itself (`:56-68`).
- **NoSchedule vs NoExecute:**
  - `NoSchedule` affects only new Pods.
  - `NoExecute` evicts running Pods that don't tolerate it, immediately or after `tolerationSeconds` (`taint-and-toleration.md:97-110, 157-174`).
  - Setting `.spec.nodeName` bypasses the scheduler (`:65-71`).
- **Choice:** `NoSchedule` plus required affinity. Use `NoExecute` only if you deliberately want to clear nodes.

## 4. Priority and preemption

- **PriorityClass** [C]: give batch a low value. Pods with no class get priority 0, or the `globalDefault` if one is set (`concepts/scheduling-eviction/pod-priority-preemption.md:62-73`). Adding a default does not change Pods that already exist (`:83-85`).
- **preemptionPolicy:** `Never` stops a Pod from preempting others. It does not protect that Pod from being preempted (`:107-127`).
- **Victims get their graceful termination period**, so there is a delay before the pending Pod schedules (`:215-228`).
- **PDBs are best effort during preemption.** If no other victims are found, PDBs are violated [G] (`:230-238`).
- **Design gap** [N]: interactive Pods can only preempt batch Pods on batch nodes if they tolerate the batch taint. With strict dedication, "yield when full" happens only where they compete. Decide explicitly where they compete.

## 5. ResourceQuota on CPU and memory

- **Pods must declare resources** [G]: every new Pod must set requests or limits for the quota'd resource, or admission may reject it. A LimitRange can supply defaults (`concepts/policy/resource-quotas.md:39-60`).
- **Over-quota requests fail** with `403 FORBIDDEN` (`:36-37`). This happens when the Job controller creates Pods.
- **Not a capacity guarantee:** when quotas add up to more than the cluster, it's first-come-first-served (`:74-75`). Quotas don't grow when you add nodes (`:597-599`).
- **Running Pods are untouched** [G]: changing a quota doesn't affect resources that already exist (`:77`).
- **Batch-specific quotas:** `PriorityClass` and `Terminating` scopes can give batch its own quota (`:225-229`).

## 6. ConfigMap edits

| Consumer | Sees the edit? |
|---|---|
| Mounted volume | Yes, eventually: after the kubelet sync period plus cache delay (`concepts/configuration/configmap.md:192-203`). Timing is not bounded [N]. |
| `subPath` mount | Never (`:207-209`) |
| Environment variable | Only after the Pod restarts (`:205`) |
| Immutable ConfigMap | Cannot be edited. Delete, recreate, and recreate the Pods (`:325-328`) |

**Risk:** a Job that runs for hours can see settings change partway through.

**Choice:** use immutable, versioned ConfigMaps, and change the CronJob template to point at the new one. Template changes affect only new Jobs (`cron-jobs.md:205-209`).

## 7. Node memory-pressure eviction

- **Eviction order:**
  1. Pods whose usage exceeds their requests, ordered by priority, then by how far over they are.
  2. Then Guaranteed Pods and Burstable Pods under their requests, by priority (`concepts/scheduling-eviction/node-pressure-eviction.md:323-336`).
- **QoS class is not the ranking key** (`:338-339`).
- **PDBs and `terminationGracePeriodSeconds` are ignored** [G]. Soft thresholds use `eviction-max-pod-grace-period`. Hard thresholds use a 0s grace period (`:32-36`).
- **Lower priority alone doesn't decide it:** a low-priority Pod that stays within its requests is not evicted (`pod-priority-preemption.md:367-370`).
- **Choice:** set batch requests close to real usage.

## 8. Restricted Pod Security Standard

**Requirements on every container** (`concepts/security/pod-security-standards.md:299-456`), on top of everything in Baseline:

- volumes limited to configMap, csi, downwardAPI, emptyDir, ephemeral, PVC, projected or secret;
- `allowPrivilegeEscalation: false`;
- `runAsNonRoot: true`, and no `runAsUser: 0`;
- seccomp `RuntimeDefault` or `Localhost`;
- capabilities drop `ALL`, adding back only `NET_BIND_SERVICE`.

One container that fails a check fails the whole Pod (`:306-310`).

**Modes** (`reference/labels-annotations-taints/_index.md:2369-2451`):

- **enforce** blocks non-compliant Pods.
- **audit** lets them through and adds an annotation. The source text there is garbled.
- **warn** lets them through and returns a warning. It also warns on Pod templates such as Jobs (`:2447-2448`).

**Consequence** [N]: a non-compliant CronJob can still be accepted. Only its Pods are refused later. The detailed `pod-security-admission` page is not in this corpus.

## 9. API credentials

- **Default behaviour** [G]: Pods get the `default` ServiceAccount (`tasks/configure-pod-container/configure-service-account.md:38-41`). Its credentials are mounted as a short-lived, rotating projected token (`concepts/security/service-accounts.md:136-149`).
- **Turning it off:** set `automountServiceAccountToken: false` on the ServiceAccount or the Pod. The Pod setting wins (`configure-service-account.md:68-100`; `service-accounts.md:154-156`).
- **Pods that do need the API:** give them a dedicated ServiceAccount with least-privilege RBAC (`service-accounts.md:118-126`).

## 10. Prioritized rollout and validation checklist

1. **Namespaces:** label with `warn`/`audit=restricted`. Fix every warning, then switch on `enforce` (§8).
2. **ServiceAccounts:** set `automountServiceAccountToken: false` on each namespace's `default`. Add per-job ServiceAccounts only where needed (§9).
3. **Quotas:** add a LimitRange with defaults, then a ResourceQuota. Test that a Job blocked by quota recovers (§5).
4. **Batch nodes:** taint them `NoSchedule`, add a restricted-prefix label, and require affinity in the CronJob template (§3).
5. **Priority:** create the PriorityClasses and a priority-scoped quota. Decide where interactive and batch Pods compete (§4).
6. **CronJob settings:** `Forbid`, `timeZone`, `startingDeadlineSeconds`, `activeDeadlineSeconds` above the expected runtime, `backoffLimit`, `restartPolicy: Never`, `podFailurePolicy`, and TTL or history limits (§1–2).
7. **ConfigMaps:** make them immutable and versioned. Don't use subPath for settings that change (§6).
8. **Jobs:** make them idempotent and safe to resume, with checkpoints.

**Limits that still need application or cluster testing, because the docs don't guarantee them:**

- **Duplicates:** whether duplicate or skipped CronJob runs are harmless (`cron-jobs.md:213-217`).
- **ConfigMap timing:** how long edits take to reach mounted volumes, which depends on kubelet settings (`configmap.md:200-203`).
- **Shutdown behaviour:** checkpointing within the victims' grace period, and with no grace period at all under hard eviction (`pod-priority-preemption.md:215-228`; `node-pressure-eviction.md:32-36`).
- **Capacity:** quotas don't reserve capacity, and contention is first-come-first-served (`resource-quotas.md:74-77`).
- **PDBs:** they are not honoured by node-pressure eviction (`node-pressure-eviction.md:32`) and only best effort during preemption (`pod-priority-preemption.md:230-238`).
- **Deadline sizing:** `activeDeadlineSeconds` against real runtimes plus retry backoff (`job.md:362-365, 629-636`).