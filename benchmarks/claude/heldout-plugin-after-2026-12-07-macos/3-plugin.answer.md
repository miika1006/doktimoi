# Decision memo: shared-cluster batch platform (Kubernetes v1.32 docs review)

**Bottom line:** The design can work, but several of its key properties are only "best effort" or "approximate" in the docs. Nightly reports must be idempotent. Long Jobs need deadlines set on purpose. PodDisruptionBudgets (PDBs) can't be relied on to protect batch Pods. Live ConfigMap edits will not reach running Jobs in a consistent way.

Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs. Paths are relative to `docs/`.

---

### 1. CronJob: exactly one Job per schedule?
**No [G].** A CronJob creates a Job "approximately once per execution time". In some cases two Jobs, or none, may be created, so Jobs "should be _idempotent_" (`concepts/workloads/controllers/cron-jobs.md:211-218`). Jobs "always run at least once" only when `startingDeadlineSeconds` is large or unset **and** `concurrencyPolicy: Allow` (`:223-225`).

- **concurrencyPolicy [C]:**
  - `Allow` (the default) permits overlapping runs.
  - `Forbid` skips a new run while the previous one is still running.
  - `Replace` replaces the running Job with a new one.
  - The policy only applies to Jobs from the same CronJob (`:128-143`).
  - For multi-hour reports, `Forbid` is the safer choice. `Replace` would kill a report that is still running.
- **startingDeadlineSeconds [C]:** After the deadline passes, the run is skipped and treated as failed. When unset, there is no deadline (`:107-126`). Values under 10s may never schedule, because the controller checks every 10s (`:227-229`).
- **Missed schedules [G]:**
  - If more than 100 schedules are missed, the controller does not start the Job.
  - When a deadline is set, missed runs are counted only within that deadline window.
  - Under `Forbid`, a run skipped because the previous one is still running counts as missed (`:231-244`).
  - Runs that fall while the CronJob is suspended also count as missed. On unsuspend without a deadline, they are scheduled immediately (`:145-160`).
- **Time zone [C]:**
  - Without `.spec.timeZone`, the schedule follows the kube-controller-manager's local time zone (`:176-188`).
  - If the time-zone name becomes invalid, the controller stops creating Jobs and emits an `UnknownTimeZone` event (`reference/kubernetes-api/workload-resources/cron-job-v1.md:57-90`).
  - Set `timeZone` explicitly.

### 2. Job failure and time limits
- **restartPolicy [P]:** Must be `Never` or `OnFailure` (`concepts/workloads/controllers/job.md:209-221`).
  - With `OnFailure`, the container is re-run in the same Pod.
  - With `Never`, the Job controller creates a new Pod. Even with parallelism=1, the program "may sometimes be started twice" (`:316-345`).
- **backoffLimit [G]:**
  - Default is 6, with exponential back-off of 10s, 20s, 40s… capped at 6 min.
  - Failed Pods are counted. Under `OnFailure`, container restarts are also counted.
  - When the limit is reached, the Job fails. Under `OnFailure`, the Pod is terminated, which makes debugging harder (`:358-382`).
- **activeDeadlineSeconds [G]:**
  - Applies to the whole Job, regardless of how many Pods it creates. On expiry, running Pods are terminated and the Job is marked `Failed`/`DeadlineExceeded`.
  - **It takes precedence over backoffLimit**: no new retries start once the deadline is reached (`:615-658`). Whichever limit is hit first ends the Job, and the deadline wins even when retries remain.
  - Set this field at the Job level, not on the Pod template (`:657-658`).
- **ttlSecondsAfterFinished [C]:** Deletes the finished Job (Complete or Failed), cascading to its Pods. When unset, the Job is not cleaned up this way (`:737-793`). The CronJob history limits (defaults 3 successful / 1 failed, `cron-jobs.md:162-174`) also prune Jobs.
  - **[N]:** A very short TTL deletes failed Pods, and their logs, soon after the failure. The docs do not describe how TTL and the history limits interact.

### 3. Keeping batch Pods on batch nodes
Taints only *repel*. A toleration lets a Pod onto tainted nodes "as well as any other nodes". To get exclusive placement, combine both:
- a taint on the batch nodes, plus a matching toleration on batch Pods, which keeps other Pods off;
- a node label, plus required node affinity on batch Pods, which keeps them on the batch nodes (`concepts/scheduling-eviction/taint-and-toleration.md:176-191`).

Required affinity is only checked at scheduling time. If the node's labels change later, the system "may or may not" evict the Pod (`reference/kubernetes-api/workload-resources/pod-v1.md:1850-1853`).

Taint effects [G] (`taint-and-toleration.md:101-150`, `:157-174`):
- `NoSchedule` blocks new Pods without a matching toleration but leaves running Pods alone.
- `NoExecute` also evicts running Pods that don't tolerate the taint, after `tolerationSeconds` if one is set.

Use `NoSchedule` for steady state. Use `NoExecute` only for deliberate draining, since it would evict multi-hour reports.

Who adds the tolerations and affinity is a **[P]**: the docs suggest a custom admission controller (`:182-191`).

### 4. Priority and preemption
- **PriorityClass [C]:** A cluster-scoped object with a value of at most 1 billion. Without a `globalDefault`, Pods with no class get priority 0 (`concepts/scheduling-eviction/pod-priority-preemption.md:51-101`). Adding a new default does not change Pods that already exist (`:79-86`).
  - Recommendation: give batch a low class and interactive services a higher one.
- **preemptionPolicy [C]:** `Never` puts a Pod ahead in the scheduling queue but prevents it from preempting others. Such Pods can still be preempted themselves. The default is `PreemptLowerPriority` (`:103-134`). Use `Never` on batch so batch Pods never evict anything.
- **Graceful termination [G]:** Victims get their full grace period, which delays when the preemptor can schedule. The docs suggest small grace periods for low-priority Pods (`:217-230`). The scheduler may also place the preemptor on a different node (`:196-213`).
- **PDBs [G]:** "Supported, but not guaranteed". It is best effort, and preemption proceeds even if a PDB is violated (`:232-241`).

**[N]:** Whether an interrupted report can resume is up to the application. A preempted Pod counts as a failure toward the Job's limits unless a Pod failure policy says otherwise (`job.md:339-341`). The exact counting is not checked here.

### 5. ResourceQuota
- **[G]** With `requests.cpu`/`requests.memory` quotas, every incoming container must declare those requests. With `limits.*` quotas, it must declare limits (`concepts/policy/resource-quotas.md:462-469`, `:39-60`). A LimitRange can supply defaults.
- **[G]** A request that would exceed the quota fails with `403 FORBIDDEN` (`:36-37`). For a Job, Pod creation is rejected rather than queued.
  - **[N]:** These pages don't describe how the Job controller retries after such a rejection.
- **[G]** "Neither contention nor changes to quota will affect already created resources." Contention between namespaces is first-come-first-served (`:74-77`).
- **[P]** Quotas need the `ResourceQuota` admission plugin (`:79-88`; `reference/access-authn-authz/admission-controllers.md:772-782`). Usage counts Pods in non-terminal states (`:97-104`).

### 6. ConfigMap edits
- **Mounted volume [G]:** Updated "eventually". The delay is the kubelet sync period plus the cache propagation delay (`concepts/configuration/configmap.md:191-205`). With the TTL cache, that can be about 1 min + 1 min (`tasks/configure-pod-container/configure-pod-configmap.md:743-755`).
- **subPath mount:** Never updated (`configmap.md:207-209`; `concepts/storage/volumes.md:203-207`).
- **Environment variables:** Not updated; the Pod must restart (`configmap.md:205`).
- **Immutable ConfigMap:** Its data can't change and the flag can't be reverted. To change it you delete and recreate it, and recreating the Pods is recommended (`:299-328`).

**Implication:** A multi-hour Job can see settings change partway through a run, and different Pods can see different values. Recommendation: use versioned, immutable ConfigMaps referenced per run.

### 7. Node memory pressure
- **[G]** Eviction order (`concepts/scheduling-eviction/node-pressure-eviction.md:318-362`):
  1. first, Pods whose usage exceeds their requests, ordered by Priority and then by how far they exceed;
  2. last, Pods using less than their requests, ordered by Priority.
- QoS is only an estimate of that order. Guaranteed Pods are evicted only in system-reserve overrun cases.
- A low-priority Pod staying within its requests won't be evicted (`pod-priority-preemption.md:365-369`).
- **[G]** Node-pressure eviction ignores PDBs **and** `terminationGracePeriodSeconds`. Soft thresholds use `eviction-max-pod-grace-period`; hard thresholds use 0s (`node-pressure-eviction.md:32-36`).

Recommendation: set batch requests close to real usage.

### 8. Restricted Pod Security Standard
**Requirements [G]** (`concepts/security/pod-security-standards.md:313-456`, which also includes all Baseline controls):
- volumes only of types configMap, csi, downwardAPI, emptyDir, ephemeral, PVC, projected, or secret;
- `allowPrivilegeEscalation: false`;
- `runAsNonRoot: true`, and no `runAsUser: 0`;
- seccomp set to `RuntimeDefault` or `Localhost`;
- drop `ALL` capabilities, adding back at most `NET_BIND_SERVICE`.

**Modes:**
- `enforce` rejects violating Pods.
- `audit` records violations in audit logs but allows the Pod.
- `warn` returns an immediate warning but allows the Pod.

Source: `tasks/configure-pod-container/migrate-from-psp.md:247-272`; `tutorials/security/cluster-level-pss.md:36-40`. A server dry-run label reports existing Pods that would violate the level (`migrate-from-psp.md:254-260`).

**[N]:** The concept page `concepts/security/pod-security-admission.md` is not in the corpus. That leaves two things unconfirmed: exact mode semantics, and how violations surface on CronJob/Job objects as opposed to Pods.

### 9. API credentials
- **[G]** The ServiceAccount admission controller mounts a token volume unless `automountServiceAccountToken` is `false` on the ServiceAccount or on the Pod (`reference/access-authn-authz/service-accounts-admin.md:396-421`).
- **[C]** You can opt out on the ServiceAccount, on the Pod, or both. When both set it, the Pod spec wins (`tasks/configure-pod-container/configure-service-account.md:67-100`).
- Recommendation: create a dedicated per-team ServiceAccount with automount set to false, and do not opt Pods back in.

### 10. Prioritized rollout and validation checklist
1. **PSS:** Label namespaces `warn`/`audit=restricted` and run the server dry-run. Fix the workloads, then switch to `enforce=restricted` (Q8).
2. **Credentials:** Set automount to false on the ServiceAccounts and check that no Pod overrides it (Q9).
3. **Quota:** Install a LimitRange first, then the quotas. Check that the batch templates declare requests/limits (Q5).
4. **Placement:** Apply the `NoSchedule` taint, the node label, and required affinity, plus an admission mechanism that injects them (Q3).
5. **Priority:** Create a low batch PriorityClass with `preemptionPolicy: Never`, a higher interactive class, short batch grace periods, and checkpointing (Q4).
6. **CronJob:** Set an explicit `timeZone`, `concurrencyPolicy: Forbid`, a deliberate `startingDeadlineSeconds` (≥10s), and idempotent output (Q1).
7. **Job:** Use `restartPolicy: Never`, a sized `backoffLimit`, a Job-level `activeDeadlineSeconds` above the worst-case runtime, and a TTL long enough to collect logs (Q2).
8. **Config:** Use immutable, versioned ConfigMaps and no subPath mounts (Q6).

**Limits that still need application or cluster validation (not guaranteed by these docs):**
- Report idempotency and duplicate-run handling (Q1, Q2).
- Whether an `activeDeadlineSeconds` value fits real runtimes, including time lost to back-off and preemption.
- Whether reports survive preemption and 0s hard eviction, since PDBs give no protection in either case.
- The actual ConfigMap propagation delay under this cluster's kubelet cache strategy.
- Whether quota totals and batch node capacity actually let the nightly runs finish within their window.
- That the admission plugins needed for ResourceQuota, Pod Security, and toleration/affinity injection are enabled and working.