# Decision memo: production review of the API Deployment (Kubernetes v1.32 docs only)

**Verdict: do not approve as proposed.** Three parts of the design conflict with the documentation: the PDB and rollout settings work against each other, Secrets would be readable by anyone with access to Git, and dynamically provisioned storage would delete its volumes by default. Every path below is relative to the docs folder. Each finding is labelled **Guarantee** (the docs promise it), **Config** (a setting we choose), **Prereq** (something that must exist first) or **Not established** (the docs don't settle it).

---

**1. Does the PDB keep five Pods available?** No, not in all three cases.
- **Node failure:** **Guarantee (negative):** a PDB cannot prevent involuntary disruptions, though they count against the budget (`concepts/workloads/pods/disruptions.md:21-36`, `:128-129`). The docs say directly that a budget "does not truly guarantee" its number. A node can fail while the app is already at the minimum (`tasks/run-application/configure-pdb.md:148-155`).
- **Node drain:** **Guarantee (conditional):** drains go through the Eviction API. An eviction is allowed only if at least five healthy Pods remain afterwards (`configure-pdb.md:131-132`). `kubectl drain` retries rejected evictions until it succeeds or times out (`disruptions.md:110-119`). Without spare capacity a drain can block (`disruptions.md:190-232`). Deleting Pods or Deployments directly skips the PDB entirely (`disruptions.md:61-64`).
- **Rolling update:** **Guarantee (negative):** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-137`). With `maxUnavailable: 2`, only 4 of 6 Pods need to be available during the update (`concepts/workloads/controllers/deployment.md:1189-1202`). That is already below the PDB's five.
- **Recommended config:**
  - Rollout: `maxUnavailable: 0`, `maxSurge: 1` (both are valid as long as one of them is non-zero, `deployment.md:1194-1209`). Budget for extra resources, because terminating Pods are not counted toward availability while they shut down (`deployment.md:327-332`).
  - PDB: use `maxUnavailable: 1` rather than `minAvailable: 5`. The docs recommend `maxUnavailable` because it follows the controller's replica count as it changes (`configure-pdb.md:174-176`). If the HPA scales down to five Pods, `minAvailable: 5` would allow zero evictions, and the drain "never completes" (`configure-pdb.md:157-162`).
  - Set `unhealthyPodEvictionPolicy: AlwaysAllow` so unhealthy Pods don't stall drains (`disruptions.md:139-142`).

**2. How should replicas be spread across zones?**
- **Config:** add a spread rule with `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1` and `whenUnsatisfiable: DoNotSchedule`, and include `matchLabelKeys: [pod-template-hash]` (`concepts/scheduling-eviction/topology-spread-constraints.md:150-160`).
- What the fields mean:
  - `topologyKey` names a node label. Nodes with the same value of that label form one domain, such as one zone (`:118-123`).
  - With `DoNotSchedule`, `maxSkew` is the largest allowed gap between any zone's Pod count and the smallest zone's count.
  - `ScheduleAnyway` only prefers placements that reduce the gap (`:83-95`, `:124-126`).
  - If `DoNotSchedule` can't be satisfied, the Pod stays Pending (`:292-295`). The scheduler won't make an existing imbalance worse (`reference/kubernetes-api/workload-resources/pod-v1.md:230-233`).
- **If a zone is unavailable:**
  - **Not established / limits:** the scheduler learns which zones exist only from the nodes currently in the cluster. A zone scaled to zero nodes isn't counted at all (`topology-spread-constraints.md:614-619`).
  - Removing Pods doesn't keep the spread balanced (`:607-608`).
  - **Inference:** under `DoNotSchedule`, replacement Pods may stay Pending during a zone outage. Choose deliberately between holding capacity back and accepting skew with `ScheduleAnyway`.

**3. Which probes fit slow startup?**
- **Config:** a startup probe on the same endpoint as liveness, with `failureThreshold × periodSeconds` longer than the worst startup time. For example, 30 × 10 gives 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **Guarantee:** liveness and readiness probes stay disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:492-496`).
- When traffic stops: a failing readiness probe removes the Pod's IP from Service endpoints. The container keeps running (`pod-lifecycle.md:486-490`; `configure-liveness-readiness-startup-probes.md:412-424`).
- When a container restarts: after `failureThreshold` consecutive liveness or startup failures, honouring the grace period (`configure-liveness-readiness-startup-probes.md:412-418`).
- Give liveness a higher `failureThreshold` than readiness. The Pod then goes not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-22`).
- **Not established:** the actual startup time. Measure it.

**4. Termination order, and is 30 seconds enough?** Not guaranteed.
- **Guarantee — the sequence:**
  1. The Pod is marked Terminating and the grace-period clock starts (`pod-lifecycle.md:584-590`).
  2. The `preStop` hook runs inside that same window. If it runs past the window, the kubelet allows a one-off 2-second extension (`:592-602`).
  3. Containers receive SIGTERM, in arbitrary order (`:604-610`).
  4. At the same time, the endpoints are marked terminating with `ready=false`, so load balancers stop sending regular traffic. The `serving` condition shows whether the Pod is still actually ready (`:612-633`; `concepts/services-networking/endpoint-slices.md:86-117`).
  5. When the grace period expires, remaining processes get SIGKILL (`pod-lifecycle.md:637-641`).
- The default grace period is 30 s (`reference/kubernetes-api/workload-resources/pod-v1.md:277`). The docs say to set it longer than the expected cleanup time.
- **Config:** set `terminationGracePeriodSeconds` to at least preStop time + the longest request + drain time. 30 s holds only if requests finish within it.

**5. CPU and memory requests and limits**
- **Guarantee:**
  - CPU limits are enforced by throttling.
  - Memory limits are enforced by OOM kills, and only reactively, under memory pressure (`concepts/configuration/manage-resources-containers.md:43-54`).
  - If you set a limit without a request, the limit is used as the request (`:63-66`).
- **Guarantee for the HPA:** utilization is calculated against requests. If any container lacks a CPU request, utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-103`).
- **Config:** set a CPU request on every container, including sidecars. Set a memory limit sized from load testing.

**6. HPA behaviour**
- Base formula: `ceil(currentReplicas × current/desired)`. The HPA skips scaling when the ratio is within a tolerance of 0.1 (`horizontal-pod-autoscale.md:131-149`).
- Pods with missing metrics are set aside. Not-ready Pods, or Pods whose metric was taken before they became ready, are also set aside when scaling on CPU (`:154-165`).
- The ratio is then recomputed conservatively, which dampens scaling:
  - Missing metrics count as 100% of target when scaling down and 0% when scaling up.
  - Not-yet-ready Pods count as 0% when scaling up.
  - If the recomputed ratio reverses direction or falls within tolerance, nothing happens (`:184-197`).
- The readiness window is 30 s and the CPU initialization period is 5 min, both controller flags (`:167-178`).
- Default scale-down stabilization is 300 s. Scale-up has none, and can add up to 4 Pods or 100% every 15 s (`:455-486`).
- **Prereq:** a metrics API, usually Metrics Server, installed separately (`:114-119`).

**7. Least-privilege networking**
- **Prereq:** a network plugin that implements NetworkPolicy. Without one, policies have no effect (`concepts/services-networking/network-policies.md:45-49`).
- **Guarantee:**
  - Ingress and egress isolation are separate. A Pod becomes isolated in a direction once any policy selecting it lists that direction in `policyTypes`.
  - Allow rules from different policies add together, and replies to allowed connections are allowed (`:51-77`).
  - A connection needs both the source's egress and the destination's ingress to allow it (`:79-81`).
  - "Deny all" is guaranteed only for TCP, UDP and SCTP (`:265-279`). An egress-only policy must list `Egress` explicitly in `policyTypes` (`reference/kubernetes-api/policy-resources/network-policy-v1.md:66`).
- **Config:**
  - Default-deny for ingress and egress (`network-policies.md:254-262`).
  - Allow Service sources into the API on its port.
  - Allow API egress to the database port. The database also needs a matching ingress rule.
  - Allow DNS egress to `kube-dns` on port 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:158-171`).
- **Not established:** the NetworkPolicy page never mentions DNS (exact search: no line contains "DNS"), so the DNS rule is inference. `ipBlock` behaviour after source-NAT also varies by plugin (`network-policies.md:192-203`).

**8. Is base64 enough for Secrets?** No.
- **Guarantee:** base64 "is obscured but not secret" (`concepts/configuration/secret.md:304-305`). Secrets are stored unencrypted in etcd by default.
- Anyone who can create a Pod, or indirectly a Deployment, in a namespace can read every Secret in it (`secret.md:36-41`).
- **Config:**
  - Turn on encryption at rest (`secret.md:43-48`). A KMS provider is stronger than a key stored locally (`tasks/administer-cluster/encrypt-data.md:355-367`).
  - Grant least-privilege RBAC.
  - Don't commit Secret values to Git.
- **Note:** the built-in `edit` role can read Secrets and run Pods as any ServiceAccount (`reference/access-authn-authz/rbac.md:667-672`).

**9. Storage reclaim policy**
- **Guarantee:** dynamically provisioned PVs take the StorageClass `reclaimPolicy` when they are created. The default is `Delete` (`concepts/storage/storage-classes.md:126-135`).
- Existing PVs "must be edited or patched after" creation (`concepts/storage/persistent-volumes.md:201-210`). Changing the class therefore doesn't change PVs that already exist. That last step is inference from how the docs word this; the dedicated task page for changing a PV's reclaim policy isn't in the corpus.
- Retain vs Delete:
  - `Delete` removes the PV and the underlying storage asset.
  - `Retain` leaves the PV "Released"; the data must be cleaned up by hand (`persistent-volumes.md:186-199`).
- PVC deletion vs StatefulSet deletion:
  - Deleting a PVC triggers the reclaim policy. Deletion waits while a Pod is still using the PVC (`:123-136`).
  - Deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`).
  - The optional `persistentVolumeClaimRetentionPolicy` (default `Retain`) needs the `StatefulSetAutoDeletePVC` feature gate (`statefulset.md:387-421`).
- **Config:** use a `Retain` class for database data.

**10. Prioritized rollout and validation checklist**
1. Encrypt Secrets at rest (KMS), remove Secret values from Git, and tighten RBAC, including who can create Pods (Q8).
2. Create a `Retain` StorageClass and patch existing PVs (Q9).
3. Set CPU requests on all containers and a memory limit; confirm Metrics Server is installed (Q5, Q6).
4. Configure startup, readiness and liveness probes (Q3).
5. Set `preStop` and a measured grace period (Q4).
6. Rollout `maxSurge: 1`/`maxUnavailable: 0`; PDB `maxUnavailable: 1` with `AlwaysAllow`; reserve spare capacity (Q1).
7. Add the zone spread constraint (Q2).
8. Verify the CNI supports NetworkPolicy, then apply default-deny plus allows for Service, database and DNS (Q7).
9. Test: a drain under load, killing a node, a zone outage, a rollout during long requests, and an HPA scale event.

**Still needs validation; not guaranteed by these docs:**
- Worst-case startup time and longest request duration, which set the probe and grace-period values (Q3, Q4).
- Whether the CNI enforces NetworkPolicy, and how it handles DNS and NAT (Q7).
- Spare node capacity in each zone, and node-autoscaler awareness of zones (Q1, Q2).
- Encryption key and KMS operations (Q8).
- That the database tolerates failover and reconnect storms; the docs don't cover this at all.