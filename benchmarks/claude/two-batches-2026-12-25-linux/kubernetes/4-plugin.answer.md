I have all the evidence I need and am writing the memo now.

# Decision memo: API Deployment design review (Kubernetes v1.32 docs)

**Summary:** The design is **not approved as proposed.** Three settings undercut each other. With minAvailable 5 and maxUnavailable 2, a rollout can drop the API to four available replicas. A 30-second grace period is not long enough for long requests. Base64-encoded Secrets in Git are not protected. All paths below are relative to `docs/`.

Labels used: **[G]** documented guarantee or behaviour · **[C]** configuration choice · **[P]** prerequisite · **[N]** the docs do not establish this.

---

### 1. Does the PDB guarantee five available replicas?

- **Node failure:** No. **[G]** Hardware failure, a VM disappearing, a kernel panic, a network partition and node-pressure eviction are involuntary disruptions (`concepts/workloads/pods/disruptions.md:26-34`). PDBs cannot prevent them, although these disruptions count against the budget (`disruptions.md:130-131`).
- **Node drain:** Partly. **[G]** A PDB limits voluntary disruptions, but only for tools that use the Eviction API. `kubectl drain` uses it and retries rejected evictions until the Pods are gone or a timeout is reached (`disruptions.md:99-116`). With 6 intended replicas and minAvailable 5, one eviction is allowed at a time (`disruptions.md:118-121`). If a node holds two replicas, the drain waits. Evicted Pods still honour `terminationGracePeriodSeconds` (`disruptions.md:133-145`). **[C]** The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy so that a drain is not blocked waiting for unhealthy Pods to recover (`disruptions.md:138-141`).
- **Rolling update:** No. **[G]** Pods taken down by a rolling update count against the budget, but Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With maxUnavailable 2, the Deployment may go down to 4 available Pods (`concepts/workloads/controllers/deployment.md:1189-1199`).
- **Recommendation [C]:** Set `maxUnavailable: 0` and `maxSurge: 1`. Both values cannot be 0 at the same time, and maxSurge rounds up when given as a percentage (`deployment.md:1189-1206`). Keep minAvailable at 5, but do not raise it to 6. A budget that allows zero evictions means a node drain never completes (`tasks/run-application/configure-pdb.md:157-161`).

### 2. Spreading replicas across zones

- **[G]** `topologyKey` is a node-label key. Nodes with the same value for that key form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:122-127`).
- **[G]** With `DoNotSchedule`, `maxSkew` is the largest allowed difference between a domain's count of matching Pods and the global minimum. With `ScheduleAnyway`, the scheduler only prefers placements that reduce the skew (`topology-spread-constraints.md:83-94`). `DoNotSchedule` is the default and leaves a Pod unscheduled if it would break the constraint. `ScheduleAnyway` still schedules the Pod (`topology-spread-constraints.md:129-131`). The `ScheduleAnyway` preference is weighed together with other scheduler priorities (`topology-spread-constraints.md:350-354`).
- **Recommendation [C]:** Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`, and choose deliberately between the two modes. `DoNotSchedule` gives strict balance. `ScheduleAnyway` keeps scheduling working during a zone outage. `minDomains` only works with `DoNotSchedule` (`topology-spread-constraints.md:96-119`).
- **Zone unavailable [G]:** The scheduler only knows about zones that currently have nodes. A node group scaled to zero is not counted until it has at least one node (`topology-spread-constraints.md:614-623`). Constraints are also not re-enforced when Pods are removed, so scale-down can leave the spread uneven (`topology-spread-constraints.md:607-611`). **[N]** The docs do not say whether the remaining two zones have enough capacity for six replicas.

### 3. Probes for slow startup

- **[G]** If a startup probe is defined, all other probes are disabled until it succeeds. If the startup probe fails, the container is killed and its restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:492-497`).
- **[G]** Size the startup probe so that `failureThreshold × periodSeconds` covers the worst-case startup time. For example, 30 × 10 s gives 300 s. After the first success, the liveness probe takes over (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **When traffic stops [G]:** When the readiness probe fails, the Pod's IP is removed from the Service's endpoints. Readiness counts as failing before the initial delay (`pod-lifecycle.md:485-490`).
- **When the container restarts [G]:** When the liveness probe fails, the container is killed (`pod-lifecycle.md:479-483`).
- **[C]** Liveness can use the same endpoint as readiness with a higher `failureThreshold`, so the Pod is taken out of traffic before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).
- **[N]** Whether a health check should include the database is an application decision. The docs do not cover it.

### 4. Termination order

1. **[G]** If a `preStop` hook is defined and the grace period is not 0, the kubelet runs it first. The default grace period is 30 s. If the hook is still running when the grace period ends, a one-time 2 s extension is allowed. If `preStop` needs longer, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:591-601`).
2. **[G]** The container runtime then sends TERM to process 1 in each container, in arbitrary order (`pod-lifecycle.md:603-611`).
3. **[G]** At the same time, the control plane starts removing the Pod from EndpointSlices. Terminating endpoints remain listed but with `ready=false`. Consumers that want to drain traffic can check the `serving` condition instead (`pod-lifecycle.md:613-632`; `concepts/services-networking/endpoint-slices.md:104-108`).
4. **[G]** When the grace period expires, the runtime sends SIGKILL to any process still running (`pod-lifecycle.md:636-640`).

**Answer:** No. **[G]** The 30 seconds covers `preStop` plus shutdown combined. Nothing guarantees that long requests finish within it. **[C]** Set the grace period above the longest request time plus the `preStop` time.

### 5. Resources and HPA

- **[G]** CPU limits are enforced by throttling and are a hard ceiling (`concepts/configuration/manage-resources-containers.md:43-47`).
- **[G]** Memory limits are enforced by OOM kills. Enforcement is reactive: a container can briefly go over its limit and may then be killed (`manage-resources-containers.md:49-55`).
- **[G]** Utilization is current usage divided by requests, so HPA needs requests to be set (`tasks/run-application/horizontal-pod-autoscale.md:257-276`). Usage is summed across a Pod's containers, which can hide one container running hot (`horizontal-pod-autoscale.md:277-281`).
- **[N]** The passages I read do not say exactly what HPA does when CPU requests are missing. Treat setting requests as a hard prerequisite.

### 6. HPA behaviour

- **Formula [G]:** desiredReplicas = ceil(currentReplicas × current/desired). The default tolerance is 0.1 (`horizontal-pod-autoscale.md:131-148`).
- **Pods set aside [G]:** Pods being deleted are ignored and failed Pods are discarded. Pods with missing metrics are set aside. For CPU, so are Pods that are not yet ready, or whose last metric predates readiness (`horizontal-pod-autoscale.md:154-166`). Two flags define "not yet ready": `initial-readiness-delay` (default 30 s) and `cpu-initialization-period` (default 5 min) (`horizontal-pod-autoscale.md:167-179`).
- **Missing metrics [G]:** A Pod with missing metrics is assumed to use 100% of the target on scale-down and 0% on scale-up. Not-yet-ready Pods are assumed to use 0% on scale-up. The ratio is then recalculated, and no action is taken if the direction reverses or the result falls within tolerance (`horizontal-pod-autoscale.md:183-197`). The status still reports the raw average (`horizontal-pod-autoscale.md:199-202`).
- **Stabilization [G]:** The default scale-down window is 300 s, using the highest recommendation seen in that window. Scale-up has no window (`horizontal-pod-autoscale.md:212-218`, `457-486`).
- **Why scaling differs from the raw ratio:** missing metrics, not-yet-ready Pods, the tolerance and the stabilization window all adjust it. Slow startup makes the not-yet-ready dampening larger.

### 7. Least-privilege networking

- **[G]** Pods are not isolated by default. A Pod becomes isolated for egress once any policy that selects it lists `Egress` in its `policyTypes`. After that, only the union of the allow-lists applies, and replies to allowed connections are permitted (`concepts/services-networking/network-policies.md:59-65`).
- **[G]** A connection needs both the source's egress rules and the destination's ingress rules to allow it (`network-policies.md:79-81`).
- **[C]** Start with default-deny egress and ingress policies (`network-policies.md:236-242`). Then add three allow rules: ingress to the API only from its clients, egress to the database port, and DNS.
- **Avoid [G]:** An allow-all egress policy cannot be overridden by any other policy (`network-policies.md:246-252`).
- **[P]** NetworkPolicy has no effect unless the network plugin implements it (`network-policies.md:47-49`). Some plugins silently ignore `endPort` (`network-policies.md:301-307`).
- **[N]** The passages I retrieved give no specific DNS selector or port. Validate the DNS rule against the cluster's own DNS.

### 8. Secrets

- **[G]** Base64 obscures values but does not make them secret (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default. Anyone with API access or etcd access can read them, and so can anyone allowed to create Pods or Deployments in the namespace (`secret.md:35-40`).
- **[C]** Remove Secret values from Git. Enable encryption at rest (`tasks/administer-cluster/encrypt-data.md:12-32`). Note that this covers API data only, not mounted volumes.
- **[C]** Grant RBAC rights per namespace, with no wildcards and no routine use of `cluster-admin` (`concepts/security/rbac-good-practices.md:27-40`). `list` and `watch` on Secrets reveal their contents just as `get` does. Permission to create workloads gives access to the namespace's Secrets and to the rights of any ServiceAccount there (`rbac-good-practices.md:93-109`).

### 9. Storage reclaim policy

- **[G]** Dynamically provisioned PVs take their reclaim policy from the StorageClass when they are created. The default is `Delete` (`concepts/storage/storage-classes.md:126-135`). To change an existing PV, you edit or patch the PV itself (`concepts/storage/persistent-volumes.md:203-210`).
- **Inference:** Changing the StorageClass does not change existing PVs.
- **[G] Retain:** After the PVC is deleted, the PV is "released" and its data stays. An administrator has to reclaim it manually (`persistent-volumes.md:186-200`).
- **[G] Delete:** Deletion removes both the PV and the underlying storage asset (`persistent-volumes.md:203-206`).
- **PVC vs StatefulSet [G]:** Deleting a PVC is what triggers the reclaim policy. By default, deleting or scaling down a StatefulSet does not delete its volumes (`concepts/workloads/controllers/statefulset.md:49-55`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) needs the `StatefulSetAutoDeletePVC` feature gate. It only applies when the StatefulSet is deleted or scaled down, not when a Pod is replaced after node failure (`statefulset.md:391-426`).
- **[C]** Use `Retain` for database data.

### 10. Prioritized rollout and validation checklist

1. Remove Secrets from Git. Enable encryption at rest. Audit RBAC for `get`/`list`/`watch` on Secrets and for workload-creation rights (Q8).
2. Set rollout to `maxUnavailable: 0`, `maxSurge: 1`. Keep the PDB at minAvailable 5 and set `AlwaysAllow` for unhealthy Pods (Q1).
3. Configure startup, readiness and liveness probes. Measure startup and set the startup budget from it (Q3).
4. Set the grace period above the longest request plus `preStop` time. Test drain behaviour under load (Q4).
5. Set CPU and memory requests and a memory limit. Decide on a CPU limit with throttling in mind. Tune HPA knowing the window and dampening (Q5–6).
6. Add zone spread constraints and test with a zone removed (Q2).
7. Apply default-deny NetworkPolicies plus the allow rules, after confirming the CNI supports them (Q7).
8. Patch existing database PVs to `Retain` (Q9).

**Limits these docs do not guarantee and that still need validation:**

- That the longest request finishes within the grace period, and that clients or load balancers respect `serving` versus `ready`.
- That the two surviving zones have enough capacity for six replicas.
- That the CNI enforces NetworkPolicy, including the DNS rule.
- That the database tolerates connection churn and failover.
- That metrics are reliably available for HPA.
- That the storage plugin actually supports the chosen reclaim behaviour.