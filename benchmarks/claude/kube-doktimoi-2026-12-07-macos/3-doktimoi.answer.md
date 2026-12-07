# Decision memo: production readiness review of the six-replica API (Kubernetes v1.32 docs only)

**Verdict: do not approve as proposed.** Four parts conflict with each other or rest on wrong assumptions: the PDB and rollout settings, the 30-second grace period for long requests, Secrets stored in Git, and networking that allows everything. All paths below are relative to `docs/`. Each point is labeled **Guarantee** (documented behavior), **Config** (a setting we choose), **Prereq** (something that must exist first), **Not established** (the docs don't settle it) or **Inference** (my reasoning, not quoted from the docs).

### 1. Does the PDB keep five replicas available?
- **Node failure: no.** Node failure is an involuntary disruption (`concepts/workloads/pods/disruptions.md:21-65`). PDBs cannot prevent involuntary disruptions, though those disruptions still count against the budget (`disruptions.md:92-131`). The docs say plainly that a budget "does not truly guarantee" availability (`tasks/run-application/configure-pdb.md:148-176`).
- **Node drain: yes, with a condition.** A drain goes through the Eviction API, which respects the PDB. With 6 intended replicas and minAvailable 5, evictions happen one at a time (`disruptions.md:92-131`). Two caveats: the default unhealthy-pod policy can stall a drain, and the docs recommend `AlwaysAllow` (`disruptions.md:133-145`; `reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:81-93`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:21-65`).
- **Rolling update: no.** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-145`). `maxUnavailable: 2` lets availability fall to 4 of 6 (`concepts/workloads/controllers/deployment.md:1189-1199`).
- **Recommendation (Config):** set `maxUnavailable: 0, maxSurge: 1`. Surge can't be 0 when maxUnavailable is 0, and the defaults are 25% (`deployment.md:1189-1199, 1201-1310`). Express the PDB as `maxUnavailable: 1`. The docs recommend that form because it adjusts when the replica count changes (`configure-pdb.md:148-176`). That matters here because HPA changes the replica count.

### 2. Zone spreading
Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`. With `DoNotSchedule`, maxSkew is the largest allowed difference from the global minimum. `ScheduleAnyway` only prefers placements that lower skew, so Pods are always schedulable (`concepts/scheduling-eviction/topology-spread-constraints.md:76-126, 350-354`). The scheduler won't make an imbalance worse (`reference/kubernetes-api/workload-resources/pod-v1.md:209-263`). If you set `minDomains: 3` with `DoNotSchedule` and fewer than 3 zones are eligible, the global minimum is treated as 0. Replacement Pods can then stay Pending (`topology-spread-constraints.md:95-126`; `pod-v1.md:209-263`).

**Not guaranteed:**
- Spread isn't maintained when Pods are removed.
- The scheduler only knows about zones that currently have nodes (`topology-spread-constraints.md:605-623`).

**Inference:** choose deliberately between `DoNotSchedule` (strict spread, risk of Pending Pods during a zone outage) and `ScheduleAnyway` (keeps capacity, gives up balance).

### 3. Probes
- **Startup probe:** set `failureThreshold × periodSeconds` to cover worst-case startup (example: 30×10 = 300s). If it never succeeds, the container is killed (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`). Liveness and readiness are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:474-500`; probes doc `:30-60`). Their `initialDelaySeconds` also starts counting only after that (probes doc `:398-429`).
- **When traffic stops:** when readiness fails, the Pod's IP is removed from Service endpoints. Readiness is `Failure` before the initial delay (`pod-lifecycle.md:474-500`), and a failed readiness check doesn't restart the container (probes doc `:398-429`).
- **When a container restarts:** after `failureThreshold` consecutive liveness or startup failures. Liveness checks should detect only unrecoverable failures, because a badly designed liveness probe can cascade failures under load (probes doc `:30-60, 398-429`).

### 4. Termination
1. The Pod is marked Terminating, and the grace-period countdown starts **before** preStop runs (`pod-v1.md:1688-1713`).
2. preStop runs. If it's still running when the grace period ends, the kubelet adds a one-time 2-second extension. SIGTERM goes to PID 1 of each container, in arbitrary order (`pod-lifecycle.md:580-660`).
3. At the same time, the control plane removes the Pod from Service endpoints. Terminating endpoints have `ready=false` and expose `serving` and `terminating` conditions (`pod-lifecycle.md:580-660`; `concepts/services-networking/endpoint-slices.md:86-124`).
4. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:580-660`). The default is 30s, and the field says to set it "longer than the expected cleanup time" (`pod-v1.md:269-295`).

**Is 30 seconds enough? Not guaranteed.** preStop time counts against the same 30 seconds. Size the grace period from measured worst-case request duration plus preStop time (Inference).

### 5. Resources
- **CPU limit:** enforced by throttling (`concepts/configuration/manage-resources-containers.md:27-67`).
- **Memory limit:** enforced reactively by OOM kills, so a container can go over its limit before being killed (`manage-resources-containers.md:27-67`).
- **Side effects:** CPU limits can interfere with autoscaling, and a memory limit higher than the request can expose the whole node to OOM (`concepts/security/security-checklist.md:138-152`).
- **Missing CPU requests break the HPA:** HPA utilization is a percentage of the request. If any container lacks the request, utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-121`).
- **Prereq:** the HPA needs Metrics Server or an equivalent metrics source (`horizontal-pod-autoscale.md:89-121`).

### 6. HPA behavior
- **Missing metrics:** these Pods are assumed to use 100% of the target when scaling down and 0% when scaling up.
- **Not-yet-ready Pods:** they're treated as 0% when scaling up. "Not yet ready" uses a 30s readiness delay and a 5-minute CPU initialization period.
- **Effect:** if this adjustment reverses the scaling direction or lands within tolerance, the HPA does nothing. The status still reports the raw average (`horizontal-pod-autoscale.md:167-202`).
- **Defaults:** scale-down stabilization is 300s. Scale-up has no stabilization window and can add 100% of current replicas or 4 Pods every 15s (`horizontal-pod-autoscale.md:455-486`).

So actual scaling can differ from the raw ratio, and slow startup dampens scale-up.

### 7. Network policy
- **Prereq:** a network plugin that implements NetworkPolicy. Without one, policies have no effect (`concepts/services-networking/network-policies.md:45-81`; `concepts/security/multi-tenancy.md:208-234`).
- **Isolation:** a Pod becomes isolated in a direction once any policy that selects it lists that direction in `policyTypes`.
- **Additive:** allow lists combine as a union, and order doesn't matter.
- **Both ends:** the source's egress and the destination's ingress must both allow a connection (`network-policies.md:51-81`).
- **Plan:** apply a namespace default-deny for both ingress and egress (`network-policies.md:214-262`). Then allow the Service's clients into the API, API egress to the database, and DNS. The docs recommend a DNS allow rule alongside default deny (`multi-tenancy.md:208-234`).
- **Not established:**
  - Policies are enforced only eventually, so new Pods may start unprotected or without connectivity (`network-policies.md:347-436`).
  - There are no explicit deny rules, no logging, and no way to block traffic from the Pod's own node (`network-policies.md:438-462`).

### 8. Secrets
Base64 is not protection. Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and anyone who can create Pods or Deployments in the namespace can read every Secret there. The docs list the minimum steps: encryption at rest, least-privilege RBAC, limiting Secret access to specific containers, and considering an external store (`concepts/configuration/secret.md:1-53`).

Creating workloads also grants indirect access to Secrets, PersistentVolumes and any ServiceAccount's permissions in the namespace (`concepts/security/rbac-good-practices.md:100-120`). Encryption at rest covers only data stored through the API, not mounted volumes (`tasks/administer-cluster/encrypt-data.md:1-32`; `tasks/administer-cluster/securing-a-cluster.md:251-265`).

Committing base64 Secrets to Git puts them outside every one of those controls. **Not established:** these docs don't describe a specific way to keep secrets in Git safely.

### 9. Storage reclaim policy
A dynamically provisioned PV inherits the StorageClass `reclaimPolicy` when it's created. The default is `Delete` (`concepts/storage/storage-classes.md:126-135`; `reference/kubernetes-api/config-and-storage-resources/storage-class-v1.md:83-99`). After that, a PV that doesn't match expectations "must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`).

**Inference:** changing the StorageClass later doesn't change existing PVs. Patch each existing PV.

| Policy | What happens when the PVC is deleted |
|---|---|
| **Delete** | The PV and the backing storage asset are both removed (`persistent-volumes.md:201-210`). |
| **Retain** | The PV becomes "released" and keeps its data. Cleanup and deletion of the storage asset are manual (`persistent-volumes.md:178-199`). |

**StatefulSet deletion or scale-down is different from PVC deletion.** By default, deleting or scaling down a StatefulSet does not delete its volumes (`concepts/workloads/controllers/statefulset.md:47-64`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) changes this only for those two events, and the `StatefulSetAutoDeletePVC` feature gate is required (`statefulset.md:387-436`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-157`). PVCs in use are protected until no Pod uses them (`persistent-volumes.md:123-176`).

### 10. Prioritized rollout and validation checklist
1. **Secrets:** remove base64 Secrets from Git and rotate them. Enable encryption at rest and verify it. Restrict RBAC on Secrets and on Pod/workload creation (Q8).
2. **Storage:** set database PVs to `Retain` by patching existing PVs and the StorageClass. Confirm the StatefulSet retention policy and feature gate (Q9).
3. **Rollout:** `maxUnavailable: 0`, `maxSurge: 1`. PDB `maxUnavailable: 1` with `AlwaysAllow` (Q1).
4. **Probes and termination:** add a startup probe sized from measured startup time. Add a separate readiness probe and a conservative liveness probe. Add a preStop delay and a grace period of at least worst-case request time plus preStop (Q3, Q4).
5. **Resources and HPA:** set CPU and memory requests on every container. Set memory limit equal to request. Decide whether CPU limits are justified. Confirm Metrics Server is running (Q5, Q6).
6. **Spreading:** zone spread constraint with `maxSkew: 1`, and choose `whenUnsatisfiable` deliberately (Q2).
7. **Networking:** confirm the CNI enforces policies. Roll out default-deny, then the allows for clients, database and DNS. Test from both ends (Q7).

**Limits that still need application or cluster validation (not guaranteed by these docs):**
- **Availability during node or zone failure.** The PDB can't stop involuntary loss, so check that capacity with 4 replicas (one zone lost) can carry peak load (Q1, Q2).
- **Request completion inside the grace period.** This depends on the app handling SIGTERM correctly and on clients and load balancers honoring endpoint removal (Q4).
- **Startup duration and probe thresholds.** These must be measured; the docs only show an example (Q3).
- **Database connection behavior.** Pool limits during surge and HPA scale-up, and reconnects after network-policy changes, aren't covered by the docs (Q6, Q7).
- **Cluster facts.** Whether the CNI enforces NetworkPolicy, whether all zones have nodes, which providers back encryption at rest, and whether the CSI driver supports the chosen reclaim behavior must all be checked against the actual cluster.