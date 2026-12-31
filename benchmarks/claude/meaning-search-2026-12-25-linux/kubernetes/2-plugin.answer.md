# Decision memo: API Deployment production design (Kubernetes v1.32 docs)

**Decision:** Don't approve the design as proposed. Five things have to change first: rollout settings, termination timing, networking, Secret handling, and storage reclaim policy.

Paths are relative to `docs/`. Each claim is labelled:
- **[G]** a documented guarantee or behaviour
- **[C]** a configuration choice
- **[P]** a prerequisite
- **[N]** something the docs don't establish

## 1. PDB minAvailable: 5
- **[G] What a PDB covers:** It limits how many Pods are down at once from *voluntary* disruptions. The Eviction API enforces it, and `kubectl drain` retries rejected evictions (`concepts/workloads/pods/disruptions.md:99-121`). With 6 replicas, minAvailable 5 allows one eviction at a time.
- **Node failure:** A PDB can't prevent involuntary disruptions, though they count against the budget (`disruptions.md:130-131`). Five available replicas are **not** guaranteed. Losing a node with two replicas leaves 4, and drains then block.
- **Node drain:**
  - Drain respects the PDB only when the tool uses the Eviction API (`disruptions.md:107-109`).
  - Evicted Pods still terminate gracefully (`:143-145`).
  - A drain can stall if replacement Pods can't be scheduled (`:207-224`), so plan spare capacity.
  - With the default `IfHealthyBudget` policy, Pods that aren't healthy yet can block a drain. `AlwaysAllow` avoids that, but may evict Pods that are recovering (`tasks/run-application/configure-pdb.md:242-278`; `disruptions.md:138-141`).
- **[G] Rolling update:** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-137`). maxUnavailable: 2 lets the Deployment drop to 4 available (`concepts/workloads/controllers/deployment.md:1191-1199`).
- **[C] Recommendation:** Use `maxUnavailable: 0, maxSurge: 1`.
  - maxUnavailable can be 0 only if maxSurge isn't 0 (`reference/kubernetes-api/workload-resources/deployment-v1.md:79-111`).
  - Never set minAvailable equal to the replica count, or drains never complete (`configure-pdb.md:157-161`).

## 2. Zone spreading
- **[G] How the fields work:**
  - `maxSkew` is required and must be greater than 0. It is the largest allowed gap between a zone's matching-Pod count and the global minimum.
  - `DoNotSchedule` makes that a hard limit. `ScheduleAnyway` only prefers zones that reduce the gap (`concepts/scheduling-eviction/topology-spread-constraints.md:76-93`).
  - That preference is weighed with other scheduler scoring, so Pods stay schedulable but balance isn't guaranteed (`:350-354`).
  - `topologyKey` names the node label that defines a domain (`:347-349`).
- **[G] Defaults:** Without explicit constraints you get zone maxSkew 5 and hostname maxSkew 3, both `ScheduleAnyway` (`:532-561`). That is too loose for six Pods.
- **[C] Recommendation:** Use `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, `DoNotSchedule` for a 2/2/2 split, plus a hostname constraint with `ScheduleAnyway`.
- **Zone unavailable:**
  - **[G]** If a constraint can't be satisfied, Pods stay Pending (`:392-425`).
  - **[G]** The scheduler only knows zones that currently have nodes, and removing Pods doesn't rebalance the rest (`:607-623`).
  - **[N, inference]** Losing a zone removes 2 of 6 replicas, so the PDB can't keep 5 available. Whether replacements land in the surviving zones depends on capacity and skew mode, which needs a drill.

## 3. Probes for slow startup
- **[G] Startup probe:** Liveness and readiness are disabled until it succeeds. If it fails, the container is killed (`concepts/workloads/pods/pod-lifecycle.md:494-500`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35`).
  - Size it so `failureThreshold * periodSeconds` covers the worst-case startup (`configure-liveness-readiness-startup-probes.md:313-340`).
  - The other probes' `initialDelaySeconds` starts counting only after it succeeds (`:398-402`).
- **When traffic stops:** When readiness fails, the Pod IP is removed from Service endpoints. Readiness starts as Failure before the initial delay (`pod-lifecycle.md:485-490`).
- **When the container restarts:** When liveness fails (`:479-483`).
- **[C] Recommendation:** A startup probe with a measured threshold, a readiness probe that reflects whether the Pod can serve, and a conservative liveness probe.
- **[N]** Whether readiness should check the database depends on the application.

## 4. Termination
- **[G] Order of events:**
  1. The Pod is marked Terminating and the grace-period clock starts.
  2. preStop runs. If it's still running when the grace period ends, it gets one 2-second extension.
  3. TERM goes to PID 1, in arbitrary order across containers (`pod-lifecycle.md:559-604`).
  4. When the grace period ends, SIGKILL goes to any remaining processes and the Pod is removed (`:636-645`).
- **[G] Endpoints:** In parallel, the control plane takes the Pod out of service. Terminating endpoints have `ready=false`, with a `serving` condition available for draining (`:612-634`; `concepts/services-networking/endpoint-slices.md:102-117`).
- **30 seconds is not guaranteed.** It's the default, preStop must fit inside it, and you must raise `terminationGracePeriodSeconds` if preStop needs longer (`pod-lifecycle.md:591-602`).
- **[C] Recommendation:** Set the grace period longer than preStop plus the longest request.
- **[N]** Actual request durations and load-balancer drain behaviour need measurement.

## 5. Resources
- **[G] Limits:** Going over a CPU limit causes throttling, which is a hard cap. Going over a memory limit can cause an OOM kill, which is enforced reactively (`concepts/configuration/manage-resources-containers.md:36-54`).
- **[G] Requests:** A container can use more than its request when the node has spare capacity (`:27-34`).
- **[G] Missing CPU requests break the HPA:** If any container lacks a CPU request, the Pod's CPU utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`).
- **[C] Recommendation:** Set CPU requests on every container, and set memory limits.
- **[N]** Whether to set a CPU limit isn't settled by the docs. Test for throttling during slow startup.

## 6. HPA behaviour
- **[G] Missing metrics and not-ready Pods:**
  - Pods that are being deleted or have failed are ignored.
  - Pods with missing metrics are set aside. For CPU, so are Pods that aren't ready yet.
  - Missing metrics are then assumed to be 100% of target when scaling down and 0% when scaling up. Not-ready Pods count as 0% when scaling up.
  - If the recalculated ratio reverses direction or falls within tolerance, nothing happens (`horizontal-pod-autoscale.md:150-202`).
  - The readiness delay defaults to 30 s and the CPU initialization period to 5 min (`:167-178`).
  - The status field reports the raw average, not the adjusted one (`:198-202`).
- **[G] Stabilization:** The default scale-down window is 300 s. Scale-up has no window and can add up to 4 Pods or 100% every 15 s (`:461-486`).
- These rules, plus tolerance, are why the replica count can differ from the raw ratio.

## 7. Networking
- **[P]** NetworkPolicy does nothing unless the network plugin implements it (`concepts/services-networking/network-policies.md:47-49`).
- **[G] Isolation:** A Pod becomes isolated once a policy selecting it lists Ingress or Egress. Allowed rules then add up, and reply traffic is allowed automatically (`network-policies.md:59-73`).
- **[G] Both ends:** A connection needs the source's egress rule **and** the destination's ingress rule to allow it (`:79-81`).
- **[C] Recommendation:**
  - A namespace default-deny for both directions (`:256-262`).
  - Allow the load balancer or ingress to reach the API port.
  - Allow API egress to the database port, and the database's matching ingress.
- **[N, inference]** The passages I read don't cover DNS. If egress is isolated, allow DNS explicitly and test it.

## 8. Secrets
- **[G] base64 is not protection:**
  - Secrets are stored unencrypted in etcd by default.
  - Anyone with API or etcd access can read them, and so can anyone allowed to create Pods or Deployments in the namespace (`concepts/configuration/secret.md:35-53`).
- **[P] Encryption at rest** is optional and has to be turned on (`tasks/administer-cluster/securing-a-cluster.md:253-265`).
- **[G] Why Pod creation matters:** Permission to create workloads implicitly grants access to the namespace's Secrets, PersistentVolumes and ServiceAccounts (`concepts/security/rbac-good-practices.md:102-120`).
- **[C] Recommendation:**
  - Remove Secrets from Git and enable encryption at rest.
  - Apply least-privilege RBAC to Secrets and to workload creation.
  - Enforce the Baseline or Restricted Pod Security standard.
  - Mount Secrets as volumes rather than environment variables, and turn off service-account token mounts that aren't needed (`concepts/security/security-checklist.md:245-275`).

## 9. Storage
- **[G] Where the policy comes from:** Dynamically provisioned PVs take the StorageClass reclaim policy, which defaults to Delete (`concepts/storage/storage-classes.md:128-135`). If the class doesn't match expectations, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`).
- **[Inference] Existing PVs:** Changing the StorageClass doesn't change PVs that already exist. Patch each one.
- **Retain vs Delete:**
  - Retain: after the PVC is deleted, the PV becomes Released with its data intact, and cleanup is manual (`persistent-volumes.md:187-199`).
  - Delete: removes both the PV and the underlying storage (`:203-207`).
- **PVC deletion vs StatefulSet deletion or scaling:**
  - Deleting a PVC is what triggers the PV's reclaim policy.
  - `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`) defaults to Retain.
  - It applies only when the StatefulSet is deleted or scaled down, never when a Pod is replaced after node failure. It requires the `StatefulSetAutoDeletePVC` feature gate (`concepts/workloads/controllers/statefulset.md:387-424`).
  - PVCs are garbage-collected after their Pods terminate. Force-deleting Pods can leave the PVC ownership records inconsistent (`:438-463`).
- **[C] Recommendation:** Use Retain for database volumes.

## 10. Prioritized checklist
1. Encrypt Secrets at rest, remove them from Git, and tighten RBAC and Pod Security (Q8).
2. Confirm the CNI enforces NetworkPolicy. Apply default-deny plus API, database and DNS allows, and test both ends (Q7).
3. Set Retain on the StorageClass, patch existing PVs, and review StatefulSet PVC retention (Q9).
4. Change the rollout to maxUnavailable 0 / maxSurge 1, and choose the PDB eviction policy deliberately (Q1).
5. Add the three probes. Set the grace period and preStop from measured request durations (Q3–4).
6. Set CPU requests on every container and memory limits, then tune the HPA (Q5–6).
7. Add the zone spread constraint, then drill a drain, a node loss and a zone loss (Q2).

**Limits that still need validation (these docs don't guarantee them):**
- Worst-case startup time and request duration versus the grace period.
- How the CNI, load balancer and DNS behave once policies are applied.
- Enough spare zone and node capacity for replacements and drains. Five available replicas are not guaranteed.
- Database failover and data durability.
- Whether the storage driver actually supports the reclaim behaviour you expect.

A copy of this memo is saved at `/tmp/doktimoi-bench-2-plugin-RLD3Or/memo.md`.