# Decision memo: API Deployment production readiness review (Kubernetes v1.32 docs)

**Verdict: do not approve the design as written.** Three of the proposed settings go against the documentation: `maxUnavailable: 2` combined with `minAvailable: 5`, default-allow networking, and base64 Secrets in Git. Two more need changes before rollout: the 30-second grace period for long requests, and the default `Delete` reclaim policy for the database storage. Each answer below is labelled: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs. Unlabelled reasoning is my inference. All paths are relative to `docs/`.

---

### 1. PDB `minAvailable: 5` across failure, drain and rollout

- **Node failure:** this is an involuntary disruption (`concepts/workloads/pods/disruptions.md:21-34`). **[G]** "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:130-131`). If one node runs two replicas and fails, availability falls to 4. The PDB cannot stop that.
- **Node drain:** this is voluntary. `kubectl drain` uses the Eviction API, which respects PDBs and retries rejected evictions (`disruptions.md:107-121`). **[G]** With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time (`disruptions.md:118-121`). By default a drain waits for unhealthy Pods to become healthy. The docs recommend the `AlwaysAllow` unhealthy-pod eviction policy (`disruptions.md:139-142`) **[C]**. Evicted Pods still honour `terminationGracePeriodSeconds` (`disruptions.md:144-146`).
- **Rolling update:** **[G]** Deployments "are not limited by PDBs when doing rolling upgrades", although those Pods do count against the budget (`disruptions.md:133-137`). `maxUnavailable: 2` lets available Pods fall to 4 (`concepts/workloads/controllers/deployment.md:1187-1199`).
- **Recommendation [C]:** use `maxUnavailable: 0, maxSurge: 1`. maxUnavailable may be 0 only if maxSurge is not 0 (`deployment.md:1194-1206`). This keeps at least 6 desired Pods available during the update. It also means a rollout needs spare capacity, and terminating Pods can push resource use above `replicas + maxSurge` (`deployment.md:327-332`). Before relying on this setting, validate rollout duration with the slow startup.

### 2. Zone spreading

- **Configuration [C]:** set `topologySpreadConstraints` with `topologyKey: topology.kubernetes.io/zone` (zone label inferred from the docs' examples), `maxSkew: 1`, and a `labelSelector` that matches the Deployment's Pods (`reference/kubernetes-api/workload-resources/pod-v1.md:209-238`).
- **maxSkew:** the largest allowed difference between the target domain and the global minimum. The default is 1, and 0 is not allowed. With 2/2/1 Pods and maxSkew 1, the next Pod can only go to the third zone (`pod-v1.md:217-221`).
- **DoNotSchedule (default) vs ScheduleAnyway:** DoNotSchedule leaves the Pod unscheduled if every placement would violate maxSkew. ScheduleAnyway schedules anyway and only prefers domains that reduce skew (`pod-v1.md:229-234`). That preference is also weighed together with other scheduling priorities (`concepts/scheduling-eviction/topology-spread-constraints.md:348-354`).
- **Zone unavailable:**
  - **[G]** The scheduler learns topology domains only from existing nodes. A node pool scaled to zero is not considered until it has a node (`topology-spread-constraints.md:605-623`).
  - **[G]** Nothing keeps the constraints satisfied when Pods are removed (`:607-608`).
  - **[N]** The docs here do not establish exactly how replacement Pods are placed while a zone's nodes are present but unhealthy. Test this with DoNotSchedule.
  - Inference: ScheduleAnyway favours availability during a zone loss, and DoNotSchedule favours strict balance.

### 3. Probes for slow startup

- **[G]** If a startup probe is defined, all other probes are disabled until it succeeds. A failing startup probe or liveness probe makes the kubelet kill the container under the restart policy. A failing readiness probe removes the Pod's IP from Service endpoints, and readiness defaults to `Failure` before the initial delay (`concepts/workloads/pods/pod-lifecycle.md:474-500`).
- **[C]** Size the startup probe so that `failureThreshold × periodSeconds` covers the worst-case startup. For example, 30×10 gives up to 300 s. Once it succeeds, the liveness probe takes over. If it never succeeds, the container is killed (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **When things happen:**
  - Traffic stops when readiness fails.
  - The container restarts when the startup or liveness probe fails.
  - Readiness and liveness checks begin only after the startup probe succeeds.

### 4. Termination order and the 30-second grace period

The documented sequence (`pod-lifecycle.md:584-646`):
1. The Pod is marked Terminating with its grace period.
2. The kubelet runs `preStop`. The default grace period is 30 s, and a one-time 2 s extension is possible.
3. TERM is sent to process 1 in each container, in arbitrary order when there are no sidecars.
4. When the grace period expires, SIGKILL is sent.

- **[G]** The grace-period countdown starts *before* `preStop` runs (`pod-v1.md:1700-1701`). Hook time therefore uses up part of the 30 s.
- **Endpoints, in parallel:** the control plane evaluates removing the Pod from EndpointSlices. Terminating endpoints have `ready=false`, so load balancers do not use them for regular traffic. Consumers can still read `serving` to drain connections (`pod-lifecycle.md:612-633`; `concepts/services-networking/endpoint-slices.md:86-117`).
- **Not guaranteed [N]:** 30 s does not guarantee that long requests finish. The docs say to raise `terminationGracePeriodSeconds` if `preStop` needs more time (`pod-lifecycle.md:598-601`). Measure the longest request and set preStop time plus drain time with margin.

### 5. CPU and memory resources and the HPA

- **[G]** CPU limits are enforced by throttling and are a hard limit. Memory limits are enforced reactively by OOM kills when the kernel detects memory pressure (`concepts/configuration/manage-resources-containers.md:36-54`).
- **[G]** If a limit is set without a request, and nothing applies a default request, the request is copied from the limit (`:62-66`).
- **[G]** HPA utilization is calculated as a percentage of the request. If any container lacks the request, utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **[C]** Set CPU requests on every container. Set memory limits deliberately.
- **[N]** The docs don't set CPU-limit values for slow startup. Throttling may lengthen startup, so validate the startup probe timing under the chosen limit.

### 6. HPA behaviour

- **[G] Missing metrics:** the average is recomputed assuming missing Pods use 100% of the target on scale-down and 0% on scale-up (`horizontal-pod-autoscale.md:184-187`).
- **[G] Not-yet-ready Pods:** on scale-up they are assumed to use 0%. If the recalculated ratio reverses direction or falls within tolerance, nothing scales (`:189-198`). Readiness uses a 30 s initial-readiness delay and a 5 min CPU-initialization period by default (`:167-179`). The reported status shows the *original* utilization (`:199-202`).
- **[G] Downscale stabilization:** the default window is 300 s. The HPA takes the highest recommendation within the window, and there is no stabilization for scale-up (`:213-218`, `:433-486`).
- **Why scaling differs from the raw ratio:** all of the above, plus scaling policies of 100% or 4 Pods per 15 s.
- **[P]** Metrics Server must be deployed separately (`:115-118`).

### 7. Least-privilege networking

- **[G]** Pods are non-isolated by default. A Pod becomes isolated for ingress or egress when any policy selects it with that `policyType`. Policies are additive (a union), and a connection needs both the source's egress and the destination's ingress to allow it (`concepts/services-networking/network-policies.md:51-81`).
- **[C]** Apply default-deny ingress and egress to the namespace (`network-policies.md:214-264`). Then allow:
  - ingress from the Service's clients on the API port;
  - egress from the API to the database port, plus matching database ingress;
  - DNS. A default-deny should be paired with a rule that allows DNS queries (`concepts/security/multi-tenancy.md:217-221`).
- An egress-only policy must declare `policyTypes: [Egress]` explicitly (`reference/kubernetes-api/policy-resources/network-policy-v1.md:53-67`).
- **[P]** Without a CNI plugin that supports NetworkPolicy, policies are ignored (`multi-tenancy.md:232-234`). Only TCP, UDP and SCTP are guaranteed to be denied (`network-policies.md:276-279`).

### 8. Secrets

- **[G] Base64 is not protection.** It is "obscured but not secret" (`concepts/configuration/secret.md:304-306`).
- **[G] Secrets are stored unencrypted in etcd by default.** Anyone with API or etcd access can read them, and anyone allowed to create Pods, even indirectly through Deployments, can read every Secret in the namespace (`secret.md:36-53`).
- **[C]/[P] Required steps:**
  - enable encryption at rest;
  - apply least-privilege RBAC;
  - restrict Secret access to specific containers;
  - consider an external secret store.
- For encryption at rest, `kms` is preferred over a raw key held in the config, which "only moderately improves" security (`tasks/administer-cluster/encrypt-data.md:355-367`). Remove the `identity` fallback only after verifying that all data is encrypted (`encrypt-data.md:617-634`).
- Remove plain Secret manifests from Git. Inference: Git access then amounts to Secret access.

### 9. Reclaim policy and storage

- **[G]** Dynamically provisioned PVs take the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`).
- **[G]** If the class was wrong, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`). Inference: changing the class affects only PVs provisioned afterwards, so patch existing PVs individually. The linked change-reclaim task page is not in this corpus.
- **[G] Retain vs Delete:**
  - *Retain:* after the PVC is deleted, the PV becomes "released" and needs manual cleanup. The storage asset survives even PV deletion.
  - *Delete:* removes both the PV and the external asset (`persistent-volumes.md:178-210`).
- **StatefulSet:**
  - **[G]** `persistentVolumeClaimRetentionPolicy` `whenDeleted`/`whenScaled` both default to `Retain`. They apply only when the StatefulSet is deleted or scaled down, not on node-failure replacement (`concepts/workloads/controllers/statefulset.md:387-436`). This is controlled by the `StatefulSetAutoDeletePVC` feature gate **[P]**.
  - Deleting a PVC triggers the PV reclaim policy. Deleting or scaling a StatefulSet does not delete PVCs by default.
- **[C]** Use `Retain` for the database class.

### 10. Prioritized rollout and validation checklist

1. Enable encryption at rest (KMS), tighten RBAC including Pod-create rights, and remove Secrets from Git (Q8).
2. Set `reclaimPolicy: Retain` and patch existing database PVs (Q9).
3. Confirm the CNI enforces NetworkPolicy, then apply default-deny plus allows for the API, database and DNS. Test both directions (Q7).
4. Set CPU requests on every container and deploy Metrics Server (Q5, Q6).
5. Add startup, readiness and liveness probes sized from measured startup time (Q3).
6. Raise the grace period above the longest request plus preStop time, and drain using `serving` (Q4).
7. Use `maxUnavailable: 0, maxSurge: 1`, and keep the PDB at 5 with `AlwaysAllow` (Q1).
8. Spread across zones with `maxSkew: 1`, choosing DoNotSchedule or ScheduleAnyway explicitly (Q2).
9. Run game days: a drain, a rollout, a node kill and a zone outage.

**Limits that still need application or cluster validation [N]:**
- **Request length vs. grace period:** the docs give no request-completion guarantee, so measure tail request duration.
- **Zone-loss placement and capacity:** spread constraints aren't maintained after Pods are removed, and empty node pools are invisible to the scheduler.
- **Node failure:** the PDB cannot keep 5 replicas available. Real capacity for N−1 zones has to be provisioned and tested.
- **CNI support:** NetworkPolicy and non-L4 protocol behaviour depend on the plugin.
- **Database consistency:** these docs establish nothing about the database's own consistency or failover, or about whether the application handles a SIGTERM drain correctly.