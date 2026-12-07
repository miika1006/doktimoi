# Decision memo: shared-cluster batch platform (checked against Kubernetes v1.32 docs)

**Recommendation:** go ahead, but only after a validation phase. Most of the design is buildable from documented features. Several parts are best-effort or approximate, though, and the design has to plan around that: CronJob creation, protection during preemption, eviction under node pressure, and ConfigMap propagation. Labels used below: **[G]** = documented guarantee, **[C]** = configuration choice, **[P]** = prerequisite, **[N]** = not established by these docs.

## 1. CronJob: exactly one Job per schedule?
**No.** A CronJob creates a Job "approximately once per execution time". In some cases it can create two Jobs, or none. So Jobs "should be _idempotent_" (`concepts/workloads/controllers/cron-jobs.md:211-218`).
- **concurrencyPolicy [C]:** `Allow` is the default. `Forbid` skips a new run while the previous one is still running. `Replace` replaces the running Job. The policy applies only to Jobs from the same CronJob (`cron-jobs.md:128-143`). Because nightly runs can last hours, use `Forbid`.
- **startingDeadlineSeconds [C]:** a run that misses its deadline is skipped and counted as failed. If the field is unset, runs have no deadline (`cron-jobs.md:107-126`). Values under 10 s may never schedule, because the controller checks every 10 s (`cron-jobs.md:225-227`).
- **Missed schedules [G]:** if more than 100 schedules were missed, the controller does not start the Job. With a deadline set, it only counts misses inside that window. Runs skipped under `Forbid` count as missed (`cron-jobs.md:230-244`).
- **Time zone [C]:** if no time zone is set, the schedule follows the kube-controller-manager's local time zone. Set `.spec.timeZone` (for example `Etc/UTC`). `TZ`/`CRON_TZ` inside the schedule string are not supported and fail validation from 1.29 on (`cron-jobs.md:176-201`). In v1.32, a scheduled-time annotation records the intended run time (`cron-jobs.md:220-222`; `reference/labels-annotations-taints/_index.md:1484-1495`).

## 2. Job failure limits: which limit wins?
- **restartPolicy [P]:** a Job only accepts `Never` or `OnFailure` (`concepts/workloads/controllers/job.md:209-221`). With `OnFailure`, the container re-runs inside the same Pod. With `Never`, the Job starts a new Pod. Either way the application must cope with being restarted, and it may be started twice even with parallelism 1 (`job.md:316-342`).
- **backoffLimit [G]:** defaults to 6. Retries back off exponentially, capped at 6 minutes. Retries are counted from failed Pods or, with `OnFailure`, from container restarts (`job.md:358-382`).
- **activeDeadlineSeconds [G]:** takes precedence over `backoffLimit`. When it is reached, running Pods are terminated and the Job fails with `DeadlineExceeded`. Set it on the Job spec, not the Pod template. Neither limit restarts a failed Job automatically (`job.md:615-658`). **The deadline wins.**
- **ttlSecondsAfterFinished [C]:** cleans up finished Jobs (Complete or Failed) and their Pods in a cascade. If unset, there is no automatic deletion (`job.md:737-793`; `reference/kubernetes-api/workload-resources/job-v1.md:101-107`). Pick a value long enough to read logs first. A Job's terminal condition is added only after all its Pods have terminated (`job.md:686-700`).

## 3. Keeping batch Pods on batch nodes, and others off
A taint alone is not enough. Pods that tolerate a taint can still run on *any* node. To make nodes truly dedicated, also label them and require node affinity, ideally injected by an admission controller (`concepts/scheduling-eviction/taint-and-toleration.md:176-191`).
- **Taints** keep other Pods off the batch nodes. **Required node affinity** keeps batch Pods on them. `IgnoredDuringExecution` means a running Pod stays put if node labels change later (`concepts/scheduling-eviction/assign-pod-node.md:103-157`).
- **NoSchedule** blocks new Pods but does not evict running ones. **NoExecute** evicts Pods that don't tolerate it, and `tolerationSeconds` limits how long tolerating Pods stay (`taint-and-toleration.md:101-174`).
- Setting `nodeName` directly bypasses the scheduler and so bypasses NoSchedule (`taint-and-toleration.md:65-71`). Pods are also given automatic 300 s tolerations for not-ready/unreachable nodes (`taint-and-toleration.md:261-290`).
- Use NoSchedule. Add NoExecute only when draining nodes on purpose.

## 4. Priority and preemption
- **PriorityClass [C]:** cluster-scoped, with a value of at most 1e9. Only one class can be `globalDefault`. Pods without a class get priority 0. Adding a default class does not change Pods that already exist (`concepts/scheduling-eviction/pod-priority-preemption.md:51-101`).
- Give interactive services a higher class and batch a lower one. Batch could use `preemptionPolicy: Never`: such Pods queue ahead of lower-priority Pods but never preempt others, and they can still be preempted themselves (`pod-priority-preemption.md:103-147`). The default policy is `PreemptLowerPriority` (`reference/kubernetes-api/workload-resources/pod-v1.md:197-207`).
- **Victims [G]:** preempted Pods get their full graceful termination period, which creates a delay before the higher-priority Pod can schedule (`pod-priority-preemption.md:214-228`).
- **PDBs:** honored on a best-effort basis only. If no victims can be found without breaking a PDB, preemption happens anyway (`pod-priority-preemption.md:230-238`).
- The scheduler ignores QoS class when choosing victims (`pod-priority-preemption.md:343-353`).
- **[N]:** The docs don't say whether interactive services will actually start fast enough after a multi-hour batch Pod is preempted. That depends on grace periods and on the job checkpointing its work.

## 5. ResourceQuota
- **Requirement [G]:** a quota on `requests.cpu`/`requests.memory` requires every new container to set an explicit request. A quota on `limits.*` requires explicit limits (`concepts/policy/resource-quotas.md:462-469`). Without them, the Pod may be rejected. A LimitRange can supply defaults (`resource-quotas.md:39-41,48-61`).
- **Exceeding it:** the create or update request fails with `403 FORBIDDEN` (`resource-quotas.md:36-37`). For a Job, this means its Pods are not created (inference from the 403 rule).
- **Existing Pods [G]:** "Neither contention nor changes to quota will affect already created resources" (`resource-quotas.md:74-77`).
- Quotas only count Pods in a non-terminal state (`resource-quotas.md:89-105`).
- **[N]:** Quota does not reserve node capacity. Contention is first-come-first-served (`resource-quotas.md:74-75`).

## 6. ConfigMap edits made during the day
| Consumer | Sees the change? |
|---|---|
| Mounted volume | Yes, eventually. Delay is the kubelet sync period plus the cache propagation delay (watch by default, or TTL) (`concepts/configuration/configmap.md:191-204`). With TTL caching that is up to about 1 min + 1 min; updating a Pod annotation forces a refresh (`tasks/configure-pod-container/configure-pod-configmap.md:743-761`). |
| subPath mount | Never (`configmap.md:207-209`; `concepts/storage/volumes.md:205-206`) |
| Environment variable | Only after the Pod restarts (`configmap.md:205`) |
| Immutable ConfigMap | Data cannot be changed, and immutability cannot be reverted. You delete and recreate it, and recreating the Pods is recommended (`configmap.md:299-328`) |

Recommendation: a run of several hours should read one consistent snapshot of its settings. Use env vars, or create versioned immutable ConfigMaps that each run references. If the app reads a mounted volume, it must handle the file changing mid-run **[N]**.

## 7. Node memory pressure
- **Order [G]:** the kubelet first evicts Pods whose usage exceeds their requests, sorted by priority and then by how far over requests they are. Guaranteed Pods, and Burstable Pods under their requests, go last, by priority (`concepts/scheduling-eviction/node-pressure-eviction.md:318-362`).
- **PDBs and grace period:** node-pressure eviction does **not** respect PDBs or `terminationGracePeriodSeconds`. Soft thresholds use `eviction-max-pod-grace-period`. Hard thresholds use a 0 s grace period (`node-pressure-eviction.md:27-36`).
- Practical effect: give batch Pods requests that match real usage. Within a tier, low-priority batch Pods are evicted first.

## 8. Restricted Pod Security Standard
- **What Pods need [P]:** everything in Baseline, plus:
  - only the permitted volume types
  - `allowPrivilegeEscalation` set to false
  - `runAsNonRoot` true and no `runAsUser: 0`
  - a seccomp profile set explicitly (`Unconfined` or no profile is rejected)
  - drop `ALL` capabilities, adding back only `NET_BIND_SERVICE`

  (`concepts/security/pod-security-standards.md:313-456`)
- **Modes:**
  - `enforce` forbids violating Pods.
  - `audit` records violations in audit logs but does not block.
  - `warn` returns a warning to the user straight away.
  - A server-side dry-run of the `enforce` label reports existing Pods that would violate the level.

  (`tasks/configure-pod-container/migrate-from-psp.md:247-272`; `concepts/security/security-checklist.md:100-136`)
- **[N]:** The dedicated Pod Security Admission concept page was not in the index. So these docs don't cover exactly how violations surface for Pods that a controller (CronJob/Job) creates, or details of version pinning.

## 9. API credentials
- By default, a Pod gets its ServiceAccount's credentials as a short-lived, rotating, projected token (`concepts/security/service-accounts.md:141-161`).
- To opt out, set `automountServiceAccountToken: false` on the ServiceAccount or on the Pod. The Pod setting wins when both are set (`tasks/configure-pod-container/configure-service-account.md:67-100`).
- Set it to false on each team's batch ServiceAccount, and on the `default` ServiceAccount too. Avoid long-lived Secret tokens (`service-accounts.md:163-187`).

## 10. Rollout and validation checklist, in priority order
1. Label namespaces with restricted in `audit` and `warn` mode, run the dry-run, fix the Pod templates, then switch to `enforce` (Q8).
2. Turn off token automount on the ServiceAccounts and Pods (Q9).
3. Create PriorityClasses: interactive above batch, with batch possibly `Never`. Set a short grace period on batch Pods (Q4).
4. Add the batch-node taint plus the label and required affinity, injected by admission (Q3).
5. Add a ResourceQuota and a LimitRange per namespace, and set requests close to real usage (Q5, Q7).
6. Configure the CronJob: `Forbid`, explicit `timeZone`, `startingDeadlineSeconds` ≥ 10 s; and the Job: `activeDeadlineSeconds`, `backoffLimit`, `restartPolicy: Never`, `ttlSecondsAfterFinished` (Q1, Q2).
7. Use versioned immutable ConfigMaps (Q6).

**Limits that still need application or cluster validation (not guaranteed by these docs):**
- **Idempotency:** the job must tolerate duplicate, skipped and restarted runs (Q1, Q2).
- **PDB protection:** best-effort during preemption, ignored under node pressure. Test that interactive services recover in time (Q4, Q7).
- **Hard-eviction kills (0 s grace):** the batch job needs checkpointing and resume (Q7).
- **Actual config propagation delay:** depends on the kubelet cache strategy (Q6).
- **Node capacity:** quotas don't reserve capacity, so check that the batch node pool fits all teams' quotas together (Q5).
- **Controller time zone:** if `timeZone` is left unset, the schedule follows the controller-manager host's clock (Q1).