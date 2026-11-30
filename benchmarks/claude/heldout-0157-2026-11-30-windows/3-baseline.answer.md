Evidence gathered; writing the memo now.

# Decision memo: shared batch platform on Kubernetes v1.32

**Verdict:** The design can work, but Kubernetes guarantees less than the design assumes. Four things need explicit configuration and testing: job idempotency, deadlines, quota defaults and eviction exposure. All paths below are relative to `docs/`.

Each answer is tagged: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs.

## 1. CronJob scheduling: no exactly-once guarantee

- **[G]** A CronJob creates a Job "approximately once per execution time", so Jobs must be idempotent (`concepts/workloads/controllers/cron-jobs.md:213-217`). A Job can also start its Pod twice, even with parallelism 1, completions 1 and `restartPolicy: Never` (`concepts/workloads/controllers/job.md:340-342`).
- **[C] `concurrencyPolicy`** (`cron-jobs.md:130-143`):
  - `Allow` is the default and lets runs overlap.
  - `Forbid` skips the new run while the previous one is still running.
  - `Replace` kills the running Job and starts a new one.
  - The policy applies only within one CronJob.
  - For multi-hour runs, use `Forbid`. A skipped run counts as missed (`cron-jobs.md:240`).
- **[C] `startingDeadlineSeconds`:**
  - An instance that misses its deadline is skipped and treated as failed. With no value, there is no deadline (`cron-jobs.md:109-126`).
  - Values under 10 s may never schedule, because the controller checks every 10 s (`cron-jobs.md:228`).
  - If more than 100 schedules are missed, the controller does not start the Job. Setting a deadline narrows the window in which missed schedules are counted (`cron-jobs.md:232-248`).
  - Unsuspending a CronJob that has no deadline starts the missed Jobs immediately (`cron-jobs.md:156-160`).
- **[C] Time zone:** Without `.spec.timeZone`, the schedule follows kube-controller-manager's local time zone. Set an IANA name explicitly. `CRON_TZ`/`TZ` inside the schedule are rejected since 1.29 (`cron-jobs.md:180-200`).
- **[N]** How daylight-saving transitions behave is not covered.

## 2. Job failure and time limits

- **[C] `restartPolicy`:** `OnFailure` re-runs the container inside the same Pod. `Never` gives a new Pod for each failure (`job.md:318-330`).
- **[G] `backoffLimit`:**
  - Default is 6. Retries back off at 10 s, 20 s, 40 s and so on, capped at 6 minutes.
  - Failed Pods count toward the limit, and with `OnFailure` so do container restarts (`job.md:362-374`).
  - With `OnFailure`, the Pod is terminated when the limit is reached, which makes debugging harder (`job.md:377-381`).
  - `podFailurePolicy` can exclude disruptions from the count, but it requires `Never` (`job.md:464-517`).
- **[G] `activeDeadlineSeconds`:**
  - It covers the whole Job, however many Pods are created.
  - When it expires, running Pods are terminated and the Job fails with reason `DeadlineExceeded`.
  - **It takes precedence over `backoffLimit`** (`job.md:629-636`). Whichever limit is reached first fails the Job permanently (`job.md:660-663`, `job.md:673-675`).
- **[C] `ttlSecondsAfterFinished`:**
  - It only cleans up a finished Job (Complete or Failed) and deletes its Pods with it (`job.md:741-775`).
  - It does not limit run time.
  - A short TTL deletes the logs of failed Pods.

## 3. Keeping batch Pods on batch nodes

- **[G]** A toleration allows a Pod onto a tainted node. It does not guarantee the Pod lands there (`concepts/scheduling-eviction/taint-and-toleration.md:13-19`).
- **[C]** The documented dedicated-node pattern combines two things (`taint-and-toleration.md:183-191`):
  - a taint (for example `dedicated=batch:NoSchedule`) plus a toleration, which keeps other Pods off the nodes;
  - a node label plus required node affinity, which keeps batch Pods on them.
- **[G]** `requiredDuringScheduling…` is a hard rule. `preferred…` is a soft rule. Both are `IgnoredDuringExecution`, so changing node labels later does not evict running Pods (`concepts/scheduling-eviction/assign-pod-node.md:105-119`).
- **[G] NoSchedule vs NoExecute:**
  - `NoSchedule` blocks new Pods only and leaves running Pods in place.
  - `NoExecute` evicts running Pods that do not tolerate the taint. With `tolerationSeconds`, tolerating Pods are evicted after that time (`taint-and-toleration.md:97-115`, `157-169`).
  - Use `NoSchedule` for the dedicated taint. Adding `NoExecute` later would kill batch Pods that have run for hours unless they tolerate it.

## 4. Priority and preemption

- **[C]** Give interactive services a high PriorityClass and batch a low one.
  - Pods without a class get priority 0, unless a single `globalDefault` class exists (`concepts/scheduling-eviction/pod-priority-preemption.md:62-73`).
  - Adding a default class does not change Pods that already exist (`pod-priority-preemption.md:83-85`).
- **[C] `preemptionPolicy`:** `Never` lets a class queue ahead of lower-priority Pods without evicting anything. Such Pods can still be preempted themselves (`pod-priority-preemption.md:107-127`). The default is `PreemptLowerPriority` (`pod-priority-preemption.md:123-125`).
- **[G] Victims get their graceful termination period.** This leaves a gap before the preemptor is scheduled, and the preemptor may end up on a different node (`pod-priority-preemption.md:203-228`).
- **[G] PDBs are best-effort only.** If no victim can be found without violating a PDB, preemption still happens (`pod-priority-preemption.md:230-238`).
- **[N]** How preempted batch Pods count against `backoffLimit` (see item 2) is not established without a tested `podFailurePolicy`.

## 5. ResourceQuota

- **[P]** With a CPU or memory quota, every new Pod must specify requests or limits for that resource, or admission may reject it. A LimitRange can supply defaults (`concepts/policy/resource-quotas.md:39-60`).
- **[G]** A create or update that would exceed the quota fails with `403 FORBIDDEN` (`resource-quotas.md:36-37`). For a Job, the Pod creation is what fails.
  - **[N]** Whether the Job then retries or reports this failure is not shown in the passages reviewed.
- **[G]** Changes to a quota do not affect resources that already exist (`resource-quotas.md:77`).
- **[G]** If the sum of quotas exceeds cluster capacity, contention is first-come-first-served (`resource-quotas.md:74-75`). A quota is therefore not a capacity reservation.
- **[C]** Quotas can be scoped per PriorityClass (`resource-quotas.md:229`, `281-301`).

## 6. ConfigMap changes during the day

- **[G] Volume mounts** update eventually. The delay can be up to the kubelet sync period plus cache propagation delay (`concepts/configuration/configmap.md:191-203`).
- **[G] Environment variables** never update. A Pod restart is needed (`configmap.md:205`).
- **[G] `subPath` mounts** never receive updates (`configmap.md:207-209`).
- **[G] Immutable ConfigMaps** cannot be changed or switched back to mutable. They can only be deleted and recreated, and the Pods using them should be recreated too (`configmap.md:299-328`).
- **Consequence:** A Job that runs for hours can see different settings at different times, or a mix of old and new values.
  - **[C]** Use immutable, versioned ConfigMaps and reference them from the CronJob template. Each run then has fixed settings, and edits apply to the next run.

## 7. Node memory pressure

- **[G] Eviction order** (`concepts/scheduling-eviction/node-pressure-eviction.md:323-336`):
  1. Pods whose usage exceeds their requests, ranked by priority and then by how far usage exceeds requests.
  2. Pods using less than their requests, last, ranked by priority.
  - QoS class is not itself the ranking key (`node-pressure-eviction.md:339`).
  - Low-priority batch Pods using more than their requests go first.
- **[G]** The kubelet honors **neither PDBs nor `terminationGracePeriodSeconds`**.
  - With soft thresholds, it uses `eviction-max-pod-grace-period`.
  - With hard thresholds, the grace period is 0 s (`node-pressure-eviction.md:32-36`, `185-211`).

## 8. Restricted Pod Security Standard

- **[P]** Restricted includes everything in Baseline (`concepts/security/pod-security-standards.md:299-321`), plus:
  - only these volume types: configMap, csi, downwardAPI, emptyDir, ephemeral, persistentVolumeClaim, projected, secret (`pod-security-standards.md:324-341`);
  - `allowPrivilegeEscalation: false` (`pod-security-standards.md:346-358`);
  - `runAsNonRoot: true` and no `runAsUser: 0` (`pod-security-standards.md:362-397`);
  - a seccomp profile of `RuntimeDefault` or `Localhost`, set explicitly (`pod-security-standards.md:401-415`);
  - all capabilities dropped (`drop: ["ALL"]`), with only `NET_BIND_SERVICE` allowed to be added back (`pod-security-standards.md:425-452`).
  - One non-compliant container fails the whole Pod (`pod-security-standards.md:306-310`).
- **[G] Modes:**
  - `enforce` blocks Pod creation (`reference/labels-annotations-taints/_index.md:2377-2380`).
  - `audit` allows the Pod but records an annotation (`_index.md:2409-2413`).
  - `warn` allows the Pod and returns a warning, also for objects with Pod templates such as Jobs (`_index.md:2444-2448`).
  - **Inference:** a CronJob or Job can be accepted while its Pods are rejected under `enforce`.
- **[C]** Pin `enforce-version` (`_index.md:2385-2396`).
- **[N]** The full pod-security-admission concept page is not in this corpus. Exemptions and the cluster-wide default level were not verified.

## 9. ServiceAccount credentials

- **[G]** By default, a Pod gets its ServiceAccount's credentials as a short-lived, auto-rotating projected token (`concepts/security/service-accounts.md:141-156`).
- **[C]** Set `automountServiceAccountToken: false` on the ServiceAccount, or on the Pod. If both are set, the Pod spec wins (`tasks/configure-pod-container/configure-service-account.md:67-100`).
- **[G]** Credentials are revoked 60 s after the Pod's deletion timestamp (`configure-service-account.md:61-65`).
- **[C]** Create a dedicated ServiceAccount for batch in each namespace, with automounting turned off.

## 10. Prioritized rollout and validation checklist

1. **Pod Security:** label namespaces `warn` and `audit` restricted first, fix the Job templates, then switch to `enforce` with a pinned version. Check that Pod creation does not fail after the Job is accepted (item 8).
2. **Credentials:** use a batch ServiceAccount with `automountServiceAccountToken: false`. Grant API access only to Pods that need it (item 9).
3. **Quota:** add a LimitRange with defaults per namespace, then the ResourceQuota. Test a run that exceeds the quota (item 5).
4. **Placement:** taint batch nodes with `NoSchedule`, label them, and add tolerations plus required node affinity to batch Pods (item 3).
5. **Priority:** create a low batch class, decide on `preemptionPolicy`, and set a short `terminationGracePeriodSeconds` with checkpointing (item 4).
6. **CronJob settings:** `concurrencyPolicy: Forbid`, an explicit `timeZone`, a `startingDeadlineSeconds` of at least 10 s, and an idempotent job (item 1).
7. **Job settings:** `restartPolicy: Never`, `backoffLimit`, an `activeDeadlineSeconds` shorter than the schedule interval, a `podFailurePolicy`, and a TTL long enough to collect logs (item 2).
8. **Configuration:** versioned immutable ConfigMaps (item 6).

**Limits that still need application or cluster validation (not guaranteed by these docs):**

- **Idempotency** and safe re-runs of the report, including duplicate starts (`cron-jobs.md:213-217`, `job.md:340-342`).
- **Capacity:** whether batch can finish when quotas oversubscribe capacity and runs are preempted (`resource-quotas.md:74-75`, `pod-priority-preemption.md:218-228`).
- **Eviction exposure:** the kubelet's eviction thresholds and grace settings, since PDBs and termination grace are ignored (`node-pressure-eviction.md:32-36`).
- **ConfigMap propagation delay**, which depends on kubelet cache settings (`configmap.md:196-203`).
- **Restricted compliance** of every container image, for example whether it runs as a non-root user.
- **Retry counting:** whether `activeDeadlineSeconds` fits the real run time once retries and back-off are included.