I have evidence for all ten questions and am writing the memo now.

# Decision memo: shared-cluster batch platform (Kubernetes v1.32 docs)

**Verdict:** The design can work, but several parts depend on configuration choices that are not yet made. The docs also leave gaps around idempotency, eviction and admission, so those need testing. Each answer below is tagged **[G]** for a documented guarantee, **[C]** for a configuration choice, **[P]** for a prerequisite, or **[N]** for something the docs do not establish. All paths are relative to `docs/`.

## 1. CronJob: exactly one Job per schedule?
**No.** **[G]** A CronJob creates a Job only "approximately once" per schedule. Sometimes two Jobs are created, sometimes none, so Jobs "should be _idempotent_" (`concepts/workloads/controllers/cron-jobs.md:211-218`).
- **concurrencyPolicy [C]:** The options are `Allow` (the default, which permits overlapping runs), `Forbid` (skips the new run if the previous one is still running) and `Replace` (replaces the running Job). The policy only applies between Jobs of the same CronJob (`cron-jobs.md:128-143`). Nightly runs can last hours, so `Forbid` is the right choice. A run skipped under `Forbid` counts as missed (`cron-jobs.md:239`).
- **startingDeadlineSeconds [C]:** Do not set it below 10 s, because the controller checks only every 10 s. If more than 100 schedules have been missed, the controller does not start the Job. When the field is set, it counts missed schedules only within that window (`cron-jobs.md:224-237`). When it is unset or large and the policy is `Allow`, Jobs "always run at least once" (`cron-jobs.md:224-226`). That is at-least-once, not exactly once. Since v1.32 the annotation `batch.kubernetes.io/cronjob-scheduled-timestamp` records the intended run time (`cron-jobs.md:220-222`).
- **Time zone [C]:** Without `.spec.timeZone`, the schedule follows kube-controller-manager's local time zone. Setting a value such as `Etc/UTC` fixes it. `TZ`/`CRON_TZ` inside the schedule string fails validation since 1.29 (`cron-jobs.md:176-201`).

## 2. Job failure and time limits
- **[G]** `backoffLimit` defaults to 6. Retries back off at 10 s, 20 s, 40 s and so on, capped at 6 minutes. Failures are counted as Failed Pods, or as container restarts when `restartPolicy=OnFailure` (`concepts/workloads/controllers/job.md:358-375`).
- **[G]** With `OnFailure`, the Pod is terminated when the limit is reached, which makes debugging harder. The docs suggest `Never` (`job.md:377-382`). The same program can sometimes start twice even with parallelism 1 (`job.md:341-343`).
- **Which limit wins [G]:** `activeDeadlineSeconds` takes precedence over `backoffLimit`. At the deadline, running Pods are terminated and the Job fails with `DeadlineExceeded` (`job.md:627-636`). The field exists at both Job and Pod level, so set it on the Job (`job.md:655-656`). Both outcomes are permanent. `restartPolicy` never restarts a failed Job (`job.md:658-662`).
- **ttlSecondsAfterFinished [C]:** This setting only governs cleanup after the Job is Complete or Failed. Deletion cascades to the Pods. If unset, the Job is not cleaned up (`job.md:737-779`; `reference/kubernetes-api/workload-resources/job-v1.md:101-103`).
- **Gap [N]:** The docs give no deadline value. Size it from measured run time with margin.

## 3. Keeping batch Pods on batch nodes
- **[G]** Node affinity *attracts* Pods to nodes. Taints *repel* Pods from nodes. A toleration allows scheduling onto a tainted node but does not guarantee it (`concepts/scheduling-eviction/taint-and-toleration.md:13-26`).
- **Taint alone is not enough:** Pods with the toleration can still run on any other node. To keep batch Pods *only* on batch nodes, combine the taint with a node label and required node affinity (`taint-and-toleration.md:180-191`).
- **Required affinity [G]:** Required affinity is enforced at scheduling time only. If it stops being met later, the system "may or may not" evict the Pod (`reference/kubernetes-api/workload-resources/pod-v1.md:1850-1852`).
- **NoSchedule vs NoExecute [G]:**
  - `NoSchedule` keeps new Pods off but does not evict Pods already running (`taint-and-toleration.md:109-110`).
  - `NoExecute` evicts running Pods that do not tolerate the taint, unless they have a `tolerationSeconds` grace (`taint-and-toleration.md:101-106,157-174`).
- **Recommendation [C]:** Use `NoSchedule` plus affinity on the batch nodes. Use `NoExecute` only when clearing a node.

## 4. Priority and preemption
- **[C]** Give interactive services a higher PriorityClass than batch. `preemptionPolicy` defaults to `PreemptLowerPriority`. With `Never`, a Pod queues ahead of lower-priority Pods but cannot evict them, and it can itself still be preempted (`concepts/scheduling-eviction/pod-priority-preemption.md:103-128`).
- **[G]** If no class is set, priority is the default class or zero (`pod-v1.md:197-207`). A low batch class keeps batch Pods preemptable.
- **Graceful termination [G]:** Preemption victims get their graceful termination period, 30 s by default, and are then killed. This delays the preemptor. A shorter grace for low-priority Pods narrows the gap (`pod-priority-preemption.md:216-228,311-316`). A Pod that preempted others is not guaranteed its nominated node (`pod-priority-preemption.md:203-213`).
- **PDBs [G]:** PodDisruptionBudgets are honored best effort only. If no victim can be found without violating a PDB, preemption still happens (`pod-priority-preemption.md:230-238`).
- **Consequence [N]:** Preempted batch Pods will fail and count against `backoffLimit` (`job.md:324-334`). Whether the limit can absorb this depends on the workload. A pod failure policy is mentioned (`job.md:332-334`) but I did not check its details.

## 5. ResourceQuota
- **[G]** With CPU/memory quota, every new Pod must specify requests or limits for those resources, or admission may be rejected. A LimitRange can supply defaults (`concepts/policy/resource-quotas.md:39-60`).
- **[G]** A request that would exceed the quota fails with `403 FORBIDDEN` (`resource-quotas.md:36-37`). For Jobs, this appears as a failed Pod creation by the controller. The Deployment example shows the same pattern (`concepts/workloads/controllers/deployment.md:967-1013`).
- **[G]** "Neither contention nor changes to quota will affect already created resources." When the sum of quotas exceeds cluster capacity, resources are allocated first-come-first-served (`resource-quotas.md:72-77`).
- **[C]** Add an object-count quota on Jobs to guard against a misconfigured CronJob (`resource-quotas.md:186-191`).

## 6. ConfigMap edits during the day
- **Mounted volume [G]:** Updates arrive eventually. The delay is kubelet sync period plus cache propagation, roughly 1 min + 1 min with TTL caching (`concepts/configuration/configmap.md:191-204`; `tasks/configure-pod-container/configure-pod-configmap.md:743-754`).
- **subPath [G]:** subPath mounts never receive updates (`configmap.md:208-209`; `concepts/storage/volumes.md:205-206`).
- **Environment variables [G]:** These are not updated and require a Pod restart (`configmap.md:206`).
- **Immutable [G]:** An immutable ConfigMap cannot be edited or made mutable again. The only path is delete and recreate, and Pods should then be recreated (`configmap.md:299-328`).
- **Risk [N]:** An hours-long Job with a mounted volume may read mixed settings during a run.
- **Recommendation [C]:** Use a new, immutable ConfigMap per version, or read settings once at start. The docs do not guarantee a consistent snapshot.

## 7. Node memory pressure
- **[G]** Eviction order is based on usage relative to requests, then priority. BestEffort Pods and Burstable Pods using more than they requested go first. Guaranteed Pods and Burstable Pods under their requests go last. QoS class is not used directly (`concepts/scheduling-eviction/node-pressure-eviction.md:318-345`).
- **[G]** The kubelet does **not** honor PDBs or `terminationGracePeriodSeconds`. Soft thresholds use `eviction-max-pod-grace-period`. Hard thresholds use a 0 s grace period. Evicted Pods are marked Failed (`node-pressure-eviction.md:27-36`).
- **[C]** Set requests at or near actual usage for batch Pods.

## 8. Restricted Pod Security Standard
- **Pod requirements [G]:** The restricted level includes everything in Baseline, plus:
  - Restricted volume types (configMap, secret, projected, emptyDir and PVC are allowed).
  - No privilege escalation.
  - `runAsNonRoot: true` and no `runAsUser: 0`.
  - An explicit seccomp profile of `RuntimeDefault` or `Localhost`.
  - Drop `ALL` capabilities; only `NET_BIND_SERVICE` may be added back.

  If any container fails, the whole Pod fails (`concepts/security/pod-security-standards.md:299-456`).
- **Modes [G]:**
  - `enforce` blocks creation of Pods that do not comply (`reference/labels-annotations-taints/_index.md:2369-2380`).
  - `audit` records violations in audit logs without blocking (`_index.md:2401-2413`; `tasks/configure-pod-container/migrate-from-psp.md:262-265`).
  - `warn` returns the warning to the user immediately (`migrate-from-psp.md:265-266`).
- **Existing Pods [G]:** A server-side dry-run of the enforce label warns about existing Pods that would violate it (`migrate-from-psp.md:254-260`).
- **Gap [N]:** These docs do not establish whether enforcing affects Pods already running. CronJob/Job objects are not themselves listed as rejected. Violations would show up when the controller creates Pods.
- **Exemptions [C]:** "Everywhere" collides with system Pods. The tutorial exempts `kube-system` (`tutorials/security/cluster-level-pss.md:140-153,176-206`).

## 9. API credentials
- **[C]** Set `automountServiceAccountToken: false` on the ServiceAccount or on the Pod. If both are set, the Pod spec wins (`tasks/configure-pod-container/configure-service-account.md:67-100`; `reference/kubernetes-api/authentication-resources/service-account-v1.md:46`; `concepts/security/service-accounts.md:154-156`).
- **[C]** Use a dedicated ServiceAccount per team's batch Jobs and set the flag in the Job's Pod template.
- **[N]** Least-privilege RBAC for Pods that do need a token is outside the evidence gathered.

## 10. Prioritized rollout and validation checklist
1. **PSS:** Label namespaces `warn`/`audit=restricted`. Dry-run `enforce` and fix the Pod templates. Then enforce, with documented exemptions (Q8).
2. **Credentials:** Turn off token automount on the batch ServiceAccounts (Q9).
3. **Quota:** Add a LimitRange with defaults plus CPU/memory and Job-count quotas. Remember that existing Pods are unaffected (Q5).
4. **Placement:** Add a `NoSchedule` taint plus a label and required node affinity on batch nodes. Add tolerations, ideally through admission (Q3).
5. **Priority:** Give batch a low PriorityClass, interactive a higher one, and batch a short grace period. Do not rely on PDBs (Q4, Q7).
6. **CronJob:** Set `Forbid`, an explicit `timeZone`, a `startingDeadlineSeconds` well over 10 s, idempotent and restart-safe jobs, and a check on the scheduled-timestamp annotation (Q1).
7. **Job:** Set `restartPolicy: Never`, a sized `backoffLimit`, a Job-level `activeDeadlineSeconds` and `ttlSecondsAfterFinished` (Q2).
8. **Config:** Use versioned immutable ConfigMaps, or mounted volumes without subPath, plus a reload or read-once design (Q6).

**Limits that need application or cluster validation (not guaranteed by these docs):**
- **(a)** Duplicate or missed CronJob runs. Only "approximately once" is documented, so the job must be idempotent.
- **(b)** Whether `backoffLimit` and `activeDeadlineSeconds` absorb failures from preemption and evictions on hours-long runs.
- **(c)** Config propagation delay and partial reads under the kubelet's cache strategy.
- **(d)** Behaviour when quota totals exceed cluster capacity (first-come-first-served contention).
- **(e)** Hard-eviction data loss, since the grace period is 0 s and PDBs are ignored.
- **(f)** Preemption latency caused by victims' grace periods.
- **(g)** Whether enforcing PSS changes the state of Pods already running.