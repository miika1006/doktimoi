# Decision memo: hardening the six-replica API Deployment (Kubernetes v1.32 docs)

**Recommendation: don't approve the design as written.** Four parts give less protection than the team expects:
- The PDB doesn't cover rolling updates or node failures.
- `maxUnavailable: 2` works against the PDB's intent.
- Base64 encoding does not protect Secrets.
- Default-allow networking and default `Delete` reclaim are risky defaults.

All paths below are relative to `docs/`. Each point is labelled as one of: **[G]** a documented guarantee, **[C]** a configuration choice, **[P]** a prerequisite, or **[N]** something the docs do not establish.

---

### 1. Does the PDB (minAvailable: 5) keep five replicas available?

- **Node failure: no.** Hardware failure, kernel panic and network partition are *involuntary* disruptions (`concepts/workloads/pods/disruptions.md:29-34`). "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`:130-131`) **[G]**.
- **Node drain: yes, as long as the tool uses the Eviction API.** `kubectl drain` evicts Pods and retries rejected requests until it succeeds or times out (`:107-116`) **[G]**. With six replicas and `minAvailable: 5`, only one Pod can be evicted at a time (`:118-121`; `tasks/run-application/configure-pdb.md:131`). If HPA or an operator ever sets replicas to 5 or fewer, the PDB allows zero evictions and "the drain never completes" (`configure-pdb.md:157-160`). The default unhealthy-Pod policy also makes a drain wait for Pods to become healthy; the docs recommend `AlwaysAllow` (`disruptions.md:138-141`) **[C]**.
- **Rolling update: no.** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`) **[G]**. `maxUnavailable: 2` lets availability drop to 4 (`concepts/workloads/controllers/deployment.md:1191-1199`).

**Recommended configuration [C]:**
- Rollout: `maxUnavailable: 0`, `maxSurge: 1`. This is allowed because both can't be 0 at once (`deployment.md:1194,1205`).
- Add `minReadySeconds` so a Pod only counts once it has stayed ready (`:1323-1328`).
- Set `progressDeadlineSeconds` above the worst-case startup time (`:1314-1321`).
- Change the PDB to `maxUnavailable: 1`, which keeps working as the replica count changes (`configure-pdb.md:78`).

### 2. Spreading replicas across zones

- **`topologyKey`** is a node-label key; each label value is one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`). Use the zone label. The nodes must actually carry it (**[P]**, `:198`).
- **`maxSkew`** is the largest allowed difference from the global minimum when using `DoNotSchedule` (`:82-91`). With `maxSkew: 1` you get 2/2/2.
- **`DoNotSchedule`** (the default) leaves a Pod pending rather than break the constraint. **`ScheduleAnyway`** only prefers lower skew (`:92-93,123-126`).
- **When a zone is unavailable:**
  - The scheduler only knows about zones that currently have nodes (`:613-620`) **[G]**.
  - `DoNotSchedule` together with `minDomains: 3` treats the global minimum as 0 when fewer than three domains exist (`:107-115`). Replacement Pods then stay pending instead of piling into the surviving zones.
  - Removing Pods, for example on scale-down, can leave the spread unbalanced (`:607-608`) **[G limitation]**.
- **Choice [C]:** use `maxSkew: 1` with `DoNotSchedule` if capacity can't be allowed to concentrate in one zone; use `ScheduleAnyway` if availability matters more than balance.

### 3. Probes for slow startup

- **Startup probe:** checks the same endpoint as liveness, with `failureThreshold × periodSeconds` at least the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`; `concepts/workloads/pods/pod-lifecycle.md:544-557`).
- **When the other probes begin:** liveness and readiness don't start until the startup probe succeeds (`probes.md:31-34`; `pod-lifecycle.md:494`) **[G]**.
- **When the container restarts:** if the startup probe never succeeds, or liveness fails later, the kubelet kills the container and the restart policy applies (`pod-lifecycle.md:479-497`; `probes.md:346-347`).
- **When traffic stops:** a failed readiness probe removes the Pod from Service endpoints, but the container is not restarted (`pod-lifecycle.md:486-490`; `probes.md:22-28`). Readiness keeps running for the Pod's whole life (`probes.md:358-360`).
- Give liveness a higher `failureThreshold` than readiness so traffic stops before a kill (`probes.md:18-20`). Liveness should only detect unrecoverable states such as deadlock, and must not depend on the database (`:36-39`) **[C]**.

### 4. Termination order and the 30-second budget

1. The Pod is marked Terminating and the grace-period clock starts (`pod-lifecycle.md:584-589`).
2. `preStop` runs inside that same budget. If it is still running when time is up, the kubelet grants a one-off 2-second extension (`:591-601`).
3. SIGTERM (or the image's STOPSIGNAL) goes to each container, in no guaranteed order (`:572,603-610`).
4. At the same time, endpoints are kept but marked terminating with `ready=false`, so new regular traffic stops. A `serving` condition shows whether the Pod can still serve while draining (`:612-631`).
5. When the grace period expires, SIGKILL is sent (`:636-639`).

**Is 30 seconds guaranteed to finish requests? No [N].** It is only the default (`:594`). If `preStop` needs longer, `terminationGracePeriodSeconds` must be raised (`:599-600`). Measure the longest request time plus `preStop` time, and size the grace period from that.

### 5. CPU and memory requests and limits

- **CPU limit:** enforced by throttling, as a hard ceiling (`concepts/configuration/manage-resources-containers.md:43-46,252-254`).
- **CPU request:** sets the container's relative weight when CPU is contended (`:255-257`).
- **Memory limit:** enforced reactively by OOM kills. A container can go over its limit for a while before it is killed (`:48-53,261-265`).
- **Limit without a request:** the limit is copied as the request (`:64-66`).
- **HPA impact:** utilization is calculated against the request. If any container has no CPU request, utilization is undefined and **HPA takes no action** (`tasks/run-application/horizontal-pod-autoscale.md:90-102,256-260`) **[G]**.
- **Choice [C]:** set requests on every container, including sidecars.

### 6. HPA behavior

- **Missing metrics:** those Pods are set aside, then counted as using 100% of target for a scale-down or 0% for a scale-up (`horizontal-pod-autoscale.md:160-161,183-186`).
- **Not-yet-ready Pods:** they are set aside and treated as 0% on scale-up. Readiness timing is controlled by flags with defaults of 30 s and 5 min (`:163-178,188-191`).
- **Why scaling can differ from the raw ratio:**
  - If the recalculation reverses direction or falls inside the 0.1 tolerance, nothing happens (`:144-147,193-197`).
  - The status still shows the original, uncorrected utilization (`:199-202`).
  - Scale-down uses the highest recommendation from a 5-minute (300 s) window (`:213-218,480-483`).
  - Scale-up has no stabilization window (`:484-486`).
- **Slow startup:** a slow start extends the not-ready period, so scale-up response lags **[N — measure]**.

### 7. Least-privilege networking

- **[P]:** without a CNI plugin that enforces NetworkPolicy, policy objects "will have no effect" (`concepts/services-networking/network-policies.md:16,45-49`). Some fields, such as `endPort`, need specific plugin support (`:302-308`).
- **Isolation:** a Pod becomes isolated for ingress or egress once any policy selects it with that `policyType`. Reply traffic is allowed implicitly (`:59-73`).
- **Additive policies:** policies combine as a union and never conflict (`:75-77`).
- **Both ends:** the source Pod's egress *and* the destination Pod's ingress must both allow a connection (`:79-81`).

Proposed policy set:
1. Default-deny ingress and egress for the namespace (`:219-259`).
2. Allow ingress from the ingress or gateway Pods on the API port.
3. Allow egress to the database, and add a matching ingress rule on the database side.
4. Allow egress to DNS. The docs recommend this explicitly alongside default-deny (`concepts/security/multi-tenancy.md:216-220`).

Policies take effect asynchronously (`network-policies.md:362-380`). Test them after applying.

### 8. Secrets

**Base64 is not protection.** Encoded values are "obscured but not secret" (`concepts/configuration/secret.md:306-307`). Secrets are stored unencrypted in etcd by default (`:36-37`). Committing them to Git exposes them to anyone with repository access.

Required steps:
- **Encryption at rest [P]:** turn it on with a provider other than `identity` (`tasks/administer-cluster/encrypt-data.md:60-72`), then rewrite existing Secrets so they are encrypted too (`:590-597`).
- **Least-privilege RBAC [C]:** don't grant `get`, `list` or `watch` on Secrets broadly. `list` and `watch` also reveal Secret contents (`concepts/security/rbac-good-practices.md:95-98`; `secret.md:44-46`).
- **Restrict Pod creation:** anyone who can create a Pod, or a Deployment, in the namespace can read every Secret there (`secret.md:38-40`). Workload-creation rights also grant the API access of any ServiceAccount in the namespace (`rbac-good-practices.md:100-108`).
- Use separate namespaces, and consider an external secret store (`secret.md:47,667-670`).

### 9. Storage reclaim policy

- **Effect on existing PVs:** dynamically provisioned PVs *inherit* the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`). If a PV's policy needs to change, it must be "edited or patched after it is created" (`concepts/storage/persistent-volumes.md:205-210`). The docs therefore imply that changing the class doesn't rewrite existing PVs **[inferred; verify]**.
- **Retain:** after the PVC is deleted, the PV is "released" and the data stays. Reclaiming it is manual (`:186-199`).
- **Delete:** removes both the PV and the external storage asset (`:201-205`).
- **PVC deletion vs StatefulSet deletion or scale-down:**
  - Deleting a PVC triggers the reclaim policy (`:180-183`).
  - Deleting or scaling down a StatefulSet does *not* delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-53`).
  - `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`) can change this, but requires the `StatefulSetAutoDeletePVC` feature gate (`:391-412`) **[P]**.
- **Choice [C]:** use `Retain` for the database's volumes.

### 10. Prioritized rollout and validation checklist

1. Take Secrets out of Git and rotate them; enable encryption at rest and rewrite existing Secrets; tighten RBAC, including who can create workloads (§8).
2. Patch database PVs to `Retain` and set the StorageClass to `Retain` (§9).
3. Confirm the CNI enforces NetworkPolicy; apply default-deny plus allow rules for ingress, DB and DNS; test reachability from both sides (§7).
4. Set CPU and memory requests on every container, then set up HPA (§5–6).
5. Add a startup probe sized to the measured worst-case start, plus readiness and liveness probes (§3).
6. Rollout: `maxSurge: 1`, `maxUnavailable: 0`, `minReadySeconds`, `progressDeadlineSeconds`; PDB `maxUnavailable: 1` with `AlwaysAllow` (§1).
7. Zone spread with `maxSkew: 1`, `minDomains: 3` and the zone label; size capacity so each zone can hold N+1 (§2).
8. Size the grace period and add `preStop` (§4).
9. Rehearse a drain, a rolling update and a zone loss under load.

**Limits the docs do not guarantee and that still need validation [N]:**
- Whether in-flight long requests finish within the grace period (`pod-lifecycle.md:572-573`).
- Whether there is enough capacity to schedule replacements after losing a zone (`topology-spread-constraints.md:613-620`).
- How long NetworkPolicy takes to become active, and how the specific CNI behaves (`network-policies.md:362-380`).
- How much HPA lag slow startup causes (`horizontal-pod-autoscale.md:163-178`).
- Database failover, connection limits and quorum. The docs don't cover these at all.
- Involuntary node loss still lowers availability regardless of the PDB (`disruptions.md:130-131`).