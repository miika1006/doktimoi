Evidence gathered; writing the memo.

# Decision memo: shared-cluster batch platform (Kubernetes v1.32 docs)

**Key:** **G** = guaranteed by the docs · **C** = configuration choice · **P** = prerequisite · **N** = the docs don't establish it. All paths are under `docs/`.

**Verdict:** The design can work, but four parts of it won't hold up as currently described:
- CronJob runs are at-least-once at best, not exactly once.
- Node-pressure eviction ignores PodDisruptionBudgets (PDBs) and grace periods.
- Hours-long batch Pods lose their work when they're preempted.
- Running Pods don't pick up ConfigMap edits made through environment variables or subPath mounts.

## 1. CronJob: exactly one Job per schedule?

**No (G).** "A CronJob creates a Job object approximately once per execution time… two Jobs might be created, or no Job might be created… the Jobs that you define should be _idempotent_" (`concepts/workloads/controllers/cron-jobs.md:213-217`). Separately, the Job itself may start the same program twice even with parallelism=1 (`concepts/workloads/controllers/job.md:340-342`).

- **concurrencyPolicy (C):** The options are `Allow` (the default), `Forbid` (skip the new run while the previous one is still running) and `Replace` (cron-jobs.md:130-140). The policy only applies to Jobs from the same CronJob (142-143). For hours-long runs, use `Forbid`. Under `Forbid`, a skipped run counts as missed (240).
- **startingDeadlineSeconds (C):** After the deadline passes, that run is skipped and counted as failed. If the field is unset, there is no deadline (109-123). Values under 10 s may never schedule because the controller only checks every 10 s (228). With `Forbid`, a run can still start late, after the previous Job finishes, if it is inside the deadline (136-138).
- **Missed schedules (G):** If more than 100 runs were missed, the controller does not start the Job and logs an error. When the deadline field is set, it counts misses only inside that window (232-248). At-least-once is documented only when the deadline is large or unset and the policy is `Allow` (223-225). That conflicts with `Forbid`, so you must choose between them.
- **Time zone (C):** Without `.spec.timeZone`, the schedule follows the kube-controller-manager's local time zone (180-186). `CRON_TZ`/`TZ` inside the schedule string is rejected from v1.29 (194-199). Set `timeZone` explicitly.
- Editing the CronJob affects new Jobs only (205-209). Suspended runs count as missed and may all start at once when you unsuspend, unless a starting deadline is set (156-160).

## 2. Job failure and time limits

- **restartPolicy (C):** With `OnFailure`, the container restarts inside the same Pod. With `Never`, the Job creates a new Pod (job.md:318-330). A `podFailurePolicy` requires `Never` (516-517).
- **backoffLimit (G):** The default is 6. Retries back off exponentially (10 s, 20 s, 40 s…), capped at 6 minutes. Failures are counted both as failed Pods and, under `OnFailure`, as container restarts (362-374). When the limit is hit, running Pods are terminated (623-626).
- **activeDeadlineSeconds (G):** Applies to the whole Job "no matter how many Pods are created". When it is reached, Pods are terminated and the Job fails with `DeadlineExceeded` (628-632).
- **Which wins:** The active deadline "takes precedence over its `.spec.backoffLimit`" (634-636), so whichever limit is reached first ends the Job. A failed Job never restarts automatically (660-663). Set the deadline on the Job spec, not on the Pod template (657-658).
- **ttlSecondsAfterFinished (C):** Deletes a finished Job and its Pods together. If unset, there is no TTL cleanup (741-775). The CronJob history limits (defaults 3 succeeded / 1 failed) also prune Jobs (cron-jobs.md:164-171). With a short TTL, failure evidence can be gone before anyone looks at it.
- v1.31+ adds the terminal condition only after all Pods have terminated, so `terminationGracePeriodSeconds` delays it (job.md:689-712).

## 3. Keeping batch Pods on batch nodes

You need both mechanisms:
- **Taints** repel Pods that don't tolerate them.
- **Required node affinity** attracts batch Pods to the batch nodes.

A toleration alone still lets batch Pods land on any node. The docs' dedicated-nodes pattern uses a taint, a matching label, and required affinity, ideally injected by an admission controller (`concepts/scheduling-eviction/taint-and-toleration.md:181-191`). `requiredDuringScheduling…` is a hard rule, and `IgnoredDuringExecution` means later label changes don't move Pods that are already running (`concepts/scheduling-eviction/assign-pod-node.md:109-119`).

- **NoSchedule:** Blocks new Pods that don't tolerate the taint and does not evict Pods already running (taint-and-toleration.md:108-110).
- **NoExecute:** Also evicts running Pods that don't tolerate it. A tolerating Pod stays for `tolerationSeconds` if set, otherwise forever (99-106, 157-174).
- **PreferNoSchedule:** Not guaranteed (112-115).

Recommendation (C): put `NoSchedule` on the batch nodes and add `NoExecute` once when you first carve out the pool, to clear out existing non-batch Pods.

**N:** Nothing in these docs stops a team from adding the toleration to its own Pods. That needs admission policy.

## 4. Priority and preemption

- **PriorityClass (C):** Values go up to 1 billion. Pods with no class get priority 0 unless a `globalDefault` exists. Adding a default does not re-prioritize existing Pods (`concepts/scheduling-eviction/pod-priority-preemption.md:62-89`). An unknown class name gets the Pod rejected (149-154).
- **Recommendation:** Give interactive services a higher class with the default `PreemptLowerPriority`. Give batch a lower class. `preemptionPolicy: Never` on batch keeps batch Pods from preempting others, but they can still be preempted (107-127).
- **Victims (G):** Preempted Pods get their graceful termination period, then are killed. There is a gap before the pending Pod schedules, and it may land on a different node (198-228).
- **PDBs:** "supported, but not guaranteed… best effort". Preemption goes ahead even when it violates a PDB (230-238).
- **Design gap:** Preemption only frees space on nodes where the pending Pod could actually schedule (242-244). If interactive Pods can't tolerate the batch taint, batch Pods can never make them yield. The two pools don't compete, so priority only matters where they share nodes. Also, a preempted Pod counts as a Pod failure against `backoffLimit` (job.md:325-332), unless you exclude disruptions with a `podFailurePolicy` (464-479).

## 5. ResourceQuota

- **What Pods must have (G/P):** With a `cpu`/`memory` quota, every new Pod must specify requests or limits for those resources, or it may be rejected. Use a LimitRange to supply defaults (`concepts/policy/resource-quotas.md:39-60`). A quota on `requests.*` or `limits.*` requires that value on every container (467-468).
- **Going over the quota:** Creation fails with `403 FORBIDDEN` (36-37). For a Job, the controller can't create Pods. The docs don't describe how that surfaces in Job status (**N**).
- **Existing Pods:** "Neither contention nor changes to quota will affect already created resources" (77).
- **Optional (C):** A quota scoped to a PriorityClass can cap batch separately (281-301).

## 6. ConfigMap edits

| How the ConfigMap is used | Do running Pods see edits? |
|---|---|
| Mounted volume | Eventually. Delay is up to the kubelet sync period plus cache delay; no fixed bound (`concepts/configuration/configmap.md:191-203`) |
| subPath mount | Never (208) |
| Environment variable | No, only after a Pod restart (205) |
| Immutable ConfigMap | Can't be edited; delete and recreate it, and recreate the Pods (299-328) |

For multi-hour Jobs, a mid-run edit can split one run's settings between old and new values. Recommendation (C): pick up settings once at start, or use per-run immutable, versioned ConfigMaps that the Job references by name.

## 7. Node memory pressure

- **Eviction order (G):** First, Pods whose usage exceeds their requests, ranked by priority and then by how far over they are. Last, Guaranteed Pods and Pods under their requests, ranked by priority (`concepts/scheduling-eviction/node-pressure-eviction.md:323-336`). QoS class itself isn't the ranking input (338-343).
- **PDBs and grace periods:** The kubelet ignores both PDBs and `terminationGracePeriodSeconds`. Soft thresholds use `eviction-max-pod-grace-period`; hard thresholds use 0 s (32-36). Low-priority batch Pods that run over their requests go first.

## 8. Restricted Pod Security Standard

**What Pods need:** Restricted includes all of Baseline, plus:
- volumes limited to configMap, csi, downwardAPI, emptyDir, ephemeral, PVC, projected and secret;
- `allowPrivilegeEscalation: false`;
- `runAsNonRoot: true` and no UID 0;
- seccomp `RuntimeDefault` or `Localhost`, where leaving it unset is forbidden;
- drop `ALL` capabilities, adding back only `NET_BIND_SERVICE`.

Sources: `concepts/security/pod-security-standards.md:299-448`. One container that fails makes the whole Pod fail (306-310).

**Modes** (`reference/labels-annotations-taints/_index.md`):
- `enforce` rejects Pod creation (2379-2380).
- `audit` allows the Pod but records the violation (2411-2413).
- `warn` allows the Pod but returns a warning, also for objects with Pod templates such as Jobs (2444-2448).

Enforce applies to Pods. A non-compliant CronJob is therefore accepted, and its Pods are rejected later at run time (**N**: the docs don't describe how that shows up in Job status). Labelling a namespace only warns about existing violating Pods (`tutorials/security/cluster-level-pss.md:136-150`). Pin `*-version` (2393-2396).

**N:** The Pod Security Admission page linked from the labels reference isn't in this corpus. Exemption details come only from the tutorial (170-207).

## 9. ServiceAccount credentials

Set `automountServiceAccountToken: false` on the ServiceAccount or on the Pod. The Pod setting wins (`tasks/configure-pod-container/configure-service-account.md:67-100`). Mounted tokens are time-bound and are revoked 60 s after the Pod's deletion timestamp (61-65, 209-212). Recommendation (C): create one ServiceAccount per team for batch with automount off.

**N:** The docs reviewed don't establish whether existing Pods change behavior when you flip the ServiceAccount setting.

## 10. Rollout and validation checklist

1. **PSS:** Label namespaces `warn`+`audit` restricted first and fix workloads, then `enforce` with a pinned version (§8).
2. **Admission/RBAC:** Inject batch tolerations and affinity; stop teams adding tolerations themselves (§3).
3. **Batch pool:** Add the taint and label, use required affinity, and run a one-time `NoExecute` sweep (§3).
4. **LimitRange + ResourceQuota** per namespace; set batch requests equal to limits to protect against node pressure (§5, §7).
5. **PriorityClasses:** Interactive higher; batch lower with `Never`. Decide whether the pools share any nodes (§4).
6. **Job spec:** `restartPolicy: Never`, `podFailurePolicy` that ignores disruptions, `backoffLimit`, `activeDeadlineSeconds`, a TTL longer than the time it takes to triage a failure, and `automountServiceAccountToken: false` (§2, §9).
7. **CronJob:** `timeZone`, `Forbid`, a `startingDeadlineSeconds` well over 10 s, and idempotent, checkpointing jobs (§1).
8. **Config:** Use versioned immutable ConfigMaps; no subPath (§6).

**Still needs validation; not guaranteed by these docs:**
- **ConfigMap propagation delay:** depends on kubelet sync and cache settings (configmap.md:200-203).
- **Kubelet eviction thresholds and max grace period:** whether batch work survives memory pressure (node-pressure-eviction.md:187-226).
- **Victims' grace period vs. checkpoint time:** preemption kills after the grace period (pod-priority-preemption.md:218-228).
- **Duplicate or missed CronJob runs under controller downtime or clock skew,** and whether the application is idempotent (cron-jobs.md:213-248).
- **How Job status reports quota 403s and PSS rejections** (**N**).
- **Whether teams can bypass placement without admission control** (**N**).

If you want to share this, I can publish it as a page.