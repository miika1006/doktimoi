# Decision memo: six-replica API on Kubernetes v1.32

**Verdict: don't approve the design as proposed.** Three parts contradict the documentation: the PDB with rolling updates, the plain base64 Secrets in Git, and the default-allow networking. Several other parts depend on things the cluster or application must provide. All citations are line ranges from `qmd get` output, with paths relative to `/tmp/document-task-ZxohJ7/docs`.

Each point is labelled: **[G]** a documented guarantee, **[C]** a configuration choice, **[P]** a prerequisite, **[N]** something the docs do not establish.

---

**1. Does the PDB guarantee five available replicas?** No, not in any of the three cases.
- **Node failure:** **[G]** The docs say involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:130-131`). Losing one node can take you below five.
- **Node drain:** **[G]** `kubectl drain` uses the Eviction API, which respects the PDB. With 6 replicas and `minAvailable: 5`, only one eviction is allowed at a time. Rejected evictions are retried until a timeout (`disruptions.md:107-121`). Two caveats:
  - Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:62-65`).
  - "Healthy" means the Pod has `Ready=True` (`tasks/run-application/configure-pdb.md:236-240`).
  - **[C]** The docs recommend `unhealthyPodEvictionPolicy: AlwaysAllow` so a misbehaving Pod can't block a drain (`disruptions.md:138-141`).
- **Rolling update:** **[G]** Pods taken down by a rollout count against the budget, but Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). Setting `maxUnavailable: 2` allows the count to drop to 4 (`concepts/workloads/controllers/deployment.md:1191-1199`).
- **[C] Recommendation:** set `maxUnavailable: 0` and `maxSurge: 1` (or 2). `maxSurge` can be non-zero when `maxUnavailable` is 0 (`deployment.md:1194, 1203-1211`). Because the HPA will change replica count, consider a percentage budget; percentages round up (`configure-pdb.md:87-104`).

**2. How should replicas be spread across zones?**
- **[C]** Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`. A topologyKey is a node label; nodes with the same value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-120`).
- **maxSkew:** with `DoNotSchedule` (the default), it is the largest allowed difference from the global minimum across eligible domains. With `ScheduleAnyway`, the scheduler only prefers placements that reduce skew (`:82-93, 124-126`).
- **Zone outage trade-off:**
  - `DoNotSchedule` with `minDomains: 3` keeps the spread strict. **[N]** The docs don't establish that replacement Pods will fit elsewhere; they may stay Pending.
  - `ScheduleAnyway` keeps capacity but accepts skew.
- **[G] Known limits:** removing Pods can leave the spread unbalanced. The scheduler only knows zones that currently have nodes, so a zone scaled to zero nodes isn't counted (`:605-619`).
- `matchLabelKeys: [pod-template-hash]` keeps the old and new revisions' Pods from being counted together during a rollout (`:134-160`).

**3. Which probes fit slow startup?**
- **[C] Startup probe:** use the same check as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup. The docs' example gives 30 × 10 s = 300 s. If it never succeeds, the container is killed after that time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **[G] When the other probes begin:** all other probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:492-497`).
- **[G] When a container restarts:** a failed liveness probe kills the container, which then follows its restart policy (`pod-lifecycle.md:479-483`).
- **[G] When traffic stops:** a failed readiness probe removes the Pod's IP from the Service endpoints (`pod-lifecycle.md:485-490`). Readiness probes run for the container's whole lifecycle (`probes task:361`).
- **[C]** Keep database checks out of liveness, so a database outage doesn't restart every replica.

**4. What is the termination order, and is 30 seconds enough?**
- **[G] Order:**
  1. The Pod is marked terminating and the grace-period clock starts.
  2. `preStop` runs inside that same grace period, with a one-off 2-second extension if it overruns.
  3. SIGTERM is sent, or the image's STOPSIGNAL; containers get it in arbitrary order.
  4. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:572-577, 584-610, 636-645`).
- **[G] Endpoints:** at the same time, the control plane evaluates removing the Pod from EndpointSlices. Terminating endpoints have `ready=false`, so load balancers won't send them regular traffic; `serving` shows whether a terminating Pod is still actually ready (`pod-lifecycle.md:612-632`; `concepts/services-networking/endpoint-slices.md:91-115`).
- **30 seconds is not guaranteed to finish requests.** It is only the default (`pod-lifecycle.md:594`). If `preStop` needs longer, you must raise `terminationGracePeriodSeconds` (`:598-601`).
- **[N]** The docs don't say how quickly every proxy stops routing to the Pod. Measure it.
- **[C]** Set the grace period to at least `preStop` sleep + longest request + margin.

**5. How do CPU and memory requests and limits work?**
- **[G] Limits:**
  - A CPU limit is a hard limit enforced by **throttling**.
  - A memory limit is enforced reactively by **OOM kills**, and only under memory pressure (`concepts/configuration/manage-resources-containers.md:36-53`).
- **[G] Requests:** the scheduler places Pods by the sum of their requests (`:232-236`).
- **[G] HPA:** utilization is measured as a percentage of the request. If any container lacks a CPU request, Pod utilization is undefined and "the autoscaler will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-102`). Usage is summed across containers, which can hide one hot container (`:276-279`).
- **[C]** Set CPU requests on every container, including sidecars. **[N]** Whether to set a CPU limit (a throttling risk for slow startup and long requests) is not decided by the docs; load-test it.

**6. How does HPA handle missing metrics and not-yet-ready Pods?**
- **[G] Which Pods count:** Pods being deleted are ignored and failed Pods are discarded. Pods with missing metrics are set aside. For CPU, not-yet-ready Pods are set aside too; defaults are a 30 s initial-readiness delay and a 5-minute CPU initialization period (`horizontal-pod-autoscale.md:153-178`).
- **[G] Conservative recompute:** missing metrics are treated as 100% of target on scale-down and 0% on scale-up. Not-yet-ready Pods count as 0% on scale-up. If the recomputed ratio reverses direction or falls within tolerance (0.1 by default), nothing happens (`:141-147, 180-197`).
- **[G] Downscale stabilization:** the HPA picks the highest recommendation from the last 5 minutes (`:213-218`; `reference/command-line-tools-reference/kube-controller-manager.md:530`).
- **Why scaling differs from the raw ratio:** the reported status shows the raw average, not the adjusted one (`:199-202`). Slow startup therefore dampens scale-up.
- **[P]** Metrics Server must be deployed separately (`:113-118`).

**7. How should default-allow networking become least privilege?**
- **[P]** NetworkPolicy does nothing unless the network plugin (CNI) supports it (`concepts/services-networking/network-policies.md:45-49, 92-95`).
- **[G] Isolation:** Pods are non-isolated in both directions by default. A policy selecting the Pod with `Ingress` or `Egress` in `policyTypes` isolates that direction. Policies are additive, so the allowed traffic is the union of all applicable policies (`:53-77`).
- **[G] Both ends:** a connection needs egress allowed at the source and ingress allowed at the destination (`:79-81`).
- **[C]** Start with a namespace default-deny for both directions (`:254-262`). Then add explicit allows for:
  - ingress from the Service's clients on the API port;
  - egress to the database;
  - egress to DNS.
- **DNS:** once egress is isolated, DNS is blocked unless allowed (that follows from `:59-65`). The cluster DNS Service listens on 53/UDP and 53/TCP (`tutorials/services/connect-applications-service.md:231`). **[N]** I found no DNS-specific policy recipe in the corpus.
- **[G] Gaps:** only TCP, UDP and SCTP are guaranteed. Traffic from the Pod's own node is always allowed. Policies can't target Services by name, do TLS, or log blocked connections (`:35-36, 275-279, 447-461`).

**8. Is base64 encoding enough for Secrets?** No.
- **[G]** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them (`concepts/configuration/secret.md:35-37`). Base64 is only an encoding (`secret.md:260`), so committing base64 Secrets to Git is effectively committing plaintext.
- **[P] Encryption at rest:** it requires `--encryption-provider-config` on the API server. The `identity` provider first in the list means no encryption (`tasks/administer-cluster/encrypt-data.md:58-66`).
- **[C] Least-privilege RBAC:** `get`, `list` and `watch` on Secrets all reveal their contents (`concepts/security/rbac-good-practices.md:93-98`).
- **[G] Why Pod creation matters:** anyone who can create Pods, or Deployments, in a namespace can read every Secret there (`secret.md:38-40`). It also grants access to every ServiceAccount in that namespace (`rbac-good-practices.md:100-108`).
- **[C]** Consider an external secret store (`secret.md:42-48`).

**9. What does changing a StorageClass reclaim policy do to existing PVs?**
- **[G]** A StorageClass's `reclaimPolicy` is applied when a PV is dynamically provisioned; the default is `Delete`. Manually created PVs keep whatever policy they were given (`concepts/storage/storage-classes.md:34-36, 126-135`).
- For existing PVs, the docs say "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:205-210`). **[N]** The corpus never says explicitly that changing the class leaves existing PVs alone; the safe reading is to patch each PV yourself.
- **Retain vs Delete:**
  - **Retain:** after the PVC is deleted, the PV becomes Released and the data stays; an admin reclaims it manually (`persistent-volumes.md:185-199`).
  - **Delete:** removes both the PV object and the underlying storage (`:201-205`).
- **PVC deletion vs StatefulSet deletion or scaling:**
  - Deleting a PVC triggers the PV's reclaim policy (`:180-183`).
  - By default, deleting or scaling down a StatefulSet does not delete its volumes (`concepts/workloads/controllers/statefulset.md:52-54`).
  - `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) can change that. It needs the `StatefulSetAutoDeletePVC` feature gate, and applies only to deletion or scale-down, not to node-failure replacement (`statefulset.md:387-423`).
- **[C]** Use `Retain` for database volumes.

**10. Prioritized rollout and validation checklist**
1. Rotate any Secrets already committed to Git. Enable and verify encryption at rest. Tighten Secret and Pod-creation RBAC (Q8).
2. Set `maxUnavailable: 0` and `maxSurge: 1`, keep the PDB, and add `unhealthyPodEvictionPolicy: AlwaysAllow` (Q1).
3. Confirm CNI support for NetworkPolicy. Apply default-deny, then the allow rules plus DNS. Test both ends of every required connection (Q7).
4. Add a startup probe sized to the measured worst case, a readiness probe, and a cheap liveness probe (Q3).
5. Add `preStop` and size the grace period to the longest request (Q4).
6. Set CPU and memory requests on every container, deploy Metrics Server, and set HPA `minReplicas` to at least 6 (Q5–6).
7. Add zone spread constraints with `matchLabelKeys` (Q2).
8. Patch existing database PVs to `Retain` and audit StatefulSet retention (Q9).
9. Run game days: a node drain, a zone loss, a rollout under load, and an HPA spike.

**Limits these documents do not guarantee; they still need validation:**
- How quickly every load balancer or proxy stops routing to a terminating Pod, and whether in-flight long requests finish (Q4).
- Whether the surviving zones have capacity for rescheduled Pods, especially if node pools scale to zero (Q2).
- Whether the installed CNI enforces NetworkPolicy, and how it treats non-TCP/UDP traffic (Q7).
- Whether voluntary disruptions from the hosting provider use the Eviction API (`disruptions.md:81-89`).
- Whether the database tolerates connection churn and failover; nothing in the corpus covers this.
- Real startup time, and the CPU-limit throttling impact under load (Q3, Q5).