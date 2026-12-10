# Decision memo: shared batch platform on Kubernetes v1.32

**Verdict:** The design can work, but most of its safety depends on configuration choices and on testing. Several API fields only try their best and do not guarantee the result. Citations are `path:lines` under `docs/`.

## 1. CronJob: is there exactly one Job per schedule?

**No.** The docs say a CronJob creates a Job "approximately once per execution time". Sometimes two Jobs or no Job are created, so Jobs must be idempotent (`concepts/workloads/controllers/cron-jobs.md:213-217`). You get "at least once" only when `startingDeadlineSeconds` is unset or large and `concurrencyPolicy: Allow` (`:223-225`).

- **concurrencyPolicy:** `Allow` is the default. `Forbid` skips a new run while the previous one is still running. `Replace` replaces the running Job (`:130-140`). The policy only covers Jobs from the same CronJob (`:142-143`).
- **startingDeadlineSeconds:** if a run cannot start within this deadline, it is skipped and counted as failed. Unset means there is no deadline (`:109-126`). A value under 10 s may never schedule, because the controller checks every 10 s (`:227-229`).
- **Missed schedules:** if more than 100 schedules were missed, no Job starts. With a deadline set, the controller only counts misses inside that window (`:232-248`). A run skipped under `Forbid` counts as missed (`:240`). Unsuspending a CronJob that has no deadline starts the missed runs at once (`:156-160`).
- **Time zone:** without `.spec.timeZone`, the schedule uses the local time zone of kube-controller-manager (`:180-186`). `CRON_TZ`/`TZ` inside the schedule string fails validation from v1.29 (`:194-199`).
- **Configuration choice:** for a nightly report that runs for hours, set `Forbid`, an explicit `timeZone` and a deadline of several minutes.

## 2. Job failure limits

- **restartPolicy:** `OnFailure` restarts the container in the same Pod. `Never` makes the Job controller create a new Pod (`job.md:318-330`). Either way, the same program may sometimes start twice (`:340-342`).
- **backoffLimit:** defaults to 6. Replacement Pods start after an exponential delay, capped at 6 minutes (`:362-365`). Failures are counted as failed Pods, plus container restarts when `OnFailure` is used (`:367-374`). With `OnFailure`, the Pod is terminated when the limit is reached, so its logs are lost; the docs prefer `Never` (`:376-382`).
- **activeDeadlineSeconds:** covers the whole Job duration. When it is reached, all Pods are terminated with reason `DeadlineExceeded` (`:628-632`).
- **Which wins:** `activeDeadlineSeconds` takes precedence over `backoffLimit` (`:634-636`). Set the field on the Job spec, not on the Pod template (`:657-658`). Both limits fail the Job permanently, with no automatic restart (`:660-663`).
- **ttlSecondsAfterFinished:** only deletes the Job and its Pods (cascading) after it finishes. It does not stop a running Job. If it is unset, the TTL controller does no cleanup (`:741-775`).

## 3. Keeping batch Pods on batch nodes

- **Taints alone are not enough.** A toleration only *allows* a Pod onto a tainted node. To *keep* batch Pods on those nodes you also need a node label plus required node affinity (`taint-and-toleration.md:183-191`).
- **Node affinity:** `required…` is a hard rule (`assign-pod-node.md:109-114`). Label changes after scheduling do not move running Pods (`:117-118`).
- **NoSchedule:** blocks new Pods without a matching toleration and does not evict running ones (`taint-and-toleration.md:108-110`).
- **NoExecute:** also evicts running Pods that do not tolerate the taint, unless they have `tolerationSeconds` (`:99-106`).
- **Recommendation:** taint the batch nodes `NoSchedule` and use `NoExecute` only to drain them. This combination does not stop other teams from adding the same toleration; restricting that needs admission control (`:189-190`).

## 4. Priority and preemption

- **Priority:** give interactive services a high PriorityClass and batch Pods a low one. Pods are queued by priority (`pod-priority-preemption.md:178-183`). An unknown class name causes the Pod to be rejected (`:151-154`).
- **preemptionPolicy:** `Never` stops a class from preempting other Pods, but its Pods can still be preempted (`:107-127`). Consider `Never` for batch.
- **Victims:** preempted Pods get their full graceful termination period, which delays the pending Pod (`:218-228`). The preempting Pod may also end up on a different node than the one it was nominated for (`:203-212`).
- **PodDisruptionBudgets:** honored only on a best-effort basis. Preemption still happens if no victim can be found without violating a PDB (`:230-238`).
- **Consequence:** preempted Pods restart under the Job's retry logic (see §2), so for hours-long Jobs, checkpointing is an application concern.

## 5. ResourceQuota

- **Requirement:** with a CPU/memory quota, every new Pod must set requests or limits for those resources, or it may be rejected. A LimitRange can supply defaults (`resource-quotas.md:39-41, 48-60`). A `requests.*` or `limits.*` quota requires each container to set that specific value explicitly (`:467-468`).
- **Exceeding it:** the request is refused with `403 FORBIDDEN` (`:36-37`). For a Job, this means its Pods are not created; the docs do not describe how the Job controller retries in this case.
- **Existing Pods:** "Neither contention nor changes to quota will affect already created resources." Overcommitted quotas across namespaces are served first-come, first-served (`:74-77`).

## 6. ConfigMap edits

| How the ConfigMap is used | Does the Pod see the edit? | Source (`configmap.md`) |
|---|---|---|
| Mounted volume | Yes, eventually: up to the kubelet sync period plus cache delay | `:191-203` |
| `subPath` mount | No | `:207-208` |
| Environment variables | No, the Pod must restart | `:205` |
| `immutable: true` | The ConfigMap cannot be edited; delete and recreate it, then recreate the Pods | `:325-328` |

A run that lasts hours can therefore read a mix of old and new settings. The safer choice is to read settings once at start, or to use a separate immutable ConfigMap version for each run. Since edits to a CronJob only affect new Jobs (`cron-jobs.md:205-209`), each version change has to be rolled out through the CronJob.

## 7. Node memory pressure

- **Eviction order:** Pods whose usage exceeds their requests go first, ranked by priority and then by how far they exceed their requests. Pods under their requests go last, by priority (`node-pressure-eviction.md:323-336`). QoS class is not the ranking key (`:338-339`).
- **PDB and grace period:** the kubelet ignores both PDBs and `terminationGracePeriodSeconds`. Soft eviction thresholds use `eviction-max-pod-grace-period`; hard eviction thresholds use 0 s (`:32-36`).
- **Implication:** low-priority batch Pods that use more than their requests are evicted first, which fits "batch yields", but they get no graceful shutdown under hard eviction.

## 8. Restricted Pod Security Standard

**Requirements on Pods:**
- Only these volume types: configMap, csi, downwardAPI, emptyDir, ephemeral, PVC, projected, secret (`pod-security-standards.md:324-342`).
- `allowPrivilegeEscalation: false` (`:346-358`).
- Run as non-root and never set `runAsUser` to 0 (`:362-391`).
- seccomp set explicitly to `RuntimeDefault` or `Localhost`; leaving it unset fails (`:403-418`).
- Drop `ALL` capabilities; only `NET_BIND_SERVICE` may be added back (`:428-451`).
- One non-compliant container fails the whole Pod (`:306-310`).

**Modes:**
- `enforce` rejects non-compliant Pods (`reference/labels-annotations-taints/_index.md:2377-2380`).
- `audit` allows the Pod and records an audit annotation (`:2409-2413`).
- `warn` allows the Pod and returns a warning, including for Job and CronJob templates (`:2442-2448`).
- **Implication:** enforce rejects the *Pods*, not the CronJob. Use `warn`/`audit` first so violations surface at template submission.

**Not established here:** the linked page `concepts/security/pod-security-admission` is not in the corpus. Version pinning and exemptions are therefore only covered by the `*-version` labels (`:2385-2399`).

## 9. API credentials

- **Default:** Pods get a short-lived, rotating token for their ServiceAccount (`concepts/security/service-accounts.md:145-152`).
- **Opt out:** set `automountServiceAccountToken: false` on the ServiceAccount or on the Pod. The Pod's value wins (`tasks/configure-pod-container/configure-service-account.md:67-100`; `service-accounts.md:154-156`).
- **Recommendation:** use one ServiceAccount per team with automount disabled, and opt in per Pod only when needed. The token is revoked 60 s after the Pod's deletion timestamp (`configure-service-account.md:61-65`).
- **Not covered:** what the token is allowed to do depends on the authorization policy (`:57-59`). RBAC scope is not reviewed in this memo.

## 10. Rollout and validation checklist (in priority order)

1. **Pod security:** label namespaces `warn`/`audit=restricted` first. Fix the Job templates (seccomp, non-root, drop ALL, no privilege escalation). Then switch to `enforce`.
2. **ServiceAccounts:** create team ServiceAccounts with `automountServiceAccountToken: false`.
3. **Quotas:** add ResourceQuota together with a LimitRange that sets default requests and limits. Existing Pods are not affected.
4. **Priority:** create the PriorityClasses (interactive high; batch low, possibly `preemptionPolicy: Never`). Keep the batch termination grace period short.
5. **Placement:** NoSchedule taint, node label and required node affinity on batch nodes. Use admission control to stop other teams from adding the batch toleration.
6. **CronJob:** set `timeZone`, `Forbid`, a deadline of at least 10 s (in practice minutes), and history limits.
7. **Job:** `restartPolicy: Never`, an explicit `backoffLimit`, a Job-level `activeDeadlineSeconds` shorter than the schedule interval, and `ttlSecondsAfterFinished`.
8. **Config:** read settings once or use versioned immutable ConfigMaps; avoid `subPath` and environment variables when changes must be seen.

**Limits that still need validation (not guaranteed by these docs):**
- The report must be idempotent and tolerate duplicate or missed runs (`cron-jobs.md:213-217`; `job.md:340-342`).
- Preemption may violate PDBs (`pod-priority-preemption.md:235-238`).
- Hard eviction gives a 0 s grace period, so hours of work can be lost without checkpointing (`node-pressure-eviction.md:36`).
- How quickly a mounted ConfigMap updates depends on kubelet configuration (`configmap.md:200-203`).
- Quota contention is first-come, first-served, so nightly Jobs can be starved by daytime Pods (`resource-quotas.md:74-75`).
- The kube-controller-manager time zone and clock skew, if `timeZone` is not set (`cron-jobs.md:180-181, 235`).
- RBAC scope for ServiceAccounts that keep their tokens.