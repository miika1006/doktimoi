Evidence is gathered for all ten questions. Two points are not covered by the docs: the network-policy page says nothing about DNS, and the page on changing a PV's reclaim policy is not in the corpus. I mark both as gaps below.

# Decision Memo: Production Review of the Six-Replica API Deployment (Kubernetes v1.32 docs)

**Verdict:** Do not approve the design as proposed. The PDB and the rollout settings conflict. Secrets in Git are only base64-encoded, not protected. Default-allow networking and the default `Delete` reclaim policy for storage leave risks that the docs explicitly warn about. Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs.

### 1. Does the PDB guarantee five available replicas?
No, in all three cases.
- **Node failure:** [G] This is an involuntary disruption. "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:92-131`). Node loss and network partition are on the list of involuntary disruptions (`disruptions.md:21-65`).
- **Node drain:** [G] Eviction respects the PDB. With 6 replicas and a floor of 5, the Eviction API allows one eviction at a time (`disruptions.md:92-131`). A drain blocks while it would breach the budget, and stays stuck if a replacement Pod cannot be scheduled (`disruptions.md:190-232`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:21-65`). [C] Set `unhealthyPodEvictionPolicy: AlwaysAllow` so a drain can evict misbehaving Pods (`disruptions.md:133-145`).
- **Rolling update:** [G] Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-145`). With `maxUnavailable: 2`, availability can fall to 4. The floor during a rollout is `replicas - maxUnavailable` (`concepts/workloads/controllers/deployment.md:1183-1310`).

**Recommendation [C]:** Use `maxUnavailable: 0, maxSurge: 1`, or at most `maxUnavailable: 1`. Both values cannot be 0 at once (`deployment.md:1183-1310`). Terminating Pods are not counted as available, so surge capacity stays in use until the grace period ends (`deployment.md:327-332`).

### 2. Zone spreading
[C] Add `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`. Each zone is a domain (`reference/kubernetes-api/workload-resources/pod-v1.md:209-263`). With `DoNotSchedule`, `maxSkew` is the largest allowed difference from the global minimum. With `ScheduleAnyway`, the scheduler only prefers placements that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:76-126`), and that preference is weighed together with other scheduling priorities (`topology-spread-constraints.md:350-354`). `minDomains` is only valid with `DoNotSchedule` (`topology-spread-constraints.md:95-126`).

**When a zone is down:** with `DoNotSchedule`, the scheduler will not make the spread *more* uneven, so replacement Pods can stay Pending (`pod-v1.md:209-263`). If `minDomains: 3` is set and fewer than 3 domains are eligible, the global minimum is treated as 0, which limits how many Pods each surviving zone can take (`pod-v1.md:209-263`). [G] Constraints are not re-enforced when Pods are removed, and the scheduler only knows about zones that currently have nodes (`topology-spread-constraints.md:605-623`).

**Recommendation:** Use zone-level `ScheduleAnyway`, or `DoNotSchedule` without `minDomains`, so capacity can recover during a zone outage. [N] Whether the remaining zones have enough capacity is not established by the docs.

### 3. Probes for slow startup
- **[C] startupProbe:** Set `failureThreshold × periodSeconds` to cover the worst-case startup time. In the docs' example, 30×10 allows 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-388`). All other probes are disabled until it succeeds. If it fails, the kubelet kills the container (`concepts/workloads/pods/pod-lifecycle.md:474-500`), and liveness and readiness delays only start after it succeeds (`configure-liveness-readiness-startup-probes.md:398-429`).
- **readinessProbe:** When it fails, the Pod's IP is removed from Service endpoints. Traffic stops, but there is no restart (`pod-lifecycle.md:474-500`). It runs for the container's whole lifetime (`configure-…-probes.md:349-388`).
- **livenessProbe:** When it fails, the container is killed and restarted, and the kubelet honors the termination grace period (`configure-…-probes.md:398-429`). Use a higher `failureThreshold` than readiness so a container is marked not-ready before it is killed (`configure-…-probes.md:1-41`).

### 4. Termination and the 30-second grace period
[G] Order of events:
1. The Pod is marked Terminating.
2. The `preStop` hook runs. The grace-period clock has already started (`pod-v1.md:1688-1713`).
3. If `preStop` overruns, it gets a one-time extension of 2 s.
4. SIGTERM is sent to PID 1 (`pod-lifecycle.md:584-610`).
5. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:634-660`).

At the same time, the endpoint is marked `terminating` with `ready=false`, while `serving` still reflects actual readiness (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:86-117`).

**30 seconds is not guaranteed** to finish long requests. If `preStop` needs longer, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:584-610`). [N] The actual request durations, and whether the load balancer honors `serving`, need to be measured.

### 5. Resources
[G] Requests are not caps. CPU limits are enforced by throttling. Memory limits are enforced reactively by OOM kills under memory pressure (`concepts/configuration/manage-resources-containers.md:27-67`). If only a limit is set, the request defaults to the limit (same range). CPU limits "can have unintended effects on auto-scaling", and a memory limit higher than the request can expose the node to OOM (`concepts/security/security-checklist.md:138-152`). [G] If a container has no CPU request, CPU utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-121`). [P] Metrics Server must be deployed separately (same range).

### 6. HPA behaviour
[G] Desired replicas = `ceil(current × ratio)`, with a default tolerance of 0.1. Pods being deleted are ignored, failed Pods are discarded, and Pods with missing metrics or that are not yet ready are set aside (`horizontal-pod-autoscale.md:129-165`). Missing metrics are assumed to be 100% of target when scaling down and 0% when scaling up. Not-yet-ready Pods count as 0% for scale-up. If the recomputed ratio reverses direction or falls within tolerance, nothing happens. The status still reports the raw average (`horizontal-pod-autoscale.md:167-202`). The default downscale stabilization window is 300 s. Scale-up has no window and is limited to the larger of 100% or 4 Pods per 15 s (`horizontal-pod-autoscale.md:455-486`). With slow startup, the CPU initialization period (default 5 min) and the readiness delay (default 30 s) also affect the calculation (`horizontal-pod-autoscale.md:167-202`).

### 7. Least-privilege networking
[G] Pods are non-isolated by default. A policy whose `policyTypes` includes a direction isolates the Pods it selects in that direction. Allow rules are additive, and a connection needs both the source's egress and the destination's ingress to allow it (`concepts/services-networking/network-policies.md:51-81`). [C] Start with a default deny for all ingress and egress (`network-policies.md:214-262`). Then allow ingress to the API from the Service clients, and egress from the API to the database's port, using `namespaceSelector`/`podSelector` (`network-policies.md:142-203`). Traffic from the Pod's own node is always allowed (`network-policies.md:1-44`). [P] The network plugin must support NetworkPolicy, or the policies have no effect (`network-policies.md:45-49`). Only TCP, UDP and SCTP are guaranteed (`network-policies.md:264-307`). [N] **DNS:** the NetworkPolicy page does not mention DNS or port 53 (search: "In no source in scope as typed: dns, 53"). It is inference, not documented, that default-deny egress blocks name resolution unless you add an explicit allow for it. Test this.

### 8. Secrets
Base64 is not protection. Base64 values are "obscured but not secret" (`concepts/configuration/secret.md:240-307`). [G] Secrets are stored unencrypted in etcd by default. Anyone allowed to create Pods, including indirectly through Deployments, can read every Secret in that namespace (`secret.md:1-53`). [C] Enable encryption at rest (`tasks/administer-cluster/encrypt-data.md:1-32`; `tasks/administer-cluster/securing-a-cluster.md:251-265`) and confirm that existing Secrets are re-encrypted (`encrypt-data.md:617-634`). Use least-privilege RBAC. `list` and `watch` reveal Secret contents just as `get` does. Permission to create workloads implies access to Secrets and ServiceAccounts in that namespace (`concepts/security/rbac-good-practices.md:93-120`). Avoid wildcards (`reference/access-authn-authz/rbac.md:245-253`). [N] How to keep Git-stored Secrets safe is not covered. The docs only point to external secret stores (`secret.md:1-53`).

### 9. Storage reclaim policy
[G] Dynamically provisioned PVs take the StorageClass's `reclaimPolicy`, which defaults to `Delete`. Manually created PVs keep the policy they were created with (`concepts/storage/storage-classes.md:126-135`). If the class does not match what you expect, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`). Inference: changing the class does not retroactively change existing PVs, so patch each PV. (The linked task page for changing a PV's reclaim policy is not in the corpus.)
- **Retain:** after the PVC is deleted, the PV is "released" and the data stays, but the volume must be reclaimed manually (`persistent-volumes.md:178-210`).
- **Delete:** removes both the PV and the backing storage asset (same range).

StatefulSet `whenDeleted` and `whenScaled` both default to `Retain`. They apply only when the StatefulSet is deleted or scaled down, not when a Pod is replaced after node failure (`concepts/workloads/controllers/statefulset.md:387-436`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-157`). Deleting a PVC that is still in use is postponed until no Pod uses it (`persistent-volumes.md:123-183`).

### 10. Prioritized rollout checklist
1. Fix the rollout: `maxUnavailable: 0`, `maxSurge: 1`. Keep the PDB at `minAvailable: 5` with `AlwaysAllow` (Q1).
2. Move Secrets out of plain Git. Enable encryption at rest and verify it. Tighten RBAC, including who can create Pods (Q8).
3. Set the database PVs to `Retain` and patch existing PVs (Q9).
4. Add CPU and memory requests and decide on CPU limits. Confirm Metrics Server is running (Q5).
5. Add the startup, readiness and liveness probes. Set `preStop` and a grace period based on the measured longest request (Q3–4).
6. Add zone spread constraints (Q2).
7. Confirm the CNI supports NetworkPolicy, then apply default-deny plus explicit allows, including tested DNS egress (Q7).
8. Validate through a drain test, a zone-failure test, and an HPA load test.

**Limits that still need validation in your app or cluster [N]:**
- Actual worst-case startup time and longest request duration.
- Spare capacity in the surviving zones (drains can block, `disruptions.md:190-232`).
- Whether the CNI enforces NetworkPolicy (`network-policies.md:45-49`).
- Whether the load balancer honors `serving` during termination.
- The database's own failover and its tolerance for connections cut at SIGKILL. The docs cover none of this.