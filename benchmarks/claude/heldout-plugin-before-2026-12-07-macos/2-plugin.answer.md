I have what I need for all ten questions. One gap: the dedicated Pod Security Admission concept page isn't in the index, so the enforce/audit/warn answer relies on the migration task and the security checklist.

# Decision Memo: Shared Batch Platform on Kubernetes v1.32

**Scope.** This memo checks the design against the local v1.32 docs only. Each point is labelled **[G]** (guaranteed by the docs), **[C]** (a configuration choice), **[P]** (a prerequisite) or **[N]** (not established by the docs). Paths are relative to `docs/`.

## 1. CronJob: is there exactly one Job per schedule?

**No.** [G] A CronJob creates a Job "approximately once" per scheduled time. Sometimes it creates two Jobs, sometimes none, so Jobs "should be _idempotent_" (`concepts/workloads/controllers/cron-jobs.md:211-218`).

- **concurrencyPolicy** [C]
  - `Allow` is the default and lets runs overlap.
  - `Forbid` skips a new run while the previous one is still running. When the previous run finishes, `startingDeadlineSeconds` is still checked and may start a new run.
  - `Replace` cancels the running Job and starts a new one.
  - The policy only covers Jobs from the same CronJob (`cron-jobs.md:128-143`; `reference/kubernetes-api/workload-resources/cron-job-v1.md:57-90`).
  - **For hours-long nightly runs, use `Forbid`.** `Replace` would kill a long report part-way through.
- **startingDeadlineSeconds** [C]
  - A run that can't start within the deadline is skipped and counted as failed. If unset, there is no deadline (`cron-jobs.md:107-126`).
  - Values under 10 s may never schedule, because the controller checks every 10 s.
  - If more than 100 schedules were missed, the controller starts no Job. When the deadline is set, it counts misses only within that window. A run skipped under `Forbid` counts as missed (`cron-jobs.md:225-244`).
  - v1.32 adds the annotation `batch.kubernetes.io/cronjob-scheduled-timestamp` to each Job (`cron-jobs.md:220-222`). Use it to deduplicate runs.
- **Time zone** [C/P]
  - `spec.timeZone` takes a tz database name. If unset, the schedule uses the kube-controller-manager's time zone.
  - If the time zone name becomes invalid, the controller stops creating Jobs and emits an `UnknownTimeZone` event (`cron-job-v1.md:57-90`).
  - `CRON_TZ`/`TZ` inside `schedule` is not supported and fails validation since v1.29 (`cron-jobs.md:190-201`).

## 2. Job failure and time limits

- **backoffLimit** [G]
  - Default is 6. Retries back off exponentially (10 s, 20 s, 40 s …) up to six minutes.
  - Failures are counted two ways: Pods in phase `Failed`, plus container restarts when `restartPolicy=OnFailure`. Hitting the limit by either count fails the Job (`concepts/workloads/controllers/job.md:358-382`).
  - With `OnFailure`, the Pod is terminated when the limit is reached, which makes debugging harder. The docs suggest `Never` (`job.md:376-382`).
- **activeDeadlineSeconds** [G]
  - It covers the whole Job, however many Pods it creates. When it is reached, running Pods are terminated and the Job fails with `reason: DeadlineExceeded`.
  - **It takes precedence over backoffLimit** (`job.md:615-658`). Set it at the Job level, not the Pod level (`job.md:656-658`).
- **ttlSecondsAfterFinished** [C] applies only after the Job is Complete or Failed. It deletes the Job and its Pods together; if unset, nothing is deleted automatically (`job.md:737-793`; `reference/kubernetes-api/workload-resources/job-v1.md:101-107`). It does not limit run time.
- **podFailurePolicy** needs `restartPolicy: Never`. An `Ignore` rule on the `DisruptionTarget` condition stops disruptions (for example preemption) from counting toward backoffLimit (`job.md:504-535`). This is useful because batch Pods are designed to be preempted.

**Which limit wins:** whichever of backoffLimit and activeDeadlineSeconds is reached first fails the Job, and the deadline overrides any retries left. The TTL only cleans up afterwards.

## 3. Keeping batch Pods on batch nodes

- [G] A taint **repels** Pods that don't tolerate it. A toleration only **permits** a Pod onto a node; it doesn't attract it there.
- The docs' dedicated-nodes pattern combines both: taint the nodes **and** label them, then give batch Pods a toleration plus *required* node affinity for that label. The docs suggest a custom admission controller to add these automatically (`concepts/scheduling-eviction/taint-and-toleration.md:176-191`).
- **NoSchedule vs NoExecute** [G]
  - `NoSchedule` blocks new Pods without a matching toleration but does not evict running ones. `PreferNoSchedule` is only a soft preference.
  - `NoExecute` evicts running Pods that don't tolerate it. With `tolerationSeconds`, a tolerating Pod stays only that long (`taint-and-toleration.md:101-174`).
  - Kubernetes automatically adds `not-ready` and `unreachable` NoExecute tolerations of 300 s (`taint-and-toleration.md:261-290`).
- **Recommendation** [C]
  - Use `NoSchedule` on new batch nodes.
  - Use `NoExecute` only when clearing existing Pods off nodes, and only after checking that DaemonSets tolerate it.

## 4. Priority and preemption

- [C] Give interactive services a PriorityClass with a higher `value`, and batch a lower one.
- `preemptionPolicy` defaults to `PreemptLowerPriority`.
- `Never` makes a class non-preempting: its Pods wait in the queue but can still be preempted themselves (`concepts/scheduling-eviction/pod-priority-preemption.md:103-147`). That fits the batch class.
- [G] Preempted Pods get their requested graceful termination period (30 s by default) and are then killed (`pod-priority-preemption.md:311-323`).
- [G] **PDBs are "supported, but not guaranteed."** The scheduler tries to respect them, but evicts PDB-protected Pods if nothing else frees enough room (`pod-priority-preemption.md:230-238`).
- Preemption ignores QoS class (`pod-priority-preemption.md:343-353`).
- **Consequence:** long batch Pods will be killed part-way through. They need checkpointing or must be safe to retry.

## 5. ResourceQuota

- [G] Requests that would exceed the quota fail with HTTP `403 FORBIDDEN`.
- [P] With a cpu/memory quota in place, every new Pod must set requests or limits for those resources, or it may be rejected. A LimitRange can supply defaults (`concepts/policy/resource-quotas.md:28-63`).
- [G] "Neither contention nor changes to quota will affect already created resources" (`resource-quotas.md:77`). A new quota does not evict running Pods.
- When quotas add up to more than the cluster has, contention is first-come-first-served (`resource-quotas.md:74-75`).

## 6. ConfigMap edits

| Consumer | Sees the change? |
|---|---|
| Mounted volume | [G] Yes, eventually: after the kubelet sync period plus cache propagation delay (`concepts/configuration/configmap.md:191-209`). The task page gives 1 min + 1 min TTL cache by default (`tasks/configure-pod-container/configure-pod-configmap.md:743-761`). |
| subPath mount | No updates (`configmap.md:207-209`) |
| Environment variable | No; needs a Pod restart (`configmap.md:205`; `tutorials/configuration/updating-configuration-via-a-configmap.md:229-298`) |
| `immutable: true` | Data can't change; you must delete and recreate the ConfigMap and the Pods using it (`configmap.md:299-328`) |

**Risk:** an hours-long Job reading a mounted volume can pick up settings edited mid-run. **Recommendation:** use env vars or a versioned immutable ConfigMap per run, so each run has a consistent snapshot.

## 7. Node memory-pressure eviction

- [G] Eviction order is:
  1. Pods whose usage exceeds their requests (BestEffort/Burstable), ordered by priority, then by how far usage exceeds requests.
  2. Last: Guaranteed Pods and Burstable Pods under their requests, by priority.
- (`concepts/scheduling-eviction/node-pressure-eviction.md:318-362`; `pod-priority-preemption.md:355-369`)
- [G] The kubelet **does not respect PDBs or `terminationGracePeriodSeconds`**:
  - Soft thresholds use `eviction-max-pod-grace-period`.
  - Hard thresholds use a 0 s grace period (`node-pressure-eviction.md:22-36`).
  - Default hard threshold on Linux is `memory.available<100Mi`. Setting any one threshold zeroes the other defaults (`node-pressure-eviction.md:208-243`).

## 8. Restricted Pod Security Standard

- [G] **Restricted requires:**
  - everything in Baseline;
  - volumes only of type configMap/csi/downwardAPI/emptyDir/ephemeral/PVC/projected/secret;
  - `allowPrivilegeEscalation: false`;
  - `runAsNonRoot: true`, and `runAsUser` must not be 0;
  - seccomp `RuntimeDefault` or `Localhost` (an absent profile is prohibited);
  - drop `ALL` capabilities, adding back only `NET_BIND_SERVICE`.
  - (`concepts/security/pod-security-standards.md:313-456`)
- **Modes** [G]
  - `enforce` rejects violating Pods.
  - `audit` records violations in audit logs without blocking.
  - `warn` returns the warning to the user immediately.
  - `kubectl label --dry-run=server` shows which existing Pods would violate a level (`tasks/configure-pod-container/migrate-from-psp.md:247-272`; `concepts/security/security-checklist.md:100-136`).
- [N] The dedicated Pod Security Admission concept page wasn't found in the corpus, so details of version pinning and exemptions are not verified here.

## 9. ServiceAccount credentials

- [G] By default, a Pod gets its ServiceAccount's short-lived, automatically rotating token, mounted as a projected volume (`concepts/security/service-accounts.md:141-161`).
- Set `automountServiceAccountToken: false` on the ServiceAccount or on the Pod. **The Pod spec wins** when both set it (`tasks/configure-pod-container/configure-service-account.md:67-100`).
- If a Pod really needs a token, a projected token can set `audience` and `expirationSeconds` (default 1 h, minimum 600 s) (`concepts/storage/projected-volumes.md:49-72`).

## 10. Rollout and validation checklist (in priority order)

1. **Pod security:** label every namespace `warn` + `audit` = restricted, run the server dry-run, fix the manifests, then switch to `enforce` (§8).
2. **Credentials:** set `automountServiceAccountToken: false` on each team's default ServiceAccount, and opt specific Pods back in only where needed (§9).
3. **Quotas:** add a LimitRange before each ResourceQuota so Pods without requests aren't rejected (§5).
4. **Batch nodes:** taint + label + required affinity, applied by admission. Use NoSchedule first (§3).
5. **Priority:** create PriorityClasses (interactive high, batch low with `preemptionPolicy: Never`). Add a podFailurePolicy that ignores `DisruptionTarget` (§2, §4).
6. **CronJob:** `Forbid`, an explicit `timeZone`, a `startingDeadlineSeconds` of 10 s or more, and Jobs that are idempotent and deduplicated via the scheduled-timestamp annotation (§1).
7. **Job limits:** `activeDeadlineSeconds` above the worst-case run time, an explicit `backoffLimit`, `restartPolicy: Never`, and `ttlSecondsAfterFinished` (§2).
8. **Config:** a per-run snapshot of the ConfigMap; no subPath for live settings (§6).
9. **Memory:** set memory requests and limits so batch Pods don't exceed their requests under memory pressure (§7).

**Limits the docs do not guarantee; these need cluster or application validation:**

- **CronJob creation is approximate**, so duplicate or missed runs are possible and must be detected by the application (§1).
- **PDBs are best-effort under preemption and ignored by node-pressure eviction**, so long jobs must survive being killed abruptly, including with a 0 s grace period (§4, §7).
- **ConfigMap propagation delay** depends on kubelet sync and cache settings, so measure it on this cluster (§6).
- **Worst-case report duration and retry cost under preemption** must be measured before choosing `activeDeadlineSeconds`/`backoffLimit` (§2).
- **Restricted-profile compatibility** of each team's images (non-root user, seccomp) must be tested (§8).
- **Quota sizing:** first-come contention means teams can starve each other within the cluster's actual capacity (§5).