I have evidence for all ten questions. One gap: the conceptual Pod Security Admission page is not in the corpus, so the mode definitions below come from the namespace-label reference and the migration task page.

# Decision memo: Shared-cluster batch platform (Kubernetes v1.32)

**Recommendation:** Go ahead with the design, but only with the changes and validation steps below. Several of the behaviours the design relies on are best effort or depend on configuration. They are not guarantees. Paths below are relative to `docs/`. Labels used: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs.

## 1. CronJob scheduling: not exactly-once
- **[G, negative]** A CronJob creates a Job only "approximately once" per scheduled time. Two Jobs, or none, may be created, so Jobs "should be _idempotent_" (`concepts/workloads/controllers/cron-jobs.md:211-218`). Retries can also start the same program twice within one Job (`concepts/workloads/controllers/job.md:316-342`).
- **concurrencyPolicy [C]:** The default is `Allow`. `Forbid` skips a new run while the previous one is still running. `Replace` replaces the running Job. The policy applies only to Jobs from the same CronJob (`cron-jobs.md:128-143`). For multi-hour reports, use `Forbid`.
- **startingDeadlineSeconds [C]:** A run that misses this deadline is skipped and treated as failed. If the field is unset, there is no deadline (`cron-jobs.md:107-126`). Values under 10 s may never schedule because the controller checks every 10 s. If the controller counts more than 100 missed schedules, it starts no Job and logs an error. A run skipped under `Forbid` also counts as missed (`cron-jobs.md:225-244`).
- **Time zone [C]:** Without `.spec.timeZone`, the schedule follows the kube-controller-manager's local time zone. In v1.29 and later, putting `TZ`/`CRON_TZ` inside `schedule` is rejected (`cron-jobs.md:176-201`). Set `timeZone` explicitly. In v1.32, Jobs carry the annotation `batch.kubernetes.io/cronjob-scheduled-timestamp` (`cron-jobs.md:220-222`; `reference/labels-annotations-taints/_index.md:1484-1495`). Use it as a deduplication key.

## 2. Job failure and time limits
- `restartPolicy` must be `OnFailure` or `Never`. The Pod default is `Always`, which a Job cannot use (`job.md:1186-1194`).
- **backoffLimit [G]:** The default is 6. Failed Pods are retried with exponential back-off (10 s, 20 s, 40 s and so on), capped at 6 minutes. With `OnFailure`, container restarts inside Pending or Running Pods also count toward the limit (`job.md:358-382`). With `OnFailure`, the Pod is terminated once the limit is reached, which can lose debugging output (same lines). A `podFailurePolicy` can't be combined with `OnFailure` (`reference/kubernetes-api/workload-resources/job-v1.md:120-127`).
- **activeDeadlineSeconds [G]:** This limit "takes precedence over" `backoffLimit`. When the deadline is reached, running Pods are terminated and the Job fails with `DeadlineExceeded`, even if retries remain. **The deadline wins.** Set it on the Job spec, not the Pod template (`job.md:615-658`).
- **ttlSecondsAfterFinished [C]:** A finished Job (Complete or Failed) becomes eligible for cascading deletion. If the field is unset, the TTL controller never removes it (`job.md:737-793`; `job-v1.md:101-103`). The TTL starts only after the Job finishes, so it does not cap runtime.
- **Choice:** Use `restartPolicy: Never`, an explicit `backoffLimit`, `activeDeadlineSeconds` set below the next schedule interval, and a TTL long enough to collect logs.

## 3. Keeping batch Pods on batch nodes
- **[G]** A taint plus toleration only *allows* Pods onto tainted nodes. Those Pods can still land on any other node. Dedicating nodes needs both a taint and a node label, plus *required* node affinity (`concepts/scheduling-eviction/taint-and-toleration.md:176-191`).
- Use `requiredDuringSchedulingIgnoredDuringExecution`. The `preferred` form still schedules the Pod elsewhere when no match exists (`concepts/scheduling-eviction/assign-pod-node.md:103-157`).
- **NoSchedule vs NoExecute [G]:** `NoSchedule` blocks new non-tolerating Pods but does not evict Pods already running. `NoExecute` evicts non-tolerating Pods immediately, or after `tolerationSeconds` if they set it (`taint-and-toleration.md:101-150`, `152-174`). `PreferNoSchedule` is not guaranteed.
- **Choice [C]:** Use `dedicated=batch:NoSchedule` together with required affinity. Use `NoExecute` only when draining existing Pods on purpose.
- **[P]** The docs suggest an admission controller or mutating webhook to inject tolerations and affinity (`concepts/security/multi-tenancy.md:298-324`). Without one, compliance depends on each team.

## 4. Priority and preemption
- **PriorityClass [C]:** A cluster-scoped object. User values go up to 1 billion. Only one class may set `globalDefault`. Pods without a class get priority 0. Adding a default class doesn't change existing Pods (`concepts/scheduling-eviction/pod-priority-preemption.md:51-101`).
- **Plan:** Give interactive services a higher class with `PreemptLowerPriority`, which is the default. Give batch Pods a lower class. `preemptionPolicy: Never` stops a Pod from preempting others, but other Pods can still preempt it (`pod-priority-preemption.md:103-147`; `reference/kubernetes-api/workload-resources/priority-class-v1.md:29-59`).
- **Graceful termination [G]:** Preempted Pods get their full grace period. That delays scheduling of the higher-priority Pod. The docs suggest a short grace period for low-priority Pods. `nominatedNodeName` does not guarantee placement (`pod-priority-preemption.md:196-228`).
- **PDBs [G, negative]:** PDBs are honored only on a best-effort basis. If no victim can be found without violating a PDB, preemption happens anyway (`pod-priority-preemption.md:230-238`).
- **[N]** Preemption ignores QoS (`pod-priority-preemption.md:343-353`). The docs don't say how quickly interactive Pods recover.
- Each preemption counts as a Pod failure toward `backoffLimit` by default (`job.md:330-333`). Consider a pod failure policy that ignores disruptions (**inference**; see `job-v1.md:120-150`).

## 5. ResourceQuota
- **[P]** When a namespace has a CPU or memory quota, every new Pod must specify requests or limits for that resource, or "the control plane may reject" it. A LimitRange can supply defaults (`concepts/policy/resource-quotas.md:40-62`).
- **[G]** A request that would exceed the quota fails with `403 FORBIDDEN` (`resource-quotas.md:37-38`). For a Job, the controller keeps hitting create failures instead of queuing. The Deployment status example shows the same `FailedCreate` pattern (`concepts/workloads/controllers/deployment.md:988-1017`; applying it to Jobs is an **inference**).
- **[G]** Quota changes and contention "will not affect already created resources". Contention between namespaces is resolved first-come, first-served (`resource-quotas.md:73-77`). A quota does not reserve node capacity.

## 6. Editing the ConfigMap during the day
- **Volume mounts [G, eventual]:** Updates arrive after up to the kubelet sync period plus the cache propagation delay. The cache strategy is configurable (`concepts/configuration/configmap.md:191-209`). With the TTL cache, that is about 1 min plus 1 min by default (`tasks/configure-pod-container/configure-pod-configmap.md:743-761`).
- **subPath mounts:** These never receive updates (`configmap.md:207-209`; `concepts/storage/volumes.md:203-206`).
- **Environment variables:** These are not updated. A new Pod is needed (`configmap.md:205`; `tutorials/configuration/updating-configuration-via-a-configmap.md:245-251`).
- **Immutable ConfigMaps:** Their data can't change and immutability can't be reverted. You must delete and recreate, or create a new ConfigMap (`configmap.md:299-328`).
- **Risk:** A multi-hour Job reading a mounted file can see a mid-run change, while env-var consumers keep the old value. That is the mixed-version risk described in `updating-configuration-via-a-configmap.md:300-318`.
- **Choice:** Use a versioned, immutable ConfigMap per release, and read it once at Pod start.

## 7. Node memory-pressure eviction
- **Eviction order [G]:** BestEffort and Burstable Pods using more than their requests go first, ranked by priority and then by how far usage exceeds requests. Guaranteed Pods and Burstable Pods under their requests go last (`concepts/scheduling-eviction/node-pressure-eviction.md:318-337`). A low-priority Pod within its requests is not evicted (`pod-priority-preemption.md:355-369`).
- **PDBs and grace period [G, negative]:** The kubelet "does not respect" PDBs or `terminationGracePeriodSeconds`. Soft thresholds use `eviction-max-pod-grace-period`; hard thresholds use 0 s (`node-pressure-eviction.md:25-36`).
- **Implication:** Batch Pods should set memory requests close to real usage and checkpoint their work.

## 8. Restricted Pod Security Standard
- **Restricted requires** (on top of Baseline): only these volume types (configMap, csi, downwardAPI, emptyDir, ephemeral, persistentVolumeClaim, projected, secret); `allowPrivilegeEscalation: false`; `runAsNonRoot: true`; no `runAsUser: 0`; seccomp `RuntimeDefault` or `Localhost`; capabilities drop `ALL`, adding back only `NET_BIND_SERVICE` (`concepts/security/pod-security-standards.md:318-456`). A warning example lists exactly these fields (`tutorials/security/cluster-level-pss.md:283-307`).
- **enforce:** Prohibits creation of non-compliant Pods (`reference/labels-annotations-taints/_index.md:2369-2382`).
- **warn:** Allows the Pod but returns a warning. Warnings also appear for objects that contain Pod templates, such as Jobs (`_index.md:2434-2451`).
- **audit:** Records violations in audit logs without blocking (`tasks/configure-pod-container/migrate-from-psp.md:261-268`).
- **Inference:** Under `enforce`, a non-compliant CronJob may be accepted with only a warning, and its Pods are then rejected at night. Test the Pod templates themselves. Pin `enforce-version` rather than using `latest` (`_index.md:2385-2399`).

## 9. API credentials
- The ServiceAccount admission controller defaults a Pod to the `default` ServiceAccount. It mounts a token unless the ServiceAccount or the Pod sets `automountServiceAccountToken: false` (`reference/access-authn-authz/service-accounts-admin.md:396-421`).
- Set the field to `false` on each team's ServiceAccount or in the Pod spec. The Pod setting takes precedence (`tasks/configure-pod-container/configure-service-account.md:67-100`; `concepts/security/service-accounts.md:153-156`).
- **[N]** Turning off the mount does not limit what RBAC grants that identity.

## 10. Rollout and validation checklist (in priority order)
1. Label namespaces with restricted `audit`/`warn`, a pinned version; soak; dry-run `enforce`; then enforce (`migrate-from-psp.md:247-281`).
2. Set `automountServiceAccountToken: false` on team ServiceAccounts.
3. Add a LimitRange plus ResourceQuota, and give every container its requests.
4. Create PriorityClasses (interactive high, batch low); use short grace periods for batch.
5. Apply the batch-node taint and label, and inject tolerations and required affinity through admission.
6. Configure the CronJob: `timeZone`, `concurrencyPolicy: Forbid`, `startingDeadlineSeconds` of 10 s or more, idempotent Jobs keyed by the scheduled-timestamp annotation.
7. Configure the Job: `restartPolicy: Never`, `backoffLimit`, `activeDeadlineSeconds`, `ttlSecondsAfterFinished`.
8. Use an immutable, versioned ConfigMap without subPath.

**Limits that need application or cluster validation (not guaranteed by these docs):**
- **Duplicate or missed CronJob runs** (`cron-jobs.md:211-218`): test that the report job is idempotent.
- **PDB violations during preemption, and how fast interactive Pods recover** (`pod-priority-preemption.md:196-238`): measure under load.
- **Immediate kills under hard eviction thresholds** (`node-pressure-eviction.md:25-36`): validate kubelet thresholds and checkpointing.
- **ConfigMap propagation delay** depends on the kubelet's cache strategy (`configmap.md:191-203`).
- **Total quota versus real node capacity** (`resource-quotas.md:73-75`): contention is first-come, first-served.
- **Admission webhook availability** for injecting placement rules (`taint-and-toleration.md:176-191`).