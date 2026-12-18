# Decision memo: six-replica API on Kubernetes v1.32

**Verdict:** Do not approve the design as proposed. Three parts are unsafe:

- `minAvailable: 5` combined with `maxUnavailable: 2` does not give the availability the team expects.
- Secrets stored as base64 in Git are not protected.
- Default-allow networking gives no isolation at all.

The other parts are workable only after the settings and validation steps below. Each claim is tagged **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, or **[N]** not established by these docs. All paths are relative to `docs/`.

---

### 1. Does the PDB keep five replicas available?

- **Node failure: no.** Hardware failure, a VM disappearing, a kernel panic and node-pressure eviction are "involuntary disruptions" (`concepts/workloads/pods/disruptions.md:23-37`). These "cannot be prevented by PDBs; however they do count against the budget" (`…/disruptions.md:130-131`) **[G]**.
- **Node drain: yes, within limits.** `kubectl drain` uses the Eviction API, which respects the PDB. Evictions may be rejected and retried until a timeout (`…/disruptions.md:107-117`) **[G]**. Deleting Pods or Deployments directly bypasses the PDB (`…/disruptions.md:62-65`). With six replicas and `minAvailable: 5`, only one eviction is allowed at a time (example of this behaviour: `…/disruptions.md:119-122`). An unhealthy Pod can stall the drain unless the PDB uses `AlwaysAllow` as its unhealthy-Pod eviction policy (`…/disruptions.md:138-141`) **[C]**.
- **Rolling update: no.** Deployments "are not limited by PDBs when doing rolling upgrades" (`…/disruptions.md:133-136`) **[G]**. `maxUnavailable: 2` allows availability to drop to 4 (`concepts/workloads/controllers/deployment.md:1191-1199`). That is below the PDB's 5.
- **Recommendation [C]:** use `maxUnavailable: 0` with `maxSurge: 1` (or 2). `maxUnavailable` may be 0 as long as `maxSurge` is not 0 (`reference/kubernetes-api/workload-resources/deployment-v1.md:101,106-108`). Expect extra capacity during rollouts, because terminating Pods are not counted and keep consuming resources until their grace period ends (`deployment.md:327-332`). Keep `minAvailable: 5`, or set `maxUnavailable: 1` on the PDB. Do not use 6: requiring zero evictions blocks every drain (`tasks/run-application/configure-pdb.md:157-161`).

### 2. Spreading replicas across zones

- **`topologyKey`** is a node-label key. Nodes with the same value form one domain, so `topology.kubernetes.io/zone` makes each zone a domain (`reference/kubernetes-api/workload-resources/pod-v1.md:226`).
- **`maxSkew` with `DoNotSchedule`** caps the difference between a zone's matching Pod count and the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:78-93`). With `ScheduleAnyway`, the scheduler only prefers placements that reduce skew. `DoNotSchedule` is the default. The scheduler will not make an existing imbalance worse (`pod-v1.md:230-233`).
- **Recommendation [C]:** `maxSkew: 1`, zone key, `DoNotSchedule`, giving 2/2/2.
- **Zone outage:** with `DoNotSchedule`, the replacement Pod stays Pending if the constraint cannot be satisfied (`topology-spread-constraints.md:292-295`). Nodes without the label are skipped. Whether an empty zone counts toward the global minimum depends on eligible domains and minDomains (`topology-spread-constraints.md:88-89`). Lost capacity is not automatically recovered in the surviving zones **[N]**. The team must choose between strict spread and capacity in the surviving zones, and test it.

### 3. Probes for slow startup

- **Startup probe [C]:** use the same check as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup time. Example: 30 × 10 s = 300 s. If the probe never succeeds, the container is killed and the restart policy applies (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **When other probes begin:** "All other probes are disabled if a startup probe is provided, until it succeeds" (`concepts/workloads/pods/pod-lifecycle.md:476-500`) **[G]**.
- **When traffic stops:** when readiness fails, the Pod's IP is removed from the endpoints of matching Services. Readiness defaults to `Failure` before the initial delay (`pod-lifecycle.md:487-491`).
- **When a container restarts:** a liveness failure makes the kubelet kill the container (`pod-lifecycle.md:481-484`; also `pod-v1.md:1018-1028`).
- **Not established [N]:** the docs do not say what timeout values are right for this application. That needs measurement.

### 4. Termination order, and whether 30 seconds is enough

1. The Pod is marked Terminating, and the kubelet runs `preStop` if the grace period is not 0. The default grace period is 30 s. If `preStop` is still running when the grace period expires, the kubelet grants a one-time 2 s extension. A longer `preStop` requires raising `terminationGracePeriodSeconds` (`pod-lifecycle.md:584-603`).
2. TERM is then sent to PID 1 in each container. Containers receive it in arbitrary order (`pod-lifecycle.md:603-611`).
3. At the same time, the control plane updates EndpointSlices. Terminating endpoints get `ready=false`, so load balancers stop using them for regular traffic. `serving` shows actual readiness for connection draining (`pod-lifecycle.md:612-631`; `concepts/services-networking/endpoint-slices.md:102-117`).
4. When the grace period expires, the container runtime sends SIGKILL to any remaining processes (`pod-lifecycle.md:636-640`, `570-576`).

**30 seconds is not guaranteed to finish long requests [N].** The `preStop` hook and SIGTERM handling share one clock. Evictions follow the same grace-period rule (`disruptions.md:143-145`). Set the grace period above your p99 request time plus `preStop` time **[C]**.

### 5. CPU, memory and HPA

- **CPU limit:** enforced by throttling. It is a hard cap (`concepts/configuration/manage-resources-containers.md:43-46`).
- **Memory limit:** enforced reactively by OOM kills, and only under memory pressure (`…:48-54`).
- **Requests** are a scheduling baseline, and a container can use more than its request (`…:32-34`).
- **Missing CPU requests break utilization-based HPA [G]:** if any container in a Pod lacks the relevant request, the Pod's CPU utilization is undefined and the HPA "will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **[C]** Set CPU requests on every container. Set memory limits deliberately. Validate that CPU limits do not throttle long requests.

### 6. HPA: missing metrics, not-ready Pods, and stabilization

- Pods being deleted are ignored, and failed Pods are discarded. Pods with missing metrics, and (for CPU) not-yet-ready Pods, are set aside (`horizontal-pod-autoscale.md:154-176`).
- Missing metrics are assumed to be 100% of target on scale-down and 0% on scale-up. Not-yet-ready Pods count as 0% on scale-up. If the recalculated ratio reverses direction or falls within tolerance, the HPA does nothing (`…:181-197`). The status reports the original, unadjusted value (`…:199-202`).
- The readiness timing windows default to 30 s (`--horizontal-pod-autoscaler-initial-readiness-delay`) and 5 minutes (`--horizontal-pod-autoscaler-cpu-initialization-period`) (`…:166-176`).
- **Default stabilization:** scale-down uses a 300 s window, and scale-up has none. Scale-up is limited to the larger of 4 Pods or 100% per 15 s (`…:457-486`).
- **Why scaling differs from the raw ratio:** the conservative assumptions above, the tolerance, the stabilization window and these policies. Because of slow startup, new Pods will dampen scale-up for some time.
- **[P]** The Metrics Server must be deployed separately (`…:113-117`).

### 7. Least-privilege networking

- **[P]** Policies only work if the network plugin supports NetworkPolicy. Without such a controller they "will have no effect" (`concepts/services-networking/network-policies.md:47-49`).
- A Pod is non-isolated by default. A policy selecting the Pod with `Ingress` or `Egress` in `policyTypes` isolates it in that direction. Allowed rules combine additively, and reply traffic is implicitly allowed (`…:53-77`).
- A connection needs both the source Pod's egress policy and the destination Pod's ingress policy to allow it (`…:79-81`).
- **[C]** Start with a namespace default-deny for all traffic (`…:256-262`). Then add explicit allows: ingress from the client or ingress tier on the API port, and egress to the database's port.
- **DNS:** the retrieved docs contain no DNS-specific example **[N]**. It is an inference that a default-deny egress policy also blocks DNS lookups, so an explicit DNS egress rule is needed. Confirm this by testing.

### 8. Secrets

- **Base64 is not protection.** Documented: base64-encoded content is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default. Anyone with API access or etcd access can read them (`secret.md:35-37`). It is an inference, not from the docs, that committing base64 values to Git exposes them to anyone with access to the repository.
- **Required steps:** enable encryption at rest, apply least-privilege RBAC, restrict access to specific containers, and consider external secret stores (`secret.md:42-48`). Encryption at rest protects etcd backups (`tasks/administer-cluster/securing-a-cluster.md:253-265`) **[P, cluster-admin]**.
- **Why Pod-creation rights matter:** anyone allowed to create a Pod, or a Deployment, in the namespace can read any Secret there (`secret.md:37-40`). They can also act as any ServiceAccount in it (`concepts/security/rbac-good-practices.md:102-120`). The built-in `view` role deliberately excludes Secrets (`reference/access-authn-authz/rbac.md:676-685`).

### 9. Storage reclaim policy

- Dynamically provisioned PVs take the StorageClass `reclaimPolicy` when they are created. The default is `Delete` (`concepts/storage/storage-classes.md:126-135`). Existing PVs otherwise "must be edited or patched after [they are] created" (`concepts/storage/persistent-volumes.md:203-210`). Inference: changing the class does not retroactively change existing PVs.
- **`Retain`:** after the PVC is deleted, the PV becomes "released" and its data stays. An admin must reclaim it manually (`persistent-volumes.md:187-199`).
- **`Delete`:** removes both the PV and the external storage asset (`…:203-207`).
- **StatefulSet:** deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). The optional `whenDeleted`/`whenScaled` policies default to `Retain`. They apply only when the StatefulSet is deleted or scaled down, not to node-failure replacements (`statefulset.md:389-436`).
- **[C]** Use `Retain` for database data.

### 10. Prioritized checklist

1. Enable encryption at rest, remove plaintext Secrets from Git, and tighten RBAC including Pod and Deployment creation rights (Q8).
2. Confirm the CNI enforces NetworkPolicy, apply default-deny, then add explicit allows. Test DNS and database paths from both ends (Q7).
3. Set Deployment `maxUnavailable: 0` / `maxSurge ≥ 1`, keep the PDB at 5 (or `maxUnavailable: 1`), and set `AlwaysAllow` (Q1).
4. Add startup, readiness and liveness probes sized to measured startup time (Q3).
5. Set `terminationGracePeriodSeconds` and a `preStop` hook from p99 request duration (Q4).
6. Set CPU requests on all containers, review limits, and confirm Metrics Server is present (Q5–6).
7. Add a zone spread constraint, and run a zone-outage drill (Q2).
8. Patch existing database PVs to `Retain`, and check the StorageClass default (Q9).
9. Run a drain drill and a rollout drill, watching available replicas.

**Limits still needing validation [N]:**
- Five-replica availability during node or zone failure. The PDB cannot prevent these.
- Whether long requests finish within the grace period, and whether clients honour terminating-endpoint behaviour.
- Spare capacity in the surviving zones under `DoNotSchedule`.
- HPA responsiveness given slow startup and the 300 s scale-down window.
- Whether the CNI enforces NetworkPolicy, and that DNS works under policy.
- Database consistency and backup integrity. These docs do not cover it.