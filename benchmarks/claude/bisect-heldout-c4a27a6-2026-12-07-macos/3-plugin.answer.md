# Decision memo: shared-cluster batch platform (checked against the Kubernetes v1.32 docs)

**Verdict:** The design can work, but the docs don't guarantee the most important parts. These still have to be configured and then tested: exactly-once report runs, keeping Pods confined to the batch nodes, PDB protection, and immediate config changes. Citations are `path:lines` under `docs/`.

## 1. CronJob: is there exactly one Job per schedule?

**No.** A CronJob creates a Job "approximately once" per schedule time. Sometimes it creates two Jobs, sometimes none, so the Jobs should be idempotent (`concepts/workloads/controllers/cron-jobs.md:211-218`). The docs only promise "at least once", and only when `startingDeadlineSeconds` is unset or large and `concurrencyPolicy` is `Allow` (`:223-225`).

- **`concurrencyPolicy`** (`:128-143`):
  - `Allow` is the default and lets runs overlap.
  - `Forbid` skips the new run while the previous one is still going. After the previous run finishes, `startingDeadlineSeconds` can still trigger a late run.
  - `Replace` stops the running Job and starts a new one.
  - The policy only applies to Jobs from the same CronJob.
- **`startingDeadlineSeconds`** (`:107-126`): a run that starts later than this deadline is skipped and counted as a failed Job. If the field is unset, there is no deadline. Values under 10 seconds may mean the Job never runs, because the controller only checks every 10 seconds (`:227-229`).
- **Missed schedules:** if more than 100 schedules were missed, the controller starts no Job and logs an error. When the deadline is set, missed runs are counted only within that window. A run skipped by `Forbid` counts as missed (`:232-244`).
- **Time zone:** without `.spec.timeZone`, the schedule uses the kube-controller-manager's local time zone (`:176-188`). If the time zone name becomes invalid, the controller stops creating Jobs and emits an `UnknownTimeZone` event (`reference/kubernetes-api/workload-resources/cron-job-v1.md:57-90`).

**Decision:** Use `concurrencyPolicy: Forbid`, set an explicit `timeZone`, and set `startingDeadlineSeconds` to a few hours. The report jobs must be idempotent. You can deduplicate runs with the `batch.kubernetes.io/cronjob-scheduled-timestamp` annotation (`:220-222`).

## 2. How the Job failure limits interact

- `backoffLimit` defaults to 6. Retries back off exponentially (10s, 20s, 40s…), capped at 6 minutes. Retries are counted as failed Pods, or, with `OnFailure`, as container restarts (`concepts/workloads/controllers/job.md:358-382`).
- With `restartPolicy: OnFailure`, the container restarts in place. With `Never`, a failed Pod is replaced by a new Pod. Even with parallelism 1, the same program can sometimes start twice (`:316-342`).
- When `backoffLimit` is reached, the Job fails and its running Pods are terminated. `activeDeadlineSeconds` covers the whole Job however many Pods it creates; when it expires, the Job fails with `DeadlineExceeded`.
- **`activeDeadlineSeconds` takes precedence over `backoffLimit`**: once the deadline passes, no more retries start (`:615-658`). Set it on the Job spec, not on the Pod template (same lines).
- `ttlSecondsAfterFinished` only decides when a finished Job (Complete or Failed) can be deleted. If unset, finished Jobs are never deleted automatically (`reference/kubernetes-api/workload-resources/job-v1.md:101-107`).
- `podFailurePolicy` can't be combined with `OnFailure` (`job-v1.md:120-199`).

**Decision:** Use `restartPolicy: Never`, a modest `backoffLimit`, an `activeDeadlineSeconds` above the longest valid run, and a TTL long enough to keep logs.

## 3. Keeping batch Pods on batch nodes, and other Pods off

Taints push Pods *away* from nodes. A toleration only *allows* a Pod onto a tainted node; it doesn't keep the Pod there. To make nodes dedicated to batch, you need both:

- a taint, which keeps other Pods off;
- a node label plus required node affinity, which keeps batch Pods on.

The docs suggest an admission controller to add both automatically (`concepts/scheduling-eviction/taint-and-toleration.md:152-191`; `concepts/security/multi-tenancy.md:298-324`).

`NoSchedule` blocks new Pods without a toleration but leaves running Pods alone. `NoExecute` also evicts running Pods that don't tolerate the taint. Pods that tolerate it can stay forever, or for `tolerationSeconds` if set (`taint-and-toleration.md:84-110`). Kubernetes automatically adds 300-second `not-ready`/`unreachable` tolerations (`:261-290`).

**Decision:** Use a `NoSchedule` taint plus required affinity, and use `NoExecute` only when draining nodes.

## 4. Priority and preemption

Give batch Pods a lower-value PriorityClass than interactive services. Pods without a class get the default priority, or zero if there is no default (`reference/kubernetes-api/workload-resources/pod-v1.md:197-207`). `preemptionPolicy` defaults to `PreemptLowerPriority`. With `Never`, Pods are queued ahead of lower-priority Pods but never evict anyone, and can still be preempted themselves (`concepts/scheduling-eviction/pod-priority-preemption.md:103-147`).

- **Victims get their graceful termination period.** That delays the pending Pod, and the freed node may end up going to another Pod (`:196-228`).
- **PDBs are honored only "best effort".** If no victim can be found without violating a PDB, preemption still happens (`:230-238`).
- Preemption doesn't consider QoS class (`:343-353`).

**Decision:** A batch class with a low value, plus a higher class for interactive services. Batch Pods need checkpointing, because an hours-long run can be preempted.

## 5. ResourceQuota

- Once a namespace has a CPU or memory quota, every new Pod must set requests or limits for those resources, or it may be rejected. A LimitRange can supply defaults.
- A create or update that would exceed the quota fails with `403 FORBIDDEN`.
- **Neither contention nor quota changes affect resources that already exist.** When the quotas add up to more than the cluster's capacity, contention is first-come-first-served (`concepts/policy/resource-quotas.md:1-77`).
- Prerequisite: the ResourceQuota admission controller must be enabled (`reference/access-authn-authz/admission-controllers.md:772-782`).

**Gap:** For a Job, a rejected Pod just isn't created. The docs here don't establish how this interacts with `backoffLimit` or the deadline. **Decision:** Add a LimitRange to every team namespace.

## 6. ConfigMap edits

| How the ConfigMap is consumed | When the change is seen |
|---|---|
| Volume mount | Eventually: kubelet sync period plus cache delay. That's about 1 minute + 1 minute with the defaults in the TTL example (`tasks/configure-pod-container/configure-pod-configmap.md:743-761`). Watch is the default cache type (`concepts/configuration/configmap.md:191-209`). |
| `subPath` mount | Never |
| Environment variables | Only after a Pod restart |
| Immutable ConfigMap | Can't be edited. You delete and recreate it, and Pods should be recreated too (`configmap.md:299-328`). |

Updating files on disk doesn't make an already-running process re-read them; reloading is up to the application.

**Decision:** If each nightly run should use the settings as they were when it started, use versioned immutable ConfigMaps, or env vars read at Pod start. Treat edits made during the day as taking effect from the next run.

## 7. Eviction under node memory pressure

The kubelet orders evictions by (`concepts/scheduling-eviction/node-pressure-eviction.md:318-357`):

1. whether the Pod's usage exceeds its requests;
2. Pod priority;
3. usage relative to requests.

So BestEffort/Burstable Pods that are over their requests go first, and Guaranteed or under-request Pods go last.

**Node-pressure eviction ignores PDBs and `terminationGracePeriodSeconds`.** Soft eviction thresholds use `eviction-max-pod-grace-period`; hard thresholds give a 0-second grace period (`:1-36`).

**Decision:** Set accurate memory requests on batch Pods. Low priority alone does not protect a Pod that stays within its requests, and it does not get a Pod evicted ahead of others either (`pod-priority-preemption.md:355-369`).

## 8. Restricted Pod Security Standard

The restricted profile includes everything in baseline (`concepts/security/pod-security-standards.md:313-330`). On top of that, Pods must:

- use only the allowed volume types (`:313-330`);
- set `runAsNonRoot: true` and not use `runAsUser: 0` (`:359-400`);
- set `allowPrivilegeEscalation: false`;
- use a `RuntimeDefault` or `Localhost` seccomp profile;
- drop `ALL` capabilities, adding back only `NET_BIND_SERVICE` (`pod-security-standards.md:313-456`).

The three modes (`reference/labels-annotations-taints/_index.md:2369-2468`):

- **`enforce`** blocks creation of Pods that don't comply.
- **`audit`** lets the Pod through and records the violation in the audit log (`tasks/configure-pod-container/migrate-from-psp.md:247-272`).
- **`warn`** lets the Pod through and warns the user. It also warns on objects with Pod templates, such as Jobs. Enforce and audit are only described for Pods here.

Implication (inference): a CronJob can be accepted and its Pods then rejected at night. A server-side dry-run of the `enforce` label lists existing Pods that would violate it (`migrate-from-psp.md:247-272`). The concept page `concepts/security/pod-security-admission.md` is not in the supplied docs, so behaviour that page would cover is not verified here.

## 9. ServiceAccount credentials

Unless either the ServiceAccount or the Pod sets `automountServiceAccountToken: false`, the ServiceAccount admission controller adds a token volume and mounts it in every container (`reference/access-authn-authz/service-accounts-admin.md:396-421`).

- You can switch it off on the ServiceAccount or on the Pod. **The Pod setting wins** (`tasks/configure-pod-container/configure-service-account.md:67-100`).
- Hardening guidance recommends turning it off (`concepts/security/rbac-good-practices.md:62-75`).

**Decision:** Give each team a dedicated batch ServiceAccount with automount set to false. Turn it back on per Pod only where the Pod needs API access.

## 10. Prioritized rollout and validation checklist

1. **Security baseline:**
   - Label every namespace with `warn` and `audit` set to `restricted`, and fix violations.
   - Run the dry-run, then switch to `enforce`.
   - Also check namespace-creation defaults (`migrate-from-psp.md:311-320`).
2. **Credentials:** dedicated ServiceAccounts with automount off; review RBAC.
3. **Quotas:**
   - A ResourceQuota plus a LimitRange in each namespace.
   - Confirm the admission plugin is enabled.
   - Remember that new quotas don't affect running Pods.
4. **Node isolation:**
   - Taint and label the batch nodes.
   - Use a mutating admission step to add the toleration and the required affinity.
   - Test that an interactive Pod is refused on batch nodes and that a batch Pod never lands elsewhere.
5. **Priority:** create both PriorityClasses, then run a preemption drill on a full cluster. Measure how long the batch Pods take to terminate.
6. **CronJob/Job:**
   - Spec: `Forbid`, explicit `timeZone`, `startingDeadlineSeconds`.
   - Job: `restartPolicy: Never`, `backoffLimit`, `activeDeadlineSeconds`, TTL.
   - Code: idempotent jobs with checkpoints.
7. **Config:** versioned immutable ConfigMaps or explicit roll-forward; no `subPath`.
8. **Eviction:** memory requests set from profiling; alert on evictions.

**Limits these docs don't guarantee, which still need application or cluster validation:**

- **Run counts:** exactly-once and on-time runs (`cron-jobs.md:211-218`). The application must tolerate duplicate and missed runs.
- **PDBs during preemption:** honored only best effort (`pod-priority-preemption.md:230-238`).
- **Grace periods and PDBs under node pressure:** node-pressure eviction ignores PDBs and can use a 0-second grace period (`node-pressure-eviction.md:1-36`), so batch work must survive being killed.
- **Config propagation:** the delay depends on the kubelet's sync and cache settings, and applications must reload (`configmap.md:191-209`).
- **Dedicated nodes:** the docs assume a custom admission controller or webhook. You have to build and test it.
- **Quota-rejected Job Pods:** how they interact with the Job's limits is not established here.
- **Cluster prerequisites:** the controller-manager's time zone database, the configured kubelet eviction thresholds, and capacity planning when quotas add up to more than the cluster.