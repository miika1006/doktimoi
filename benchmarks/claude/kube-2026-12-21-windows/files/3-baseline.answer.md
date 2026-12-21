# Decision memo: production readiness of the six-replica API

**Verdict: do not approve the design as proposed.** Four parts conflict with the v1.32 docs or are unsafe: `maxUnavailable: 2` together with `minAvailable: 5`, default-allow networking, base64 Secrets kept in Git, and an unchecked `Delete` reclaim policy. The 30-second grace period and the zone-failure behaviour need testing before go-live.

Path prefix: `docs/`. Labels: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs.

---

### 1. Does the PDB keep five replicas available?

- **Node failure: no.** **[G]** A PDB cannot prevent involuntary disruptions, but they do count against the budget (`concepts/workloads/pods/disruptions.md:130-131`). A node can fail while the app is already at its minimum, which drops it below the budget (`tasks/run-application/configure-pdb.md:147-154`).
- **Node drain: yes, within limits.** **[G]** Drains use the Eviction API, which respects the PDB. `kubectl drain` retries rejected evictions until they succeed or a timeout is reached (`disruptions.md:107-121`). `minAvailable: 5` counts only *healthy* Pods, meaning Pods whose `Ready` condition is true (`configure-pdb.md:131-132, 238-239`). With 6 replicas that allows one eviction at a time. Because startup is slow, each drain step waits for the replacement to become Ready. **[C]** Set `unhealthyPodEvictionPolicy: AlwaysAllow` (`disruptions.md:138-141`; `configure-pdb.md:266-274`). **[G]** Deleting Pods or Deployments bypasses the PDB (`disruptions.md:62-65`).
- **Rolling update: no.** **[G]** Rolling updates count against the budget, but Deployments are not limited by PDBs (`disruptions.md:133-136`). `maxUnavailable: 2` lets the Deployment go down to 4 available Pods (`concepts/workloads/controllers/deployment.md:1191-1199`). That breaks the five-Pod intent and blocks drains that happen at the same time.
- **Recommendation [C]:** `maxUnavailable: 0, maxSurge: 1`. This is valid as long as `maxSurge` is not also 0 (`deployment.md:1194, 1203-1206`). Add `minReadySeconds` so a Pod must stay Ready for a while before it counts as available (`deployment.md:1325-1328`). Keep `progressDeadlineSeconds` greater than `minReadySeconds` and long enough for slow startup (`deployment.md:1314-1321`). Surged Pods use extra capacity (`deployment.md:329-330`).

### 2. Spreading across zones

- **[C]** Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`. `maxSkew` is the largest allowed difference from the global minimum. Nodes with the same label value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:82-93, 117-120`).
- **[G]** `DoNotSchedule` is the default and leaves a Pod unscheduled if placing it would break the constraint. `ScheduleAnyway` still places the Pod and only prefers lower skew (`:124-126`). `minDomains` requires `DoNotSchedule`. When there are fewer eligible domains than `minDomains`, the global minimum is treated as 0 (`:107-115`).
- **Zone outage:**
  - **[G]** The constraint is not guaranteed to hold after Pods are removed (`:607-611`). The scheduler learns about zones only from existing nodes (`:614-616`).
  - The failure leaves 4 Pods, below `minAvailable: 5`. The PDB does not prevent this (Q1).
  - **[N]** The docs do not spell out how replacement Pods behave during a zone outage. From the definition (`:86-91`), if the failed zone's nodes still count as eligible with 0 Pods, `DoNotSchedule` could leave the replacements Pending.
  - **[C]** One option is to pair a zone-level `ScheduleAnyway` constraint with a stricter host-level one, as in the documented example (`:541-546`). Validate by simulating a zone failure.

### 3. Probes for slow startup

- **[G]** While a startup probe is defined, all other probes are disabled until it succeeds. If it fails, the container is killed and its restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:492-497`).
- **[C]** Size the startup probe so that `failureThreshold × periodSeconds` covers the worst-case startup time. Point it at the same endpoint as the liveness probe. After the first success, liveness takes over. In the documented example, 30 × 10 gives 300 s before the container is killed (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`; `pod-lifecycle.md:552-557`).
- **When traffic stops [G]:** when readiness fails, the Pod's IP is removed from the Service's endpoints (`pod-lifecycle.md:485-490`). Readiness runs for the container's whole life (`probes.md:360-362`).
- **When a container restarts [G]:** when liveness fails (`pod-lifecycle.md:479-483`).
- **[C]** Liveness should check only the process itself. Readiness can also check the database (`pod-lifecycle.md:524-528`). Liveness and readiness do not wait for each other (`probes.md:364-368`).

### 4. Termination order

**[G]** The sequence (`pod-lifecycle.md:584-645`):

1. The Pod is marked Terminating with a deadline.
2. The `preStop` hook runs (default grace period 30 s). If it overruns, the kubelet allows a one-off extra 2 s.
3. `SIGTERM` is sent (or the image's `STOPSIGNAL`).
4. At the same time as step 2, the control plane starts removing the Pod from the Service. Terminating endpoints stay in the EndpointSlice but are marked `ready=false`, with `serving` available for traffic draining.
5. When the grace period expires, `SIGKILL` is sent.

Both the hook and the signal fall within one grace period, and the hook can overrun it only by that one-off 2 s (`:591-601, 691-694`). **30 s is not guaranteed to finish long requests.** **[C]** Set `terminationGracePeriodSeconds` above `preStop` duration plus the longest request. **[N]** How quickly load balancers or proxies stop sending traffic is not specified.

### 5. Resources

- **[G]** A CPU limit is a hard limit, enforced by throttling. A memory limit is enforced reactively: the container may be OOM-killed (`concepts/configuration/manage-resources-containers.md:43-53`). The scheduler places Pods based on requests (`:230-235`).
- **[G]** If any container lacks a CPU request, CPU utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:90-102`).
- **[C]** Set CPU and memory requests on every container, including sidecars. **[N]** The right sizes and whether throttling affects latency must be measured.

### 6. HPA behaviour

**[G]** (`horizontal-pod-autoscale.md:135-218`):

- **Missing metrics:** Pods without metrics are set aside, then counted as 100% of target when scaling down and 0% when scaling up.
- **Not-yet-ready Pods:** for CPU, unready Pods are set aside and counted as 0% when the HPA would scale up. This uses a 30 s initial-readiness delay and a 5-minute CPU initialization period.
- **Tolerance:** a ratio within 0.1 of 1.0 causes no action.
- **Direction check:** if the recalculated ratio reverses direction, nothing happens.
- **Status:** the reported status shows the raw average.
- **Downscale stabilization:** the HPA uses the highest recommendation from the last 5 minutes (also `:480-484`). Scale-up has no stabilization window.

Slow startup therefore dampens scale-ups. **[C]** Set `minReplicas ≥ 6` so the HPA does not scale below the PDB assumptions.

### 7. Network policy

- **[P]** Policies need a network plugin (CNI) that enforces them. Without one, a policy has no effect (`concepts/services-networking/network-policies.md:16, 47-49`).
- **[G]** A Pod is isolated for ingress or egress only when some policy selecting it lists that type. Allowed traffic is the union of all applicable policies. A connection needs both the source's egress and the destination's ingress to allow it (`:53-81`). The Pod's own node can always connect to it (`:35-36, 70-71`).
- **[C]** Apply default-deny for both directions (`:254-262`). Then allow:
  - ingress from the client or ingress tier on the API port;
  - egress to the database port;
  - ingress on the database side from the API.
- **[N]** DNS is not mentioned in this document. Allowing DNS egress is an operational inference, and you must test it.
- **[G]** Pods may start before policies are fully applied, or briefly with no connectivity at all (`:362-384`).

### 8. Secrets

- **[G]** Base64 is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default. Anyone who can create a Pod, or a Deployment, in a namespace can read every Secret in it (`secret.md:35-48`).
- **[P]** Encryption at rest needs `--encryption-provider-config` with a provider other than `identity` listed first. `identity` gives no confidentiality (`tasks/administer-cluster/encrypt-data.md:58-73`).
- **[C]** Use least-privilege RBAC. `list` and `watch` reveal Secret contents just like `get`. Workload creation implicitly grants access to Secrets and to service-account permissions (`concepts/security/rbac-good-practices.md:93-108`). Isolate access with namespaces, and be aware that privileged containers can read all Secrets on their node (`secret.md:667-674`).
- **Remove plaintext Secrets from Git.** **[N]** These docs do not cover Git workflows. An external secret store is suggested (`secret.md:48`).

### 9. Storage reclaim policy

- **[G]** A dynamically provisioned PV takes the class's `reclaimPolicy` when it is created, and the default is `Delete` (`concepts/storage/storage-classes.md:126-135`). Manually created PVs keep the policy they were given.
- **[G]** With `Retain`, deleting the PVC leaves the PV "Released" and its data in place; cleanup is manual. With `Delete`, the PV and the external storage asset are both removed. If the class policy is wrong, the PV must be edited or patched after creation (`concepts/storage/persistent-volumes.md:180-210`).
- **What this means [N]:** from these docs, changing the class's policy should not change PVs that already exist; the docs say only that wrong policies are patched per PV. The linked task page for changing it is not in this corpus.
- **[G]** Deleting or scaling down a StatefulSet does *not* delete its volumes (`concepts/workloads/controllers/statefulset.md:52-54`). The optional `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`) can delete PVCs; it requires a feature gate (`:389-411`). After that, the PV's reclaim policy decides what happens. Deleting a PVC directly triggers the reclaim policy.
- **[C]** Use `Retain` for database volumes and patch existing PVs explicitly.

### 10. Prioritized checklist

1. **Secrets:** enable encryption at rest and verify existing data was migrated. Tighten RBAC (`get`/`list`/`watch`, workload creation). Remove Secrets from Git.
2. **Storage:** confirm the reclaim policy on every existing database PV and set `Retain`. Review the StatefulSet retention policy.
3. **Rollout:** `maxUnavailable: 0`, `maxSurge: 1`, `minReadySeconds`, long enough `progressDeadlineSeconds`. Keep PDB `minAvailable: 5` with `AlwaysAllow`. Test a drain during a rollout.
4. **Probes:** startup probe covering worst-case startup, lightweight liveness, readiness that checks dependencies.
5. **Termination:** `preStop` plus a grace period longer than the longest request. Watch `serving` endpoints.
6. **Resources and HPA:** requests on every container, `minReplicas ≥ 6`, check stabilization behaviour.
7. **Topology:** zone spread, plus a zone-outage game day.
8. **Network:** confirm the CNI enforces policies. Apply default-deny, then allow rules, then test DNS and database reachability, including at Pod startup.

**Limits that still need validation, not guaranteed by these docs:**

- **(a)** Capacity during a zone outage, and whether replacement Pods schedule (Q1, Q2).
- **(b)** Whether real requests finish within the grace period, and how fast load balancers stop sending traffic (Q4).
- **(c)** The CNI's enforcement and how fast policies take effect, plus DNS reachability (Q7).
- **(d)** Metrics availability and right-sized requests for the HPA (Q5, Q6).
- **(e)** The database's own failover and quorum. The PDB covers only API Pods, and only against voluntary evictions.
- **(f)** Exactly how existing PVs behave when the StorageClass policy changes; the task page is missing from the corpus (Q9).