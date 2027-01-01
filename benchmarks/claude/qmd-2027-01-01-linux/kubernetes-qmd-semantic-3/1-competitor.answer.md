# Decision memo: production readiness review of the API Deployment (Kubernetes v1.32 docs)

**Recommendation: do not approve the design as proposed.** Two settings contradict each other: a PDB with `minAvailable: 5` and a rollout with `maxUnavailable: 2`. The Secrets handling also falls short of the documented minimum. Networking, termination timing and storage each need a configuration change plus validation in our own cluster. All paths below are relative to `/tmp/document-task-vyEhUP/docs/`.

## 1. Does the PDB guarantee five available replicas?
No, in none of the three cases.
- **Node failure (involuntary):** PDBs cannot prevent involuntary disruptions, although those disruptions do count against the budget (`concepts/workloads/pods/disruptions.md:130-131`). The docs say plainly that a budget "does not truly guarantee" the minimum. A node can fail while the application is already at the minimum (`tasks/run-application/configure-pdb.md:148-155`).
- **Node drain (voluntary, through the Eviction API):** This is the case the PDB does enforce. An eviction is allowed only if at least 5 *healthy* Pods remain (`configure-pdb.md:131-132`). `kubectl drain` retries rejected evictions until it succeeds or times out (`disruptions.md:111-116`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:62-65`).
- **Rolling update:** Pods taken down by a rollout count against the budget, but Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With `maxUnavailable: 2` the old ReplicaSet can scale down right away, so only 4 of 6 Pods are guaranteed available (`concepts/workloads/controllers/deployment.md:1191-1199`).

**Recommended settings:** `maxUnavailable: 0` with `maxSurge: 1` (or more). This is allowed because the two fields cannot *both* be 0 (`deployment.md:1194, 1203-1206`). Treat the PDB's 5 as a limit on drains, not a floor. With `minAvailable: 5` and 6 replicas, only one eviction can happen at a time. If the replica count ever reaches 5, drains stall (`configure-pdb.md:157-161`). Consider setting `unhealthyPodEvictionPolicy: AlwaysAllow` so drains are not blocked by Pods that are misbehaving (`disruptions.md:138-141`).

## 2. Spreading replicas across zones
Use `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1` and a `labelSelector` that matches the app. Add `matchLabelKeys: [pod-template-hash]` so each revision is counted separately during a rollout (`concepts/scheduling-eviction/topology-spread-constraints.md:117-160`).
- **`maxSkew` with `DoNotSchedule`:** the largest allowed difference between a zone's count and the global minimum (`:82-91`).
- **`DoNotSchedule` vs `ScheduleAnyway`:** `DoNotSchedule` is the default and refuses to place a Pod that would break the constraint. `ScheduleAnyway` places it anyway and only prefers the nodes that reduce skew (`:124-126`).
- **When a zone is lost:** the scheduler learns which zones exist only from the nodes that currently exist. A zone with zero nodes is simply not considered (`:614-619`). Nothing keeps the spread balanced after Pods are removed (`:607-608`).

**Trade-off:** `DoNotSchedule` with `minDomains: 3` gives a stricter spread but can leave Pods Pending during a zone outage (`:107-115`). `ScheduleAnyway` keeps capacity but accepts a worse spread. How Pods actually behave during a zone outage is not established by the docs and needs testing.

## 3. Probes for slow startup
- **startupProbe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time. The example is 30 × 10 s = 300 s. If the probe never succeeds, the container is killed (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **When the other probes begin:** all other probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:492-497`).
- **When traffic stops:** when the readiness probe fails, the Pod's IP is removed from the endpoints of every matching Service (`pod-lifecycle.md:485-490`). Readiness keeps running for the whole life of the container (`probes task:360-362`).
- **When the container restarts:** when the liveness probe fails, the kubelet kills the container and the restart policy applies (`pod-lifecycle.md:479-483`).
- **Recommendation:** point the liveness probe at the app's own health only. Put the database dependency in the readiness probe only, so a database outage removes Pods from traffic instead of restarting them all (`pod-lifecycle.md:524-528`).

## 4. Termination order and the 30-second limit
The sequence is:
1. The Pod is marked Terminating.
2. The `preStop` hook runs.
3. SIGTERM is sent, reaching containers in an arbitrary order.
4. When the grace period ends, SIGKILL is sent (`pod-lifecycle.md:572-577, 584-610, 636-639`).

Key points:
- The grace-period clock starts **before** `preStop` runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1701`). If `preStop` overruns, only a one-time 2-second extension is granted (`pod-lifecycle.md:596-601`).
- At the same moment, the terminating endpoint becomes `ready: false`, with `serving` still available for connection draining (`pod-lifecycle.md:612-632`).
- Evictions honour `terminationGracePeriodSeconds` (`disruptions.md:143-145`).

**Is 30 seconds enough?** It is only the default (`pod-lifecycle.md:594`), not a guarantee that requests finish. Long requests need a grace period of at least the longest request plus the `preStop` time, and that has to be measured.

## 5. Requests, limits, throttling and OOM
- **CPU limits** are enforced by throttling. **Memory limits** are enforced reactively by OOM kills, which can happen after memory use goes over the limit (`concepts/configuration/manage-resources-containers.md:43-53`).
- If only a limit is set, the request is copied from the limit (`:63-66`).
- **HPA impact:** if any container lacks a CPU request, utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`).
- **Recommendation:** set CPU requests on every container, including sidecars. Set memory limits based on real profiling. Setting a CPU limit is a choice, not a requirement, and it makes slow startup slower through throttling.

## 6. HPA behavior
- Pods with missing metrics are set aside. They are then counted as 100% of target on scale-down and 0% on scale-up (`horizontal-pod-autoscale.md:160-161, 183-186`).
- Not-ready Pods, or Pods whose metrics were collected before they became ready, are set aside when scaling on CPU and counted as 0%. This uses `--horizontal-pod-autoscaler-initial-readiness-delay` (30 s) and `--horizontal-pod-autoscaler-cpu-initialization-period` (5 min) (`:163-191`).
- No action is taken if the ratio is within the 0.1 tolerance, or if the recomputed ratio reverses direction (`:145-147, 193-197`).
- The default downscale stabilization window is 5 minutes and uses the highest recommendation seen in that window (`:213-218`).
- **Why scaling can differ from the raw ratio:** all of the above apply, and the reported utilization is the unadjusted figure (`:199-202`).
- **Prerequisite:** Metrics Server has to be deployed separately (`:113-118`).
- **Setting:** keep HPA `minReplicas` at 6 or more, so the PDB from Q1 does not freeze drains.

## 7. Least-privilege networking
- **Prerequisite:** the CNI must implement NetworkPolicy, otherwise policies "will have no effect" (`concepts/services-networking/network-policies.md:47-49`; `concepts/security/multi-tenancy.md:233`). Without any policy, all traffic is allowed (`network-policies.md:210-212`).
- **Isolation:** ingress and egress are isolated independently. A Pod becomes isolated in a direction as soon as any policy selecting it lists that direction in `policyTypes`. Policies are additive (a union), and reply traffic is allowed implicitly (`:53-77`).
- **Both ends:** a connection needs the source's egress **and** the destination's ingress to allow it (`:79-81`).
- **Plan:**
  1. Apply a namespace default-deny for both ingress and egress (`:254-262`).
  2. Allow ingress to the API only from the traffic sources.
  3. Allow egress from the API to the database, with matching ingress on the database side.
  4. Allow egress to cluster DNS (the kube-dns Service listens on 53/UDP and 53/TCP, per `tasks/administer-cluster/dns-debugging-resolution.md:168`).
- **Not guaranteed:** the docs I found have no ready-made DNS allow example, so DNS has to be tested. Traffic to and from the node is always allowed (`network-policies.md:35-36`), and the source IP a policy sees after load balancing depends on the setup (`:201-206`).

## 8. Secrets
Base64 is not protection. The docs describe base64 as "obscured but not secret" (`concepts/configuration/secret.md:306`). By default Secrets are stored unencrypted in etcd (`secret.md:35-37`; `tasks/administer-cluster/encrypt-data.md:55-56`).

Required steps:
- Enable encryption at rest with a provider other than `identity` listed first, because `identity` gives no confidentiality (`encrypt-data.md:58-66`).
- Apply least-privilege RBAC and limit Secret access to specific containers (`secret.md:42-48`). `list` and `watch` reveal Secret contents just as `get` does (`concepts/security/rbac-good-practices.md:95-98`).
- Treat Pod-creation rights as Secret access. Anyone who can create a Pod, or a Deployment, in the namespace can read its Secrets (`secret.md:38-40`) and can use any ServiceAccount there (`rbac-good-practices.md:100-108`).
- Remove plaintext Secrets from Git. An external store is a documented option (`secret.md:48`).

## 9. StorageClass reclaim policy
- Dynamically provisioned PVs take the class's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-132`).
- **Changing the class does not change existing PVs:** to change an existing PV, you have to patch the PV itself (`concepts/storage/persistent-volumes.md:205-210`). The docs I found do not explicitly state what happens when the class itself is edited, so verify that before relying on it.
- **`Retain`:** when the PVC is deleted, the PV becomes Released and the data stays until someone cleans it up manually (`persistent-volumes.md:185-199`).
- **`Delete`:** removes both the PV and the underlying storage asset (`:201-205`). Deleting a PVC can therefore destroy data (`tutorials/stateful-application/cassandra.md:245`).
- **StatefulSet deletion or scale-down:** by default this does *not* delete volumes (`concepts/workloads/controllers/statefulset.md:52-54`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`, default `Retain`) controls PVC deletion for these events only, and requires the `StatefulSetAutoDeletePVC` feature gate (`statefulset.md:387-423`).
- **Recommendation:** use `Retain` for database volumes.

## 10. Prioritized rollout and validation checklist
1. Enable encryption at rest, tighten RBAC (including who can create Pods), and remove Secrets from Git (Q8).
2. Set CPU requests, confirm Metrics Server is running, and set HPA `minReplicas ≥ 6` (Q5–6).
3. Configure startup, readiness and liveness probes (Q3).
4. Set rollout to `maxUnavailable: 0` / `maxSurge: 1`, keep PDB `minAvailable: 5`, and set `AlwaysAllow` (Q1).
5. Add the zone topology spread constraint (Q2).
6. Add `preStop` and size the grace period from measured request durations (Q4).
7. Confirm CNI support, then roll out default-deny plus allow rules, including DNS (Q7).
8. Set the database StorageClass to `Retain` and patch existing PVs (Q9).
9. Run game days: drain a node, roll out during load, take a zone offline, restart the database.

**Limits the docs do not guarantee, which need cluster or application validation:**
- Real startup and request durations, and whether the chosen grace period drains them.
- Availability during node or zone failure, since the PDB does not cover involuntary loss.
- Whether our CNI enforces NetworkPolicy, and whether DNS and database traffic work under default-deny.
- Whether node autoscaling knows about zones that have scaled to zero nodes (`topology-spread-constraints.md:614-623`).
- The behavior of our storage provisioner and the database's own durability.