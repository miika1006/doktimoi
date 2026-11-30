# Decision memo: shared batch platform on Kubernetes v1.32

**Verdict:** The design can be built, but several of its goals are best-effort in the docs, not guarantees. This applies to exactly-once scheduling, PodDisruptionBudget (PDB) protection, keeping Pods off the batch nodes, and graceful shutdown under memory pressure. The sections below say which are guarantees, which are configuration choices, which are prerequisites and which the docs leave open. Paths are relative to `docs/`.

## 1. CronJob: one Job per schedule?
**Not guaranteed.** A CronJob creates a Job "approximately once" per scheduled time. Sometimes two Jobs are created, or none, so Jobs "should be _idempotent_" (`concepts/workloads/controllers/cron-jobs.md:211-218`). From v1.32, each Job carries the annotation `batch.kubernetes.io/cronjob-scheduled-timestamp` (`:220-222`). Runs can use it to detect duplicates.
- **concurrencyPolicy** (configuration choice). The default `Allow` permits overlapping runs. `Forbid` skips a new run while the previous one is still running, but `startingDeadlineSeconds` "may result in a new Job run" after the previous one finishes. `Replace` cancels the running Job (`:128-143`). For multi-hour reports, use `Forbid`.
- **startingDeadlineSeconds.** A run that misses its deadline is skipped and counted as a failed Job. If the field is unset, there is no deadline (`:107-126`). A value under 10 s may stop the CronJob from being scheduled at all (`:227-229`). If more than 100 schedules are missed, the controller does not start the Job. A missed run is also counted when `Forbid` skips one (`:232-244`).
- **Time zone.** Without `.spec.timeZone`, the schedule follows the local time zone of kube-controller-manager (`:176-188`). If the time zone name becomes invalid, the controller stops creating Jobs and raises an `UnknownTimeZone` event (`reference/kubernetes-api/workload-resources/cron-job-v1.md:57-90`). Set `timeZone` explicitly.

## 2. How Job failure limits interact
- `backoffLimit` (default 6) counts Failed Pods. With `restartPolicy: OnFailure` it also counts container restarts. Replacement Pods start after an exponential back-off (10s, 20s, 40s …, at most 6 min) (`concepts/workloads/controllers/job.md:358-376`). With `OnFailure`, the Pod is terminated when the limit is reached, which makes debugging harder; `Never` is recommended (`:378-382`).
- **`activeDeadlineSeconds` takes precedence over `backoffLimit`.** When the deadline is reached, running Pods are terminated, the Job fails with `DeadlineExceeded`, and no further retries start (`:615-641`). The Job spec and the Pod template both have this field, so set it at the right level (`:657-658`).
- `podFailurePolicy` requires `restartPolicy: Never`. It can use `Ignore` for `DisruptionTarget` failures so that preemption or eviction does not use up retries (`:504-538`). This matters for question 4.
- `ttlSecondsAfterFinished` acts only after the Job has finished (Complete or Failed). The Job and its Pods are then deleted together. If the field is unset, the TTL controller does not delete the Job (`job.md:737-793`; `reference/kubernetes-api/workload-resources/job-v1.md:101-107`). Choose the TTL so that logs are collected first.

## 3. Keeping batch Pods on batch nodes
A taint keeps Pods *off* a node, and a toleration only *permits* a Pod onto it. Tolerating Pods "will then be allowed to use the tainted (dedicated) nodes as well as any other nodes". To keep batch Pods *only* on batch nodes, also label the nodes and require node affinity, injected ideally by an admission controller (`concepts/scheduling-eviction/taint-and-toleration.md:176-191`; `concepts/security/multi-tenancy.md:298-324`). `NoSchedule` blocks new placements but leaves running Pods alone. `NoExecute` also evicts running Pods that do not tolerate it, or evicts them after `tolerationSeconds` (`taint-and-toleration.md:120-128,157-174`). Use `NoSchedule` for steady state. Use `NoExecute` only to drain nodes deliberately.

## 4. Priority and preemption
A PriorityClass is non-namespaced. Its `value` is at most 1,000,000,000. Pods without a class get priority 0 unless a `globalDefault` exists (`concepts/scheduling-eviction/pod-priority-preemption.md:51-76`). Give interactive services a higher class than batch. `preemptionPolicy: Never` puts Pods ahead of others in the scheduling queue but stops them from preempting. Such Pods can still be preempted themselves (`:103-147`). Batch could use `Never` so that it never evicts others.

Preemption victims get their graceful termination period, which delays the waiting Pod (`:214-228`). **PDBs are best-effort during preemption.** If no victims can be found without violating a PDB, preemption happens anyway (`:230-238`). Preemption ignores QoS class (`:343-353`).

## 5. ResourceQuota
With a cpu or memory quota, every new Pod must specify requests or limits for those resources, or admission may reject it. A LimitRange can supply defaults (`concepts/policy/resource-quotas.md:1-46`). The note at `:48-54` also says the quota enforces a *limit* on every new Pod. That wording is stricter than "requests or limits", so specify both. A request that would exceed the quota fails with HTTP `403 FORBIDDEN` (`:36-37`).

For a Job, this means the Pod is never created, which is easy to miss. That behaviour is an inference; the docs do not say how the Job controller reports it. "Neither contention nor changes to quota will affect already created resources" (`:77`). A new quota therefore does not affect running Pods. Quota limits what a namespace may request; it does not reserve node capacity. Contention is first-come-first-served (`:74-75`).

## 6. ConfigMap edits during the day
- **Mounted volume:** updated eventually. The delay can be up to the kubelet sync period plus the cache propagation delay. The default TTL-based setup gives about 1 min + 1 min (`concepts/configuration/configmap.md:191-204`; `tasks/configure-pod-container/configure-pod-configmap.md:743-756`).
- **subPath mount:** gets no updates (`configmap.md:206-208`).
- **Environment variables:** not updated; the Pod must restart (`configmap.md:205`). In a fleet, old and new values can run side by side (`tutorials/configuration/updating-configuration-via-a-configmap.md:300-318`).
- **Immutable:** cannot be changed. To change it, delete and recreate it, and recreate the Pods that use it (`configmap.md:299-328`).

**Recommendation:** a multi-hour Job should read its settings once, at start, from an immutable ConfigMap with a version in its name. That gives each run a consistent snapshot. The docs do not say how an application should handle a file that changes in the middle of a run.

## 7. Node memory pressure
The kubelet ranks Pods by three things: whether usage exceeds requests, then priority, then how far usage exceeds requests. BestEffort and Burstable Pods above their requests go first. Guaranteed Pods, and Burstable Pods below their requests, go last (`concepts/scheduling-eviction/node-pressure-eviction.md:319-337`). A low-priority Pod within its requests is not evicted (`pod-priority-preemption.md:366-369`).

Node-pressure eviction **does not honor PDBs or `terminationGracePeriodSeconds`.** Soft thresholds use `eviction-max-pod-grace-period`; hard thresholds use a 0 s grace period (`node-pressure-eviction.md:31-36,185-206`). Set memory requests equal to limits for batch Pods.

## 8. Restricted Pod Security Standard
Everything from Baseline applies, plus the following (`concepts/security/pod-security-standards.md:313-456`):
- only these volume types: configMap, csi, downwardAPI, emptyDir, ephemeral, PVC, projected and secret
- `allowPrivilegeEscalation: false`
- `runAsNonRoot: true`, and `runAsUser` must not be 0
- seccomp `RuntimeDefault` or `Localhost`
- capabilities drop `ALL`, and only `NET_BIND_SERVICE` may be added

The modes:
- `enforce` rejects Pods that violate the level (`reference/labels-annotations-taints/_index.md:2369-2383`).
- `audit` records violations in audit logs but allows the Pod.
- `warn` returns a warning to the user immediately (`tasks/configure-pod-container/migrate-from-psp.md:247-272`).
- Warnings also appear for objects with Pod templates, such as Jobs (`_index.md:2453-2468`).

**Inference:** `enforce` rejects the Pods, not the CronJob, so a non-compliant CronJob is accepted and then fails at every run. Run `warn` and `audit` first, and use `--dry-run=server` (`tutorials/security/cluster-level-pss.md:97-153`). Anyone who can edit namespace labels can weaken the policy, so restrict that permission (`migrate-from-psp.md:79-89`).

## 9. API credentials
Set `automountServiceAccountToken: false` on the ServiceAccount or on the Pod. If both set it, the Pod's value wins (`tasks/configure-pod-container/configure-service-account.md:67-100`). Otherwise the ServiceAccount admission controller mounts a token volume at `/var/run/secrets/kubernetes.io/serviceaccount`. Pods without a ServiceAccount get `default` (`reference/access-authn-authz/service-accounts-admin.md:396-421`). Turn off automounting on each team's `default` ServiceAccount. Give Pods that need API access a dedicated ServiceAccount.

## 10. Rollout and validation checklist (in priority order)
1. Restrict who can edit namespace labels. Apply restricted PSS in `warn`/`audit`, fix the CronJob Pod templates, then switch to `enforce` (Q8).
2. Turn off token automounting on the `default` ServiceAccounts (Q9).
3. Per namespace: ResourceQuota plus LimitRange, with requests and limits in every template (Q5).
4. PriorityClasses: interactive above batch. Decide on `preemptionPolicy` for batch (Q4).
5. Batch nodes: `NoSchedule` taint, label, and required affinity plus toleration, injected by admission (Q3).
6. Jobs: `restartPolicy: Never`, `backoffLimit`, Job-level `activeDeadlineSeconds`, `podFailurePolicy` set to ignore `DisruptionTarget`, and a `ttlSecondsAfterFinished` long enough to collect logs (Q2).
7. CronJobs: `timeZone`, `concurrencyPolicy: Forbid`, `startingDeadlineSeconds` ≥ 10 s, and idempotent runs keyed on the scheduled-timestamp annotation (Q1).
8. Config: an immutable, versioned ConfigMap per release (Q6).

**Still needs validation; the docs do not guarantee these:**
- **Duplicate or missed runs:** prove the report is idempotent and alert when a run is missing (`cron-jobs.md:211-218`).
- **Victim protection:** PDBs do not protect preemption or node-pressure victims. Test checkpointing for multi-hour Jobs (`pod-priority-preemption.md:230-238`; `node-pressure-eviction.md:31-36`).
- **Node capacity:** quotas do not prove that the batch nodes can run all teams' Jobs at once. Contention is first-come-first-served (`resource-quotas.md:74-77`).
- **Kubelet eviction settings:** soft and hard thresholds and `eviction-max-pod-grace-period` are cluster configuration that must be checked.
- **Admission pipeline:** whether your cluster's admission webhook reliably injects tolerations and affinity is not established here.
- **Config propagation:** the actual delay depends on the kubelet `configMapAndSecretChangeDetectionStrategy` setting (`configmap.md:195-204`).
- **Quota wording:** the docs conflict on whether a cpu/memory quota requires requests or limits (`resource-quotas.md:43-45` vs `:49-53`). Test admission on your cluster.