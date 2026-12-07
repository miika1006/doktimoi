# Decision memo: production review of the API Deployment (Kubernetes v1.32 docs)

**Verdict: not ready for production as proposed.** Five parts need changing: the rollout settings work against the PDB, Secret handling is weak, networking is wide open, nothing sets termination time from measured request length, and storage reclaim behaviour hasn't been decided. All paths are under `docs/`. Each point is labelled: **[G]** guaranteed by the docs, **[C]** a configuration choice, **[P]** a prerequisite, **[N]** not established by the docs.

---

### 1. Does the PDB keep five replicas available?
No, not in all three cases.

- **Node failure.** **[G]** "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:130-131`).
- **Node drain.** **[G]** Tools that call the Eviction API respect PDBs, and `kubectl drain` retries rejected evictions (`disruptions.md:107-117`). With 6 replicas and `minAvailable: 5`, one Pod can be evicted at a time (by analogy with `disruptions.md:118-121`). **[N]** Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:63-64`). **[C]** Set `AlwaysAllow` for unhealthy Pod eviction (`disruptions.md:138-140`).
- **Rolling update.** **[G]** Rollouts count against the budget, but Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). `maxUnavailable: 2` lets availability drop to 4 (`concepts/workloads/controllers/deployment.md:1191-1199`). That breaks the intent of the PDB.
- **Recommendation.** **[C]** Use `maxUnavailable: 0` and `maxSurge: 1`. Both can't be 0, and surge caps the total Pod count (`deployment.md:1194, 1201-1210`). Also set `progressDeadlineSeconds` (`deployment.md:1314`).
- **HPA interaction.** **[N]** An absolute `minAvailable` combined with HPA: the budget is computed against `.spec.replicas` (`disruptions.md:126-128`). My inference: if HPA scales down to 5 replicas, drains are blocked entirely. Test this.

### 2. Spreading across zones
- **topologyKey.** `topology.kubernetes.io/zone`. Nodes that share a label value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-121`).
- **maxSkew.** Use 1. With `DoNotSchedule` it is the largest allowed difference from the global minimum, for example 2/2/1 (`:82-91`).
- **DoNotSchedule vs ScheduleAnyway.**
  - `DoNotSchedule` is the default and leaves a Pod unscheduled if the constraint would be violated (`:124-126`).
  - `ScheduleAnyway` only prefers placements that lower skew (`:92-93`).
  - **[C]** Use `DoNotSchedule` per zone and add `ScheduleAnyway` per hostname (`:541-546`).
- **When a zone is unavailable.**
  - **[G]** Under `DoNotSchedule`, Pods that would break the skew stay Pending. The documented remedies are a larger maxSkew or `ScheduleAnyway` (`:345-350, 422-423`).
  - **[N]** The scheduler only knows zones that currently have nodes, so a zone scaled to zero is invisible to it (`:613-619`).
  - **[N]** Balance isn't kept when Pods are removed (`:607-608`).
  - **[C]** `minDomains` only works with `DoNotSchedule` (`:95-115`).

### 3. Probes for slow startup
- **Startup probe.** **[G]** Liveness and readiness probes don't run until the startup probe succeeds (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35, 398-402`). The startup window is `failureThreshold × periodSeconds`. For example, 30×10 gives 300 s, after which the container is killed and `restartPolicy` applies (`:342-347`).
- **When a container restarts.** After `failureThreshold` consecutive startup or liveness failures, honouring `terminationGracePeriodSeconds` (`:412-417`).
- **When traffic stops.** When readiness fails. The Pod is removed from Service traffic but is not restarted, and readiness keeps running for the Pod's whole life (`:349-362, 418-420`).
- **[C]** Give liveness a higher `failureThreshold` than readiness, so the Pod is seen as not-ready before it is killed (`:18-21`). Readiness and liveness don't depend on each other (`:364-367`).
- **[N]** The right thresholds have to come from measured startup times.

### 4. Termination order
- **Sequence.** **[G]**
  1. Deletion records the grace period. The default is 30 s (`concepts/workloads/pods/pod-lifecycle.md:567-571, 594`).
  2. `preStop` runs inside that same budget. If it overruns, there is one 2-second extension (`:591-600`).
  3. TERM is then sent. Containers receive it in arbitrary order, and the image's STOPSIGNAL may replace it (`:572, 602-610`).
  4. When the grace period expires, SIGKILL is sent (`:573, 636-639`).
- **Service endpoints.** At the same time as shutdown starts, endpoints are marked terminating with `ready=false`, so load balancers stop sending regular traffic. `serving` shows actual readiness for draining (`:612-632`).
- **Is 30 s enough?** **[N]** No. Nothing in the docs says requests will finish in 30 s. Long requests plus `preStop` have to fit inside `terminationGracePeriodSeconds` (`:599-600`). **[C]** Set it from the measured p99 request length plus the `preStop` time.

### 5. Resources
- **CPU limits.** **[G]** Enforced by throttling, as a hard cap (`concepts/configuration/manage-resources-containers.md:43-46`). Containers aren't killed for using too much CPU (`:275-276`).
- **Memory limits.** **[G]** Enforced reactively by OOM kill under memory pressure (`:48-54`). Going over the memory request on a node short of memory makes eviction likely (`:270-272`).
- **Missing CPU requests.** **[G]** If any container lacks a CPU request, utilization is undefined and HPA "will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:99-101`).
- **[C]** Set CPU requests on every container, including sidecars, and set memory limits.

### 6. HPA behaviour
- **Missing metrics and not-ready Pods.** **[G]**
  - Pods that are terminating or have failed are ignored (`horizontal-pod-autoscale.md:156-158`).
  - Pods with missing metrics, and CPU Pods that aren't ready yet, are set aside (`:160-165`).
  - "Not yet ready" is decided using `--horizontal-pod-autoscaler-initial-readiness-delay` (default 30 s) and `--horizontal-pod-autoscaler-cpu-initialization-period` (default 5 min) (`:166-178`).
- **Why scaling differs from the raw ratio.**
  - Missing Pods are assumed to use 100% of the target when scaling down and 0% when scaling up. Not-ready Pods are assumed to use 0% when scaling up (`:183-191`).
  - If this flips the direction or lands inside the 0.1 tolerance, nothing happens (`:147, 193-197`).
  - The status still reports the raw value (`:199-202`).
- **Downscale stabilization.** The highest recommendation from the last 5 minutes wins (`:212-218, 480-481`). There is no stabilization window for scale-up (`:484`).
- **Why this matters here.** Slow startup means new Pods dampen scale-up.

### 7. Least-privilege networking
- **CNI support.** **[P]** The network plugin must enforce NetworkPolicy. Without it, a policy "will have no effect" (`concepts/services-networking/network-policies.md:16, 47-49, 93`).
- **Isolation.** **[G]** Pods accept all traffic in both directions until some policy selects them for that direction (`:59-73`).
- **Additive policies.** Policies combine as a union, and evaluation order doesn't matter (`:75-77`).
- **Both ends.** A connection needs egress allowed at the source and ingress allowed at the destination (`:79-81`).
- **Plan.** **[C]**
  1. Default-deny ingress and egress (`:214-252`).
  2. Allow ingress from the clients and ingress controller.
  3. Allow egress to the database, with matching ingress on the database side.
  4. Allow egress for DNS.
- **DNS.** **[N]** The docs don't specifically mention DNS. Default-deny egress blocks all egress, so the DNS target and port must be allowed explicitly and tested.
- **Timing.** **[N]** Enforcement timing can't be observed through the API. Pods may start unprotected, or with no connectivity at all (`:362-381`).

### 8. Secrets
- **base64 is not protection.** **[G]** It "is obscured but not secret" (`concepts/configuration/secret.md:306`). Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and so can anyone who can create Pods or Deployments in the namespace (`secret.md:36-40`).
- **Encryption at rest.** **[P]** Set `--encryption-provider-config` with a first provider other than `identity`. `identity` gives no confidentiality. Even then, you must confirm that existing data was migrated (`tasks/administer-cluster/encrypt-data.md:53-72`).
- **RBAC.** **[C]** `get`, `list` and `watch` all reveal Secret contents (`concepts/security/rbac-good-practices.md:93-98`).
- **Why Pod creation matters.** Creating workloads implicitly grants access to Secrets and to any ServiceAccount's permissions in the namespace (`rbac-good-practices.md:100-108`). Privileged containers can read every Secret on their node (`secret.md:671-674`).
- **Git.** **[C]** Remove base64 Secrets from Git and consider external stores (`secret.md:42-48`).

### 9. Storage reclaim
- **Changing the StorageClass.** **[G]** Dynamically provisioned PVs take the class's `reclaimPolicy` when they are created. The default is `Delete` (`concepts/storage/storage-classes.md:126-135`). **[N]** The docs don't describe any retroactive effect. Existing PVs "must be edited or patched" (`concepts/storage/persistent-volumes.md:208-212`).
- **Retain.** After the PVC is deleted, the PV is "released" and is cleaned up by hand. The storage asset outlives the PV (`persistent-volumes.md:187-201`).
- **Delete.** Deletes both the PV and the external storage asset (`:205-208`).
- **PVC deletion vs StatefulSet deletion/scaling.**
  - **[G]** Deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`).
  - `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`) can delete PVCs (`:391-412`). **[P]** That requires the `StatefulSetAutoDeletePVC` feature gate, as the docs state.
  - Once a PVC is deleted, the PV's reclaim policy decides whether the data survives.
- **[C]** Use `Retain` for database volumes.

### 10. Prioritized checklist
1. Encrypt Secrets at rest and confirm migration. Remove Secrets from Git. Tighten RBAC, including who can create workloads (Q8).
2. Set rollout to `maxUnavailable: 0` / `maxSurge: 1`. Keep the PDB, set `AlwaysAllow`, and check it against HPA's minimum replicas (Q1).
3. Add a startup probe sized from measured startup, plus readiness and liveness probes (Q3).
4. Set `terminationGracePeriodSeconds` to at least p99 request time plus `preStop` (Q4).
5. Set CPU requests on every container and memory limits. Tune HPA stabilization (Q5–6).
6. Spread by zone with `DoNotSchedule` and maxSkew 1, plus hostname spread with `ScheduleAnyway` (Q2).
7. Confirm the CNI enforces NetworkPolicy. Apply default-deny plus allow rules for DNS and the database. Test from both ends (Q7).
8. Set the StorageClass to `Retain` and patch existing PVs (Q9).
9. Run a drain test, a zone-loss game day, and a load test during a rollout.

**Limits that still need validation, not guaranteed by these docs:**
- Whether requests finish within the grace period (`pod-lifecycle.md:599-600`).
- Whether the CNI enforces policy, and how quickly (`network-policies.md:16, 380-381`).
- Capacity in the remaining zones, and visibility of zones scaled to zero (`topology-spread-constraints.md:613-619`).
- Survival of involuntary failures (`disruptions.md:130`).
- That database connections and DNS still work under the new egress rules.
- That the encryption migration actually succeeded (`encrypt-data.md:70-72`).