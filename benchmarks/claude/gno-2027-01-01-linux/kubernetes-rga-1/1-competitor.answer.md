Research is done; I'm writing the memo now.

# Decision Memo: API Deployment Production Readiness (Kubernetes v1.32 docs)

**Recommendation: do not approve the design as proposed.** The PDB clashes with the rollout settings. The networking and Secret-handling choices go against the documented guidance. Several settings (30 s grace period, CPU HPA, storage reclaim) depend on inputs the design does not specify. All paths below are relative to `/tmp/document-task-gak6AA/docs/`.

---

### 1. PDB `minAvailable: 5`: what it actually guarantees

- **Node failure:** No guarantee. Hardware failure, VM loss, network partition and node-pressure eviction are *involuntary* disruptions (`concepts/workloads/pods/disruptions.md:21-34`). PDBs "cannot prevent" these, though they "count against the budget" (`disruptions.md:130-131`). The docs say plainly that a node can fail while the app is at the budget minimum and push it below that number (`tasks/run-application/configure-pdb.md:150-155`).
- **Node drain:** This is protected, but only when the tool uses the Eviction API. `kubectl drain` does, and it retries rejected evictions (`disruptions.md:107-117`). With 6 replicas and a budget of 5, one Pod can be evicted at a time (same logic as the example at `disruptions.md:118-121`). Deleting Pods or Deployments directly bypasses PDBs (`disruptions.md:62-65`). Under the default `IfHealthyBudget` policy, not-yet-healthy Pods can block drains. The docs recommend `AlwaysAllow` (`disruptions.md:138-141`; `configure-pdb.md:245-272`).
- **Rolling update:** No guarantee. Rollouts count against the budget, but Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). `maxUnavailable: 2` lets availability fall to 4 of 6 (`concepts/workloads/controllers/deployment.md:1191-1200`), which is below the PDB.
- **Recommendation:** use `maxUnavailable: 0` with `maxSurge: 1` (or 2). This is valid because only one of the two may be 0 (`deployment.md:1194, 1205`). Surge capacity means more Pods than `replicas` exist during the rollout (`deployment.md:329-330`), so quota and headroom are prerequisites. Do not set minAvailable equal to the replica count, because then drains never complete (`configure-pdb.md:157-161`).

### 2. Spreading replicas across zones

Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`. This is the pattern shown at `concepts/scheduling-eviction/topology-spread-constraints.md:527-529`.

- `topologyKey` groups nodes by a label value into domains (`:117-122`).
- With `DoNotSchedule` (the default), `maxSkew` is the largest allowed difference between a domain's Pod count and the global minimum. A Pod that would break it is not scheduled (`:86-91, 125`).
- `ScheduleAnyway` only gives priority to placements that reduce skew (`:92-93, 126`).
- `minDomains` works only with `DoNotSchedule`. When fewer eligible domains exist than `minDomains`, the global minimum is treated as 0 (`:95-115`).

**When a zone is unavailable:** the scheduler learns domains only from existing nodes. A zone with no nodes is not considered (`:614-620`). Nothing rebalances Pods after they are removed (`:607-608`). So with `DoNotSchedule` plus `minDomains: 3`, replacement Pods may stay Pending instead of piling into the surviving zones. `ScheduleAnyway` keeps capacity up but allows concentration. Choose deliberately: I recommend `ScheduleAnyway` at zone level for availability, plus a hostname-level constraint.

### 3. Probes for slow startup

- **startupProbe:** set `failureThreshold × periodSeconds` to cover the worst-case startup. Liveness takes over after the first success. If the startup probe never succeeds, the container is killed and handled by `restartPolicy` (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:317-347`). While a startup probe is defined, the liveness and readiness delays do not begin until it succeeds (`:402-405`).
- **readinessProbe:** runs for the whole lifecycle (`:361-362`). When it fails, the Pod's `Ready` condition becomes false. The container is not restarted (`:418-421`), and the Pod is removed from Service load balancers (`:22-30`). This is when traffic stops.
- **livenessProbe:** after `failureThreshold` consecutive failures, the container is restarted, honoring `terminationGracePeriodSeconds` (`:413-417`). A good pattern is to use the same endpoint as readiness with a higher `failureThreshold`, so the Pod goes not-ready before it is killed (`:18-20`). The two probes do not depend on each other (`:364-368`).

### 4. Termination order, and whether 30 s is enough

1. The Pod is marked terminating with its grace period.
2. The kubelet runs `preStop`. The grace-period clock covers this hook. If the hook is still running when the grace period expires, the kubelet grants a one-off 2 s extension (`concepts/workloads/pods/pod-lifecycle.md:586-601`).
3. TERM is sent to each container in arbitrary order (`:603-610`). The runtime may use the image's STOPSIGNAL instead (`:572`).
4. At the same time, the control plane evaluates removing the Pod from EndpointSlices. Terminating endpoints stay listed with `ready: false`, and `serving` shows actual readiness for draining (`:612-631`).
5. When the grace period expires, SIGKILL is sent (`:636-639`).

**30 s is not guaranteed to finish long requests.** It is simply the default (`:581-582, 594`). If `preStop` needs longer, you "must modify `terminationGracePeriodSeconds`" (`:599-600`). Set the value from measured maximum request duration plus the `preStop` time.

### 5. CPU and memory resources

- CPU limits are enforced by throttling; they are a hard cap (`concepts/configuration/manage-resources-containers.md:43-46`).
- Memory limits are enforced reactively by OOM kills, and only under memory pressure (`:48-55`).
- HPA utilization is calculated as a percentage of the container **request**. If any container in the Pod lacks a CPU request, utilization is undefined and the HPA "will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:90-101`).
- Therefore, CPU requests are mandatory on every container, including sidecars. Any CPU limit should be load-tested for throttling latency.

### 6. HPA behavior

- Pods that are being deleted or have failed are ignored (`horizontal-pod-autoscale.md:153-158`).
- Pods with missing metrics are set aside. So are CPU Pods that are not yet ready, or whose last metric came before readiness. These use the 30 s initial-readiness delay and the 5 min CPU initialization period (`:160-178`).
- The average is then recomputed conservatively. Missing Pods count as 100% of target on scale-down and 0% on scale-up, and not-ready Pods count as 0% on scale-up. If the recomputed ratio reverses direction or falls within the 0.1 tolerance, nothing happens (`:141-147, 183-197`).
- Status still reports the original, unadjusted value (`:199-202`).
- Downscaling uses the highest recommendation within a 5-minute window (`:213-218`; 300 s at `:480-481`). Upscaling has no window (`:484`).
- Result: scaling differs from the raw ratio. Slow-starting Pods will further dampen scale-up.

### 7. Least-privilege networking

- By default, Pods accept all ingress and all egress. A Pod becomes isolated in a direction once any policy selects it with that `policyType`. Allowed traffic is then the additive union of the matching policies, and replies are implicitly allowed (`concepts/services-networking/network-policies.md:52-77`).
- Both ends must allow a connection: source egress **and** destination ingress (`:79-81`).
- Plan: default-deny ingress and egress (`:234-256`), then allow ingress to the API from the client path, and egress to the database plus a matching database ingress rule.
- **DNS:** searches of the corpus found no DNS-specific NetworkPolicy guidance. Under default-deny egress, the DNS allowance therefore has to be designed and tested; the docs do not establish it.
- **Prerequisite:** the CNI must enforce policy, or the objects "will have no effect" (`:47-49`).
- Enforcement is eventual. Pods may start unprotected or without connectivity, and init containers can wait for dependencies (`:362-386`).

### 8. Secrets

Base64 is not protection. The docs say an encoded value "is obscured but not secret" (`concepts/configuration/secret.md:306`). Secrets are stored unencrypted in etcd by default (`:36-37`). The default `identity` provider provides no confidentiality (`tasks/administer-cluster/encrypt-data.md:64-66, 310`).

Required steps:
- Enable encryption at rest.
- Verify that existing Secrets are actually encrypted before removing `identity` (`encrypt-data.md:617-632`).
- Apply least-privilege RBAC and consider external secret stores (`secret.md:42-47`).

Note that `list` and `watch` reveal Secret contents just like `get` does (`concepts/security/rbac-good-practices.md:93-99`). Permission to create a Pod, or a Deployment, gives access to every Secret in the namespace and to the access of any ServiceAccount there (`secret.md:38-40`; `rbac-good-practices.md:100-113`). Keeping Secrets in Git adds exposure outside the cluster, and no documented control covers it.

### 9. Storage reclaim policy

- A StorageClass's `reclaimPolicy` applies to PVs it creates dynamically. It defaults to `Delete` (`concepts/storage/storage-classes.md:126-132`).
- The docs describe inheritance happening at creation. Existing PVs must be "edited or patched" to change (`concepts/storage/persistent-volumes.md:205-210`). So changing the class should not be assumed to change existing PVs; verify per PV.
- **Retain:** after the PVC is deleted, the PV becomes "released" and the storage asset survives for manual reclamation (`persistent-volumes.md:185-201`).
- **Delete:** removes both the PV and the external storage asset (`:203-205`).
- **StatefulSet behavior:** deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`, default `Retain`) controls PVC deletion only for those two events, not for node-failure replacement (`statefulset.md:391-423`).
- The chain to understand: once a PVC is deleted, the PV's reclaim policy decides the data's fate.

### 10. Prioritized rollout and validation checklist

1. **Secrets:** enable and verify encryption at rest; remove plaintext Secrets from Git; tighten RBAC (get/list/watch, create Pods).
2. **Storage:** audit each existing PV's reclaim policy and set `Retain` on database volumes.
3. **Rollout:** `maxUnavailable: 0`, `maxSurge: 1`; PDB `minAvailable: 5` with `unhealthyPodEvictionPolicy: AlwaysAllow`.
4. **Probes:** a startupProbe sized to measured worst-case startup; readiness and liveness on the same endpoint, with a higher liveness `failureThreshold`.
5. **Termination:** a `preStop` hook; grace period ≥ measured longest request plus `preStop` time.
6. **Resources:** CPU and memory requests on every container; load-test any CPU limit.
7. **Scheduling:** zone `topologySpreadConstraints`; test a simulated zone loss.
8. **Networking:** confirm the CNI enforces NetworkPolicy; apply default-deny; add allow rules for clients, the database and DNS; run connectivity tests.
9. **Drills:** drain a node; do a rollout under load; delete a Pod during a long request.

**Limits these documents do not guarantee (validate them in the application or cluster):**
- Actual request duration versus the grace period, and whether the app handles SIGTERM correctly.
- Whether the load balancer and clients stop sending traffic to terminating endpoints in time.
- CNI enforcement, propagation timing, and correct DNS egress.
- Surviving a zone loss. Four remaining replicas is below `minAvailable: 5`, which a PDB cannot prevent, and node-autoscaler zone awareness has to be confirmed.
- Whether database connection limits can absorb surge plus HPA scale-out.
- Whether the storage driver supports `Delete` or `Retain`, and whether backups exist.