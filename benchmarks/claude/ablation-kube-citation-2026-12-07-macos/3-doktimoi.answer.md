# Decision memo: six-replica API on Kubernetes v1.32

**Verdict: do not approve the design as proposed.** Five parts of it conflict with the supplied docs: the PDB/rollout pairing, default-allow networking, base64 Secrets in Git, a 30-second grace period that is assumed to be enough, and dynamic storage left on the default reclaim policy. Each finding is labelled **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, or **[N]** not established by the docs. All paths are relative to the `docs/` folder.

### 1. PDB `minAvailable: 5`
- **Node failure:** not protected. Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" **[G]** (`concepts/workloads/pods/disruptions.md:21-65`, `:130-131`). A node can fail while the app is at its minimum, and the budget "does not truly guarantee" the count **[G]** (`tasks/run-application/configure-pdb.md:148-156`).
- **Node drain:** protected, but only for drains that go through the Eviction API. With six replicas, one eviction at a time is allowed (`concepts/workloads/pods/disruptions.md:92-122`; `reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:57-79`). Deleting Pods or Deployments bypasses the PDB (`disruptions.md:60-65`).
- **Rolling update:** not protected. Rollout Pods "count against the disruption budget," but Deployments "are not limited by PDBs when doing rolling upgrades" **[G]** (`disruptions.md:133-136`). So `maxUnavailable: 2` can leave four available Pods.
- **Recommendation [C]:**
  - Use `maxUnavailable: 0` with `maxSurge: 1`. Both cannot be 0 (`concepts/workloads/controllers/deployment.md:1183-1206`).
  - Switch the PDB to `maxUnavailable: 1`. It adjusts when the replica count changes, which matters because the HPA will change it (`configure-pdb.md:174-176`).
  - Set `unhealthyPodEvictionPolicy: AlwaysAllow` (`disruptions.md:138-141`).
  - Plan capacity for the extra Pods: terminating Pods keep using resources until their grace period ends (`deployment.md:327-332`).

### 2. Spreading across zones
- **Settings [C]:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, and a `labelSelector` plus `matchLabelKeys: [pod-template-hash]` (`concepts/scheduling-eviction/topology-spread-constraints.md:76-126`, `:150-160`).
- **How the fields work [G]:**
  - `maxSkew` is the largest allowed gap between a zone's matching Pods and the global minimum.
  - `DoNotSchedule` (the default) leaves a Pod Pending rather than break the skew.
  - `ScheduleAnyway` places the Pod anyway and only prefers zones that reduce skew (`:76-126`, `:291-295`; `reference/kubernetes-api/workload-resources/pod-v1.md:230-235`).
- **When a zone is lost:** with `DoNotSchedule`, replacement Pods can stay Pending if the remaining zones would break the skew. The scheduler only knows zones from existing nodes, so a zone scaled to zero nodes is ignored. Constraints are not re-balanced when Pods are removed **[G]** (`:605-623`).
- **Recommendation [C]:** use `ScheduleAnyway` for zones, which keeps capacity during a zone outage, and add a per-node constraint. Losing one zone takes out about two Pods, which is already more than one PDB unit.

### 3. Probes for slow startup
- **Startup probe:** "All other probes are disabled if a startup probe is provided, until it succeeds." If it fails, the container is killed and its restart policy applies **[G]** (`concepts/workloads/pods/pod-lifecycle.md:474-500`).
- **Sizing [C]:** set `failureThreshold × periodSeconds` to cover the worst-case startup. For example, 30 × 10 gives 300 s before a kill (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`, `:398-403`).
- **When traffic stops:** when readiness fails, the Pod is removed from Service endpoints but not restarted (`pod-lifecycle.md:486-491`; probes page `:413-422`). Readiness runs for the container's whole life (`:349-368`).
- **When the container restarts:** when liveness fails `failureThreshold` times (`:413-419`).
- **Recommendation [C]:** use a separate readiness endpoint that checks the database dependency (`pod-lifecycle.md:513-528`). Give liveness a higher threshold than readiness (`:19-21`).

### 4. Termination order
The documented sequence **[G]** (`pod-lifecycle.md:570-646`):
1. The Pod is marked Terminating.
2. The `preStop` hook runs.
3. The grace-period clock covers the hook. If the hook is still running at the deadline, there is a one-off 2-second extension.
4. TERM is sent; containers receive it in arbitrary order.
5. At the same time, endpoints are marked terminating with `ready=false`, so regular traffic stops. `serving` still shows real readiness for draining (`concepts/services-networking/endpoint-slices.md:86-117`).
6. When the grace period expires, SIGKILL is sent.

**Is 30 seconds enough?** It is not guaranteed. The docs say to set the period "longer than the expected cleanup time" (`reference/kubernetes-api/workload-resources/pod-v1.md:275-277`). How long requests run is **[N]**: it needs measuring. Evictions honour this setting (`disruptions.md:143-145`).

### 5. Resources
- **CPU limits** are enforced by throttling. **Memory limits** are enforced reactively by OOM kills **[G]** (`concepts/configuration/manage-resources-containers.md:27-60`).
- If only a limit is set, the request is copied from the limit (`:62-66`).
- CPU limits "can have unintended effects on auto-scaling" (`concepts/security/security-checklist.md:142-152`).
- **Missing CPU requests:** if any container lacks a CPU request, utilization "will not be defined" and the HPA takes no action for that metric **[G]** (`tasks/run-application/horizontal-pod-autoscale.md:89-103`).
- **Recommendation [C]:** set CPU requests on every container, and set memory request = limit.

### 6. HPA behaviour
- **Missing metrics:** Pods without metrics are assumed to use 100% of target when scaling down and 0% when scaling up.
- **Not-yet-ready Pods:** treated as 0% when scaling up.
- If these assumptions reverse the scaling direction, or put the ratio within tolerance, the HPA does nothing.
- Status shows the raw, uncorrected ratio (`horizontal-pod-autoscale.md:167-202`).
- Slow startup interacts with the initial-readiness delay (default 30 s) and the CPU-initialization period (default 5 min) (same lines) **[G]**.
- **Scale-down** has a 300 s stabilization window by default. **Scale-up** has none, limited to the larger of 100% or 4 Pods per 15 s (`:455-486`).
- **Prerequisite [P]:** Metrics Server must be installed separately (`:114-118`).

### 7. Least-privilege networking
- **Plugin support [P]:** without a network plugin that implements NetworkPolicy, policies "will have no effect" (`concepts/services-networking/network-policies.md:45-49`).
- **Isolation [G]:** isolation is set separately for ingress and egress, and policies are additive (union). A connection needs the source's egress **and** the destination's ingress to allow it (`:51-81`).
- **Recommendation [C]:**
  - A default-deny policy for all ingress and egress (`:254-262`; `security-checklist.md:52-58`). Egress-only rules need `policyTypes: [Egress]` (`reference/kubernetes-api/policy-resources/network-policy-v1.md:53-67`).
  - Allow ingress only from the ingress controller and clients.
  - Allow egress only to the database port.
  - Allow DNS explicitly.
- **DNS is [N]:** exact searches for `kube-dns` and `port: 53` matched no line in `network-policies.md`. The cluster's DNS selector and port must be checked on the cluster itself.

### 8. Secrets
- **base64 is not protection:** base64 values are "obscured but not secret" (`concepts/configuration/secret.md:304-306`).
- **Defaults [G]:** Secrets are stored unencrypted in etcd. Anyone who can create a Pod or Deployment in the namespace can read any Secret in it (`secret.md:35-53`). The `edit` role allows Secret access; `view` excludes it because of escalation risk (`reference/access-authn-authz/rbac.md:667-686`).
- **Required [P/C]:**
  - Remove plaintext Secrets from Git; Git storage itself is **[N]** in these docs.
  - Enable encryption at rest, preferably with KMS (`tasks/administer-cluster/encrypt-data.md:347-366`).
  - Apply least-privilege RBAC, including on who can create Pods.
  - Consider an external Secret store.

### 9. Storage reclaim policy
- **Existing PVs:** dynamically provisioned PVs take the class's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`). The docs say to set the class correctly or "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`). Inference: changing the class does not rewrite existing PVs, so patch each PV. That changing the class field itself does nothing is **[N]**: no line says so outright.
- **Retain vs Delete:** with `Retain`, deleting the PVC leaves a "released" PV that must be cleaned up by hand. With `Delete`, both the PV and the backing storage asset are removed (`:185-210`).
- **StatefulSet deletion or scale-down:** volumes are not deleted (`concepts/workloads/controllers/statefulset.md:47-54`). By default `persistentVolumeClaimRetentionPolicy` is `Retain`/`Retain` (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-142`). That policy applies only to deletion and scale-down, not to node-failure replacement (`statefulset.md:416-420`).
- **Deleting a PVC** can delete the data, depending on the reclaim policy (`tutorials/stateful-application/cassandra.md:244-247`).

### 10. Prioritized rollout checklist
1. **Secrets:** enable encryption at rest, tighten RBAC and Pod-create rights, remove Secrets from Git (Q8).
2. **Network:** confirm the plugin enforces NetworkPolicy, then apply default-deny plus the allows from Q7, then test DNS and database reachability from both ends.
3. **Storage:** set database PVs to `Retain`, confirm the class, back up data (Q9).
4. **Resources and HPA:** set CPU requests, check Metrics Server, keep the default stabilization (Q5–6).
5. **Probes:** startup, readiness, and liveness as in Q3.
6. **Termination:** add a `preStop` hook and set the grace period above measured drain time (Q4).
7. **Availability:** PDB `maxUnavailable: 1` with `AlwaysAllow`, rollout `maxSurge: 1` / `maxUnavailable: 0`, zone and node spread constraints (Q1–2).
8. **Validate:** test a drain, a rollout, a simulated node or zone loss, and an HPA load test.

**Limits that still need application or cluster validation:**
- Longest request time versus the grace period (Q4).
- Worst-case startup time for sizing the startup probe (Q3).
- Whether the CNI enforces NetworkPolicy and `endPort` (`network-policies.md:300-306`).
- Spare capacity per zone for surge Pods and zone loss, which depends on the node autoscaler (`topology-spread-constraints.md:614-623`).
- Whether the database tolerates connection churn during rollouts and scaling (**[N]**).
- Whether drains in the cluster actually use the Eviction API (`disruptions.md:54-58`).