Evidence gathered; writing the memo now.

# Decision memo: six-replica API on Kubernetes v1.32

**Verdict:** Do not approve the design as proposed. Five parts conflict with the documented behaviour or rely on it wrongly: the PDB and rollout settings, the 30-second grace period, default-allow networking, base64 Secrets in Git, and the default `Delete` reclaim policy. Paths below are relative to `docs/`.

Labels: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs (inference).

---

## 1. Does the PDB keep five replicas available?

No, not in any of the three cases.

- **Node failure:** **[G]** This is an involuntary disruption (`concepts/workloads/pods/disruptions.md:21-65`). A PDB cannot prevent it, although it counts against the budget (`disruptions.md:92-131`). A node can fail while the application is already at its minimum, which drops availability below the budget (`tasks/run-application/configure-pdb.md:148-176`). Pods on an unreachable node also stay bound for 300 seconds by default (`concepts/scheduling-eviction/taint-and-toleration.md:261-290`).
- **Node drain:** **[G]** This is the one case the PDB covers. `kubectl drain` uses the Eviction API and retries rejected evictions (`disruptions.md:92-131`). With 6 replicas and `minAvailable: 5`, one eviction is allowed at a time. Only Pods with a `Ready` condition count as healthy (`configure-pdb.md:220-275`).
  - **[G]** If HPA scales the Deployment down to 5, `minAvailable: 5` means zero voluntary evictions, and the drain never completes (`configure-pdb.md:160-164`).
  - **[C]** The docs recommend `maxUnavailable` over `minAvailable` because it follows the replica count (`configure-pdb.md:170-176`). They also recommend `unhealthyPodEvictionPolicy: AlwaysAllow` (`disruptions.md:133-145`).
- **Rolling update:** **[G]** Deployments are not limited by PDBs during rolling updates. Their own strategy controls this (`disruptions.md:133-145`). With `maxUnavailable: 2`, availability can drop to 4 (`concepts/workloads/controllers/deployment.md:1187-1199`).

**Recommendation:**
- PDB: `maxUnavailable: 1`.
- Deployment: `maxUnavailable: 0` and `maxSurge: 1`. `maxSurge` cannot be 0 when `maxUnavailable` is 0 (`deployment.md:1201-1207`).
- HPA `minReplicas`: at least 6.

## 2. Zone spreading

- **`maxSkew`** **[G]** (required, greater than 0): with `DoNotSchedule`, this is the largest allowed difference between a zone's matching Pods and the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:76-93`).
- **`whenUnsatisfiable`** **[G]**: `DoNotSchedule` is the default and leaves a Pod unscheduled. `ScheduleAnyway` schedules it while preferring lower skew (`topology-spread-constraints.md:95-126`). That preference is weighed together with other scoring factors (`:345-354`).
- **[C] Recommended constraint:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, `DoNotSchedule`, a `labelSelector`, and `matchLabels`/`matchLabelKeys: [pod-template-hash]` (`:150-160`). Add a hostname-level `ScheduleAnyway` constraint.
- **[G] Limits:**
  - Spread is not maintained when Pods are removed. Scale-down can leave the distribution unbalanced.
  - Zones are known only from existing nodes. A zone scaled to zero nodes is not considered (`:605-623`).
- **[N] Unavailable zone:** If a zone is unavailable, `DoNotSchedule` may leave replacement Pods Pending rather than overloading two zones, and `ScheduleAnyway` will place them in the surviving zones. The docs do not show this sequence directly; it is an inference. Spare capacity in each zone is a cluster decision.

## 3. Probes for slow startup

- **[G] Startup probe:** While it is defined, liveness and readiness probes do not start until it succeeds (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:1-41`). Set `failureThreshold × periodSeconds` to cover the worst-case startup time. If the startup probe never succeeds, the container is killed after that budget and follows `restartPolicy` (`:311-347`).
- **[G] Readiness probe (when traffic stops):** It runs for the container's whole life. A not-ready Pod receives no traffic through Services and is not restarted (`:349-388`).
- **[G] Liveness probe (when a container restarts):** A failing liveness probe restarts the container (`:204-238`). It should only detect unrecoverable states. Use a higher `failureThreshold` than readiness so the Pod is not-ready before it is killed (`:1-41`).

## 4. Termination order

**[G]** The order is:

1. The Pod is marked Terminating.
2. `preStop` runs. The grace-period countdown has already started before the hook runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1701-1703`).
3. If `preStop` is still running when the grace period expires, the kubelet grants one 2-second extension.
4. SIGTERM is sent, in arbitrary order across containers (`concepts/workloads/pods/pod-lifecycle.md:584-610`).
5. At the same time, the endpoint stays in the EndpointSlice with `ready=false`. `serving` shows its actual readiness while it terminates (`:612-634`; `concepts/services-networking/endpoint-slices.md:100-117`).
6. When the grace period expires, SIGKILL goes to any remaining processes (`pod-lifecycle.md:636-645`).

**Is 30 seconds enough?** No. 30 seconds is only the default (`pod-lifecycle.md:590-595`), and `preStop` time comes out of the same budget. **[C]** Set `terminationGracePeriodSeconds` to at least the longest request time plus the drain delay. **[N]** Whether the application stops accepting work after SIGTERM is not established by the docs.

## 5. Resources

- **[G] Limits:** CPU limits are enforced by throttling. Memory limits are enforced by OOM kills, which happen reactively under memory pressure. If only a limit is set, the request defaults to the limit (`concepts/configuration/manage-resources-containers.md:27-67`).
- **[G] Side effects:** CPU limits can affect autoscaling. A memory limit higher than the request can expose the node to OOM (`concepts/security/security-checklist.md:138-152`).
- **[G] HPA needs CPU requests:** HPA calculates utilization as a percentage of the request. If any container lacks a CPU request, utilization is undefined and HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-121`).
- **[C] Recommendation:** Set CPU requests on every container, set memory request equal to memory limit, and use CPU limits with care.

## 6. HPA behaviour

- **[G] Base formula:** `desired = ceil(current × currentMetric/desiredMetric)`, with a 0.1 tolerance. Terminating Pods are ignored. Pods with missing metrics, and Pods not yet ready on CPU, are set aside (`horizontal-pod-autoscale.md:123-165`).
- **[G] Missing metrics:** The average is recomputed assuming those Pods use 100% of target on scale-down and 0% on scale-up.
- **[G] Not-yet-ready Pods:** They are assumed to use 0%. This is controlled by `initial-readiness-delay` (30 s) and `cpu-initialization-period` (5 min).
- **[G] Result can differ from the raw ratio:** If the recalculated ratio reverses direction or falls within tolerance, no scaling happens. The status still shows the original average (`:167-202`).
- **[G] Downscale stabilization:** The default window is 300 seconds. Scale-up has no window and is limited to the larger of 100% or 4 Pods per 15 seconds (`:455-486`).
- **[N]** Slow startup makes scale-up lag further. That makes headroom more important.

## 7. Network policy

- **[P] CNI support:** NetworkPolicy needs a network plugin that supports it. Without one, the policies have no effect (`concepts/services-networking/network-policies.md:45-49`; `concepts/security/multi-tenancy.md:208-234`).
- **[G] Isolation rules:**
  - Ingress and egress isolation are separate. A direction becomes isolated only when some policy that selects the Pod lists it in `policyTypes`.
  - Policies are additive: the allowed traffic is the union of all applicable policies.
  - A connection needs both the source's egress and the destination's ingress to allow it (`network-policies.md:51-81`).
- **[G] Protocols:** Only TCP, UDP and SCTP denial is guaranteed (`:264-279`).
- **[C] Recommended policies:**
  - Default deny for both ingress and egress (`:214-262`).
  - Then allow: ingress to the API port from the ingress or caller Pods; egress to the database; egress to DNS. Default deny plus a DNS allowance is the documented pattern (`multi-tenancy.md:208-234`). `kube-dns` listens on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:158-201`).
  - The database side also needs an ingress allow rule.

## 8. Secrets

**[G]** Base64 is not protection: base64 values are "obscured but not secret" (`concepts/configuration/secret.md:240-307`). Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. Anyone who can create a Pod, or indirectly a Deployment, in a namespace can read every Secret in it (`secret.md:36-53`).

**[C] Recommendations:**
- Remove plaintext or base64 Secrets from Git. **[N]** Encrypting the Secret values before they go into Git is an inference; the docs do not cover Git workflows.
- Enable encryption at rest (`tasks/administer-cluster/encrypt-data.md:415-446`). Restrict access to the config file, and note that the `identity` fallback still reads unencrypted data.
- Use namespace-scoped RBAC with no wildcards (`concepts/security/rbac-good-practices.md:23-60`). `list` and `watch` reveal Secret contents just as `get` does (`:93-98`).
- Restrict who can create Pods and Deployments in the namespace.

## 9. Storage reclaim policy

- **[G] Inheritance:** Dynamically provisioned PVs take the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`). Existing PVs must be edited or patched after creation (`concepts/storage/persistent-volumes.md:201-210`).
- **[N]** So changing the StorageClass does not change existing PVs. The docs imply this but do not state it directly, so it is an inference.
- **[G] Retain:** When the PVC is deleted, the PV becomes Released and the data remains. Reclaiming it is manual (`persistent-volumes.md:185-199`).
- **[G] Delete:** Deletes the PV and the external storage asset. Finalizers ensure the backend is deleted (`:201-210`, `:252-256`).
- **[G] PVC deletion vs StatefulSet actions:** StatefulSet `persistentVolumeClaimRetentionPolicy` `whenDeleted` and `whenScaled` both default to `Retain`. They apply only when the StatefulSet is deleted or scaled down, not when a node fails. Using them requires the `StatefulSetAutoDeletePVC` feature gate (`concepts/workloads/controllers/statefulset.md:387-436`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-157`).
- **What triggers data loss:** Deleting a PVC triggers the PV's reclaim policy. Deleting a StatefulSet does so only if `whenDeleted: Delete` is set.
- **[C]** Use `Retain` for the database's volumes, and patch any existing PVs.

## 10. Prioritized checklist

1. **[P]** Confirm the CNI enforces NetworkPolicy. Apply default-deny plus the DNS, database and ingress allow rules, and test both ends of each connection.
2. Enable Secret encryption at rest. Purge Secrets from Git and rotate them. Tighten RBAC, including Pod-creation rights.
3. Patch existing database PVs to `Retain`, and set `Retain` on the StorageClass.
4. Set the PDB to `maxUnavailable: 1` with `AlwaysAllow`, and the rollout to `maxSurge: 1` / `maxUnavailable: 0`. Set HPA `minReplicas` to at least 6.
5. Add a startup probe sized to worst-case startup, a readiness probe, and a conservative liveness probe.
6. Add `preStop` and a grace period of at least the longest request time plus the drain delay.
7. Set CPU and memory requests. Set memory limit equal to memory request.
8. Add zone `DoNotSchedule` (`maxSkew: 1`) and a hostname `ScheduleAnyway` constraint.
9. Validate: run a drain test, a rollout under load, a zone-loss game day, and an HPA scale test.

**Limits that still need application or cluster validation:**
- **[N]** The worst-case startup time and the longest request time: the application determines both.
- **[N]** Whether the application finishes in-flight work on SIGTERM, and whether load balancers honour `serving` (`pod-lifecycle.md:612-634`).
- **[N]** Spare capacity in each zone, and the zone-aware behaviour of the node autoscaler (`topology-spread-constraints.md:605-623`).
- **[P]** CNI enforcement, and the Metrics Server running so HPA has metrics (`horizontal-pod-autoscale.md:89-121`).
- **[N]** Database failover and connection-retry behaviour: not covered by these docs.
- **[N]** The 300-second wait before Pods on a failed node are replaced (`taint-and-toleration.md:261-290`).