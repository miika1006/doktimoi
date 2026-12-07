# Decision memo: shared-cluster batch platform design review (Kubernetes v1.32)

**Bottom line:** The design is workable, but several requirements rest on configuration and testing, not on anything Kubernetes guarantees. Three gaps matter most. CronJobs do not promise exactly one run. Node-pressure eviction ignores PodDisruptionBudgets (PDBs) and grace periods. Preemption honors PDBs only on a best-effort basis.

Labels: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** the docs don't establish it.

---

### 1. CronJob: is there exactly one Job per schedule?
**No.**
- **[G]** A CronJob creates a Job "approximately once per execution time." Two Jobs or none may be created, so Jobs "should be _idempotent_" (`concepts/workloads/controllers/cron-jobs.md:211-218`).
- **[G]** If `startingDeadlineSeconds` is unset or large and `concurrencyPolicy` is `Allow`, each scheduled run happens *at least* once (`cron-jobs.md:224-226`).
- **[C]** `concurrencyPolicy` options (`cron-jobs.md:128-143`):
  - `Allow` (the default) permits overlapping runs.
  - `Forbid` skips a new run while the previous one is still going.
  - `Replace` replaces the running Job with a new one.
  - The policy only applies within a single CronJob.
- **Recommendation:** For multi-hour reports, use `Forbid`. A run skipped under `Forbid` counts as missed (`cron-jobs.md:240`).
- **Missed schedules:**
  - If more than 100 schedules are missed, the controller does not start the Job at all.
  - When `startingDeadlineSeconds` is set, missed runs are counted only within that window.
  - Values under 10 seconds may never schedule, because the controller checks every 10 seconds (`cron-jobs.md:228-244`).
- **Time zone:**
  - **[G]** If `.spec.timeZone` is not set, the schedule follows the kube-controller-manager's local time zone (`cron-jobs.md:176-188`).
  - **[G]** If the time zone name later becomes invalid, the controller stops creating Jobs and records an `UnknownTimeZone` event (`reference/kubernetes-api/workload-resources/cron-job-v1.md:57-90`).
  - **Recommendation:** set `timeZone` explicitly, e.g. `Etc/UTC`.

### 2. Job failure and time limits
- **restartPolicy** **[G]**:
  - Only `Never` or `OnFailure` is allowed (`concepts/workloads/controllers/job.md:209-221`).
  - With `OnFailure`, the container restarts on the same node. With `Never`, a failed Pod is replaced by a new Pod (`job.md:316-330`).
  - Even with parallelism and completions both set to 1, the program "may sometimes be started twice" (`job.md:341-343`).
- **backoffLimit** **[G]**:
  - The default is 6. Retries back off at 10s, 20s, 40s and so on, capped at six minutes.
  - Retries are counted as failed Pods, or, under `OnFailure`, as container restarts (`job.md:358-382`).
- **activeDeadlineSeconds** **[G]**:
  - It covers the whole Job, however many Pods were created.
  - When it is reached, running Pods are terminated and the Job fails with `DeadlineExceeded`.
- **Which limit wins:** `activeDeadlineSeconds` takes precedence over `backoffLimit` (`job.md:626-636`).
- **Two traps:**
  - The Pod template has its own `activeDeadlineSeconds` field, so set the limit at the Job level.
  - Both limits cause a permanent failure that needs manual intervention (`job.md:656-663`).
- **ttlSecondsAfterFinished** **[G]**:
  - It applies only *after* a Job is Complete or Failed, so it never cuts a run short.
  - Deletion cascades to the Job's Pods, which removes failure logs (`job.md:737-777`; `job-v1.md:101-103`).
- **Recommendation:** set the TTL long enough to allow debugging.

### 3. Keeping batch Pods on batch nodes
**Use both mechanisms.**
- A taint plus a toleration *lets* batch Pods onto the batch nodes, but they can still land "on any other nodes."
- To pin batch Pods to the batch nodes, also label those nodes and add required node affinity (`concepts/scheduling-eviction/taint-and-toleration.md:176-191`).
- `requiredDuringSchedulingIgnoredDuringExecution` is a hard rule at scheduling time. If node labels change later, Pods that are already running stay put (`concepts/scheduling-eviction/assign-pod-node.md:103-121`).
- Taint effects (`taint-and-toleration.md:101-150`):
  - `NoSchedule` does not evict Pods that are already running on the node.
  - `NoExecute` evicts Pods that don't tolerate the taint. A Pod that tolerates it stays for its `tolerationSeconds`, or indefinitely if none is set (`taint-and-toleration.md:157-174`).
- **Recommendation:** use `NoExecute` on the batch nodes if non-batch Pods are already running there.
- **[P]** Something has to inject the tolerations and affinity. The docs suggest an admission controller or a mutating webhook (`concepts/security/multi-tenancy.md:298-324`).

### 4. Priority and preemption
- **[C]** Give interactive services a higher-value PriorityClass and batch a lower one.
  - Each PriorityClass has a `value`, and only one class should be `globalDefault` (`reference/kubernetes-api/workload-resources/priority-class-v1.md:29-59`).
  - If no class applies, a Pod's priority is the default, or zero if there is no default (`pod-v1.md:197-207`).
- **[C]** `preemptionPolicy: Never` puts a Pod ahead in the queue without letting it evict others. Such Pods can still be preempted themselves (`pod-priority-preemption.md:103-147`).
  - **Recommendation:** setting `Never` on the batch class keeps batch Pods from preempting anything. Interactive services keep the default `PreemptLowerPriority`.
- **[G]** Preempted Pods get their graceful termination period. This leaves a gap before the pending Pod is scheduled, and the scheduler may place it elsewhere (`pod-priority-preemption.md:196-231`).
  - **Recommendation:** keep the batch grace period short.
- **[G]** PDBs: "Supported, but not guaranteed." If no victim can be chosen without violating a PDB, preemption still happens (`pod-priority-preemption.md:233-242`).
- **Consequence:** Preempted batch Pods fail and are retried. The docs don't say whether those failures count toward `backoffLimit` by default (**[N]**); test this.

### 5. ResourceQuota
- **[G]** When a namespace has a CPU or memory quota, every new Pod must specify requests or limits for that resource, or it may be rejected. A LimitRange can supply defaults (`concepts/policy/resource-quotas.md:39-60`).
- **[G]** A create or update that would exceed the quota fails with `403 FORBIDDEN` (`resource-quotas.md:36-37`).
- **[G]** The quota sums apply to Pods in a non-terminal state (`resource-quotas.md:89-105`).
- **[P]** The ResourceQuota admission controller must be enabled (`reference/access-authn-authz/admission-controllers.md:772-782`).
- **Consequence:** The Job controller keeps trying to create Pods that the quota rejects, so the Job may stall without failing. This is inference, not a documented statement.
- **[N]** The supplied quota docs don't say whether a new quota affects Pods that are already running. An exact search for "already running" or "existing pods" under `concepts/policy` found nothing. Validate it.

### 6. ConfigMap edits
- **Mounted volumes** **[G]** are updated *eventually*. The delay is the kubelet sync period plus cache propagation, by default up to about 1 minute plus 1 minute (`concepts/configuration/configmap.md:191-205`; `tasks/configure-pod-container/configure-pod-configmap.md:743-756`).
- **subPath mounts** **[G]** never receive updates (`configmap.md:207-209`; `concepts/storage/volumes.md:160-212`).
- **Environment variables** **[G]** are not updated and require a Pod restart (`configmap.md:205`).
- **Immutable ConfigMaps** cannot be changed or reverted. You delete and recreate them, and should recreate the Pods that use them (`configmap.md:299-328`).
- **Consequence:** A multi-hour Job may see a daytime edit partway through a run, or a mix of old and new values.
- **Recommendation:** Use immutable, versioned ConfigMaps referenced per run, or read the settings once at startup.

### 7. Node memory-pressure eviction
- **Eviction order** **[G]** (`concepts/scheduling-eviction/node-pressure-eviction.md:318-362`):
  1. First, Pods whose usage exceeds their requests, ordered by priority and then by how far over they are.
  2. Last, Guaranteed Pods and Pods under their requests, ordered by priority.
- **[G]** The kubelet respects neither PDBs nor `terminationGracePeriodSeconds` (`node-pressure-eviction.md:31-36`).
  - Soft eviction thresholds use `eviction-max-pod-grace-period`.
  - Hard eviction thresholds use a 0-second grace period.
- **Recommendation:** Set batch requests close to real usage, ideally with memory limits equal to requests.

### 8. Restricted Pod Security Standard
**What restricted requires from Pods** (`concepts/security/pod-security-standards.md:313-456`). All baseline controls apply, plus:
- Only these volume types: configMap, csi, downwardAPI, emptyDir, ephemeral, PVC, projected and secret.
- `allowPrivilegeEscalation: false`.
- `runAsNonRoot: true`, and `runAsUser` must not be 0.
- A seccomp profile must be set explicitly, and `Unconfined` is not allowed.
- Containers must drop `ALL` capabilities and may add back only `NET_BIND_SERVICE`.

**How the modes differ** (`tasks/configure-pod-container/migrate-from-psp.md:247-272`):
- `enforce` rejects Pods that violate the standard. This is inference, because the dedicated pod-security-admission concept page is not in the corpus.
- `audit` records violations in the audit logs without blocking them.
- `warn` returns warnings to the user immediately.
- A server-side dry-run of the `enforce` label lists Pods already running that would violate it.

**Where to start:** Begin with `audit` and `warn` set to restricted (`tutorials/security/cluster-level-pss.md:159-215`). Plan for a `kube-system` exemption.

**Caveat:** Restricted controls only the fields above. Security contexts still need separate review (`concepts/security/security-checklist.md:128-136`).

### 9. Service account credentials
- **[G]** By default, the ServiceAccount admission controller mounts an API token into every container, using the `default` ServiceAccount unless another is named. It does this unless `automountServiceAccountToken` is false on the ServiceAccount or on the Pod (`reference/access-authn-authz/service-accounts-admin.md:396-421`).
- **[C]** Set `automountServiceAccountToken: false` on the ServiceAccount, or on the Pod. If both are set, the Pod spec takes precedence (`tasks/configure-pod-container/configure-service-account.md:67-100`).
- **Recommendation:** Set it to false on each namespace's `default` ServiceAccount. Workloads that need a token can still opt in at the Pod level (`concepts/security/rbac-good-practices.md:62-75`).

### 10. Prioritized rollout and validation checklist
1. **Security baseline.** Set restricted PSS to `audit` and `warn` in all team namespaces. Run a dry-run of `enforce` and fix the Pod templates. Then switch to `enforce`. Turn off token automount on the `default` ServiceAccounts.
2. **Quotas.** Add a LimitRange with defaults alongside each ResourceQuota. Confirm that Pods without requests get defaults rather than a 403.
3. **Node isolation.** Taint the batch nodes (`NoExecute` if they host non-batch Pods), label them, and inject tolerations and required affinity through admission. Check that no interactive Pod is scheduled onto them.
4. **Priority.** Create interactive and batch PriorityClasses, with `preemptionPolicy: Never` on the batch class. Keep the batch grace period short.
5. **CronJob settings.** Set an explicit `timeZone`, `concurrencyPolicy: Forbid` and a `startingDeadlineSeconds` of at least 10. Make the report idempotent, for example by keying output on the `cronjob-scheduled-timestamp` annotation (`cron-jobs.md:220-222`).
6. **Job limits.** Use `restartPolicy: Never`, a tuned `backoffLimit`, a Job-level `activeDeadlineSeconds` above the worst-case runtime, and a `ttlSecondsAfterFinished` long enough for debugging.
7. **Configuration.** Use immutable, versioned ConfigMaps mounted without subPath.
8. **Validation.** Test with fault injection and alert on failed Jobs.

**Limits that still need application or cluster validation:**
- **(a) Duplicate or skipped runs.** CronJob runs are approximate, and a Job may start the same program twice. Idempotency has to be proven in the application.
- **(b) Preemption against PDBs.** PDBs are best effort during preemption. Check interactive service-level objectives under contention.
- **(c) Memory pressure.** The kubelet ignores PDBs and the grace period, and hard thresholds kill Pods immediately. Validate the kubelet threshold configuration and batch checkpointing.
- **(d) Quota on running Pods.** The docs don't say how a new quota affects Pods already running. Test it.
- **(e) Retry counting.** The docs don't say whether preempted or evicted Pods count toward `backoffLimit`. Test it, or define a `podFailurePolicy`.
- **(f) Config propagation timing.** The ConfigMap delay depends on the kubelet's `configMapAndSecretChangeDetectionStrategy`.
- **(g) Admission defaults.** Toleration and affinity injection depends on admission webhooks, whose failure behavior defaults to `Fail` (`concepts/cluster-administration/admission-webhooks-good-practices.md:395-415`).