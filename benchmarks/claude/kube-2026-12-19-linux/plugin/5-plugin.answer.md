Search is done; I'm writing the memo now.

# Decision memo: API Deployment hardening review (Kubernetes v1.32 docs only)

**Verdict:** Do not approve as proposed. The PDB conflicts with the rollout settings. Several protections depend on prerequisites the design doesn't establish (a NetworkPolicy-capable CNI, encryption at rest, CPU requests). Some behaviour the team appears to expect, such as finishing requests in 30 s or keeping data when a reclaim policy changes, isn't guaranteed by the docs.

All paths below are relative to `docs/`.

---

### 1. Does the PDB guarantee five available replicas?

**No, not in any of the three cases.**

- **Node failure.** This is an involuntary disruption. PDBs "cannot be prevented" these, though such failures "do count against the budget" (`concepts/workloads/pods/disruptions.md:130-131`). A whole zone holding two replicas can leave four.
- **Node drain.** `kubectl drain` uses the Eviction API, which respects the PDB. Rejected evictions are retried until the Pods are gone or a timeout is reached (`disruptions.md:107-116`). With 6 replicas and a budget allowing 5, the Eviction API allows one voluntary disruption at a time (`disruptions.md:118-121`). This is a documented guarantee only for tools that use eviction. Deleting Pods or Deployments directly bypasses PDBs (`disruptions.md:62-65`).
  - Set the `AlwaysAllow` unhealthy-Pod eviction policy so misbehaving Pods don't block drains (`disruptions.md:138-141`).
  - If the budget ever equals the replica count, drains never complete (`tasks/run-application/configure-pdb.md:157-161`).
- **Rolling update.** Workload resources "are not limited by PDBs when doing rolling upgrades." Failure handling during updates is set in the workload spec (`disruptions.md:133-137`).
  - `maxUnavailable: 2` lets availability fall to 4 of 6.
  - `maxUnavailable` may be an absolute number or a percentage, rounded down. It cannot be 0 when `maxSurge` is 0, and it defaults to 25% (`reference/kubernetes-api/workload-resources/deployment-v1.md:108`).

**Recommendation (configuration choice):** use `maxUnavailable: 0` with `maxSurge: 1` (or more). This keeps the rollout itself consistent with the minAvailable 5 target, though it needs spare capacity for the surge Pod.

### 2. Spreading replicas across zones

- **maxSkew** is the allowed imbalance. With `DoNotSchedule`, it is the maximum difference between a domain's matching Pod count and the global minimum. With `ScheduleAnyway`, the scheduler only prefers placements that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:82-93`).
- **topologyKey** is a node label. Nodes with the same label value form one domain (`topology-spread-constraints.md:119-124`).
- **whenUnsatisfiable:** `DoNotSchedule` is the default and refuses to schedule. `ScheduleAnyway` schedules anyway while minimising skew (`topology-spread-constraints.md:126-128`).
- **minDomains** works only with `DoNotSchedule`. When fewer eligible domains exist than `minDomains`, the global minimum is treated as 0 (`topology-spread-constraints.md:95-117`).

**Recommendation:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, which gives 2/2/2. Unsatisfiable constraints leave Pods `Pending` (`topology-spread-constraints.md:413-420`).

**Not established by the retrieved docs:** exactly how replacements behave when a whole zone is down. *Inference:* `DoNotSchedule` may leave replacements Pending, so the service stays at four replicas. `ScheduleAnyway` lets them land in the surviving zones. Choose deliberately and test it.

### 3. Probes for slow startup

- **Startup probe.** While a startup probe is defined, all other probes are disabled until it succeeds. If it fails, the container is killed and restarted according to `restartPolicy` (`concepts/workloads/pods/pod-lifecycle.md:491-498`).
  - Size it as `failureThreshold × periodSeconds` against the worst-case startup time. For example, 30×10 s = 300 s, after which "the container is killed" (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:322-347`).
  - Liveness and readiness delays don't begin until the startup probe succeeds (`…-probes.md:398-402`).
- **Readiness controls traffic.** Before its first check, readiness defaults to `Failure`. A failing readiness probe removes the Pod IP from the endpoints of every matching Service (`pod-lifecycle.md:485-490`; `…-probes.md:23-29`).
- **Liveness controls restarts.** A failing liveness probe means the kubelet kills the container (`pod-lifecycle.md:479-483`).
- Readiness and liveness are independent of each other (`…-probes.md:364-368`).

**Recommendation:** use startup + readiness + liveness. Point liveness at a cheap check that long requests won't make fail. *Inference:* a liveness probe that fails during long requests would restart healthy Pods.

### 4. Termination order, and whether 30 s is enough

1. The Pod is marked terminating. The kubelet runs `preStop` first. The default `terminationGracePeriodSeconds` is 30 s.
2. If `preStop` is still running when the grace period expires, the kubelet gives a one-off 2 s extension. If `preStop` needs longer, you must raise the grace period (`pod-lifecycle.md:584-601`).
3. TERM is then sent to PID 1 of each container, in arbitrary order (`pod-lifecycle.md:603-609`).
4. **At the same time**, the control plane removes the Pod from service. Its endpoints stay in EndpointSlices but are marked terminating with `ready: false`, so load balancers stop sending regular traffic. The `serving` condition reflects whether the Pod can still drain traffic (`pod-lifecycle.md:611-632`).
5. When the grace period expires, SIGKILL is sent to anything still running (`pod-lifecycle.md:636-640`; also `pod-lifecycle.md:571-576`).
6. Evictions honour `terminationGracePeriodSeconds` (`disruptions.md:143-145`).

**Is 30 s guaranteed to finish requests? No.** One 30 s clock covers `preStop` plus SIGTERM handling, and long requests are killed when it runs out. Set the grace period above the longest request plus drain time, and validate that.

### 5. CPU, memory, and HPA

- **Requests:** a container may use more than it requests when the node has spare capacity (`concepts/configuration/manage-resources-containers.md:29-34`).
- **CPU limit:** a hard limit enforced by throttling (`manage-resources-containers.md:42-46`).
- **Memory limit:** enforced reactively by kernel OOM kills, only under memory pressure (`manage-resources-containers.md:48-54`).
- **In practice:** CPU overuse means slowdown; memory overuse can mean a killed container and interrupted long requests.
- **HPA needs requests:** utilization is calculated as a percentage of the request. If any container lacks the relevant request, "CPU utilization for the Pod will not be defined and the autoscaler will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-102`). Set CPU requests on **every** container. An `AverageValue` target is an alternative (`tasks/run-application/horizontal-pod-autoscale-walkthrough.md:269-271`).
- **Metrics Server is a prerequisite.** The `metrics.k8s.io` API is "usually provided by" Metrics Server, which "needs to be launched separately" (`horizontal-pod-autoscale.md:113-118`).

### 6. HPA with missing metrics and not-ready Pods

- Pods being deleted are ignored, and failed Pods are discarded.
- For CPU scaling, Pods with missing metrics or not-yet-ready Pods are set aside (`horizontal-pod-autoscale.md:154-166`).
- The readiness timing heuristics are controlled by flags. The initial-readiness delay defaults to 30 s and the CPU initialization period defaults to 5 min (`horizontal-pod-autoscale.md:168-179`).
- **Missing metrics** are assumed to be 100% of target when scaling down and 0% when scaling up. **Not-ready Pods** are assumed to be 0% when scaling up. The ratio is then recomputed. If the direction reverses or the result falls within tolerance, nothing happens. Status still reports the original average (`horizontal-pod-autoscale.md:183-202`).
- **Default behaviour:** scale-down uses a 300 s stabilization window and may remove up to 100% of Pods per 15 s. Scale-up has no window and adds up to the larger of 4 Pods or 100% per 15 s (`horizontal-pod-autoscale.md:461-486`).

Scaling therefore differs from the raw ratio. Slow startup lengthens how long Pods are treated as not ready.

**Recommendation:** set HPA `minReplicas` to at least 6, which keeps the PDB meaningful. *Inference:* below that, the PDB's minAvailable 5 would leave no room for voluntary evictions.

### 7. Least-privilege networking

- **Isolation is per direction.** A Pod becomes isolated for ingress or egress only when a policy that selects it lists that direction in `policyTypes`. Once isolated, only listed connections are allowed (ingress also allows traffic from the Pod's own node), and reply traffic is implicitly allowed (`concepts/services-networking/network-policies.md:59-73`).
- **Policies are additive.** They form a union, so order doesn't matter.
- **Both ends must agree.** A connection needs the source's egress **and** the destination's ingress to allow it (`network-policies.md:75-81`).
- **Plan:**
  1. Default-deny all ingress and egress (`network-policies.md:256-262`).
  2. Allow DNS for all Pods, as recommended (`concepts/security/multi-tenancy.md:215-220`).
  3. Allow ingress to the API only from the Service's clients.
  4. Allow egress from the API only to the database port.
  5. Allow the database's ingress from the API.
- **Prerequisite:** without a CNI that supports NetworkPolicy, "NetworkPolicy resources will be ignored" (`multi-tenancy.md:231-234`; `concepts/security/security-checklist.md:54-58`).

### 8. Is base64 enough for Secrets?

**No.** Base64 "is obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and so can anyone allowed to create Pods, including indirectly by creating a Deployment (`secret.md:35-40`).

**Required controls:**
- Encryption at rest
- Least-privilege RBAC
- Restricting Secrets to specific containers
- Considering external secret stores (`secret.md:42-48`; `security-checklist.md:248-268`)

**Why Pod creation matters:** permission to create workloads implicitly grants access to the namespace's Secrets and to the API access of any ServiceAccount there (`concepts/security/rbac-good-practices.md:102-120`).

Remove plaintext Secret manifests from Git. *Inference:* anything committed to Git is readable by anyone with repo access, whatever the cluster's RBAC.

### 9. Reclaim policy and StatefulSets

- **Existing PVs aren't changed.** Dynamically provisioned PVs take the class's `reclaimPolicy` when they are created, and it defaults to `Delete`. Manually created PVs keep the policy they were given (`concepts/storage/storage-classes.md:126-135`). Existing PVs must be "edited or patched" individually (`concepts/storage/persistent-volumes.md:203-210`). *Inference:* changing the StorageClass therefore doesn't protect existing data.
- **Retain vs Delete:**
  - `Retain`: after the PVC is deleted, the PV is "released" and its data stays. Reclaiming it is manual (`persistent-volumes.md:187-199`).
  - `Delete`: removes the PV and the external storage asset (`persistent-volumes.md:203-206`).
- **PVC deletion vs StatefulSet deletion or scaling:** reclaim policy acts when a **PVC is deleted**. Deleting or scaling down a StatefulSet doesn't delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, both default `Retain`) can change that (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:132-145`).
  - Its docs say it needs the `StatefulSetAutoDeletePVC` feature gate (`statefulset.md:391-398`).
  - It applies only to deletion or scale-down, not to Pod replacement after a node failure (`statefulset.md:417-421`).

**Recommendation:** use `Retain` for the database's volumes and patch existing PVs.

### 10. Prioritized rollout and validation checklist

1. **Secrets:** enable encryption at rest, purge Secrets from Git, tighten RBAC including create rights on Pods and Deployments (Q8).
2. **Storage:** confirm the CNI enforces NetworkPolicy, then apply default-deny plus allows for DNS, API ingress, and database egress and ingress on both ends (Q7). Separately, patch database PVs to `Retain` and verify each one (Q9).
3. **Rollout:** set `maxUnavailable: 0`, `maxSurge: 1`, PDB `minAvailable: 5` with `AlwaysAllow`, and HPA `minReplicas` of at least 6 (Q1, Q6).
4. **Placement:** add a zone spread constraint with `maxSkew: 1`, choosing between `DoNotSchedule` and `ScheduleAnyway` explicitly (Q2).
5. **Probes:** a startup probe sized to the worst-case start, a readiness probe, and a lightweight liveness probe (Q3).
6. **Resources and HPA:** CPU requests on every container, memory limits, and Metrics Server present (Q5).
7. **Termination:** raise the grace period above the longest request, and add `preStop` if needed (Q4).
8. **Rehearse:** run a drain, a rollout, and a simulated zone loss under load.

**Limits that still need validation in the application or cluster:**
- **Request duration:** the true longest request and the drain time. No grace period guarantees completion (`pod-lifecycle.md:636-640`).
- **Startup time:** the actual worst-case startup used to size the probe (`…-probes.md:343-347`).
- **Spare capacity:** whether there is room for surge Pods, and for spreading Pods when one zone is down. Not established by these docs.
- **Cluster behaviour:**
  - Whether the CNI really enforces NetworkPolicy (`multi-tenancy.md:231-234`).
  - Whether provider automation uses the Eviction API, since direct deletes bypass PDBs (`disruptions.md:62-65`).
  - Whether the `StatefulSetAutoDeletePVC` gate is enabled (`statefulset.md:391-398`).
- **Database:** failover and connection-pool behaviour. Not covered by these docs.