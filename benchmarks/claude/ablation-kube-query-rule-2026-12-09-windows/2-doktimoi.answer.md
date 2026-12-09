**Decision memo: production review of the API Deployment (Kubernetes v1.32 docs only)**

**Verdict:** Don't approve the design as proposed. Three parts conflict with what the docs guarantee: `minAvailable: 5` combined with `maxUnavailable: 2`, base64 Secrets kept in Git, and default-allow networking. The 30-second grace period and the storage reclaim settings need explicit choices. All paths are under `docs/`.

---

**1. PDB guarantees**

- **Node failure:** not protected. This is an involuntary disruption (`concepts/workloads/pods/disruptions.md:21-40`). PDBs cannot prevent these, although they do count against the budget (`disruptions.md:92-131`, final lines).
- **Node drain:** protected only when the tool uses the Eviction API. Eviction requests may be rejected and retried until a timeout. With six replicas and `minAvailable: 5`, one Pod at a time may be evicted (`disruptions.md:92-131`). By default a drain waits for unhealthy Pods to become healthy, and the docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:133-145`).
- **Rolling update:** not protected. Pods lost to a rollout count against the budget, but Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-145`). With `maxUnavailable: 2`, availability may drop to 6 − 2 = 4 (`concepts/workloads/controllers/deployment.md:1183-1199`).
- **Recommendation:** `maxUnavailable: 0` with `maxSurge: 1`. `maxSurge` rounds up and may not be 0 when `maxUnavailable` is 0 (`deployment.md:1201-1212`). Expect extra Pods during a rollout, because terminating Pods are not counted as available (`deployment.md:327-332`). Make sure the cluster has room for that surge (a configuration choice).

**2. Zone spread**

- Use `topologySpreadConstraints` with a zone node label as `topologyKey` and `maxSkew: 1`.
- `maxSkew` must be greater than 0. Under `DoNotSchedule`, it is the maximum difference from the global minimum. Under `ScheduleAnyway`, the scheduler only prefers placements that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:76-93`).
- `DoNotSchedule` is the default, and it leaves a Pod Pending when the constraint cannot be met (`topology-spread-constraints.md:95-130`, `:262-333`). `ScheduleAnyway` always schedules, but that preference is weighed together with other scoring (`:350-354`).
- Nodes without the key are skipped (`:262-333`). `minDomains` works only with `DoNotSchedule`. When fewer eligible domains exist than `minDomains`, the global minimum is treated as 0 (`:95-130`).
- **Zone outage:** the docs do not say exactly how an unavailable zone's domain is counted. Expect either Pending replacements (`DoNotSchedule`) or skewed placement (`ScheduleAnyway`), and test this. Recommendation: use `DoNotSchedule` with `minDomains: 3` only if Pending replacements during a zone outage are acceptable. Otherwise use `ScheduleAnyway`.

**3. Probes for slow startup**

- **Startup probe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time. For example, 30 × 10 gives 300 s. If it never succeeds, the container is killed and its `restartPolicy` applies (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **Other probes wait:** all other probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:474-510`). Liveness and readiness delays only begin after that success (`configure-liveness-readiness-startup-probes.md:398-402`).
- **When traffic stops:** when readiness fails, the Pod's IP is removed from the Service endpoints. Readiness starts as `Failure` before the initial delay (`pod-lifecycle.md:474-510`).
- **When a container restarts:** when liveness fails, the container is killed and restarted under its policy (`pod-lifecycle.md:474-510`).
- **Recommendation:** use a cheap liveness check that does not depend on the database. This is inference, not a documented requirement.

**4. Termination**

The sequence:

1. The Pod is marked Terminating with its grace period.
2. `preStop` runs inside the grace period. The default is 30 s, with a one-time 2 s extension if the hook is still running (`pod-lifecycle.md:584-610`).
3. The kubelet sends TERM to process 1 in each container, in arbitrary order (`pod-lifecycle.md:584-610`).
4. When the grace period expires, SIGKILL goes to any process still running (`pod-lifecycle.md:634-660`).

Endpoint removal happens at the same time as the kubelet starts shutting down, not before it. Terminating endpoints stay in the EndpointSlice with `ready=false`, and `serving` shows whether they are still ready (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:86-117`).

**Is 30 s guaranteed to finish requests?** No. The docs say a long `preStop` requires raising `terminationGracePeriodSeconds` (`pod-lifecycle.md:584-610`). Set it to the longest request time plus the drain delay. The real request durations need measuring.

**5. Resources**

- **CPU limit:** enforced by throttling. It is a hard limit.
- **Memory limit:** enforced reactively by OOM kills, and only under memory pressure (`concepts/configuration/manage-resources-containers.md:27-67`). Containers may use more than their request when the node has spare capacity (`:27-42`).
- **HPA:** utilization is a percentage of the container request (`tasks/run-application/horizontal-pod-autoscale.md:89-121`). If any container lacks a CPU request, CPU utilization is undefined and the HPA takes no action for that metric (`:98-103`).
- **Requirement:** CPU requests on every container, including sidecars.

**6. HPA behaviour**

- **Missing metrics:** Pods without metrics are set aside. They are then assumed to use 100% of the target when scaling down and 0% when scaling up.
- **Not-yet-ready Pods:** set aside and assumed to use 0% on a scale-up. If this reverses the direction or lands within tolerance, the HPA does nothing (`horizontal-pod-autoscale.md:140-166`, `:167-202`).
- **Startup readiness windows:** controlled by `--horizontal-pod-autoscaler-initial-readiness-delay` (30 s) and `--horizontal-pod-autoscaler-cpu-initialization-period` (5 min) (`:167-202`).
- **Other reasons scaling differs from the raw ratio:** the tolerance is 0.1 (`:140-166`). The default scale-down stabilization window is 300 s. Scale-up has no window and is limited to the larger of 100% or 4 Pods per 15 s (`:455-486`).
- **Slow startup means new capacity arrives late.** That lag is a load-test item.

**7. Network policy**

- Pods are non-isolated by default.
- A policy that selects a Pod for a direction isolates it in that direction. Allowed traffic is then the union of all applicable policies, and reply traffic is implicitly allowed.
- Policies only add allows. A connection needs both the source's egress and the destination's ingress to allow it (`concepts/services-networking/network-policies.md:45-81`).
- There is no explicit deny. Traffic from the Pod's own node cannot be blocked (`:438-462`; node ingress allowed, `:45-81`).

Plan:

- Default-deny ingress and egress (`:214-222`, `:234-242`).
- Allow ingress from the client sources to the API port.
- Allow egress to the database port.
- Allow DNS, as recommended in `concepts/security/multi-tenancy.md:208-234`.
- If the database is in the cluster, give it a matching ingress allow.

**Prerequisite:** a network plugin that supports NetworkPolicy. Without one, policies have no effect (`network-policies.md:45-81`; `multi-tenancy.md:208-234`). Policies may also take effect with a short delay (`network-policies.md:355-394`).

**8. Secrets**

Base64 is not protection. Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and so can anyone allowed to create Pods, or even Deployments, in the namespace (`concepts/configuration/secret.md:1-53`).

Required steps:

- Enable encryption at rest (`tasks/administer-cluster/encrypt-data.md:1-32`; `tasks/administer-cluster/securing-a-cluster.md:251-265`).
- Use least-privilege RBAC. Remember that `get`, `list` and `watch` all expose Secret data (`reference/access-authn-authz/authorization.md:71-106`).
- Restrict which containers can access each Secret.
- Consider an external secret store (`secret.md:1-53`).

**Git:** the docs establish no safe way to keep plaintext or base64 Secrets in Git. Remove them from the repository.

**9. Storage reclaim**

- A dynamically provisioned PV takes the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`; `reference/kubernetes-api/config-and-storage-resources/storage-class-v1.md:83-99`).
- If the class is wrong, the PV itself "must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:178-210`).
- **Inference, not stated directly:** changing the class does not change existing PVs. Patch each PV's `persistentVolumeReclaimPolicy` (`reference/kubernetes-api/config-and-storage-resources/persistent-volume-v1.md:83-120`).
- **Retain:** after the PVC is deleted, the PV becomes Released. The data remains, and an administrator must clean up and delete the storage by hand.
- **Delete:** removes both the PV and the external storage (`persistent-volumes.md:178-210`).
- **StatefulSet deletion or scale-down:** does not delete PVCs or volumes by default (`tutorials/stateful-application/cassandra.md:239-263`; `tasks/run-application/run-replicated-stateful-application.md:414-488`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) needs the `StatefulSetAutoDeletePVC` feature gate. It does not apply when a Pod is replaced after a node failure (`concepts/workloads/controllers/statefulset.md:387-436`).
- **Recommendation:** use `Retain` for database volumes, and back them up separately.

**10. Prioritized checklist**

1. Move Secrets out of Git, enable encryption at rest, and audit RBAC, including who can create Pods or Deployments (Q8).
2. Confirm the network plugin enforces NetworkPolicy, then roll out default-deny plus allows for clients, the database and DNS. Test both ends of each connection (Q7).
3. Set `maxUnavailable: 0` and `maxSurge: 1`, keep `minAvailable: 5`, set the PDB to `AlwaysAllow`, and run a test drain (Q1).
4. Add startup, readiness and liveness probes sized to the measured worst-case startup (Q3).
5. Raise the grace period above the longest request plus the `preStop` drain, then run a request test while Pods terminate (Q4).
6. Set CPU and memory requests on every container, choose limits deliberately, and confirm the HPA status shows utilization (Q5–6).
7. Apply zone spread and simulate losing a zone (Q2).
8. Patch existing database PVs to `Retain` and verify (Q9).

**Limits these documents don't guarantee and that still need validation:**

- Real worst-case startup time and request duration, which set the probe thresholds and the grace period.
- Whether clients and load balancers stop sending traffic quickly enough once an endpoint is terminating.
- Scheduling and capacity during a zone outage, including spare room for surge Pods and HPA scale-up.
- Whether the network plugin actually enforces NetworkPolicy, and whether DNS and database flows still work under default-deny.
- How the database handles connection drops while API Pods restart.
- Whether the storage plugin supports `Delete`, and whether backups and recovery work.
- Whether the cluster provider runs extra voluntary disruptions (`disruptions.md:67-89`).