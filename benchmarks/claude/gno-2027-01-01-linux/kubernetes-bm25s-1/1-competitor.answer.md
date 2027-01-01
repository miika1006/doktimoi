# Decision memo: API Deployment design review (Kubernetes v1.32 docs)

**Verdict: do not approve as proposed.** The design has three problems. The PDB does not do what the team expects. `maxUnavailable: 2` goes below the availability target. Secrets in Git are only base64-encoded, not protected. The other items are configuration choices that still need testing. All paths below are relative to `/tmp/document-task-KMugrI/docs/`.

**Labels:** **[G]** documented guarantee · **[C]** configuration choice · **[P]** prerequisite · **[N]** not established by these docs.

### 1. Does the PDB keep five replicas available?
With 6 replicas and `minAvailable: 5`, the Eviction API allows one voluntary disruption at a time (`concepts/workloads/pods/disruptions.md:118-121`).
- **Node failure: no.** A PDB cannot prevent involuntary disruptions, though they still count against the budget **[G]** (`disruptions.md:26-34, 130-131`).
- **Node drain: yes, if the tool uses the Eviction API.** `kubectl drain` retries evictions that the PDB rejects (`disruptions.md:107-116`). By default, the drain waits for unhealthy Pods to become healthy. The docs recommend the `AlwaysAllow` unhealthy-pod eviction policy (`disruptions.md:138-141`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:62-65`).
- **Rolling update: no.** Rolling updates count against the budget, but Deployments are not limited by PDBs (`disruptions.md:133-136`). With `maxUnavailable: 2`, only 4 of 6 Pods may be available (`concepts/workloads/controllers/deployment.md:1191-1199`).

**Recommendation [C]:** use `maxUnavailable: 0` and `maxSurge: 1`. This is allowed because only one of the two may be 0 (`deployment.md:1194, 1203-1206`). Surge Pods need spare capacity, and the docs do not confirm that capacity exists **[N]**.

### 2. Spreading replicas across zones
- **Settings [C]:** `topologyKey: topology.kubernetes.io/zone`. The docs recommend the well-known label keys (`concepts/scheduling-eviction/topology-spread-constraints.md:206-214`). Nodes with the same value of the key form one domain (`:117-120`).
- **maxSkew:** the largest allowed difference between a zone's matching Pod count and the global minimum. It must be greater than 0 (`:82-91`). Use `maxSkew: 1`.
- **Rollout handling:** add `matchLabelKeys: [pod-template-hash]` so each revision is counted separately (`:142-160`).
- **DoNotSchedule vs ScheduleAnyway:** `DoNotSchedule` is the default and leaves Pods Pending if the constraint can't be met. `ScheduleAnyway` places them anyway but prefers nodes that reduce skew (`:124-126, 292-295`).
- **When a zone is unavailable:** the scheduler learns zones only from existing nodes. A zone scaled to zero nodes is ignored (`:614-619`). The docs do not guarantee balance after Pods are removed (`:607-608`). The exact outcome for replacement Pods during a zone outage is **[N]** and needs testing. With `DoNotSchedule`, replacements may stay Pending. With `ScheduleAnyway`, they pile into the remaining zones.

### 3. Probes for slow startup
- **Startup probe:** until it succeeds, all other probes are disabled. If it fails, the container is killed and handled by its restart policy (`concepts/workloads/pods/pod-lifecycle.md:492-497`). Set `failureThreshold × periodSeconds` to cover the worst-case startup; the example is 30 × 10 = 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`). Liveness and readiness delays start only after the startup probe succeeds (`…probes.md:398-400`).
- **Readiness probe (when traffic stops):** a failure removes the Pod from Service endpoints. Before the initial delay, readiness defaults to Failure (`pod-lifecycle.md:485-490`). It runs for the container's whole life (`…probes.md:360-362`). Checking back-end dependencies here is an option (`pod-lifecycle.md:524-528`).
- **Liveness probe (when a container restarts):** a failure kills the container (`pod-lifecycle.md:480-483`). Keep it shallow and leave its defaults alone (`pod-lifecycle.md:552-557`).

### 4. Termination order, and whether 30 s is enough
1. The grace-period countdown starts **before** the `preStop` hook runs (`reference/kubernetes-api/workload-resources/pod-v1.md`, PreStop field description; the search output shows no line number).
2. `preStop` runs. If it is still running when the grace period ends, the kubelet grants a one-time 2 s extension (`pod-lifecycle.md:591-601`).
3. SIGTERM goes to PID 1 in each container, in arbitrary order (`:603-610`).
4. At the same time, endpoints for the terminating Pod stay in EndpointSlices but are marked `ready: false`, so regular traffic stops. `serving` shows the real readiness (`:612-632`).
5. When the grace period expires, SIGKILL is sent (`:636-645`). The default grace period is 30 s (`:594`).

**30 s is not guaranteed to finish long requests [N].** If `preStop` needs more time, you must raise `terminationGracePeriodSeconds` (`:598-601`). Set it to at least the longest request time plus drain time, and measure it.

### 5. CPU and memory requests and limits
- **CPU limit:** a hard ceiling. The kernel throttles the container; it is not killed for using too much CPU (`concepts/configuration/manage-resources-containers.md:252-254, 275-276`).
- **CPU request:** a weighting when the node is contended, and the basis for scheduling (`:255-257, 232-236`).
- **Memory limit:** going over it triggers the kernel OOM killer. If PID 1 is killed, the container restarts (`:261-265`). A container above its memory request may be evicted when the node runs short of memory (`:271-273`).
- **Limit without a request:** the request is copied from the limit (`:63-67`).
- **Missing CPU request and HPA:** CPU utilization is undefined, so the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:91-101, 257-260`). **CPU requests are mandatory [P].**

### 6. HPA with missing metrics and not-yet-ready Pods
- The basic formula is `ceil(currentReplicas × current/desired)`, skipped within a 0.1 tolerance (`horizontal-pod-autoscale.md:131-147`).
- Pods being deleted are ignored and failed Pods are discarded. Pods with missing metrics, or Pods not yet ready when scaling on CPU, are set aside (`:153-165`). The readiness-related windows are 30 s and 5 min (`:167-178`).
- For missing metrics, the HPA assumes 100% of target when scaling down and 0% when scaling up. Not-yet-ready Pods count as 0% on scale-up. If the recalculated ratio reverses direction or falls within tolerance, nothing happens (`:183-197`).
- The downscale stabilization window picks the highest recommendation from the last 5 minutes by default (`:213-218`).

**Result:** actual scaling can differ from the raw ratio. Slow-starting Pods will dampen scale-up. Metrics Server has to be installed separately **[P]** (`:113-118`).

### 7. Replacing default-allow networking
- **Default:** Pods are non-isolated in both directions (`concepts/services-networking/network-policies.md:59, 67, 210-212`).
- **Isolation:** a policy that selects a Pod and lists `Ingress` or `Egress` in `policyTypes` isolates it in that direction (`:60-73`).
- **Additive:** policies never conflict; the allowed set is the union (`:75-77`).
- **Both ends:** a connection needs the sender's egress and the receiver's ingress to allow it (`:79-81`). The API→database path needs both sides.
- **Plan [C]:** default-deny ingress and egress (`:214-239`). Then allow ingress from the Service's clients, egress to the database port, and egress to DNS. These docs say nothing specific about DNS. Needing it follows from default-deny blocking all egress **[N]**.
- **CNI [P]:** without a network plugin that supports NetworkPolicy, policies have no effect (`:45-49, 92-94`).
- Whether source-IP rewriting by load balancers happens before or after policy processing is undefined (`:196-206`).

### 8. Is base64 enough for Secrets?
**No.** By default, Secrets are stored unencrypted in etcd. Anyone with API or etcd access can read them. Anyone who can create Pods, or even Deployments, in a namespace can read every Secret there (`concepts/configuration/secret.md:35-40`). By the same reasoning, anyone who can read the Git repo can read the base64 values **[inference]**. The required steps are encryption at rest, least-privilege RBAC, restricting access to specific containers, and considering an external secret store (`secret.md:42-48`). Encryption at rest is additional to any etcd or disk encryption. It does not cover mounted volumes (`tasks/administer-cluster/encrypt-data.md:12-31`). **Action:** take plaintext Secrets out of Git and restrict Pod and Deployment creation rights.

### 9. StorageClass reclaim policy
- **How PVs get their policy:** dynamically provisioned PVs get the class's `reclaimPolicy`, which defaults to `Delete`. Manually created PVs keep whatever they were given (`concepts/storage/storage-classes.md:126-135`).
- **Fixing existing PVs:** if the class doesn't match expectations, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:205-210`). So changing the class should not be assumed to change existing PVs. Patch each PV instead. The docs do not state this outright **[N]**.
- **Retain:** deleting the PVC leaves the PV "Released" with its data. Cleanup is manual (`persistent-volumes.md:185-199`).
- **Delete:** removes both the PV and the external storage asset (`:201-207`).
- **StatefulSet:** deleting or scaling down does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) needs a feature gate. It applies only to deletion or scale-down, not to node-failure replacement (`statefulset.md:387-423`).
- **Key distinction:** deleting a PVC triggers the PV reclaim policy. Deleting or scaling a StatefulSet affects PVCs only if a retention policy says so.

### 10. Prioritized rollout and validation checklist
1. **Secrets:** remove them from Git, enable encryption at rest, and tighten RBAC, including create rights for Pods and Deployments (Q8).
2. **Storage:** set database PVs and their StorageClass to `Retain`, and check each existing PV's policy (Q9).
3. **Resources:** set CPU and memory requests and memory limits. Confirm Metrics Server is present (Q5, Q6).
4. **Probes:** add startup, readiness, and liveness probes sized to measured startup time (Q3).
5. **Rollout and PDB:** use `maxUnavailable: 0` / `maxSurge: 1` with `minAvailable: 5`, the `AlwaysAllow` unhealthy-pod eviction policy, and confirm drain tooling uses the Eviction API (Q1).
6. **Zone spread:** add the topology constraints and test a zone-loss drill (Q2).
7. **Grace period:** raise `terminationGracePeriodSeconds` and add `preStop`. Load-test rollouts with long requests (Q4).
8. **Networking:** confirm the CNI enforces NetworkPolicy, apply default-deny plus the allow rules, then test DNS and database connections (Q7).

**Limits the docs don't guarantee; these need validation:**
- Whether long requests finish within the grace period (Q4).
- Whether surge capacity exists, and where replacements land during a zone outage (Q1, Q2).
- Whether the CNI actually enforces policy, and how source IPs are rewritten (Q7).
- How fast the HPA reacts with slow-starting Pods (Q6).
- How the database handles connection loss and Pod churn. Nothing in these docs covers that.