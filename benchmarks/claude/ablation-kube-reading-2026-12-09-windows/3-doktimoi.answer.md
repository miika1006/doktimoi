Evidence gathered for all ten questions; writing the memo now.

# Decision memo: production API on Kubernetes v1.32

**Status:** Do not approve as proposed. Four parts of the design conflict with the documented behavior: `maxUnavailable: 2` against `minAvailable: 5`, default-allow networking, Secrets in Git protected only by base64, and the default `Delete` reclaim policy. Each is fixable. All paths below are relative to the `docs` folder.

## 1. PDB vs. node failure, drain and rolling update

- **Node failure (involuntary):** not protected. A PDB limits voluntary disruptions. Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:92-131`). The node controller evicts Pods from NotReady or unreachable nodes once the default `tolerationSeconds=300` ends. Until that happens, Pods on a partitioned node may keep running (`concepts/scheduling-eviction/taint-and-toleration.md:218-259`, `:261-290`).
- **Node drain (voluntary):** protected, but only by tools that use the Eviction API. `kubectl drain` retries rejected evictions (`disruptions.md:92-131`). With `minAvailable: 5`, an eviction is allowed only if 5 or more healthy Pods remain (`tasks/run-application/configure-pdb.md:106-146`). With 6 replicas, that means one eviction at a time.
  - **Risk:** HPA may scale the Deployment down to 5. A `minAvailable` equal to the replica count requires zero voluntary evictions, and then "the drain never completes" (`configure-pdb.md:157-172`).
- **Rolling update:** not protected. Pods taken down by a rolling update count against the budget, but Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). `maxUnavailable: 2` lets the old ReplicaSet drop to 4 available Pods (`concepts/workloads/controllers/deployment.md:1189-1200`). That is below 5.

**Recommendation:**
- Rollout: `maxUnavailable: 0` with `maxSurge: 1` (or `2`). This keeps all desired Pods available and is allowed because only one of the two may be 0 (`deployment.md:1189-1210`).
- PDB: use `maxUnavailable: 1`, or keep `minAvailable: 5` only together with HPA `minReplicas ≥ 6`.
- Default `unhealthyPodEvictionPolicy: IfHealthyBudget` applies (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:81-93`).

## 2. Spreading across zones

Use `topologyKey: topology.kubernetes.io/zone`. Nodes with the same label value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`).
- **`maxSkew`:** with `DoNotSchedule`, the largest allowed difference from the global minimum. The default is 1, and 0 is not allowed (`reference/kubernetes-api/workload-resources/pod-v1.md:209-263`).
- **`DoNotSchedule`** (the default) leaves a Pod Pending if the constraint cannot be met (`topology-spread-constraints.md:262-333`).
- **`ScheduleAnyway`** always schedules the Pod and only prefers lower skew. That preference is weighed together with other scoring (`:350-354`).
- **`minDomains`** works only with `DoNotSchedule` (`:95-126`).

**Zone loss:** the 2 Pods in that zone are lost, leaving 4 of 6 even though the PDB says 5 (Q1). Replacement placement is not fully established by the docs:
- *Inference:* with `DoNotSchedule` and `maxSkew: 1`, replacements may stay Pending if the failed zone still counts as an eligible domain.
- The docs do state that the scheduler learns domains only from existing nodes (`:605-623`). Constraints are also not maintained after Pods are removed, so scale-down can leave Pods unbalanced (`:605-608`).

**Recommendation:** zone constraint with `maxSkew: 1`. Use `ScheduleAnyway`, or plan capacity so 6 Pods fit in 2 zones, and test zone loss.

## 3. Probes for slow startup

- **`startupProbe`:** all other probes are disabled until it succeeds. If it fails, the container is killed and its restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:474-500`). Set `failureThreshold × periodSeconds` to cover the worst-case startup time. For example, 30×10 s gives 300 s, after which a container that never started is killed (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **`readinessProbe`:** a failure removes the Pod's IP from Service endpoints, so traffic stops but nothing restarts. The default state before the initial delay is `Failure` (`pod-lifecycle.md:474-500`).
- **`livenessProbe`:** a failure kills and restarts the container. A common pattern is the same cheap endpoint as readiness with a higher `failureThreshold`, so the Pod is marked not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:1-41`).

## 4. Termination order and the 30-second claim

1. The Pod is marked Terminating with its deadline. The kubelet runs `preStop` if `terminationGracePeriodSeconds` is not 0. The default grace period is 30 s, and the grace-period clock is already running while `preStop` runs. If the hook runs past the deadline, the kubelet adds only a one-off 2 s extension (`pod-lifecycle.md:584-610`).
2. TERM is then sent to PID 1 in each container, in arbitrary order (`:584-610`).
3. At the same time, the Pod's endpoints stay in the EndpointSlice with `ready=false`, so load balancers stop sending regular traffic. `serving` shows the actual readiness during termination (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:100-117`).
4. When the grace period expires, `SIGKILL` is sent to any processes still running (`pod-lifecycle.md:636-645`).

**Verdict:** 30 seconds is **not** guaranteed to finish long requests. If `preStop` plus draining needs longer, you must raise `terminationGracePeriodSeconds` (`:584-610`).

## 5. Resources, throttling, OOM and HPA

- **Requests:** a container may use more than its request if the node has spare capacity (`concepts/configuration/manage-resources-containers.md:27-67`).
- **CPU limit:** enforced by throttling; it is a hard limit.
- **Memory limit:** enforced reactively by OOM kills, and only under memory pressure (`:27-67`). If only a limit is set, the request is copied from it (`:27-67`).
- **Security checklist warnings:** CPU limits "can have unintended effects on auto-scaling". A memory limit above the request can expose the node to OOM (`concepts/security/security-checklist.md:138-152`).
- **HPA:** if any container lacks a CPU request, Pod CPU utilization is undefined and HPA "will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:99-102`).

**Decision:** set CPU requests on every container, including sidecars, and set memory request = limit.

## 6. HPA behavior

- **Not-yet-ready Pods:** HPA treats a Pod as not yet ready based on `--horizontal-pod-autoscaler-initial-readiness-delay` (default 30 s) and `--horizontal-pod-autoscaler-cpu-initialization-period` (default 5 min) (`horizontal-pod-autoscale.md:167-202`).
- **Missing metrics:** assumed to be 100% of target on scale-down and 0% on scale-up. Not-yet-ready Pods are assumed to be 0% on scale-up.
- **Result:** HPA recalculates the ratio and takes no action if the direction reverses or the result is within tolerance. Status still reports the raw average (`:167-202`).
- **Defaults:** scale-down stabilization is 300 s, with no stabilization on scale-up. Scale-up is capped at max(100%, 4 Pods) per 15 s (`:455-486`).

So scaling can differ from the raw ratio. With a slow-starting app, a scale-up can also be dampened.

## 7. Least-privilege networking

**Prerequisite:** a network plugin that supports NetworkPolicy. Without one, policies "will have no effect" (`concepts/services-networking/network-policies.md:45-81`).

**How policies work** (`:45-81`):
- Pods are non-isolated by default.
- Any policy that selects a Pod with `Ingress` or `Egress` in `policyTypes` isolates it in that direction.
- Allow lists combine additively (a union), so they never conflict.
- A connection needs the source's egress **and** the destination's ingress to allow it.

**Default deny:** add a namespace default-deny for egress (`:234-242`) and one for ingress. Then allow:
- Service clients → API on its port;
- API → database port;
- API → DNS.

**DNS:** the NetworkPolicy page does not mention DNS at all; a search of it for "DNS" and "53" returned nothing. The docs show `kube-dns` on `53/UDP,53/TCP` (`tasks/administer-cluster/dns-debugging-resolution.md:158-181`). *Inference:* an egress default-deny breaks name resolution unless you allow DNS.

**Timing:** Pods may start before policies are enforced, so the app must tolerate changing connectivity (`network-policies.md:355-436`).

## 8. Secrets

Base64 is not protection. Secrets are "stored unencrypted" in etcd by default. Anyone with API or etcd access can read them. Anyone who can create a Pod, or a Deployment, in the namespace can read any Secret there (`concepts/configuration/secret.md:1-53`). Base64 values are "obscured but not secret" (`secret.md:240-307`).

**Required:**
- Enable encryption at rest, so etcd backups do not reveal content (`tasks/administer-cluster/securing-a-cluster.md:251-265`; `tasks/administer-cluster/encrypt-data.md:1-32`).
- Use least-privilege RBAC on Secrets.
- Restrict which containers can access each Secret, and consider an external secret store (`secret.md:1-53`).
- Treat workload-creation rights as Secret-read and ServiceAccount-impersonation rights, and enforce Baseline or Restricted Pod Security (`concepts/security/rbac-good-practices.md:100-120`).
- Remove Secret values from Git. *Inference:* the docs do not cover Git, but committed base64 is equivalent to plaintext under the cited text.

## 9. Storage reclaim policy

- **Inheritance:** dynamically provisioned PVs take the StorageClass `reclaimPolicy` when they are created. The default is `Delete` (`concepts/storage/storage-classes.md:126-135`; `reference/kubernetes-api/config-and-storage-resources/storage-class-v1.md:83-99`).
- **Existing PVs:** they must be "edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`). *Inference:* changing the StorageClass does not update existing PVs, so patch each one.
- **`Retain`:** after the PVC is deleted, the PV becomes Released and its data stays. Cleanup and reuse are manual (`persistent-volumes.md:185-199`).
- **`Delete`:** removes the PV and the external storage asset (`:201-210`).
- **StatefulSet:** deleting or scaling it down does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:47-64`). `persistentVolumeClaimRetentionPolicy` `whenDeleted`/`whenScaled` defaults to `Retain`; `Delete` removes the PVCs (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-157`).
- **PVC deletion:** deleting a PVC may delete the volume, depending on the reclaim policy (`tutorials/stateful-application/cassandra.md:239-263`).

**Decision:** use `Retain` for database volumes.

## 10. Prioritized checklist

1. Move Secrets out of Git, enable encryption at rest, and tighten RBAC and Pod-creation rights (Q8).
2. Confirm the CNI enforces NetworkPolicy, then apply default-deny with explicit API, database and DNS allows (Q7).
3. Set rollout to `maxUnavailable: 0` / `maxSurge: 1`. Set the PDB to `maxUnavailable: 1`, or keep `minAvailable: 5` with HPA `minReplicas ≥ 6`. Test a drain (Q1).
4. Add the startup, readiness and liveness probes, and size the startup budget from measured startup times (Q3).
5. Add `preStop` and set the grace period from measured request duration plus drain time (Q4).
6. Set CPU and memory requests on all containers, then verify the HPA reports utilization (Q5–6).
7. Add zone spread constraints and run a zone-loss game day (Q2).
8. Patch database PVs to `Retain` and verify the backups (Q9).

**Limits the docs do not guarantee (validate them):**
- The real worst-case startup time and request duration that the probe and grace-period values depend on.
- Whether clients and load balancers honor terminating endpoints, and how quickly.
- CNI policy enforcement and how long it takes to apply.
- Zone capacity and node-autoscaler behavior when a zone is lost.
- Database failover, connection limits during surge or scale-up, and whether backups restore.
- Availability during involuntary failures, which no PDB prevents.