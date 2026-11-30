# Decision memo: shared-cluster batch platform (Kubernetes v1.32 docs)

**Verdict:** The design can work, but the documents guarantee less than it assumes. CronJob scheduling is approximate. Preemption treats PDBs as best effort. Node-pressure eviction ignores both PDBs and the grace period. ConfigMap updates reach Pods in different ways depending on how they are consumed. Each point below is labelled **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, or **[N]** not established by these docs. Paths are relative to `docs/`.

## 1. CronJob: exactly one Job per schedule?

No. **[G]** A CronJob creates a Job "approximately once" per schedule time. In some cases it creates two Jobs or none, so Jobs must be idempotent (`concepts/workloads/controllers/cron-jobs.md:213-217`). With `startingDeadlineSeconds` unset or large and `concurrencyPolicy: Allow`, Jobs "will always run at least once" (`:223-225`). That is at-least-once, not exactly-once.

- **concurrencyPolicy [C]:** `Allow` is the default. `Forbid` skips the new run while the previous one is still running. `Replace` replaces the running Job (`:130-140`). The policy only covers Jobs from the same CronJob (`:142-143`). Hours-long runs make `Forbid` the sensible choice. Under `Forbid`, a skipped run counts as missed (`:240`), and when the earlier run finishes, `startingDeadlineSeconds` can still produce a late run (`:135-138`).
- **startingDeadlineSeconds [C]:** a run that cannot start within the deadline is skipped and treated as failed. With the field unset there is no deadline (`:109-126`). Values under 10 s may never schedule because the controller checks every 10 s (`:228`).
- **Missed schedules [G]:** with more than 100 missed schedules the controller does not start the Job. Setting `startingDeadlineSeconds` limits the counting window to that deadline (`:232-248`). Suspended runs count as missed and can fire right after unsuspend if no deadline is set (`:156-160`).
- **Time zone [C]:** without `.spec.timeZone`, the schedule uses the kube-controller-manager's local time zone (`:180-186`). `CRON_TZ`/`TZ` inside `schedule` is unsupported and fails validation since 1.29 (`:194-199`). Set `timeZone` explicitly.
- Edits to the CronJob affect only new Jobs (`:205-209`).

## 2. Job failure and runtime limits

**[G]** With `restartPolicy: OnFailure` the container restarts in the same Pod. With `Never`, a failed Pod is replaced by a new one (`concepts/workloads/controllers/job.md:318-330`). Each Pod failure counts toward `backoffLimit`, which defaults to 6. Retries back off 10 s, 20 s, 40 s and so on, capped at 6 min (`:332`, `:362-365`). Under `OnFailure`, container restarts in Pending or Running Pods also count (`:367-374`). Even with parallelism 1, the same program "may sometimes be started twice" (`:340-342`).

**Which limit wins:** "`activeDeadlineSeconds` takes precedence over its `backoffLimit`." When the deadline is reached, running Pods are terminated and the Job fails with `DeadlineExceeded`, even if retries remain (`:628-636`). Set the field on the Job spec, not on the Pod template, which has its own field (`:657-658`). Both limits cause a permanent failure; nothing restarts the Job automatically (`:660-663`). In v1.31 and later the terminal condition is added only after all Pods have terminated, so `terminationGracePeriodSeconds` delays it (`:689-712`).

`ttlSecondsAfterFinished` [C] applies only after the Job finishes (`Complete` or `Failed`). It then deletes the Job and its Pods together. If the field is unset, the TTL controller never cleans up the Job (`:741-775`). It does not limit runtime. A short TTL also deletes failed Pods before anyone can debug them. `OnFailure` makes debugging harder still (`:377-381`), so choose `Never`.

## 3. Placing batch Pods on batch nodes

Use **both** mechanisms. Taints keep other Pods off the batch nodes. A toleration only *permits* a Pod to land on those nodes; it does not keep it there. To keep batch Pods *only* on batch nodes, add a matching node label and require it with node affinity (`concepts/scheduling-eviction/taint-and-toleration.md:178-191`). Required node affinity works like `nodeSelector` (`concepts/scheduling-eviction/assign-pod-node.md:105-115`). "IgnoredDuringExecution" means later label changes do not evict running Pods (`:117`).

- **NoSchedule [G]:** blocks new Pods that lack a toleration. Pods already running stay (`taint-and-toleration.md:108-110`).
- **NoExecute [G]:** also evicts running Pods that do not tolerate the taint. `tolerationSeconds` limits how long a tolerating Pod stays (`:99-106`, `:157-174`).
- `PreferNoSchedule` is not guaranteed (`:112-115`).
- **[P]** Setting `.spec.nodeName` bypasses NoSchedule (`:65-71`). Teams could also add the toleration themselves. The docs suggest an admission controller to add tolerations and affinity (`:183-190`). Whether teams can be stopped from adding the toleration is not covered **[N]**.

## 4. Priority and preemption

**[C]** Give interactive services a higher PriorityClass than batch. The default `preemptionPolicy: PreemptLowerPriority` lets the higher-priority Pods preempt batch Pods (`concepts/scheduling-eviction/pod-priority-preemption.md:123-127`). Batch can use `preemptionPolicy: Never` so it never preempts others, but it can still be preempted (`:107-121`). A Pod that names a missing PriorityClass is rejected (`:151-154`). Only one PriorityClass may set `globalDefault` (`:68-72`).

**[G]** Preemption victims get their graceful termination period. This delays scheduling of the preempting Pod, and the preemptor may end up on a different node (`:203-228`). **PDBs are best effort:** if no victim can be chosen without violating a PDB, preemption still happens (`:230-238`). Preempted batch Pods count as Pod failures against `backoffLimit` unless a `podFailurePolicy` handles them (`job.md:332-334`, `:470-479`).

## 5. ResourceQuota on CPU and memory

**[G]** With a CPU or memory quota in place, every new Pod must specify requests or limits for that resource or risk rejection. A LimitRange can supply defaults (`concepts/policy/resource-quotas.md:39-60`). If the quota sets `requests.*`, every container needs an explicit request. If it sets `limits.*`, every container needs a limit (`:467-468`). A request that would exceed the quota fails with `403 FORBIDDEN` (`:36-37`). For a Job, this means the Job controller cannot create the Pod; the docs do not say how a CronJob surfaces that failure **[N]**. "Neither contention nor changes to quota will affect already created resources" (`:77`), so a new quota does not touch running Pods. When the quotas add up to more than cluster capacity, contention is resolved first-come-first-served (`:74-75`). A quota does not reserve node capacity **[N]**.

## 6. ConfigMap edits

- **Volume mount [G]:** updates arrive "eventually". The delay is up to the kubelet sync period plus cache propagation delay (`concepts/configuration/configmap.md:191-203`). The application must re-read the file itself **[N]**.
- **subPath mount [G]:** gets no updates (`:207-209`).
- **Environment variables [G]:** never update; the Pod must restart (`:205`).
- **Immutable ConfigMap [C]:** setting `immutable: true` cannot be undone (`:299-325`).

A Job that runs for hours may read different settings at different times, depending on how it consumes them. Recommendation: put a versioned, immutable ConfigMap name in the CronJob template, so each run captures one consistent snapshot (`cron-jobs.md:205-208`).

## 7. Node memory pressure

**[G]** Eviction order: first, Pods whose usage exceeds their requests, ordered by Priority and then by how far over their requests they are. Last, Pods using less than their requests, ordered by Priority (`concepts/scheduling-eviction/node-pressure-eviction.md:323-336`). QoS class is not the ranking input (`:338-343`). The kubelet ignores **both PDBs and `terminationGracePeriodSeconds`**. Soft thresholds use `eviction-max-pod-grace-period`; hard thresholds use 0 s (`:32-36`). Evicted Pods are marked `Failed` (`:26-27`), which consumes `backoffLimit`. Batch Pods with requests equal to limits (Guaranteed QoS) lower the eviction risk.

## 8. Restricted Pod Security Standard

**[G]** Restricted includes everything in Baseline, plus:
- an allowed list of volume types (configMap, csi, downwardAPI, emptyDir, ephemeral, …)
- `allowPrivilegeEscalation: false`
- `runAsNonRoot: true`, and no `runAsUser: 0`
- a `RuntimeDefault` or `Localhost` seccomp profile
- dropping `ALL` capabilities, adding back only `NET_BIND_SERVICE`

(`concepts/security/pod-security-standards.md:299-455`). If any container fails a check, the whole Pod fails (`:306-310`).

**Modes [G]:** `enforce` prohibits non-compliant Pods. `audit` allows them but annotates them. `warn` allows them but returns a warning, including when objects that contain Pod templates, such as Jobs, are created (`reference/labels-annotations-taints/_index.md:2369-2380`, `:2401-2413`, `:2434-2448`). The security checklist recommends rolling out gradually through warn and audit before enforce (`concepts/security/security-checklist.md:128-136`). Enforce runs on **Pod** creation, so a non-compliant CronJob is still accepted and its Pods are rejected at run time. That is why warn is essential. The concept page linked for modes is not in this corpus **[N]**.

## 9. ServiceAccount credentials

**[C]** Set `automountServiceAccountToken: false` on the ServiceAccount or on the Pod. When both set it, the Pod spec wins (`tasks/configure-pod-container/configure-service-account.md:67-100`). Mounted credentials are revoked 60 s after the Pod's deletionTimestamp (`:61-65`). Where a token is needed, projected tokens have bounded lifetimes (`:211-216`). Use a dedicated ServiceAccount per workload rather than `default` (`:102-104`). RBAC scoping is not covered here **[N]**.

## 10. Prioritized rollout checklist

1. Label namespaces `warn=restricted` and `audit=restricted`, then render the CronJob Pod templates and fix violations. Move to `enforce` only after that.
2. Create dedicated batch ServiceAccounts with `automountServiceAccountToken: false`, and set the same on Pods.
3. Taint batch nodes `NoSchedule` (add `NoExecute` only after the tolerations are verified), label them, and use admission to add tolerations and required affinity.
4. Create the PriorityClasses: interactive high; batch low with `preemptionPolicy: Never`.
5. Add a LimitRange plus ResourceQuota per namespace. Give batch Pods requests equal to limits.
6. CronJob: explicit `timeZone`, `concurrencyPolicy: Forbid`, `startingDeadlineSeconds` ≥ 10 s and shorter than the schedule interval.
7. Job: `restartPolicy: Never`, `backoffLimit`, `activeDeadlineSeconds` on the Job spec, a TTL long enough for debugging, and a `podFailurePolicy` so preemption and eviction do not use up retries.
8. Make the job idempotent and give it a checkpoint so restarted runs resume (`job.md:328-330`).
9. Use versioned, immutable ConfigMaps referenced from the template.

**Limits that need validation, not assumption:**
- (a) Whether the report is truly idempotent when a run is duplicated or skipped.
- (b) The real ConfigMap propagation delay with your kubelet sync period and cache settings.
- (c) Whether a hard-eviction (0 s) or preemption kill corrupts partial output.
- (d) Whether quotas fit inside actual batch-node capacity.
- (e) The controller-manager time zone and clock skew.
- (f) Whether teams can bypass placement by adding tolerations or setting `nodeName`.
- (g) That the backoff and deadline values fit the observed failure rates and run times.