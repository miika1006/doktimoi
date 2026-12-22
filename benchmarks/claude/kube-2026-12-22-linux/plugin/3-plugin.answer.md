I have all the evidence I need and am writing the memo now.

# Decision memo: API Deployment production review (Kubernetes v1.32 docs)

**Recommendation:** Do not approve the design as proposed. The PDB and the rollout settings conflict. The 30-second grace period is not shown to be enough. Networking is open by default. Secrets in Git are only encoded, not protected. The storage defaults can delete data. Each point below is labelled as one of: **Guarantee** (the docs say Kubernetes does it), **Config** (a setting the team chooses), **Prereq** (something the cluster must provide), or **Not established** (the docs don't settle it). All paths are under `docs/`.

---

### 1. PDB `minAvailable: 5`

- **Node failure:** **Guarantee:** a PDB does not protect against this. "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:130-131`). Losing a node with two Pods leaves four.
- **Node drain:** **Guarantee, with conditions:** this case is protected only when the tool uses the Eviction API. `kubectl drain` evicts and retries rejected requests until it finishes or times out (`disruptions.md:107-116`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time (`disruptions.md:118-121`). Healthy means `Ready=True`. Under the default `IfHealthyBudget` policy, a misbehaving app can block the drain (`tasks/run-application/configure-pdb.md:244-278`). The docs recommend `AlwaysAllow` (`disruptions.md:138-141`). An evicted Pod still gets its normal grace period (`disruptions.md:143-145`).
- **Rolling update:** **Guarantee:** a PDB does not limit this. Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With `maxUnavailable: 2`, the rollout can go down to 4 available Pods, which contradicts the PDB's intent.
- **Recommended Config:** `maxUnavailable: 0`, `maxSurge: 1` (or 2). This is allowed because only one of the two may be 0. The default for each is 25% (`concepts/workloads/controllers/deployment.md:1189-1212`). Keep the PDB at 5. Never set it to 6, because "minAvailable … the number of replicas" means a drain never completes (`configure-pdb.md:157-161`).

### 2. Zone spreading

- **Config:** add `topologySpreadConstraints` with `topologyKey: topology.kubernetes.io/zone` and `maxSkew: 1`.
- **`DoNotSchedule`:** `maxSkew` is a hard limit on the difference from the global minimum across eligible zones.
- **`ScheduleAnyway`:** the scheduler only prefers zones that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:82-93`). That preference is weighed together with other scheduling priorities (`:350-354`).
- **Built-in default:** without a constraint you get only zone `maxSkew: 5` with `ScheduleAnyway` (`:536-547`), which is too weak for 6 replicas.
- **Known limitations:** spread is not maintained when Pods are removed. Zones are only known from nodes that currently exist, so a node pool scaled to zero is invisible to the scheduler (`:607-623`).
- **Not established, inference:** if a zone goes down while its nodes still exist, `DoNotSchedule` with `maxSkew: 1` may leave replacement Pods Pending. `ScheduleAnyway` would place them in the remaining zones. Suggested setup: use `DoNotSchedule` on hostname plus `ScheduleAnyway` on zone, or test zone loss explicitly.

### 3. Probes for slow startup

- **Startup probe:** "All other probes are disabled if a startup probe is provided, until it succeeds." If it fails, the container is killed and its restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:494-499`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35`).
- **Config:** size `failureThreshold × periodSeconds` to cover the worst-case startup time. The docs' example is 30×10s (`…startup-probes.md:313-340`).
- **When traffic stops:** when the readiness probe fails, the Pod's IP is removed from Service endpoints. Readiness starts as `Failure` (`pod-lifecycle.md:485-490`).
- **When the container restarts:** when the liveness probe fails (`pod-lifecycle.md:480-484`).
- Use readiness and liveness on the same endpoint, with a higher `failureThreshold` for liveness. That way the Pod is taken out of traffic before it is killed (`…startup-probes.md:19-21`).
- **Not established:** a liveness check must not depend on the database, or a database outage will restart every Pod. The docs don't say this; it is design judgement.

### 4. Termination order

From `pod-lifecycle.md:559-640`:

1. The Pod is marked Terminating, and the grace-period clock starts. The default is 30 s.
2. `preStop` runs. If it is still running when the grace period ends, the kubelet adds a one-off 2 seconds.
3. SIGTERM is sent to PID 1 in each container, in arbitrary order.
4. **At the same time** as step 1, the control plane starts removing the Pod from EndpointSlices. Terminating endpoints have `ready=false`, and `serving` shows whether the Pod is actually still serving (`concepts/services-networking/endpoint-slices.md:102-117`).
5. When the grace period expires, SIGKILL is sent.

**Guarantee:** `preStop` counts against the same grace period, and you "must modify `terminationGracePeriodSeconds`" if it needs more time.

**Not established:** nothing in the docs says 30 s is enough for long requests. Set the grace period to at least `preStop` delay + the longest request + a safety margin. Then measure it.

### 5. Resources

- **CPU limits** are enforced by throttling. **Memory limits** are enforced by OOM kills, which are reactive and only happen under memory pressure (`concepts/configuration/manage-resources-containers.md:43-54`).
- **HPA and missing requests:** if any container lacks a CPU request, "CPU utilization for the Pod will not be defined and the autoscaler will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:99-102`).
- **Config:** set CPU requests on every container, including sidecars. Set memory limits.
- **Not established:** whether a CPU limit hurts latency for long requests. Measure throttling under load.

### 6. HPA behaviour

- **Raw ratio:** `desired = ceil(current × metric/target)`, skipped within a 0.1 tolerance (`horizontal-pod-autoscale.md:131-150`).
- **Pods set aside:** Pods being deleted or failed are ignored. Pods missing metrics, or not yet ready (CPU), are set aside (`:152-165`). Readiness timing uses a 30 s initial-readiness delay and a 5 min CPU initialization period (`:167-179`).
- **Conservative recompute:** missing metrics are counted as 100% for scale-down and 0% for scale-up. Not-yet-ready Pods are counted as 0%. If the recomputed ratio reverses direction or falls within tolerance, nothing happens. Status still reports the original average (`:181-202`).
- **Downscale stabilization:** the default window is 300 s. Scale-up has no window, limited to max(4 Pods, 100%) per 15 s (`:457-486`).
- **Why this matters:** slow startup means new Pods are set aside, which damps scale-up. Set `minReplicas ≥ 6` so the HPA can't undercut the PDB/zone design. HPA scales only while at least one metric is available (`reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v1.md:88`).

### 7. Network policy

- **Default:** Pods are non-isolated in both directions. A policy that selects a Pod and lists `Ingress`/`Egress` in `policyTypes` isolates it in that direction. Allowed traffic is the union of all applicable policies, so policies never conflict (`concepts/services-networking/network-policies.md:51-77`).
- **Both ends:** a connection needs the source's egress **and** the destination's ingress to allow it (`:79-81`).
- **Config:**
  - a namespace default-deny-all policy (`:256-262`);
  - allow ingress from the ingress/frontend to the API port;
  - allow egress from the API to the database port, and ingress to the database from the API;
  - allow egress to DNS.
- **Not established:** the DNS rule is inference (Pods default to `ClusterFirst` DNS, `reference/kubernetes-api/workload-resources/pod-v1.md:371`). The docs I retrieved give no DNS policy example.
- **Prereq:** without a network plugin that supports NetworkPolicy, these objects "will have no effect" (`network-policies.md:47-49`). Support for `endPort` also depends on the CNI (`:299-307`).

### 8. Secrets

- **Base64 is not protection.** Secrets are "by default, stored unencrypted" in etcd. Anyone with API or etcd access can read them, and so can anyone allowed to create Pods or Deployments in the namespace (`concepts/configuration/secret.md:35-48`). Base64 is "obscured but not secret" (`:305-307`). Committing Secrets to Git therefore exposes them in plain form.
- **Encryption at rest (Config/Prereq):** enable it, verify the `k8s:enc:` prefix in etcd (`tasks/administer-cluster/encrypt-data.md:574-577`), and remove `identity` only once every Secret is encrypted (`:619-634`). A locally managed key does not protect against a host compromise (`:317-320`).
- **RBAC:** grant least-privilege access to Secrets.
- **Why Pod creation matters:** permission to create workloads implicitly grants access to the namespace's Secrets and to every ServiceAccount's permissions there. Use namespaces as trust boundaries and enforce Pod Security (`concepts/security/rbac-good-practices.md:102-120`).

### 9. Storage reclaim

- **Retain vs Delete:** dynamically provisioned PVs take their reclaim policy from the StorageClass, and it defaults to **Delete** (`concepts/storage/storage-classes.md:128-135`). With Delete, removing the PV also deletes the external storage asset. With Retain, the PV becomes "Released", and cleanup is manual (`concepts/storage/persistent-volumes.md:186-210`).
- **Changing the StorageClass policy:** the docs say PVs "inherit" the class policy when created. Otherwise "the PV must be edited or patched after it is created" (`persistent-volumes.md:203-210`).
  - **Inference:** changing the StorageClass does not change existing PVs. Patch each PV yourself.
- **PVC deletion vs StatefulSet deletion/scaling (for the database):**
  - Deleting a **PVC** triggers the reclaim policy.
  - Deleting or scaling down a **StatefulSet** does not delete its volumes (`concepts/workloads/controllers/statefulset.md:49-64`).
  - `persistentVolumeClaimRetentionPolicy` (default `Retain`) can change that only when the set is deleted or scaled down, not on node failure (`statefulset.md:387-424`).
- **Config:** use `Retain` for database storage. Volumes cannot attach across zones (`reference/labels-annotations-taints/_index.md:1118-1120`).

### 10. Prioritized checklist

1. Remove Secrets from Git. Enable and verify encryption at rest. Tighten RBAC on Secrets and Pod creation, and enforce Pod Security.
2. Set the database StorageClass and existing PVs to `Retain`.
3. Change the rollout to `maxUnavailable: 0`, `maxSurge: 1`. Keep the PDB at 5 with `unhealthyPodEvictionPolicy: AlwaysAllow`.
4. Add startup, readiness and liveness probes, plus `preStop`. Set `terminationGracePeriodSeconds` from measured request durations.
5. Set CPU requests on all containers and memory limits. Set HPA `minReplicas: 6`.
6. Add zone and hostname spread constraints.
7. Confirm the CNI enforces NetworkPolicy. Apply default-deny, then the allow rules (including DNS), and test both ends of each connection.
8. Rehearse drain, node loss, zone loss, a rollout under load and HPA behaviour, and watch the `serving` endpoints.

**Limits these docs don't guarantee; validate them:**
- **(a) Request completion:** whether the grace period and `preStop` actually let long requests finish, and whether load balancers respect terminating endpoints.
- **(b) Startup time:** the worst case, to size the startup probe.
- **(c) Zone loss:** whether `DoNotSchedule` leaves Pods Pending and whether there is spare capacity in the other zones. Zone discovery breaks with node pools scaled to zero.
- **(d) CNI:** NetworkPolicy and `endPort` enforcement.
- **(e) Node failure:** the PDB cannot keep five Pods available.
- **(f) CPU throttling:** latency impact, and how much HPA reaction is damped during slow startup.
- **(g) Database:** its own resilience. The docs say nothing about connection draining or application-level failover.