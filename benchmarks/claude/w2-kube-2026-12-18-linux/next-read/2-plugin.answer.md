I have all the evidence I need and am writing the memo now.

# Decision memo: six-replica API on Kubernetes v1.32

**Overall verdict: do not approve as proposed.** Four parts of the design rest on assumptions the docs contradict:
- the PDB does not protect rolling updates;
- `maxUnavailable: 2` lets availability fall to 4;
- 30 seconds is a default, not a promise that requests finish;
- base64 Secrets in Git are not protected.

Each answer below is labelled as a **guarantee** (the docs promise it), a **configuration** choice, a **prerequisite**, or **not established** by the docs. All paths are under `docs/`.

---

### 1. Does the PDB guarantee five available replicas?
No, in none of the three cases.

- **Node failure.** This is an involuntary disruption (`concepts/workloads/pods/disruptions.md:23-36`). PDBs cannot prevent these, although the lost Pods do count against the budget (`disruptions.md:130-131`). If the failed node hosts two replicas, availability drops to 4.
- **Node drain.** `kubectl drain` uses the Eviction API, which respects PDBs. Evictions may be rejected and retried until a timeout (`disruptions.md:107-117`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time (`disruptions.md:119-122`). If one replica is already unhealthy, the drain stalls; the docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:138-141`). Deleting Pods or Deployments bypasses the PDB entirely (`disruptions.md:61-64`).
- **Rolling update.** Deployments are not limited by PDBs during rolling updates. Instead, the Deployment's own spec controls failure handling (`disruptions.md:133-136`). `maxUnavailable` is an absolute number or a rounded-down percentage (default 25%) (`concepts/workloads/controllers/deployment.md:1191-1199`). So `maxUnavailable: 2` allows 4 available Pods, which conflicts with the PDB's intent.

**Recommendation (configuration):** `maxUnavailable: 0` and `maxSurge: 1`. `maxUnavailable` may be 0 only if `maxSurge` is not 0 (`deployment.md:1194`). Budget for the extra resources: terminating Pods are not counted as available, so usage can exceed `replicas + maxSurge` until their grace period ends (`deployment.md:327-332`).

### 2. Spreading replicas across zones
Use `maxSkew: 1`, `topologyKey: topology.kubernetes.io/zone`, and `whenUnsatisfiable: DoNotSchedule` (configuration).

- **topologyKey:** a node label. Nodes with the same label value form one domain, so with this key each zone is a domain (`reference/kubernetes-api/workload-resources/pod-v1.md:226`).
- **maxSkew with DoNotSchedule:** the maximum allowed difference between a domain's matching Pod count and the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:82-91`). A Pod that cannot satisfy this stays Pending (`topology-spread-constraints.md:292-295`).
- **ScheduleAnyway:** only prefers less-loaded domains, and that preference is weighed against other scoring factors (`topology-spread-constraints.md:92-93, 350-354`).

**Zone outage (not established):**
- Spread is not re-guaranteed when Pods are removed (`topology-spread-constraints.md:607-611`).
- Zones are discovered from existing nodes. A zone scaled to zero nodes is not considered until it has a node again (`topology-spread-constraints.md:614-623`).

The docs do not say whether replacement Pods for a lost zone will be scheduled or stay Pending under DoNotSchedule. That must be tested.

### 3. Probes for slow startup
- **Startup probe:** size it so `failureThreshold × periodSeconds` covers the worst-case startup time (example: 30 × 10 s = 300 s). If it never succeeds, the container is killed and its restart policy applies (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **Other probes wait:** all other probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:491-496`). Liveness and readiness delays only begin after that (`configure-liveness-readiness-startup-probes.md:398-402`).
- **When traffic stops:** a failing readiness probe removes the Pod's IP from all matching Services. Readiness defaults to `Failure` before the initial delay (`pod-lifecycle.md:484-489`; `configure-liveness-readiness-startup-probes.md:23-29`).
- **When the container restarts:** a failing liveness probe makes the kubelet kill the container (`pod-lifecycle.md:476-483`).
- **Recommendation:** give liveness a higher `failureThreshold` than readiness, so the Pod is marked not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).

### 4. Termination order — is 30 seconds enough?
- The Pod is marked Terminating with a deadline, and the kubelet runs `preStop` first. The default grace period is 30 s, and the grace-period clock includes `preStop`. If the hook is still running when the clock expires, it gets one extra 2 s. If `preStop` needs longer, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:584-600`).
- Next, SIGTERM is sent (or the image's STOPSIGNAL). When the grace period expires, SIGKILL goes to any remaining processes (`pod-lifecycle.md:572-576, 636-640`).
- At the same time, the Pod's endpoints stay in EndpointSlices but are marked terminating with `ready: false`, so load balancers stop sending regular traffic. Draining can check the `serving` condition (`pod-lifecycle.md:612-631`).

**Not guaranteed:** 30 s is a default, not a promise that requests complete. Long requests need a measured grace period.

### 5. Resources
- **CPU limits:** enforced by throttling; this is a hard cap (`concepts/configuration/manage-resources-containers.md:43-46`).
- **Memory limits:** enforced reactively with OOM kills, and only under memory pressure (`manage-resources-containers.md:48-54`).
- **Requests:** a container can use more than its request if the node has spare capacity (`manage-resources-containers.md:29-34`).
- **HPA dependency (prerequisite):** utilization is usage divided by request (`tasks/run-application/horizontal-pod-autoscale.md:257-275`). If any container lacks a CPU request, CPU utilization is undefined and the HPA takes no action on that metric (`horizontal-pod-autoscale.md:99-102`). Set CPU requests on every container, including sidecars.

### 6. HPA behaviour
- **Formula:** desired replicas = ceil(current × ratio), skipped within a 0.1 tolerance (`horizontal-pod-autoscale.md:131-149`).
- **Excluded Pods:** Pods being deleted are ignored, failed Pods are discarded, and Pods with missing metrics or not yet ready (for CPU) are set aside (`horizontal-pod-autoscale.md:154-165`).
- **Missing metrics:** assumed to be 100% of target when scaling down and 0% when scaling up. Not-yet-ready Pods count as 0% for scale-up. If the recomputed ratio reverses direction or falls within tolerance, nothing happens (`horizontal-pod-autoscale.md:167-196`).
- **Status can mislead:** the reported utilization is the raw value, not the adjusted one (`horizontal-pod-autoscale.md:198-202`).
- **Defaults:** the downscale stabilization window is 300 s. Scale-up has no window and can add up to 100% or 4 Pods per 15 s, whichever is more (`horizontal-pod-autoscale.md:457-486`).
- **Slow-startup tuning:** the readiness delay (30 s) and CPU initialization period (5 min) are controller flags (`horizontal-pod-autoscale.md:167-178`). Tuning them is cluster configuration.

### 7. Networking: least privilege
- **Prerequisite:** the network plugin must implement NetworkPolicy. Without it, policies have no effect (`concepts/services-networking/network-policies.md:47-49`).
- **Default is open:** with no policies, all traffic is allowed (`network-policies.md:210-212`).
- **Isolation:** a policy whose `policyTypes` includes Ingress or Egress isolates the Pods it selects in that direction. Rules are additive (a union), and reply traffic is allowed implicitly. A connection needs both the source's egress and the destination's ingress to allow it (`network-policies.md:53-81`).

**Plan (configuration):**
1. Default-deny ingress and egress (`network-policies.md:256-262`).
2. Allow ingress only from the client or ingress tier.
3. Allow API egress to the database port, plus matching ingress on the database side.
4. Allow egress to DNS. The cluster DNS Service is `kube-dns` on 53/UDP and 53/TCP (`tutorials/services/connect-applications-service.md:223-232`).

Deny guarantees cover TCP, UDP and SCTP only (`network-policies.md:266-279`).

### 8. Secrets
Base64 is **not** protection. It is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). By default Secrets are stored unencrypted in etcd. Anyone with API or etcd access can read them, and anyone who can create a Pod (or, indirectly, a Deployment) in the namespace can read any Secret there (`secret.md:36-41`).

Required steps (`secret.md:43-49`):
- Enable encryption at rest. The `identity` provider is a fallback that can read unencrypted data (`tasks/administer-cluster/encrypt-data.md:425-443`). Only newly written Secrets are encrypted, so verify with `etcdctl` (`tasks/administer-cluster/kms-provider.md:341-344`).
- Use least-privilege RBAC. `get`, `list` and `watch` all reveal Secret data (`reference/access-authn-authz/authorization.md:93-97`; `concepts/security/rbac-good-practices.md:95-98`). Boundaries within a namespace are weak (`rbac-good-practices.md:117-120`).

Committing base64 Secrets to Git puts them outside all of these controls. Remove them from Git.

### 9. Storage reclaim policy
- Dynamically provisioned PVs inherit the StorageClass's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`).
- Existing PVs must be "edited or patched after [they are] created" (`concepts/storage/persistent-volumes.md:203-210`). **Inference:** changing the class therefore does not change existing PVs; patch each PV.
- **Delete:** removes the PV and the external storage asset (`persistent-volumes.md:203-206`).
- **Retain:** after the PVC is deleted, the PV is "Released". It needs manual cleanup and asset deletion before reuse (`persistent-volumes.md:187-199`).
- **PVC deletion vs. StatefulSet deletion:** deleting or scaling down a StatefulSet does not delete its volumes, but deleting the PVCs may (`tutorials/stateful-application/cassandra.md:241-247`). The `whenScaled` default is Retain; `Delete` removes PVCs for excess Pods (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:143`).

For the database, use Retain.

### 10. Prioritized rollout checklist
1. Remove Secrets from Git. Enable and verify encryption at rest. Restrict Secret RBAC and Pod-creation RBAC (Q8).
2. Set the PDB to `minAvailable: 5` with the `AlwaysAllow` unhealthy-Pod eviction policy. Use rollout `maxUnavailable: 0`, `maxSurge: 1` (Q1).
3. Add zone spread: `maxSkew: 1`, zone key, DoNotSchedule (Q2).
4. Add the startup probe, then readiness, then liveness with a higher threshold (Q3).
5. Size `terminationGracePeriodSeconds` and `preStop` from measured request durations (Q4).
6. Set CPU and memory requests on all containers, check HPA status, and keep the 300 s downscale window (Q5–6).
7. Confirm the CNI enforces NetworkPolicy. Apply default-deny plus allows for DNS, database and ingress (Q7).
8. Set Retain on the StorageClass and patch existing PVs (Q9).
9. Test a drain, a node failure, a rollout and a zone outage in staging.

**Limits the docs do not guarantee (must be validated):**
- **Longest request time:** whether every request finishes within the grace period.
- **Zone loss:** whether replacement Pods schedule during a zone outage.
- **NetworkPolicy enforcement:** whether this cluster's CNI actually enforces policies.
- **External disruptions:** which voluntary disruptions the provider runs, such as autoscaler drains (`disruptions.md:77-85`).
- **Database:** connection-pool and failover behaviour, which these docs do not cover at all.