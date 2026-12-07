# Decision memo: shared batch platform on Kubernetes v1.32

**Verdict:** The design can work, but several of its key properties come from configuration choices and best-effort behaviour, not from guarantees in the docs. The biggest points:
- A CronJob does not guarantee exactly one Job per schedule.
- PodDisruptionBudgets (PDBs) are only best-effort during preemption, and node-pressure eviction ignores them completely.
- Edits to the ConfigMap reach only some consumers.
- To keep batch Pods on the batch nodes *and* other Pods off them, you need both a taint and node affinity.

Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs.

---

### 1. CronJob semantics
- **[G] No exactly-once guarantee.** A CronJob creates a Job "approximately once" per schedule. Sometimes two Jobs, or none, may be created, so Jobs "should be _idempotent_" (`concepts/workloads/controllers/cron-jobs.md:211-218`).
- **[C] `concurrencyPolicy`** (`cron-jobs.md:128-143`):
  - `Allow` is the default and lets runs overlap.
  - `Forbid` skips a new run while the previous one is still running. When the previous run finishes, `startingDeadlineSeconds` can still trigger a late run.
  - `Replace` replaces the running Job with a new one.
  - The policy only applies to Jobs from the same CronJob.
- **[C] Recommendation:** for multi-hour reports, use `Forbid`. `Replace` would kill a report that is still running.
- **[G] `startingDeadlineSeconds`:**
  - If unset, a late Job has no deadline. A Job that misses its deadline is treated as failed (`cron-jobs.md:107-126`).
  - Values under 10s may never schedule, because the controller checks every 10s.
  - If more than 100 schedules are missed in the counting window, the controller does not start the Job. When the field is set, that window is the last `startingDeadlineSeconds`.
  - A run skipped under `Forbid` counts as missed (`cron-jobs.md:224-244`).
- **[G] Time zone:** without `.spec.timeZone`, the schedule is read in kube-controller-manager's local time zone. Use `.spec.timeZone`, e.g. `Etc/UTC`. `CRON_TZ`/`TZ` inside `schedule` fails validation since 1.29 (`cron-jobs.md:176-201`).
- **[G]** Since v1.32, created Jobs carry `batch.kubernetes.io/cronjob-scheduled-timestamp` (`cron-jobs.md:220-222`; `reference/labels-annotations-taints/_index.md:1484-1495`). This helps make runs idempotent.

### 2. Job failure and time limits
- **[G] `backoffLimit`:**
  - Default is 6. Retries back off exponentially (10s, 20s, 40s…), capped at 6 minutes.
  - Retries are counted as Failed Pods, plus container restarts when `restartPolicy: OnFailure` (`concepts/workloads/controllers/job.md:358-375`).
  - When the limit is reached, the Job fails and its running Pods are terminated (`job.md:622-625`).
- **`restartPolicy`:**
  - `OnFailure` re-runs the container on the same node. `Never` creates a new Pod (`job.md:316-330`).
  - **[G]** Even with parallelism=1, completions=1 and `Never`, the same program "may sometimes be started twice" (`job.md:339-341`).
  - With `OnFailure`, the Pod is terminated at the limit, which makes debugging harder (`job.md:377-382`).
- **[G] `activeDeadlineSeconds` wins.** It applies to the whole Job and takes precedence over `backoffLimit`. At the deadline, Pods are terminated and the Job fails with `reason: DeadlineExceeded` (`job.md:627-636`).
- **[P]** Set it at the Job level, not on the Pod template (`job.md:656-658`).
- **[G] `ttlSecondsAfterFinished`:**
  - Applies only after the Job finishes, Complete or Failed. It deletes the Job and its Pods together and honours finalizers.
  - If unset, the Job is never deleted automatically (`reference/kubernetes-api/workload-resources/job-v1.md:101-103`; `job.md:737-750`).
- **[C]** Set `activeDeadlineSeconds` comfortably under the schedule interval, together with `Forbid`. **[N]** The right values depend on report runtime, which you must measure.

### 3. Batch-node placement
- **[G] Taints keep other Pods off; they do not attract.**
  - A toleration only allows a Pod onto the tainted nodes. It can still schedule anywhere else.
  - To dedicate the nodes *and* confine the Pods, the docs say to add a node label and required node affinity, ideally applied by an admission controller (`concepts/scheduling-eviction/taint-and-toleration.md:180-191`).
- **[G] Node affinity:**
  - `requiredDuringSchedulingIgnoredDuringExecution` is a hard rule at scheduling time.
  - If node labels change later, the Pod keeps running (`concepts/scheduling-eviction/assign-pod-node.md:104-120`).
- **[G] `NoSchedule` vs `NoExecute`** (`taint-and-toleration.md:100-111, 157-174`):
  - `NoSchedule` blocks new Pods that don't tolerate the taint, but does not evict running ones.
  - `NoExecute` also evicts running Pods that don't tolerate it. Pods that tolerate it can stay, optionally limited by `tolerationSeconds`.
- **[C] Recommendation:** taint the batch nodes `NoSchedule` (or `NoExecute` to clear existing Pods), and give batch Pods both the toleration and required affinity.
- **[N]** DaemonSets get special tolerations (`taint-and-toleration.md:283-290`). Check which system Pods still land on batch nodes.

### 4. Priority and preemption
- **[G] PriorityClass basics:**
  - A PriorityClass is cluster-wide. A higher value means higher priority; user values can be at most 1e9.
  - Pods without a class get priority 0 unless a `globalDefault` class exists (`concepts/scheduling-eviction/pod-priority-preemption.md:51-76`).
  - A Pod that names an unknown class is rejected (`:150-155`).
- **[C]** Give interactive services a high class and batch a low class. Preemption evicts lower-priority Pods so that a pending Pod fits (`:186-194`).
- **[G] `preemptionPolicy`:**
  - The default is `PreemptLowerPriority`. `Never` queues the Pod ahead of others but never preempts.
  - Such Pods can still be preempted by others (`:103-128`).
- **[C]** Consider `Never` for batch.
- **[G] Victims and PDBs:**
  - Preempted Pods get their full graceful termination period, which creates a delay before the pending Pod is scheduled (`:217-229`).
  - PDBs are "supported, but not guaranteed": if no other victims can be found, Pods are removed even though their PDB is violated (`:231-238`).
- **[N]** Whether a multi-hour batch Pod checkpoints within its grace period is up to the application. A preempted Pod's failure counts toward `backoffLimit` by default (`job.md:331-333`). **Inference:** under heavy preemption, a Job could run out of retries.

### 5. ResourceQuota
- **[G] Requirements on Pods:**
  - With a cpu/memory quota, every *new* Pod must specify requests or limits for those resources, or admission may be rejected.
  - A LimitRange can supply defaults (`concepts/policy/resource-quotas.md:40-60`).
- **[G] Exceeding the quota:** a create or update that would exceed it fails with `403 FORBIDDEN` (`:37-38`).
- **[G] Existing Pods:** "Neither contention nor changes to quota will affect already created resources" (`:77`).
- **[G] Overcommit:** if the quotas add up to more than cluster capacity, contention is first-come-first-served (`:74-75`).
- **Inference:** a Job whose Pods are rejected by quota just doesn't progress. Watch Job events for this.

### 6. ConfigMap updates

| How the Pod consumes it | Does it see edits? | Source |
|---|---|---|
| Volume mount | **[G]** Eventually. Delay is up to the kubelet sync period plus cache propagation (watch by default; ttl or direct are configurable). | `concepts/configuration/configmap.md:191-203` |
| subPath mount | **[G]** Never | `configmap.md:207-209` |
| Environment variables | **[G]** Not updated; needs a Pod restart | `configmap.md:205` |
| Immutable ConfigMap | **[G]** Cannot be edited or made mutable again. Delete and recreate, then recreate the Pods. | `configmap.md:299-328` |

- **[G]** Even with volume mounts, the application only sees changes if it polls or watches its files (`tutorials/configuration/updating-configuration-via-a-configmap.md:135-140`).
- **[C] Recommendation:** for reproducible nightly runs, use versioned immutable ConfigMaps referenced from the CronJob template. Daytime edits would then only affect the next run.

### 7. Node memory pressure
- **[G] Eviction order:**
  1. BestEffort or Burstable Pods using more than they requested, ordered by priority and then by how far usage exceeds requests.
  2. Guaranteed Pods and Burstable Pods under their requests, last, by priority.
  - QoS class is not itself the ranking key (`concepts/scheduling-eviction/node-pressure-eviction.md:318-341`).
- **[G] No PDBs, no `terminationGracePeriodSeconds`:**
  - The kubelet respects neither.
  - Soft thresholds use `eviction-max-pod-grace-period`; hard thresholds use a 0s grace period (`node-pressure-eviction.md:31-36`).
- **[C]** Set batch requests equal to real usage, ideally Guaranteed, and use a low priority class.

### 8. Restricted Pod Security Standard
- **[G] What Pods need** (`concepts/security/pod-security-standards.md:320-456`):
  - Everything required by Baseline.
  - Only allowed volume types: configMap, csi, downwardAPI, emptyDir, ephemeral, PVC, projected, secret.
  - `allowPrivilegeEscalation: false`.
  - `runAsNonRoot: true` and no `runAsUser: 0`.
  - `seccompProfile.type` set to `RuntimeDefault` or `Localhost`.
  - `capabilities.drop` includes `ALL`; only `NET_BIND_SERVICE` may be added.
- **[G] Modes:**
  - `enforce` rejects Pods that don't comply (`reference/labels-annotations-taints/_index.md:2370-2384`).
  - `audit` allows the Pod but records an audit annotation (`:2401-2416`). The migration guide adds that audit violations go to the audit logs (`tasks/configure-pod-container/migrate-from-psp.md:262-266`).
  - `warn` allows the Pod and returns a warning, including for Pod templates such as Jobs (`_index.md:2434-2451`).
- **[C]** Pin the version with `*-version` labels (`_index.md:2385-2399`).
- **Inference:** labels on Pod templates don't stop a CronJob's Pods from being rejected at creation time.
- **[N]** The search returned no `concepts/security/pod-security-admission.md` page, so exemptions and enforcement details were not checked from that page.

### 9. API credentials
- **[G] Default behaviour:**
  - The ServiceAccount admission controller mounts a token unless the ServiceAccount or the Pod sets `automountServiceAccountToken: false` (`reference/access-authn-authz/service-accounts-admin.md:396-421`).
  - Since v1.22, tokens are short-lived and rotate automatically (`concepts/security/service-accounts.md:141-161`).
- **[C] Turning it off:**
  - Set the field to `false` on the ServiceAccount, or on the Pod. The Pod setting wins (`tasks/configure-pod-container/configure-service-account.md:67-100`).
  - The RBAC good-practices guide recommends this (`concepts/security/rbac-good-practices.md:71-75`).

### 10. Prioritized rollout and validation checklist
1. **Pod Security:** label team namespaces `warn` and `audit` as restricted and run a server-side dry-run of `enforce` (`migrate-from-psp.md:247-272`). Fix the batch Pod templates, then switch on `enforce`.
2. **Credentials:** create a dedicated ServiceAccount per team with automount off. Opt in per Pod only where needed.
3. **Quotas:** add a LimitRange before the ResourceQuota, so Pods without requests aren't rejected.
4. **Placement:** taint the batch nodes, then roll out tolerations and required affinity, preferably through an admission controller.
5. **Priority:** create the interactive and batch PriorityClasses (consider `preemptionPolicy: Never` for batch) and decide on `globalDefault`.
6. **CronJob and Job settings:**
   - `concurrencyPolicy: Forbid`, `timeZone`, and `startingDeadlineSeconds` of at least 10s.
   - `activeDeadlineSeconds`, `backoffLimit` (consider a pod failure policy), and `ttlSecondsAfterFinished`.
   - Make the job idempotent using the scheduled-timestamp annotation.
7. **Configuration:** use versioned immutable ConfigMaps, and no subPath mounts for live settings.

**Limits that still need application or cluster validation (not guaranteed by these docs):**
- **(a)** Duplicate or missing runs still happen, so the report must be idempotent (`cron-jobs.md:213-218`; `job.md:339-341`).
- **(b)** PDBs may be violated during preemption, and are ignored entirely under node pressure. Hard eviction gives 0s grace, so check that the report can checkpoint and resume (`pod-priority-preemption.md:231-238`; `node-pressure-eviction.md:31-36`).
- **(c)** How quickly ConfigMap changes arrive depends on the kubelet's sync period and cache strategy (`configmap.md:191-203`).
- **(d)** Whether `backoffLimit` and `activeDeadlineSeconds` suit the real report runtime and preemption rate.
- **(e)** Whether quotas add up to more than node capacity (first-come-first-served, `resource-quotas.md:74-75`).
- **(f)** The controller-manager clock and time zone, for CronJobs without `timeZone`.
- **(g)** Whether the admission controllers that inject tolerations and affinity are actually deployed (custom; `taint-and-toleration.md:183-191`).