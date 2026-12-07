# Decision memo: API Deployment design review (Kubernetes v1.32 docs)

**Verdict:** Do not approve the design as written. The PDB and the rollout settings conflict. The 30-second grace period is a default, not a guarantee. The networking and Secrets choices leave known exposures open. The storage plan needs an explicit reclaim policy. Paths below are relative to the `docs/` corpus.

Each claim is labelled: **[G]** a documented guarantee, **[C]** a configuration choice, **[P]** a prerequisite, **[N]** something the docs do not establish, **[I]** my inference.

---

### 1. PDB `minAvailable: 5`

- **Node failure:** not protected. **[G]** PDBs cannot prevent involuntary disruptions, but those disruptions do count against the budget (`concepts/workloads/pods/disruptions.md:21-65`, `:92-131`). A node failure while the app is at its minimum takes it below the minimum (`tasks/run-application/configure-pdb.md:148-176`).
- **Node drain:** protected, as long as the tool uses the Eviction API. **[G]** `kubectl drain` retries rejected evictions until they succeed or a timeout is reached. Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:21-65`, `:92-131`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time. **[I]** If one Pod is already down, drains stall until it recovers. With the default `IfHealthyBudget` policy, a Pod that is running but not healthy can be evicted only while the app is not disrupted, so a misbehaving app can block drains (`configure-pdb.md:244-262`).
- **Rolling update:** not protected. **[G]** Deployments are not limited by PDBs during rolling upgrades (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability can drop to 4, which breaks the intent of the PDB.
- **Recommendation [C]:** set `maxUnavailable: 0, maxSurge: 1`. `maxSurge` cannot be 0 when `maxUnavailable` is 0 (`concepts/workloads/controllers/deployment.md:1189-1207`). Plan for surge capacity: terminating Pods are not counted as available, so resource use can exceed `replicas + maxSurge` until the grace period ends (`deployment.md:327-332`). Consider a PDB with `maxUnavailable: 1`, which the docs recommend because it follows replica changes (`configure-pdb.md:148-176`). That matters here because the HPA changes replica counts.

### 2. Zone spreading

- **[C]** Add a topology spread constraint with `topologyKey` set to the zone node label. Nodes that share a value for that label form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:60-130`). Use `maxSkew: 1` and a `labelSelector` that matches the API Pods.
- **What `maxSkew` means depends on `whenUnsatisfiable`:**
  - With `DoNotSchedule` (the default), `maxSkew` is a hard cap on the difference from the global minimum.
  - With `ScheduleAnyway`, the scheduler only prefers domains that reduce skew, and that preference is weighed together with other scoring (`topology-spread-constraints.md:335-354`; `reference/kubernetes-api/workload-resources/pod-v1.md:209-263`).
  - Under `DoNotSchedule`, the scheduler will not make an existing imbalance worse (`pod-v1.md:209-263`).
- **Zone outage [N]/[I]:** the docs do not describe a zone outage step by step. They do say domains are discovered from existing nodes, that removals can leave Pods imbalanced, and that nothing rebalances automatically (`topology-spread-constraints.md:605-623`). **[I]** Under `DoNotSchedule`, replacement Pods may stay Pending if placing them in the surviving zones would break the skew limit. Under `ScheduleAnyway`, they would be placed. Choose deliberately, and test it.

### 3. Probes for slow startup

- **[G]** When a `startupProbe` is set, all other probes are disabled until it succeeds. If the startup probe fails, the container is killed and restarted (`concepts/workloads/pods/pod-lifecycle.md:474-500`).
- **[C]** Set `failureThreshold × periodSeconds` to cover the worst-case startup time. For example, 30 × 10 gives 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **Traffic stops** when the readiness probe fails. Readiness runs for the container's whole life, a failing readiness probe sets `Ready=false` without restarting the container, and the Pod is removed from Service endpoints (`configure-liveness-readiness-startup-probes.md:349-388`, `:398-429`; `pod-lifecycle.md:474-500`).
- **A restart happens** when liveness or startup fails `failureThreshold` times in a row (`configure-liveness-readiness-startup-probes.md:398-429`).
- **[C]** Liveness should check only the process's own health. Readiness can also check the database dependency (`pod-lifecycle.md:512-542`).

### 4. Termination

The documented sequence (`pod-lifecycle.md:559-582`, `:584-610`, `:612-634`) is:

1. The Pod is marked Terminating, and the grace-period clock starts **before** `preStop` runs (`pod-v1.md:1688-1713`).
2. `preStop` runs. If it is still running when the grace period ends, the kubelet adds a one-off 2-second extension.
3. TERM is sent to process 1 in each container. KILL is sent once the grace period expires.
4. In parallel, the endpoint is marked `terminating` with `ready=false`, so load balancers stop sending it regular traffic. `serving` still shows the container's actual readiness (`concepts/services-networking/endpoint-slices.md:86-117`).

**Thirty seconds is a default, not a guarantee [G].** The docs say to set the value longer than your expected cleanup time (`pod-v1.md:269-295`). Hard node-pressure evictions skip the grace period entirely (`concepts/scheduling-eviction/node-pressure-eviction.md:208-212`). **[C]** Set `terminationGracePeriodSeconds` to cover the longest request plus the `preStop` time.

### 5. Resources

- **[G]** CPU limits are enforced by throttling. Memory limits are enforced by OOM kills, which happen reactively under memory pressure. If you set a limit but no request (and nothing applies a default), the limit is copied as the request (`concepts/configuration/manage-resources-containers.md:27-67`).
- **[G]** HPA utilization is a percentage of the container's request. If any container lacks the request, utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-121`).
- **[C]** Set CPU requests on every container, including sidecars. Set memory requests and limits. **[I]** CPU limits make long requests slower through throttling, but do not kill the container.

### 6. HPA behaviour

- **[G]** Pods with missing metrics are set aside. They are then assumed to be using 100% of the target when scaling down and 0% when scaling up (`horizontal-pod-autoscale.md:129-202`).
- **[G]** For CPU, Pods that are not yet ready are set aside and assumed to be at 0% on a scale-up. The relevant windows are `--horizontal-pod-autoscaler-initial-readiness-delay` (default 30 s) and `--horizontal-pod-autoscaler-cpu-initialization-period` (default 5 min). The controller skips scaling when the result is within the 0.1 tolerance, or when the adjustment would reverse the scaling direction (same lines).
- **[G]** The default scale-down stabilization window is 300 s, which acts as a rolling maximum. Scale-up has no window and can add up to 4 Pods or 100% per 15 s (`horizontal-pod-autoscale.md:433-453`, `:455-486`).
- **[P]** The HPA needs `metrics.k8s.io`, usually from Metrics Server, which is installed separately (`horizontal-pod-autoscale.md:89-121`).

### 7. Network policy

- **[G]** Ingress and egress isolation are separate. A Pod becomes isolated in a direction once any policy that selects it lists that direction. Policies add together, and none can deny traffic another allows (`concepts/services-networking/network-policies.md:51-81`).
- **[G]** A connection needs egress allowed at the source **and** ingress allowed at the destination (same lines).
- **[C]** Start from a default-deny-all policy (`network-policies.md:234-262`). Then allow:
  - ingress from the Service's clients to the API port;
  - egress from the API to the database's Pods or IP range on its port;
  - ingress on the database side, if it is in the cluster.
- **DNS [N]:** the NetworkPolicy page does not cover DNS. The cluster DNS Service listens on `53/UDP,53/TCP` in `kube-system` (`tutorials/services/connect-applications-service.md:221-260`). **[I]** Under default-deny egress, DNS egress must be allowed explicitly.
- **[P]** Without a network plugin that supports NetworkPolicy, the policies have no effect (`network-policies.md:45-49`). Only TCP, UDP and SCTP behaviour is defined, and node-local traffic is always allowed (`network-policies.md:264-307`, `:35-42`).

### 8. Secrets

- **Base64 is not protection [G].** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them.
- **[G]** Anyone who can create a Pod in a namespace, directly or indirectly (for example by creating a Deployment), can read every Secret in that namespace (`concepts/configuration/secret.md:1-53`).
- **[C]** Remove Secrets from Git; the docs mention external Secret stores as an option. Enable encryption at rest, apply least-privilege RBAC to Secrets and to Pod/workload creation, and restrict which containers can access each Secret (same lines).

### 9. Storage reclaim

- **[G]** Dynamically provisioned PVs take the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`).
- **Changing the class later does not fix existing PVs.** The docs say to configure the class up front, "otherwise, the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`). **[I]** Existing PVs keep their own policy.
- **`Delete`** removes both the PV and the backing storage asset (`persistent-volumes.md:201-210`).
- **`Retain`** keeps the volume as "Released" for manual cleanup (`persistent-volumes.md:185-199`).
- **PVC deletion vs StatefulSet deletion/scaling:** deleting a PVC triggers the reclaim policy. Deleting or scaling down a StatefulSet does not delete its PVCs by default; `persistentVolumeClaimRetentionPolicy` `whenDeleted`/`whenScaled` default to `Retain` (`concepts/workloads/controllers/statefulset.md:47-64`, `:387-436`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-157`).
- **[C]** Use `Retain` for database volumes.

### 10. Prioritized checklist

1. Move Secrets out of Git. Verify encryption at rest and RBAC, including who can create Pods or workloads (§8).
2. Confirm the CNI enforces NetworkPolicy. Apply default-deny, then the allow rules including DNS, and test both ends of each connection (§7).
3. Set CPU and memory requests on every container. Confirm Metrics Server is running and the HPA reports utilization (§5–6).
4. Configure startup, readiness and liveness probes using the measured worst-case startup time (§3).
5. Set `preStop` and a grace period that covers the longest request. Watch the EndpointSlice `terminating`/`serving` conditions during a rollout (§4).
6. Use `maxUnavailable: 0, maxSurge: 1` and a PDB with `maxUnavailable: 1`. Rehearse a drain with one Pod already down (§1).
7. Add zone spread constraints. Simulate losing a zone, and confirm capacity for 6 replicas plus surge (§2).
8. Set the database StorageClass to `Retain`, or patch existing PVs (§9).

**Limits that still need application or cluster validation (not guaranteed by these docs):**

- The application's real worst-case startup time and request duration. Neither 300 s nor 30 s is guaranteed to be enough.
- How the CNI behaves for DNS, ICMP, and IP rewriting by the Service implementation (`network-policies.md:142-203`).
- Whether the provider's drain or upgrade tooling actually uses the Eviction API.
- Whether surviving zones have enough capacity, and how the node autoscaler handles zones (`topology-spread-constraints.md:605-623`).
- The database's own handling of failover and connection draining. The docs say nothing about it.