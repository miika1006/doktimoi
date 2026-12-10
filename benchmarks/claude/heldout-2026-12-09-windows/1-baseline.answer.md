# Decision memo: shared batch platform on Kubernetes v1.32

**Verdict:** The design works, but several of its goals are best-effort or need configuration. They are not guaranteed: exactly-once scheduling, PDB protection, live config reload and graceful eviction under node pressure. Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs. Paths are relative to `docs/`.

## 1. Does a CronJob guarantee exactly one Job per schedule?
No. **[G]** A CronJob creates a Job "approximately once" per schedule. Two Jobs or no Job may be created, so Jobs "should be _idempotent_" (`concepts/workloads/controllers/cron-jobs.md:213-217`). A Job can also start a Pod twice even with parallelism=1 (`job.md:340-342`).
- **concurrencyPolicy [C]:**
  - `Allow` is the default.
  - `Forbid` skips the new run while the previous one is still running.
  - `Replace` replaces the running Job.
  - The policy applies only within one CronJob (`cron-jobs.md:130-143`).
  - For multi-hour nightly runs, use `Forbid`. A run that `Forbid` skips counts as missed (`:240`).
- **startingDeadlineSeconds [C]:**
  - If unset, a late run has no deadline. If the deadline passes, that run is skipped and counted as failed (`:109-126`).
  - Values below 10 s may never schedule, because the controller checks every 10 s (`:227-229`).
- **Missed schedules [G]:**
  - If more than 100 schedules were missed, the controller does not start the Job.
  - Setting the deadline narrows the window the controller counts (`:232-248`).
  - Unsuspending a CronJob that has no deadline starts the missed runs immediately (`:156-160`).
- **Time zone [C]:**
  - Without `.spec.timeZone`, the schedule uses the kube-controller-manager's local time zone (`:180-188`).
  - `TZ`/`CRON_TZ` inside the schedule fails validation (`:192-201`). Set `timeZone` explicitly.

## 2. How do the Job limits interact, and which one wins?
- **restartPolicy [C]:**
  - `OnFailure` re-runs the container inside the same Pod.
  - `Never` makes the Job controller create a new Pod (`job.md:318-330`).
  - Use `Never` for debuggability. With `OnFailure`, the Pod is terminated when the backoff limit is reached, which makes debugging harder (`:376-381`).
- **backoffLimit [G]:**
  - Default 6. Retries back off at 10s, 20s, 40s…, capped at 6 min.
  - Both failed Pods and container restarts under `OnFailure` are counted (`:362-374`).
- **activeDeadlineSeconds [G]:**
  - It applies to the whole Job, however many Pods it creates. When reached, running Pods are terminated and the Job fails with reason `DeadlineExceeded` (`:628-632`).
  - **It takes precedence over backoffLimit** (`:634-636`).
  - Set it on the Job spec, not the Pod spec (`:657-658`).
- **Both failures are permanent.** There is no automatic Job restart (`:660-663`). Recovery is the next CronJob run.
- **ttlSecondsAfterFinished [C]:**
  - It only cleans up a finished Job and its Pods (`:741-775`). It does not limit runtime.
  - CronJob history limits (defaults 3 succeeded / 1 failed) are another cleanup mechanism (`cron-jobs.md:162-171`).
  - Keep the TTL long enough to collect logs.

## 3. Keeping batch Pods on batch nodes and other Pods off them
- **Taints with tolerations [G]:** they *repel* Pods that do not tolerate the taint. A toleration "allow[s] scheduling but don't guarantee scheduling" (`concepts/scheduling-eviction/taint-and-toleration.md:14-21`). A toleration alone does not keep batch Pods off other nodes.
- **Node affinity [G]:** `requiredDuringScheduling…` *attracts* Pods to matching nodes. `IgnoredDuringExecution` means later label changes do not evict running Pods (`assign-pod-node.md:105-119`).
- **Use both [C].** The documented dedicated-nodes pattern is (`taint-and-toleration.md:181-191`):
  - taint the batch nodes;
  - give batch Pods a matching toleration;
  - label the batch nodes and add required node affinity to batch Pods, ideally injected by an admission controller.
- **NoSchedule vs NoExecute [G]** (`:99-110`):
  - `NoSchedule` only blocks new Pods; Pods already running stay.
  - `NoExecute` also evicts running Pods that do not tolerate the taint. With `tolerationSeconds`, a Pod is evicted after that time.
  - When converting existing nodes, use NoExecute (or drain), or non-batch Pods already on them remain.
  - Never put `tolerationSeconds` on the batch toleration, or long runs will be evicted.

## 4. Priority and preemption
- **PriorityClass [C]:**
  - Give interactive services a high-value PriorityClass and batch a low one.
  - Pods without `priorityClassName` get priority 0 unless a `globalDefault` exists. A new global default does not change existing Pods (`pod-priority-preemption.md:62-89`).
  - A Pod that names an unknown class is rejected (`:151-154`).
- **preemptionPolicy [C]:**
  - The default is `PreemptLowerPriority`.
  - `Never` queues a Pod ahead of others but never evicts (`:107-127`). This suits the batch class: batch yields and never displaces anything.
- **Victims [G]:**
  - Victims get their graceful termination period, so the preemptor waits.
  - The nominated node is not guaranteed (`:203-228`).
  - Hours-long batch Pods with long grace periods delay interactive recovery. A low grace period plus checkpointing is the tradeoff.
- **PDBs [G]:** "supported, but not guaranteed". If no other victims are found, preemption proceeds and violates the PDB (`:230-238`).

## 5. ResourceQuota on CPU and memory
- **Requirements [G]:**
  - Once a CPU or memory quota exists, every new Pod must specify requests or limits for that resource, or admission may reject it.
  - A `requests.*` quota requires explicit requests. A `limits.*` quota requires explicit limits (`concepts/policy/resource-quotas.md:39-62, 467-469`).
  - A LimitRange can supply defaults **[C]**.
- **Over quota [G]:** creating the Pod fails with `403 FORBIDDEN` (`:36-37`).
- **[N]** The docs read here do not establish how the Job controller surfaces or retries a quota-rejected Pod. Validate this.
- **Existing Pods [G]:** "Neither contention nor changes to quota will affect already created resources" (`:77`).
- Quotas are not capacity: if the quotas add up to more than the cluster can hold, contention is first-come-first-served (`:74-75`).

## 6. ConfigMap edits during the day
| Consumer | Sees the change? | Source |
|---|---|---|
| Volume mount | Eventually, within the kubelet sync period plus the cache delay | `concepts/configuration/configmap.md:191-203` |
| `subPath` mount | Never | `:207-209` |
| Environment variables | No, the Pod must restart | `:205` |
| Immutable ConfigMap | It cannot change; you must delete and recreate it, and should recreate the Pods | `:299-328` |

A Job may therefore read different values in different Pods, and even mid-run through a volume mount. **[C]** Recommended: an immutable, versioned ConfigMap per release, referenced by the CronJob template. Template changes apply only to new Jobs (`cron-jobs.md:203-209`). The application must still read its settings once at startup **[N]**.

## 7. Node memory pressure
- **Eviction order [G]** (`node-pressure-eviction.md:318-342`):
  - First: BestEffort or Burstable Pods whose usage exceeds their requests, ordered by priority, then by how much usage exceeds requests.
  - Last: Guaranteed Pods and Burstable Pods below their requests, by priority.
  - QoS class itself is not the ranking input.
- Low-priority batch Pods that use more than they request are evicted first. Set memory requests close to real usage.
- **PDBs and grace period [G]:** the kubelet respects **neither PDBs nor `terminationGracePeriodSeconds`**.
  - Soft thresholds use `eviction-max-pod-grace-period`.
  - Hard thresholds use a 0 s grace period (`:32-36`).
  - Eviction counts as a Pod failure against `backoffLimit` by default (`job.md:325-334`).

## 8. Restricted Pod Security Standard
- **What Pods need [G]** (`concepts/security/pod-security-standards.md:299-456`):
  - Everything required by Baseline.
  - Only these volume types: configMap, csi, downwardAPI, emptyDir, ephemeral, PVC, projected, secret.
  - `allowPrivilegeEscalation: false`.
  - `runAsNonRoot: true`, and no `runAsUser: 0`.
  - seccomp `RuntimeDefault` or `Localhost`.
  - Capabilities drop `ALL`; only `NET_BIND_SERVICE` may be added.
  - If one container fails, the whole Pod fails (`:306-311`).
- **Modes [G]** (`reference/labels-annotations-taints/_index.md:2369-2468`):
  - `enforce` blocks creation of Pods that do not comply.
  - `audit` lets the Pod through and records an annotation.
  - `warn` lets the Pod through and returns a warning to the user. Warnings also appear for objects with Pod templates, such as Jobs.
  - Pin the `*-version` labels **[C]**.
- **Risk [N]:** `enforce` is documented for Pod creation. A CronJob whose template does not comply may be accepted, with the failure appearing only at night when its Pods are rejected. Use `warn`/`audit` first.
- **[P]** The Pod Security Admission page is linked but not in this corpus (`pod-security-standards.md:464-467`). Confirm the admission mechanism and any exemptions separately.

## 9. API credentials
- **[G]** By default a Pod receives credentials for its ServiceAccount, including `default`. The token is short-lived, rotating and projected (`concepts/security/service-accounts.md:141-156`).
- **[C]** Set `automountServiceAccountToken: false` on the ServiceAccount or on the Pod. The Pod's value takes precedence (`tasks/configure-pod-container/configure-service-account.md:67-100`).
- **[C]** Jobs that do need the API get a dedicated ServiceAccount with a minimal RBAC Role (`service-accounts.md:116-125`).
- Tokens are revoked 60 s after the deletion timestamp (`configure-service-account.md:61-65`).

## 10. Prioritized rollout and validation checklist
1. **Security baseline:**
   - Label team namespaces `warn` + `audit` = restricted.
   - Fix the batch Pod templates.
   - Switch to `enforce`.
   - Run a test CronJob to confirm its Pods are admitted.
2. **Credentials:** set `automountServiceAccountToken: false` on each namespace's `default` ServiceAccount. Create per-Job ServiceAccounts and RBAC only where the API is needed.
3. **Quotas:**
   - Add a LimitRange with defaults before the ResourceQuota.
   - Set explicit requests and limits on batch Pods.
   - Test the over-quota path.
4. **Priority:** create the classes — interactive high, batch low with `preemptionPolicy: Never` — and a deliberate `globalDefault`.
5. **Placement:**
   - Taint the batch nodes, using NoExecute when converting nodes that are already in use.
   - Add batch tolerations without `tolerationSeconds`, plus required node affinity.
   - Inject both via admission.
6. **Job spec:**
   - `restartPolicy: Never`, `backoffLimit`, and `activeDeadlineSeconds` set on the Job, shorter than the schedule interval.
   - `ttlSecondsAfterFinished`.
   - Idempotent, restart-safe code with checkpoints.
7. **CronJob:** `concurrencyPolicy: Forbid`, explicit `timeZone`, and `startingDeadlineSeconds` ≥ 10 s sized to your SLA.
8. **Config:** immutable, versioned ConfigMaps mounted as volumes (not subPath) or as env vars, read once at startup.

**Limits that still need validation (not guaranteed by these docs):**
- **Exactly-once execution:** CronJob creation is approximate and Pods may start twice. Validate idempotency in the application.
- **PDB protection:** best-effort under preemption and ignored by node-pressure eviction. Long runs need checkpointing and alerting.
- **Grace periods:** hard eviction kills with 0 s. Validate kubelet thresholds and `eviction-max-pod-grace-period` on the batch nodes.
- **ConfigMap propagation delay:** depends on kubelet sync and cache settings. Measure it, or make settings immutable per run.
- **Quota rejection of Job Pods:** how the Job reports or retries is not shown here. Test it.
- **Time-zone and DST behavior** of the nightly schedule, and the controller-manager's time-zone database. Validate in the cluster.
- **Pod Security Admission details** (exemptions, controller config) are outside this corpus.

Overall: approve the design, on condition that the checklist is followed and the validation items above are tested before production.