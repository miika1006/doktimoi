# Decision memo: shared-cluster batch platform (Kubernetes v1.32 docs)

**Verdict:** The design is workable. It is not safe by default: several of its goals depend on configuration choices, and some depend on behavior these docs don't promise. In the citations, `docs/` is the corpus root and the numbers are line ranges.

**1. Exactly one Job per schedule? No.** A CronJob creates a Job "approximately once per execution time". The docs say two Jobs or no Job might be created, so Jobs must be idempotent (`concepts/workloads/controllers/cron-jobs.md:213-217`). The report should use the `batch.kubernetes.io/cronjob-scheduled-timestamp` annotation as its idempotency key (`:219-221`).
- **concurrencyPolicy** (`:130-143`): `Allow` is the default. `Forbid` skips a run while the previous one is still running. `Replace` stops the running Job and starts the new one. The policy only applies within one CronJob.
- **startingDeadlineSeconds:** a run that misses the deadline is skipped and treated as failed. If the field is unset there is no deadline (`:109-126`). Values under 10 s may never schedule (`:227-229`).
- **Missed schedules:** if more than 100 schedules were missed, the Job is not started (`:232-236`). With a deadline set, only that window is counted (`:238-248`). A run skipped under `Forbid` counts as missed (`:240`). Resuming a suspended CronJob that has no deadline starts the missed runs immediately (`:156-160`).
- **Time zone:** without `.spec.timeZone`, the schedule uses kube-controller-manager's local time zone (`:180-188`). `TZ`/`CRON_TZ` inside the schedule is rejected from 1.29 (`:192-201`).
- **Decision:** set `timeZone`, use `Forbid`, and set a deadline of a few hours.

**2. Failure and runtime limits.**
- **Failure retries:** by default each Pod failure counts toward `backoffLimit`. The default is 6, and retries back off 10 s, 20 s, 40 s and so on, capped at 6 minutes (`concepts/workloads/controllers/job.md:332-334,362-374`).
- **restartPolicy:** with `OnFailure`, container restarts also count, and the Pod is terminated once the limit is reached. `Never` keeps failed Pods for debugging (`:318-330,370-382`).
- **Which limit wins:** `activeDeadlineSeconds` takes precedence. It covers the whole Job, ends running Pods with `DeadlineExceeded`, and no further retries are made (`:628-636`). Both limits fail the Job permanently, and recovery is manual (`:660-663`).
- **Pitfall:** the Pod template has its own `activeDeadlineSeconds`, so set the field at the Job level (`:657-658`).
- **Cleanup:** `ttlSecondsAfterFinished` only deletes a Job after it finishes, cascading to its Pods. Unset means no TTL cleanup (`:741-775`). The CronJob history limits also apply (`cron-jobs.md:164-171`).
- **Disruptions:** a `podFailurePolicy` rule that ignores the `DisruptionTarget` condition keeps preemption and eviction from using up retries (`job.md:475-479,504-506`).
- **Duplicate starts:** a Pod may start twice even with parallelism 1 (`:340-342`).

**3. Node isolation: use both mechanisms.**
- **Taint plus toleration** keeps other Pods off the batch nodes. It does not keep batch Pods on them: tolerating Pods can still use any node (`concepts/scheduling-eviction/taint-and-toleration.md:181-191`).
- **Node affinity:** required affinity, or `nodeSelector`, keeps batch Pods on the batch nodes. It is `IgnoredDuringExecution`, so later label changes don't evict running Pods (`concepts/scheduling-eviction/assign-pod-node.md:105-119`).
- **NoSchedule vs NoExecute:** `NoSchedule` doesn't evict Pods already running on the node. `NoExecute` evicts Pods that don't tolerate the taint immediately, and tolerating Pods after `tolerationSeconds` if set (`taint-and-toleration.md:97-128,157-174`). `PreferNoSchedule` is only a preference (`:112-115`).
- **Labels:** use labels with the `node-restriction.kubernetes.io/` prefix and enable NodeRestriction, so kubelets can't relabel themselves (`assign-pod-node.md:60-68`).
- **Prerequisite:** something has to add the toleration and affinity to batch Pods. The docs suggest an admission controller (`taint-and-toleration.md:183-185`).

**4. Priority and preemption.**
- **Classes:** give interactive services a higher PriorityClass than batch. Pods without a class get priority 0, or the `globalDefault` class if one exists (`concepts/scheduling-eviction/pod-priority-preemption.md:51-73`). Adding a `globalDefault` doesn't change Pods that already exist (`:83-85`).
- **preemptionPolicy:** batch can use `preemptionPolicy: Never`. Batch Pods then can't evict others, but can still be preempted themselves (`:107-127`).
- **Graceful termination:** victims get their graceful termination period, so the high-priority Pod waits that long (`:216-228`). This conflicts with long batch grace periods.
- **PDBs:** honored on a best-effort basis only. If no other victims exist, PDBs are violated (`:230-238`).
- **Multi-tenancy risk:** teams could create Pods at high priority. Use ResourceQuota scoped to PriorityClass to prevent this (`:21-30`; `concepts/policy/resource-quotas.md:281-291`).
- **Interaction with isolation:** with strict node isolation, interactive Pods can't use the batch nodes. Preemption only happens where the higher-priority Pod is allowed to schedule (`pod-priority-preemption.md:242-244`). So "yield" happens only on shared nodes, if there are any. This is a design gap.

**5. ResourceQuota.**
- **What Pods must set:** with a `cpu`/`memory` quota, every new Pod must specify requests or limits, or it may be rejected. A LimitRange can supply defaults (`resource-quotas.md:39-60`). Sums are counted over non-terminal Pods (`:99-104`).
- **Over quota:** the request fails with `403 FORBIDDEN` (`:36-37`). For a Job, that means its Pod isn't created. These docs don't describe how the Job reports this.
- **Existing Pods:** quota changes don't affect resources that already exist (`:77`).
- **Overcommit:** the sum of quotas can exceed cluster capacity. Contention is then first-come-first-served (`:74-75`).

**6. ConfigMap edits** (`concepts/configuration/configmap.md`)
- **Mounted volumes** update eventually. The delay is the kubelet sync period plus cache propagation; there is no fixed bound (`:191-203`).
- **Environment variables** never update; the Pod must be restarted (`:205`).
- **subPath mounts** never update (`:207-209`).
- **Immutable ConfigMaps** can't be edited, only deleted and recreated, and Pods should then be recreated (`:299-328`).
- **Decision:** a multi-hour run that reads a volume mid-run may see mixed configuration. Snapshot the settings at Job start: read them once, or use env vars. Alternatively use a versioned immutable ConfigMap per release and point the CronJob template at it. Template changes affect only new Jobs (`cron-jobs.md:205-209`).

**7. Node memory pressure.**
- **Eviction order:** Pods whose usage exceeds requests go first, ranked by priority and then by how far usage exceeds requests. Pods under their requests go last, by priority (`concepts/scheduling-eviction/node-pressure-eviction.md:323-336`). Guaranteed Pods are evicted only in system-daemon overuse cases (`:345-353`).
- **PDBs and grace period:** the kubelet honors **neither** PDBs nor `terminationGracePeriodSeconds`. Soft thresholds use `eviction-max-pod-grace-period`; hard thresholds use a 0 s grace period (`:32-36`).
- **Decision:** give batch Pods memory requests close to their real usage. Expect sudden kills, and design for checkpointing or restarts.

**8. Restricted Pod Security Standard.**
- **Pod requirements:** everything in Baseline, plus allowed volume types only, including configMap, projected and emptyDir (`concepts/security/pod-security-standards.md:320-343`). Also:
  - `allowPrivilegeEscalation: false` (`:346-358`)
  - `runAsNonRoot: true` (`:362-379`)
  - no `runAsUser: 0` (`:383-397`)
  - seccomp `RuntimeDefault` or `Localhost` (`:401-422`)
  - drop `ALL` capabilities, adding back only `NET_BIND_SERVICE` (`:425-452`)
- **All containers:** one failing container fails the whole Pod (`:306-310`).
- **Modes:**
  - `enforce` blocks non-compliant Pod creation (`reference/labels-annotations-taints/_index.md:2369-2383`).
  - `audit` allows the Pod and records an annotation (`:2401-2416`).
  - `warn` allows the Pod and warns the user, including for workload templates such as Jobs (`:2434-2450`).
- **Inference (not stated in these docs):** `enforce` targets Pods, so a non-compliant CronJob may be accepted and then fail when its Pods are created. Use `warn` to catch this early. The linked `pod-security-admission` page is **not in the corpus**, so exemptions and version pinning are unverified here.

**9. API credentials.**
- **Default:** Pods receive their ServiceAccount's short-lived, auto-rotating projected token (`concepts/security/service-accounts.md:141-156`).
- **Turning it off:** set `automountServiceAccountToken: false` on the ServiceAccount or the Pod. The Pod value wins (`tasks/configure-pod-container/configure-service-account.md:67-100`).
- **Revocation:** credentials are revoked 60 s after the Pod's deletion timestamp (`:61-65`).
- **Decision:** a per-team batch ServiceAccount with automount off. Disabling the mount doesn't remove RBAC permissions. The docs place authorization in RBAC policy (`:57-59`).

**10. Rollout checklist (in priority order)**
1. Label namespaces with PSS `warn`/`audit=restricted`, fix the Pod templates, then set `enforce` (Q8).
2. Create a batch ServiceAccount with automount off. Grant RBAC only where a workload needs it (Q9).
3. Add a LimitRange plus ResourceQuota in each namespace, with a PriorityClass-scoped quota (Q4, Q5).
4. Create PriorityClasses: interactive high; batch low with `Never`. Decide whether interactive Pods may preempt on shared nodes (Q4).
5. Taint batch nodes `NoSchedule`, using `NoExecute` only for draining. Use restricted-prefix labels plus required affinity, injected by admission (Q3).
6. CronJob: `timeZone`, `Forbid`, `startingDeadlineSeconds` of 10 s or more, idempotent writes (Q1).
7. Job: `restartPolicy: Never`, `backoffLimit`, Job-level `activeDeadlineSeconds`, `podFailurePolicy` ignoring `DisruptionTarget`, `ttlSecondsAfterFinished` (Q2).
8. Configuration snapshot or immutable versioned ConfigMaps (Q6).

**Not guaranteed by these docs; needs validation:**
- Exactly-once CronJob execution, and the controller's behavior after downtime (cron-jobs.md:213-217).
- PDB protection during preemption (best effort) and during node-pressure eviction (none).
- The delay before ConfigMap volume updates appear (depends on the kubelet's configuration).
- Whether a multi-hour report finishes within its `activeDeadlineSeconds`, and survives a 0 s hard eviction.
- Whether the admission controller that injects tolerations and affinity actually exists. The docs only suggest one.
- How Jobs surface quota-rejected Pods, and PSA exemptions and version pinning (the source page is missing).
- Whether CPU/memory quotas sum to more than the batch-node capacity.