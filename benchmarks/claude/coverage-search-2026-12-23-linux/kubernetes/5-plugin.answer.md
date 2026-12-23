# Decision memo: production review of the six-replica API Deployment

**Basis:** Kubernetes v1.32 documentation in `docs/`. All paths below are relative to that folder. Each claim is labelled as one of: **Guarantee** (the docs promise it), **Config** (a choice the team makes), **Prereq** (something that must exist for it to work) or **Not established** (the docs don't cover it). Anything marked *inference* is my reasoning, not something a document states.

**Verdict:** Don't approve the design as proposed. Five items have to change first: the rollout settings conflict with the PDB, the 30-second grace period hasn't been checked against real request length, networking is default-allow, Secrets in Git are effectively plaintext, and storage reclaim behaviour is undecided.

---

### 1. Does the PDB keep five replicas available?

No, not in any of the three cases.

- **Node failure:** A node failure is an involuntary disruption. **Guarantee:** a PDB cannot prevent it, although the lost Pods do count against the budget (`concepts/workloads/pods/disruptions.md:130-131`). Losing a zone that holds two Pods would leave four.
- **Node drain:** `kubectl drain` uses the Eviction API. That API respects the PDB and retries rejected evictions until they succeed or a timeout is reached (`disruptions.md:107-122`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time. Evicted Pods still shut down gracefully (`disruptions.md:143-145`).
  - **Config:** The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy, so unhealthy Pods don't block a drain (`disruptions.md:138-141`).
  - If you set `minAvailable` equal to the replica count, a drain can never finish (`tasks/run-application/configure-pdb.md:157-161`).
- **Rolling update:** Deployments are not limited by PDBs during rolling updates (`disruptions.md:133-136`). With `maxUnavailable: 2`, the Deployment may drop to 4 available Pods (`concepts/workloads/controllers/deployment.md:1189-1199`).

**Recommended rollout:** `maxUnavailable: 0` with `maxSurge: 1` (or 2). This is allowed because only one of the two fields may be 0 (`deployment.md:1189-1205`). It keeps all 6 Pods available during an update, as long as the surge Pods can be scheduled (Prereq: spare capacity).

### 2. Spreading replicas across zones

- **Config:** Use `topologyKey: topology.kubernetes.io/zone`. Nodes that share the same label value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:118-123`). The registered label keys are recommended (`:196-211`).
- **`maxSkew`:** With `DoNotSchedule`, this is the largest allowed difference between a zone's Pod count and the global minimum (`:82-92`). Use `maxSkew: 1` for a 2/2/2 layout.
- **`DoNotSchedule` vs `ScheduleAnyway`:** `DoNotSchedule` (the default) refuses to place a Pod that would break the constraint. `ScheduleAnyway` places it anyway but prefers zones that reduce skew (`:124-126`). Without any constraints, the built-in default is only `ScheduleAnyway` with `maxSkew: 5` per zone (`:532-547`), which is too weak here.
- **When a zone is unavailable (Not established beyond these points):**
  - `DoNotSchedule` can leave replacement Pods Pending.
  - The scheduler only knows about zones that currently have nodes (`:613-623`).
  - Constraints are not re-enforced when Pods are removed (`:605-608`).
  - `minDomains` makes the global minimum 0 when fewer domains are eligible (`:94-116`).
- **Recommendation:** Hard zone spread (`DoNotSchedule`, `maxSkew: 1`) plus a soft per-node constraint (`ScheduleAnyway`). Test whether Pending Pods during a zone outage are acceptable.

### 3. Probes for slow startup

- **Startup probe:** While it is running, all other probes are disabled. If it fails, the container is killed and the restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:492-497`). Liveness and readiness probes, and their `initialDelaySeconds`, only start after it succeeds (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35, 398-402`).
  - **Config:** Choose `failureThreshold × periodSeconds` to cover the worst-case startup time. For example, 30 × 10 gives 300 seconds (`:322-347`).
- **Readiness probe:** When it fails, the Pod's IP is removed from all matching Service endpoints. This is when traffic stops; the container is not restarted (`pod-lifecycle.md:485-490`).
- **Liveness probe:** When it fails, the kubelet kills the container (`pod-lifecycle.md:479-483`; `reference/kubernetes-api/workload-resources/pod-v1.md:1020-1024`).
- **Recommendation:** Keep liveness checks cheap and tolerant so that long requests don't cause false restarts.

### 4. Termination order and the 30-second grace period

1. The Pod is marked Terminating with a deadline.
2. The `preStop` hook runs, and it counts against `terminationGracePeriodSeconds`, which defaults to 30. If the hook is still running when the grace period ends, the kubelet adds a one-off 2-second extension. If `preStop` needs longer, you must raise the grace period (`pod-lifecycle.md:584-603`).
3. TERM is then sent to PID 1 in each container, in arbitrary order (`:604-611`).
4. At the same time, the control plane removes the Pod from service. Terminating endpoints get `ready=false`, so load balancers stop sending regular traffic. The `serving` condition is still exposed for draining (`:613-632`; `concepts/services-networking/endpoint-slices.md:110-124`).
5. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:636-640`).

**Is 30 seconds guaranteed to finish requests?** No. The docs guarantee only the sequence above, not that work completes. Set the grace period to at least `preStop` time plus the longest request plus margin (Config).

### 5. CPU and memory resources

- **CPU limit:** Enforced by throttling. It is a hard cap (`concepts/configuration/manage-resources-containers.md:43-46`).
- **Memory limit:** Enforced by OOM kill, reactively and only under memory pressure (`:48-53`).
- **Effect on autoscaling:** HPA utilization is a percentage of *requested* CPU (`reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v1.md:92`). If any container lacks a CPU request, utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:98-101`).
- **Config:** Set CPU requests on every container, including sidecars, and set memory limits. Whether to use a CPU limit is a latency trade-off to measure, not a documented rule.

### 6. HPA behaviour

- **Missing metrics and not-ready Pods:**
  - Pods missing metrics are set aside, and so are not-yet-ready Pods when scaling on CPU (`horizontal-pod-autoscale.md:155-165`). Terminating and failed Pods are ignored (`:155-158`).
  - On a scale-up, not-ready Pods are assumed to be using 0%, which dampens the increase (`:188-191`).
  - If the recalculated ratio reverses direction or falls within tolerance, nothing happens. Status reports the raw value (`:193-202`).
- **Why scaling can differ from the raw ratio:**
  - A tolerance of 0.1 by default (`:146-148`).
  - Default scale-down stabilization of 300 seconds (`:461-482`).
  - Scale-up policies of 100% or 4 Pods per 15 seconds (`:461-482`).
- **Interaction with Q3:** Slow startup keeps new Pods not-ready, which further mutes scale-up.

### 7. Least-privilege networking

- **Prereq:** The network plugin must implement NetworkPolicy. Without it, policies have no effect (`concepts/services-networking/network-policies.md:45-49`). Features such as `endPort` or SCTP depend on the plugin (`:264-273, 301-307`).
- **Isolation:** A Pod becomes isolated for a direction when any policy that selects it lists that direction. Policies are additive, so the result is the union of what they allow, regardless of order (`:59-77`).
- **Both ends:** A connection needs egress allowed on the source *and* ingress allowed on the destination (`:79-81`). Reply traffic is implicitly allowed (`:63-64`).
- **Exceptions:** Traffic to and from a Pod's own node is always allowed (`:27-36`).
- **Plan:**
  1. A default-deny policy for both directions in the namespace.
  2. Allow ingress to the API only from the ingress or client Pods.
  3. Allow API egress only to the database port.
  4. Allow egress to DNS.
  5. A matching ingress rule on the database Pods.
- **Note:** I found no specific DNS port example in the material I retrieved. That DNS needs an egress allowance is inference from the isolation rules.

### 8. Secrets in Git

base64 is not protection.

- **Guarantee (negative):** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and anyone who can create a Pod, or indirectly a Deployment, in the namespace can read every Secret in that namespace (`concepts/configuration/secret.md:35-40`).
- **Required steps:**
  1. Enable encryption at rest (`secret.md:44`). Existing data stays unencrypted until it is rewritten (`tasks/administer-cluster/encrypt-data.md:139-143`).
  2. Use least-privilege RBAC on Secrets (`secret.md:45-47`).
  3. Restrict which users can create workloads.
  4. Use separate namespaces (`secret.md:667-674`).
  5. Consider external secret stores (`secret.md:48`).
- **Config:** Remove the Secret manifests from Git and rotate everything that has been committed. The rotation step is inference.

### 9. Storage reclaim policy

- **New PVs:** Dynamically provisioned PVs inherit the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-132`).
- **Existing PVs:** If the class doesn't match expectations, each existing PV must be edited or patched (`concepts/storage/persistent-volumes.md:205-210`). *Inference:* changing the class therefore doesn't change PVs already created.
- **`Retain`:** After the PVC is deleted, the PV becomes "Released" and the data stays until an administrator reclaims it manually (`persistent-volumes.md:185-199`).
- **`Delete`:** Removes both the PV and the external storage asset (`:201-205`).
- **PVC deletion vs StatefulSet deletion/scaling:**
  - The StatefulSet `whenDeleted` and `whenScaled` retention policies apply only when the StatefulSet is deleted or scaled down. Both default to `Retain`.
  - If a Pod is replaced after node failure, it keeps its PVC (`concepts/workloads/controllers/statefulset.md:400-425`).
  - *Inference:* deleting a PVC directly releases the PV, and the PV's own reclaim policy then decides what happens to the data.
- **Recommendation:** Use `Retain` for database volumes and patch the existing PVs.

### 10. Prioritized checklist

1. Patch the database PVs to `Retain` and confirm the backup and restore process.
2. Move Secrets out of Git, enable and verify encryption at rest, tighten RBAC on Secrets and Pod creation, and rotate the exposed credentials.
3. Confirm the network plugin enforces NetworkPolicy, apply default-deny plus the allow-list, and test the API→database path, DNS and ingress.
4. Set `maxUnavailable: 0` and `maxSurge: 1`. Keep the PDB at `minAvailable: 5` (or `maxUnavailable: 1`) with `AlwaysAllow`, and run a test drain.
5. Add hard zone spread with `maxSkew: 1`.
6. Add startup, readiness and liveness probes sized from measured startup time.
7. Add a `preStop` hook and size `terminationGracePeriodSeconds` from the longest request.
8. Set CPU requests on all containers and memory limits, then tune the HPA.

**Limits these documents don't guarantee, which need application or cluster validation:**

- **(a)** The real upper bound on request duration, and whether all in-flight requests finish before SIGKILL.
- **(b)** Whether the surviving zones have enough capacity for 6 Pods plus surge during a zone outage. `DoNotSchedule` may leave Pods Pending.
- **(c)** Whether your specific network plugin enforces the policies you write.
- **(d)** How the application and the database client behave on reconnect and during throttling.
- **(e)** Whether the storage plugin actually supports the chosen reclaim behaviour, and how backups are restored.
- **(f)** Whether HPA reaction time is fast enough for real traffic spikes, given slow startup and the stabilization window.