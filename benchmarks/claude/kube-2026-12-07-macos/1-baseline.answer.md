# Decision memo: API Deployment production readiness (Kubernetes v1.32 docs)

**Verdict: Do not approve as proposed.** The PDB and the rolling-update settings contradict each other. The 30 s grace period is a default, not a measured value. Default-allow networking and base64 Secrets in Git give no real protection. The storage reclaim behaviour has to be set on purpose. Paths are relative to `docs/`. Each point is labelled **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, or **[N]** not established by the docs.

## 1. PDB minAvailable: 5

- **Node failure.** This is an involuntary disruption (`concepts/workloads/pods/disruptions.md:22-35`). **[G]** A PDB can't prevent it, though it still counts against the budget (`disruptions.md:131-132`). If a node holding a replica dies, you can drop to five or fewer.
- **Node drain.** `kubectl drain` uses the Eviction API, which respects PDBs and retries rejected evictions (`disruptions.md:107-117`). **[G]** With minAvailable 5, evictions go ahead only if five *healthy* (Ready=True) Pods remain (`tasks/run-application/configure-pdb.md:131-132, 236-239`). With six replicas that means one eviction at a time. If one replica is already unhealthy, drains block (`disruptions.md:195-196`). **[C]** Consider `AlwaysAllow` for unhealthy-Pod eviction (`disruptions.md:138-141`).
- **Rolling update.** **[G]** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). `maxUnavailable: 2` permits only 4 available Pods (`concepts/workloads/controllers/deployment.md:1191-1201`).
- **Recommendation [C].** Use `maxUnavailable: 0, maxSurge: 1`, which is valid as long as both aren't 0 (`deployment.md:1194, 1203-1206`). Add `minReadySeconds` and `progressDeadlineSeconds` (`deployment.md:1314-1325`). Surge needs spare capacity **[P]**.

## 2. Zone spreading

- **[C]** Use `maxSkew: 1`, `topologyKey: topology.kubernetes.io/zone` (example at `concepts/scheduling-eviction/topology-spread-constraints.md:527-529`).
- **maxSkew** is the largest allowed difference from the global minimum (`:82-93`). **topologyKey** groups nodes that share a label value into one domain (`:117-122`).
- **DoNotSchedule vs ScheduleAnyway.** DoNotSchedule (the default) refuses placements that break the skew. ScheduleAnyway only prefers placements that reduce it (`:124-126`).
- **When a zone is lost.** The scheduler learns domains only from nodes that exist, so a zone with no nodes isn't counted (`:615-619`). With `minDomains: 3`, fewer eligible zones sets the global minimum to 0 (`:109-112`). Under DoNotSchedule, Pods would then stay Pending rather than pile into the surviving zones (that last point is an inference **[N]**).
- **Limits [G].** Constraints aren't re-enforced when Pods are removed (`:606-608`). Fixes for Pending Pods are listed at `:345-350`.
- **Recommendation [C].** Use DoNotSchedule for zones only if the two surviving zones can carry the load. Otherwise use ScheduleAnyway.

## 3. Probes

- **[G]** All other probes are disabled until the startup probe succeeds. A startup or liveness failure restarts the container. A readiness failure only removes the Pod from Service endpoints (`concepts/workloads/pods/pod-lifecycle.md:479-497`).
- **[G]** Readiness defaults to Failure before its initial delay (`:488-489`). A failed readiness probe doesn't restart the container, and probing continues (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:412-420`).
- **[C] Startup probe.** Hit the same endpoint as liveness, with `failureThreshold × periodSeconds` at least the worst-case startup time (probes task `:310-342`; `pod-lifecycle.md:544-556`).
- **[C] Readiness vs liveness.** Readiness may check the database. Liveness should check only the process itself (`pod-lifecycle.md:522-527`), so a database outage removes traffic instead of restarting every replica.

## 4. Termination

1. **[G]** The grace-period countdown starts *before* preStop runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1008`).
2. preStop runs. If it's still running when the period ends, the kubelet grants one extra 2 s (`pod-lifecycle.md:591-600`).
3. TERM goes to each container, in arbitrary order (`:602-610`).
4. At the same time as shutdown starts (not after it), endpoints are marked terminating with `ready=false`, and `serving` remains available for draining (`:612-631`).
5. KILL is sent to anything still running when the period expires (`:637-639`).

**Is 30 s enough?** It's simply the default (`:583, 594`). **[N]** The docs don't establish that long requests finish, or how fast load balancers react. **[C]** Set `terminationGracePeriodSeconds` above preStop time plus the longest request plus a margin.

## 5. Resources

- **[G] CPU limit.** A hard limit enforced by throttling. Containers aren't killed for using too much CPU (`concepts/configuration/manage-resources-containers.md:43-46, 252-254, 275-276`).
- **[G] CPU request.** A weighting used under contention (`:255-257`).
- **[G] Memory limit.** Enforced reactively by OOM kills (`:48-55, 261-265`). Going over the memory request under node pressure risks eviction (`:271-273`).
- **[G] HPA impact.** If a container lacks a CPU request, utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:90-101, 258-272`).
- **[C]** Set requests on every container, including sidecars. A CPU limit may throttle long requests.

## 6. HPA behaviour

**[G]** These steps all come from `horizontal-pod-autoscale.md:140-216`:
- Deleting Pods are ignored and failed Pods are discarded.
- Pods missing metrics are set aside. They're then assumed to use 100% of target on scale-down and 0% on scale-up.
- Not-yet-ready Pods are set aside for CPU, using the 30 s initial-readiness delay and the 5 min CPU initialization period. On scale-up they're assumed to use 0%.
- If the recomputed ratio reverses direction or falls within the 0.1 tolerance, nothing scales.
- The default downscale stabilization window is 5 min and uses the highest recommendation in that window. Scale-up has no window (`:480-487`).

Because of these steps, scaling differs from the raw ratio. Slow startup lengthens the set-aside period.

## 7. Network policy

- **[P]** Policies need a network plugin that enforces them. Without one they have no effect (`concepts/services-networking/network-policies.md:16, 47-49`).
- **[G]** Pods are non-isolated by default. Any selecting policy isolates that direction. Policies are additive (a union), so order doesn't matter. A connection needs both the source's egress and the destination's ingress to allow it (`:53-81`).
- **[N]** Enforcement isn't instant (`:362-392`).
- **[C]** Steps:
  1. Default-deny ingress and egress (`:214-268`).
  2. Allow ingress from the ingress controller or clients on the API port.
  3. Allow egress to the database port, plus a matching ingress rule on the database side.
  4. Allow DNS egress, which the default-deny pattern otherwise blocks (`concepts/security/multi-tenancy.md:214-219`). The network-policy page itself doesn't cover DNS.

## 8. Secrets

- **No, base64 is not protection.** **[G]** Base64 is "obscured but not secret" (`concepts/configuration/secret.md:306`). Secrets are stored unencrypted in etcd by default (`:36-37`). Anyone who can create Pods, or indirectly Deployments, can read the namespace's Secrets (`:37-40`).
- **[P] Encryption at rest.** It's off without `--encryption-provider-config`, and the `identity` provider gives no confidentiality (`tasks/administer-cluster/encrypt-data.md:58-72`).
- **[C] RBAC.** `list` and `watch` reveal Secret contents. Permission to create workloads implicitly grants access to Secrets and to service-account privileges (`concepts/security/rbac-good-practices.md:92-108`).
- **[C]** Use separate namespaces, keep privileged containers off the node (`secret.md:667-674`), and consider an external secret store (`:42-47`). Remove the plaintext Secrets from Git.

## 9. Storage reclaim

- **[G]** Dynamically provisioned PVs take their StorageClass's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:127-135`; `concepts/storage/persistent-volumes.md:202-210`). An existing PV must be "edited or patched after it is created".
- **[N] Inference.** Changing the StorageClass therefore doesn't change PVs that already exist. The docs don't say this outright.
- **[G] Retain.** After the PVC is deleted, the PV is "Released". An admin must clean up manually, and the storage asset survives (`persistent-volumes.md:185-199`).
- **[G] Delete.** Removes both the PV and the external asset (`:201-205`). Deleting a PVC that's still in use is postponed (`:123-133`).
- **[G] StatefulSets.** Deleting or scaling down doesn't delete volumes by default (`concepts/workloads/controllers/statefulset.md:52-54, 243`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default Retain) applies only to deletion or scale-down, not node-failure replacement (`:390-420`).
- **[C]** Use Retain for database data.

## 10. Prioritized rollout and validation checklist

1. Move the Secrets out of Git, turn on and verify encryption at rest, and tighten RBAC, including who can create workloads (§8).
2. Set `maxUnavailable: 0, maxSurge: 1` and `minReadySeconds`, and keep the PDB. Test a drain while one replica is unhealthy (§1).
3. Add startup, readiness and liveness probes sized from measured startup times (§3).
4. Size `terminationGracePeriodSeconds` and a preStop drain. Test SIGTERM under load (§4).
5. Set CPU and memory requests on every container, and decide on CPU limits (§5). Load-test the HPA (§6).
6. Add zone spread constraints and test losing a zone (§2).
7. Confirm the CNI enforces policies, then roll out default-deny plus allow rules for ingress, the database and DNS (§7).
8. Set StorageClass and PV reclaim to Retain and audit existing PVs (§9).

**Limits the docs don't guarantee [N]:**
- Whether long requests finish within the grace period, and how fast load balancers stop sending traffic (§4).
- Whether the CNI enforces policies and how quickly they take effect (§7).
- Whether there's enough capacity per zone for surge, rescheduling and DoNotSchedule after losing a zone (§1–2).
- Whether metrics stay available and the HPA reacts well given slow startup (§6).
- Whether the database can handle the extra connections from surge and autoscaling (not covered by these docs).
- Whether the encryption migration actually finished (`encrypt-data.md:70-72`).
- Node failure stays unprotected by any PDB (§1).

I can also publish this memo as a shareable page if you want one.