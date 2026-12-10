# Batch Platform Design Review (Kubernetes v1.32 docs)

## Summary

The design can work, but the docs do not guarantee several things it relies on. A CronJob does not promise exactly one Job per schedule. Preemption can override PodDisruptionBudgets. Node-pressure eviction ignores both PDBs and the Pod's grace period. Pods that read the ConfigMap through environment variables or subPath mounts never see operator edits. Each point below is labelled **Guarantee** (what the docs promise), **Config** (a choice the platform makes), **Prereq** (something that must be in place first) or **Not established** (the docs don't settle it). Paths are relative to `docs/`.

## 1. CronJob: exactly one Job per schedule?

**No.** **Guarantee:** a CronJob creates a Job only "approximately once" per scheduled time. Sometimes it creates two Jobs or none, so Jobs "should be _idempotent_" (`concepts/workloads/controllers/cron-jobs.md:211-218`). If `startingDeadlineSeconds` is unset or large and `concurrencyPolicy: Allow` is used, Jobs run "at least once" (`:224-226`).

- **`concurrencyPolicy`**
  - `Allow` is the default.
  - `Forbid` skips the new run while the previous Job is still running. When that Job finishes, `startingDeadlineSeconds` may still allow the skipped run to start.
  - `Replace` cancels the running Job and starts a new one.
  - The policy only applies within one CronJob (`cron-jobs.md:128-143`).
- **`startingDeadlineSeconds`:** a Job that misses this deadline is skipped and counted as failed. Unset means no deadline (`:107-126`). A value under 10 s may stop the CronJob from being scheduled at all, because the controller checks every 10 s (`:228-230`).
- **Missed schedules:** if more than 100 schedules were missed, the controller does not start the Job and logs an error. When the deadline is set, it counts only misses within that window. A run skipped by `Forbid` counts as missed (`:233-244`).
- **Time zone:** without `.spec.timeZone`, the schedule uses the kube-controller-manager's local time zone. `CRON_TZ`/`TZ` inside the schedule string is rejected since v1.29 (`:176-201`).

**Config:** use `Forbid`, an explicit `timeZone`, and `startingDeadlineSeconds` of at least 10 s, sized to the report's useful window. Make the report idempotent.

## 2. Job failure and time limits

- **`backoffLimit`:** defaults to 6. Retries are counted as Failed Pods, plus container restarts when `restartPolicy: OnFailure` is used. Retries are spaced by an exponential back-off capped at 6 minutes (`concepts/workloads/controllers/job.md:358-375`).
- **`restartPolicy`:** a Job may only use `Never` or `OnFailure` (`job.md:209-221`). With `OnFailure`, the Pod is terminated when the limit is reached, which makes debugging harder (`job.md:376-382`). `podFailurePolicy` requires `Never` (`job.md:516-517`).
- **Which limit wins (Guarantee):** `activeDeadlineSeconds` "takes precedence over" `backoffLimit`. When the deadline is reached, running Pods are terminated and the Job fails with `DeadlineExceeded`, even if retries remain. Set the field on the Job spec, not the Pod template (`job.md:615-658`).
- **`ttlSecondsAfterFinished`:** applies only after the Job has finished (Complete or Failed). It cascade-deletes the Job and its Pods, and unset means no cleanup (`job.md:737-793`; `reference/kubernetes-api/workload-resources/job-v1.md:101-103`). It does not limit how long a Job runs.

**Config:** because Pods "may run for hours", set `activeDeadlineSeconds` above the worst realistic runtime plus retry back-off.

## 3. Keeping batch Pods on batch nodes

- **Taints and tolerations alone are not enough.** A toleration lets Pods use the tainted nodes "as well as any other nodes". To keep batch Pods only on the dedicated nodes, also label those nodes and require them through node affinity (`concepts/scheduling-eviction/taint-and-toleration.md:176-191`; also `concepts/security/multi-tenancy.md:298-324`). The two mechanisms do different jobs:
  - The taint keeps other Pods off.
  - The affinity keeps batch Pods on.
- **NoSchedule vs NoExecute:**
  - `NoSchedule` only affects new scheduling. A Pod already on the node keeps running when the taint is added (`taint-and-toleration.md:152-156`).
  - `NoExecute` evicts Pods that don't tolerate it immediately. Pods that tolerate it stay, either forever or until `tolerationSeconds` runs out (`:101-104`, `:157-174`).
- **Note:** Kubernetes adds `not-ready`/`unreachable` tolerations with 300 s by default (`:275-282`).

**Config:** taint the batch nodes with `NoSchedule` (switch to `NoExecute` only if existing stray Pods must be cleared off) and add required node affinity. The docs suggest an admission controller or mutating webhook to inject both.

## 4. Priority and preemption

- **PriorityClass:** cluster-scoped. Values go up to 1 billion. At most one PriorityClass may be `globalDefault`; without one, Pods have no priority class get 0. A new default does not change existing Pods (`concepts/scheduling-eviction/pod-priority-preemption.md:51-101`).
- **`preemptionPolicy`:**
  - The default is `PreemptLowerPriority`.
  - `Never` queues the Pod ahead of lower-priority Pods without preempting anything, but those Pods "may still be preempted" by higher-priority ones (`:103-134`).
- **Config:** give batch a low-value class with `preemptionPolicy: Never`, and give interactive services a higher class.
- **Graceful termination:** preempted Pods get their full graceful termination period. That delays the pending Pod, and the docs suggest a small grace period for low-priority Pods (`:216-228`).
- **PDBs:** honored only on a best-effort basis. If no victim avoids breaking a PDB, preemption happens anyway (`:230-238`).
- **QoS:** preemption ignores QoS (`:343-353`).

**Not established:** whether a preempted batch Pod counts against `backoffLimit`. This needs a test.

## 5. ResourceQuota

- **Guarantee:** if a quota covers `cpu`/`memory`, every new Pod must set requests or limits for them. Otherwise admission may reject it. A LimitRange can supply defaults (`concepts/policy/resource-quotas.md:36-61`).
- **Over quota:** a request that would exceed the quota fails with `403 FORBIDDEN` (`:33-34`).
- **Existing Pods:** "Neither contention nor changes to quota will affect already created resources" (`:73-77`).
- **Overcommit:** if the quotas add up to more than the cluster holds, contention is first-come-first-served (`:73-75`). A quota therefore does not guarantee capacity.

For a Job, a rejection means the Job controller cannot create Pods. How that surfaces is **not established** here.

## 6. ConfigMap edits

- **Volume mounts:** updated "eventually". The delay can be the kubelet sync period plus cache propagation, which depends on `configMapAndSecretChangeDetectionStrategy` (`concepts/configuration/configmap.md:191-203`). One page states 1 minute sync plus 1 minute TTL by default (`tasks/configure-pod-container/configure-pod-configmap.md:743-755`).
- **The application must re-read the file.** An app that loads config once at startup won't notice changes (`tutorials/configuration/updating-configuration-via-a-configmap.md:132-138`).
- **subPath mounts:** never receive updates (`configmap.md:207-209`; `concepts/storage/volumes.md:205-206`).
- **Environment variables:** not updated, so a Pod restart is required (`configmap.md:205`).
- **Immutable ConfigMaps:** cannot be changed or reverted, only deleted and recreated. Pods should then be recreated (`configmap.md:299-328`).

**Design risk:** a long Job that reads a mounted file mid-run may see settings change partway through. Because env vars are fixed for the Pod's lifetime, a retried Pod could get different settings from the original. Recommendation (**Config**): use one immutable, versioned ConfigMap per run, which also protects against accidental edits (`configmap.md:306-311`).

## 7. Node memory pressure

- **Ranking:** the kubelet ranks Pods by:
  1. whether usage exceeds requests,
  2. priority,
  3. how far usage exceeds requests.

  BestEffort and Burstable Pods above their requests go first. Guaranteed Pods and Burstable Pods under their requests go last (`concepts/scheduling-eviction/node-pressure-eviction.md:318-342`). A Pod that does not exceed its requests is not evicted, even if its priority is low (`pod-priority-preemption.md:366-369`).
- **PDBs and grace period:** the kubelet respects neither the PDB nor `terminationGracePeriodSeconds`. Soft thresholds use `eviction-max-pod-grace-period`; hard thresholds use 0 s (`node-pressure-eviction.md:32-36`). Evicted Pods are marked Failed (`:27-28`).

**Config:** set batch memory requests equal to the realistic usage.

## 8. Restricted Pod Security Standard

- **What Pods must have:** everything from Baseline, plus:
  - volume types limited to `configMap`, `csi`, `downwardAPI`, `emptyDir`, `ephemeral`, `persistentVolumeClaim`, `projected` and `secret`
  - no privilege escalation
  - `runAsNonRoot` and never `runAsUser: 0`
  - an explicit seccomp profile that is not `Unconfined`
  - capabilities that drop `ALL`, adding back only `NET_BIND_SERVICE`

  Source: `concepts/security/pod-security-standards.md:313-456`.
- **Admission does not fix Pods:** Pod Security Admission does not mutate them, so every Job template must set these fields itself (`tasks/configure-pod-container/migrate-from-psp.md:49-60`).
- **Modes:**
  - `enforce` rejects Pods that violate the policy.
  - `audit` records violations in audit logs but allows the Pod.
  - `warn` returns a warning to the user immediately.

  Source: `migrate-from-psp.md:262-268`.
- **Rollout tools:** `kubectl label --dry-run=server` checks existing Pods against a level (`:254-260`). Namespaces can be exempted (`tutorials/security/cluster-level-pss.md:186-204`).
- **Limit:** the restricted standard does not cover everything. Security contexts still need separate review (`concepts/security/security-checklist.md:128-136`).

**Not established:** the PSA concept page is not in the index, so per-mode details (for example how workload objects such as CronJobs are treated) are unverified.

## 9. API credentials

- **Default behaviour:** the ServiceAccount admission controller sets the `default` ServiceAccount and mounts a token volume, unless the ServiceAccount or the Pod sets `automountServiceAccountToken: false` (`reference/access-authn-authz/service-accounts-admin.md:396-421`).
- **Turning it off:** set the field on the ServiceAccount, the Pod, or both. The Pod spec takes precedence (`tasks/configure-pod-container/configure-service-account.md:67-100`; `concepts/security/service-accounts.md:153-155`).

**Config:** use a dedicated ServiceAccount per team with automount off, and enable it only for Pods that need the API.

## 10. Rollout and validation checklist

1. Set Pod Security labels to `audit`/`warn: restricted`, check existing Pods with a server dry-run, fix the Job templates, then set `enforce`.
2. Create a batch ServiceAccount with `automountServiceAccountToken: false` in each namespace.
3. Add a ResourceQuota plus a LimitRange with default requests and limits, sized so that batch memory requests match real usage.
4. Taint the batch nodes, add the label, then inject the toleration and required affinity through admission. Check that no interactive Pods land there.
5. Create PriorityClasses: batch low with `preemptionPolicy: Never`, interactive higher. Set a short `terminationGracePeriodSeconds` for batch Pods, and make sure they checkpoint on SIGTERM.
6. Configure the CronJob: `Forbid`, `timeZone`, `startingDeadlineSeconds` ≥ 10 s, and an idempotent report.
7. Configure the Job: `restartPolicy: Never`, `backoffLimit`, `activeDeadlineSeconds` on the Job spec, and `ttlSecondsAfterFinished`.
8. Use an immutable, versioned ConfigMap per run, mounted without subPath.

**Limits that still need validation (not guaranteed by these docs):**

- **Missed or duplicate runs** during controller downtime or clock skew (`cron-jobs.md:211-244`).
- **Real ConfigMap propagation delay** under the cluster's kubelet cache strategy (`configmap.md:196-203`).
- **Interactive capacity during preemption.** PDBs are best-effort, and the victim's grace period delays scheduling (`pod-priority-preemption.md:216-238`).
- **Memory eviction with 0 s grace** at hard thresholds, which needs checkpoint and restart testing (`node-pressure-eviction.md:32-36`).
- **Quota contention and overcommit** across teams, and how a quota-rejected Job behaves.
- **Whether preemption or eviction failures consume `backoffLimit`.**
- **Restricted-PSA compatibility** of the report images (non-root UID, seccomp).