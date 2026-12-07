# Decision memo: batch platform on a shared Kubernetes v1.32 cluster

**Verdict:** The design can work, but only with explicit configuration. Several parts of it rely on "best effort" or "approximate" behaviour, not guarantees. All paths below are relative to `docs/`. Each point is labelled **[G]** for a documented guarantee, **[C]** for a configuration choice, **[P]** for a prerequisite, or **[N]** for something the docs do not establish.

---

### 1. Does a CronJob create exactly one Job per schedule?
- **No.** A CronJob creates a Job "approximately once per execution time." Sometimes it creates two Jobs, sometimes none, so Jobs "should be _idempotent_" **[G]**. Source: `concepts/workloads/controllers/cron-jobs.md:211-218`.
- Leaving `startingDeadlineSeconds` unset (or large) with `concurrencyPolicy: Allow` only guarantees "at least once" **[G]**. Values under 10s may never schedule, because the controller checks every 10s (`cron-jobs.md:224-230`).
- If more than 100 schedules are missed, the controller does not start the Job. When `startingDeadlineSeconds` is set, missed runs are counted only within that window. A run skipped under `Forbid` counts as missed (`cron-jobs.md:233-244`).
- `concurrencyPolicy` options (`cron-jobs.md:128-143`):
  - `Allow` (the default) lets runs overlap.
  - `Forbid` skips a new run while the previous one is still running.
  - `Replace` stops the running Job and starts a new one.
  - The policy applies only to Jobs from the same CronJob.
- **[C]** For multi-hour reports, use `Forbid` with a bounded `startingDeadlineSeconds` of 10s or more.
- **Time zone:** if no time zone is set, the schedule uses the kube-controller-manager's local time zone. Set `.spec.timeZone`, for example `Etc/UTC` **[C]** (`cron-jobs.md:176-188`). If the time zone name later becomes invalid, the controller stops creating Jobs and emits an `UnknownTimeZone` event (`reference/kubernetes-api/workload-resources/cron-job-v1.md:57-90`).

### 2. How do the Job limits interact, and which one wins?
- **`backoffLimit`** defaults to 6. Retries back off exponentially (10s, 20s, 40s …), capped at six minutes. With `OnFailure`, container restarts also count toward the limit (`concepts/workloads/controllers/job.md:358-382`).
- **`restartPolicy`:** `OnFailure` re-runs the container on the same node. `Never` makes the Job start a new Pod. Even with parallelism=1 and `Never`, "the same program may sometimes be started twice" (`job.md:316-345`).
- **`activeDeadlineSeconds`** covers the whole Job, however many Pods it creates. When it is reached, running Pods are terminated and the Job fails with `DeadlineExceeded`.
- **Which limit wins:** "activeDeadlineSeconds takes precedence over its backoffLimit" **[G]**. Both outcomes are permanent failures that need manual intervention. Put the field on the Job, not only on the Pod template (`job.md:615-658`).
- **`ttlSecondsAfterFinished`** only applies after the Job is Complete or Failed. It deletes the Job and its Pods (cascading delete), so failure logs disappear with them. If it is unset, the TTL controller never deletes the Job (`job.md:737-793`; `reference/kubernetes-api/workload-resources/job-v1.md:101-107`).
- **[C]** Use `Never` for debuggability (`job.md:376-382`), and set the TTL long enough to collect logs first.

### 3. How do we keep batch Pods on batch nodes, and other Pods off them?
- **Taints alone are not enough.** A toleration lets Pods onto tainted nodes "as well as any other nodes." To confine batch Pods to batch nodes, also label those nodes and give batch Pods a required node affinity. The docs suggest an admission controller to inject both (`concepts/scheduling-eviction/taint-and-toleration.md:176-191`).
- Required node affinity blocks scheduling unless the rule matches. Because it is `IgnoredDuringExecution`, changing labels later does not evict running Pods (`concepts/scheduling-eviction/assign-pod-node.md:103-157`).
- **NoSchedule vs NoExecute:**
  - `NoSchedule` blocks new Pods that don't tolerate the taint, but does not evict running ones.
  - `NoExecute` also evicts running Pods that don't tolerate it, or evicts them after `tolerationSeconds` if they tolerate it with a time limit (`taint-and-toleration.md:101-125`, `152-174`).
- **[C]** Use `NoSchedule` for steady state. Use `NoExecute` only if you deliberately want to clear existing Pods off the nodes.
- **[N]** The docs do not cover DaemonSets or other system Pods that tolerate taints broadly. Check what already tolerates the batch-node taint.

### 4. How do priority and preemption make batch Pods yield?
- A PriorityClass is cluster-scoped. User-defined values go up to 1,000,000,000. Without a `globalDefault`, Pods that name no class get priority 0. Adding a default class does not change Pods that already exist (`concepts/scheduling-eviction/pod-priority-preemption.md:51-101`).
- **[C]** Give interactive services a higher class and batch a lower one.
- `preemptionPolicy: Never` puts Pods ahead in the scheduling queue, but they cannot preempt others, and they can still be preempted themselves. The default is `PreemptLowerPriority` (`pod-priority-preemption.md:103-147`). Batch could use `Never` so it never evicts anything.
- Preemption victims get their full graceful termination period. This delays the pending Pod, and the preemptor may end up on a different node (`pod-priority-preemption.md:196-228`).
- **PodDisruptionBudgets:** support during preemption is "best effort." If no victims can be found without violating a PDB, preemption happens anyway (`pod-priority-preemption.md:230-238`).
- Preemption does not consider QoS class (`pod-priority-preemption.md:343-353`).

### 5. What does a CPU/memory ResourceQuota require from Pods?
- Every new Pod must specify requests or limits for each quota-controlled resource, or it may be rejected. Use a LimitRange to set defaults **[P]** (`concepts/policy/resource-quotas.md:38-46`, `48-63`).
- A request that would exceed the quota fails with `403 FORBIDDEN` (`resource-quotas.md:33-37`).
- **Already-running Pods:** "Neither contention nor changes to quota will affect already created resources." Contention between namespaces is first-come-first-served (`resource-quotas.md:73-77`).
- Quotas can be scoped. The `Terminating` scope matches Pods with `activeDeadlineSeconds` ≥ 0, and the `PriorityClass` scope matches Pods using a given class. This allows separate batch quotas (`resource-quotas.md:215-279`).
- **Consequence (inference):** when a Job's Pods are rejected for quota, the Job simply makes no progress until quota frees up. The cited docs do not describe this behaviour.

### 6. Who sees ConfigMap edits, and when?
- **Mounted volumes:** they update "eventually." The delay is the kubelet sync period plus cache propagation delay, which depends on the cache type: watch (the default), TTL, or direct (`concepts/configuration/configmap.md:191-209`). With the TTL cache that is up to about 1 minute + 1 minute (`tasks/configure-pod-container/configure-pod-configmap.md:743-761`).
- **subPath mounts:** never receive updates.
- **Environment variables:** only change after the Pod restarts (`configmap.md:205-209`).
- **Immutable ConfigMaps:** the setting cannot be reverted. To change content you delete and recreate the ConfigMap, then recreate Pods (`configmap.md:299-328`).
- **Risk for multi-hour Jobs:** operators editing mid-run can leave a long Pod with mixed or stale config.
- **[C]** Recommendation: use versioned, immutable ConfigMaps referenced per CronJob revision.

### 7. Which Pods does the kubelet evict under memory pressure?
- Eviction order:
  1. Pods whose usage exceeds their requests, ranked by Priority and then by how far usage exceeds the request.
  2. Guaranteed Pods, and Burstable Pods under their requests, last, by Priority.
- Source: `concepts/scheduling-eviction/node-pressure-eviction.md:318-362`. Pods under their requests are not evicted even if their priority is low (`pod-priority-preemption.md:355-369`).
- **Node-pressure eviction ignores both PDBs and `terminationGracePeriodSeconds`.**
  - Soft thresholds use `eviction-max-pod-grace-period`.
  - Hard thresholds use a 0s grace period (`node-pressure-eviction.md:27-36`).
  - Evicted Pods are marked `Failed`, which presumably counts against `backoffLimit` (inference; see `job.md:367-371`).

### 8. What does the restricted Pod Security Standard require?
- Restricted includes all of Baseline, plus:
  - Only configMap, csi, downwardAPI, emptyDir, ephemeral, PVC, projected, or secret volumes.
  - `allowPrivilegeEscalation: false`.
  - `runAsNonRoot: true`, and `runAsUser` must not be 0.
  - Seccomp set to an allowed profile; `Unconfined` or no profile is rejected.
  - Drop `ALL` capabilities, adding back only `NET_BIND_SERVICE`.
  - Source: `concepts/security/pod-security-standards.md:313-456`.
- **The three modes:**
  - **enforce** prohibits creating non-compliant Pods (`reference/labels-annotations-taints/_index.md:2369-2383`).
  - **audit** allows them but records the violation (`_index.md:2401-2416`).
  - **warn** allows them but returns a warning, including on objects with Pod templates such as Jobs (`_index.md:2434-2451`).
- Rollout: dry-run the enforce label, then soak in audit (`tasks/configure-pod-container/migrate-from-psp.md:247-272`).
- **[N]/inference:** enforce checks Pods, so a non-compliant CronJob would be accepted (with a warning), and its Pods would then be rejected at run time.
- The PSA concept page (`concepts/security/pod-security-admission.md`) is not in the indexed docs. Exemptions are shown only in a tutorial (`tutorials/security/cluster-level-pss.md:159-215`).

### 9. How do Pods avoid holding API credentials they don't need?
- Set `automountServiceAccountToken: false` on the ServiceAccount, on the Pod, or both. If both are set, the Pod spec wins (`tasks/configure-pod-container/configure-service-account.md:67-100`).
- The ServiceAccount admission controller adds the token volume unless one of these fields is `false`. It also defaults `serviceAccountName` to `default` (`reference/access-authn-authz/service-accounts-admin.md:396-421`).
- Because the Pod setting overrides the ServiceAccount, a workload can opt back in (`concepts/security/rbac-good-practices.md:62-75`).
- **[C]** Set it to `false` on each namespace's `default` ServiceAccount, and give dedicated ServiceAccounts with minimal RBAC only to Jobs that need the API. Use bound, time-limited tokens where they are needed (`concepts/security/security-checklist.md:245-275`).

### 10. Prioritized rollout and validation checklist
1. **Security baseline:** label namespaces with restricted in audit+warn mode, server-side dry-run enforce, fix Job templates, then enforce. Turn off token automount on the default ServiceAccount.
2. **Quota readiness:** add a LimitRange with defaults before the ResourceQuota. Consider scoped quotas per PriorityClass.
3. **Placement:** add the `NoSchedule` taint, node label, toleration and required affinity, injected by admission.
4. **Priority:** create a high class for interactive services and a low class for batch (optionally `Never`). Keep batch `terminationGracePeriodSeconds` short.
5. **CronJob/Job settings:** `timeZone`, `concurrencyPolicy: Forbid`, `startingDeadlineSeconds` ≥ 10, `restartPolicy: Never`, explicit `backoffLimit`, Job-level `activeDeadlineSeconds` longer than the worst-case runtime, and a TTL longer than the time needed to collect logs.
6. **Config:** versioned immutable ConfigMaps mounted as volumes, with no subPath and no env vars for settings that change.
7. **Application idempotency and checkpointing.**

**Limits that still need validation, because these docs do not guarantee them:**
- **Exactly-once execution.** Neither CronJob nor Job guarantees it (`cron-jobs.md:211-218`; `job.md:340-342`). Validate that report writes are idempotent.
- **PDB protection.** It is best effort in preemption and ignored by node-pressure eviction (`pod-priority-preemption.md:230-238`; `node-pressure-eviction.md:31-36`).
- **ConfigMap propagation timing.** It depends on the kubelet sync period and cache settings, so measure it on your cluster (`configmap.md:191-204`).
- **Cluster prerequisites.** That the PodSecurity and ServiceAccount admission plugins are active, and that the node and controller-manager time-zone databases are present. The docs only say these are "on most distributions" or "by default" (`service-accounts-admin.md:400-402`; `cron-job-v1.md:88`).
- **Combined effects at the deadline.** How preemption and node-pressure failures add up against `backoffLimit` and `activeDeadlineSeconds` for multi-hour runs needs a chaos test.
- **Quota contention.** It is first-come-first-served across namespaces, and capacity is not reserved for interactive services (`resource-quotas.md:73-77`).