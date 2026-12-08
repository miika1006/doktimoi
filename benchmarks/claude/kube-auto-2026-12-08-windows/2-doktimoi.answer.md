# Decision memo: Kubernetes v1.32 review of the production API design

**Decision: do not approve the design as proposed.** The documents do not support three of its claims: that `minAvailable: 5` together with `maxUnavailable: 2` keeps five replicas available, that 30 seconds is enough to drain long requests, and that base64-encoded Secrets in Git are protected. All paths below are relative to `docs/`.

Each point carries one of four labels: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these documents.

---

### 1. Does the PDB keep five replicas available?

**No, in none of the three cases.**

- **Node failure.** This is an involuntary disruption (`concepts/workloads/pods/disruptions.md:21-35`). [G] PDBs cannot prevent involuntary disruptions, although those disruptions still count against the budget (`disruptions.md:130-131`). A PDB "does not truly guarantee" its minimum, and a node can fail while the workload is already at that minimum (`tasks/run-application/configure-pdb.md:148-156`).
- **Node drain.** This is voluntary (`disruptions.md:47-49`). [G] `kubectl drain` goes through the Eviction API and retries rejected evictions until a timeout (`disruptions.md:106-116`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time (same arithmetic as `disruptions.md:117-121`). [P] Draining a whole zone also needs spare capacity so evicted Pods can reschedule (`tutorials/stateful-application/zookeeper.md:1150-1153`). [C] The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy so misbehaving Pods do not block a drain (`disruptions.md:138-141`).
- **Rolling update.** [G] Deployments "are not limited by PDBs when doing rolling upgrades", even though their Pods count against the budget (`disruptions.md:133-137`). `maxUnavailable: 2` lets availability drop to 4 (`concepts/workloads/controllers/deployment.md:1189-1199`).

**Recommendation [C]:** set `maxUnavailable: 0` and `maxSurge: 1`. maxUnavailable may be 0 only when maxSurge is not 0 (`deployment.md:1201-1212`). Express the PDB as `maxUnavailable: 1`, which follows replica-count changes automatically (`configure-pdb.md:174-176`). Do not set the PDB equal to the replica count, or drains will never complete (`configure-pdb.md:158-162`). Add `minReadySeconds` so a new Pod counts as available only after it has stayed ready for a while (`deployment.md:859-866`). [N] Surged Pods also need cluster capacity, and terminating Pods keep using resources until their grace period ends (`deployment.md:327-332`).

### 2. Spreading replicas across zones

[C] Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1` (`concepts/scheduling-eviction/topology-spread-constraints.md:76-93, 95-126`).

- **maxSkew** is the largest allowed difference between a zone's matching-Pod count and the global minimum.
- **DoNotSchedule** (the default) leaves a Pod Pending rather than break the skew limit. **ScheduleAnyway** places the Pod anyway and treats low skew only as a preference, weighed against other scoring (`topology-spread-constraints.md:335-354`).
- **When a zone is down** [G], DoNotSchedule never makes the imbalance worse, but it can leave Pods Pending (`reference/kubernetes-api/workload-resources/pod-v1.md:209-263`).
- `minDomains` (only with DoNotSchedule) treats the global minimum as 0 when fewer eligible zones exist than required. That blocks placement rather than packing Pods into the surviving zones (`topology-spread-constraints.md:95-115`).

Known limitations:
- Scaling down can leave replicas unbalanced (`topology-spread-constraints.md:605-610`).
- The scheduler only knows about zones that currently have nodes (`topology-spread-constraints.md:613-623`).

**Recommendation:** DoNotSchedule with `maxSkew: 1`. Remember that losing a zone removes about two replicas, which exceeds the PDB.

### 3. Probes for slow startup

[C] Add a `startupProbe` on the same endpoint as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup time. For example, 30 × 10 s gives 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`; `concepts/workloads/pods/pod-lifecycle.md:544-557`).

[G] Behaviour of each probe (`pod-lifecycle.md:474-500`; `configure-liveness-readiness-startup-probes.md:398-402`):
- **Startup:** while it runs, the other probes are disabled. If it fails, the kubelet kills the container. Readiness and liveness delays start only after it succeeds.
- **Readiness:** when it fails, the Pod's IP is removed from the Service endpoints. This is when traffic stops.
- **Liveness:** when it fails, the container is restarted.

Make readiness reflect whether the Pod can actually serve, including database reachability. [N] Whether readiness should depend on the database is an application decision the docs do not settle.

### 4. Termination order

[G] When a Pod is deleted, the order is:
1. The grace-period clock starts **before** the preStop hook runs (`pod-v1.md:1701-1703`).
2. The preStop hook runs. If it is still running when the grace period expires, the kubelet grants a one-off 2-second extension (`pod-lifecycle.md:584-601`).
3. SIGTERM is sent, or the image's STOPSIGNAL (`pod-lifecycle.md:572-578`).
4. SIGKILL is sent once the grace period expires (`pod-lifecycle.md:636-645`).

In parallel, endpoints for terminating Pods are marked `ready=false` but are not removed immediately. A `serving` condition reports readiness during termination (`pod-lifecycle.md:612-631`; `concepts/services-networking/endpoint-slices.md:86-117`).

**30 seconds is not guaranteed to finish requests.** It is only the default (`pod-lifecycle.md:595`), and preStop time is taken out of the same budget. [C] Set `terminationGracePeriodSeconds` above preStop time plus the longest request, and make the application stop accepting new work on SIGTERM. [N] Whether load balancers stop routing in time is not established.

### 5. Resources

[G] How requests and limits behave (`concepts/configuration/manage-resources-containers.md:27-67`):
- A container may use more than its request when the node has spare capacity.
- A CPU limit is enforced by throttling.
- A memory limit is enforced reactively: the kernel may OOM-kill the container under memory pressure.
- If a limit is set without a request, the request defaults to the limit.

[G] HPA utilization is measured as a percentage of the request. If any container lacks a CPU request, utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-103, 255-281`).

[C] Set CPU and memory requests on every container, and a memory limit. [N] Whether a CPU limit is worthwhile depends on how much throttling the long requests can tolerate. Measure it.

### 6. HPA behaviour

[G] How the HPA treats incomplete data (`horizontal-pod-autoscale.md:129-202`):
- The base formula is `ceil(current × ratio)`, with a default tolerance of 0.1.
- Pods with missing metrics are set aside, then counted as using 100% of the target when scaling down and 0% when scaling up.
- Not-yet-ready Pods are assumed to use 0% when scaling up. The default initial-readiness delay is 30 s and the CPU-initialization period is 5 min.
- If the recalculated ratio reverses direction or falls within tolerance, the HPA does not scale.
- The status still shows the raw utilization.

If a metric cannot be fetched and the other metrics suggest scaling down, the HPA skips scaling (`horizontal-pod-autoscale.md:204-211`). The default scale-down stabilization window is 300 s and acts as a rolling maximum (`horizontal-pod-autoscale.md:433-486`). [P] Metrics Server must be running (`horizontal-pod-autoscale.md:114-118`). [C] Remove `spec.replicas` from the manifest (`horizontal-pod-autoscale.md:562-571`). Slow startup combined with the 0% assumption means scale-ups will lag.

### 7. Least-privilege networking

[G] How NetworkPolicy isolation works (`concepts/services-networking/network-policies.md:51-81`):
- Pods are non-isolated by default in both directions.
- Any policy that selects a Pod for a direction isolates it in that direction.
- Allowed connections are the union of all applicable policies, and reply traffic is allowed implicitly.
- **Both** the source's egress policy and the destination's ingress policy must allow a connection.

[C] Add a namespace default-deny for ingress and egress (`network-policies.md:254-262`). Then allow:
- ingress to the API only from the ingress controller or clients;
- egress from the API to the database port;
- ingress on the database side from the API.

DNS runs as Service `kube-dns` on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:158-172`). Namespaces are selected by label (`network-policies.md:309-345`). *Inference:* default-deny egress will break name resolution unless DNS egress is allowed explicitly. These docs show no policy example for it.

[P] Policies have no effect unless the network plugin supports them (`network-policies.md:93-96`). Only TCP, UDP and SCTP are guaranteed; `ipBlock` behaviour around NAT is undefined (`network-policies.md:264-279, 196-203`).

### 8. Secrets

**base64 is not protection.** It is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). [G] By default Secrets are stored unencrypted in etcd. Anyone who can create a Pod or Deployment in the namespace can read every Secret there (`secret.md:35-53`).

[C/P] Enable encryption at rest with `--encryption-provider-config`. A first provider of `identity` gives no confidentiality (`tasks/administer-cluster/encrypt-data.md:53-73`).

[C] Grant least-privilege RBAC. `get`, `list` and `watch` all reveal Secret contents (`reference/access-authn-authz/authorization.md:93-97`; `concepts/security/rbac-good-practices.md:93-98`). The right to create workloads implicitly grants access to Secrets and to any ServiceAccount in the namespace (`rbac-good-practices.md:100-120`).

Remove Secrets from Git. [N] The docs list external secret stores as an option (`secret.md:48`) but do not describe a Git workflow.

### 9. Storage reclaim policy

[G] Dynamically provisioned PVs inherit the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`).
- **Delete** removes the PV object and the backing storage asset.
- **Retain** leaves the PV "released" for manual cleanup, and the storage asset survives deletion of the PV (`concepts/storage/persistent-volumes.md:178-210`).

Changing the StorageClass afterwards: the docs say that otherwise "the PV must be edited or patched after it is created" (`persistent-volumes.md:205-210`), and manually created PVs keep the policy they were given (`storage-classes.md:134-135`). *Inference:* existing PVs keep their current policy, so patch them one by one.

Deleting a PVC triggers the PV's reclaim policy. That is a different event from deleting or scaling a StatefulSet:
- Deleting or scaling down a StatefulSet does **not** delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`).
- `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`) defaults to `Retain`, and applies only to deletion and scale-down, not node failure (`statefulset.md:387-421`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-142`).

[C] Use `Retain` for database volumes.

### 10. Prioritized rollout and validation checklist

1. Remove Secrets from Git. Enable and verify encryption at rest. Tighten RBAC for both Secret read access and workload creation (§8).
2. Set `Retain` on the database StorageClass **and** patch existing PVs (§9).
3. Set CPU and memory requests and a memory limit. Confirm Metrics Server is running (§5, §6).
4. Add startup, readiness and liveness probes (§3).
5. Use rolling update `maxUnavailable: 0`, `maxSurge: 1` and `minReadySeconds`, plus PDB `maxUnavailable: 1` with `AlwaysAllow` (§1).
6. Add zone topology spread with DoNotSchedule and `maxSkew: 1` (§2).
7. Raise the grace period, add a preStop hook and handle SIGTERM (§4).
8. Apply default-deny NetworkPolicies, then add allows for clients, the database and DNS. Confirm CNI support first (§7).
9. Rehearse a node drain, a zone loss, a rollout and an HPA scale-up in staging.

**Limits that need application or cluster validation (not guaranteed by these documents):**
- Five-replica availability during node or zone failure. PDBs cannot prevent it (`disruptions.md:130-131`).
- Spare capacity for surge Pods and rescheduled Pods (`zookeeper.md:1150-1153`).
- How long the longest request actually takes, and whether load balancers stop routing in time (§4).
- Whether the CNI enforces NetworkPolicy, and how it handles NAT and `ipBlock` (§7).
- The actual startup-time distribution, and HPA lag during slow startup (§3, §6).
- Database failover behaviour, which none of these documents cover.