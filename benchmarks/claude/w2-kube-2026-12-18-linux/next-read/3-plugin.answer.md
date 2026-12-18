# Decision memo: production review of the multi-zone API Deployment (Kubernetes v1.32 docs)

All paths below are relative to `/tmp/doktimoi-bench-3-plugin-WfxRFR/docs`. Each point is tagged as one of: **[G]** a documented guarantee or behavior, **[C]** a configuration choice, **[P]** a prerequisite, **[N]** something the docs do not establish, or **[I]** my own inference.

**Decision:** Do not approve the design as proposed. Five parts conflict with the documentation: `maxUnavailable: 2` against a PDB of `minAvailable: 5`, the fixed 30 s grace period, default-allow networking, base64 Secrets in Git, and the reclaim policy left at its default.

---

### 1. PDB coverage in three cases
- **Node failure:** not protected. **[G]** "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:130-131`). The budget "does not truly guarantee" its minimum, and a node can fail while the set is already at the minimum (`tasks/run-application/configure-pdb.md:148-155`).
- **Node drain:** protected. **[G]** `kubectl drain` uses the Eviction API, which can reject an eviction and keeps retrying until a timeout (`concepts/workloads/pods/disruptions.md:107-121`). An eviction is allowed only if `minAvailable` Pods stay available afterwards (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:72`). With 6 replicas and `minAvailable: 5`, one Pod can be evicted at a time. **[C]** The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy so that unhealthy Pods don't block a drain (`disruptions.md:138-141`).
- **Rolling update:** not protected. **[G]** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). `maxUnavailable: 2` lets availability fall to 4 (`concepts/workloads/controllers/deployment.md:327-332`).
- **Recommendation [I]:** use `maxUnavailable: 0` with `maxSurge: 1`. Terminating Pods can push resource use above `replicas + maxSurge` until their grace period ends (`deployment.md:327-332`), so plan for the extra capacity.

### 2. Spreading replicas across zones
- **[G]** `topologyKey` names a node label. Nodes that share that label's value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`). **[C]** Use the zone label as the key.
- **[G]** `maxSkew` is required and must be greater than 0. With `DoNotSchedule` it caps the gap between any domain and the global minimum. With `ScheduleAnyway` it only tells the scheduler to prefer placements that reduce skew (`topology-spread-constraints.md:83-93`). `DoNotSchedule` is the default and leaves a Pod unscheduled when it can't be placed (`:124-126`; `reference/kubernetes-api/workload-resources/pod-v1.md:228-233`).
- **[C]** Recommended: `maxSkew: 1`, `DoNotSchedule`, `minDomains: 3`. `minDomains` only works with `DoNotSchedule`. When fewer eligible domains exist than `minDomains`, the global minimum is treated as 0 (`topology-spread-constraints.md:95-116`).
- **[G]/[I]** **When a zone is unavailable:** a domain only exists while it has nodes (`:614-620`). With `DoNotSchedule`, replacement Pods may therefore stay Pending instead of piling into the two surviving zones (inference). With `ScheduleAnyway`, they are placed in the surviving zones.
- **[N]** The constraints are not maintained after Pods are removed. Scaling down can leave replicas unevenly spread (`:607-611`).

### 3. Probes for a slow-starting app
- **[G]** While a startup probe exists, "all other probes are disabled… until it succeeds". A failed startup probe kills the container. A failed liveness probe also kills the container. A failed readiness probe removes the Pod's IP from Service endpoints, which is when traffic stops; readiness starts out as `Failure` (`concepts/workloads/pods/pod-lifecycle.md:476-500`).
- **[C]** Set the startup probe's `failureThreshold × periodSeconds` to cover the worst-case startup time. In the docs' example, 30 × 10 gives 300 s. After the startup probe succeeds once, liveness takes over (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **[C]** Give liveness a higher `failureThreshold` than readiness, so a Pod is marked not-ready before it is killed (`same file:19-21`).

### 4. Termination order
- **[G]** The Pod is marked Terminating, and the kubelet runs `preStop` (`pod-lifecycle.md:584-595`). The grace-period countdown starts before `preStop` runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1701`). If `preStop` overruns, the kubelet gives a single 2 s extension, and then SIGTERM is sent (`pod-lifecycle.md:596-604`).
- **[G]** At the same time, the endpoint is marked terminating with `ready=false`. Consumers that need to drain traffic check `serving` (`pod-lifecycle.md:612-632`; `concepts/services-networking/endpoint-slices.md:104-106`).
- **[G]** When the grace period expires, SIGKILL is sent to any processes still running (`pod-lifecycle.md:636-640`).
- **Is 30 s enough? No, not guaranteed.** 30 s is only the default. A `preStop` that needs longer requires a larger `terminationGracePeriodSeconds` (`pod-lifecycle.md:594-600`). **[N]** How long your requests actually take has to be measured.

### 5. Resources
- **[G]** A CPU limit is enforced by throttling. A memory limit is enforced reactively by OOM kills, which happen only under memory pressure. A limit set without a request becomes the request (`concepts/configuration/manage-resources-containers.md:29-67`).
- **[G]** CPU limits "can have unintended effects on auto-scaling". A memory limit above the request can expose the whole node to OOM (`concepts/security/security-checklist.md:143-152`).
- **[G]** HPA computes utilization as a percentage of the request. If any container is missing the request, utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **[C]** Set CPU requests on every container. Set memory requests equal to the limits (my inference from the node-OOM caution above).

### 6. HPA behavior
- **[G]** Desired replicas = ceil(current × ratio), and scaling is skipped when the ratio is within the 0.1 tolerance (`horizontal-pod-autoscale.md:133-148`). Pods missing metrics are set aside. For CPU, not-yet-ready Pods are set aside too, judged by the 30 s readiness-delay window and the 5 min initialization period (`:155-178`).
- **[G]** Missing metrics are then assumed to be 100% of target on scale-down and 0% on scale-up. Not-yet-ready Pods are counted as 0% on scale-up. If that reverses the scaling direction or lands within tolerance, nothing happens. The HPA status still reports the raw average (`:180-202`).
- **[G]** Scale-down uses a 300 s stabilization window, picking the highest recommendation in that window (a rolling maximum). Scale-up adds at most 4 Pods or 100% every 15 s (`:435-453, 480-486`).
- **[I]** Slow startup means new Pods sit in the not-ready state for a while, which further damps scale-up.

### 7. Least-privilege networking
- **[G]** Ingress and egress isolation are declared independently. Once a Pod is isolated in a direction, only connections allowed by the policy lists are permitted. Lists combine additively, and reply traffic is allowed implicitly (`concepts/services-networking/network-policies.md:53-73`).
- **[G]** A connection needs the source's egress policy and the destination's ingress policy to both allow it (`:79-81`).
- **[C]** Start with default-deny for ingress and egress (`:256-262`). Then allow: Service clients to the API on its port, API egress to the database port, and database ingress from the API (pattern at `:115-140`).
- **[P]** NetworkPolicy needs a network plugin that implements it. Without one, a policy "will have no effect" (`:47-49`).
- **[I]/[N]** Once egress is isolated, DNS only works if an egress rule allows it. The passages I retrieved don't give a DNS rule, so test name resolution explicitly.

### 8. Secrets
- **Base64 is not protection. [G]** Base64-encoded values are "obscured but not secret" (`concepts/configuration/secret.md:305-307`). By default, Secrets are stored unencrypted in etcd, and anyone with API or etcd access can read them (`:35-38`).
- **[C]/[P]** Required steps: enable encryption at rest, write least-privilege RBAC, restrict which containers can access each Secret, and consider external secret stores (`secret.md:42-48`). Encryption at rest also protects etcd backups (`tasks/administer-cluster/securing-a-cluster.md:253-265`).
- **[G]** Permission to create Pods, or to create Deployments, grants indirect read access to every Secret in the namespace and to the namespace's service-account permissions (`secret.md:38-40`; `concepts/security/rbac-good-practices.md:102-120`).
- **[I]** Keep plaintext-equivalent Secret manifests out of Git.

### 9. Storage reclaim policy
- **[G]** A dynamically provisioned PV receives the StorageClass `reclaimPolicy` when it is created. If the class doesn't set one, the policy is `Delete` (`concepts/storage/storage-classes.md:128-133`). To change an existing PV, you edit or patch the PV itself (`concepts/storage/persistent-volumes.md:203-210`).
- **[I]** So changing the StorageClass does not change existing PVs; each one must be patched.
- **[G]** With `Delete`, removing the PV also removes the backing storage asset. With `Retain`, the PV becomes Released when its PVC is deleted, and the data stays until an administrator cleans it up manually (`persistent-volumes.md:187-210`).
- **[G]** StatefulSet `persistentVolumeClaimRetentionPolicy` has separate `whenDeleted` and `whenScaled` settings, both defaulting to `Retain`. It applies only when the StatefulSet is deleted or scaled down, not when a Pod is replaced after a node failure (`concepts/workloads/controllers/statefulset.md:389-436`).
- **[I]** A Deployment has no such policy. Deleting a PVC directly is governed only by the PV's reclaim policy.

### 10. Prioritized checklist
1. **Secrets:** remove base64 Secrets from Git, enable encryption at rest, and tighten RBAC, including who can create Pods and Deployments.
2. **Data:** use `Retain` on the database StorageClass and patch existing PVs to `Retain`.
3. **Rollout:** `maxUnavailable: 0`, `maxSurge: 1`, PDB `minAvailable: 5` with `AlwaysAllow`. Run a test drain.
4. **Placement:** zone spread with `maxSkew: 1`, `DoNotSchedule`, `minDomains: 3`. Simulate a zone outage.
5. **Probes:** startup probe sized to the measured worst-case startup, readiness for traffic, then liveness.
6. **Termination:** `preStop` delay plus a grace period sized to the longest request.
7. **Resources and HPA:** CPU requests on all containers, memory request equal to the limit, and keep the 300 s scale-down window.
8. **Network:** confirm the CNI enforces NetworkPolicy, apply default-deny, then add API, database, and DNS allows.

**What these docs don't guarantee, so it must be validated:**
- That requests finish within the grace period (§4).
- Availability through node or zone loss, because PDBs don't cover involuntary disruption (§1).
- Scheduling capacity in the surviving zones (§2).
- Whether your network plugin enforces NetworkPolicy (§7).
- The database's own failover and consistency behavior, which these documents don't cover at all.