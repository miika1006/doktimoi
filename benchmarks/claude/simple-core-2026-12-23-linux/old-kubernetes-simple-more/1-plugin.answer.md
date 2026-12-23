I have enough evidence and am writing the memo now.

# Decision memo: API Deployment production review (Kubernetes v1.32 docs)

**Verdict:** Don't approve the design as proposed. Several of its assumptions are not things the docs guarantee. All paths below are relative to `docs/`.

## 1. PDB minAvailable: 5

- **Node failure:** not guaranteed. A node failure is an involuntary disruption (`concepts/workloads/pods/disruptions.md:29-34`). PDBs cannot prevent these, although such disruptions do count against the budget (`disruptions.md:130-131`).
- **Node drain:** this is the only case the PDB enforces. `kubectl drain` goes through the Eviction API, which may reject a request and retry it (`disruptions.md:107-117`). A budget allowing 4 of 5 permits one eviction at a time (`disruptions.md:119-122`). With 6 replicas and minAvailable 5, only one Pod can be evicted at a time. If any replica is already unhealthy, the drain blocks. A drain with zero allowed evictions "never completes" (`tasks/run-application/configure-pdb.md:157-162`). The unhealthy-Pod rule is a configuration choice; the default is `IfHealthyBudget` (`configure-pdb.md:242-252`).
- **Rolling update:** not limited by the PDB. Rollout Pods count against the budget, but "Deployment and StatefulSet are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With maxUnavailable: 2, the floor is 6−2 = 4 available Pods (`reference/kubernetes-api/workload-resources/deployment-v1.md:108`). That breaks the target of 5.
- **Recommendation:** `maxUnavailable: 0` with `maxSurge: 1`. maxUnavailable can be 0 only if maxSurge is not 0 (`deployment-v1.md:108`). Inference: this keeps 6 desired Pods available while capacity exists for the surge Pod. Also add spare capacity so Pods can reschedule (`tutorials/stateful-application/zookeeper.md:1150-1153`).

## 2. Spreading across zones

- **topologyKey:** a node label key. Each distinct value is a domain (`concepts/scheduling-eviction/topology-spread-constraints.md:118-123`). Use `topology.kubernetes.io/zone`.
- **maxSkew:** with `DoNotSchedule`, the largest allowed gap between the number of matching Pods in a domain and the global minimum (`topology-spread-constraints.md:86-92`). Use maxSkew 1, which gives 2/2/2. The 3-zone example is at `reference/kubernetes-api/workload-resources/pod-v1.md:222`.
- **DoNotSchedule vs ScheduleAnyway:** `DoNotSchedule` (the default) leaves a Pod unscheduled if placing it would break the constraint. `ScheduleAnyway` places it anyway and only prefers lower skew (`topology-spread-constraints.md:124-126`). If you configure nothing, the built-in zone default is a soft maxSkew 5 (`topology-spread-constraints.md:532-547`), which is weak.
- **Zone outage:** the docs do not describe it directly. Inference: with `DoNotSchedule`, replacement Pods may stay Pending, because putting them in the two surviving zones raises skew. With `ScheduleAnyway`, they land in the surviving zones. The scheduler learns zones only from existing nodes (`topology-spread-constraints.md:614-617`). Constraints are not re-enforced when Pods are removed (`topology-spread-constraints.md:605-608`). `minDomains` works only with `DoNotSchedule` (`topology-spread-constraints.md:94-117`).

## 3. Probes for slow startup

- **Startup probe:** while it is defined, all other probes are disabled until it succeeds. If it fails, the container is killed and its restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:492-497`; `pod-v1.md:1028`).
- **Example sizing:** a startup probe with failureThreshold 30 and periodSeconds 10 gives up to 300 s to start (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:322-340`). Set this from measured startup times.
- **Readiness:** a failure removes the Pod's IP from Service endpoints; it does not restart the container. The default state before the initial delay is Failure (`pod-lifecycle.md:485-490`). This is when traffic stops.
- **Liveness:** a failure kills the container (`pod-lifecycle.md:479-483`). This is when restarts happen.
- **Recommendation:** keep the liveness check cheap and independent of the database. Inference: a database outage could otherwise restart every replica at once.

## 4. Termination order

1. The Pod is marked Terminating with a deadline (`pod-lifecycle.md:583-589`).
2. The grace-period countdown starts before preStop runs (`pod-v1.md:1008`). preStop runs if the grace period is not 0; the default is 30 s (`pod-lifecycle.md:591-595`). If preStop is still running when time is up, there is a single 2 s extension (`pod-lifecycle.md:596-601`).
3. SIGTERM goes to process 1 in each container, in no particular order (`pod-lifecycle.md:603-610`).
4. When the grace period expires, SIGKILL goes to anything still running (`pod-lifecycle.md:636-640`).
5. In parallel, the control plane removes the Pod from service: terminating endpoints get `ready=false`, while `serving` shows actual readiness (`pod-lifecycle.md:612-631`; `concepts/services-networking/endpoint-slices.md:86-89,119-124`).

**Is 30 s enough?** No. preStop time comes out of the same 30 s. Long requests need a `terminationGracePeriodSeconds` that is at least the longest request time plus preStop time (`pod-lifecycle.md:599-601`).

## 5. Resources

- **CPU limits** are enforced by throttling (`concepts/configuration/manage-resources-containers.md:43-46`).
- **Memory limits** are enforced reactively by OOM kills, and only under memory pressure (`manage-resources-containers.md:48-53`). With no memory limit, a container can use all of the node's memory and is more likely to be OOM-killed (`tasks/configure-pod-container/assign-memory-resource.md:304-309`).
- **HPA:** utilization is calculated as a percentage of the request (`tasks/run-application/horizontal-pod-autoscale.md:89-95`). If any container lacks a CPU request, utilization is undefined and the HPA takes no action on that metric (`horizontal-pod-autoscale.md:99-101`). Set CPU requests on every container, including sidecars.

## 6. HPA behaviour

- **Missing metrics:** Pods without metrics are set aside. The average is then recomputed assuming they use 100% of target on scale-down and 0% on scale-up (`horizontal-pod-autoscale.md:160-161,183-186`).
- **Not-yet-ready Pods:** set aside for CPU and assumed to use 0% (`horizontal-pod-autoscale.md:163-178,188-191`). The relevant defaults are a 30 s initial-readiness delay and a 5 min CPU-initialization period. Slow startup interacts with both.
- **No action:** if the recomputed ratio reverses direction or falls within tolerance, nothing scales. Status still reports the raw average (`horizontal-pod-autoscale.md:193-202`).
- **Scale-down stabilization:** 300 s by default; scale-up has none (`horizontal-pod-autoscale.md:461-482`; `reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:170`).
- Removing `spec.replicas` during migration can briefly drop the Deployment to 1 replica (`horizontal-pod-autoscale.md:572-578`).

## 7. Least-privilege networking

- **Isolation:** Pods are non-isolated by default. A policy whose `policyTypes` includes Ingress or Egress isolates that direction. Allowed traffic is the union of all applicable policies, and reply traffic is implicitly allowed (`concepts/services-networking/network-policies.md:51-78`).
- **Both ends:** a connection needs the source's egress and the destination's ingress to allow it (`network-policies.md:80-82`). Node traffic is always allowed (`network-policies.md:34-36`).
- **Plan:** default-deny ingress and egress (`network-policies.md:234-242`). Then allow:
  - ingress to the API from the client/ingress Pods on the service port;
  - egress from the API to the database port, plus matching ingress on the database;
  - egress to DNS. Cluster DNS listens on 53/UDP and 53/TCP (`tutorials/services/connect-applications-service.md:221-232`). The docs I retrieved don't give a ready-made DNS egress rule.
- **Prerequisite:** without a CNI that supports NetworkPolicy, policies have no effect (`network-policies.md:45-49`). `endPort` support varies by plugin (`network-policies.md:301-307`).

## 8. Secrets

- **Base64 is not protection.** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them (`concepts/configuration/secret.md:35-38`; `tasks/administer-cluster/encrypt-data.md:53-56`).
- Required steps: enable encryption at rest, use least-privilege RBAC, restrict which containers can access each Secret, and consider external secret stores (`secret.md:44-48`). Encryption at rest is configured on the API server (`encrypt-data.md:12-19`).
- **RBAC:** `list` and `watch` reveal Secret contents just as `get` does (`concepts/security/rbac-good-practices.md:93-98`).
- **Pod creation:** anyone who can create Pods, or Deployments, in a namespace can read every Secret in it (`secret.md:38-40`).
- **Git:** keeping base64 Secrets in Git is unacceptable. Inference: Git access becomes equivalent to Secret access.

## 9. Storage reclaim policy

- **New PVs:** dynamically provisioned PVs take the StorageClass `reclaimPolicy`, which defaults to Delete (`concepts/storage/storage-classes.md:126-135`; `reference/kubernetes-api/config-and-storage-resources/storage-class-v1.md:93-95`).
- **Existing PVs:** class parameters are set when the class is created (`storage-classes.md:34-40`). Existing PVs must be edited or patched individually (`concepts/storage/persistent-volumes.md:201-210`). Inference: changing the class does not alter PVs that already exist.
- **Retain:** after the PVC is deleted, the PV becomes "released" and needs manual cleanup (`persistent-volumes.md:185-200`).
- **Delete:** removes both the PV and the backing storage (`persistent-volumes.md:201-206`).
- **PVC vs StatefulSet:** `persistentVolumeClaimRetentionPolicy` (`whenDeleted`, `whenScaled`) needs a feature gate. Its default is Retain, which leaves PVCs alone when Pods are deleted (`concepts/workloads/controllers/statefulset.md:387-415`). Deleting a PVC is what triggers the PV's reclaim policy.
- **Recommendation:** use Retain for database volumes.

## 10. Prioritized checklist

1. Encrypt Secrets at rest, take Secrets out of Git, and tighten RBAC, including who can create Pods and workloads.
2. Confirm the CNI enforces NetworkPolicy, apply default-deny, then add the specific allows, including DNS.
3. Set the rollout to `maxUnavailable: 0`, `maxSurge: 1`. Keep the PDB, but test that drains complete.
4. Add zone spread with maxSkew 1 and choose DoNotSchedule or ScheduleAnyway deliberately. Provision headroom.
5. Size the startup probe from measured startup; separate readiness from liveness.
6. Size the grace period and preStop from the measured longest request.
7. Set CPU and memory requests on every container, and memory limits. Tune HPA behaviour.
8. Set the StorageClass to Retain and patch existing PVs. Check PVC retention.

**Not guaranteed by these docs; still needs validation:**
- That the longest requests actually finish inside the chosen grace period, and how the load balancer handles terminating endpoints.
- Capacity in a single zone, and whether Pods reschedule when a zone is lost.
- The real startup-time distribution and how it interacts with HPA readiness timing.
- CNI policy enforcement, plus the database's own failover and connection behaviour. The docs say nothing about the database.
- Whether the storage backend supports Delete/Retain and keeps data durable.