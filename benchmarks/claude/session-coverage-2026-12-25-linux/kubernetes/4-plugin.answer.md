# Decision memo: production review of the API Deployment (Kubernetes v1.32 docs only)

**Recommendation:** Do not approve the design as proposed. Four parts conflict with what the docs actually guarantee:

- **PDB vs. rollout:** `minAvailable: 5` cannot hold while a rollout with `maxUnavailable: 2` runs.
- **Shutdown time:** a 30-second grace period has no tie to how long the API's requests take.
- **Networking:** default-allow is the opposite of least privilege.
- **Secrets:** base64 Secrets in Git are not protected.

The storage plan is acceptable only if the reclaim policy is set deliberately. Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs.

---

**1. PDB behaviour**

- **[G] Node failure (involuntary):** The PDB does not protect against this. PDBs cannot prevent involuntary disruptions, but those disruptions still count against the budget (`concepts/workloads/pods/disruptions.md:130-131`; examples of involuntary causes at `:26-34`). The docs also say a budget "does not truly guarantee" that the stated number stays up: a node can fail while the app is already at its minimum (`tasks/run-application/configure-pdb.md:148-156`).
- **[G] Node drain (voluntary):** This is the case PDBs cover. `kubectl drain` goes through the Eviction API, which may reject evictions and keep retrying until done or timed out (`disruptions.md:108-117`). With 6 replicas and `minAvailable: 5`, only one eviction is allowed at a time (`disruptions.md:119-122`). By default, a drain waits for unhealthy pods to become healthy, and the docs recommend the `AlwaysAllow` unhealthy-pod eviction policy (`disruptions.md:138-141`).
- **[G] Rolling update:** Pods taken down by a rollout count against the budget, but Deployments are not limited by PDBs (`disruptions.md:133-136`). With `maxUnavailable: 2`, the Deployment may drop to 4 available pods (`concepts/workloads/controllers/deployment.md:1191-1201`). That breaks the intent of the PDB, and it can also block concurrent drains.
- **[C] Recommended rollout:** `maxUnavailable: 0`, `maxSurge: 1` (or 2). This combination is valid because only one of the two values may be 0 (`deployment.md:1194-1195`, `:1205-1208`). The docs recommend `maxUnavailable` over `minAvailable` in the PDB because it adjusts when the replica count changes (`configure-pdb.md:174-176`). A PDB that allows one disruption fits HPA-driven replica changes better than a fixed 5.

**2. Zone spreading**

- **[C]** Add a constraint with `topologyKey: topology.kubernetes.io/zone` and `maxSkew: 1`, matching the pattern in `concepts/scheduling-eviction/topology-spread-constraints.md:287-290`.
- **[G] `DoNotSchedule` (the default):** It caps the difference between a zone's matching pods and the global minimum. A pod that would break the cap stays unscheduled (`:86-92`, `:124-126`).
- **[G] `ScheduleAnyway`:** It always schedules the pod but prefers the zones with the lowest skew. That preference is weighed together with other scheduler priorities (`:350-354`).
- **[G] `minDomains`:** It requires `DoNotSchedule`. When fewer eligible zones exist than `minDomains`, the global minimum counts as 0 (`:107-115`).
- **[G] A zone with no nodes:** The scheduler only knows the zones that currently have nodes. A node pool scaled to zero is not counted until it has a node (`:614-623`).
- **[G] No rebalancing:** Constraints are not kept after pods are removed, so a scale-down can leave zones unbalanced (`:605-611`).
- **[N]** Whether the remaining zones have room for all replicas during a zone outage.
- **[C]** Use `DoNotSchedule` with `minDomains: 3` if strict balance matters more than staying fully scheduled during a zone outage. Otherwise use `ScheduleAnyway`.

**3. Probes for slow startup**

- **[G] Startup probe:** It disables the other probes until it succeeds. If it fails, the kubelet kills the container (`concepts/workloads/pods/pod-lifecycle.md:492-497`). Liveness and readiness delays only begin after the startup probe succeeds (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:398-402`).
- **[C] Sizing the startup window:** `failureThreshold × periodSeconds` must cover the worst-case startup time. The docs' example is 30 × 10 s (`:322-340`).
- **[G] When traffic stops:** A failed readiness probe removes the Pod's IP from Service endpoints. Readiness starts as `Failure` (`pod-lifecycle.md:486-491`).
- **[G] When the container restarts:** A failed liveness probe kills the container, and the restart policy applies (`:480-484`).
- **[C]** Keep liveness checks shallow so a slow database does not cause restart loops. A liveness probe is optional if the process crashes on its own when unhealthy (`:504-510`).

**4. Termination**

- **[G] Order of events:**
  1. The Pod is marked terminating, and the grace period (default 30 s) starts.
  2. The `preStop` hook runs. If it is still running when the grace period ends, the kubelet grants a one-time 2-second extension.
  3. TERM is sent to process 1 in each container, in arbitrary order.
  4. When the grace period ends, `SIGKILL` is sent (`pod-lifecycle.md:583-610`, `:636-640`).
- **[G] Endpoints:** At the same time, the control plane starts removing the Pod from EndpointSlices. Terminating endpoints have `ready=false`, while `serving` still shows actual readiness (`:612-632`; `concepts/services-networking/endpoint-slices.md:104-117`).
- **[G] `preStop` shares the clock:** If `preStop` needs more time, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:599-602`).
- **[N] 30 seconds is not guaranteed** to finish long requests. Set the grace period to the measured maximum request time plus the `preStop` delay.

**5. Resources**

- **[G] CPU limits:** They are enforced by throttling, as a hard cap (`concepts/configuration/manage-resources-containers.md:43-46`).
- **[G] Memory limits:** They are enforced reactively by OOM kills, which happen only under memory pressure (`:48-54`).
- **[G] No memory limit:** The container can use all of the node's memory and is more likely to be OOM-killed (`tasks/configure-pod-container/assign-memory-resource.md:304-309`).
- **[G] HPA and CPU requests:** HPA utilization is measured relative to requests (`tasks/run-application/horizontal-pod-autoscale.md:271-274`). If any container lacks a CPU request, utilization is undefined and the HPA takes no action for that metric (`:99-101`).
- **[C]** Set CPU requests on every container, including sidecars.

**6. HPA behaviour**

- **[G] Excluded pods:** Pods being deleted are ignored, and failed pods are discarded (`horizontal-pod-autoscale.md:153-158`).
- **[G] Missing metrics:** Those pods are set aside, then assumed to be at 100% of target for scale-down and 0% for scale-up (`:160-161`, `:183-186`).
- **[G] Not-yet-ready pods:** For CPU, pods that are not yet ready are set aside and assumed to use 0% on scale-up (`:163-180`, `:188-191`). The readiness and initialization windows default to 30 s and 5 minutes, which matters for a slow-starting app.
- **[G] Status shows the raw value:** HPA status reports the original utilization, not the adjusted one (`:199-202`).
- **[G] Why scaling differs from the raw ratio:** A ratio within the 0.1 tolerance does nothing (`:141-147`). Scale-down uses a 300-second stabilization window, while scale-up is immediate but capped at 4 pods or 100% per 15 s (`:480-486`).

**7. Least-privilege networking**

- **[G] Isolation per direction:** A pod becomes isolated for ingress or egress only when a policy selecting it lists that direction. Allowed traffic is the union of matching rules, and reply traffic is allowed automatically (`concepts/services-networking/network-policies.md:59-73`). Policies are additive and never conflict (`:75-77`).
- **[G] Both ends must allow it:** The source pod's egress and the destination pod's ingress must both permit a connection (`:79-81`).
- **[C] Plan:**
  - Add default-deny for ingress and egress (`:256-262`).
  - Allow ingress to the API from the ingress or client pods.
  - Allow egress from the API to the database's pods and port, plus a matching ingress rule on the database side.
- **[N] DNS:** The docs I found do not give a DNS rule. By inference, a default-deny egress policy will also block name lookups unless you explicitly allow egress to the cluster DNS.
- **[P] CNI support:** Policies only work if the network plugin implements them. Without one, they have no effect (`:47-49`).
- **[G] Protocols:** Deny is only guaranteed for TCP, UDP and SCTP (`:275-279`).

**8. Secrets**

- **[G] base64 is not protection:** Secrets are stored unencrypted in etcd by default. Anyone with API access or etcd access can read them. Anyone allowed to create a Pod, including indirectly through a Deployment, can read any Secret in that namespace (`concepts/configuration/secret.md:35-41`).
- **[C] Required steps:** encryption at rest, least-privilege RBAC, limiting which containers see each Secret, and considering an external secret store (`:43-48`).
- **[G] Existing Secrets after enabling encryption:** Data already in etcd stays unencrypted until it is rewritten (`tasks/administer-cluster/encrypt-data.md:139-143`).
- **[G] `list`/`watch` expose contents:** Not just `get` (`concepts/security/rbac-good-practices.md:95-98`).
- **[G] Workload creation is a privilege:** Permission to create workloads gives implicit access to Secrets and service accounts in that namespace (`:102-120`).
- **[N]** The docs searched do not give a Git workflow. By inference, base64 in Git is effectively plaintext.

**9. Storage reclaim**

- **[G] StorageClass changes don't reach existing PVs:** Dynamically provisioned PVs get the class's `reclaimPolicy` when they are created, defaulting to `Delete` (`concepts/storage/storage-classes.md:128-135`). To change an existing PV, you must edit or patch the PV itself (`concepts/storage/persistent-volumes.md:203-210`).
  - By inference, editing the StorageClass does not change PVs that already exist.
- **[G] `Retain`:** Deleting the PVC leaves the PV "released" with its data, and an admin reclaims it manually (`:187-199`).
- **[G] `Delete`:** It removes both the PV and the underlying storage (`:203-206`).
- **[G] StatefulSets:** Deleting or scaling down a StatefulSet does not delete its volumes. Deleting the PVCs might, depending on the reclaim policy (`tutorials/stateful-application/cassandra.md:241-246`).
- **[G] `persistentVolumeClaimRetentionPolicy`:** It defaults to `Retain` and only applies when the StatefulSet is deleted or scaled down, not when a node fails (`concepts/workloads/controllers/statefulset.md:387-425`).

**10. Prioritized rollout and validation checklist**

1. Confirm the CNI enforces NetworkPolicy. Then apply default-deny plus explicit allow rules for API, database and DNS traffic. Test that blocked flows really fail.
2. Enable encryption at rest and rewrite existing Secrets. Remove Secret values from Git. Tighten RBAC on `get`/`list`/`watch` and on workload creation.
3. Set the StorageClass or PV reclaim policy to `Retain` for database volumes, and check every existing PV.
4. Rollout: `maxUnavailable: 0`, `maxSurge: 1`. PDB: `maxUnavailable: 1` with `AlwaysAllow` for unhealthy pods.
5. Add startup, readiness and liveness probes. Set a CPU request on every container. Add a memory limit.
6. Add a zone spread constraint with `maxSkew: 1`.
7. Set `terminationGracePeriodSeconds` to the measured request maximum plus the `preStop` time.

**Limits these docs do not establish (need application or cluster testing):**

- **[N]** The real worst-case startup time and long-request time, which drive the probe thresholds and the grace period.
- **[N]** Whether the load balancer or other endpoint consumers drain connections correctly using `serving` and `terminating`.
- **[N]** Whether two zones have enough spare capacity to absorb a lost zone.
- **[N]** Whether metrics-server is available and the HPA reacts well during slow startups.
- **[N]** Whether the database tolerates connection churn during rollouts.
- **[N]** Whether the CNI enforces policies as documented.
- **[N]** Whether the storage plugin supports the intended reclaim behaviour.