# Decision memo: shared-cluster batch platform (Kubernetes v1.32 docs review)

**Verdict.** The design is workable, but these documents do not guarantee several of the outcomes it assumes. CronJob runs are approximate. Preemption and eviction can override PodDisruptionBudgets (PDBs) and grace periods. ConfigMap edits reach running Pods unevenly. Each item below is labelled **Guarantee** (the docs promise it), **Config** (a choice the platform makes), **Prereq** (must be in place first) or **Gap** (the docs do not establish it). Paths are relative to the docs folder.

---

### 1. CronJob: exactly one Job per schedule?

**No.** **Guarantee (negative):** a CronJob creates a Job "approximately once" per scheduled time. Two Jobs or none may be created, so Jobs "should be _idempotent_" (`concepts/workloads/controllers/cron-jobs.md:211-218`). With `startingDeadlineSeconds` unset or large and `concurrencyPolicy: Allow`, Jobs "will always run at least once" (`:224-226`). That is at least once, not exactly once.

- **concurrencyPolicy** (Config): `Allow` is the default. `Forbid` skips a run while the previous one is still going, but `startingDeadlineSeconds` "may result in a new Job run" once it finishes. `Replace` replaces the running Job. The policy only covers Jobs from the same CronJob (`cron-jobs.md:128-143`). For multi-hour reports, use `Forbid`.
- **Missed schedules:** if more than 100 schedules are missed, the controller does not start the Job and logs an error. When `startingDeadlineSeconds` is set, misses are counted only within that window. A run skipped under `Forbid` counts as missed (`:233-244`). Values under 10 s may never schedule, because the controller checks every 10 s (`:228-230`).
- **Time zone:** without `.spec.timeZone`, the schedule uses the kube-controller-manager's local time zone (`:176-187`). If the zone name becomes invalid, the controller stops creating Jobs and emits `UnknownTimeZone` (`reference/kubernetes-api/workload-resources/cron-job-v1.md:81-83`). `TZ`/`CRON_TZ` inside `schedule` are rejected from 1.29 (`cron-jobs.md:192-201`). **Config:** set an explicit `timeZone`.

### 2. backoffLimit, activeDeadlineSeconds, restartPolicy, TTL

- `backoffLimit` defaults to 6. Retries back off exponentially (10 s, 20 s, 40 s …, capped at 6 min). Failures are counted as Failed Pods, plus container restarts when `restartPolicy: OnFailure`. When either count reaches the limit, the Job fails (`concepts/workloads/controllers/job.md:358-375`).
- With `OnFailure`, the container is re-run on the same node. With `Never`, a new Pod is created. The same program "may sometimes be started twice" (`job.md:316-342`). With `OnFailure`, the Pod is terminated once the limit is hit, which makes debugging harder (`:377-382`).
- **Which limit wins:** `activeDeadlineSeconds` "takes precedence over" `backoffLimit`. At the deadline, running Pods are terminated and the Job fails with `DeadlineExceeded`, even if retries remain (`job.md:628-636`). Set it on the Job spec, not the Pod template; both have the field (`:656-658`). Either kind of failure is permanent and needs manual action (`:660-663`).
- `ttlSecondsAfterFinished` only acts after the Job finishes (Complete or Failed), deleting the Job and its Pods in cascade. If unset, the Job is never auto-deleted (`job.md:737-773`). CronJob history limits are another cleanup path (`cron-jobs.md:162-174`). TTL plays no part in failure or timeout.
- **Config:** make the deadline larger than the longest healthy run plus retry time. That figure has to be measured; the docs cannot give it.

### 3. Keeping batch Pods on batch nodes

- **Taints repel; affinity attracts** (`concepts/scheduling-eviction/taint-and-toleration.md:13-27`). A toleration lets a Pod onto a tainted node, but those Pods can still land "on any other nodes." To *also* confine them, add a node label plus a required node affinity (`:180-191`). **Config:** taint the batch nodes `dedicated=batch:NoSchedule`, add a matching toleration to batch Pods, and give them `requiredDuringSchedulingIgnoredDuringExecution` affinity to the batch label.
- **Affinity limit:** if the labels change after a Pod is scheduled, "the system may or may not try to eventually evict the pod" (`reference/kubernetes-api/workload-resources/pod-v1.md:1850-1852`).
- **NoSchedule vs NoExecute:** `NoSchedule` blocks new Pods without a matching toleration and does **not** evict running Pods. `NoExecute` evicts Pods that don't tolerate it immediately, or after `tolerationSeconds` if one is set (`taint-and-toleration.md:101-112`, `:156-174`). Use `NoExecute` only if you want existing stray Pods removed.
- **Prereq/Gap:** the docs suggest injecting tolerations with an admission controller (`:183-185`). `PodTolerationRestriction`, which can restrict tolerations per namespace, is alpha (`reference/labels-annotations-taints/_index.md:1682-1695`). Stopping teams from adding the batch toleration to their own Pods therefore needs extra admission control.

### 4. Priority and preemption

- A PriorityClass is cluster-scoped, with a value up to 1 billion. Pods without a `priorityClassName` get priority 0 unless a `globalDefault` class exists. Adding a globalDefault does not change Pods that already exist (`concepts/scheduling-eviction/pod-priority-preemption.md:51-90`). **Config:** give interactive services a higher class and batch a lower one.
- `preemptionPolicy` defaults to `PreemptLowerPriority`. With `Never`, Pods queue ahead of others but never preempt, and they can still be preempted themselves (`:103-128`).
- Victims get their graceful termination period (30 s by default) and are then killed. This leaves a gap before the preemptor is scheduled (`:217-228`, `:311-316`).
- **PDBs:** "supported, but not guaranteed." If no victims can be found without violating a PDB, preemption still happens (`:230-238`).
- **Inference (not stated in the docs):** interactive Pods cannot preempt batch Pods on batch nodes they do not tolerate. Yielding therefore only matters where the two kinds of Pod share nodes, which the design should state explicitly.

### 5. ResourceQuota

- With a `cpu`/`memory` quota, every new Pod must specify requests or limits for that resource, "otherwise, the quota system may reject pod creation." Use a LimitRange to set defaults (`concepts/policy/resource-quotas.md:39-60`).
- A request that would exceed the quota fails with `403 FORBIDDEN` (`:36-37`). For a Job, that means its controller cannot create the Pods.
- "Neither contention nor changes to quota will affect already created resources" (`:77`).
- A quota sets no node limits and grows no capacity (`:595-613`). Quota is not a capacity guarantee.

### 6. ConfigMap edits

- **Mounted volumes:** "eventually updated." The delay can be as long as the kubelet sync period plus cache propagation (`concepts/configuration/configmap.md:191-203`).
- **Environment variables:** "not updated automatically and require a pod restart" (`:205`).
- **subPath mounts:** never receive updates (`:207-209`).
- **Immutable ConfigMaps** cannot be changed or reverted, only deleted and recreated; recreating Pods is recommended (`:299-328`).
- **Risk:** a multi-hour Job, or retries within one Job, may read different settings at different times. **Config:** create a versioned immutable ConfigMap per release and reference it from the CronJob template, so each run reads a consistent snapshot. This is a design recommendation, not a documented feature.

### 7. Node-pressure eviction

- **Order:** first, Pods whose usage exceeds requests, ranked by priority and then by how far over they are. Last, Pods using less than their requests, by priority. QoS class is not itself the ranking key (`concepts/scheduling-eviction/node-pressure-eviction.md:318-345`).
- **PDBs and grace:** the kubelet "does not respect your configured PodDisruptionBudget or the pod's `terminationGracePeriodSeconds`." Soft thresholds use `eviction-max-pod-grace-period`; hard thresholds use 0 s (`:32-36`, `:185-212`).
- Evicted Pods become `Failed` (`:26-27`). **Inference:** each eviction then counts toward `backoffLimit`, per §2.
- **Config:** set batch memory requests close to real usage, and make jobs checkpoint their progress.

### 8. Restricted Pod Security Standard

- **Pods must:** meet everything in Baseline; use only the configMap, csi, downwardAPI, emptyDir, ephemeral, persistentVolumeClaim, projected or secret volume types; set `allowPrivilegeEscalation: false`; set `runAsNonRoot: true` and not `runAsUser: 0`; set seccomp to `RuntimeDefault` or `Localhost`; drop `ALL` capabilities, adding back only `NET_BIND_SERVICE` (`concepts/security/pod-security-standards.md:305-400`, plus the capabilities rows after it). If any container fails, the whole Pod fails validation (`:307-311`).
- **Modes:** `enforce` rejects violating Pods. `audit` records violations in audit logs without blocking them. `warn` returns an immediate warning to the user. A `--dry-run=server` label run reports existing Pods that would violate (`tasks/configure-pod-container/migrate-from-psp.md:247-272`; also `tutorials/security/cluster-level-pss.md:283-307`, where a non-compliant Pod is created with a warning).
- **Gap:** the Pod Security Admission concept page is not in the index (the search reported "No indexed source under --path concepts/security/pod-security-admission.md"). Its full mode semantics, such as how Job and CronJob templates are treated, could not be checked here.

### 9. ServiceAccount tokens

- By default, the ServiceAccount admission controller mounts a token volume at `/var/run/secrets/kubernetes.io/serviceaccount` unless the ServiceAccount or the Pod sets `automountServiceAccountToken: false` (`reference/access-authn-authz/service-accounts-admin.md:396-421`).
- You can opt out per ServiceAccount or per Pod; the Pod spec takes precedence (`tasks/configure-pod-container/configure-service-account.md:67-100`). Pods that really need a token can still mount one explicitly (`concepts/security/rbac-good-practices.md:62-75`). Use bound, time-limited tokens (`concepts/security/security-checklist.md:269-275`).
- **Config:** give each team a dedicated batch ServiceAccount with automount set to false.

### 10. Rollout and validation checklist (in priority order)

1. Label all team namespaces `audit`/`warn=restricted`. Fix violations found by dry-run, then switch to `enforce` (Q8).
2. Create per-team quotas, each with a LimitRange that sets defaults. Test that a Pod with no requests is rejected or gets defaults (Q5).
3. Taint and label the batch nodes. Inject the toleration and affinity through admission. Confirm a plain Pod cannot land on a batch node and a batch Pod cannot leave the batch pool (Q3).
4. Create PriorityClasses (interactive above batch). Run a fill-the-cluster drill and measure how long preemption takes (Q4).
5. CronJob: set an explicit `timeZone`, `concurrencyPolicy: Forbid`, a `startingDeadlineSeconds` of at least 10 s, history limits or TTL, and idempotent jobs keyed on the `cronjob-scheduled-timestamp` annotation (`cron-jobs.md:220-222`) (Q1).
6. Job: `restartPolicy: Never`, a tuned `backoffLimit`, and a Job-level `activeDeadlineSeconds` (Q2).
7. Mount config from versioned immutable ConfigMaps; no env vars or subPath for settings that change (Q6).
8. Set `automountServiceAccountToken: false` on batch ServiceAccounts (Q9).

**Limits the docs do not guarantee, which need validation on this cluster:**
- (a) the `activeDeadlineSeconds` and `backoffLimit` values that fit real report durations and failure rates;
- (b) kubelet eviction thresholds and `eviction-max-pod-grace-period` on the batch nodes (hard thresholds give 0 s grace);
- (c) how long ConfigMap updates take to propagate under this kubelet's sync and cache settings;
- (d) whether quotas, summed across teams, fit real batch-node capacity (there is first-come contention, `resource-quotas.md:74-77`);
- (e) whether preemption gaps and victims' grace periods meet interactive latency targets;
- (f) the admission controls that stop teams from adding the batch toleration themselves;
- (g) protection against duplicate or skipped CronJob runs, which only idempotent application design provides.