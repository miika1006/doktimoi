# Decision memo: Kubernetes v1.32 production review of the six-replica API

**Overall decision: do not approve the design as proposed.** Several parts depend on assumptions the documentation does not support. The biggest problems are the rollout settings (they conflict with the PDB's intent), the handling of Secrets and networking, and some unvalidated timing assumptions. All paths below are relative to `docs/`.

Labels used below: **[G]** a documented guarantee, **[C]** a configuration choice, **[P]** a prerequisite, **[N]** something the docs do not establish. Statements marked "inference" are my reasoning, not quoted documentation.

---

### 1. Does the PDB keep five replicas available?

With 6 replicas and `minAvailable: 5`, the Eviction API allows one voluntary eviction at a time [G] (`concepts/workloads/pods/disruptions.md:119-122`).

- **Node failure:** not protected. "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" [G] (`disruptions.md:130-131`). Hardware failure, a VM disappearing and node-pressure eviction are all involuntary (`disruptions.md:26-34`).
- **Node drain:** protected, but only because `kubectl drain` uses the Eviction API. It retries rejected evictions until it succeeds or times out (`disruptions.md:107-117`). Deleting Pods or Deployments directly bypasses PDBs (`disruptions.md:62-65`). If a budget allows zero evictions, the drain never completes (`tasks/run-application/configure-pdb.md:157-161`).
- **Rolling update:** not protected. Pods removed by a rollout count against the budget, but Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). `maxUnavailable: 2` therefore allows availability to fall to 4.

**Recommendation [C]:** set `maxUnavailable: 0` and `maxSurge: 1`. Surge is rounded up, unavailable is rounded down, and the two cannot both be 0 (`concepts/workloads/controllers/deployment.md:1191-1206`). Inference: this keeps the old Pods serving until each new Pod is Ready. The intended count comes from `.spec.replicas` (`disruptions.md:127-129`), so HPA changes to the replica count change what `minAvailable: 5` means in practice.

### 2. Zone spreading

- `topologyKey` names a node label. Each distinct value of that label is a domain, and only nodes carrying the label are considered (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122, 292-295`).
- With `DoNotSchedule` (the default), `maxSkew` is the largest allowed difference between a domain's matching Pod count and the global minimum. `ScheduleAnyway` only gives preference to placements that reduce skew (`topology-spread-constraints.md:83-94, 124-126`).
- `minDomains` works only with `DoNotSchedule`. When there are fewer eligible domains than `minDomains`, the global minimum is treated as 0 (`topology-spread-constraints.md:108-116`).

**Recommendation [C]:** `topologyKey: topology.kubernetes.io/zone` (inference: this is the standard zone label), `maxSkew: 1`, and a `labelSelector` that matches the API Pods. That gives 2/2/2 across the three zones.

If a zone goes down, Pods that cannot satisfy a `DoNotSchedule` constraint stay Pending [G] (`topology-spread-constraints.md:292-295`). Constraints that cannot both be met also leave Pods Pending (`topology-spread-constraints.md:413-420`). How an unreachable zone's nodes count toward eligible domains is **[N]** in what I read. So choosing between `DoNotSchedule` (strict spread, risk of Pending Pods) and `ScheduleAnyway` (keeps capacity, may concentrate Pods) needs a zone-outage test.

### 3. Probes for slow startup

- **Startup probe:** while it is configured, all other probes are disabled until it succeeds. If it fails, the container is killed and the restart policy applies [G] (`concepts/workloads/pods/pod-lifecycle.md:493-498`). Size `failureThreshold × periodSeconds` to cover the worst-case startup time. The documented example is 30 × 10 s = 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-340`).
- **Readiness probe (traffic stops):** a failed readiness check removes the Pod's IP from all matching Services. Readiness is `Failure` before the initial delay (`pod-lifecycle.md:486-491`).
- **Liveness probe (container restarts):** a failed liveness check kills the container (`pod-lifecycle.md:480-484`).

**Recommendation [C]:**
- Use a startup probe sized to the measured worst-case startup.
- Make the readiness probe reflect whether the Pod can serve, including dependencies.
- Make the liveness probe check only for deadlock, so a slow database does not cause restart storms (inference).

### 4. Termination order

1. The Pod is marked Terminating, and the kubelet runs `preStop`. The default grace period is 30 s. If `preStop` overruns, there is a single 2 s extension (`pod-lifecycle.md:585-602`).
2. TERM is sent to PID 1 in each container, in arbitrary order (`pod-lifecycle.md:603-611`).
3. At the same time, the control plane removes the Pod from service. Its endpoints stay in EndpointSlices with `ready=false`, and `serving` shows actual readiness (`pod-lifecycle.md:613-633`; `concepts/services-networking/endpoint-slices.md:104-106`).
4. When the grace period ends, SIGKILL is sent (`pod-lifecycle.md:636-640`).

Note that `preStop` time counts against the same grace-period clock (`pod-lifecycle.md:598-601`). Evictions also honor `terminationGracePeriodSeconds` (`disruptions.md:143-145`).

**30 seconds is not guaranteed to finish long requests [N].** Measure the longest request time and set the grace period to cover it plus `preStop`.

### 5. Resources

- Containers may use more than their request when capacity is free (`concepts/configuration/manage-resources-containers.md:27-34`).
- CPU limits are enforced by throttling, a hard limit. Memory limits are enforced by OOM kills, reactively and only under memory pressure (`manage-resources-containers.md:36-54`).
- If you set a limit with no request, the limit is copied into the request (`manage-resources-containers.md:63-66`).
- CPU limits "can have unintended effects on auto-scaling". A memory limit higher than the request "can expose the whole node to OOM issues" (`concepts/security/security-checklist.md:143-152`).
- HPA utilization is a percentage of the request. If any container lacks the request, utilization "will not be defined and the autoscaler will not take any action for that metric" [G] (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).

**Recommendation [C]:** set CPU and memory requests on every container, including sidecars.

### 6. HPA behavior

- **Missing metrics:** Pods with missing metrics are set aside. The average is then recomputed assuming 100% of target for a scale-down and 0% for a scale-up (`horizontal-pod-autoscale.md:155-161, 181-184`).
- **Not-yet-ready Pods:** when scaling on CPU, unready Pods are set aside (`horizontal-pod-autoscale.md:163-165`). The defaults are a 30 s initial readiness delay and a 5 min CPU initialization period (`horizontal-pod-autoscale.md:167-178`). Not-yet-ready Pods are assumed to use 0% during a scale-up (`horizontal-pod-autoscale.md:188-191`).
- **Why scaling differs from the raw ratio:** if the recomputed ratio reverses direction or falls within the 0.1 tolerance, nothing happens. The status shows the original, unadjusted average (`horizontal-pod-autoscale.md:146-148, 193-202`).
- **Default stabilization:** scale-down uses a 300 s window. Scale-up has no window but is capped at 100% or 4 Pods per 15 s (`horizontal-pod-autoscale.md:461-486`).
- **Prerequisite [P]:** `metrics.k8s.io` is usually Metrics Server, which must be installed separately (`horizontal-pod-autoscale.md:111-115`).

Slow startup makes these effects stronger (inference).

### 7. Least-privilege networking

- Pods are non-isolated by default. A policy that selects a Pod and lists `Ingress` or `Egress` in `policyTypes` isolates it in that direction. From then on only the allowed connections pass, reply traffic is implicitly allowed, and allow lists add together (`concepts/services-networking/network-policies.md:59-73`).
- A connection needs both the source's egress and the destination's ingress to allow it (`network-policies.md:79-81`).
- `ipBlock` is for cluster-external IPs. Whether NAT happens before or after policy evaluation is not defined (`network-policies.md:192-199`).
- **[P]** Without a CNI that supports NetworkPolicy, the policies are ignored (`concepts/security/multi-tenancy.md:231-234`).

**Plan [C]:**
1. Default-deny ingress and egress in the namespace.
2. Allow ingress to the API from the clients and ingress tier only.
3. Allow egress from the API to the database, plus a matching ingress rule on the database side.
4. Allow egress to cluster DNS. Inference: once egress is isolated, DNS is blocked unless a rule allows it. The DNS port and selector details are **[N]** in what I read.

### 8. Secrets

**Base64 is not sufficient.** It is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default, and anyone with API or etcd access can read them (`secret.md:35-37`). Committing base64 Secrets to Git means they are effectively exposed (inference).

**Required [C]:**
- Enable encryption at rest (`secret.md:42-44`). Verification and the `EncryptionConfiguration` details are in `tasks/administer-cluster/encrypt-data.md:585-588` and `encrypt-data.md:677-709`.
- Use least-privilege RBAC and restrict which containers get Secrets. Consider external Secret stores (`secret.md:47-48`).
- Treat Pod-creation rights as Secret access. Anyone allowed to create Pods, or Deployments, can read every Secret in the namespace and act as any ServiceAccount there (`secret.md:37-40`; `concepts/security/rbac-good-practices.md:102-108`). Enforce Baseline or Restricted Pod Security, and keep in mind that boundaries inside a namespace are weak (`rbac-good-practices.md:110-120`).

### 9. Storage reclaim policy

- Dynamically provisioned PVs take their reclaim policy from the class. The default is `Delete` (`concepts/storage/storage-classes.md:128-133`).
- The docs say "otherwise, the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). **Inference:** changing the StorageClass does not change existing PVs, so patch each PV. Whether the StorageClass field can be changed at all is **[N]** here.
- **Retain:** when the PVC is deleted, the PV becomes "released" and the data stays. Reclaiming it is a manual job (`persistent-volumes.md:187-199`).
- **Delete:** removes both the PV and the external storage asset (`persistent-volumes.md:203-206`).
- **StatefulSet deletion or scale-down:** this is separate from PVC deletion. `persistentVolumeClaimRetentionPolicy` defaults to `Retain`, so PVCs are not affected (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:137-143`). The `Delete` option requires the `StatefulSetAutoDeletePVC` feature gate [P] (`concepts/workloads/controllers/statefulset.md:389-411`). Only when a PVC is actually deleted does the PV's reclaim policy take effect.

**Recommendation [C]:** use `Retain` for database volumes.

### 10. Prioritized rollout and validation checklist

1. Move Secrets out of Git, enable encryption at rest and confirm it, tighten RBAC, and enforce Pod Security (Q8).
2. Patch existing database PVs to `Retain` and confirm the StatefulSet retention policy (Q9).
3. Confirm the CNI supports NetworkPolicy, then apply default-deny plus allows for clients, database and DNS. Test both ends of each connection (Q7).
4. Set CPU and memory requests on all containers. Avoid tight CPU limits on the API, or validate their effect on HPA. Confirm Metrics Server is running (Q5, Q6).
5. Add startup, readiness and liveness probes sized from measured startup times (Q3).
6. Set `maxSurge: 1` and `maxUnavailable: 0`, keep the PDB, and use only drain tools that call the Eviction API (Q1).
7. Spread across zones with `maxSkew: 1`. Run a drill with one zone unavailable (Q2).
8. Set a `preStop` hook and a grace period based on measured request duration. Test that terminating endpoints actually drain (Q4).

**Limits that still need application or cluster validation (not guaranteed by these docs):**
- That the longest requests finish inside the chosen grace period (Q4).
- Worst-case startup time, and how readiness behaves when the database is slow (Q3).
- How scheduling behaves when a zone is unreachable, and whether the remaining zones have enough capacity (Q2).
- Whether the CNI enforces policies and how it handles NAT (Q7).
- Real HPA responsiveness given slow startup and the 300 s scale-down window (Q6).
- Survival of node failures. The PDB cannot prevent these, so it depends on spare capacity.