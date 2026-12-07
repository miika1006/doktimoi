# Decision memo: shared-cluster batch platform (Kubernetes v1.32 docs)

**Verdict:** The design can work, but several of its core assumptions are not guarantees. A CronJob does not promise exactly one run. Node-pressure eviction ignores PDBs and grace periods. During preemption, PDBs are honored only on a best-effort basis. A ConfigMap edit made during the day reaches Pods late, in part, or not at all. In the citations below, **[G]** marks a documented guarantee, **[C]** a configuration choice, **[P]** a prerequisite, and **[N]** something the docs do not establish. All paths are relative to `docs/`.

---

### 1. Exactly one Job per schedule?
**No [G].** A CronJob creates a Job "approximately once" per schedule. Sometimes it creates two Jobs and sometimes none, so Jobs "should be _idempotent_". If `startingDeadlineSeconds` is unset or large and the policy is `Allow`, each Job "will always run at least once" (`concepts/workloads/controllers/cron-jobs.md:211-227`). v1.32 adds the annotation `batch.kubernetes.io/cronjob-scheduled-timestamp`, which the application can use to detect duplicate runs (same range).

- **concurrencyPolicy [C]:**
  - `Allow` is the default and lets runs overlap.
  - `Forbid` skips the new run if the previous one is still going.
  - `Replace` replaces the running Job.
  - The policy only applies to Jobs from the same CronJob (`cron-jobs.md:128-143`).
  - For multi-hour reports, choose `Forbid`. Note that a skipped run under `Forbid` counts as "missed" (`cron-jobs.md:239`).
- **startingDeadlineSeconds [C]:** a run that misses this deadline is skipped and treated as failed. Without it there is no deadline (`cron-jobs.md:107-126`). Do not set it below 10 s, because the controller only checks every 10 s. If more than 100 schedules are missed, the CronJob does not start the Job at all (`cron-jobs.md:228-245`).
- **Time zone [C]:** without `.spec.timeZone`, the schedule uses the kube-controller-manager's local time zone. Set the zone explicitly, for example `Etc/UTC` (`cron-jobs.md:176-188`). If the zone name later becomes invalid, the controller stops creating Jobs and emits an `UnknownTimeZone` event (`reference/kubernetes-api/workload-resources/cron-job-v1.md:57-90`).

### 2. Job failure and time limits
- **backoffLimit:** defaults to 6. Retries use exponential back-off (10 s, 20 s, 40 s and so on, capped at 6 min). Under `OnFailure`, container restarts inside Pending or Running Pods also count toward the limit (`concepts/workloads/controllers/job.md:358-382`).
- **activeDeadlineSeconds:** covers the whole Job, however many Pods it creates. When it is reached, running Pods are terminated and the Job fails with `DeadlineExceeded`.
- **Which limit wins [G]:** `activeDeadlineSeconds` takes precedence over `backoffLimit`. Both cause permanent failure with no automatic Job restart. Set the deadline on the Job spec, not on the Pod spec, which has a field with the same name (`job.md:615-663`).
- **Recommendation [C]:** use `restartPolicy: Never` so failed Pods stay inspectable. With `OnFailure`, the Pod is terminated when the backoff limit is reached (`job.md:376-382`).
- **ttlSecondsAfterFinished:** applies only after the Job is Complete or Failed. It then deletes the Job and its Pods together, so logs disappear unless shipped elsewhere. If it is unset, the Job is not deleted automatically (`job.md:737-793`; `reference/kubernetes-api/workload-resources/job-v1.md:101-107`).
- **[N]** Whether a preempted or evicted Pod counts toward `backoffLimit` is not covered by the passages I read.

### 3. Keeping batch Pods on batch nodes
- A taint plus a toleration only lets the tolerating Pods onto those nodes. It does not keep them there, because tolerating Pods "will then be allowed to use the tainted (dedicated) nodes as well as any other nodes".
- For real exclusivity [C], also label the nodes and give the batch Pods required node affinity. The docs suggest a custom admission controller to inject both (`concepts/scheduling-eviction/taint-and-toleration.md:176-191`).
- **NoSchedule:** blocks new Pods without a toleration but does not evict Pods already running.
- **NoExecute:** also evicts non-tolerating Pods immediately. `tolerationSeconds` limits how long a tolerating Pod can stay (`taint-and-toleration.md:96-125, 157-174`).
- **Recommendation:** use NoSchedule for steady state. Add NoExecute only when draining non-batch Pods that already landed on the nodes.

### 4. Priority and preemption
- **PriorityClass:** a cluster-scoped object. A higher value means higher priority, and the maximum user value is 1 billion. Only one class may be `globalDefault`; without one, Pods with no class get priority 0. Adding a class does not change Pods that already exist (`concepts/scheduling-eviction/pod-priority-preemption.md:51-101`).
- **Setup [C]:** give interactive services a higher class and batch a lower one.
- **preemptionPolicy:** defaults to `PreemptLowerPriority`. A class with `Never` queues ahead of lower-priority Pods but never preempts, and its Pods can still be preempted themselves (`pod-priority-preemption.md:103-147`). That fits batch, which should wait rather than displace others.
- **Victims:** preempted Pods get their graceful termination period, so the preemptor waits until they exit (`pod-priority-preemption.md:214-228`). Multi-hour Pods with long grace periods will delay interactive scale-up.
- **PDBs [G]:** PDBs are honored on a best-effort basis only. If no victims can be found without violating a PDB, preemption still happens (`pod-priority-preemption.md:230-238`).
- **QoS:** preemption ignores QoS (`pod-priority-preemption.md:343-353`).

### 5. ResourceQuota
- **Requirement [P]:** with a CPU or memory quota, every new Pod must set requests or limits for that resource or it may be rejected. A LimitRange can supply defaults (`concepts/policy/resource-quotas.md:38-61`).
- **Over quota:** a request that violates the quota fails with HTTP **403 FORBIDDEN** (`resource-quotas.md:35-36`). For a Job, this means the controller cannot create Pods.
- **[N]** How a Job reports a quota-rejected Pod creation is not documented in the passages I read. Validate it.
- **Existing Pods [G]:** "Neither contention nor changes to quota will affect already created resources." When the sum of quotas exceeds cluster capacity, contention is first-come-first-served (`resource-quotas.md:74-77`).
- Quotas can also be scoped per PriorityClass (`resource-quotas.md:281-298`).

### 6. ConfigMap edits
- **Mounted volume:** changes arrive "eventually". The delay can be as long as the kubelet sync period plus the cache propagation delay (`concepts/configuration/configmap.md:191-205`), about 1 min + 1 min with the defaults (`tasks/configure-pod-container/configure-pod-configmap.md:743-755`).
- **subPath mounts:** receive no updates (`configmap.md:207-209`; `concepts/storage/volumes.md:205-206`).
- **Environment variables:** not updated; a Pod restart is required (`configmap.md:205`).
- **Immutable ConfigMaps:** cannot be changed or reverted, only deleted and recreated. Pods should then be recreated (`configmap.md:299-328`).
- **Effect on batch:** a multi-hour Job can see mid-run changes. Different Pods, or different files in one Pod, may see different versions.
- **Recommendation [C]:** use immutable, versioned ConfigMaps referenced from the Job template, so each run is pinned to one version. **[N]** The docs give no atomicity guarantee across keys.

### 7. Node memory pressure
- **Eviction order:** the kubelet first evicts BestEffort or Burstable Pods whose usage exceeds requests, ordered by priority and then by how far they exceed. Guaranteed Pods, and Burstable Pods under their requests, go last, by priority (`concepts/scheduling-eviction/node-pressure-eviction.md:318-343`; `pod-priority-preemption.md:355-369`).
- **PDBs and grace periods [G]:** node-pressure eviction does **not** respect PDBs or `terminationGracePeriodSeconds`. Soft thresholds use `eviction-max-pod-grace-period`; hard thresholds use 0 s (`node-pressure-eviction.md:22-36`).
- **Implication:** give batch Pods memory requests equal to their expected usage, and make the work checkpointable.

### 8. Restricted Pod Security Standard
- **Requirements:** Restricted includes everything in Baseline. It only allows configMap, csi, downwardAPI, emptyDir, ephemeral, PVC, projected and secret volumes (`concepts/security/pod-security-standards.md:313-342`). Containers must set:
  - `allowPrivilegeEscalation=false`
  - `capabilities.drop=["ALL"]`
  - `runAsNonRoot=true`
  - `seccompProfile` of `RuntimeDefault` or `Localhost`

  (`tutorials/security/cluster-level-pss.md:283-307`)
- **Modes:**
  - `enforce` rejects violating Pods.
  - `audit` records violations in audit logs but does not forbid them.
  - `warn` returns the warning to the user immediately (`tasks/configure-pod-container/migrate-from-psp.md:247-272`).
  - A server dry-run of the enforce label reports existing Pods that would violate the level (same range).
- **Defaults [C]:** cluster-wide defaults for unlabeled namespaces and exemptions can be set in the admission configuration (`cluster-level-pss.md:159-215`; `migrate-from-psp.md:311-320`).
- **[N]** The concept page `concepts/security/pod-security-admission.md` did not come up in my searches, so I could not confirm the exact rule for whether a Job or CronJob itself is rejected or only its Pods. If only the Pods are rejected, violations appear as Pods that silently fail to be created.

### 9. API credentials
- **Opting out:** set `automountServiceAccountToken: false` on the ServiceAccount or on the Pod. The Pod setting takes precedence (`tasks/configure-pod-container/configure-service-account.md:67-100`).
- **Default behavior:** unless either setting is false, the ServiceAccount admission controller adds a token volume at `/var/run/secrets/kubernetes.io/serviceaccount` (`reference/access-authn-authz/service-accounts-admin.md:396-421`).
- **Recommendation [C]:** create one ServiceAccount per team with automounting turned off. Enable it only per Pod where the API is needed, and grant RBAC to match.
- Restricted PSS does not by itself remove the token, because projected volumes are allowed (inference from `pod-security-standards.md:313-342`).

### 10. Prioritized rollout and validation checklist
1. Label namespaces with `audit`/`warn=restricted` and run a server dry-run of `enforce`. Fix workloads, then enforce. Set cluster defaults so new namespaces are covered (Q8).
2. Create ServiceAccounts with `automountServiceAccountToken: false` (Q9).
3. Create PriorityClasses: interactive high; batch low with `preemptionPolicy: Never` (Q4).
4. Taint batch nodes `NoSchedule`, label them, and inject the toleration plus required affinity through admission (Q3).
5. Add a LimitRange and ResourceQuota per namespace, and plan for 403 rejections (Q5).
6. In the CronJob, set `timeZone`, `concurrencyPolicy: Forbid` and a reasonable `startingDeadlineSeconds` (≥10 s). Make jobs idempotent and deduplicate on the scheduled-timestamp annotation (Q1).
7. In the Job, set `restartPolicy: Never`, `backoffLimit`, `activeDeadlineSeconds` (which wins) and `ttlSecondsAfterFinished`, and ship logs elsewhere first (Q2).
8. Move to immutable, versioned ConfigMaps with no subPath mounts (Q6).
9. Set memory requests to realistic usage and add checkpointing (Q7).

**Limits that still need application or cluster validation (not guaranteed here):**
- **Duplicate or missed CronJob runs:** these happen anyway, so the report itself must tolerate them (Q1).
- **PDBs during preemption:** best-effort only; the interactive services' own PDBs can be violated by preemption (Q4).
- **Node-pressure eviction:** ignores PDBs and grace periods, and hard thresholds kill immediately. Measure real memory use against requests (Q7).
- **ConfigMap propagation delay:** depends on the kubelet's cache strategy and sync period, which are cluster settings (Q6).
- **Grace periods of preemption victims:** long grace periods on multi-hour batch Pods slow interactive scale-up. Tune and test them (Q4).
- **Quota contention:** first-come-first-served when the sum of quotas exceeds capacity; Job behavior under 403 rejections is not documented here (Q5).
- **PSS controller behavior:** whether Job and CronJob controller objects are rejected or warned was not confirmed from the local docs (Q8).