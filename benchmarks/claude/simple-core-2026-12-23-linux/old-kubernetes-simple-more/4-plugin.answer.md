# Decision memo: API Deployment production readiness review (Kubernetes v1.32 docs)

**Verdict: not approved as proposed.** The PodDisruptionBudget (PDB) and the rollout settings work against each other. The termination and networking defaults are unsafe, and Secrets in Git are effectively plaintext. Paths are relative to `docs/`. Each claim is tagged: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs.

### 1. PDB minAvailable: 5 with six replicas
- **Node drain:** [G] The PDB only limits *voluntary* disruptions made through the Eviction API. `kubectl drain` retries evictions that are refused (`concepts/workloads/pods/disruptions.md:100-122`; worked example at `:201-210`). With 6 replicas and minAvailable 5, only one Pod can be evicted at a time. If any Pod is already unavailable, the drain stalls. [C] Consider the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:138-141`). Setting minAvailable equal to the replica count would block drains forever (`tasks/run-application/configure-pdb.md:157-162`).
- **Node or zone failure:** [G] "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:131-132`). Losing a zone that holds 2 Pods leaves 4, so the PDB guarantees nothing here.
- **Rolling update:** [G] Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With `maxUnavailable: 2` the Deployment may drop to 4 available Pods (`concepts/workloads/controllers/deployment.md:1189-1199`), which breaks the intent of minAvailable 5.
- **Recommendation:** [C] Use `maxUnavailable: 0, maxSurge: 1`. Both values are allowed as long as they are not both 0 (`deployment.md:1194, 1201-1209`). This keeps 6 available during a rollout. Alternatively use `maxUnavailable: 1`, which keeps the floor at 5.

### 2. Zone spreading
[C] Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`. [G] maxSkew is the largest allowed difference between the number of matching Pods in a topology domain and the global minimum, and it must be greater than 0. topologyKey is a node label, and each distinct value of it is one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:82-84, 117-122`; `reference/kubernetes-api/workload-resources/pod-v1.md:222`).
- `DoNotSchedule` is the default and leaves a Pod Pending if placing it would break the skew. `ScheduleAnyway` places the Pod anyway and only prefers lower skew (`topology-spread-constraints.md:124-126`, `:345-352`).
- **Zone outage:** [N] The docs do not promise automatic rebalancing. "There's no guarantee that the constraints remain satisfied when Pods are removed." The scheduler only knows about zones that currently have nodes (`:605-623`).
- `minDomains` (DoNotSchedule only) treats the global minimum as 0 when there are fewer eligible domains than minDomains (`:108-116`; `pod-v1.md:251`). With DoNotSchedule, replacement Pods for a lost zone may stay Pending.
- The built-in defaults are weak: zone `maxSkew: 5`, ScheduleAnyway (`:532-547`).
- **Recommendation:** Use DoNotSchedule for the zone constraint only if the 4 Pods in the two remaining zones can carry the load. Otherwise use ScheduleAnyway.

### 3. Probes for slow startup
- **Startup probe:** [G] Until it succeeds, all other probes are disabled. If it fails, the container is killed and its restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:492-498`). [C] Set `failureThreshold × periodSeconds` to cover the worst-case startup time, for example 30×10s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-340`).
- **Readiness probe:** [G] When it fails, the Pod's IP is removed from Service endpoints. Before the first check it counts as Failure (`pod-lifecycle.md:485-490`), so the Pod gets no traffic until the probe passes (`:512-518`).
- **Liveness probe:** [G] When it fails, the container is killed and restarted (`:479-483`). [C] Point liveness at a cheap check that does not depend on the database, so a database outage doesn't restart every replica. [N] The docs do not tell you the right threshold values.

### 4. Termination
[G] The grace-period countdown starts **before** preStop runs (`pod-v1.md:1008`). The order is: preStop → TERM sent to PID 1 (containers receive it in arbitrary order) → SIGKILL when the grace period expires. If preStop is still running at the deadline, the kubelet grants a one-time 2-second extension (`pod-lifecycle.md:587-606, 636-640`).

At the same time, endpoints are marked terminating: `ready=false`, while `serving` still shows actual readiness (`pod-lifecycle.md:608-631`; `concepts/services-networking/endpoint-slices.md:100-124`). [N] 30 seconds is only the default (`pod-lifecycle.md:590`). Nothing guarantees that long requests finish within it. [C] Set `terminationGracePeriodSeconds` to at least preStop time plus the longest request time (`:599-601`).

### 5. Resources
- [G] A CPU limit is enforced by throttling. A memory limit is enforced reactively by OOM kills, and only when the kernel sees memory pressure (`concepts/configuration/manage-resources-containers.md:43-53`).
- [G] With no memory limit, a container can use all of the node's memory and is more likely to be OOM-killed (`tasks/configure-pod-container/assign-memory-resource.md:304-309`).
- [G] HPA utilization is a percentage of the CPU *request*. If any container has no request, utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- [C] Set CPU requests on every container, and set memory requests and limits.

### 6. HPA behaviour
- [G] Base formula: `desiredReplicas = ceil(current × currentMetricValue/desiredMetricValue)`, with a tolerance of 0.1 (`horizontal-pod-autoscale.md:129-147`).
- Pods with a deletion timestamp are ignored and failed Pods are discarded. Pods with missing metrics are set aside. For CPU, not-yet-ready Pods are also set aside. Readiness windows: 30-second initial readiness delay, 5-minute CPU initialization period (`:150-178`).
- Missing metrics are then counted as 100% of target when scaling down and 0% when scaling up. Not-yet-ready Pods count as 0% on scale-up. If the recomputed ratio reverses direction or falls within tolerance, the HPA does not scale (`:180-197`).
- Scale-down uses a 300-second stabilization window by default (`:461-482`).
- This is why actual scaling can differ from the raw ratio. Slow startup makes this more pronounced.

### 7. Networking
- [P] NetworkPolicy has no effect unless the network plugin implements it (`concepts/services-networking/network-policies.md:45-49`). Some fields, such as `endPort`, also depend on CNI support (`:301-307`).
- [G] Pods are non-isolated by default. A policy that selects a Pod with Ingress or Egress in its `policyTypes` isolates it in that direction. Allow rules combine additively, and reply traffic is allowed implicitly (`:51-77`).
- [G] Both ends must allow a connection: egress on the source and ingress on the destination (`:79-81`).
- [C] Add default-deny ingress and egress policies (`:209-242`). Then allow: Service clients → API port, API → database port, and API → DNS.
  - DNS: kube-dns serves 53/UDP and 53/TCP (`tutorials/services/connect-applications-service.md:221-232`).
  - [N] The docs do not specify a DNS policy shape.
- [N] Behaviour for ICMP and other non-TCP/UDP/SCTP protocols is undefined (`:275-279`). Whether `ipBlock` sees the original source IP depends on the implementation (`:195-207`).

### 8. Secrets
- [G] base64 is an encoding, not encryption. Secrets are stored **unencrypted in etcd by default**. Anyone who can create a Pod or Deployment in the namespace can read its Secrets (`concepts/configuration/secret.md:35-50`).
- Workload creation also grants indirect access to ServiceAccounts and mountable volumes (`concepts/security/rbac-good-practices.md:100-108`).
- [P] Encryption at rest needs `--encryption-provider-config` with a non-`identity` provider listed first. `identity` provides no confidentiality (`tasks/administer-cluster/encrypt-data.md:58-73`).
- [C] Remove Secrets from Git, grant least-privilege RBAC, and restrict who can create workloads.
- [N] The docs do not establish that any particular Git-side tool is safe.

### 9. Storage reclaim
- [G] A dynamically provisioned PV takes the StorageClass `reclaimPolicy` (default `Delete`) when it is created. Manually created PVs keep whatever policy they were given (`concepts/storage/storage-classes.md:126-135`).
- To change a PV after creation, edit or patch the PV itself (`concepts/storage/persistent-volumes.md:201-210`). *Inference:* changing the StorageClass does not rewrite existing PVs.
- **Retain** keeps the PV as "Released" for manual reclamation (`:185-191`). **Delete** removes both the PV and the external storage asset (`:201-205`).
- **StatefulSet behaviour:** [G] Deleting or scaling down a StatefulSet does not delete its PVCs by default (`persistentVolumeClaimRetentionPolicy` defaults to Retain). Replacement after node failure keeps the existing PVC (`concepts/workloads/controllers/statefulset.md:395-423`). Deleting the *PVC* can delete the volume, depending on the reclaim policy (`tutorials/stateful-application/cassandra.md:239-247`).
- [C] Use Retain for database volumes.

### 10. Prioritized rollout and validation checklist
1. Confirm the CNI enforces NetworkPolicy. Apply default-deny, then the allow rules (API ingress, database, DNS). Test both ends of each connection (Q7).
2. Enable encryption at rest and verify it. Purge Secrets from Git. Tighten RBAC, including Pod-creation rights (Q8).
3. Set PV reclaim policy to Retain on database volumes. Patch existing PVs directly (Q9).
4. Set `maxUnavailable: 0, maxSurge: 1`. Keep minAvailable 5 or move to maxUnavailable 1. Add the AlwaysAllow eviction policy (Q1).
5. Add a zone spread constraint with maxSkew 1 and check capacity per zone (Q2).
6. Add startup, readiness and liveness probes sized from measured startup time (Q3).
7. Add preStop and a grace period longer than the longest request (Q4).
8. Set CPU and memory requests and limits. Confirm the HPA reports utilization (Q5–6).
9. Run a drill: drain a node, simulate a zone loss, and run a rollout under load.

**Limits the docs do not guarantee:**
- **(a)** That 30 seconds, or any value, is enough for real request durations (`pod-lifecycle.md:599-601`).
- **(b)** That 4 replicas in two zones can carry peak load after a zone loss, or that Pods rebalance afterwards (`topology-spread-constraints.md:605-623`).
- **(c)** The actual startup-time distribution behind the probe thresholds.
- **(d)** That load balancers and clients honour terminating or `serving` endpoints.
- **(e)** Database behaviour during failover, and the database's connection limits during surge.
- **(f)** CNI-specific policy semantics (`network-policies.md:195-207, 275-279`).