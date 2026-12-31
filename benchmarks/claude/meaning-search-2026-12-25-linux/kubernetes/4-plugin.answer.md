# Decision memo: API Deployment production review (Kubernetes v1.32)

**Recommendation:** don't approve the design as written. Four parts need to change: the PDB and rollout settings work against each other, there is no network isolation, the Secrets are effectively stored in plain text, and the storage reclaim behaviour defaults to deleting data. Citations are `docs/`-relative paths with line ranges.

Each answer marks claims as **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, or **[N]** not established by the docs (my inference or a gap).

---

### 1. Does the PDB keep five replicas available?

No, it only does so in one of the three cases.

- **Node failure:** [G] PDBs "cannot prevent" involuntary disruptions, although those disruptions still count against the budget (`concepts/workloads/pods/disruptions.md:26-34`, `:126-127`). The docs say plainly that "a disruption budget does not truly guarantee" the minimum and "can only protect against voluntary evictions" (`tasks/run-application/configure-pdb.md:148-156`).
- **Node drain:** [G] `kubectl drain` uses the Eviction API. Evictions can be refused, and drain keeps retrying until its timeout (`disruptions.md:107-116`). With `minAvailable: 5`, an eviction is allowed only if it leaves five or more healthy Pods (`configure-pdb.md:131-132`). With six replicas, that means one eviction at a time. If a replica is already down, drains stall. [G] Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:62-65`).
- **Rolling update:** [G] Pods removed by a rollout count against the budget, but Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). `maxUnavailable: 2` permits 4 of 6 available (`concepts/workloads/controllers/deployment.md:1190-1199`), which is below the PDB's intent.

**Recommendation [C]:** use `maxUnavailable: 0` with `maxSurge: 1`. Both values can't be 0 at once, and surge is capped above the desired count (`deployment.md:1194`, `:1201-1210`). Also consider PDB `maxUnavailable: 1`, which the docs recommend because it adjusts automatically when the replica count changes (`configure-pdb.md:173-176`). This matters under HPA.

### 2. Zone spreading

[C] Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`.

- [G] With `DoNotSchedule`, `maxSkew` is the largest allowed difference from the global minimum across eligible domains (`concepts/scheduling-eviction/topology-spread-constraints.md:83-93`).
- [G] `ScheduleAnyway` only prefers domains that reduce skew, and that preference is weighed together with other scoring (`:92-93`, `:350-354`).
- [N] With `DoNotSchedule`, if a zone is lost, replacement Pods may stay Pending rather than pile into the remaining zones. This is my inference from the hard-constraint semantics.
- [G] Zones are discovered only from nodes that exist. A node group scaled to zero isn't considered. Constraints also aren't re-enforced when Pods are removed (`:605-623`).
- **Arithmetic [N]:** at 2 Pods per zone, one zone outage leaves 4 replicas, which is below `minAvailable: 5`.

### 3. Probes for slow startup

- [G] Startup probe: until it succeeds, all other probes are disabled. If it fails, the container is killed and restarted under its restart policy (`concepts/workloads/pods/pod-lifecycle.md:493-498`).
- [C] Size the startup probe so that `failureThreshold × periodSeconds` covers the worst-case startup. The documented example is 30 × 10 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-340`).
- [G] Readiness failure removes the Pod's IP from Service endpoints, so traffic stops but the container is not restarted. Readiness defaults to `Failure` before the initial delay (`pod-lifecycle.md:485-490`).
- [G] Liveness failure kills the container (`:479-483`). [C] Only add a liveness probe if the process can't crash on its own when it fails (`:504-510`).

### 4. Termination order

1. [G] The Pod is marked terminating.
2. [G] `preStop` runs. The grace-period countdown **starts before** `preStop` runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1007-1008`).
3. [G] TERM is sent. Many runtimes send the image's configured `STOPSIGNAL` instead (`pod-lifecycle.md:572-578`, `:585-610`).
4. [G] When the grace period expires, KILL is sent. If `preStop` is still running at that point, there is a one-off extension of 2 seconds (`:596-601`).
5. [G] At the same time as step 1, endpoints are marked terminating with `ready=false`, so load balancers stop sending regular traffic (`pod-lifecycle.md:611-628`). The `serving` condition shows readiness while a Pod is terminating (`concepts/services-networking/endpoint-slices.md:104-108`).

**Is 30 seconds enough? [N] No guarantee.** 30 s is only the default. You must raise `terminationGracePeriodSeconds` if `preStop` needs longer (`pod-lifecycle.md:596-601`). Measure the longest request duration plus the `preStop` time.

### 5. Resources

- [G] CPU limits are enforced by throttling (`concepts/configuration/manage-resources-containers.md:43-46`). By default this uses CFS quota (`tasks/administer-cluster/cpu-management-policies.md:43-52`).
- [G] Memory limits are enforced reactively by OOM kills, and only under memory pressure (`manage-resources-containers.md:48-54`).
- [P] Utilization is current usage divided by the **request**, so requests "should be specified" for HPA to work (`tasks/run-application/horizontal-pod-autoscale.md:257-274`).
- [N] The exact HPA behaviour when requests are missing isn't stated in the passages I found. Treat CPU requests as mandatory.
- [G] Utilization is summed across all containers in the Pod, which can hide one container that is saturated (`:276-281`).

### 6. HPA behaviour

- [G] Pods that are being deleted are ignored. Pods missing metrics are set aside, and so are not-yet-ready Pods when scaling on CPU (`horizontal-pod-autoscale.md:154-165`).
- [G] Readiness windows: the initial-readiness delay defaults to 30 s and the CPU initialization period defaults to 5 min (`:167-178`).
- [G] Missing metrics are counted as 100% of target for scale-down and 0% for scale-up. Not-yet-ready Pods count as 0% on scale-up (`:183-191`).
- [G] If this recalculation reverses the scaling direction or lands within tolerance, the HPA does nothing (`:193-197`). The default tolerance is 0.1 (`:141-147`).
- [G] Default scale-down stabilization is 300 s. Scale-up has no stabilization window, but is capped at 4 Pods or 100% per 15 s (`:461-486`).
- **Why scaling differs from the raw ratio:** set-aside Pods, the conservative assumptions above, tolerance, stabilization, and rate policies. [G] HPA status still reports the original unadjusted average (`:199-202`).
- **Startup interaction [N]:** slow startup and these readiness windows interact, so validate them together.

### 7. Least-privilege networking

- [P] Policies have no effect unless the network plugin supports NetworkPolicy (`concepts/services-networking/network-policies.md:47-49`). Features like `endPort` also need plugin support (`:302-307`).
- [G] Ingress and egress isolation are independent (`:51-58`). Once a Pod is isolated in a direction, only the listed traffic is allowed, and reply traffic is implicitly allowed (`:59-65`).
- [G] Policies are additive unions (`:75-77`). A connection needs both the source's egress and the destination's ingress to allow it (`:79-81`).
- [C] Start from default-deny for both directions (`:256-262`). Set `policyTypes` explicitly to include Egress (`reference/kubernetes-api/policy-resources/network-policy-v1.md:67`).
- [C] Then allow, as needed:
  - ingress from the Service clients;
  - egress to the database's Pods or CIDR and port;
  - egress to DNS.
- **DNS [N]:** no passage I found names DNS explicitly. Allowing it is my inference from the egress-isolation rule (`network-policies.md:59-65`).

### 8. Secrets

- [G] Base64 is not protection. Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and anyone who can create Pods in the namespace (including through a Deployment) can read any Secret there (`concepts/configuration/secret.md:34-40`).
- [C] Recommended steps (`secret.md:41-50`):
  - enable encryption at rest;
  - use least-privilege RBAC;
  - restrict Secret access to specific containers;
  - consider external secret stores.
- [G] Verify encryption by checking for the stored prefix `k8s:enc:aescbc:v1:` (`tasks/administer-cluster/encrypt-data.md:574-579`).
- [G] Workload-creation rights implicitly grant access to Secrets and service accounts. Enforce Baseline or Restricted Pod Security (`concepts/security/rbac-good-practices.md:102-115`).
- **Git [N]:** encrypt-at-rest does nothing for Secrets committed to Git. Remove them from the repository (my inference).

### 9. Storage reclaim

- [G] Dynamically provisioned PVs inherit the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`, `persistent-volumes.md:203-210`). Otherwise "the PV must be edited or patched after it is created" (`:207-210`).
- **Changing the class [N]:** these passages imply that a StorageClass change does not rewrite existing PVs; each PV must be patched individually. The docs don't state this explicitly, and they don't say whether a class's `reclaimPolicy` can be updated at all.
- [G] `Retain`: after the PVC is deleted, the PV is "Released" and must be cleaned up manually (`persistent-volumes.md:187-199`).
- [G] `Delete`: deletes both the PV and the external storage asset (`:203-206`).
- [G] Deleting or scaling down a StatefulSet does not delete its volumes (`concepts/workloads/controllers/statefulset.md:49-54`). By default its PVCs are kept until deleted manually, and `persistentVolumeClaimRetentionPolicy` can change that (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:132`).
- [G] Deleting a PVC is what triggers reclaim (`persistent-volumes.md:180-183`).
- [C] Use `Retain` for the database data.

### 10. Prioritized checklist

1. Remove Secrets from Git. Enable encryption at rest and verify it in etcd. Tighten RBAC and Pod Security.
2. Confirm the CNI enforces NetworkPolicy. Apply default-deny, then the allow rules (clients, database, DNS), and test both ends of each connection.
3. Patch existing database PVs to `Retain`. Set `Retain` on the StorageClass used for new PVs. Audit PVC retention.
4. Set the rollout to `maxSurge: 1` / `maxUnavailable: 0`. Switch the PDB to `maxUnavailable: 1`, then rehearse a drain.
5. Add zone spread constraints and test a simulated zone loss.
6. Configure the startup, readiness and liveness probes. Set CPU and memory requests and a memory limit.
7. Raise `terminationGracePeriodSeconds` above `preStop` time plus the longest request.
8. Load-test HPA, including stabilization and startup windows.

**Limits these docs don't guarantee; they need application or cluster validation:**

- that the longest request finishes within the grace period, and how quickly the load balancer reacts to terminating endpoints;
- capacity in the surviving zones, and whether the node autoscaler is aware of topology (`topology-spread-constraints.md:620-623`);
- whether the CNI actually enforces NetworkPolicy, including `endPort`;
- the worst-case startup time used to size the startup probe;
- how the database handles connection churn when Pods terminate;
- whether the storage plugin supports `Delete`, and data recovery after a `Retain` release.