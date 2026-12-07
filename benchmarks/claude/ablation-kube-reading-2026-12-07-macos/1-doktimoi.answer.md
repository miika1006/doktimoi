I have the evidence for all ten questions. Here is the memo.

---

# Decision memo: production review of the API Deployment (Kubernetes v1.32 docs)

**Verdict:** Do not approve the design as proposed. Four items rely on things the docs do not guarantee: the PDB as a floor during rollouts, the 30 s grace period, default-allow networking, and base64 Secrets in Git. Two more depend on configuration that hasn't been specified yet: CPU requests and the reclaim policy. Paths are relative to `docs/`. Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs. An inference is marked as such and has no citation.

## 1. PDB `minAvailable: 5`

- **Node failure:** **[G]** a PDB cannot prevent involuntary disruptions, but they do count against the budget (`concepts/workloads/pods/disruptions.md:21-35`, `:130-131`). Five replicas are not guaranteed.
- **Node drain:** **[G]** `kubectl drain` goes through the Eviction API, which respects the PDB and retries rejected evictions (`disruptions.md:107-116`). With 6 replicas and a floor of 5, only one Pod can be evicted at a time (`:118-121`). By default, the drain waits for unhealthy Pods to become healthy. The docs recommend the `AlwaysAllow` unhealthy-pod eviction policy (`:139-142`). Directly deleting Pods or Deployments bypasses the PDB entirely (`:62-65`).
- **Rolling update:** **[G]** Deployments and StatefulSets are not limited by PDBs during rolling upgrades. The Pods they take down still count against the budget (`disruptions.md:133-137`). With `maxUnavailable: 2`, availability can fall to 4 (`concepts/workloads/controllers/deployment.md:1189-1199`). That breaks the PDB's intent, and drains would be blocked while it lasts.
- **Recommendation [C]:** use `maxUnavailable: 0, maxSurge: 1`. This is allowed because only one of the two may be 0 (`deployment.md:1193-1196`, `:1205-1208`). Expect extra Pods and resource use while old Pods terminate (`deployment.md:327-332`). *Inference:* set HPA `minReplicas` ≥ 6. If the HPA scales down to 5, `minAvailable: 5` allows zero evictions and node drains stall.

## 2. Zone spreading

**[C]** Use `topologyKey: topology.kubernetes.io/zone` and `maxSkew: 1`. A topology domain is the set of nodes that share a label value (`reference/kubernetes-api/workload-resources/pod-v1.md:209-263`). With `DoNotSchedule`, `maxSkew` is the largest allowed difference from the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:76-93`). With `ScheduleAnyway`, skew is only a preference, weighed alongside other scoring (`:350-354`). `DoNotSchedule` won't make the imbalance worse, but it can leave Pods Pending (`pod-v1.md:209-263`). Add `matchLabelKeys: [pod-template-hash]` so that old and new ReplicaSets are counted separately (`topology-spread-constraints.md:150-160`).

**Zone loss [N/G]:** the scheduler learns about zones only from existing nodes. A zone with zero nodes is not considered, and constraints are not re-enforced when Pods are removed (`topology-spread-constraints.md:605-623`). `minDomains` (only with `DoNotSchedule`) treats the global minimum as 0 when fewer domains are eligible, which can block scheduling (`pod-v1.md:209-263`, `topology-spread-constraints.md:107-108`). Choose deliberately between strict spreading, which may leave Pods Pending, and keeping capacity up with `ScheduleAnyway`.

## 3. Probes

**[G]** While a startup probe is defined, it disables all other probes until it succeeds. If it fails, the container is killed and its restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:474-500`). Size it so `failureThreshold × periodSeconds` covers the worst-case startup time. For example, 30×10 s gives 300 s, after which liveness takes over (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).

- **Readiness** runs for the container's whole lifecycle. A failure removes the Pod from Service endpoints but does not restart the container (`…-probes.md:349-388`, `pod-lifecycle.md:486-491`).
- **Liveness** failure restarts the container (`pod-lifecycle.md:480-484`).
- **[C]** The readiness check should reflect real dependencies such as the database. *Inference:* the liveness check should not, so that a database outage doesn't cause restart storms.

## 4. Termination

**[G]** The order is:

1. The Pod is marked Terminating.
2. `preStop` runs. The grace-period countdown starts *before* `preStop` (`reference/kubernetes-api/workload-resources/pod-v1.md:1688-1713`). If the hook outlasts the grace period, the kubelet grants a single 2 s extension.
3. SIGTERM goes to PID 1 of each container (`pod-lifecycle.md:584-610`).
4. When the grace period expires, SIGKILL goes to any processes still running (`:636-646`).

Meanwhile, terminating endpoints stay in EndpointSlices with `ready=false` and a `serving` condition (`pod-lifecycle.md:612-633`, `concepts/services-networking/endpoint-slices.md:86-117`).

**[N]** 30 s is only the default (`pod-lifecycle.md:594-595`). Nothing in the docs guarantees that long requests finish within it. Kubelet soft evictions can cap the grace period (`concepts/scheduling-eviction/node-pressure-eviction.md:185-206`). **[C]** Set `terminationGracePeriodSeconds` to at least preStop time plus the longest request plus a margin (`pod-lifecycle.md:599-602`).

## 5. Resources

**[G]** CPU limits are enforced by throttling. Memory limits are enforced by OOM kills, reactively and only under memory pressure (`concepts/configuration/manage-resources-containers.md:27-67`). If you set a limit with no request, the limit is copied as the request (`:63-67`). **[G]** HPA utilization is a percentage of each container's request. If any container lacks a CPU request, utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`). **[C]** Set CPU requests on every container, including sidecars, and set memory limits. Decide on CPU limits knowing they throttle, which could stretch slow startup.

## 6. HPA behaviour

**[G]** The HPA sets aside Pods that are not yet ready, using `--horizontal-pod-autoscaler-initial-readiness-delay` (default 30 s) and the CPU initialization period (default 5 min). Pods with missing metrics are assumed to be at 100% of target on scale-down and 0% on scale-up. Not-yet-ready Pods are assumed to be at 0% on scale-up. If the recalculated ratio reverses direction or falls within tolerance, the HPA does nothing. The reported status shows the original utilization (`horizontal-pod-autoscale.md:167-202`). Scale-down uses a 300 s stabilization window. Scale-up has none and is limited to +100% or +4 Pods per 15 s (`:455-486`). **[P]** The HPA needs a metrics API, usually Metrics Server, which is deployed separately (`:114-119`).

## 7. Networking

**[P]** NetworkPolicy works only if the network plugin implements it. Without one, policies have no effect (`concepts/services-networking/network-policies.md:45-49`, `concepts/security/multi-tenancy.md:230-234`). **[G]** Pods are non-isolated by default. A Pod becomes isolated for a direction once any policy selecting it lists that direction in `policyTypes`. Policies are additive (a union), and a connection needs both the source's egress and the destination's ingress to allow it (`network-policies.md:51-81`).

**[C]** Apply default-deny for ingress and egress (`:214-222`, `:234-263`). Then allow:
- ingress to the API from its callers or ingress controller
- egress from the API to the database's port
- ingress at the database from the API

Allow DNS egress explicitly. The multi-tenancy guidance pairs default-deny with a DNS allow rule (`multi-tenancy.md:208-224`). **[N]** Only TCP, UDP and SCTP are guaranteed. ICMP behaviour varies by plugin, and `endPort` needs CNI support (`network-policies.md:264-307`).

## 8. Secrets

**[G]** Base64 is not protection. Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and so can anyone who can create Pods, including indirectly through a Deployment (`concepts/configuration/secret.md:33-53`). Workload creation implicitly grants access to Secrets and to service-account permissions in the namespace (`concepts/security/rbac-good-practices.md:100-120`). **[C]** Enable encryption at rest, grant least-privilege RBAC for both Secrets and Pod/Deployment creation, restrict Secret access to specific containers, and consider an external store (`secret.md:42-50`). *Inference:* remove the plaintext Secrets from Git and rotate them, since anyone with repository access already has them.

## 9. Storage reclaim

**[G]** A dynamically provisioned PV takes the StorageClass `reclaimPolicy` at creation. The default is `Delete` (`concepts/storage/storage-classes.md:126-135`). If the class wasn't configured, existing PVs "must be edited or patched after [they are] created" (`concepts/storage/persistent-volumes.md:201-210`). *Inference:* changing the class therefore doesn't retroactively change existing PVs. The docs don't state this directly **[N]**.

- **Delete** removes the PV and the external storage asset (`persistent-volumes.md:201-205`).
- **Retain** leaves a Released PV that an admin must reclaim manually (`:185-199`).
- **PVC deletion** triggers the reclaim policy. Deleting a claim that is still in use is postponed (`:123-136`).
- **StatefulSets** do not delete volumes by default when deleted or scaled down (`concepts/workloads/controllers/statefulset.md:47-64`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) applies only to those two events, not to node failure (`statefulset.md:387-424`).

**[C]** Use `Retain` for database storage.

## 10. Prioritized rollout and validation checklist

1. Rotate the Secrets and remove them from Git. Enable encryption at rest and tighten RBAC for Secrets and workload creation (§8).
2. Confirm that the CNI enforces NetworkPolicy. Apply default-deny, then the DNS, API and database allows. Test each path (§7).
3. Set the reclaim policy to `Retain` on the class **and** patch existing database PVs. Verify with `kubectl describe pv` (§9).
4. Set CPU and memory requests on every container. Confirm Metrics Server is running and the HPA reports utilization (§5–6).
5. Configure startup, readiness and liveness probes sized to measured startup time (§3).
6. Set `maxUnavailable: 0, maxSurge: 1`, HPA `minReplicas` ≥ 6, the PDB with `AlwaysAllow`, and zone spreading (§1–2).
7. Set the grace period and preStop from measured request duration (§4).
8. Run game days: drain a node, update the Deployment, cordon a zone, generate load.

**Limits that need application or cluster validation, because the docs don't guarantee them:**
- That the longest request finishes within the grace period, and that the app handles SIGTERM correctly (§4).
- That capacity survives the loss of a zone, and that the node autoscaler is aware of topology (`topology-spread-constraints.md:605-623`).
- Whether the CNI enforces NetworkPolicy, including protocols other than TCP, UDP and SCTP (§7).
- Database behaviour during failover and reconnects (*inference:* the docs don't cover the application database).
- That involuntary failures stay within the five-replica floor, which a PDB cannot ensure (§1).