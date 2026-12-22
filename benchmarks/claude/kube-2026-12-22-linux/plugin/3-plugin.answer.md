**Decision memo: production readiness review of the six-replica API, using only the Kubernetes v1.32 docs**

**Verdict:** Do not approve the design as proposed. The PDB, the rollout settings, the probes, the termination timing, the networking and the Secret handling all need changes. Several of the protections the design assumes only apply under certain conditions, or are not guaranteed by these docs at all.

Each claim below is tagged: **[G]** documented guarantee or behaviour, **[C]** configuration choice, **[P]** prerequisite, **[N]** something the docs do not establish. Anything marked *inference* is my reasoning, not a quote from the docs.

---

### 1. Does `minAvailable: 5` keep five replicas available?

No. It holds in only one of the three cases.

- **Node failure:** not protected. Involuntary disruptions such as hardware failure, a kernel panic or a network partition "cannot be prevented by PDBs; however they do count against the budget" [G] (`concepts/workloads/pods/disruptions.md:26-35`, `:130-131`).
- **Node drain:** protected. A drain goes through the Eviction API, and an eviction is allowed only if at least `minAvailable` Pods will still be available afterwards [G] (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:72`; `concepts/workloads/pods/disruptions.md:107-117`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time, and only while all six are healthy. If one Pod is already down, the drain blocks and keeps retrying until a timeout (`configure-pdb.md:157-161`). Unhealthy Pods block a drain by default, unless the PDB sets `unhealthyPodEvictionPolicy: AlwaysAllow` [C] (`disruptions.md:138-141`).
- **Deployment rolling update:** not governed by the PDB. Changing a pod template is a voluntary disruption, but "Not all voluntary disruptions are constrained by Pod Disruption Budgets" (`disruptions.md:43-46`, `:60-63`). The rollout is limited by its own `maxUnavailable` setting [G] (`concepts/workloads/controllers/deployment.md:1191-1199`). With `maxUnavailable: 2`, availability can drop to 4, which breaks the stated target of 5.

**Recommendation [C]:** use `maxUnavailable: 0` and `maxSurge: 1` (or 2). `maxSurge` rounds up and cannot be 0 when `maxUnavailable` is 0 (`deployment.md:1201-1212`). Each extra surge Pod needs spare capacity in the cluster [N].

### 2. Spreading replicas across zones

- Set `topologyKey` to the zone node label. Nodes that lack that label are skipped [G] (`concepts/scheduling-eviction/topology-spread-constraints.md:292-295`).
- `maxSkew: 1` limits the difference between the zone with the most matching Pods and the "global minimum" [G] (`:83-93`).
- **`DoNotSchedule`** leaves a Pod Pending if the constraint can't be met (`:292-295`). **`ScheduleAnyway`** only prefers less-loaded zones, and that preference is weighed together with other scheduling priorities (`:92-93`, `:350-354`). `minDomains` can only be used with `DoNotSchedule` (`:97-108`).
- **When a zone is unavailable:** with `DoNotSchedule`, replacement Pods can stay Pending (*inference*, from `:292-295` and `:413-420`). With `ScheduleAnyway`, they land in the remaining zones and the spread becomes uneven.
- **Recommendation [C]:** `maxSkew: 1` with `ScheduleAnyway` for availability. Use `DoNotSchedule` only after testing how it behaves during a zone outage.
- **Not covered [N]:** what happens to an existing spread when a zone recovers.

### 3. Probes for slow startup

- **Startup probe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time. For example, 30 × 10 gives 300 s. If the probe never succeeds, the container is killed after 300 s and handled by its `restartPolicy` [G] (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **When the other probes begin:** all other probes are disabled until the startup probe succeeds [G] (`concepts/workloads/pods/pod-lifecycle.md:493-497`).
- **When traffic stops:** when the readiness probe fails, the Pod's IP is removed from the Service endpoints. Readiness is `Failure` before its initial delay [G] (`pod-lifecycle.md:486-491`).
- **When a container restarts:** when the liveness probe fails, the kubelet kills the container [G] (`pod-lifecycle.md:476-483`). Readiness and liveness can run in parallel (`...probes.md:383-388`).
- **Recommendation [C]:** a startup probe covering the measured worst case, a readiness probe that controls traffic, and a conservative liveness probe that checks only whether the process is stuck. The threshold values must be measured [N].

### 4. Termination order and the 30-second grace period

The documented sequence is:

1. The Pod is marked Terminating and the grace-period clock starts (default 30 s).
2. The `preStop` hook runs. The grace period includes it, and if it overruns, the kubelet grants one 2-second extension [G] (`pod-lifecycle.md:580-602`).
3. TERM is sent to process 1 in each container, in arbitrary order (`:603-610`).
4. When the grace period expires, `SIGKILL` is sent to anything still running (`:636-640`).

At the same time, the control plane starts removing the Pod from EndpointSlices. Terminating endpoints always have `ready: false`, and draining logic can check the `serving` condition instead [G] (`:612-634`; `concepts/services-networking/endpoint-slices.md:102-117`).

**Is 30 s enough?** Not guaranteed. Long requests must finish within `preStop` plus the time after TERM, all inside the grace period [N]. Set `terminationGracePeriodSeconds` above the measured longest request plus `preStop` time [C] (`pod-lifecycle.md:598-601`). Evictions honour this setting as well (`disruptions.md:143-145`).

### 5. Resource requests and limits

- **CPU limit:** enforced by throttling. A container cannot use more CPU than its limit [G] (`concepts/configuration/manage-resources-containers.md:36-46`).
- **Memory limit:** enforced reactively by OOM kills, and only when the kernel detects memory pressure [G] (`:48-53`).
- **Requests:** a container may use more than its request if the node has spare capacity (`:29-34`).
- **Missing CPU requests break the HPA.** If any container in the Pod lacks a CPU request, CPU utilization is undefined and the HPA takes no action for that metric [G] (`tasks/run-application/horizontal-pod-autoscale.md:99-102`).
- **Recommendation [C]:** set CPU and memory requests on every container, and a memory limit.
- **Not established [N]:** whether a CPU limit helps or hurts latency for long requests. That needs load testing.

### 6. HPA behaviour

- **Missing metrics:** Pods without metrics are set aside, then the average is recomputed conservatively. They are assumed to use 100% of target on scale-down and 0% on scale-up [G] (`horizontal-pod-autoscale.md:156-157`, `:184-187`).
- **Not-yet-ready Pods:** for CPU, Pods still initializing (or whose metric predates readiness) are set aside. On scale-up they are assumed to use 0% (`:159-161`, `:189-192`). The detection windows are `--horizontal-pod-autoscaler-initial-readiness-delay` (30 s) and `--horizontal-pod-autoscaler-cpu-initialization-period` (5 min) (`:163-179`). Slow startup therefore makes scale-up more cautious.
- **Why scaling differs from the raw ratio:**
  - The ratio is skipped when it's within the 0.1 tolerance (`:131-148`).
  - It is not applied if recomputation reverses the scaling direction (`:194-198`).
  - The status still reports the original, unadjusted utilization (`:199-202`).
  - Scale-down uses a 300 s stabilization window by default. Scale-up has no window and can add up to 100% of Pods or 4 Pods per 15 s, whichever is larger (`:457-486`).

### 7. Least-privilege networking

- **Isolation:** Pods are non-isolated by default. A Pod becomes isolated for ingress or egress once any policy selecting it lists that direction in `policyTypes`. Reply traffic for allowed connections is allowed implicitly [G] (`concepts/services-networking/network-policies.md:53-73`).
- **Policies add up:** they never conflict, and the allowed set is the union of all applicable policies (`:74-77`).
- **Both ends must allow it:** a connection needs the source's egress policy and the destination's ingress policy to permit it (`:79-81`).
- **Node exception:** traffic to and from the Pod's own node is always allowed (`:33-36`).
- **CNI prerequisite [P]:** without a network plugin that supports NetworkPolicy, policies have no effect (`:46-49`). Only TCP, UDP and SCTP are guaranteed; ICMP behaviour varies by plugin (`:273-287`). Whether a policy change affects existing connections depends on the plugin (`:466-472`).
- **Recommendation [C]:**
  - A default-deny-all policy in the namespace (`:256-262`).
  - Ingress to the API from the ingress or client Pods on the service port.
  - Egress from the API to the database port.
  - Matching ingress on the database side.
  - Explicit egress for DNS.
- **DNS:** the docs I retrieved give no DNS-specific policy example [N]. That default-deny egress also blocks DNS lookups is *inference*, so validate it.

### 8. Secrets

Base64 is not protection. Base64 values are "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default, and anyone with API or etcd access can read them [G] (`secret.md:35-48`). Committing base64 Secrets to Git is therefore equivalent to committing plaintext (*inference*).

**Required steps [P/C]** (`secret.md:42-48`):

- Turn on encryption at rest with an `EncryptionConfiguration`. The `identity` provider stores data unencrypted, and the config file itself must be locked down because it holds the keys (`tasks/administer-cluster/encrypt-data.md:417-446`, `:677-709`).
- Least-privilege RBAC on Secrets.
- Restrict which containers can access each Secret.
- Consider an external secret store.

**Why permission to create Pods matters:** anyone who can create Pods or Deployments in a namespace can mount and read every Secret there, and can act as any ServiceAccount in it. Namespace boundaries are weak (`concepts/security/rbac-good-practices.md:102-120`; `secret.md:37-40`).

### 9. Storage reclaim policy

- Dynamically provisioned PVs take the reclaim policy of their StorageClass, which defaults to `Delete`. If that isn't what you want, each PV must be edited or patched after it is created (`concepts/storage/persistent-volumes.md:203-210`; `storage-classes.md:128-135`).
- Changing the StorageClass later does not change existing PVs. That is *inference* from the PV being set at creation time; the docs don't state it directly. Patch each existing PV.
- **`Delete`:** deleting the PVC removes both the PV and the underlying storage asset.
- **`Retain`:** the PV becomes "Released" and the data stays. Reclaiming it is manual: delete the PV, clean up the data, then delete the asset (`persistent-volumes.md:187-199`).
- **PVC deletion vs. StatefulSet deletion or scaling:** these are separate. By default, StatefulSet PVCs are kept when the StatefulSet is deleted or scaled down. `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`) can change that, needs the `StatefulSetAutoDeletePVC` feature gate [P], and applies only to deletion or scale-down, not to node failure (`concepts/workloads/controllers/statefulset.md:387-426`).
- **Recommendation [C]:** `Retain` for the database volumes.

### 10. Prioritized rollout and validation checklist

1. **Secrets:** remove them from Git and rotate them; turn on encryption at rest; tighten RBAC, including who can create Pods (§8).
2. **Storage:** set `Retain` on the database StorageClass and patch existing PVs (§9).
3. **Resources:** add requests and limits so the HPA works (§5).
4. **Probes:** add the startup, readiness and liveness probes from §3.
5. **Rollout:** `maxUnavailable: 0`, `maxSurge: 1` (§1).
6. **PDB:** keep `minAvailable: 5` only if a one-at-a-time drain is acceptable. Otherwise use `minAvailable: 4`. Consider `AlwaysAllow` for unhealthy Pods (§1).
7. **Grace period:** raise it, add a `preStop` hook and enable connection draining (§4).
8. **Spread:** add zone topology spread constraints (§2).
9. **Networking:** confirm the CNI enforces NetworkPolicy, apply default-deny, then add allow rules including DNS (§7).
10. **Validation drills:** drain a node, run a rollout and simulate a zone loss, and watch availability during each.

**Limits these docs do not guarantee [N], which need application or cluster validation:**

- Whether long requests finish within the chosen grace period.
- The actual worst-case startup time behind the probe thresholds.
- Whether there is enough spare capacity, per zone, for surge Pods and rescheduling after a zone loss.
- Whether the CNI enforces policies, including DNS and existing connections.
- Whether the database driver and connection pool survive Pod churn.
- Whether HPA reaction speed is enough given the 5-minute CPU initialization period.