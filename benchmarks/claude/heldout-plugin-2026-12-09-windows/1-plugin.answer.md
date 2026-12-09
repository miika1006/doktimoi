# Decision memo: shared-cluster batch platform (Kubernetes v1.32)

**Bottom line:** The design can work, but several of its goals depend on configuration that has to be tested. The documents do not guarantee them. In particular, the CronJob scheduler only approximates "one Job per schedule". Pod Disruption Budgets (PDBs) are best effort during preemption and ignored during node-pressure eviction. The admission rules for quota, Pod Security and token handling apply only to Pods created after the rules are in place.

---

### 1. Does a CronJob create exactly one Job per schedule?
**Not guaranteed.** A CronJob creates a Job "approximately once per execution time". In some cases two Jobs or no Job may be created, so Jobs "should be _idempotent_" (`concepts/workloads/controllers/cron-jobs.md:211-218`).
- **`concurrencyPolicy`:**
  - `Allow` is the default.
  - `Forbid` skips a new run while the previous run is still going. When the previous run finishes, `startingDeadlineSeconds` "may result in a new Job run".
  - `Replace` replaces the running Job.
  - The policy applies only within one CronJob (`cron-jobs.md:128-143`).
- **Missed schedules:**
  - If more than 100 schedules are missed, no Job starts. The count runs from the last scheduled time, or only over the `startingDeadlineSeconds` window when that field is set.
  - A deadline under 10 s may prevent scheduling, because the controller checks every 10 s.
  - Under `Forbid`, a skipped run counts as missed.
  - With the deadline unset and `Allow`, Jobs "will always run at least once" (`cron-jobs.md:226-244`).
- **Time zone:** Without `.spec.timeZone`, the schedule uses the local time zone of kube-controller-manager. `CRON_TZ`/`TZ` inside the schedule is rejected from 1.29 onward (`cron-jobs.md:176-201`). The `cronjob-scheduled-timestamp` annotation records the intended time (`cron-jobs.md:220-222`; `reference/labels-annotations-taints/_index.md:1484-1495`).
- **Decision:** Use `Forbid`, a finite deadline of at least 10 s, an explicit `timeZone`, and an idempotent report.

### 2. Job failure and runtime limits
- **`backoffLimit`** defaults to 6. Retries back off exponentially (10 s, 20 s, 40 s…), capped at six minutes. What counts as a retry depends on `restartPolicy`: with `Never`, failed Pods count; with `OnFailure`, container restarts count (`concepts/workloads/controllers/job.md:358-382`).
- **`activeDeadlineSeconds`** caps the Job's total duration across all Pods. When it is reached, running Pods are terminated with `reason: DeadlineExceeded`. **The deadline takes precedence over `backoffLimit`** (`job.md:627-636`).
  - The Pod template has its own field with the same name, so set it at the right level (`job.md:654-656`).
  - Both limits cause permanent failure. There is no automatic Job restart (`job.md:658-663`).
- **`ttlSecondsAfterFinished`** only makes a finished Job (Complete or Failed) eligible for cascading deletion. If it is unset, nothing is deleted (`job.md:737-781`; `reference/kubernetes-api/workload-resources/job-v1.md:101-103`). It does not limit runtime.
- **Decision:** For jobs that run for hours, use `restartPolicy: Never` so failed Pods keep their logs (`job.md:377-382`). Size the deadline above the longest legitimate run. Set the TTL long enough to collect logs first.

### 3. Dedicated batch nodes
- **Taints repel; affinity attracts.** A toleration only *allows* a Pod onto tainted nodes; it can still schedule anywhere else. Dedicating the nodes requires both a taint and a matching label with required node affinity (`concepts/scheduling-eviction/taint-and-toleration.md:176-191`).
- `requiredDuringScheduling…` is a hard rule. Label changes after scheduling are ignored (`concepts/scheduling-eviction/assign-pod-node.md:103-119`).
- **`NoSchedule` vs `NoExecute`:** `NoSchedule` does not evict Pods already running on the node. `NoExecute` evicts Pods that don't tolerate it, immediately or after `tolerationSeconds` (`taint-and-toleration.md:101-111, 157-174`).
- **Decision:** Taint batch nodes `dedicated=batch:NoSchedule` and label them. Give batch Pods both the toleration and the required affinity. The docs suggest an admission controller to inject these settings. Avoid `NoExecute` unless immediate eviction of hours-long work is acceptable.

### 4. Priority and preemption
- A PriorityClass is cluster-scoped, with a value up to 1e9. Only one class can be `globalDefault`. If no default exists, Pods without a class get priority 0 (`concepts/scheduling-eviction/pod-priority-preemption.md:51-76`).
- `preemptionPolicy: Never` puts a Pod ahead in the queue without letting it preempt, and the Pod can still be preempted itself (`pod-priority-preemption.md:103-128`).
- Victims receive their graceful termination period, which delays the preemptor (`pod-priority-preemption.md:218-228`).
- **PDBs are "supported, but not guaranteed"**. If needed, preemption goes ahead and violates them (`pod-priority-preemption.md:230-238`).
- The scheduler ignores QoS when choosing victims (`pod-priority-preemption.md:343-353`).
- **Decision:**
  - Give interactive services a higher class.
  - Give batch a low class, possibly `preemptionPolicy: Never`.
  - Keep batch grace periods short.
  - Do not rely on PDBs to protect batch Pods.

Caveat: if batch nodes are tainted, interactive Pods without the toleration cannot preempt *on those nodes*. Batch yields only where both kinds of workload can schedule. This is an inference from items 3 and 4, not a documented statement.

### 5. ResourceQuota
- A CPU or memory quota requires every new Pod to set requests or limits for that resource. Otherwise admission may reject it. A `requests.*` quota requires explicit requests, and a `limits.*` quota requires explicit limits. A LimitRange can supply defaults (`concepts/policy/resource-quotas.md:39-56, 462-469`).
- A Pod that would exceed the quota fails with `403 FORBIDDEN` (`resource-quotas.md:36-37`). Only Pods in a non-terminal state count (`resource-quotas.md:89-105`).
- **Quota changes do not affect resources that already exist** (`resource-quotas.md:74-77`).
- If the quotas add up to more than cluster capacity, contention is resolved first come, first served (`resource-quotas.md:74-76`). A quota is therefore not a capacity guarantee.

### 6. ConfigMap edits during the day
- **Mounted volumes** update eventually. The delay is the kubelet sync period plus cache propagation, which depends on the change-detection strategy (`concepts/configuration/configmap.md:191-204`). With the TTL cache the default is up to about 1 min + 1 min (`tasks/configure-pod-container/configure-pod-configmap.md:743-755`).
- **`subPath` mounts never update** (`configmap.md:207-209`; `concepts/storage/volumes.md:205-206`).
- **Environment variables** are not updated and require a Pod restart (`configmap.md:205`).
- **Immutable ConfigMaps** cannot be changed or reverted. You can only delete and recreate them, and the Pods should be recreated too (`configmap.md:299-328`).
- **Decision:** A mid-run edit can reach a running Job partway through. Freeze the settings at Job start by reading them once. Alternatively, use versioned immutable ConfigMaps referenced from the CronJob template.

### 7. Node memory pressure
- **Eviction order:**
  1. Pods whose usage exceeds their requests, ranked by priority and then by how far usage exceeds requests.
  2. Guaranteed Pods, and Burstable Pods under their requests, are evicted last, by priority.
  
  Source: `concepts/scheduling-eviction/node-pressure-eviction.md:318-336`. A low-priority Pod that stays within its requests is not evicted ahead of a higher-priority Pod that is over its requests (`pod-priority-preemption.md:355-369`).
- **The kubelet does not respect PDBs or `terminationGracePeriodSeconds`.** Soft thresholds use `eviction-max-pod-grace-period`. Hard thresholds use a 0 s grace period (`node-pressure-eviction.md:28-36`).
- **Decision:** Set batch memory requests close to real usage.

### 8. Restricted Pod Security Standard
- **Restricted includes all of Baseline, plus** (`concepts/security/pod-security-standards.md:313-456`):
  - Only the allowed volume types: configMap, csi, downwardAPI, emptyDir, ephemeral, PVC, projected, secret.
  - `allowPrivilegeEscalation: false`.
  - `runAsNonRoot: true`, and `runAsUser` not set to 0.
  - Seccomp profile `RuntimeDefault` or `Localhost`. Leaving it unset is prohibited.
  - Capabilities drop `ALL`, adding back only `NET_BIND_SERVICE`.
- **Modes:**
  - `enforce` prohibits creating non-compliant Pods (`reference/labels-annotations-taints/_index.md:2369-2382`).
  - `audit` records violations in audit logs but allows the Pods.
  - `warn` returns a warning to the user immediately.
  
  Source for `audit` and `warn`: `tasks/configure-pod-container/migrate-from-psp.md:261-268`.
- A server-side dry-run of the label warns about existing Pods that don't comply (`migrate-from-psp.md:254-259`).
- **Gap:** `concepts/security/pod-security-admission.md` is not in the indexed corpus. Exemptions and the exact behavior for controller-created Pods (CronJob → Job → Pod) are therefore not established here. Expect rejected Pods to appear as Job or controller creation failures, not as errors when the CronJob is applied. This is an inference.

### 9. API credentials
- Set `automountServiceAccountToken: false` on the ServiceAccount or on the Pod. If both are set, the Pod's value wins (`tasks/configure-pod-container/configure-service-account.md:67-100`).
- The ServiceAccount admission controller adds the token volume only when neither is set to `false` (`reference/access-authn-authz/service-accounts-admin.md:396-421`).
- **Decision:** Give each team a dedicated batch ServiceAccount with automounting disabled. Enable it per Pod only where the Pod needs the API.

### 10. Rollout and validation checklist
1. **PriorityClasses:** Create interactive (high) and batch (low, consider `preemptionPolicy: Never`) classes. Decide whether to set a `globalDefault`.
2. **Batch nodes:** Taint with `NoSchedule`, label, and inject the toleration and required affinity, preferably by admission.
3. **Pod Security:** Apply restricted labels as `warn` and `audit`, do a dry-run of `enforce`, fix the Pod templates, then switch to `enforce`.
4. **ServiceAccounts:** Create per-team ServiceAccounts with token automounting off.
5. **Quota:** Add a LimitRange with defaults, then the quota. Remember that existing Pods are not affected.
6. **CronJob and Job settings:**
   - CronJob: `timeZone`, `concurrencyPolicy: Forbid`, a deadline of at least 10 s.
   - Job: `restartPolicy: Never`, a tuned `backoffLimit`, an `activeDeadlineSeconds` above the longest run, and `ttlSecondsAfterFinished`.
7. **Configuration:** Use versioned immutable ConfigMaps, or read the settings once at Job start. No `subPath` and no environment variables for settings that must change live.
8. **Report idempotency:** Make the report safe to run twice, and safe if a run is skipped.

**Limits that need application or cluster validation (not guaranteed by these docs):**
- Exactly-once nightly runs, including behavior during controller downtime and around DST in the chosen time zone.
- How fast ConfigMap updates propagate under this cluster's `configMapAndSecretChangeDetectionStrategy` and sync period.
- Whether batch work survives preemption and hard eviction (grace period 0 s, PDBs ignored or best effort). This requires checkpointing, or proof that the Job can be safely retried.
- Whether the sum of team quotas fits real capacity, given first-come-first-served contention.
- How controller-created Pods are rejected under `enforce`, and which exemptions exist. The relevant concept page is not in the corpus.
- Whether interactive Pods can actually preempt batch Pods, given that the taint keeps them off the batch nodes.