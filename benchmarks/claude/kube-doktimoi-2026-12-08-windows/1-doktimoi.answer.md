Evidence is gathered; writing the memo now.

# Decision memo: API Deployment production design (Kubernetes v1.32 docs)

**Verdict:** Do not approve the design as proposed. Four parts conflict with each other or are unsafe. The PDB and rollout settings contradict each other. Termination timing is not checked against request length. Network policy is missing. Secrets are stored in Git with only base64 encoding.

Labels used below: **[G]** a documented guarantee, **[C]** a configuration choice, **[P]** a prerequisite, **[N]** something the docs do not establish. Paths are relative to `docs/`.

---

### 1. Does the PDB guarantee five available replicas?

No. It does not guarantee five replicas in any of the three cases.

- **Node failure:** this is an involuntary disruption (`concepts/workloads/pods/disruptions.md:21-34`). **[G]** PDBs cannot prevent involuntary disruptions, but those disruptions do count against the budget (`disruptions.md:92-131`). If the node or zone holding 2 of the 6 pods is lost, 4 remain.
- **Node drain:** this is voluntary. `kubectl drain` uses the Eviction API, which is temporarily rejected while the budget is exhausted and retried later (`disruptions.md:92-131`). With 6 replicas and `minAvailable: 5`, one pod can be evicted at a time. **[G]** This protection holds only for tools that call the Eviction API. Deleting Pods or Deployments directly bypasses PDBs (`disruptions.md:61-64`). **[C]** Under the default `IfHealthyBudget` policy, a drain can be blocked by pods that never become Ready. `AlwaysAllow` is the recommended setting (`tasks/run-application/configure-pdb.md:242-278`; `disruptions.md:133-145`).
- **Rolling update:** Deployments are not limited by PDBs during rolling upgrades. The pods taken down by the rollout still count against the budget (`disruptions.md:133-136`). **[G]** `maxUnavailable: 2` lets the Deployment drop to 4 available, which breaks the intent of `minAvailable: 5` (`concepts/workloads/controllers/deployment.md:1189-1199`). While the rollout runs, the budget is also exhausted, so a concurrent drain stalls.

**Recommendation [C]:** `maxUnavailable: 0, maxSurge: 1`. `maxSurge` must not be 0 when `maxUnavailable` is 0 (`deployment.md:1189-1199`, `1201-1212`). The cluster needs spare capacity for the extra pod (**[N]** not verified). Alternatively, express the PDB as `maxUnavailable: 1` so it stays meaningful when HPA changes the replica count. The intended pod count is taken from `.spec.replicas` (`disruptions.md:92-131`).

### 2. How should replicas be spread across zones?

**Recommendation [C]:** use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`.

- **`maxSkew`:** this field is required and must be greater than 0. With `DoNotSchedule`, it is the maximum allowed difference from the global minimum. With `ScheduleAnyway`, the scheduler only prefers domains that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:76-93`).
- **`topologyKey`:** nodes without the label are skipped. `DoNotSchedule` leaves a pod Pending when the constraint cannot be met (`topology-spread-constraints.md:262-333`).
- **`ScheduleAnyway`:** the pod always schedules. The zone preference is weighed together with other scoring priorities (`topology-spread-constraints.md:335-354`).

**When a zone is unavailable:**

- **[G]** The scheduler learns topology domains only from existing nodes.
- **[G]** Constraints are not re-checked when pods are removed, so the spread can become imbalanced (`topology-spread-constraints.md:605-623`).
- **[N]** The docs do not state exactly how `DoNotSchedule` behaves when a zone's nodes become NotReady but still exist. Treat it as a risk (inference): replacement pods may stay Pending. Choose deliberately between strict spreading (`DoNotSchedule`) and keeping capacity up (`ScheduleAnyway`), and test zone loss.
- **[C]** `minDomains` is allowed only together with `DoNotSchedule` (`topology-spread-constraints.md:107-112`).

### 3. Which probes fit slow startup?

- **Startup probe:** use the same check as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup time. The documented example is 30 × 10 s = 300 s. If the probe never succeeds, the container is killed and handled by `restartPolicy` (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **[G] When the other probes begin:** all other probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:474-500`).
- **[G] When traffic stops:** if readiness fails, the Pod's IP is removed from the endpoints of matching Services. Readiness before the initial delay is `Failure` (`pod-lifecycle.md:474-500`; `configure-liveness-readiness-startup-probes.md:1-41`).
- **[G] When a container restarts:** a failed liveness probe kills the container (`pod-lifecycle.md:474-500`).
- **[C]** Give liveness a higher `failureThreshold` than readiness, so a pod is marked not-ready before it is killed. Badly designed liveness probes cause cascading restarts under load (`configure-liveness-readiness-startup-probes.md:1-48`). Liveness should not depend on the database (inference).

### 4. Termination order. Are 30 seconds enough?

1. The Pod is marked Terminating with a deadline. The kubelet runs `preStop`, and the 30-second default grace period covers this hook. If `preStop` is still running when the period ends, the kubelet grants one extra 2 seconds (`pod-lifecycle.md:584-610`).
2. The kubelet then sends TERM to PID 1 of each container, in arbitrary order (`pod-lifecycle.md:584-610`).
3. At the same time, the endpoints are marked terminating with `ready=false`. Load balancers stop sending regular traffic, and `serving` shows actual readiness for draining (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:100-117`).
4. When the grace period expires, SIGKILL is sent to any process still running (`pod-lifecycle.md:634-660`).

**[N]** 30 seconds is not guaranteed to be enough. `preStop` time comes out of the same budget, and the docs tell you to raise `terminationGracePeriodSeconds` when needed (`pod-lifecycle.md:584-610`). Set it from measured p99 request duration plus `preStop` time. Eviction honours this setting (`disruptions.md:133-145`).

### 5. CPU, memory and HPA

- **[G] CPU limits are enforced by throttling.** A container cannot use more CPU than its limit.
- **[G] Memory limits are enforced reactively by OOM kill**, which happens under memory pressure (`concepts/configuration/manage-resources-containers.md:27-67`).
- **[G]** A container may use more than its request.
- **[G]** If only a limit is set, the limit is copied as the request (`manage-resources-containers.md:27-67`).
- **[G] Missing CPU requests break utilization-based HPA.** If any container in the Pod lacks a CPU request, CPU utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`).

**[C]** Set a CPU request on every container, sidecars included. Set a memory limit. Treat a CPU limit as a deliberate choice, because throttling slows down long requests and startup (inference).

### 6. HPA behaviour

- **Not-yet-ready Pods and missing metrics:** Pods being deleted are ignored, and failed Pods are discarded. Pods with missing metrics are set aside. For CPU, Pods that are not yet ready are also set aside (`horizontal-pod-autoscale.md:120-166`).
- **Conservative recalculation:** when metrics are missing, the HPA assumes 100% of target on scale-down and 0% on scale-up. Not-ready pods count as 0% on scale-up. If the recalculated ratio reverses direction or falls within tolerance, the HPA does nothing (`horizontal-pod-autoscale.md:167-202`).
- **Initialization windows:** the readiness delay defaults to 30 s, and the CPU initialization period to 5 min (`horizontal-pod-autoscale.md:167-202`).
- **[G] Default stabilization:** scale-down uses a 300 s stabilization window. Scale-up has no window but is rate-limited to +4 pods or +100% per 15 s (`horizontal-pod-autoscale.md:455-486`).
- **Why scaling differs from the raw ratio:** the 0.1 tolerance, set-aside pods, stabilization, rate policies, and the `ceil` rounding (`horizontal-pod-autoscale.md:120-166`).

Slow startup therefore delays both readiness and scale-up relief (inference).

### 7. Least-privilege networking

- **[P]** NetworkPolicy works only with a network plugin that implements it. Without one, a policy has no effect (`concepts/services-networking/network-policies.md:45-81`).
- **[G] Ingress and egress isolation are independent.** A pod becomes isolated in a direction once any policy selecting it lists that direction.
- **[G] Policies are additive.** Allowed traffic is the union of the applicable policies, and reply traffic is allowed implicitly.
- **[G] Both ends must allow a connection:** egress on the source and ingress on the destination (`network-policies.md:45-81`).
- **[C]** Start with a default deny for both directions in the namespace (`network-policies.md:254-262`; `concepts/security/security-checklist.md:52-93`). Then allow:
  - ingress to the API from the ingress or load-balancer source;
  - egress from the API to the database port;
  - ingress on the database side from the API;
  - egress to DNS.
- **DNS:** the `kube-dns` Service listens on 53/UDP and 53/TCP in `kube-system` (`tasks/administer-cluster/dns-debugging-resolution.md:158-181`). **[N]** The policy docs searched do not give a DNS rule. Validate it on your CNI.
- **[N]** Whether NetworkPolicy sees the original source IP when traffic comes in through cluster ingress is undefined and depends on the plugin (`network-policies.md:142-203`).

### 8. Secrets

Base64 encoding is not protection.

- **[G]** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them.
- **[G]** Anyone who can create a Pod, or a Deployment, in the namespace can read every Secret in that namespace.
- Required steps: encryption at rest, least-privilege RBAC, limiting which containers can access a Secret, and considering an external secret store (`concepts/configuration/secret.md:1-53`).
- **[G]** Workload creation also grants the API access of any ServiceAccount in the namespace. Namespace boundaries are weak (`concepts/security/rbac-good-practices.md:100-120`).
- **[P]** Encryption at rest applies when data is written, after the API server is reconfigured. Existing Secrets must be rewritten to become encrypted (`tasks/administer-cluster/encrypt-data.md:523-532`).

Remove plaintext (base64) Secrets from Git (inference: Git is outside these controls).

### 9. Storage reclaim policy

- **[G]** Dynamically provisioned PVs get the StorageClass `reclaimPolicy` when they are created. The default is `Delete` (`concepts/storage/storage-classes.md:126-135`).
- **[G]** A PV that already exists must be edited or patched itself (`concepts/storage/persistent-volumes.md:201-210`). **[N]** The docs do not explicitly say that changing a class leaves existing PVs alone. Inference: existing PVs keep their current policy.
- **Retain:** after the PVC is deleted, the PV becomes "Released". An administrator must delete the PV and then clean up and delete the storage asset by hand (`persistent-volumes.md:185-199`).
- **Delete:** deletes both the PV and the external storage asset (`persistent-volumes.md:201-210`).
- **PVC deletion versus StatefulSet deletion or scaling:** deleting or scaling down a StatefulSet does not delete its volumes by default (`tutorials/stateful-application/cassandra.md:239-263`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) controls only the PVCs. It applies only to deletion or scale-down, not to replacements after node failure (`concepts/workloads/controllers/statefulset.md:387-436`). Once a PVC is deleted, the PV's reclaim policy decides what happens to the data.

For database data, use `Retain` (inference).

### 10. Prioritized rollout and validation checklist

1. Confirm the CNI enforces NetworkPolicy. Apply default deny, then add the allow rules for clients, the database and DNS (Q7).
2. Enable encryption at rest and rewrite existing Secrets. Restrict RBAC on Secrets and on Pod/workload creation. Remove the Secrets from Git (Q8).
3. Set the StorageClass or the existing PVs to `Retain`, and verify it per PV (Q9).
4. Add CPU and memory requests to every container, then enable the HPA (Q5).
5. Add startup, readiness and liveness probes sized from measured startup time (Q3).
6. Size `terminationGracePeriodSeconds` from request duration plus `preStop` time (Q4).
7. Configure the rollout as `maxUnavailable: 0, maxSurge: 1`. Use a PDB with `maxUnavailable: 1` and `AlwaysAllow` (Q1).
8. Add zone topology spread with `maxSkew: 1`, and choose the `whenUnsatisfiable` mode explicitly (Q2).
9. Test a drain, a rollout during load, the loss of one zone, and an HPA scale-up from cold.

**Limits that still need application or cluster validation (not guaranteed by these docs):**

- That 30 s, or any grace period, lets the longest requests finish. It depends on the application and the load balancer.
- That spare capacity exists for surge pods and for rescheduling after a zone loss. With the spread constraint, pods may stay Pending.
- That the CNI enforces policy, that the DNS rule is correct, and how NetworkPolicy sees source IPs (plugin-specific).
- The database's own availability, failover and data safety. These docs describe Kubernetes objects, not database behaviour.
- That HPA reaction time (5-minute CPU initialization period, 300 s downscale window) fits the traffic pattern.