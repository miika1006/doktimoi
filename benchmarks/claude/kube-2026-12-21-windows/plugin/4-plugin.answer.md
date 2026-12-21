# Decision memo: Production API on Kubernetes v1.32

**Verdict:** Do not approve the design as written. Four parts conflict with what the docs say: the PDB/rollout combination, default-allow networking, base64 Secrets in Git, and inheriting the default `Delete` reclaim policy for database storage. The termination budget and the HPA inputs also need application-level validation. Each citation is `path:lines` under `docs/`. Labels used below: **Guarantee** (the docs state it), **Config** (a choice the team makes), **Prereq** (something that must already be in place), **Not established** (the docs don't say, or it is my inference).

---

### 1. Does `minAvailable: 5` keep five replicas available?

- **Node failure: no.** Hardware failure and node loss are *involuntary disruptions* (`concepts/workloads/pods/disruptions.md:23-34`). PDBs cannot prevent these, although they do count against the budget (`disruptions.md:130-131`). The PDB "does not truly guarantee" the count and protects only against voluntary evictions (`tasks/run-application/configure-pdb.md:148-164`). With two Pods per zone, losing one zone leaves four. (Inference.)
- **Node drain: yes, partially.** `kubectl drain` goes through the Eviction API and retries rejected evictions (`disruptions.md:107-116`). With 6 intended replicas and a minimum of 5, only one Pod can be evicted at a time (`disruptions.md:118-121`). If one Pod is already unhealthy, the drain stalls by default. The docs recommend `unhealthyPodEvictionPolicy: AlwaysAllow` (`disruptions.md:138-142`).
- **Rolling update: no.** Rollout Pods count against the budget, but Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability is only kept at or above desired minus 2, which is 4 (`reference/kubernetes-api/workload-resources/deployment-v1.md:107-110`).
- **Recommendation (Config):** `maxUnavailable: 0` with `maxSurge: 1`. `maxSurge` cannot be 0 when `maxUnavailable` is 0 (`deployment-v1.md:100-102`). Pair this with readiness gating (Q3) and enough spare cluster capacity to schedule the surge Pod.

### 2. How should replicas be spread across zones?

- Use `topologyKey: topology.kubernetes.io/zone`. Each distinct label value is one domain (`reference/kubernetes-api/workload-resources/pod-v1.md:222-226`; `concepts/scheduling-eviction/topology-spread-constraints.md:122-127`).
- **`maxSkew: 1`** caps the difference between any zone and the global minimum, giving 2/2/2 here (`topology-spread-constraints.md:82-93`).
- **`DoNotSchedule`** (the default) leaves a Pod Pending rather than violate the skew. **`ScheduleAnyway`** schedules the Pod anyway and only prefers lower skew, weighed alongside other scheduling priorities (`topology-spread-constraints.md:129-131`, `350-354`). Adding a second, node-level constraint is supported (`topology-spread-constraints.md:380-383`).
- **When a zone is unavailable:** the scheduler only knows zones from nodes that exist. A zone scaled to zero nodes is not considered (`topology-spread-constraints.md:607-623`). Under `DoNotSchedule`, replacement Pods may stay Pending if they would push the skew past the limit (`pod-v1.md:230-233`). Scaling down can leave Pods unbalanced, and nothing rebalances them automatically (`topology-spread-constraints.md:607-610`).
- **Recommendation:** zone constraint with `DoNotSchedule` and `maxSkew: 1`, plus a node-level constraint with `ScheduleAnyway`. Run a zone-loss drill to confirm the behaviour.

### 3. Which probes fit slow startup?

- **Startup probe.** Use the same check as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup time, e.g. 30 × 10 s = 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-348`).
- **When the other probes begin:** liveness and readiness are disabled until the startup probe succeeds once (`concepts/workloads/pods/pod-lifecycle.md:492-497`).
- **When a container restarts:** if the startup probe or the liveness probe fails, the kubelet kills the container and the restart policy applies (`pod-lifecycle.md:480-483`, `492-497`).
- **When traffic stops:** a failing readiness probe removes the Pod's IP from Service endpoints. Readiness starts as `Failure` before the initial delay (`pod-lifecycle.md:485-490`). It runs for the container's whole lifecycle and is independent of liveness (`configure-liveness-readiness-startup-probes.md:350-368`).
- **Recommendation:** give liveness a higher `failureThreshold` than readiness, so a Pod is pulled from traffic before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`). Keep the database out of the liveness check. (Inference: otherwise a database outage would restart every replica.)

### 4. Termination order, and whether 30 seconds is enough

1. The Pod is marked Terminating with a deadline. If a `preStop` hook is defined, it runs inside the 30 s default grace period (`pod-lifecycle.md:576-594`).
2. If `preStop` is still running when the period expires, the kubelet grants a one-off 2 s extension (`pod-lifecycle.md:596-601`).
3. SIGTERM (or the image's STOPSIGNAL) goes to process 1 in each container, in arbitrary order (`pod-lifecycle.md:567-572`, `603-610`).
4. At the same time, the control plane starts removing the Pod from EndpointSlices. Terminating endpoints show `ready=false` and expose a `serving` condition (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:102-117`).
5. When the grace period expires, SIGKILL goes to any process still running (`pod-lifecycle.md:637-640`).

**30 s is not guaranteed.** The `preStop` hook uses up the same budget, and the docs say to raise `terminationGracePeriodSeconds` if needed (`pod-lifecycle.md:598-601`). Drain evictions honour this setting (`disruptions.md:143-145`). Set it above the longest request time plus the `preStop` delay, and measure.

### 5. CPU and memory requests and limits

- **CPU limit:** enforced by throttling. **Memory limit:** enforced reactively by OOM kill, which happens only under memory pressure (`concepts/configuration/manage-resources-containers.md:43-55`).
- **Requests:** the scheduler places Pods by summed requests, not by actual usage (`manage-resources-containers.md:232-241`).
- **Effect on HPA:** if any container lacks the relevant request, Pod CPU utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-103`).
- **Recommendation (Config):** set CPU and memory requests on *every* container, including sidecars, and a memory limit. Whether to add a CPU limit, given throttling on long requests, needs load testing. **Not established.**

### 6. How the HPA treats missing metrics and not-ready Pods

- Pods being deleted are ignored, and failed Pods are discarded. Pods with missing metrics are set aside. For CPU, not-yet-ready Pods are also set aside (`horizontal-pod-autoscale.md:155-167`).
- Readiness windows are controlled by flags: 30 s initial-readiness delay and 5 min CPU initialization period (`horizontal-pod-autoscale.md:169-181`).
- Missing metrics are then counted as 100% of target on scale-down and 0% on scale-up. Not-ready Pods count as 0% on scale-up. If this reverses the direction or lands within the 0.1 tolerance, nothing happens. The status still reports the *original* average (`horizontal-pod-autoscale.md:146-149`, `183-202`).
- Default scale-down stabilization is 300 s. Scale-up has no window, and may add up to 100% or 4 Pods every 15 s, whichever is larger (`horizontal-pod-autoscale.md:461-486`).
- This is why actual scaling can differ from the raw ratio. Slow startup makes CPU set-asides more likely.

### 7. Least-privilege networking

- Without any policy, all traffic is allowed (`concepts/services-networking/network-policies.md:208-212`).
- A Pod becomes isolated for ingress or egress once any policy selects it with that `policyType`. Allow rules from multiple policies add up, and replies are allowed implicitly (`network-policies.md:59-65`).
- **Both ends matter:** the source's egress *and* the destination's ingress must allow a connection (`network-policies.md:79-81`).
- **Plan:** namespace-wide default-deny for both directions (`network-policies.md:256-262`). Then allow ingress from the ingress or load-balancer source, egress from the API to the database, and ingress on the database from the API.
- **DNS:** the docs show `kube-dns` serving on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:165-174`). An explicit egress allow for it is needed after default-deny. That rule is my inference; the docs give no DNS policy example.
- **Prereq:** a CNI plugin that implements NetworkPolicy. Without one, policies have no effect (`network-policies.md:47-49`). Only TCP, UDP and SCTP behaviour is defined (`network-policies.md:266-279`).

### 8. Is base64 enough for Secrets?

No. Base64 is an encoding, not encryption (`tasks/administer-cluster/encrypt-data.md:585-588`). By default Secrets are stored unencrypted in etcd. Anyone with API or etcd access can read them, and so can anyone who can create a Pod or Deployment in the namespace (`concepts/configuration/secret.md:36-41`).

Required steps:
- Encryption at rest (`secret.md:43-47`; `tasks/administer-cluster/securing-a-cluster.md:253-265`). Data written before it was enabled stays unencrypted until rewritten (`encrypt-data.md:139-143`).
- Least-privilege RBAC.
- Restricting workload creation, because that permission implicitly grants access to Secrets and to service accounts (`concepts/security/rbac-good-practices.md:102-120`).
- Moving Secret values out of Git. Committing them is equivalent to publishing them. (Inference.)

### 9. Reclaim policy

- Dynamically provisioned PVs take the StorageClass `reclaimPolicy` at creation, and the default is `Delete` (`concepts/storage/storage-classes.md:128-135`; `reference/kubernetes-api/config-and-storage-resources/storage-class-v1.md:93-95`).
- **Existing PVs:** the docs say a PV "must be edited or patched after it is created" if the class policy doesn't fit (`concepts/storage/persistent-volumes.md:203-210`). That changing the class leaves existing PVs untouched is my inference. The linked change-policy task page was not found in the index.
- **`Delete`:** deleting the PVC removes both the PV and the storage asset (`persistent-volumes.md:203-206`).
- **`Retain`:** the PV becomes "released" and is cleaned up manually (`persistent-volumes.md:187-199`).
- **PVC deletion vs. StatefulSet deletion or scaling:** deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:53-55`). `persistentVolumeClaimRetentionPolicy` (default `Retain`; needs the `StatefulSetAutoDeletePVC` feature gate) can delete PVCs. Whether the PV then survives depends on its reclaim policy (`statefulset.md:391-420`, `438-445`).
- **Recommendation:** use `Retain` for database volumes.

### 10. Prioritized rollout and validation checklist

1. Enable encryption at rest and rewrite existing Secrets. Remove Secrets from Git. Tighten RBAC, including who can create workloads. (Q8)
2. Set database PVs to `Retain` and verify each PV. Keep the retention policy at `Retain`. (Q9)
3. Set requests on every container and a memory limit. Confirm the HPA shows utilization. (Q5–6)
4. Add startup, readiness and liveness probes. (Q3)
5. Use `maxUnavailable: 0` / `maxSurge: 1`, keep the PDB at 5, and set `AlwaysAllow` for unhealthy Pod eviction. (Q1)
6. Add zone spread constraints. (Q2)
7. Size the grace period and `preStop` from measured request durations. (Q4)
8. Confirm the CNI enforces policy. Apply default-deny, then allows for clients, the database and DNS. Test both ends of each connection. (Q7)
9. Run drills: node drain, zone loss, rollout under load, and HPA scale-up/down.

**Limits these docs do not guarantee, which need validation:**
- Longest request time versus the grace period, and how long load balancers take to stop sending traffic.
- Worst-case startup time, which sets the startup-probe threshold.
- Spare capacity per zone for surge and replacement Pods under `DoNotSchedule`.
- That the CNI actually enforces NetworkPolicy, including DNS and database flows.
- How the database behaves through connection drops and failover.
- That the CSI driver supports the chosen reclaim behaviour, and that backups exist.