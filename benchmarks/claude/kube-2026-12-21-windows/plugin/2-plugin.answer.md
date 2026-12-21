I have evidence for all ten questions and am now writing the memo.

# Decision memo: six-replica API on Kubernetes v1.32

**Verdict:** Do not approve the design as written. Four parts conflict with the documented behaviour: maxUnavailable 2 against minAvailable 5, default-allow networking, base64 Secrets in Git, and leaving the reclaim policy at its default for a stateful database. Each one can be fixed by changing configuration.

Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these documents. All paths are relative to `docs/`.

## 1. PDB minAvailable: 5

- **[G] Scope.** A PDB limits Pods that are down at the same time because of *voluntary* disruptions (`concepts/workloads/pods/disruptions.md:99-105`). With 6 replicas and an allowance of 5, the Eviction API permits one disruption at a time (`:118-121`, worked example with 5→4).
- **Node failure: not guaranteed.** Hardware failure, VM loss and network partition are involuntary disruptions (`disruptions.md:26-34`). PDBs "cannot prevent" them, but those Pods still count against the budget (`:130-131`).
- **Node drain: enforced.** `kubectl drain` uses the Eviction API. Rejected evictions are retried until they succeed or a timeout is reached (`:107-116`). If one replica is already down, the drain stalls. Deleting Pods or Deployments directly bypasses the PDB (`:62-65`).
- **Rolling update: not limited.** Pods removed by a rollout count against the budget, but Deployments "are not limited by PDBs when doing rolling upgrades" (`:133-136`). maxUnavailable 2 lets availability fall to 4 of 6 (`concepts/workloads/controllers/deployment.md:1190-1200`).
- **[C] Recommendation:** `maxUnavailable: 0` with `maxSurge: 1` or more. maxUnavailable may be 0 only when maxSurge is not 0 (`deployment.md:1193-1194, 1204-1206`). The node and cluster must have room for the surge Pod. Keep minAvailable 5 only if blocked drains are acceptable. Setting it equal to the replica count blocks drains forever (`tasks/run-application/configure-pdb.md:157-161`).

## 2. Zone spreading

- **[C] Settings:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, and a `labelSelector` that matches the API Pods. This gives 2/2/2. topologyKey names a node label, and each value of that label is one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:116-121`).
- **maxSkew** is the largest allowed difference between a domain's count and the global minimum, and must be greater than 0 (`:83-93`).
- **DoNotSchedule** (the default) leaves a Pod pending if placing it would break the constraint. **ScheduleAnyway** places it anyway and only prefers lower skew (`:122-126`). That preference is weighed against other scoring factors (`:350-354`). minDomains works only with DoNotSchedule (`:107-111`).
- **When a zone fails:**
  - [G] Two Pods are lost, leaving 4, which is below 5. The PDB cannot prevent this (Q1).
  - [G] The scheduler learns zones only from existing nodes, and nothing guarantees the spread stays balanced after Pods are removed (`:607-623`).
  - [N] The docs do not say exactly whether DoNotSchedule blocks the replacement Pods while the failed zone's nodes still exist. This must be tested.
  - Recommendation: use ScheduleAnyway, or DoNotSchedule after a tested failover. To survive the loss of a zone with 5 still available, run 8 or more replicas or lower minAvailable. This is my arithmetic, not a documented rule.

## 3. Probes for slow startup

- **[G] startupProbe:** while it has not yet succeeded, the other probes are disabled. If it fails, the container is killed and its restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:492-497`).
- **[C] Sizing:** set `failureThreshold × periodSeconds` to cover the worst-case startup. The documented example gives 30×10 = 300 s, after which the container is killed (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-346`).
- **When traffic stops:** when readiness fails, the Pod's IP is removed from all matching Services. Readiness defaults to Failure before its initial delay (`pod-lifecycle.md:485-490`). It runs for the container's whole life, and an unready Pod gets no Service traffic (`probes.md:350-363`).
- **When a container restarts:** when liveness fails, the kubelet kills the container (`pod-lifecycle.md:480-483`).
- **When the other probes begin:** liveness takes over once the startup probe succeeds (`probes.md:342-344`). Liveness and readiness do not depend on each other (`:365-368`).
- **[C]** Liveness should not check the database. Otherwise a database outage would restart every replica. This is inference.

## 4. Termination

**[G] Documented sequence:**

1. The Pod is marked Terminating, and the grace-period clock starts. The default is 30 s (`pod-lifecycle.md:579-595`).
2. preStop runs. If it overruns the grace period, the kubelet grants one 2-second extension. A longer hook needs a larger `terminationGracePeriodSeconds` (`:596-601`).
3. The container receives TERM. If the image defines a different STOPSIGNAL, the runtime may send that instead (`:568, :603-609`).
4. **In parallel** with step 1, the control plane removes the Pod from EndpointSlices. Terminating endpoints have `ready=false`, so load balancers stop sending regular traffic. The `serving` condition shows whether the Pod is still serving (`:611-631`; `concepts/services-networking/endpoint-slices.md:104-108`).
5. When the grace period expires, KILL/SIGKILL goes to any process still running (`:569-571, :635-640`).

**Is 30 s enough?** **[N]** Nothing guarantees it. The 30 s covers preStop and the application's draining together. Set the grace period above the longest request plus the preStop time, then measure it.

## 5. Resources

- **[G] Requests:** a container may use more than its request (`concepts/configuration/manage-resources-containers.md:29-34`).
- **CPU limit:** a hard limit enforced by throttling (`:43-46`).
- **Memory limit:** enforced by OOM kill, reactively, only under memory pressure (`:48-54`).
- **HPA:** utilization is calculated as a percentage of the request. If any container lacks the request, utilization is undefined and **the HPA takes no action for that metric** (`tasks/run-application/horizontal-pod-autoscale.md:89-103`).
- **[P]** `metrics.k8s.io` is usually served by Metrics Server, which has to be launched separately (`:112-116`).
- **[C]** Set CPU requests on every container, including sidecars. Set memory limits. Treat CPU limits as a trade-off: throttling can lengthen startup and slow long requests.

## 6. HPA behaviour

- **[G] Not-ready Pods and missing metrics** are set aside. Deleting Pods are ignored and failed Pods are discarded (`horizontal-pod-autoscale.md:154-166`).
- **Not yet ready** is determined with `--horizontal-pod-autoscaler-initial-readiness-delay` (default 30 s) and `--horizontal-pod-autoscaler-cpu-initialization-period` (default 5 min) (`:168-179`).
- **Damping:** Pods with missing metrics are assumed to use 100% of the target on scale-down and 0% on scale-up. Not-ready Pods are assumed to use 0% on scale-up. If this reverses the direction or falls inside the tolerance (0.1), nothing happens (`:146-149, :184-197`). The status shows the original, unadjusted average (`:199-202`).
- **Default downscale window:** 300 s. Scale-up has no window and can add up to 100% or 4 Pods every 15 s (`:461-486`).
- **Why scaling differs from the raw ratio:** the tolerance, the damping above, the stabilization window and the policies.
- **[N]** Whether the 5-minute CPU initialization period fits this application's slow startup.

## 7. Network policy

- **[P] CNI support:** a NetworkPolicy with no controller that implements it "will have no effect" (`concepts/services-networking/network-policies.md:47-49`). Support for features such as endPort and SCTP varies by plugin (`:266-279, :301-307`).
- **[G] Isolation:** ingress and egress isolation are separate. A Pod becomes isolated in a direction once any policy that selects it lists that direction. Allow lists combine additively, and reply traffic is implicitly allowed (`:53-73`).
- **Both ends:** a connection works only if the source's egress **and** the destination's ingress both allow it (`:79-81`).
- **Rollout effects:** policies reach Pods eventually and may be inconsistent for a short time (`:380-394`). Whether a policy change affects existing connections depends on the implementation (`:466-472`).
- **[C] Least-privilege set:**
  - Default deny for ingress and egress (`:256-262`).
  - Allow ingress from the ingress controller or clients on the API port.
  - Allow egress to the database on its port only.
  - Allow egress to DNS.
- **DNS:** the DNS Service is `kube-dns` on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:160-174`). That DNS needs an explicit egress allow once egress is denied is inference from `:59-65`.
- **Database side:** the database namespace needs a matching ingress rule.

## 8. Secrets

- **[G] base64 is not protection.** It is "obscured but not secret" (`concepts/configuration/secret.md:305-307`).
- **Defaults:** Secrets are stored unencrypted in etcd. Anyone with API or etcd access can read them, and so can anyone allowed to create a Pod, including indirectly through a Deployment (`secret.md:35-40`).
- **Required steps:** encryption at rest, least-privilege RBAC, restricting Secret access to specific containers, and considering an external secret store (`:42-49`).
- **[P] Encryption at rest is optional** and must be configured on the API server (`tasks/administer-cluster/encrypt-data.md:426-443`; `tasks/administer-cluster/securing-a-cluster.md:259-263`). Existing objects stay unencrypted until they are written again (`encrypt-data.md:139-143`).
- **Why Pod creation matters:** permission to create workloads implicitly grants access to the namespace's Secrets and to any ServiceAccount's API rights. Namespace boundaries are weak (`concepts/security/rbac-good-practices.md:102-120`).
- **[C] Decision:** remove the Secrets from Git and rotate the exposed values.
- **[N]** A Git-encryption tool is not covered by these docs.

## 9. Storage reclaim

- **[G] What the StorageClass sets:** a StorageClass's `reclaimPolicy` applies to PersistentVolumes it *dynamically creates*, and defaults to Delete (`concepts/storage/storage-classes.md:128-135`). Manually created PVs keep the policy they were given at creation.
- **What happens to existing PVs:** after a PV is created, it must be edited or patched itself (`concepts/storage/persistent-volumes.md:203-210`). Inference: changing the class does not retroactively change existing PVs. The linked task was not in the index.
- **Delete** removes both the PV and the external storage asset (`:203-206`).
- **Retain** leaves the PV "released" after the PVC is deleted. Data stays, and cleanup is manual (`:187-199`).
- **PVC deletion vs StatefulSet deletion/scaling:** PVC deletion triggers the reclaim policy (`:180-183`). A StatefulSet's `whenDeleted` and `whenScaled` both default to Retain, so PVCs survive deletion and scale-down. They apply only to those two actions, not to node-failure replacement (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-145`; `concepts/workloads/controllers/statefulset.md:417-423`).
- **[C] Decision:** use a Retain class for the database, and patch existing PVs.

## 10. Prioritized checklist

1. Move Secrets out of Git and rotate them. Enable and verify encryption at rest. Restrict Secret and Pod-create RBAC.
2. Set the StorageClass to Retain and patch the existing database PVs.
3. Rollout: `maxUnavailable: 0`, `maxSurge: 1`. Keep the PDB and test a drain.
4. Probes: a startup probe sized to p99 startup, a separate readiness probe, and a liveness probe that does not check the database.
5. Set CPU requests on all containers and memory limits. Confirm Metrics Server is running.
6. Termination: a preStop delay plus a grace period above the longest request.
7. Zone spread with a tested zone-failure drill. Decide the replica count against minAvailable.
8. Confirm the CNI supports NetworkPolicy. Apply default deny, then allow clients, the database and DNS. Test both directions.

**Limits that still need validation (not guaranteed by these docs):**

- **Request length vs grace period:** whether long requests finish within the grace period, including how fast the load balancer stops sending traffic.
- **Zone loss:** capacity and scheduling behaviour when a zone is lost. Five available replicas are not guaranteed.
- **HPA:** whether the HPA's initialization timing and the 300 s downscale window fit this traffic and startup profile.
- **Network policy enforcement:** CNI enforcement timing and its effect on existing database connections.
- **Database:** failover, connection-pool limits and backups. These docs cover none of them.