# Decision memo: production review of the six-replica API design (Kubernetes v1.32 docs only)

**Verdict: do not approve the design as proposed.** Three parts conflict with the docs: the rollout settings work against the PDB, Secrets are effectively stored in plaintext, and networking is fully open. Every path below is relative to `docs/`, followed by line numbers. Each claim is labelled **G** (documented guarantee), **C** (configuration choice), **P** (prerequisite) or **N** (the docs don't establish it).

### 1. Does the PDB guarantee five available replicas?
No. With six replicas and `minAvailable: 5`, the Eviction API allows one voluntary disruption at a time (`concepts/workloads/pods/disruptions.md:116-125`).
- **Node failure:** This is an involuntary disruption (`disruptions.md:21-32`). **G:** a PDB "cannot" prevent it, although the lost Pods still count against the budget (`disruptions.md:130-131`).
- **Node drain:** `kubectl drain` uses the Eviction API, which respects the PDB. It retries rejected evictions until they succeed or a timeout expires (`disruptions.md:107-116`), and drains block once the budget is used up (`disruptions.md:195-214`). **P:** this only holds if the tool calls the Eviction API rather than deleting Pods directly (`disruptions.md:107-109`). Consider `AlwaysAllow` for unhealthy-Pod eviction (`disruptions.md:138-141`).
- **Rolling update:** **G:** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability can drop to 4 (`concepts/workloads/controllers/deployment.md:1191-1199`).

**Recommendation (C):** use `maxUnavailable: 0, maxSurge: 1`. This combination is valid because only `maxUnavailable` and `maxSurge` both being 0 is forbidden (`deployment.md:1191-1210`). **N:** the docs don't show the cluster has spare capacity for the surge Pod. Also, the budget is computed from `.spec.replicas` (`disruptions.md:123-125`), so if the HPA ever runs at 5 replicas, no voluntary disruption is allowed at all. Set HPA `minReplicas` to at least 6, or use a percentage-based PDB.

### 2. Zone spreading
Use `maxSkew: 1` with `topologyKey: topology.kubernetes.io/zone` (example at `concepts/scheduling-eviction/topology-spread-constraints.md:527-529`).
- **maxSkew** limits how unevenly Pods may be distributed (`topology-spread-constraints.md:82-93`).
- **topologyKey** is a node label key. Nodes that lack it are skipped (`:117-123`, `:480-483`).
- **DoNotSchedule** (the default) leaves a Pod unscheduled if placing it would violate the skew. **ScheduleAnyway** places it anyway and only prefers lower skew (`:124-126`).
- **minDomains** works only with DoNotSchedule (`:95-115`).

When a constraint can't be satisfied, the docs suggest raising maxSkew or switching to ScheduleAnyway (`:345-350`, `:422-423`). **G (negative):** there is "no guarantee" the constraints stay satisfied when Pods are removed (`:607-608`). **N:** the docs don't fully describe how Pods are rebalanced when a zone is lost. Test that losing a zone causes either Pending Pods (DoNotSchedule) or skew (ScheduleAnyway).

### 3. Probes for slow startup
Add a `startupProbe` on the same endpoint as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup time. The docs' example is 30 × 10 s = 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:312-342`; `concepts/workloads/pods/pod-lifecycle.md:544-557`).
- **When the other probes begin (G):** all other probes are disabled until the startup probe succeeds (`pod-lifecycle.md:492-497`).
- **When traffic stops (G):** a readiness failure removes the Pod's IP from Service endpoints (`pod-lifecycle.md:485-490`; `probes.md:23-29`). Readiness should also check required back-ends such as the database (`pod-lifecycle.md:524-528`).
- **When the container restarts (G):** a liveness or startup probe failure kills the container under its restart policy (`pod-lifecycle.md:479-483`, `:495-496`).

### 4. Termination order
1. The Pod is marked Terminating and the grace-period clock is set (`pod-lifecycle.md:584-589`).
2. `preStop` runs within that grace period. If it overruns, the kubelet grants a one-off 2-second extension (`:591-601`).
3. SIGTERM is sent, or the image's STOPSIGNAL, to containers in arbitrary order (`:572`, `:603-610`).
4. At the same time, endpoints for the terminating Pod are marked `ready=false` and load balancers stop using them for regular traffic (`:612-628`).
5. When the grace period expires, SIGKILL is sent (`:573`, `:636-640`).

**Thirty seconds is not guaranteed to finish long requests.** It is only the default (`:594`), and the docs say to raise `terminationGracePeriodSeconds` if `preStop` needs longer (`:598-601`). **N:** the real duration of in-flight requests must be measured.

### 5. Resources
- **CPU limit:** enforced by throttling, a hard ceiling (`concepts/configuration/manage-resources-containers.md:43-45`, `:252-254`).
- **Memory limit:** enforced by OOM kill, and only under memory pressure (`:48-50`, `:261-262`).
- **No memory limit:** no upper bound on memory use (`:295-296`).
- **Limit without a request:** the limit is copied into the request (`:64-66`).
- **CPU request:** used for scheduling and as a weighting between containers (`:230-236`, `:255`).

**G (HPA):** if any container lacks a CPU request, the Pod's utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:90-101`). Set CPU requests on every container, including sidecars.

### 6. HPA behavior
The base formula is `ceil(current × metric/target)`, skipped if the ratio is within the 0.1 tolerance (`horizontal-pod-autoscale.md:137-147`).
- Terminating Pods are ignored. Pods with missing metrics, and not-yet-ready Pods for CPU, are set aside (`:153-165`).
- Missing metrics are assumed to be 100% of target on scale-down and 0% on scale-up. Not-yet-ready Pods count as 0% on scale-up. If this reverses the direction or lands within tolerance, the HPA does nothing (`:183-198`).
- The "not yet ready" windows are flag defaults: 30 s readiness delay and 5 min CPU-initialization period (`:166-179`).
- Downscaling picks the highest recommendation within 300 s (`:212-216`, `:480-484`). Upscaling has no stabilization window (`:484`).
- Reported status shows the raw utilization, not the adjusted ratio (`:199-202`).

Slow startup therefore delays and dampens scale-up.

### 7. Least-privilege networking
- **P:** NetworkPolicy requires a network plugin that enforces it. Without one, policies "will have no effect" (`concepts/services-networking/network-policies.md:16`, `:47-49`, `:93`).
- **G:** Pods are non-isolated by default. A Pod becomes isolated for a direction once any policy selecting it lists that direction in `policyTypes` (`:52-73`).
- **G:** Policies are additive. The result is the union of what they allow, and order doesn't matter (`:75-77`).
- **G:** A connection needs both the source's egress and the destination's ingress to allow it (`:79-81`).

**C:** Start with default-deny for both ingress and egress (`:214-260`). Then allow:
- ingress to the API from the ingress or client namespace;
- egress to the database port;
- egress to DNS.

A DNS allowance alongside default-deny is recommended in `concepts/security/multi-tenancy.md:216-219`. **N:** `network-policies.md` itself gives no DNS example. Policies take effect asynchronously, with no guaranteed timing (`network-policies.md:362-380`).

### 8. Secrets
Base64 is not protection: such a value "is obscured but not secret" (`concepts/configuration/secret.md:306`). Secrets are stored unencrypted in etcd by default, and anyone who can create a Pod, or a Deployment, in the namespace can read them (`secret.md:34-40`).

Required steps (`secret.md:42-48`):
- **Encryption at rest:** the default `identity` provider gives no confidentiality (`tasks/administer-cluster/encrypt-data.md:60-73`, `:234-235`). After enabling encryption, rewrite existing Secrets with `kubectl get secrets -A -o json | kubectl replace -f -` (`encrypt-data.md:590-606`).
- **Least-privilege RBAC:** `list` and `watch` reveal Secret contents just as `get` does (`concepts/security/rbac-good-practices.md:95-98`). Permission to create workloads implicitly grants access to Secrets and to service-account permissions (`rbac-good-practices.md:102-107`).

Remove the Secrets from Git. **N:** the docs don't cover securing Git or an external secret store (the store is only linked, at `secret.md:48`).

### 9. Storage reclaim policy
- A StorageClass's `reclaimPolicy` applies when a PV is dynamically provisioned, and defaults to `Delete` (`concepts/storage/storage-classes.md:33-36`, `:126-132`).
- Dynamically provisioned PVs inherit it. Otherwise "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`).
- **Inference (N):** changing the class therefore does not rewrite existing PVs. The linked change-PV-reclaim-policy task isn't in this corpus. Patch each existing PV individually.

Comparing the two policies:
- **Retain:** deleting the PVC leaves the PV "Released", and the storage asset survives even after the PV is deleted (`persistent-volumes.md:185-197`).
- **Delete:** removes both the PV and the external asset (`:201-205`).

StatefulSets: deleting or scaling down does not delete volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). The `persistentVolumeClaimRetentionPolicy` `whenDeleted`/`whenScaled` settings default to Retain and need the `StatefulSetAutoDeletePVC` feature gate (`statefulset.md:391-423`). Deleting a PVC directly, though, triggers the PV's own reclaim policy. Use **Retain** for database data.

### 10. Prioritized rollout and validation checklist
1. Enable encryption at rest, rewrite existing Secrets, remove them from Git, and tighten RBAC (Q8).
2. Set `maxUnavailable: 0, maxSurge: 1`. Keep HPA `minReplicas` at 6 or more, or switch the PDB to a percentage. Use eviction-based drains with `AlwaysAllow` (Q1).
3. Add CPU requests to every container, set memory limits, and confirm the HPA reports utilization (Q5–6).
4. Add startup, readiness and liveness probes sized to measured startup time (Q3).
5. Add `preStop` and a grace period longer than measured request duration plus drain time (Q4).
6. Add the zone spread constraint and test losing a zone (Q2).
7. Confirm the CNI enforces policy, then apply default-deny plus allow rules for clients, the database and DNS (Q7).
8. Set the StorageClass to Retain and patch existing PVs (Q9).

**Limits these docs do not guarantee, which need application or cluster testing:**
- that the CNI actually enforces NetworkPolicy, and how fast (`network-policies.md:16`, `:380`);
- that 30 s, or any grace period, covers the longest in-flight request (`pod-lifecycle.md:598-601`);
- worst-case startup time, which the startup probe must cover (`probes.md:317-318`);
- spare capacity per zone for surge and replacement Pods (`deployment.md:1203-1210`; `topology-spread-constraints.md:607-608`);
- that the metrics pipeline is healthy, given that missing metrics dampen scaling (`horizontal-pod-autoscale.md:183-186`);
- that the storage plugin supports `Delete`/`Retain` as expected (`persistent-volumes.md:201`);
- database connection limits during surge and failover, which the docs don't address.