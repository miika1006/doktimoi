# Decision memo: production readiness review of the API Deployment (Kubernetes v1.32 docs only)

**Recommendation:** Don't approve the design yet. Five parts of it rely on guarantees the documents don't give:
- the PDB with `minAvailable: 5`;
- `maxUnavailable: 2` during rolling updates;
- the fixed 30-second grace period;
- default-allow networking;
- base64-encoded Secrets in Git.

Labels used below: **[G]** a documented guarantee, **[C]** a configuration choice, **[P]** a prerequisite, **[N]** something the docs don't establish. All paths are relative to `docs/`.

---

### 1. Does the PDB keep five replicas available?

No, not in any of the three cases.
- **Node failure:** "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" **[G]** (`concepts/workloads/pods/disruptions.md:131-132`). Hardware failure, a VM disappearing and a network partition are all involuntary (`disruptions.md:21-38`).
- **Node drain:** a drain uses the Eviction API, which refuses an eviction that would break the budget **[G]** (`disruptions.md:120-122`, `201-210`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time. If one Pod is already unhealthy, the drain stalls. The docs say a drain against a zero-eviction budget "never completes" (`tasks/run-application/configure-pdb.md:157-161`). They recommend the `AlwaysAllow` unhealthy-Pod eviction policy **[C]** (`disruptions.md:138-141`).
- **Rolling update:** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). So `maxUnavailable: 2` can drop the Deployment to 4 replicas no matter what the PDB says. The PDB is also only best-effort during preemption (`concepts/scheduling-eviction/pod-priority-preemption.md:230-238`).
- **Recommended rollout:** `maxUnavailable: 0` with `maxSurge: 1`. `maxUnavailable` defaults to 25% and can be 0 only if `maxSurge` isn't 0 **[C]** (`concepts/workloads/controllers/deployment.md:1189-1194`; example at `1280-1310`). Keep the PDB at `minAvailable: 5` or use `maxUnavailable: 1`. `maxUnavailable` and `minAvailable` can't both be set (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:63-65`).

### 2. Spreading replicas across zones

- **Fields:** use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`. With `DoNotSchedule`, `maxSkew` is the largest allowed difference from the "global minimum" **[G]** (`concepts/scheduling-eviction/topology-spread-constraints.md:86-92`). Nodes without the key are skipped (`:292-295`).
- **DoNotSchedule vs ScheduleAnyway:** `DoNotSchedule` is the default and leaves a Pod Pending if it can't place it evenly. `ScheduleAnyway` places the Pod anyway and only prefers lower skew (`:124-126`; `reference/kubernetes-api/workload-resources/pod-v1.md:230-232`).
- **Built-in defaults:** without your own constraints, the scheduler uses soft defaults: `maxSkew: 5` per zone and `ScheduleAnyway` (`:532-547`). That doesn't produce an even 2/2/2 spread.
- **When a zone is unavailable:** `DoNotSchedule` can leave replacement Pods Pending. `minDomains` (which requires `DoNotSchedule`) treats the global minimum as 0 when fewer domains are eligible (`:107-115`; `pod-v1.md:249`). How a lost zone interacts with node eligibility is not fully worked out in these docs **[N]**.
- **Recommendation:** zone `DoNotSchedule`/`maxSkew: 1` plus a hostname `ScheduleAnyway` constraint **[C]**. Accept that some Pods may stay Pending while a zone is down.

### 3. Probes for slow startup

- **Startup probe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time, using the same check as liveness (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-340`; for example 30×10 s). While a startup probe is defined, "All other probes are disabled … until it succeeds." If it fails, the kubelet kills the container and the restart policy applies **[G]** (`concepts/workloads/pods/pod-lifecycle.md:492-497`).
- **Readiness probe (when traffic stops):** when readiness fails, the Pod's IP is removed from every matching Service's endpoints. Readiness is `Failure` until the initial delay has passed (`:485-490`).
- **Liveness probe (when a container restarts):** when liveness fails, the container is killed and restarted (`:480-483`).
- **Recommendation:** keep liveness checks minimal. Don't include the database in liveness. Readiness can check dependencies (`:516-521`). Leave the default liveness settings in place and give the startup probe the long budget (`:540-552`).

### 4. Termination order and the 30-second grace period

- **Order:** the grace period starts counting *before* `preStop` runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1008`). The kubelet then runs `preStop`. If the hook is still running when the grace period ends, it gets one extra 2 seconds. After that, TERM goes to PID 1, and SIGKILL follows once the grace period has expired (`pod-lifecycle.md:573-604`, `634-640`). The default grace period is 30 s (`:594-595`).
- **Endpoints:** at the same time, the control plane marks the Pod's endpoints as terminating. Their `ready` is always false, and `serving` shows the Pod's actual readiness (`:606-630`; `concepts/services-networking/endpoint-slices.md:100-124`).
- **Is 30 s enough?** **No.** Long requests are cut off at SIGKILL. The docs say to raise `terminationGracePeriodSeconds` if `preStop` needs longer (`pod-lifecycle.md:598-601`). Evictions also honour the grace period (`disruptions.md:143-145`).
- **Not established [N]:** how quickly each load balancer stops sending traffic, and how long your requests actually take. Both need measuring.

### 5. Requests, limits, throttling and the HPA

- **CPU limits:** enforced by throttling, a hard kernel limit (`concepts/configuration/manage-resources-containers.md:43-46`). The security checklist warns that this "can have unintended effects on auto-scaling" (`concepts/security/security-checklist.md:142-148`).
- **Memory limits:** a container that keeps using more memory than its limit is terminated and then restarted (`tasks/configure-pod-container/assign-memory-resource.md:130-136`). Without a memory limit, it can use all of the node's memory and trigger the OOM killer (`:304-309`).
- **Missing CPU requests and the HPA:** utilization is current usage divided by the request (`tasks/run-application/horizontal-pod-autoscale.md:263-274`). If any container lacks a CPU request, utilization "will not be defined and the autoscaler will not take any action" for that metric **[G]** (`:99-101`).
- **Recommendation:** set CPU and memory requests on every container, including sidecars **[C]**.

### 6. HPA behaviour

- **Missing metrics and not-yet-ready Pods:** Pods with missing metrics, and Pods that aren't ready yet, are set aside (`horizontal-pod-autoscale.md:160-165`). Missing metrics are then counted as 100% of the target for scale-down and 0% for scale-up. Not-yet-ready Pods are counted as 0% for scale-up (`:183-191`).
- **Readiness windows:** both are flag-controlled: 30 s initial readiness delay and a 5-minute CPU initialization period (`:167-178`). This matters for slow startup.
- **Why scaling differs from the raw ratio:** if the recomputed ratio reverses direction or falls within tolerance, the HPA doesn't scale. The status still reports the original average (`:193-202`).
- **Downscale stabilization:** 300 s by default. The HPA takes the highest recommendation within that window (`:213-218`, `461-482`).

### 7. Least-privilege networking

- **Today:** with no policies, all traffic is allowed (`concepts/services-networking/network-policies.md:208-212`).
- **Plan:** add a default-deny for both ingress and egress (`:254-262`), then allow only specific paths: clients → API on its port, and API → database on its port.
- **How the rules combine:** a Pod becomes isolated in a direction only when a policy selects it with that `policyType` (`:59-65`, `109-113`). Policies are additive (a union) and never conflict. Both the source's egress and the destination's ingress must allow a connection (`:73-81`).
- **DNS:** these documents don't specifically address DNS. *Inference:* under egress default-deny, name lookups need an explicit egress allow to the cluster DNS Pods.
- **Plugin support [P]:** without a NetworkPolicy-capable plugin, policies "have no effect" (`:45-49`). Only TCP, UDP and SCTP are guaranteed. ICMP and similar protocols are undefined (`:275-279`). Node traffic is always allowed (`:34-36`).

### 8. Secrets

- **Base64 is not enough.** Base64 is just an encoding: the API returns values as plain base64 (`tasks/administer-cluster/encrypt-data.md:579-588`). Secrets are stored unencrypted in etcd by default (`concepts/configuration/secret.md:35-37`).
- **Required steps:** enable encryption at rest, use least-privilege RBAC, restrict which containers see Secrets, and consider an external secret store (`secret.md:43-50`).
- **Existing Secrets:** they stay unencrypted until rewritten, so verify every one before removing `identity` (`encrypt-data.md:627-634`).
- **RBAC detail:** `list`/`watch` reveal Secret contents just as `get` does (`concepts/security/rbac-good-practices.md:93-98`).
- **Why Pod-create matters:** anyone who can create Pods, or a Deployment, can read any Secret in the namespace (`secret.md:38-40`). They also get the API access of any service account there (`rbac-good-practices.md:100-108`).
- **Git:** *inference*: base64 values in Git are effectively plaintext. Keep them out of the repository.

### 9. Storage reclaim policy

- **Effect of changing the StorageClass:** dynamically provisioned PVs take the class's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`). Otherwise, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-209`). *Inference:* changing the class doesn't rewrite existing PVs, so patch each PV.
- **Delete:** removes both the PV and the backing storage asset (`persistent-volumes.md:201-206`; finalizer at `:325-328`).
- **Retain:** keeps the PV in a "Released" state and the storage asset until it's cleaned up by hand (`:185-199`).
- **StatefulSet deletion or scale-down:** this does *not* delete volumes (`concepts/workloads/controllers/statefulset.md:47-54`). The exception is `persistentVolumeClaimRetentionPolicy` (feature gate; default `Retain`), which applies only to deletion and scale-down, not to node-failure replacement (`:387-425`).
- **Deleting the PVC itself:** this may delete data, depending on the reclaim policy (`tutorials/stateful-application/cassandra.md:239-247`).
- **Recommendation:** use `Retain` for database volumes **[C]**.

### 10. Prioritized rollout and validation checklist

1. **Secrets:** enable encryption at rest and verify it. Remove Secrets from Git. Tighten RBAC, including who can create Pods or workloads (Q8).
2. **Storage:** set database PVs to `Retain` by patching them, and confirm (Q9).
3. **Rollout settings:** `maxSurge: 1`/`maxUnavailable: 0`. PDB `minAvailable: 5` with `AlwaysAllow` (Q1).
4. **Probes:** startup probe sized to the slowest measured startup. Readiness separate from liveness (Q3).
5. **Termination:** raise the grace period above preStop time plus the longest request time. Add a `preStop` delay (Q4).
6. **Resources:** requests on every container. Review whether CPU limits are needed. Memory limits (Q5).
7. **Spread:** zone spread with `maxSkew: 1` and `DoNotSchedule`. Rehearse losing a zone (Q2).
8. **Networking:** confirm the network plugin enforces NetworkPolicy. Apply default-deny, then the specific allows and DNS. Test both ends of each connection (Q7).
9. **Load test:** check HPA behaviour against the stabilization window and the readiness delays (Q6).

**Limits these documents do not guarantee:**
- the actual worst-case startup time and longest request time;
- how fast load balancers or kube-proxy drain endpoints;
- whether the network plugin enforces policy and allows DNS;
- whether the storage provisioner supports `Delete`/`Retain` as expected;
- whether there's enough spare capacity per zone to absorb a lost zone plus surge Pods;
- how the database handles connection churn and failover.