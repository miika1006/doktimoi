I have evidence for all ten questions. The one gap is DNS: the NetworkPolicy page never mentions it.

# Decision memo: six-replica API on Kubernetes v1.32

**Verdict:** Do not approve the design as proposed. Three parts are unsafe:
- **Rollout and disruption budget:** with these settings a rollout can drop below five available replicas.
- **Secrets:** base64-encoded Secrets in Git are not protected.
- **Networking:** default-allow networking is not least privilege.

Every other item depends on settings or prerequisites that still need checking. Citations are `docs/` paths with line ranges.

## 1. Disruption budget (PDB) vs. five available replicas

**What the docs guarantee:** none of the three cases is guaranteed.
- **Node failure** is an involuntary disruption (`concepts/workloads/pods/disruptions.md:21-65`). "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:92-131`). A budget "does not truly guarantee" the minimum is always up (`tasks/run-application/configure-pdb.md:148-176`).
- **Node drain** is voluntary. `kubectl drain` uses the Eviction API and retries rejected evictions until a timeout (`disruptions.md:92-131`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time. That holds only while all six are available, and only for tools that use eviction. Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:21-65`).
- **Rolling update:** "workload resources (such as Deployment…) are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With `maxUnavailable: 2` the Deployment may go down to 4 available (`concepts/workloads/controllers/deployment.md:1183-1310`). That conflicts with the PDB.

**Recommendation (configuration choice):** set `maxUnavailable: 0` and `maxSurge: 1`. Both cannot be 0 at the same time (`deployment.md:1183-1310`). Prerequisite: the cluster needs spare capacity for surge Pods. Terminating Pods are not counted as available, and they keep using resources until their grace period ends (`deployment.md:327-332`). Consider expressing the PDB as `maxUnavailable: 1`, which follows changes in replica count (`configure-pdb.md:148-176`). That matters here because the HPA changes the replica count.

## 2. Spreading replicas across zones

- **`topologyKey`** names a node label. Each value of that label is one domain, so `topology.kubernetes.io/zone` gives one domain per zone (`reference/kubernetes-api/workload-resources/pod-v1.md:209-263`).
- **`maxSkew`** is the largest allowed difference in matching Pods between a domain and the global minimum. This limit is strict under `DoNotSchedule` (`concepts/scheduling-eviction/topology-spread-constraints.md:76-93`).
- **`DoNotSchedule`** (the default) leaves a Pod unscheduled if every placement would break the skew limit. **`ScheduleAnyway`** always schedules the Pod and only prefers less-loaded domains, weighed together with other scheduling priorities (`pod-v1.md:209-263`; `topology-spread-constraints.md:350-354`).

**Recommendation:** zone constraint with `maxSkew: 1` (2/2/2). Choose `DoNotSchedule` only if the team accepts Pending Pods as the price of strict balance.

**What the docs do not guarantee:**
- Nodes without the label are skipped (`topology-spread-constraints.md:474-499`).
- Removing Pods can leave the spread unbalanced, and nothing rebalances automatically.
- Zones are discovered from existing nodes, so a node pool scaled to zero is not counted as a zone (`topology-spread-constraints.md:605-623`).

The docs do not describe what happens during a full zone outage. By inference: under `DoNotSchedule`, replacement Pods may stay Pending, because the surviving zones would exceed the skew limit relative to the zone that still has nodes. This needs a test.

## 3. Probes for slow startup

- **Startup probe:** while one is defined, all other probes are disabled until it succeeds. If it fails, the container is killed and restarted according to `restartPolicy` (`concepts/workloads/pods/pod-lifecycle.md:474-500`). Size `failureThreshold × periodSeconds` to the worst-case startup time. In the docs' example, 30×10 gives 300 s. After the first success, the liveness probe takes over (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **Readiness probe:** traffic stops when it fails, because the Pod IP is removed from Service endpoints (`pod-lifecycle.md:474-500`). It runs for the container's whole life. It is independent of the liveness probe (`configure-liveness-readiness-startup-probes.md:349-388`).
- **Liveness probe:** the container is restarted when it fails (`pod-lifecycle.md:474-500`).

Keep the liveness check cheap, and do not make it depend on the database. That second point is an inference, not documented.

## 4. Termination order and the 30-second grace period

The order of events:
1. The Pod is marked Terminating with a grace period.
2. The `preStop` hook runs.
3. If the hook is still running when time is up, the kubelet grants a one-off 2 s extension.
4. TERM is sent to process 1 in each container (`pod-lifecycle.md:584-610`).

The grace-period clock "begins before the PreStop hook is executed" (`pod-v1.md:1688-1713`). In parallel, the control plane marks the endpoint as terminating: `ready=false`, while `serving` still shows actual readiness (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:86-117`). When the grace period expires, SIGKILL goes to any remaining processes (`pod-lifecycle.md:636-645`).

**30 seconds is only the default** (`pod-lifecycle.md:584-610`). It does not guarantee that requests finish. A long `preStop` hook uses up the same budget. Set `terminationGracePeriodSeconds` above the longest request plus the drain delay, and handle SIGTERM in the application.

## 5. Resources

- **Requests vs. limits:** a container may use more than its request. CPU limits are enforced by throttling. Memory limits are enforced reactively by OOM kills. If only a limit is set, the limit is also used as the request (`concepts/configuration/manage-resources-containers.md:27-67`).
- **CPU limits** can have "unintended effects on auto-scaling". A memory limit above the request can expose the node to OOM (`concepts/security/security-checklist.md:138-152`).
- **HPA:** utilization is a percentage of the request. If any container lacks a CPU request, "the autoscaler will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-121`).

**Recommendation:** set CPU requests on every container, including sidecars. Set memory requests equal to the memory limit; this is an inference from the OOM caution above.

## 6. HPA behaviour

- **Formula:** `ceil(current × ratio)`, with no action within the 0.1 tolerance (`horizontal-pod-autoscale.md:129-165`).
- **Pods set aside:** Pods being deleted are ignored, and failed Pods are discarded. Pods with missing metrics are set aside, and so are not-yet-ready Pods when scaling on CPU (`horizontal-pod-autoscale.md:129-165`).
- **Conservative recalculation:** missing metrics count as 100% for scale-down and 0% for scale-up. Not-yet-ready Pods count as 0% on scale-up. If the recalculated ratio reverses direction or falls within tolerance, nothing happens. Status still reports the raw value (`horizontal-pod-autoscale.md:167-202`).
- **Readiness timing:** the readiness delay defaults to 30 s and the CPU initialization period to 5 min (`horizontal-pod-autoscale.md:167-202`). This matters for a slow-starting app.
- **Scale-down** has a 300 s stabilization window by default. Scale-up has no window and may add 100% or 4 Pods every 15 s, whichever is more (`horizontal-pod-autoscale.md:455-486`).
- **Prerequisite:** the HPA needs the Metrics Server, which is launched separately (`horizontal-pod-autoscale.md:89-121`).

## 7. Least-privilege networking

- **Prerequisite:** NetworkPolicy only works if the network plugin (CNI) supports it. Without that, policies "have no effect" (`concepts/services-networking/network-policies.md:45-81`).
- **Isolation:** Pods are open for ingress and egress by default. Each direction becomes isolated once any policy selecting the Pod lists that type. Policies are additive (a union) and never conflict. A connection needs both the source's egress and the destination's ingress to allow it (`network-policies.md:45-81`).
- **Plan:** start with default-deny for all ingress and egress (`network-policies.md:254-262`). Then allow ingress to the API from its callers, and egress from the API to the database port. Add a matching ingress rule on the database Pods. Specify `policyTypes: [Egress]` explicitly where needed (`reference/kubernetes-api/policy-resources/network-policy-v1.md:53-67`).
- **DNS:** the NetworkPolicy page says nothing about DNS. A search returned "No line … contains 'DNS' or '53'". By inference, default-deny egress also blocks name lookups, so an explicit DNS egress rule must be added and tested. Check also whether the CNI supports optional fields such as `endPort` (`network-policies.md:281-307`).

## 8. Secrets

Base64 is not protection. Encoded values are "obscured but not secret" (`concepts/configuration/secret.md:240-307`). Secrets are stored unencrypted in etcd by default.

Anyone who can create a Pod in a namespace can read every Secret there, including indirectly by creating a Deployment. The docs require at least:
- encryption at rest
- least-privilege RBAC
- limiting which containers can access Secrets
- considering an external secret store

(`secret.md:1-53`)

Permission to create workloads also grants the API access of any ServiceAccount in the namespace (`concepts/security/rbac-good-practices.md:100-115`). The `identity` encryption provider is plain text. Keys held in the config file only "moderately" improve security, and KMS is preferred (`tasks/administer-cluster/encrypt-data.md:80-143`, `:347-404`).

**Decision:** remove Secret values from Git and rotate any values that were committed. The docs do not name a specific Git workflow; this recommendation is an inference.

## 9. Storage reclaim policy

- **StorageClass default:** `reclaimPolicy` defaults to `Delete`. Manually created PVs keep whatever policy they were given (`concepts/storage/storage-classes.md:126-135`).
- **Existing PVs:** dynamically provisioned PVs inherit the class policy when they are created. If the class did not meet expectations, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`). Inference: changing the StorageClass does not change existing PVs. Patch each one.
- **Retain:** after the PVC is deleted, the PV is "released" and its data stays. Reclaiming it is manual (`persistent-volumes.md:178-210`).
- **Delete:** removes both the PV and the backing storage (`persistent-volumes.md:178-210`).
- **StatefulSet:** `persistentVolumeClaimRetentionPolicy` defaults to `Retain` for both `whenDeleted` and `whenScaled` (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-157`). These policies apply only to deletion or scale-down, not to Pod replacement after a node failure (`concepts/workloads/controllers/statefulset.md:387-436`).
- **What matters:** deleting a PVC triggers the PV's reclaim policy. Deleting or scaling down a StatefulSet does not delete PVCs by default (`tutorials/stateful-application/cassandra.md:239-242`).

**Recommendation:** use `Retain` for the database's PVs.

## 10. Prioritized rollout checklist

1. Move Secrets out of Git and rotate them. Enable encryption at rest (prefer KMS) and least-privilege RBAC, including who can create Pods (§8).
2. Confirm the CNI enforces NetworkPolicy. Apply default-deny, then allow API ingress, API→database egress plus database ingress, and DNS. Test each path (§7).
3. Set `maxUnavailable: 0` and `maxSurge: 1`, with a PDB of `maxUnavailable: 1`. Confirm surge capacity, and confirm drains go through eviction (§1).
4. Add a startup probe sized to measured worst-case startup, a readiness probe, and a cheap liveness probe (§3).
5. Set `terminationGracePeriodSeconds` from the longest request plus the `preStop` time. Handle SIGTERM (§4).
6. Set CPU requests on every container. Review whether CPU limits are needed. Set memory requests equal to the limit. Verify the Metrics Server is running (§5–6).
7. Add a zone spread constraint with `maxSkew: 1`. Label every node, and decide between `DoNotSchedule` and `ScheduleAnyway` (§2).
8. Patch existing database PVs to `Retain` and check the PVC retention policies (§9).

**Limits the docs leave to testing in the application or cluster:**
- (a) Whether the grace period covers real request lengths (§4).
- (b) Real startup time, which sets the probe thresholds (§3).
- (c) Scheduling during a zone outage, and spare capacity for surge and rescheduled Pods (§1–2).
- (d) Whether the chosen CNI enforces NetworkPolicy and its optional fields, and whether DNS works under egress deny (§7).
- (e) That HPA metrics are available and the scaling behaviour under load (§6).
- (f) That the storage backend supports the chosen reclaim behaviour. Also, involuntary disruptions remain possible whatever the PDB says (§1).