# Decision memo: production review of the six-replica API Deployment (Kubernetes v1.32 docs)

**Verdict:** Do not approve the design as proposed. The rollout settings conflict with the PDB. Networking, Secrets and storage are not safe by default. Several limits depend on the cluster and application, and these docs cannot settle them.

**Labels used below:** **[G]** documented guarantee · **[C]** configuration choice · **[P]** prerequisite · **[N]** not established by the docs · *Inference* means I reasoned it out rather than read it. All paths are relative to `docs/`.

---

### 1. Does the PDB guarantee five available replicas?

**No, in none of the three cases.**

- **Node failure.** Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" **[G]** (`concepts/workloads/pods/disruptions.md:130-131`). Hardware failure, VM loss and kernel panic are all involuntary (`disruptions.md:26-38`).
- **Node drain.** `kubectl drain` uses the Eviction API, which respects PDBs. Rejected evictions are retried until the Pods terminate or a timeout is reached **[G]** (`disruptions.md:107-116`). An eviction is allowed only if at least `minAvailable` Pods would remain available afterwards (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:72`).
  - With 6 replicas and `minAvailable: 5`, only one eviction is allowed at a time (compare the example at `disruptions.md:117-122`).
  - *Inference:* if one Pod is already unhealthy, the budget allows no evictions. The drain then stalls, as the docs describe for zero-eviction budgets (`tasks/run-application/configure-pdb.md:157-161`).
- **Deployment rolling update.** Pods taken down by a rollout count against the budget. However, Deployments "are not limited by PDBs when doing rolling upgrades" **[G]** (`disruptions.md:133-136`). With `maxUnavailable: 2` the rollout may leave only 4 of 6 Pods available. The docs show that unavailability is limited by `maxUnavailable` (`concepts/workloads/controllers/deployment.md:1191-1199`).

**Recommendation [C]:** use `maxUnavailable: 0` with `maxSurge: 1`. `maxUnavailable` can be 0 as long as `maxSurge` is not 0 (`reference/kubernetes-api/workload-resources/deployment-v1.md:101,108`). Also consider `minAvailable: 4` so drains can still proceed when one Pod is degraded (*inference*).

### 2. How should replicas be spread across zones?

Use `topologySpreadConstraints` (`concepts/scheduling-eviction/topology-spread-constraints.md:53-71`).

- **`topologyKey`** is a node-label key. Nodes with the same value form one domain (`:118-123`). Use the cluster's zone label **[P]**: the exact key must be checked on your nodes.
- **`maxSkew`** must be greater than 0. With `DoNotSchedule` it is the largest allowed difference from the global minimum (`:83-93`). `maxSkew: 1` gives a 2/2/2 spread.
- **`DoNotSchedule`** (the default) means "don't schedule" the Pod. **`ScheduleAnyway`** schedules it but prefers nodes that reduce skew (`:125-126`). That preference is weighed together with other scheduling priorities (`:350-354`).
- **`minDomains`** works only with `DoNotSchedule`. When fewer eligible domains exist, the global minimum is treated as 0 (`:96-116`).

**When a zone is unavailable:** *inference:* with `DoNotSchedule`, replacement Pods that would break the skew stay unscheduled, and with `ScheduleAnyway` they pile into the surviving zones. **[N]** The pages I read do not say whether a failed zone still counts as an eligible domain. Test this.

### 3. Which probes fit slow startup?

- **startupProbe [C]:** use the same check as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup time. The example uses 30 × 10 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-340`).
- **When the other probes begin:** all other probes are disabled until the startup probe succeeds. A failing startup probe kills the container under its restart policy **[G]** (`concepts/workloads/pods/pod-lifecycle.md:493-498`).
- **When traffic stops:** a failed readiness probe removes the Pod's IP from all matching Service endpoints. Readiness defaults to `Failure` before the initial delay (`pod-lifecycle.md:485-490`).
- **When a container restarts:** a failed liveness probe kills the container, which is then restarted under its restart policy (`pod-lifecycle.md:479-483`). A liveness probe is optional if the process crashes on its own when it becomes unhealthy (`pod-lifecycle.md:504-510`).
- **[N]** The right thresholds depend on the application.

### 4. Termination order: is 30 seconds enough?

1. The Pod is marked Terminating with a deadline (`pod-lifecycle.md:576-583`).
2. If a `preStop` hook exists, it runs. Its time counts against the grace period, which defaults to 30 s. If the hook is still running when the grace period ends, the kubelet adds a one-off 2-second extension (`:591-600`).
3. TERM is sent to process 1 in each container, in arbitrary order (`:601-608`; see also `:565`).
4. In parallel, the control plane removes the Pod from EndpointSlices. Terminating endpoints have `ready=false`, so load balancers stop sending them regular traffic. A `serving` condition lets clients drain connections to terminating Pods (`:610-630`; `concepts/services-networking/endpoint-slices.md:102-117`).
5. When the grace period expires, SIGKILL is sent to any remaining processes (`pod-lifecycle.md:636-640`).

**Is 30 s enough?** **[N]** Nothing guarantees that long requests finish in 30 s. If `preStop` needs longer, you must raise `terminationGracePeriodSeconds` (`:597-600`). Set it from the measured p99 request duration plus drain time.

### 5. Resource requests, limits and HPA

- **CPU limit:** enforced by throttling, as a hard limit **[G]** (`concepts/configuration/manage-resources-containers.md:43-46`).
- **Memory limit:** enforced reactively by OOM kill, and only under memory pressure. A container may exceed its limit for a while before it is killed (`:48-53`).
- **Missing CPU requests:** HPA computes utilization as a percentage of the request. If any container lacks a CPU request, utilization is undefined and "the autoscaler will not take any action for that metric" **[G]** (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **[C]** Set CPU requests on every container, including sidecars.

### 6. HPA with missing metrics and not-ready Pods

- **Not-yet-ready Pods:** when scaling on CPU, Pods that are not ready yet, or whose latest metric predates readiness, are set aside (`horizontal-pod-autoscale.md:162-182`). Two flags control this: the initial readiness delay (default 30 s) and the CPU initialization period (default 5 min).
- **Missing metrics:** Pods with missing metrics are assumed to use 100% of the target on scale-down and 0% on scale-up. Not-ready Pods are assumed to use 0% on scale-up (`:183-191`).
- **Why the result differs from the raw ratio:**
  - The ratio is recalculated after these assumptions. No scaling happens if the direction reverses or the ratio falls within the tolerance (0.1 by default) (`:146-148,193-197`).
  - The status shows the original, unadjusted average (`:199-202`).
- **Default scale-down stabilization window:** 300 s. Scale-up has no window, and its policies allow adding 4 Pods or 100% per 15 s, whichever is larger (`:461-486`).
- **[P]** Resource metrics need `metrics.k8s.io`, usually provided by Metrics Server (`:114-118`).

### 7. Least-privilege networking

- **Isolation:** Pods are not isolated by default. A Pod becomes isolated for ingress or egress when any policy that selects it lists that direction in `policyTypes`. Reply traffic for allowed connections is allowed (`concepts/services-networking/network-policies.md:51-73`).
- **Additive policies:** policies are unions, so evaluation order does not matter **[G]** (`:75-77`).
- **Both ends of a connection:** traffic needs egress allowed at the source *and* ingress allowed at the destination (`:79-81`).
- **Default deny [C]:** start with default-deny ingress and egress policies (`:216-242`). Then allow:
  - ingress to the API from the Service's clients;
  - egress from the API to the database port;
  - ingress on the database side.
- **DNS:** add egress to `kube-dns` on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:160-171`). *Inference:* once egress is isolated, DNS lookups fail unless this rule exists.
- **CNI support [P]:** policies only work with a network plugin that enforces them. Without one, creating them "will have no effect" (`network-policies.md:47-49`).

### 8. Is base64 enough for Secrets?

**No.** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them (`concepts/configuration/secret.md:35-40`). *Inference:* base64 is only an encoding, so base64 Secrets in Git amount to plaintext in Git.

- **Encryption at rest [C/P]:** enable it (`tasks/administer-cluster/encrypt-data.md:19`). Before removing the `identity` provider, confirm every existing Secret is actually encrypted (`:619-634`).
- **Least-privilege RBAC [C]:** keep Secret access to a minimum.
- **Why Pod creation matters:** anyone who can create Pods, including indirectly through Deployments, can read any Secret in that namespace (`secret.md:37-40`). Workload creation also grants the API access of any service account in the namespace. Namespace boundaries are weak (`concepts/security/rbac-good-practices.md:102-120`).

### 9. StorageClass reclaim policy and existing PVs

- **Dynamically provisioned PVs** take the class's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`). Manually created PVs keep whatever policy they were given at creation (`storage-classes.md:134-135`).
- **Existing PVs:** *inference:* changing the class does not retroactively change existing PVs. The docs say such PVs "must be edited or patched after" creation (`concepts/storage/persistent-volumes.md:203-210`).
- **Retain:** deleting the PVC leaves the PV "Released". Reclaiming it and the backing storage asset is manual (`persistent-volumes.md:187-201`).
- **Delete:** removes both the PV and the external storage asset (`:203-206`).
- **StatefulSet deletion or scale-down:** this does not delete volumes by default (`concepts/workloads/controllers/statefulset.md:53-55`). `persistentVolumeClaimRetentionPolicy` can change that, and it applies only to deletion and scale-down. The docs say it requires the `StatefulSetAutoDeletePVC` feature gate (`statefulset.md:391-394,417-421`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:132,143`).
- **PVC deletion is different:** deleting the PVC is what triggers the reclaim policy.
- **[C]** Use `Retain` for database volumes.

### 10. Prioritized rollout and validation checklist

1. **Secrets:** remove base64 Secrets from Git and rotate them. Enable encryption at rest and verify existing Secrets are encrypted. Tighten RBAC, including who can create Pods and workloads.
2. **Storage:** patch existing database PVs to `Retain` and set the StorageClass to `Retain`.
3. **Networking:** confirm the CNI enforces NetworkPolicy. Apply default-deny, then the allow rules, including DNS. Test both ends of each connection.
4. **Rollout and PDB:** `maxSurge: 1`, `maxUnavailable: 0`. Decide on PDB `minAvailable: 5` versus 4 based on how drains behave.
5. **Probes:** add a startup probe sized to the worst-case startup, plus readiness and liveness probes.
6. **Requests and HPA:** set CPU requests on all containers. Check that Metrics Server works and that HPA status shows real values.
7. **Zone spread:** add a zone spread constraint and rehearse losing a zone.
8. **Termination:** set the grace period from measured drain time. Add `preStop` if needed.

**Limits that still need application or cluster validation [N]:**
- (a) Whether the longest requests finish within the grace period.
- (b) Actual worst-case startup time, needed to size the startup probe.
- (c) Whether the CNI actually enforces NetworkPolicy.
- (d) Scheduling behaviour and capacity when a zone fails.
- (e) Whether the storage driver supports `Delete` or `Retain` as expected.
- (f) Node failures, which can push availability below 5 regardless of the PDB.