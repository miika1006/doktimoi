**Decision memo: production review of the six-replica API, based on the Kubernetes v1.32 docs**

**Verdict:** Don't approve it as proposed. Four parts conflict with what the docs say: the PDB and rollout settings don't fit together, the 30-second grace period isn't shown to cover long requests, Secrets are only base64-encoded, and networking is default-allow. Paths below are relative to `docs/`.

---

**1. PDB guarantees (minAvailable: 5)**

- **Node failure:** not protected. A PDB "does not truly guarantee" the count, and a node can fail while the set is already at the minimum. It "can only protect against voluntary evictions" (`tasks/run-application/configure-pdb.md:148-176`). Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:92-145`).
- **Node drain:** protected, as long as the tool uses the Eviction API. `kubectl drain` retries rejected evictions until a timeout (`disruptions.md:92-145`). With 6 replicas and minAvailable 5, only one eviction is allowed at a time. If a Pod is already unready, the drain stalls. The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy for this case (same lines).
- **Rolling update:** not protected. Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:92-145`). With `maxUnavailable: 2`, availability can drop to `replicas − maxUnavailable` = 4 (`concepts/workloads/controllers/deployment.md:1183-1310`, `327-332`).
- **Recommended rollout (a configuration choice):** `maxUnavailable: 0, maxSurge: 1`. This is allowed because maxUnavailable can be 0 only when maxSurge isn't 0 (`deployment.md:1183-1310`). For the PDB, use `maxUnavailable: 1` instead of a fixed minAvailable, because it "automatically responds to changes in the number of replicas" (`configure-pdb.md:148-176`). That matters here because the HPA changes the replica count. Extra Pods take up capacity until terminating Pods reach the end of their grace period (`deployment.md:327-332`).

**2. Zone spreading**

- Use `topologyKey` set to the zone node label, with `maxSkew: 1`. Under `DoNotSchedule`, maxSkew is the largest allowed gap between a zone's matching Pod count and the global minimum. Under `ScheduleAnyway`, the scheduler only prefers placements that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:76-93`).
- `DoNotSchedule` (the default) leaves the Pod pending if the constraint can't be met (`topology-spread-constraints.md:262-333`; `reference/kubernetes-api/workload-resources/pod-v1.md:230-235`). `ScheduleAnyway` always schedules, but its preference is weighed together with other scoring (`topology-spread-constraints.md:350-354`).
- Add `matchLabelKeys: [pod-template-hash]` so the spread is counted per ReplicaSet revision (`:150-160`).
- **When a zone is unavailable:** the scheduler learns which zones exist only from existing nodes. A zone with zero nodes isn't counted. Spread also isn't maintained when Pods are removed, so a scale-down can leave Pods unbalanced (`:605-623`).
- **Not established by the docs:** what Pods do during an actual zone outage. Under `DoNotSchedule`, they may stay pending (inference). Test this.

**3. Probes for slow startup**

- **Startup probe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time. In the docs' example, 30×10 gives 300s; if the probe never succeeds, the container is killed and handled by `restartPolicy` (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **When the other probes begin:** liveness and readiness don't start until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:474-500`; `configure-liveness-readiness-startup-probes.md:1-41`).
- **When traffic stops:** a failing readiness probe removes the Pod's IP from Service endpoints, with no restart (`pod-lifecycle.md:474-500`).
- **When the container restarts:** a failing liveness probe kills it. Give liveness a higher failureThreshold than readiness so the Pod is not-ready for a while before it's killed. Use liveness only for truly unrecoverable states, such as deadlock (`configure-liveness-readiness-startup-probes.md:1-41`).

**4. Termination order**

1. The Pod is marked Terminating, and its grace-period clock starts.
2. The preStop hook runs inside that grace period. If it's still running when the period ends, the kubelet adds a one-time 2-second extension (`pod-lifecycle.md:584-610`).
3. TERM is sent to each container's PID 1, in arbitrary order (same lines).
4. At expiry, SIGKILL is sent to anything still running (`:636-645`).
5. In parallel, the control plane removes the Pod from endpoints. Terminating endpoints always show `ready=false`, and `serving` shows whether the Pod can still drain traffic (`:612-634`; `concepts/services-networking/endpoint-slices.md:86-117`).

**Is 30 seconds guaranteed to finish requests?** No. 30s is just the default. If preStop needs longer, you "must modify `terminationGracePeriodSeconds`" (`pod-lifecycle.md:584-610`). Evictions also honour this setting (`disruptions.md:92-145`). Set it from the measured longest request plus the preStop time.

**5. Resources**

- **CPU request:** a weighting when CPU is contended. **CPU limit:** a hard ceiling; going over it means throttling, not termination. **Memory limit:** going over it triggers the OOM killer, and the container restarts if it's restartable (`concepts/configuration/manage-resources-containers.md:243-276`; `tasks/configure-pod-container/assign-memory-resource.md:130-197`).
- CPU limits "can have unintended effects on auto-scaling" (`concepts/security/security-checklist.md:138-152`).
- **Missing CPU requests break utilization-based HPA:** CPU utilization isn't defined, so the autoscaler "will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-121`).
- If only a limit is set, the request defaults to the limit (`tasks/configure-pod-container/assign-cpu-resource.md:225-230`).

**6. HPA behaviour**

- **Not-yet-ready Pods:** these are set aside. A Pod counts as not yet ready based on a 30s initial-readiness delay and a 5-minute CPU initialization period (`horizontal-pod-autoscale.md:167-202`).
- **Missing metrics:** the HPA assumes 100% of target when scaling down and 0% when scaling up. When scaling up, not-yet-ready Pods are assumed to be at 0%. If the recalculated ratio reverses direction or falls within tolerance, nothing happens. The status shows the original, unadjusted utilization (same lines).
- **Scale-down window:** 300s by default. Scale-up has no stabilization window, and is limited to the larger of 100% or 4 Pods per 15s (`:455-486`).
- **Prerequisite:** Metrics Server must be deployed separately (`:89-121`). With slow startup, expect scaling that lags behind the raw ratio.

**7. Least-privilege networking**

- A Pod is isolated for ingress or egress only when some policy selects it with that `policyType`. Allowed traffic is the union of all applicable policies. A connection needs both the source's egress and the destination's ingress to allow it (`concepts/services-networking/network-policies.md:51-81`).
- Start with a namespace default-deny for both ingress and egress (`:234-262`). Then add allows for: Service clients → API port, and API → database port. The database's own ingress must allow the API too.
- **DNS:** the network-policy page doesn't mention DNS. An exact search for "kube-dns" in it returned no match. Cluster DNS is the `kube-dns` Service on 53/UDP and 53/TCP (`tutorials/services/connect-applications-service.md:221-260`), so egress to it must be allowed explicitly (inference).
- **Prerequisite:** policies have no effect without a network plugin that supports NetworkPolicy (`network-policies.md:45-49`). Only TCP, UDP and SCTP are guaranteed to be filtered (`:264-307`).

**8. Secrets**

- Base64 is not enough. Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and so can anyone allowed to create a Pod or Deployment in the namespace (`concepts/configuration/secret.md:32-51`).
- **Fix:** enable encryption at rest (`tasks/administer-cluster/encrypt-data.md:1-32`; `tasks/administer-cluster/securing-a-cluster.md:251-265`), and give least-privilege RBAC on Secrets.
- **Workload-creation rights matter too:** permission to create workloads implicitly grants access to the namespace's Secrets and to its service accounts' permissions (`concepts/security/rbac-good-practices.md:100-120`).
- Keep plaintext-equivalent Secrets out of Git. The docs point to external secret stores (`secret.md:32-51`).

**9. Storage reclaim policy**

- **Changing the StorageClass doesn't touch existing PVs.** Dynamically provisioned PVs take the class's `reclaimPolicy` (default `Delete`) when they're created. After that, the PV itself "must be edited or patched" (`concepts/storage/storage-classes.md:126-135`; `concepts/storage/persistent-volumes.md:201-210`).
- **Retain:** after the PVC is deleted, the PV is "released" and its data stays; cleanup is manual (`persistent-volumes.md:178-199`).
- **Delete:** removes the PV and the backing storage asset (`:201-210`).
- **PVC deletion vs. StatefulSet deletion/scaling:** deleting a PVC triggers the reclaim policy, but not while a Pod is still using it (`:123-176`). Deleting or scaling down a StatefulSet doesn't delete its volumes by default (`concepts/workloads/controllers/statefulset.md:47-64`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default Retain) changes that; it's behind a feature gate and doesn't apply to replacing a Pod after node failure (`:387-436`).

**10. Prioritized rollout and validation checklist**

1. Turn on Secret encryption at rest, tighten RBAC (including who can create workloads), and remove Secrets from Git.
2. Confirm the network plugin enforces NetworkPolicy. Apply default-deny, then the API, database and DNS allows. Test both ends of each connection.
3. Set the PDB to `maxUnavailable: 1` and the rollout to `maxUnavailable: 0, maxSurge: 1`. Reserve capacity for the surge Pod.
4. Set CPU requests on every container. Decide on CPU limits carefully, set memory limits, and confirm Metrics Server is running.
5. Add a startup probe sized to the measured worst-case startup, plus separate readiness and liveness probes.
6. Set `terminationGracePeriodSeconds` from measured request duration plus preStop time.
7. Add zone spreading with `maxSkew: 1`, choose between `DoNotSchedule` and `ScheduleAnyway`, and make sure each zone always has nodes.
8. Patch existing PVs to `Retain` where the data matters.

**Limits the docs don't guarantee, which still need testing:**

- Real request duration and how much drain time is needed.
- How long Service consumers and load balancers take to notice endpoint removal.
- Behaviour during a real zone outage, and whether there's enough capacity for rescheduled Pods.
- How the specific network plugin handles DNS, ICMP and `endPort`.
- Whether HPA reacts fast enough given startup time.
- Database connection behaviour during termination.