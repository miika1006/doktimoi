# Decision memo: API Deployment production review (Kubernetes v1.32 docs)

**Verdict:** Do not approve the design as written. The rollout configuration conflicts with the PDB. The 30-second grace period is not shown to be enough for long requests. Networking and Secret handling fall below the safe practices the docs describe. Storage defaults could delete data.

Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs. Unlabeled arithmetic is my own inference. All paths are under `docs/`.

---

### 1. Does the PDB guarantee five available replicas?

No, not in any of the three cases.

- **Node failure.** This is an involuntary disruption (`concepts/workloads/pods/disruptions.md:26-34`). PDBs cannot prevent involuntary disruptions, although those disruptions do count against the budget **[G]** (`disruptions.md:94-131`, last lines). Losing a node that runs two replicas leaves four.
- **Node drain.** `kubectl drain` uses the Eviction API. Rejected evictions are retried until the Pods are gone or a timeout is reached (`disruptions.md:96-121`). With six replicas and `minAvailable: 5`, one voluntary eviction is allowed at a time. If one Pod is already unavailable, the drain stalls. If the budget allows zero evictions, "the drain never completes" (`tasks/run-application/configure-pdb.md:157-161`). This only applies to tools that actually call the Eviction API **[P]**.
- **Rolling update.** Deployments are not limited by PDBs during rolling upgrades (`disruptions.md:133-136`). With `maxUnavailable: 2`, at least 4 of 6 Pods stay available. The field sets a floor of desired Pods minus `maxUnavailable` (`concepts/workloads/controllers/deployment.md:1191-1199`). So the update itself can go below five **[G]**.

**Recommendation [C]:** set `maxUnavailable: 0` with `maxSurge: 1`. Both cannot be 0 at once (`deployment.md:1191-1199`). This keeps the rollout floor at six desired replicas. Consider `minAvailable: 4` (or `maxUnavailable: 1`) so drains don't stall.

### 2. How should replicas be spread across zones?

- **`topologyKey`** names a node label. Nodes with the same value form one domain. Nodes without the label are skipped (`concepts/scheduling-eviction/topology-spread-constraints.md:118-122, 292-295`). Node labels must be consistent across the cluster **[P]** (`:249-260`).
- **`maxSkew`** is the largest allowed difference from the global minimum under `DoNotSchedule` (`:83-91`). For six Pods in three zones, use `maxSkew: 1` with `topology.kubernetes.io/zone` **[C]**.
- **`DoNotSchedule`** is the default. It leaves a Pod Pending if the constraint can't be met (`:124-126, 292-295`).
- **`ScheduleAnyway`** only prefers lower skew, weighted together with other scheduler priorities (`:350-354`).
- **`minDomains`** is only valid with `DoNotSchedule`. If fewer eligible domains exist than `minDomains`, the global minimum is treated as 0 (`:95-117`).

**If a zone is unavailable:**
- Domains come from existing nodes only, so a zone with zero nodes isn't considered (`:607-623`).
- With `DoNotSchedule` plus `minDomains: 3`, replacement Pods can stay Pending. This is inference from `:109-112` and `:292-295`.
- The constraints aren't re-checked when Pods are removed (`:607-610`).

**Recommendation [C]:** use `ScheduleAnyway` for capacity during a zone outage, or `DoNotSchedule` for strict spread. Validate the choice in a zone-failure drill **[N]**.

### 3. Which probes fit slow startup?

- **startupProbe:** set `failureThreshold × periodSeconds` to cover the worst-case startup. The example gives 300s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **When other probes begin:** all other probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:476-500`).
- **When a container restarts:** if the startup or liveness probe fails, the kubelet kills the container and the restart policy applies (`pod-lifecycle.md:476-500`, startup example `:313-347`).
- **When traffic stops:** if readiness fails, the Pod's IP is removed from Service endpoints. Readiness defaults to `Failure` before its initial delay (`pod-lifecycle.md:476-500`; `…probes.md:19-29`).
- Readiness and liveness don't depend on each other (`…probes.md:364-368`).
- Use a liveness `failureThreshold` higher than readiness, so the Pod is marked not-ready before it is killed (`…probes.md:19-29`) **[C]**.

### 4. Termination order — is 30 seconds enough?

The order, from `pod-lifecycle.md:584-640`:
1. The Pod is marked Terminating.
2. The `preStop` hook runs. The grace-period clock starts *before* `preStop` (`reference/kubernetes-api/workload-resources/pod-v1.md:1701`).
3. If `preStop` is still running when the grace period ends, the kubelet grants a one-off 2-second extension (`pod-lifecycle.md:596-601`).
4. TERM is sent to process 1 in each container, in arbitrary order. Runtimes may use the image's STOPSIGNAL instead (`:572-582`).
5. When the grace period expires, SIGKILL is sent to remaining processes (`:572-582, 635-640`).

**Service endpoints:** at the same time, terminating endpoints stay in EndpointSlices with `ready=false`, so regular traffic stops. `serving` shows actual readiness during draining (`pod-lifecycle.md:612-630`; `concepts/services-networking/endpoint-slices.md:102-117`).

**Is 30 seconds guaranteed? No.** 30s is only the default (`pod-lifecycle.md:584-596`). `preStop` time comes out of the same budget, and a longer `preStop` requires raising `terminationGracePeriodSeconds` (`:596-601`). Soft node-pressure evictions can cap the grace period via `evictionMaxPodGracePeriod` (`reference/config-api/kubelet-config.v1beta1.md:1137-1141`).

**Recommendation [C]:** set the grace period above the measured longest request plus `preStop` time. Whether requests actually finish is **[N]**.

### 5. CPU and memory requests and limits

- **CPU limits** are enforced by throttling and are a hard ceiling (`concepts/configuration/manage-resources-containers.md:32-61`).
- **Memory limits** are enforced reactively by OOM kills, and only under memory pressure. A container can briefly exceed its limit (`manage-resources-containers.md:32-61`).
- **Requests** don't cap usage. A container may use more than its request if the node has spare capacity (`manage-resources-containers.md:32-34`).
- **HPA dependency:** CPU utilization is a percentage of the request. If any container lacks a CPU request, utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-121`).
- **Recommendation [C]:** set a CPU request on every container, including sidecars.

### 6. HPA: missing metrics, unready Pods, and stabilization

- **Formula:** `desired = ceil(current × currentMetric / desiredMetric)`. Ratios within 0.1 (the default tolerance) cause no scaling (`horizontal-pod-autoscale.md:131-165`).
- **Excluded Pods:** Pods being deleted are ignored, and failed Pods are discarded.
- **Set-aside Pods:** Pods with missing metrics are set aside. For CPU, so are not-yet-ready Pods and Pods whose last metric predates readiness (`:131-165`).
- **Scale-up damping:** not-yet-ready Pods are assumed to use 0%, which dampens scale-up (`:188-202`).
- **Recalculated ratio:** if it reverses direction or falls within tolerance, nothing happens. Status still reports the original utilization (`:188-202`).
- **Downscale window:** 300s by default, with no window for scale-up (`:457-486`).
- **Slow startup interaction (inference):** set-aside unready Pods will slow scale-up response.
- **Metrics prerequisite [P]:** Metrics Server must be installed separately (`:89-121`).

### 7. Least-privilege networking

**Isolation model** (`concepts/services-networking/network-policies.md:53-81`):
- Pods are non-isolated by default in both directions.
- A Pod becomes isolated for a direction once any policy selecting it lists that direction in `policyTypes`.
- Allowed connections are the union of all applicable policies, which are additive and never conflict. Reply traffic is implicitly allowed.
- Both ends must agree: the source's egress and the destination's ingress must each allow a connection.

**Recommendation [C]:**
- Add namespace default-deny policies for ingress and egress (`:236-242`).
- Allow ingress to the API only from known client selectors and on its port.
- Allow egress from the API only to the database. The database side needs a matching ingress rule.
- Be careful with `from` syntax: separate list items are ORed (`:170-188`).

**DNS [N]:** the retrieved passages give no DNS-specific rule. As inference, once egress is isolated, DNS traffic must be explicitly allowed or name resolution will fail.

**Prerequisites [P]:**
- The network plugin must support NetworkPolicy. Otherwise policies have no effect (`:47-49`).
- Whether a policy change affects existing connections is implementation-defined (`:466-472`).
- `ipBlock` interaction with NAT varies by plugin (`:192-199`).

### 8. Are base64-encoded Secrets in Git sufficient?

No. The docs say Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. Anyone who can create a Pod — or a Deployment — in the namespace can read any Secret there (`concepts/configuration/secret.md:35-41`).

Required steps (`secret.md:43-50`):
- Enable encryption at rest **[P]**. Encryption keeps etcd backup holders from reading object content (`tasks/administer-cluster/securing-a-cluster.md:253-265`).
- Configure least-privilege RBAC for Secrets.
- Restrict Secret access to specific containers.
- Consider external secret stores.

Git storage is outside the docs' scope **[N]**. By inference, base64 in Git is equivalent to plaintext. Replace it with an external store or encrypted workflow, and limit who can create Pods or Deployments.

### 9. Reclaim policy and storage lifecycle

- **Default:** dynamically provisioned PVs inherit the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`; `concepts/storage/persistent-volumes.md:203-210`).
- **Changing the StorageClass doesn't fix existing PVs.** The docs say existing PVs "must be edited or patched after it is created" (`persistent-volumes.md:203-210`). This implies a class change only affects future provisioning.
- **Delete:** removes the PV and the external storage asset (`persistent-volumes.md:203-210`).
- **Retain:** after PVC deletion, the PV becomes Released and keeps its data. Reclaiming it is a manual process (`persistent-volumes.md:187-199`).
- **StatefulSet deletion and scale-down:** `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) applies only to StatefulSet deletion or scale-down (`concepts/workloads/controllers/statefulset.md:417-423`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-157`). It requires the `StatefulSetAutoDeletePVC` feature gate **[P]** (`statefulset.md:391-394`).
- **Node failure:** the existing PVC is kept and reattached to the replacement Pod (`statefulset.md:417-423`).
- **Deleting a PVC directly** triggers the PV reclaim policy. That is a separate step from anything the StatefulSet does.
- **Recommendation [C]:** use `Retain` for database volumes, and patch existing PVs explicitly.

### 10. Prioritized rollout and validation checklist

1. Enable encryption at rest, tighten Secret RBAC, and restrict who can create Pods or Deployments. Remove plaintext/base64 Secrets from Git (§8).
2. Patch existing database PVs to `Retain`, and set `Retain` on the StorageClass. Confirm the PVC retention policy (§9).
3. Rollout: `maxUnavailable: 0`, `maxSurge: 1`. Rethink the PDB value so drains don't stall (§1).
4. Probes: startupProbe sized to worst-case startup, readiness probe, and a more tolerant liveness probe (§3).
5. Raise `terminationGracePeriodSeconds` above `preStop` time plus the longest request, and add a `preStop` drain (§4).
6. Set CPU and memory requests on every container, plus memory limits. Verify Metrics Server is installed (§5–6).
7. Zone topology spread constraint. Choose and document the `whenUnsatisfiable` mode (§2).
8. Confirm the CNI enforces NetworkPolicy, then apply default-deny, explicit allows, and DNS egress (§7).
9. Run drills: node drain, zone loss, rolling update under load, and HPA scale-out during slow startup.

**Limits that still need validation (not guaranteed by these docs):**
- **Long requests:** whether they finish within the grace period, and how clients and load balancers react to terminating endpoints (§4).
- **Zone capacity:** whether there is enough capacity, plus node-autoscaler awareness of empty zones (`topology-spread-constraints.md:607-623`).
- **CNI enforcement:** NetworkPolicy enforcement and DNS reachability, and existing-connection behavior (`network-policies.md:47-49, 466-472`).
- **Involuntary loss:** the PDB cannot prevent replicas from dropping below five during node or zone failure (`disruptions.md:94-131`).
- **Database:** failover, quorum, and storage-provider `Delete` support are outside these documents.