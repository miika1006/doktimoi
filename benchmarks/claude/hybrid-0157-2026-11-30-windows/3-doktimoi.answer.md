# Decision memo: production review of the API Deployment (Kubernetes v1.32 docs)

**Verdict:** Do not approve the design as proposed. Five of the proposed settings rest on guarantees the documents do not give: the PDB, `maxUnavailable: 2`, the fixed 30-second grace period, default-allow networking, and base64 Secrets in Git. All paths below are relative to the `docs` folder.

**Labels used:** **[G]** documented guarantee or behavior, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs.

---

### 1. Does the PDB guarantee five available replicas?

**No. It only limits voluntary evictions.**
- **Node failure:** [G] Hardware failure, a VM that disappears, a kernel panic, a network partition and node-pressure eviction are all involuntary disruptions (`concepts/workloads/pods/disruptions.md:21-65`). A budget "does not truly guarantee" the minimum and "can only protect against voluntary evictions" (`tasks/run-application/configure-pdb.md:148-156`). Losing one zone (two Pods) leaves four Pods.
- **Node drain:** [G] Drain cordons the node and evicts Pods through the eviction API, so the PDB applies. If the API server does not support eviction, drain falls back to a plain DELETE (`reference/kubectl/generated/kubectl_drain/_index.md:22-37`). With minAvailable 5 of 6, only one Pod can be evicted at a time. Evicted Pods still honor `terminationGracePeriodSeconds` (`disruptions.md:133-145`). [G] By default, a drain also waits for unhealthy Pods to become healthy; `AlwaysAllow` avoids that block (`configure-pdb.md:242-278`, `disruptions.md:138-141`).
- **Rolling update:** [G] Pods taken down by a rollout count against the budget, but Deployments "are not limited by PDBs" (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability can drop to 4 of 6. [G] Terminating Pods are not counted as available, so surge Pods can exceed `replicas + maxSurge` (`concepts/workloads/controllers/deployment.md:327-332`).
- **Recommendation:** [C]
  - Use `maxUnavailable: 0` with `maxSurge: 1`. Both may not be 0 together, and both default to 25% (`deployment.md:1189-1199`; `reference/kubernetes-api/workload-resources/deployment-v1.md:79-111`).
  - Replace `minAvailable: 5` with a PDB `maxUnavailable: 1`. The docs recommend `maxUnavailable` because it follows replica changes, which matters once the HPA changes the replica count (`configure-pdb.md:170-176`).
  - Set `unhealthyPodEvictionPolicy: AlwaysAllow`.

### 2. How should replicas be spread across zones?

- [G] `topologyKey` is a node label key. Each value of that key is one domain, and `topology.kubernetes.io/zone` makes each zone a domain (`reference/kubernetes-api/workload-resources/pod-v1.md:226-232`).
- [G] With `DoNotSchedule` (the default), `maxSkew` is the largest allowed difference from the global minimum, and a Pod that would break it is not scheduled. With `ScheduleAnyway`, the scheduler only prefers placements that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:76-93, 93-135`). `ScheduleAnyway` keeps Pods schedulable, but that preference is weighed together with other scoring (`:335-354`).
- [C] Recommendation:
  - zone: `maxSkew: 1`, `DoNotSchedule`, with `minDomains: 3` only if you would rather leave Pods Pending than pile them into fewer zones;
  - hostname: a second constraint with `ScheduleAnyway`.
- **When a zone is unavailable:** [G] The scheduler learns domains only from existing nodes. A zone with no nodes is not considered, and constraints are not re-enforced when Pods are removed (`:605-623`). [N] The docs do not spell out how replacement Pods are placed during a zone outage. Test this case.
- [G] Volumes cannot be attached across zones (`reference/labels-annotations-taints/_index.md:1105-1125`).

### 3. Which probes fit slow startup?

- [C] Add a `startupProbe` on the same endpoint as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup. The example uses 30 × 10 s = 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`; `concepts/workloads/pods/pod-lifecycle.md:544-557`).
- **When the other probes begin:** [G] Liveness and readiness are disabled until the startup probe succeeds.
- **When a container restarts:** [G] A failed startup or liveness probe kills the container under its `restartPolicy`.
- **When traffic stops:** [G] A failed readiness probe removes the Pod's IP from the endpoints of all matching Services. Readiness reports Failure before its initial delay (`pod-lifecycle.md:474-500`).
- [C] Use a separate readiness endpoint that also checks the database, and keep liveness limited to the process itself, so a database outage does not restart every Pod (`:502-542`).

### 4. Termination order, and is 30 seconds enough?

- [G] Order on Pod deletion (`pod-lifecycle.md:559-645`):
  1. The Pod is marked with its deadline and the grace-period clock starts.
  2. `preStop` runs within that grace period. If it is still running at expiry, the kubelet grants one 2-second extension.
  3. SIGTERM (or the image's STOPSIGNAL) is sent. Containers receive it in no guaranteed order.
  4. At expiry, SIGKILL goes to any remaining process.
- [G] At the same time, endpoints stay in the EndpointSlice but are marked terminating with `ready=false`, so load balancers stop sending regular traffic. The `serving` condition can be used for draining.
- **Is 30 seconds guaranteed?** [N] No. 30 s is only the default, and `preStop` time comes out of the same budget. [C] Set the grace period above preStop time plus the longest request.
- [G] Node failure skips graceful termination entirely. Node graceful shutdown (`shutdownGracePeriod`) defaults to 0s (`reference/config-api/kubelet-config.v1beta1.md:1446-1455`).

### 5. Requests, limits, throttling and OOM

- [G] Exceeding the CPU limit causes throttling, not a kill.
- [G] Exceeding the memory limit can cause an OOM kill, but only when the kernel detects memory pressure, so enforcement is reactive (`concepts/configuration/manage-resources-containers.md:27-67`). OOMKilled shows up as restarts (`:871-926`).
- [G] If a limit is set without a request, the limit is copied as the request (`:63-67`).
- [G] If any container lacks the relevant request, HPA CPU utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-103`).
- [C] Set CPU requests on every container, including sidecars. Leaving headroom between the CPU request and limit allows bursts (`tasks/configure-pod-container/assign-cpu-resource.md:232-240`).

### 6. HPA with missing metrics and not-yet-ready Pods

- [G] The HPA ignores Pods that are being deleted, discards failed Pods, and sets aside Pods with missing metrics. When scaling on CPU, it also sets aside not-yet-ready Pods (initial-readiness delay 30 s, CPU initialization period 5 min).
- [G] Missing Pods are counted as using 100% of the target on scale-down and 0% on scale-up. Not-yet-ready Pods count as 0% on scale-up.
- [G] If the recomputed ratio reverses direction or falls within tolerance (0.1), the HPA does nothing. The status still reports the original average (`horizontal-pod-autoscale.md:129-202`).
- [G] The default scale-down stabilization window is 300 s, while scale-up acts immediately, adding at most the larger of 4 Pods or 100% every 15 s (`:455-497`).
- [P] Metrics Server must be deployed separately (`:115-118`).
- [N] Whether the 5-minute CPU initialization period covers this API's actual startup time must be measured.

### 7. Least-privilege networking

- [P] NetworkPolicy works only with a network plugin that implements it. Without one, a policy "will have no effect" (`concepts/services-networking/network-policies.md:45-49`).
- [G] Ingress and egress isolation are independent. A Pod becomes isolated in a direction once any policy selecting it lists that direction. Policies are additive (a union of allowed connections), and the source's egress and the destination's ingress must both allow a connection (`:51-81`). A deny-all is guaranteed only for TCP, UDP and SCTP (`:264-279`).
- [C] Apply default-deny ingress and default-deny egress (`:214-222, 234-242`). Then allow:
  - the API from its clients on the service port;
  - egress from the API to the database port;
  - ingress on the database side from the API.
- [N] Pods resolve Services through DNS (`concepts/services-networking/service.md:929-938`), so default-deny egress will break name lookups unless DNS egress is allowed. The docs show no DNS-specific policy; add one and test it.

### 8. Is base64 enough for Secrets?

**No.**
- [G] Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. Anyone who can create a Pod, or indirectly a Deployment, in a namespace can read every Secret there (`concepts/configuration/secret.md:34-53`).
- [P] Encryption at rest is optional (`tasks/administer-cluster/securing-a-cluster.md:251-265`). The first configured provider encrypts, and `identity` means no encryption (`tasks/administer-cluster/encrypt-data.md:145-175`). Remove `identity` once all data is re-encrypted (`tasks/administer-cluster/kms-provider.md:294-337`).
- [G] Direct etcd access bypasses RBAC and audit logging (`concepts/security/api-server-bypass-risks.md:93-116`).
- [C] Use least-privilege RBAC on Secrets and on Pod and workload creation, restrict Secrets to specific containers, and consider an external secret store. [N] The docs say nothing about Git, but base64 values in Git should be treated as exposed.

### 9. StorageClass reclaim policy and existing PVs

- [G] Dynamically provisioned PVs take the class's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`). PVs that need a different policy "must be edited or patched after" they are created (`concepts/storage/persistent-volumes.md:201-210`).
- [N] That wording implies that changing the class does not change existing PVs, but no explicit statement was found. The linked task page on changing the reclaim policy is not in this corpus. Patch each existing PV and verify the result.
- **Delete vs. Retain:** [G] `Delete` removes the PV and the external storage asset. `Retain` leaves the PV "Released", and the data must be reclaimed by hand (`:185-210`).
- **PVC deletion vs. StatefulSet deletion or scaling:** [G] Deleting a PVC triggers the reclaim policy. Deleting or scaling down a StatefulSet keeps its PVCs by default (`Retain`). `whenDeleted` and `whenScaled` apply only to those two events, never to node-failure replacement (`concepts/workloads/controllers/statefulset.md:387-463`).
- [C] Use `Retain` for the database.

### 10. Prioritized rollout and validation checklist

1. Encrypt Secrets at rest, remove plaintext from Git, and tighten RBAC, including Pod and workload create rights (Q8).
2. Set the database PVs to `Retain`, patch the existing PVs, and confirm the retention policy (Q9).
3. Set CPU and memory requests on all containers and confirm Metrics Server is running (Q5, Q6).
4. Add a startup probe, a dependency-aware readiness probe and a liveness probe that checks only the process itself (Q3).
5. Use `maxSurge: 1` / `maxUnavailable: 0`, and a PDB of `maxUnavailable: 1` with `AlwaysAllow` (Q1).
6. Add zone and hostname spread constraints (Q2).
7. Size the grace period and preStop to cover the longest request (Q4).
8. Confirm the CNI supports NetworkPolicy, then apply default-deny with explicit allows, including DNS (Q7).
9. Test a drain, a rollout during load, a kill of a whole zone, and an HPA scale-up during slow startup.

**Limits that still need validation, because these docs do not guarantee them:**
- the worst-case startup time and longest request duration of this application;
- how the scheduler places replacement Pods during a real zone outage, and whether node autoscaling is aware of all zones (`topology-spread-constraints.md:605-623`);
- whether the cluster's CNI enforces NetworkPolicy and how DNS egress needs to be allowed;
- the database's own failover and consistency, which none of the Kubernetes objects above cover;
- whether existing PVs actually changed after patching;
- protection against involuntary node loss, which no PDB provides.