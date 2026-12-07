I've read the relevant docs. Here is the memo.

---

# Decision memo: shared-cluster batch platform (Kubernetes v1.32 docs)

**Verdict:** The design can be built, but several of its core assumptions are not guaranteed by the docs. The biggest gaps:
- A CronJob does not promise exactly one run per schedule.
- Preemption cannot free space on nodes that interactive Pods are not allowed to use.
- Node-pressure eviction ignores PodDisruptionBudgets and grace periods.
- Live ConfigMap edits reach running Pods differently depending on how they consume them.

Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs. All paths are relative to `docs/`.

## 1. CronJob: is there exactly one Job per schedule?
No. **[G]** A CronJob creates a Job only "approximately once" per schedule. Sometimes it creates two Jobs, sometimes none, so Jobs must be idempotent (`concepts/workloads/controllers/cron-jobs.md:213-217`). The only "at least once" statement needs `startingDeadlineSeconds` unset or large **and** `concurrencyPolicy: Allow` (223-225).
- **concurrencyPolicy:**
  - `Allow` (the default) lets runs overlap.
  - `Forbid` skips a new run while the previous one is still running. When the previous run finishes, the starting deadline may still trigger the skipped run.
  - `Replace` replaces the running Job with a new one.
  - The policy only covers Jobs from the same CronJob (130-143).
  - **[C]** For runs that can last hours, use `Forbid`. `Replace` would kill a report partway through.
- **startingDeadlineSeconds:** if a run can't start within the deadline, it is skipped and counted as failed. With no value set, there is no deadline (109-126). Values under 10 s may never fire, because the controller checks every 10 s (227-229).
- **Missed schedules:** if more than 100 schedules were missed, the controller does not start the Job. With a deadline set, it only counts misses inside that window (232-248). A run skipped under `Forbid` counts as missed (240). After a suspension ends, missed runs start immediately unless a deadline is set (156-160).
- **Time zone:** without `.spec.timeZone`, the schedule uses the kube-controller-manager's local time zone. **[C]** Set `timeZone` explicitly, for example `Etc/UTC`. Putting `TZ`/`CRON_TZ` inside the schedule string is rejected (176-199).
- **[N]** How daylight-saving changes affect a nightly schedule is not documented.

## 2. Job failure and time limits
- **restartPolicy:**
  - `OnFailure` restarts the container in place.
  - `Never` makes the Job controller create a new Pod (`concepts/workloads/controllers/job.md:316-330`).
  - Even with parallelism and completions both set to 1, the program may start twice (340-342).
- **backoffLimit:** defaults to 6. Retries use exponential back-off (10 s, 20 s, 40 s …) capped at 6 minutes (362-365). The count is either failed Pods or, with `OnFailure`, container restarts (367-374). With `OnFailure`, reaching the limit terminates the Pod, which makes debugging harder (376-381).
- **activeDeadlineSeconds:** covers the whole Job, however many Pods it creates. When it is reached, running Pods are terminated and the Job fails with `DeadlineExceeded`. It **takes precedence over backoffLimit** (628-636). Set it on the Job spec, not the Pod template (657-658).
- **Which limit wins:** whichever is reached first ends the Job, and the deadline stops further retries even if retries remain. Either way the failure is permanent and the Job is never restarted automatically (660-663).
- **Preempted or evicted Pods** count toward `backoffLimit` by default. A `podFailurePolicy` with `Ignore` on `DisruptionTarget` can exclude them, but it requires `restartPolicy: Never` (`job.md:332-334, 476, 505, 516-517`). **[C]** Recommended, because batch Pods are designed to be preempted.
- **ttlSecondsAfterFinished:** deletes finished Jobs, `Complete` or `Failed`, together with their Pods. If unset, the TTL controller never cleans them up (741-775). CronJob history limits also prune old Jobs: 3 successful and 1 failed by default (`cron-jobs.md:164-171`). **[C]** Keep the TTL long enough to collect logs from failed runs.

## 3. Keeping batch Pods on batch nodes
- **Taints repel; affinity attracts.**
  - A `NoSchedule` taint blocks new Pods that lack a matching toleration, but does not evict Pods already running (`concepts/scheduling-eviction/taint-and-toleration.md:108-110`).
  - `NoExecute` also evicts running Pods that don't tolerate it, after `tolerationSeconds` if one is set (99-106, 157-174).
- A toleration only *allows* a Pod onto tainted nodes; it can still land anywhere. For dedicated nodes you need **both** a taint on the nodes and required node affinity on a matching label (181-191).
- **[C]** Use a taint plus a toleration plus `requiredDuringSchedulingIgnoredDuringExecution` (`concepts/scheduling-eviction/assign-pod-node.md:109-119`). `preferred` affinity and `PreferNoSchedule` are soft only (112-114; taint doc 112-115).
- **Caveats:** setting `nodeName` directly bypasses taint checks (taint doc 65-71). Affinity is ignored once a Pod is running (assign doc 117-118). **[C]** Use `NoSchedule` for the initial rollout, so existing Pods aren't evicted.

## 4. Priority and preemption
- **[C]** Give interactive services a high-value PriorityClass and batch a low one. Values can go up to 1 billion. Pods with no class get the `globalDefault` value, or 0 if none is set (`concepts/scheduling-eviction/pod-priority-preemption.md:62-73`). Adding a default class does not change existing Pods (83-85).
- **preemptionPolicy:**
  - `PreemptLowerPriority` is the default.
  - `Never` lets a Pod jump the queue without evicting anything (103-127).
  - **[C]** Batch can use `Never`. Interactive services must keep the default so they can preempt.
- **Victims** get their graceful termination period, 30 s by default, and are then killed (216-228, 313-316). The preemptor may still not land on the freed node (203-212).
- **PodDisruptionBudgets:** honored only on a best-effort basis. Preemption still happens if every option would violate a PDB (230-238).
- **Design flaw [N→risk]:** preemption looks for a node where removing lower-priority Pods would let the pending Pod fit. The pending Pod must still meet all its scheduling requirements there (187-194). Interactive Pods do not tolerate the batch taint, so evicting batch Pods on batch nodes never helps them. Yielding only works on nodes both groups can use. Decide whether batch should also run on shared nodes.
- **[C]** Quota can be scoped to a PriorityClass to stop teams from claiming the high class (`concepts/policy/resource-quotas.md:281-291, 615-636`).

## 5. ResourceQuota
- **[G]** With a CPU or memory quota in place, every new Pod must specify requests or limits for that resource, or it may be rejected (`concepts/policy/resource-quotas.md:39-53`). **[C]** Add a LimitRange to set defaults (59-60).
- **[G]** A request that would go over quota fails with `403 FORBIDDEN` (36-37). When quotas add up to more than the cluster's capacity, contention is first come, first served (74-75).
- **[G]** "Neither contention nor changes to quota will affect already created resources" (77), so a new quota leaves running Pods alone.
- Quota does not restrict nodes (612-613).
- **[N]** How a Job behaves when its Pods are repeatedly rejected by quota is not covered by these sections.

## 6. ConfigMap edits
- **Mounted volume:** updates arrive eventually. The delay can be the kubelet sync period plus cache propagation (`concepts/configuration/configmap.md:191-203`; `tasks/configure-pod-container/configure-pod-configmap.md:745-751`).
- **subPath mount:** never receives updates (`configmap.md:208`; task doc 757).
- **Environment variables:** never update; the Pod must restart (`configmap.md:205`).
- **Immutable ConfigMaps:** data cannot change and the flag cannot be reverted. You can only delete and recreate, and Pods should be recreated too (299-328).
- **Implication:** a report running for hours may see daytime edits halfway through (volume) or never see them (env or subPath). **[C]** Read settings once at start, or use versioned immutable ConfigMaps that each run references by name. Updating the CronJob template only affects new Jobs (`cron-jobs.md:203-209`).

## 7. Node memory pressure
- **Eviction order:**
  1. Pods using more than their requests, ranked by priority and then by how far over they are.
  2. Guaranteed Pods, and Burstable Pods under their requests, last, by priority (`concepts/scheduling-eviction/node-pressure-eviction.md:318-336`).
- **PDBs and grace periods:** **[G]** the kubelet ignores both PDBs and `terminationGracePeriodSeconds`. Soft thresholds use `eviction-max-pod-grace-period`; hard thresholds use 0 s (32-36).
- **[C]** Set batch requests close to actual usage, so batch Pods aren't evicted before interactive ones on shared nodes. Expect sudden kills; Section 2's `podFailurePolicy` keeps them from using up retries.
- **[N]** The OOM killer can act before the kubelet does (434-459).

## 8. Restricted Pod Security Standard
- **Requirements:** everything in Baseline, plus:
  - only the allowed volume types (configMap, csi, downwardAPI, emptyDir, ephemeral, PVC, projected, secret);
  - `allowPrivilegeEscalation: false`;
  - `runAsNonRoot: true`, and `runAsUser` not set to 0;
  - seccomp `RuntimeDefault` or `Localhost` (a missing profile is not allowed);
  - drop `ALL` capabilities, adding back at most `NET_BIND_SERVICE` (`concepts/security/pod-security-standards.md:299-455`).
- If any container fails these checks, the whole Pod is rejected (306-311).
- **Modes:**
  - `enforce` blocks non-compliant Pods.
  - `audit` allows them and records an annotation.
  - `warn` allows them and returns a warning. Warnings also appear for workloads with Pod templates, such as Jobs (`reference/labels-annotations-taints/_index.md:2369-2449`).
- **[C]** Pin `*-version` (2385-2396). Check existing Pods with a trial label first; applying the label warns about existing violators (`tutorials/security/cluster-level-pss.md:117-150`).
- **Important:** `enforce` checks Pods, not Jobs. A non-compliant CronJob is accepted, but its Pods are rejected at run time. **[N]** The Pod Security admission concept page is not in this corpus.

## 9. API credentials
- **[G]** By default, Pods receive a short-lived, rotating token for their ServiceAccount, mounted as a projected volume (`concepts/security/service-accounts.md:141-152`).
- **[C]** Set `automountServiceAccountToken: false` on the ServiceAccount, on the Pod, or both. The Pod setting wins (`tasks/configure-pod-container/configure-service-account.md:67-100`; `service-accounts.md:154-156`).
- **[C]** Use a dedicated ServiceAccount per team with minimal RBAC (`service-accounts.md:118-125`). The `default` ServiceAccount has only discovery permissions (62-67).
- Tokens are revoked 60 s after the deletion timestamp (`configure-service-account.md:61-65`).

## 10. Prioritized rollout and validation checklist
1. **Pod Security:** label namespaces `warn` + `audit` restricted with a pinned version. Fix CronJob Pod templates, then switch to `enforce` (Q8).
2. **Credentials:** turn off token automounting on each team's ServiceAccount, and turn it on only per Pod where needed (Q9).
3. **Quota:** add a LimitRange with defaults before the CPU/memory ResourceQuota. Scope quota for the high PriorityClass (Q5, Q4).
4. **Placement:** use a `NoSchedule` taint plus required node affinity, injected by admission or templates (Q3).
5. **Priority:** create the PriorityClasses. Decide where batch shares nodes with interactive services, or accept that yielding happens only there (Q4).
6. **Job spec:**
   - `Forbid`, an explicit `timeZone`, and a `startingDeadlineSeconds` of 10 s or more;
   - `restartPolicy: Never`, a `podFailurePolicy` that ignores `DisruptionTarget`, and a sensible `backoffLimit`;
   - an `activeDeadlineSeconds` below the schedule interval, and a TTL;
   - idempotent output (Q1, Q2).
7. **Configuration:** each run gets a versioned immutable ConfigMap, or reads settings once at start (Q6).

**Still to validate (not guaranteed by these docs):**
- How long volume-mounted ConfigMap updates actually take with your kubelet's sync and cache settings (`configmap.md:198-203`).
- Whether hours-long reports survive preemption with the 30 s default grace period, and whether checkpointing is needed (`pod-priority-preemption.md:313-316`).
- Whether hard-eviction thresholds and OOM kills on batch nodes are acceptable, given that PDBs offer no protection (`node-pressure-eviction.md:32-36, 434-459`).
- Duplicate or skipped CronJob runs and controller downtime of more than 100 missed schedules. The application must handle these itself (`cron-jobs.md:213-217, 232-235`).
- Whether summed team quotas exceed real batch-node capacity, since contention is first come, first served (`resource-quotas.md:74-75`).
- Daylight-saving behaviour of nightly schedules, and how Jobs behave when quota rejects their Pods: neither is documented here.