I have all the evidence I need. Here is the memo.

---

# Decision memo: shared batch platform on Kubernetes v1.32

**Overall verdict:** You can build this design, but the docs don't promise most of the properties it relies on. Whether it is safe depends on configuration choices, admission setup and testing. Each answer says whether a point is a **guarantee**, a **configuration choice**, a **prerequisite**, or **not established** by the docs.

## 1. CronJob: one Job per schedule?

**No.** A CronJob creates a Job "approximately once per execution time." Two Jobs or no Job may be created, so Jobs "should be _idempotent_" (`concepts/workloads/controllers/cron-jobs.md:211-218`). The only stated guarantee runs the other way: if `startingDeadlineSeconds` is unset or large and `concurrencyPolicy: Allow` is used, Jobs "will always run at least once" (`:224-226`).

- **concurrencyPolicy** (configuration choice; `:128-143`):
  - `Allow` is the default.
  - `Forbid` skips a new run while the previous one is still running.
  - `Replace` replaces the running Job.
  - The policy applies only to Jobs from the same CronJob.
  - For hours-long nightly runs, use `Forbid`, and decide whether a skipped night is acceptable.
- **startingDeadlineSeconds:**
  - Values under 10 s may never schedule, because the controller checks every 10 s (`:228-230`).
  - If more than 100 schedules are missed, the controller does not start the Job (`:233-237`).
  - When the field is set, missed runs are counted only inside that window (`:239`).
  - Under `Forbid`, a run that collides with a running Job counts as missed (`:241`).
- **Time zone:** without `.spec.timeZone`, the schedule uses kube-controller-manager's local time zone. Set an explicit name such as `Etc/UTC` (`:176-188`). `TZ`/`CRON_TZ` inside `schedule` are rejected (`:193-201`).
- **Duplicate detection:** v1.32 Jobs carry the `batch.kubernetes.io/cronjob-scheduled-timestamp` annotation (`:220-222`; `reference/labels-annotations-taints/_index.md:1484-1495`).

## 2. Job failure and time limits

| Setting | Behaviour | Source |
|---|---|---|
| `restartPolicy` | Only `Never` or `OnFailure` is allowed in a Job | `concepts/workloads/controllers/job.md:209-221` |
| `backoffLimit` | Default 6. Failed Pods are recreated with backoff 10 s, 20 s, 40 s…, capped at 6 min | `job.md:358-375` |
| `activeDeadlineSeconds` | Counts the whole Job's duration. When reached, Pods are terminated and the Job fails with `DeadlineExceeded` | `job.md:627-632` |
| `ttlSecondsAfterFinished` | After a Job finishes (Complete or Failed), it can be deleted with its Pods. If unset, it is never deleted automatically | `job.md:737-778`; `reference/kubernetes-api/workload-resources/job-v1.md:101-103` |

- **How retries are counted:** with `Never`, each failed Pod counts. With `OnFailure`, container restarts inside Pending or Running Pods also count, and the Pod is terminated when the limit is reached, which hurts debugging. That makes `Never` the better choice (`job.md:367-382`).
- **Which limit wins:** `activeDeadlineSeconds` takes precedence over `backoffLimit` (`job.md:634-636`).
- **Pitfall:** both the Job and the Pod template have an `activeDeadlineSeconds` field, so set it at the Job level (`job.md:655-656`).
- **No automatic retry:** a failed Job is permanent and needs manual action (`job.md:659-663`).
- **Not established:** whether a Pod that is preempted or evicted counts against `backoffLimit`. Test this.

## 3. Keeping batch Pods on batch nodes

**Use both mechanisms.** A taint plus a toleration only lets the batch Pods onto the tainted nodes. They can still land "as well as any other nodes." To keep them *only* on batch nodes, also label those nodes and add a required node affinity. The docs suggest an admission controller to inject both (`concepts/scheduling-eviction/taint-and-toleration.md:176-191`).

- **Required vs. preferred affinity:** `requiredDuringScheduling…` is a hard rule. `preferred…` is not: the scheduler still places the Pod if no node matches (`concepts/scheduling-eviction/assign-pod-node.md:103-115`).
- **NoSchedule:** affects only new placements. Pods already running when the taint is added stay (`taint-and-toleration.md:152-155`).
- **NoExecute:** also evicts running Pods that don't tolerate the taint. A toleration without `tolerationSeconds` stays bound forever. With `tolerationSeconds`, the Pod stays that long and is then evicted (`:157-174`).
- **Recommendation:** use `NoSchedule` for the dedication itself. Use `NoExecute` only for planned draining.
- **Default tolerations:** Pods get automatic 300 s tolerations for `not-ready`/`unreachable` (`:275-283`).

## 4. Priority and preemption

- **PriorityClass:** a cluster-scoped object. Its value can be up to 1,000,000,000, and names cannot start with `system-` (`concepts/scheduling-eviction/pod-priority-preemption.md:51-66`). Give batch work a low class and interactive services a higher one.
- **preemptionPolicy:** defaults to `PreemptLowerPriority`. With `Never`, a Pod is queued ahead of lower-priority Pods but cannot preempt them, and it can still be preempted itself (`:103-128`). A `Never` batch class is reasonable.
- **Victims get graceful termination:** they receive their full grace period (default 30 s) and are then killed. This delays the preemptor (`:217-228`, `:311-316`).
- **Batch work is lost on preemption:** an hours-long batch Pod that is preempted loses its work. Checkpointing and idempotency are application requirements.
- **PDBs are not guaranteed:** PDBs are honored only best-effort. If no other victims exist, Pods are preempted despite their PDBs (`:230-238`).
- **QoS is ignored:** preemption does not consider QoS (`:343-353`).

## 5. ResourceQuota on CPU and memory

- **What Pods must declare:**
  - If the quota sets `requests.cpu`/`requests.memory`, every incoming container must declare requests.
  - If it sets `limits.*`, every container must declare limits (`concepts/policy/resource-quotas.md:462-469`).
  - A Pod that doesn't may be rejected. A LimitRange can supply defaults (`:40-61`).
- **Pods over the quota:** a request that would exceed the quota fails with `403 FORBIDDEN` (`:37-38`).
- **Existing Pods:** "Neither contention nor changes to quota will affect already created resources" (`:77`). A new quota does not evict running Pods.
- **Shared capacity:** if the quotas add up to more than the cluster's capacity, contention is first-come-first-served (`:74-75`).
- **Job retries:** for a Job, rejected Pod creation means the Pods are simply not created. How the Job surfaces that is **not established** here.

## 6. ConfigMap edits during the day

| How the Job consumes it | Sees the edit? | Source |
|---|---|---|
| Mounted volume | Yes, eventually. Delay is the kubelet sync period plus cache propagation (watch by default) | `concepts/configuration/configmap.md:191-204` |
| Mounted volume, TTL-cache example | Up to about 1 min + 1 min. Updating a Pod annotation forces an immediate refresh | `tasks/configure-pod-container/configure-pod-configmap.md:743-756` |
| `subPath` mount | Never | `configmap.md:208-209`; `concepts/storage/volumes.md:203-204` |
| Environment variables | Never; needs a Pod restart | `configmap.md:206` |
| Immutable ConfigMap | Can't be edited, only deleted and recreated; recreate the Pods | `configmap.md:299-328` |

**Risk:** a long-running Pod with a volume mount can pick up a half-day edit in the middle of a run. **Recommendation:** use versioned, immutable ConfigMaps that are switched between runs, or read settings once at startup.

## 7. Node memory-pressure eviction

- **Order:** BestEffort and Burstable Pods using more than their requests go first, ranked by priority and then by how far they exceed their requests. Guaranteed Pods and Burstable Pods under their requests go last, by priority (`concepts/scheduling-eviction/node-pressure-eviction.md:318-336`).
- **Pods within requests are safe:** Pods using less than their requests are not evicted, even if their priority is low (`pod-priority-preemption.md:366-369`).
- **No PDBs or grace period:** the kubelet does **not** honor PDBs or `terminationGracePeriodSeconds`.
  - Soft thresholds use `eviction-max-pod-grace-period`.
  - Hard thresholds use 0 s (`node-pressure-eviction.md:31-36`).
- **Recommendation:** set batch memory requests equal to limits.

## 8. Restricted Pod Security Standard

- **What `restricted` requires** (`concepts/security/pod-security-standards.md:313-456`), on top of everything in baseline:
  - only the listed volume types
  - `allowPrivilegeEscalation: false`
  - `runAsNonRoot: true`, and no `runAsUser: 0`
  - an explicit seccomp profile (`RuntimeDefault`/`Localhost`)
  - drop `ALL` capabilities, adding back only `NET_BIND_SERVICE`
- **The three modes:**
  - `enforce` *prohibits* creating Pods that don't comply (`reference/labels-annotations-taints/_index.md:2369-2382`).
  - `audit` allows the Pod but records the violation in audit logs.
  - `warn` allows the Pod but returns a warning to the user immediately (`_index.md:2400-2413`; `tasks/configure-pod-container/migrate-from-psp.md:262-266`).
- **Rollout:** first run `kubectl label --dry-run=server`, which reports existing Pods that violate the level (`migrate-from-psp.md:247-257`). Pin `enforce-version` (`_index.md:2384-2396`).
- **System namespaces:** the tutorial exempts `kube-system`, so "everywhere" is not literally achievable (`tutorials/security/cluster-level-pss.md:171-180`).
- **New namespaces:** cluster defaults can cover namespaces without labels (`migrate-from-psp.md:311-320`).

## 9. ServiceAccount credentials

- **Default behaviour:** unless `automountServiceAccountToken` is `false` on either the ServiceAccount or the Pod, admission adds a token volume at `/var/run/secrets/kubernetes.io/serviceaccount` (`reference/access-authn-authz/service-accounts-admin.md:396-417`).
- **How to turn it off:** set `automountServiceAccountToken: false` on a dedicated ServiceAccount, on the Pod spec, or both. If both are set, the Pod spec takes precedence (`tasks/configure-pod-container/configure-service-account.md:67-100`).
- **Recommendation:** use one batch ServiceAccount per team with automount off. A Pod that really needs API access opts back in.
- **Not covered:** the restricted standard does not police token mounting. Use RBAC to limit what any mounted token can do.

## 10. Rollout and validation checklist

1. **Security first.** Label every team namespace `audit`/`warn=restricted`, then dry-run `enforce`, fix the violations, and enforce with a pinned version (Q8). Create per-team ServiceAccounts with automount off (Q9).
2. **Quota prerequisites.** Add a LimitRange with defaults before creating the CPU/memory ResourceQuota. Size the quota to fit retries plus overlapping runs (Q5).
3. **Node isolation.** Apply a `NoSchedule` taint, a node label, and a toleration plus required affinity, injected by admission or templates. Confirm that interactive Pods are rejected from batch nodes (Q3).
4. **Priority.** Create a low batch PriorityClass, possibly with `preemptionPolicy: Never`, and a higher interactive class. Keep batch grace periods short (Q4).
5. **CronJob and Job spec:**
   - `timeZone`
   - `concurrencyPolicy: Forbid`
   - `startingDeadlineSeconds` of at least 10 s, sized to your tolerance
   - `restartPolicy: Never`
   - explicit `backoffLimit`
   - Job-level `activeDeadlineSeconds` above the worst-case runtime
   - `ttlSecondsAfterFinished` (Q1–Q2)
6. **Config.** Use immutable, versioned ConfigMaps or a volume mount without `subPath`. Don't rely on mid-run edits (Q6).
7. **Memory.** Set batch requests equal to limits to lower eviction risk (Q7).
8. **Monitoring.** Alert on Jobs that fail with `DeadlineExceeded`/`BackoffLimitExceeded`, on missed schedules, and on duplicate scheduled timestamps.

**Limits that still need application or cluster validation (not guaranteed by these docs):**
- **Idempotency:** whether the report tolerates duplicate or missed runs. CronJob is only approximate (Q1).
- **Restarts and checkpointing:** whether the work survives restarts after preemption, eviction or `activeDeadlineSeconds`, and whether preemption or eviction counts against `backoffLimit` (not established).
- **Preemption wait:** how long interactive Pods wait for victims during real graceful termination (Q4).
- **Quota sizing:** whether the quotas leave room for retries and `Forbid`/`Allow` overlap without 403 rejections (Q5).
- **Config propagation:** the actual delay in this cluster's kubelet cache mode (Q6).
- **Eviction thresholds:** this cluster's soft/hard eviction settings, which decide whether eviction is abrupt (Q7).
- **Images:** whether every image runs as non-root under seccomp `RuntimeDefault` with all capabilities dropped (Q8).
- **Admission injection:** how taints and affinity get injected. The docs name a custom admission controller but provide none (Q3).