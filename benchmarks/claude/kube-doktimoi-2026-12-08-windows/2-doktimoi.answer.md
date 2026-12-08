Searches are done. Writing the memo now.

# Decision memo: production review of the API Deployment (Kubernetes v1.32 docs)

**Verdict: not ready for production as proposed.** The PDB and rollout settings work against each other. Several assumed protections are really configuration choices or cluster prerequisites, not guarantees. All paths are relative to `docs/`.

Labels used below: **G** = documented guarantee, **C** = configuration choice, **P** = prerequisite, **N** = the docs do not establish this.

---

### 1. PDB `minAvailable: 5`

- **Node failure: no protection.** This is an involuntary disruption. A PDB cannot prevent it, though it counts against the budget (`concepts/workloads/pods/disruptions.md:22-30`, `:92-131`). The docs say a budget "does not truly guarantee" its count, because a node can fail while the set is already at the minimum (`tasks/run-application/configure-pdb.md:148-176`). **G** (that there is no guarantee).
- **Node drain: protected only if the tool uses the Eviction API.** `kubectl drain` does, and retries rejected evictions until a timeout (`concepts/workloads/pods/disruptions.md:92-131`). Deleting Pods or Deployments directly bypasses PDBs (`:61-65`). **P**
- **Rolling update: not limited by the PDB.** Pods taken down by a rollout count against the budget, but Deployments ignore PDBs during rolling upgrades (`concepts/workloads/pods/disruptions.md:133-136`). With `maxUnavailable: 2`, availability can fall to 4 of 6, below the PDB.

There is a second problem. If the HPA scales down to 5 replicas, `minAvailable: 5` equals the replica count. That means zero voluntary evictions, and a drain "never completes" (`tasks/run-application/configure-pdb.md:148-176`).

**Recommendation (C):**
- Replace the PDB with `maxUnavailable: 1`. The docs recommend `maxUnavailable` because it follows replica changes (same lines).
- Set the rollout to `maxUnavailable: 0` and `maxSurge: 1`. The two cannot both be 0 (`concepts/workloads/controllers/deployment.md:1189-1215`).
- Consider `unhealthyPodEvictionPolicy: AlwaysAllow`, so Pods that are already unhealthy do not block drains (`concepts/workloads/pods/disruptions.md:138-141`).

### 2. Zone spreading

Use `topologySpreadConstraints` with `topologyKey: topology.kubernetes.io/zone` and `maxSkew: 1`.

- **topologyKey:** nodes that share the label value form one domain, and nodes without the label are skipped (`concepts/scheduling-eviction/topology-spread-constraints.md:95-126`, `:262-333`).
- **maxSkew:** with `DoNotSchedule`, it is the largest allowed difference from the global minimum (`:76-93`).
- **DoNotSchedule** (the default) leaves a Pod pending if the constraint cannot be met (`:262-333`).
- **ScheduleAnyway** still schedules the Pod and only prefers lower skew. That preference is weighed together with other scoring (`:335-354`).

**If a zone is unavailable:**
- `DoNotSchedule` can leave replacement Pods pending.
- `ScheduleAnyway` keeps capacity but loses balance.
- Domains are discovered from existing nodes, so a node pool scaled to zero is invisible to the scheduler (`:605-623`).
- Spread is not maintained when Pods are removed, so scale-down can leave zones unbalanced (`:605-623`). **G** (that it is not maintained).

**Recommendation (C):** keep zones balanced with `DoNotSchedule` only together with `minDomains: 3` (`:95-126`), plus enough spare capacity per zone. Otherwise use `ScheduleAnyway`.

### 3. Probes for slow startup

- **startupProbe:** set `failureThreshold × periodSeconds` to cover the worst-case startup. The example gives 30 × 10 s = 300 s, after which the container is killed and handled by `restartPolicy` (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- While a startup probe is defined, **all other probes are disabled until it succeeds** (`concepts/workloads/pods/pod-lifecycle.md:474-500`). **G**
- **Readiness failure:** the Pod's IP is removed from Service endpoints, so traffic stops. Readiness starts as `Failure` before the initial delay.
- **Liveness failure:** the container is killed and restarted (same lines). **G**

Use readiness to cover dependencies such as the database. Keep liveness limited to deadlock detection.

### 4. Termination

The sequence is:

1. The Pod is marked Terminating.
2. The `preStop` hook runs.
3. SIGTERM (or the image's STOPSIGNAL) is sent to each container.
4. When the grace period expires, SIGKILL is sent (`concepts/workloads/pods/pod-lifecycle.md:559-582`, `:584-610`).

Timing details:
- The grace-period countdown **starts before** `preStop` runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1688-1713`). So `preStop` time is taken out of the 30 s.
- A `preStop` hook that is still running at expiry gets a one-off 2 s extension. You must raise `terminationGracePeriodSeconds` if `preStop` needs longer (`concepts/workloads/pods/pod-lifecycle.md:584-610`).

Endpoints:
- At the same time, the endpoints are marked terminating with `ready=false`, so load balancers stop sending regular traffic.
- `serving` shows whether the Pod can still serve while it drains (`concepts/workloads/pods/pod-lifecycle.md:612-634`, `concepts/services-networking/endpoint-slices.md:100-117`).

**30 s is not guaranteed** to finish long requests. Measure the longest request plus `preStop` time, then size the grace period. **C/N**

### 5. Resources

- **Requests:** a container may use more than its request when the node has capacity (`concepts/configuration/manage-resources-containers.md:28-46`).
- **CPU limits:** enforced by throttling, which is a hard cap and does not kill the container.
- **Memory limits:** enforced reactively by OOM kills when the kernel detects memory pressure (`:27-67`). An OOMKilled container restarts (`tasks/configure-pod-container/assign-memory-resource.md:130-234`).
- **Limit without request:** if a limit is set without a request and nothing applies a default, the limit is copied as the request (`concepts/configuration/manage-resources-containers.md:27-67`).
- CPU limits "can have unintended effects on auto-scaling". A memory limit above the request can expose the node to OOM (`concepts/security/security-checklist.md:138-152`).
- **Effect on the HPA:** if any container in the Pod lacks a CPU request, utilization is undefined and **the HPA takes no action** for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-121`). **G**

Set CPU and memory requests on every container, including sidecars.

### 6. HPA behaviour

- **Missing metrics:** the average is recomputed conservatively. Those Pods are treated as using 100% of the target on scale-down and 0% on scale-up.
- **Not-yet-ready Pods:** treated as 0% on scale-up. "Not yet ready" timing depends on `--horizontal-pod-autoscaler-initial-readiness-delay` (default 30 s) and `--horizontal-pod-autoscaler-cpu-initialization-period` (default 5 min).
- **No action** is taken if the recomputed ratio reverses direction or falls within the tolerance (`tasks/run-application/horizontal-pod-autoscale.md:167-202`).
- **Status may differ from the decision:** the status shows the original average, not the adjusted one (same lines).
- **Default scale-down:** 300 s stabilization window, up to 100% removal per 15 s. Scale-up has no window and adds up to the larger of 100% or 4 Pods per 15 s (`:455-486`).
- **Prerequisite:** the HPA needs `metrics.k8s.io`, usually from Metrics Server, which must be deployed separately (`:89-121`). **P**

Set `minReplicas` to at least 6 so that scale-down does not undermine the PDB or the zone spread.

### 7. Network policy

- **Pods are non-isolated by default** in both directions.
- A Pod becomes isolated for a direction when any policy that selects it lists that direction in `policyTypes`. Allowed traffic is then the additive union of matching rules, and reply traffic is implicitly allowed. Policies never conflict.
- **Both ends must allow a connection:** egress on the source Pod and ingress on the destination Pod (`concepts/services-networking/network-policies.md:51-81`).

Plan:
1. Apply a default deny-all for ingress and egress (`:234-279`).
2. Allow ingress from the client or ingress-controller Pods to the API port.
3. Allow egress from the API to the database Pods or CIDR on the database port.
4. Allow ingress on the database side for the same connection.

**DNS:** the local network-policy page does not cover a DNS egress rule. **N.** The team must add and test an explicit egress rule for the cluster DNS service.

**CNI support:** policies need a network plugin that enforces them. Without one, they have no effect (`:45-49`). Only TCP, UDP and SCTP are guaranteed. ICMP behaviour is undefined (`:264-279`). **P**

### 8. Secrets

**Base64 is not protection.** Secrets are stored **unencrypted in etcd by default**. Anyone with API or etcd access can read them (`concepts/configuration/secret.md:1-53`). Base64 Secrets in Git are therefore plaintext in Git.

The documented minimum steps are (same lines):
- Enable encryption at rest (`tasks/administer-cluster/encrypt-data.md:1-32`).
- Use least-privilege RBAC for Secrets.
- Restrict which containers can access Secrets.
- Consider an external secret store.

**Why Pod-creation rights matter:** anyone who can create Pods, or Deployments, in a namespace can read every Secret in it (`concepts/configuration/secret.md:1-53`). They also get the API rights of any service account there, so namespace boundaries are weak (`concepts/security/rbac-good-practices.md:100-120`).

Remove Secrets from Git.

### 9. Storage reclaim

- **Dynamically provisioned PVs inherit the StorageClass reclaim policy, which defaults to `Delete`.** If that is wrong, the PV "must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`).
  - Inference (no citation): changing the StorageClass later does not change existing PVs; patch each PV.
- **Delete:** removes both the PV and the external storage asset (`:201-210`).
- **Retain:** after the PVC is deleted, the PV is "released" and the data stays. An administrator must reclaim it manually (`:185-199`).
- **In-use protection:** deleting a PVC that a Pod is using is postponed until no Pod uses it (`:123-176`).
- **StatefulSet:** `persistentVolumeClaimRetentionPolicy` (`whenDeleted`, `whenScaled`) defaults to `Retain`. It applies only when the StatefulSet is deleted or scaled down, not when a Pod is replaced after node failure (`concepts/workloads/controllers/statefulset.md:387-436`).
  - This page says the field needs the `StatefulSetAutoDeletePVC` feature gate. Verify that on the cluster. **P**
  - Scaling down does not delete PVCs by default (`tasks/run-application/run-replicated-stateful-application.md:414-488`).

**Recommendation (C):** use `Retain` for database volumes.

### 10. Prioritized rollout and validation checklist

1. Remove Secrets from Git. Enable encryption at rest. Narrow Secret RBAC and Pod-creation RBAC (Q8).
2. Confirm the CNI enforces NetworkPolicy. Apply default deny, then allow traffic on both ends, plus DNS. Test it (Q7).
3. Patch existing database PVs to `Retain`, and fix the StorageClass (Q9).
4. Set CPU and memory requests on every container. Check that Metrics Server is running. Set HPA `minReplicas` ≥ 6 (Q5, Q6).
5. Add a startup probe sized to the worst startup, plus readiness and liveness probes (Q3).
6. Change the PDB to `maxUnavailable: 1`. Set the rollout to `maxUnavailable: 0` and `maxSurge: 1` (Q1).
7. Add a zone spread constraint with `minDomains: 3` and spare capacity (Q2).
8. Size `preStop` plus `terminationGracePeriodSeconds` from measured request durations (Q4).
9. Exercises: drain a node, run a rolling update, simulate losing a zone, and run a load test that triggers scaling.

**Limits that still need application or cluster validation:**
- **Longest request time:** whether in-flight requests finish within the grace period. The docs only guarantee the kill (Q4).
- **Worst-case startup time:** this sets the startup-probe budget (Q3).
- **CNI capability:** NetworkPolicy enforcement and DNS reachability (Q7).
- **Capacity after a zone failure:** whether 2 zones can run 6 replicas. Neither the PDB nor the spread constraint provides this (Q1, Q2).
- **Database behaviour during failover:** how connections and transactions behave. The docs say nothing about this. **N**
- **Feature gates and add-ons:** whether `StatefulSetAutoDeletePVC` and Metrics Server are available on this cluster.

Q7 is the one open gap in the docs: the network-policy page has no DNS egress example, so that rule must be written and tested on the cluster.