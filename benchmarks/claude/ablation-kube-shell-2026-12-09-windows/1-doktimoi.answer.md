# Decision memo: production review of the six-replica API Deployment (Kubernetes v1.32 docs)

**Decision:** Do not approve the design as proposed. Five items conflict with the documentation:

- The rollout setting (`maxUnavailable: 2`) can take the API below the five replicas the PDB is meant to protect.
- The 30-second grace period is not shown to be long enough for long requests.
- Networking is open in every direction.
- Secrets in Git are only base64-encoded.
- Dynamically provisioned volumes default to `Delete`.

Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs. All paths are relative to `docs/`.

---

### 1. PDB `minAvailable: 5`: what it protects in three cases

- **Node failure. Not protected.** Hardware failure, a kernel panic, a VM deletion or a network partition is an involuntary disruption (`concepts/workloads/pods/disruptions.md:21-65`). The docs say "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:100-131`). A budget "does not truly guarantee" the minimum. If a node fails while the set is already at the minimum, availability drops below it (`tasks/run-application/configure-pdb.md:148-176`). **[G: no protection]**
- **Node drain. Protected.** `kubectl drain` goes through the Eviction API, and evictions are refused while they would breach the budget (`disruptions.md:100-131`). An eviction is allowed only if at least `minAvailable` Pods stay available (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:57-79`). With six replicas, only one Pod can be evicted at a time. Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:21-65`). **[G, but only for evictions]**
  - **Interaction with HPA:** if the HPA scales the API down to 5, then `minAvailable: 5` allows zero evictions and the drain never completes (`configure-pdb.md:148-176`).
- **Rolling update. Not protected.** Pods removed by a rollout count against the budget, but "workload resources (such as Deployment…) are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-145`). `maxUnavailable: 2` lets available Pods drop to 6 − 2 = 4 (`concepts/workloads/controllers/deployment.md:1189-1199`). **[G: conflict]**

**Recommendation [C]:**

- Rollout: `strategy.rollingUpdate.maxUnavailable: 0, maxSurge: 1`. `maxSurge` cannot be 0 when `maxUnavailable` is 0 (`deployment.md:1201-1310`).
- PDB: use `maxUnavailable: 1` instead of `minAvailable: 5`. The docs recommend it because it follows replica changes (`configure-pdb.md:148-176`).
- Set `unhealthyPodEvictionPolicy: AlwaysAllow` so a drain can evict misbehaving Pods instead of waiting for them to become healthy (`disruptions.md:133-145`).

### 2. Spreading replicas across zones

- **`topologyKey`** names the node label that defines a domain. Nodes without that label are skipped (`concepts/scheduling-eviction/topology-spread-constraints.md:262-333`), and Pods on skipped nodes do not count toward the skew (`topology-spread-constraints.md:474-499`).
- **`maxSkew`** is the largest allowed difference in Pod count between domains (`topology-spread-constraints.md:335-354`).
- **`DoNotSchedule`** (the default) leaves a Pod Pending if the constraint can't be met. **`ScheduleAnyway`** schedules the Pod anyway and only prefers domains with fewer Pods. That preference is weighed together with the scheduler's other priorities (`reference/kubernetes-api/workload-resources/pod-v1.md:209-263`; `topology-spread-constraints.md:335-354`).

**Recommendation [C]:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, `whenUnsatisfiable: DoNotSchedule` (2/2/2 across three zones). Add a second, softer constraint on `kubernetes.io/hostname` (`topology-spread-constraints.md:356-388`).

**When a zone is unavailable:**

- The scheduler learns about zones only from existing nodes. A zone with zero nodes is not considered (`topology-spread-constraints.md:605-623`).
- With `DoNotSchedule`, replacement Pods may stay Pending.
- Constraints are not re-enforced when Pods are removed, so a scale-down can leave the spread imbalanced (`topology-spread-constraints.md:605-623`). **[N: no automatic rebalancing]**

### 3. Probes for slow startup

- **`startupProbe`:** while it is running, all other probes are disabled. If it fails, the kubelet kills the container and the restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:474-500`; `pod-v1.md:1014-1028`).
  - Size `failureThreshold × periodSeconds` to cover the worst-case startup. For example, 30 × 10 gives 300 s, and the container is killed after 300 s if it never succeeds (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **`readinessProbe`:** when it fails, the Pod's IP is removed from the endpoints of matching Services, so traffic stops. There is no restart (`pod-lifecycle.md:474-500`).
- **`livenessProbe`:** when it fails, the container is killed and restarted (`pod-lifecycle.md:474-500`). Once the startup probe has succeeded, liveness takes over (`configure-liveness-readiness-startup-probes.md:311-347`).
- **[N]:** The docs don't say whether the readiness check should depend on the database. That is an application decision.

### 4. Termination order

1. The Pod is marked Terminating with its grace period.
2. The kubelet runs `preStop`. The default grace period is 30 s. If `preStop` is still running when the period expires, the kubelet grants one extra 2 s (`pod-lifecycle.md:584-610`).
3. TERM goes to PID 1 in each container, in arbitrary order (`pod-lifecycle.md:584-610`).
4. At the same time, the control plane updates the EndpointSlices. Terminating endpoints stay listed with `ready=false`, and `serving` shows actual readiness for traffic draining (`pod-lifecycle.md:610-634`; `concepts/services-networking/endpoint-slices.md:86-124`).
5. When the period expires, SIGKILL is sent to any process still running (`pod-lifecycle.md:636-645`).

**Is 30 s enough? Not guaranteed.** The `preStop` hook and the shutdown share the same clock. The docs say that if `preStop` needs longer, "you must modify `terminationGracePeriodSeconds`" (`pod-lifecycle.md:584-610`). **[C, N]:** Set the grace period to the measured longest request plus drain time.

### 5. Resources

- **CPU limits** are enforced by throttling. **Memory limits** are enforced reactively by OOM kills (`concepts/configuration/manage-resources-containers.md:27-67`).
- If only a limit is set, the request defaults to the limit (`manage-resources-containers.md:27-67`).
- CPU limits "can have unintended effects on auto-scaling". A memory limit higher than the request can expose the node to OOM (`concepts/security/security-checklist.md:138-152`).
- **Missing CPU requests:** HPA computes utilization against requests. If any container lacks the request, utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-121`). **[P]** Every container needs a CPU request.
- **[P]** The metrics API is usually provided by Metrics Server, which must be deployed separately (`horizontal-pod-autoscale.md:89-121`).

### 6. HPA behaviour

- **Missing metrics:** the average is recomputed conservatively. Those Pods are treated as using 100% of target on a scale-down and 0% on a scale-up (`horizontal-pod-autoscale.md:167-202`).
- **Not-yet-ready Pods:** on a scale-up they are treated as using 0%. Two windows decide what counts as "not yet ready": the initial-readiness delay (default 30 s) and the CPU initialization period (default 5 min) (`horizontal-pod-autoscale.md:167-202`).
- **Why scaling can differ from the raw ratio:**
  - If the recalculated ratio reverses direction or falls within tolerance, the HPA does nothing.
  - The status reports the original utilization, not the adjusted one (`horizontal-pod-autoscale.md:167-202`).
- **Default scale-down stabilization:** 300 s. Scale-up has no window and is limited to the larger of 100% or 4 Pods per 15 s (`horizontal-pod-autoscale.md:455-486`).
- Slow startup lengthens the time new Pods spend not-yet-ready, which further dampens scale-up. **[inference]**

### 7. Network least privilege

- **[P]** The CNI plugin must implement NetworkPolicy. Without one, creating a NetworkPolicy has no effect (`concepts/services-networking/network-policies.md:45-81`).
- **Isolation:** Pods are non-isolated by default. A policy that selects a Pod and lists `Ingress` or `Egress` isolates it in that direction (`network-policies.md:45-81`).
- **Additive:** allowed traffic is the union of all applicable policies. Reply traffic is allowed implicitly (`network-policies.md:45-81`).
- **Both ends:** a connection needs the source's egress and the destination's ingress to allow it (`network-policies.md:45-81`).
- **Plan [C]:**
  1. Apply default-deny for all ingress and egress (`network-policies.md:254-262`).
  2. Allow ingress only from the Service's clients on the API port.
  3. Allow egress to the database's port (`network-policies.md:120-140`). The database namespace also needs a matching ingress allow.
  4. Restrict access to the cloud metadata API (`tasks/administer-cluster/securing-a-cluster.md:165-174`).
- **DNS:** `network-policies.md` never mentions DNS. Cluster DNS runs as the `kube-dns` Service on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:158-181`). Allowing egress to it is an inference **[N]**.
- Only TCP, UDP and SCTP behaviour is guaranteed. ICMP behaviour is undefined (`network-policies.md:264-279`).

### 8. Secrets

- **Base64 is not enough.** Base64 data is "obscured but not secret" (`concepts/configuration/secret.md:240-307`).
- Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them (`secret.md:1-53`).
- **Required steps [C/P]:**
  - Encryption at rest. The `identity` provider stores plain text (`tasks/administer-cluster/encrypt-data.md:80-143`; `reference/config-api/apiserver-config.v1.md:69-131`).
  - Least-privilege RBAC. Restrict access to specific containers. Consider an external secret store (`secret.md:1-53`).
  - `get`, `list` and `watch` on Secrets all reveal their contents (`concepts/security/rbac-good-practices.md:93-98`).
- **Why Pod creation matters:** anyone who can create a Pod, or a Deployment, can read any Secret in that namespace. They can also act as any ServiceAccount there (`secret.md:1-53`; `rbac-good-practices.md:100-116`).
- **[N]:** The docs don't address keeping base64 Secrets in Git. Treat those manifests as plaintext credentials.

### 9. Storage reclaim

- A dynamically provisioned PV takes the StorageClass's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`; `reference/kubernetes-api/config-and-storage-resources/persistent-volume-v1.md:83-120`).
- **Changing the StorageClass policy:** the docs say a dynamic PV gets the policy "of their StorageClass"; otherwise "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`).
  - That implies a change to the StorageClass does not reach PVs that already exist **[inference]**. You must patch each PV.
  - The linked task page is not in this corpus **[N]**.
- **`Retain`:** after the PVC is deleted, the PV is "Released" and the data stays. Reclamation is manual (`persistent-volumes.md:185-210`).
- **`Delete`:** removes both the PV object and the external storage asset (`persistent-volumes.md:201-210`).
- **PVC deletion vs StatefulSet deletion or scaling:**
  - A PVC in active use is protected until no Pod uses it (`persistent-volumes.md:123-176`).
  - By default, deleting or scaling down a StatefulSet does not delete its PVCs (`tutorials/stateful-application/cassandra.md:239-263`).
  - `persistentVolumeClaimRetentionPolicy.whenDeleted` and `whenScaled` default to `Retain`. **[P]** They require the `StatefulSetAutoDeletePVC` feature gate (`concepts/workloads/controllers/statefulset.md:387-436`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-157`).
  - Deleting PVCs themselves may delete the volume, depending on the reclaim policy (`cassandra.md:239-263`).

**Recommendation [C]:** use `Retain` for the database's StorageClass, and patch any PVs that already exist.

### 10. Prioritized rollout and validation checklist

1. **Secrets:** remove base64 Secrets from Git and rotate them. Enable encryption at rest, scope RBAC (including Pod-creation rights), and enforce Pod Security (§8).
2. **Storage:** set the database StorageClass to `Retain` and check every existing PV's policy (§9).
3. **Rollout and PDB:** `maxUnavailable: 0` / `maxSurge: 1`, PDB `maxUnavailable: 1`, `AlwaysAllow` unhealthy-Pod eviction. Test a drain while the HPA is at its minimum (§1).
4. **Probes:** add startup, readiness and liveness probes sized from measured startup time (§3).
5. **Termination:** add a `preStop` hook and a grace period above the longest request. Test under load that no requests are cut off (§4).
6. **Resources:** set CPU requests on every container and memory request equal to limit. Measure CPU throttling. Deploy Metrics Server (§5–6).
7. **Zone spread:** DoNotSchedule zone spread with `maxSkew: 1`. Run a zone-loss drill (§2).
8. **Network:** confirm CNI NetworkPolicy support, apply default-deny, then add the allow rules for clients, the database and DNS. Test both ends of each connection (§7).

**Limits that still need application or cluster validation:**

- **Involuntary loss:** losing a node or zone can take the API below five replicas, and no PDB prevents it (§1).
- **Request completion:** whether the grace period actually lets requests finish, and whether clients honour `serving`/`ready`, depend on the application and load balancer (§4).
- **DNS egress:** the exact DNS rule and the CNI's enforcement, including `endPort`, depend on the plugin (`network-policies.md:281-307`).
- **Zone recovery:** spread constraints don't recover by themselves after a zone loss or scale-down. That depends on the node autoscaler (§2).
- **Database:** consistency during failover and its connection limits are not covered by these documents at all.