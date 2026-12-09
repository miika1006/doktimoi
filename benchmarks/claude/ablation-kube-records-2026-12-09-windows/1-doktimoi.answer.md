# Decision memo: production design review of the API Deployment (Kubernetes v1.32 docs)

**Verdict:** Do not approve the design as proposed. Three parts conflict with the documentation: `maxUnavailable: 2` combined with `minAvailable: 5`, the default-allow network, and base64 Secrets kept in Git. Five other parts depend on settings the team must choose or validate: zone spreading, probes, the grace period, the autoscaler (HPA) and storage reclaim.

Labels used below: **[G]** a documented guarantee; **[C]** a configuration choice; **[P]** a prerequisite; **[N]** something these docs do not establish, which is my inference.

## 1. Does the PDB protect five replicas?

- **Node failure: no.** [G] A PodDisruptionBudget (PDB) "can only protect against voluntary evictions". A node can fail while the application is already at its minimum size (`tasks/run-application/configure-pdb.md:148-156`). Involuntary disruptions cannot be prevented, but they do count against the budget (`concepts/workloads/pods/disruptions.md:130-131`).
- **Node drain: yes, within limits.** [G] `kubectl drain` uses the Eviction API. That API may reject an eviction, and drain keeps retrying (`disruptions.md:107-121`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time (same principle at `disruptions.md:118-121`).
  - [N] If the HPA scales the Deployment down to 5, the budget allows zero evictions, and "the drain never completes" (`configure-pdb.md:158-162`). Use `maxUnavailable: 1` in the PDB instead, because it follows changes in the replica count (`configure-pdb.md:174-176`).
  - [C] Add the `AlwaysAllow` unhealthy-pod eviction policy (`disruptions.md:139-142`).
- **Rolling update: no.** [G] Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-137`). `maxUnavailable: 2` lets availability fall to 4 of 6 (`concepts/workloads/controllers/deployment.md:1189-1199`).
  - **Recommendation [C]:** `maxUnavailable: 0` with `maxSurge: 1`. `maxSurge` cannot be 0 when `maxUnavailable` is 0 (`deployment.md:1201-1206`).
  - Budget for extra capacity: Pods that are still terminating keep using resources beyond `replicas + maxSurge` (`deployment.md:327-332`).

## 2. Spreading replicas across zones

[C] Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`. With `DoNotSchedule`, `maxSkew` is the largest allowed difference between a zone's count of matching Pods and the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:76-93`).

- **`DoNotSchedule`** (the default) leaves a Pod unscheduled rather than make the spread worse. The scheduler "won't make it *more* imbalanced" (`reference/kubernetes-api/workload-resources/pod-v1.md:209-263`).
- **`ScheduleAnyway`** always schedules the Pod and only prefers zones with fewer Pods. That preference is weighed together with other scheduling priorities (`topology-spread-constraints.md:350-354`).
- **Built-in default** is only a zone spread with `maxSkew: 5` and `ScheduleAnyway` (`topology-spread-constraints.md:532-578`).
- `minDomains` works only with `DoNotSchedule` (`topology-spread-constraints.md:107-108`).

What happens when a zone is unavailable:

- [G] The constraints are not kept when Pods are removed, so the spread can become unbalanced (`topology-spread-constraints.md:605-610`).
- [G] The scheduler knows about zones only from the nodes that exist. A zone scaled to zero nodes is not considered (`topology-spread-constraints.md:612-623`).
- [N] With `DoNotSchedule`, replacement Pods may stay Pending while one zone is down. Whether that happens depends on how the nodes in that zone appear to the scheduler, and the docs do not settle it. Test it.

## 3. Probes for slow startup

[C] Add a **startupProbe** with `failureThreshold × periodSeconds` covering the worst startup time. 30 × 10 gives 300 seconds. If the probe never succeeds, the container is killed and restarted according to its restart policy (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).

- **When the other probes begin:** liveness and readiness probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:474-500`). Their delays also start only after that (`configure-liveness-readiness-startup-probes.md:398-402`).
- **When traffic stops:** when the readinessProbe fails. The Pod's IP is removed from the Service endpoints, and the container keeps running (`pod-lifecycle.md:484-489`; `configure-liveness-readiness-startup-probes.md:420-424`). The readiness probe runs for the container's whole life, and it does not depend on the liveness probe (`configure-liveness-readiness-startup-probes.md:360-367`).
- **When a container restarts:** when the liveness or startup probe fails `failureThreshold` times in a row (`configure-liveness-readiness-startup-probes.md:414-419`).
- **Database checks:** put dependency checks only in readiness, never in liveness (`pod-lifecycle.md:526-530`).

## 4. Termination order

[G] The order is:

1. The Pod is marked Terminating. The kubelet runs the `preStop` hook, and the grace-period clock (default 30 s) is already running. If the hook outlasts the grace period, the kubelet grants one 2-second extension (`pod-lifecycle.md:584-602`).
2. TERM is sent to process 1 in each container (`pod-lifecycle.md:604-610`).
3. When the grace period ends, `SIGKILL` is sent to any processes still running (`pod-lifecycle.md:636-645`).

Service endpoints:

- At the same time as shutdown starts, endpoints are marked terminating with `ready=false`, so load balancers stop sending regular traffic. The `serving` condition can still be used for draining (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:100-117`).
- Eviction honours `terminationGracePeriodSeconds` (`disruptions.md:143-145`).

**Answer: 30 seconds is not guaranteed to finish long requests.** [G] A `preStop` hook that needs longer requires a larger grace period (`pod-lifecycle.md:599-602`). [N] Set the grace period from the measured longest request plus the `preStop` time. The docs say nothing about how quickly a particular proxy or load balancer reacts to the endpoint change.

## 5. Resources

[G] How limits are enforced (`concepts/configuration/manage-resources-containers.md:27-67`):

- A **CPU limit** is enforced by throttling. The container cannot use more.
- A **memory limit** is enforced reactively with OOM kills. A container can go over its limit for a while and then be killed.
- If only a limit is set, Kubernetes copies it as the request.
- A memory limit higher than the request can expose the whole node to OOM problems (`concepts/security/security-checklist.md:150-152`).

[G] **Effect on the HPA:** if any container lacks a CPU request, CPU utilization is undefined and "the autoscaler will not take any action" for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-103`).

[C] Set CPU requests on every container. Set memory requests and limits from profiling data.

## 6. HPA behaviour

[G] Missing metrics and not-yet-ready Pods (`horizontal-pod-autoscale.md:167-202`):

- Pods with missing metrics are assumed to use 100% of the target on a scale-down and 0% on a scale-up.
- Pods that are not yet ready are assumed to use 0% on a scale-up.
- If these assumptions reverse the scaling direction, or keep the ratio within tolerance, nothing changes.
- The status still reports the raw average.
- Readiness timing uses `--horizontal-pod-autoscaler-initial-readiness-delay` (default 30 s) and `--horizontal-pod-autoscaler-cpu-initialization-period` (default 5 min). Slow startup interacts with both.

[G] Defaults (`horizontal-pod-autoscale.md:455-486`):

- Scale-down has a 300-second stabilization window and can remove up to 100% of Pods per 15 seconds.
- Scale-up has no window. It adds the larger of 4 Pods or 100% per 15 seconds.

So the actual scaling can differ from the raw ratio. [P] The HPA needs `metrics.k8s.io`, which usually means installing Metrics Server (`horizontal-pod-autoscale.md:115-119`). [C] Set `minReplicas` to at least 6 to match the PDB plan.

## 7. Least-privilege networking

[G] How isolation works (`concepts/services-networking/network-policies.md:51-81`):

- Pods are not isolated by default.
- Ingress or egress isolation starts only when some policy selects the Pod and lists that direction in its `policyTypes`.
- Policies are additive: the allowed traffic is the union of all applicable policies.
- A connection needs both the source Pod's egress **and** the destination Pod's ingress to allow it.
- Traffic from the Pod's own node is always allowed (`network-policies.md:34-35`).
- Only TCP, UDP and SCTP are guaranteed. ICMP and similar protocols behave in undefined ways (`network-policies.md:264-279`).

[C] Plan:

1. Add a namespace default-deny policy for both directions (`network-policies.md:254-262`).
2. Allow ingress from the Ingress/load-balancer path.
3. Allow API egress to the database port only, plus DNS. The multi-tenancy guidance pairs default-deny with a DNS allowance (`concepts/security/multi-tenancy.md:208-224`).
4. Allow ingress on the database side from the API Pods.

[P] A CNI plugin that supports NetworkPolicy is required. Without one, the policies are silently ignored (`multi-tenancy.md:231-234`; `network-policies.md:12-16`).

## 8. Secrets

[G] **Base64 is not protection.** Secrets are stored unencrypted in etcd by default. Anyone who can create a Pod, including through a Deployment, can read every Secret in that namespace (`concepts/configuration/secret.md:36-50`).

[C] Required steps:

- **Encryption at rest:** enable it, then rewrite the existing Secrets so they get encrypted (`tasks/administer-cluster/encrypt-data.md:1-32`, `:590-615`). Verify by reading the raw data from etcd (`tasks/administer-cluster/kms-provider.md:339-368`).
- **Least-privilege RBAC:** `list` and `watch` reveal Secret contents just as `get` does (`concepts/security/rbac-good-practices.md:93-98`; `reference/access-authn-authz/authorization.md:94-98`).
- **Pod-creation rights:** the right to create workloads grants Secret access and the use of any ServiceAccount in the namespace (`rbac-good-practices.md:100-120`).
- **Remove base64 Secrets from Git.** [N] The docs suggest considering external secret stores (`secret.md:45-48`). The exact replacement for Git storage is a choice outside these docs.

## 9. Storage reclaim

[G] What the docs state:

- Dynamically provisioned PVs take the class's `reclaimPolicy`, which defaults to `Delete`. Manually created PVs keep whatever policy they were given (`concepts/storage/storage-classes.md:126-135`).
- **Delete** removes the PV object and the external storage asset.
- **Retain** keeps a "released" PV that an administrator must clean up by hand.
- An existing PV "must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:179-210`).

[N] It follows that changing a StorageClass's reclaim policy does not rewrite the PVs that already exist; patch each PV separately. The docs do not say outright that the change is non-retroactive, and they do not say whether the StorageClass field can be changed at all.

**PVC deletion vs StatefulSet deletion or scale-down:**

- Deleting a PVC triggers the PV's reclaim policy.
- Deleting or scaling down a StatefulSet does *not* delete volumes by default (`concepts/workloads/controllers/statefulset.md:48-56`).
- `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) can change that. It does not apply when a Pod is replaced after a node failure (`statefulset.md:387-421`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-142`).

[C] Use `Retain` for the database's data.

## 10. Prioritized rollout and validation checklist

1. **Prerequisites:** a CNI that enforces NetworkPolicy, Metrics Server, encryption at rest verified in etcd, and nodes in all three zones.
2. **Secrets:** take them out of Git, tighten RBAC, and enforce Pod Security (`rbac-good-practices.md:108-115`).
3. **Network:** default-deny, then explicit ingress, DB egress and DNS rules. Test both ends of every connection.
4. **Resources:** CPU requests on all containers, plus memory limits.
5. **Probes:** startup, readiness and liveness as in §3.
6. **Termination:** grace period of at least the longest request plus `preStop`, verified by a load test during rollout.
7. **Deployment and PDB:** `maxSurge: 1`, `maxUnavailable: 0`, and a PDB with `maxUnavailable: 1` and `AlwaysAllow`.
8. **Spread:** zone spreading with `maxSkew: 1`. Choose `DoNotSchedule` or `ScheduleAnyway` after a zone-loss drill.
9. **HPA:** `minReplicas` of at least 6. Check behaviour during startup.
10. **Storage:** patch existing DB PVs to `Retain` and test a restore.

**Limits the docs do not guarantee, to validate in the application or cluster:**

- How long requests and draining actually take against the grace period, and how quickly the load balancer reacts to the endpoint change.
- Whether CNI enforcement covers DNS and non-TCP/UDP/SCTP traffic (undefined).
- How scheduling and replacement behave when a whole zone is lost.
- Availability during node failure, which no PDB covers.
- Whether the storage provisioner supports Delete or Retain and how it handles data.
- Database connection limits when the HPA scales out.