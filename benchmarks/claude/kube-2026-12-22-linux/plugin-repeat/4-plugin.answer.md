Evidence is gathered; I'm writing the memo now.

# Decision memo: six-replica API on Kubernetes v1.32

**Scope and method.** This memo relies only on the local docs under `docs/`. Each claim is tagged as a **Guarantee** (the docs state it as behaviour), **Config** (a setting we choose), **Prereq** (something that must already be in place) or **Unestablished** (the docs don't establish it). Points I reasoned out rather than read are marked as inference.

**Bottom line:** Do not approve the design as written. Five of the proposals conflict with documented behaviour: `maxUnavailable: 2`, default-allow networking, base64 Secrets in Git, the default `Delete` reclaim policy, and a fixed 30 s grace period for long requests.

---

### 1. Does the PDB guarantee five replicas?
No. With 6 replicas and `minAvailable: 5`, the Eviction API allows only one voluntary disruption at a time (`concepts/workloads/pods/disruptions.md:117-120`).
- **Node failure (Guarantee: not protected).** This is an involuntary disruption (`disruptions.md:26-34`). PDBs cannot prevent these, although they count against the budget (`disruptions.md:130-131`). If one zone holds 2 Pods and that zone fails, 4 remain.
- **Node drain (Guarantee, with a Prereq).** `kubectl drain` evicts through the Eviction API and retries rejected requests (`disruptions.md:106-115`), so the PDB is honoured. Only tools that call that API respect PDBs (`disruptions.md:106-108`). Deleting Pods or Deployments directly bypasses PDBs (`disruptions.md:62-65`). The docs recommend setting the `AlwaysAllow` unhealthy-Pod eviction policy, because by default a drain waits for Pods to become healthy (`disruptions.md:138-141`).
- **Rolling update (Guarantee: not limited).** Rolling-update Pods count against the budget, but Deployments are not limited by PDBs during rolling upgrades (`disruptions.md:133-137`). The Deployment's own `maxUnavailable` decides instead, and `maxUnavailable: 2` allows 4 available Pods.
- **Recommendation (Config).** Use `maxUnavailable: 0` with `maxSurge: 1` (or 25%, which rounds up). Absolute values come from percentages by rounding down for `maxUnavailable` and up for `maxSurge`, and both cannot be 0 (`concepts/workloads/controllers/deployment.md:1189-1212`). This keeps availability at the desired count during the update, but only for Pods that are actually Ready.

### 2. Zone spreading
- `topologyKey` names a node label. Nodes that share its value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:116-121`).
- `maxSkew` is the largest allowed difference between a domain and the global minimum. Its default is 1, and the docs show the 2/2/1 example (`reference/kubernetes-api/workload-resources/pod-v1.md:222`).
- `whenUnsatisfiable`:
  - `DoNotSchedule` (the default) leaves the Pod unscheduled.
  - `ScheduleAnyway` schedules it while preferring placements with lower skew (`topology-spread-constraints.md:123-125`). That preference is weighed together with other scheduling priorities (`topology-spread-constraints.md:350-354`).
- `matchLabelKeys: [pod-template-hash]` makes each Deployment revision spread separately (`topology-spread-constraints.md:134-160`).
- **Config:** use zone `maxSkew: 1` with `DoNotSchedule`, and optionally a hostname constraint with `ScheduleAnyway`.
- **Zone unavailable.** The scheduler only learns about zones from the nodes that exist. A node group scaled to zero is not considered until it has at least one node (`topology-spread-constraints.md:614-619`). Spread is also not rebalanced automatically; the docs suggest a tool such as Descheduler (`topology-spread-constraints.md:610-611`).
- **Unestablished.** With `DoNotSchedule`, replacement Pods for a failed zone may stay Pending. This is inference from the definitions above. `minDomains` changes the skew calculation and works only with `DoNotSchedule` (`topology-spread-constraints.md:107-115`).

### 3. Probes for slow startup
- **Startup probe (Guarantee).** If a startup probe is set, all other probes are disabled until it succeeds. If it fails, the kubelet kills the container and the restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:494-498`).
- **Sizing (Config).** Set `failureThreshold × periodSeconds` to cover the worst-case startup. The docs' example uses 30 × 10 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-340`).
- **Readiness.** When it fails, the Pod's IP is removed from Service endpoints; this is when traffic stops. Readiness starts as `Failure` (`pod-lifecycle.md:485-490`).
- **Liveness.** When it fails, the container is restarted (`pod-lifecycle.md:480-483`).
- **Pattern.** Use the same cheap endpoint for liveness and readiness, but give liveness a higher `failureThreshold` so the Pod goes NotReady before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).
- **Unestablished.** Whether a liveness probe on a long-request API could kill a container that is busy but healthy depends on the application.

### 4. Termination order
Source for the sequence: `pod-lifecycle.md:559-640`.
1. **Grace-period clock.** Deleting the Pod records a "dead after" time, and the kubelet starts shutdown.
2. **preStop.** The `preStop` hook runs first. Its time counts within the grace period. If it is still running at expiry, the kubelet grants one 2 s extension (`:596-601`).
3. **SIGTERM.** TERM is then sent to process 1 in each container, in arbitrary order (`:571-573`, `:606-614`).
4. **Endpoints, in parallel.** At the same time, the control plane evaluates removing the Pod from its EndpointSlices. Terminating endpoints have `ready=false`, so load balancers stop sending regular traffic. `serving` can be used to drain connections (`:616-637`; `concepts/services-networking/endpoint-slices.md:104-106`).
5. **SIGKILL.** When the grace period expires, SIGKILL is sent to any processes still running.

Is 30 s enough? **Not guaranteed.** 30 s is only the default (`pod-lifecycle.md:590`). Evictions also honour `terminationGracePeriodSeconds` (`disruptions.md:142-145`).
- **Config:** set the grace period above the preStop time plus the longest request.
- **Unestablished:** how quickly endpoint removal reaches every proxy or load balancer.

### 5. Resources
- **CPU vs memory limits (Guarantee).** Pods may use more than their requests if the node has room. CPU limits are enforced by throttling and are hard limits (`concepts/configuration/manage-resources-containers.md:27-47`). Memory limits are enforced reactively by OOM kills, only under memory pressure (`manage-resources-containers.md:48-54`).
- **Missing CPU requests break HPA.** HPA utilization is measured against requests. If any container lacks the request, utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **Multi-container Pods.** Container usage is summed per Pod, which can hide one hot container. `ContainerResource` metrics address this (`horizontal-pod-autoscale.md:276-308`).
- **Config:** set a CPU request on every container, and set memory requests and limits.

### 6. HPA behaviour
- **Pods set aside.** Pods being deleted are ignored and failed Pods are discarded. Pods with missing metrics are set aside, as are CPU Pods that are not yet ready (`horizontal-pod-autoscale.md:155-165`).
- **"Not yet ready" timing.** The relevant flags default to 30 s (initial readiness delay) and 5 min (CPU initialization period) (`horizontal-pod-autoscale.md:167-179`).
- **Conservative recompute.**
  - Pods with missing metrics are assumed to use 100% of the target on scale-down and 0% on scale-up.
  - Not-yet-ready Pods are assumed to use 0% on scale-up.
  - If the recomputed ratio reverses direction or falls within the 0.1 tolerance, nothing happens (`horizontal-pod-autoscale.md:145-148`, `:184-197`).
  - The reported status still shows the original, unadjusted value (`:199-202`).
- **Downscale stabilization.** The default window is 300 s. Scale-up has no window and is limited to the larger of 100% or 4 Pods per 15 s (`horizontal-pod-autoscale.md:461-486`).
- **Prereq.** `metrics.k8s.io` is usually provided by Metrics Server, which must be deployed separately (`horizontal-pod-autoscale.md:114-118`).
- **Why scaling differs from the raw ratio:** the set-aside rules, tolerance, stabilization window, scaling policies and min/max replicas all intervene.

### 7. Least-privilege networking
- **Prereq.** Network policies need a network plugin that supports NetworkPolicy. Without one, the objects have no effect (`concepts/services-networking/network-policies.md:46-50`).
- **Isolation (Guarantee).** Ingress and egress isolation are separate. A Pod becomes isolated in a direction once any policy that selects it lists that direction in `policyTypes`. Allowed traffic is then the union of all applicable rules; policies are additive and evaluation order doesn't matter. A connection needs both the source's egress and the destination's ingress to allow it (`network-policies.md:52-81`).
- **Exceptions.** Traffic from the Pod's own node is always allowed (`network-policies.md:32-36`, `:69-71`).
- **Config:**
  - Add a namespace default-deny for both directions (`network-policies.md:256-262`).
  - Allow ingress only from the client or ingress Pods.
  - Allow egress only to the database's Pod, namespace or IP block and port.
  - Make sure the database side's ingress also allows the API.
- **DNS (Unestablished).** The docs I retrieved don't give a DNS rule. By inference, default-deny egress blocks name resolution unless you explicitly allow egress to the cluster DNS Pods.

### 8. Secrets
Base64 is not protection. Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and so can anyone allowed to create Pods or Deployments in the namespace (`concepts/configuration/secret.md:35-41`). Base64 is "obscured but not secret" (`secret.md:305-307`).
- **Config/Prereq:**
  - Enable encryption at rest (`secret.md:43-47`; `tasks/administer-cluster/encrypt-data.md:12-17`), and encrypt etcd backups (`tasks/administer-cluster/securing-a-cluster.md:253-262`).
  - Give least-privilege RBAC on Secrets.
  - Restrict Pod and workload creation. Creating a workload implicitly grants access to the namespace's Secrets and to any of its ServiceAccounts (`concepts/security/rbac-good-practices.md:102-120`).
- **Unestablished.** The docs don't cover keeping Secrets in Git. Treat the committed base64 values as plaintext that has been exposed.

### 9. Storage reclaim
- **Delete is the default (Guarantee).** Dynamically provisioned PVs inherit the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`). `Delete` removes both the PV and the external storage asset (`concepts/storage/persistent-volumes.md:203-210`).
- **Existing PVs.** The docs say the PV "must be edited or patched after it is created" (`persistent-volumes.md:206-210`). By inference, changing the StorageClass does not rewrite existing PVs; patch each PV.
- **Retain.** Deleting the PVC leaves the PV in a "Released" state with its data. Reclaiming it is manual: delete the PV, clean up the data, then delete the asset (`persistent-volumes.md:187-199`).
- **StatefulSets.** Scaling down does not delete PVCs (`tasks/run-application/run-replicated-stateful-application.md:457-459`). `persistentVolumeClaimRetentionPolicy` has separate `whenDeleted` and `whenScaled` settings, both defaulting to `Retain`, and requires the `StatefulSetAutoDeletePVC` feature gate (`concepts/workloads/controllers/statefulset.md:387-422`). A Pod replaced after node failure keeps its PVC (`statefulset.md:417-421`).
- **PVC deletion vs StatefulSet deletion.** Deleting a PVC triggers the PV's reclaim policy. Deleting or scaling the StatefulSet doesn't touch PVCs unless the retention policy says `Delete`.

### 10. Prioritized rollout and validation checklist
1. **Secrets:** rotate the credentials that were committed to Git, enable encryption at rest, and tighten RBAC and Pod-creation rights (Q8).
2. **Storage:** set database PVs to `Retain` and confirm with `kubectl get pv`. Use a `Retain` StorageClass for new volumes (Q9).
3. **Rollout strategy:** `maxUnavailable: 0`, `maxSurge: 1`. Keep the PDB, and set `unhealthyPodEvictionPolicy: AlwaysAllow` (Q1).
4. **Probes:** a startup probe sized to the measured worst-case startup, readiness on a cheap endpoint, and a more tolerant liveness probe (Q3).
5. **Termination:** a preStop hook, and a grace period greater than the preStop time plus the longest request (Q4).
6. **Resources and HPA:** CPU requests on every container, Metrics Server deployed, then review HPA behaviour (Q5–6).
7. **Spreading:** a zone topology spread constraint. Consider 9 replicas so that losing a zone still leaves at least 5 (inference: 2 per zone × 2 zones = 4) (Q2).
8. **Networking:** confirm the CNI enforces NetworkPolicy, then apply default-deny plus explicit allows, including DNS (Q7).
9. **Validate in staging:** drain a node, run a rollout under load, cordon a whole zone, and test that the database deny rule actually blocks traffic.

**Limits that still need application or cluster validation:**
- The real worst-case startup time and longest request duration.
- How fast endpoint removal reaches proxies and load balancers.
- Whether the CNI enforces NetworkPolicy, and how DNS egress must be allowed.
- Whether autoscaled clusters bring up a zone that has scaled to zero nodes.
- Whether the database tolerates a surge of connections during rollouts.
- That the CSI driver honours `Retain`.