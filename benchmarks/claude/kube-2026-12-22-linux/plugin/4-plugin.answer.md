# Decision memo: Kubernetes v1.32 review of the API production design

**Recommendation: do not approve as proposed.** The PDB and the rollout settings conflict with each other. The 30-second grace period is not shown to be enough for long requests. Secrets in Git, open networking and the default `Delete` reclaim policy all leave real gaps. Each answer below is labelled: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs.

## 1. What the PDB guarantees

- **Node failure.** This is an involuntary disruption (`concepts/workloads/pods/disruptions.md:26-34`). **[G]** "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:130-131`). Losing a node can drop the API below 5 replicas.
- **Node drain.** `kubectl drain` uses the Eviction API, which respects PDBs. Eviction requests may be rejected and are retried until the Pods terminate or a timeout is reached (`disruptions.md:107-116`). **[G]** With `minAvailable: 5` of 6, only one voluntary eviction is allowed at a time (`disruptions.md:118-121`). **[P]** This only holds if the tools call the Eviction API rather than deleting Pods directly (`disruptions.md:107-109`).
- **Rolling update.** Deployments "are not limited by PDBs when doing rolling upgrades." The workload's own spec controls availability during the update (`disruptions.md:133-136`). With `maxUnavailable: 2`, the old ReplicaSet can drop to 4 available Pods, which is below the PDB (`concepts/workloads/controllers/deployment.md:1191-1201`).

**[C] Recommended rollout:** `maxUnavailable: 0` with `maxSurge: 1` (or 2). The docs allow `maxUnavailable` to be 0 only when `maxSurge` is not 0 (`deployment.md:1196, 1205-1206`). During the rollout up to 7–8 Pods may run, so the namespace needs that much capacity. **[N]** Nothing protects against a node failure that happens during a drain or rollout.

## 2. Spreading replicas across zones

- **[C]** Set `topologyKey: topology.kubernetes.io/zone` and `maxSkew: 1`.
- **`maxSkew`** with `DoNotSchedule` is the largest allowed difference between a zone's matching-Pod count and the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:83-92`).
- **`ScheduleAnyway`** only prefers zones that reduce skew (`:93-94`). It keeps Pods schedulable, but that preference is weighed together with other scoring priorities (`:350-354`).
- **Built-in defaults** are weak: zone `maxSkew: 5` with `ScheduleAnyway` (`:536-547`).

**If a zone is unavailable:**
- Under `DoNotSchedule`, replacement Pods may stay Pending to keep the skew limit. This is an inference from the definition, not stated directly.
- **[G]** Constraints are not guaranteed to stay satisfied when Pods are removed (`:607-609`).
- **[G]** Zones are discovered only from existing nodes. A node group scaled to zero is not considered until it has a node (`:614-619`).
- **[N]** Failover capacity in the two surviving zones is not established.

## 3. Probes for slow startup

- **[C] Startup probe:** use the same check with `failureThreshold × periodSeconds` covering worst-case startup, e.g. 30×10s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-340`).
- **[G] Other probes begin only after startup succeeds.** "All other probes are disabled if a startup probe is provided, until it succeeds." A failed startup probe kills the container, which then follows its restart policy (`concepts/workloads/pods/pod-lifecycle.md:492-497`).
- **When traffic stops:** when the readiness probe fails, the Pod's IP is removed from all matching Service endpoints. Readiness defaults to `Failure` before the initial delay (`pod-lifecycle.md:485-490`). A Pod is also not ready if its Node is not Ready (`configure-liveness-readiness-startup-probes.md:23-29`).
- **When a container restarts:** when the liveness probe fails, the kubelet kills the container (`pod-lifecycle.md:479-483`). Add liveness only if the process can deadlock without crashing (`pod-lifecycle.md:504-510`).

## 4. Termination order and the 30-second grace period

1. The Pod is marked Terminating with a deadline (`pod-lifecycle.md:580-587`).
2. `preStop` runs first, inside the default 30-second grace period. If it overruns, there is only a one-off 2-second extension (`:589-601`).
3. Then TERM is sent to PID 1 (`:603-604`).
4. When the grace period expires, SIGKILL is sent (`:636-640`, `:570-572`).

**Endpoints:** at the same time, the control plane evaluates removing the Pod from EndpointSlices. Terminating endpoints get `ready=false`, so load balancers don't send them regular traffic. Draining can use the `serving` condition instead (`:612-632`; `concepts/services-networking/endpoint-slices.md:102-117`).

**[N] 30 seconds is not guaranteed to finish long requests.** The docs only say `preStop` shares the same clock and that you "must modify `terminationGracePeriodSeconds`" if it needs longer (`pod-lifecycle.md:598-601`). Size the grace period from measured worst-case request time, plus `preStop` time.

## 5. CPU, memory and HPA

- **[G] Requests vs limits.** Containers may use more than their request (`concepts/configuration/manage-resources-containers.md:27-34`).
- **CPU limit → throttling.** It is a hard kernel limit (`:43-46`).
- **Memory limit → OOM kill.** Enforcement is reactive: a container can exceed its limit and may be killed only when the kernel detects memory pressure (`:48-53`).
- **Limit without a request:** if you set a limit but no request, the request is copied from the limit (`:63-67`; `tasks/configure-pod-container/assign-cpu-resource.md:227-230`).
- **[G] Missing CPU requests disable HPA.** If any container lacks the CPU request, utilization is undefined and "the autoscaler will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:100-103`). Utilization is usage divided by request (`:257-274`).
- **[C]** Set CPU requests on every container, including sidecars.

## 6. How HPA handles missing metrics and not-ready Pods

- **Not-yet-ready Pods.** Pods being deleted are ignored, failed Pods are discarded, and Pods with missing metrics are set aside. For CPU, not-yet-ready Pods are set aside too (`horizontal-pod-autoscale.md:150-165`). The timing windows default to 30 seconds and 5 minutes (`:167-180`).
- **Missing metrics.** These are assumed to be 100% of target on scale-down and 0% on scale-up (`:184-187`). Not-ready Pods count as 0% when scaling up (`:188-191`).
- **Why scaling differs from the raw ratio:**
  - HPA does nothing if the recomputed ratio reverses direction or falls within the 0.1 tolerance (`:192-197`, `:139-147`).
  - The reported status shows the original, unadjusted utilization (`:199-202`).
  - **Default downscale stabilization is 300 seconds.** Scale-up has no window and is capped at 100% or 4 Pods per 15 seconds (`:461-486`).
- Slow startup means new Pods are set aside or count as 0% for a long time, so scale-up is damped.

## 7. Least-privilege networking

- **[G] Isolation by direction.** Pods are open in both directions until a policy selects them for Ingress or Egress. Then only the listed connections are allowed, plus reply traffic (`concepts/services-networking/network-policies.md:51-74`).
- **Additive policies.** They form a union and do not conflict (`:75-77`).
- **Both ends must allow a connection.** The source's egress and the destination's ingress must both allow it (`:79-81`).
- **[C] Plan:**
  - Default deny-all in the namespace (`:256-262`).
  - Ingress to the API only from the ingress/gateway Pods.
  - API egress only to the database port. The database's ingress must also allow the API.
  - Write egress-only policies with explicit `policyTypes: ["Egress"]` (`reference/kubernetes-api/policy-resources/network-policy-v1.md:67`).
- **DNS [N].** The searches found no DNS-specific guidance. Inference: a default-deny egress policy would also block DNS lookups unless you allow DNS explicitly.
- **[P] CNI support.** Policies have no effect without a network plugin that implements them (`network-policies.md:47-49`; `concepts/security/multi-tenancy.md:231-234`).

## 8. Secrets

- **[G] base64 is not protection.** Base64 is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Storing base64-encoded Secrets in Git exposes them to anyone who can read the repo. That last point is inference.
- **Secrets are unencrypted in etcd by default.** Anyone with API or etcd access can read them, and so can anyone allowed to create Pods or Deployments in the namespace (`secret.md:35-40`).
- **Required steps:** encryption at rest, least-privilege RBAC, limiting which containers get each Secret, and external secret stores (`secret.md:42-48`).
- **[P] Encryption at rest needs `--encryption-provider-config`.** The `identity` provider gives no confidentiality (`tasks/administer-cluster/encrypt-data.md:58-66`). Verify with the `k8s:enc:` prefix in etcd (`:574-577`).
- **RBAC:** `list` and `watch` reveal Secret contents just as `get` does (`concepts/security/rbac-good-practices.md:95-98`). Permission to create workloads implicitly grants Secret access and any ServiceAccount's permissions (`:102-108`).

## 9. Storage reclaim policy

- **[G] The policy is copied at creation.** Dynamically provisioned PVs take the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-133`). Otherwise "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). Inference: changing the class does not rewrite existing PVs, so patch each PV. The docs do not state this directly.
- **Retain vs Delete:**
  - **Retain:** after the PVC is deleted, the PV is "released" and keeps its data. Cleanup and deleting the storage asset are manual (`persistent-volumes.md:187-199`).
  - **Delete:** deletes both the PV and the external storage asset (`:203-206`).
- **PVC deletion vs StatefulSet deletion or scaling:** deleting or scaling down a StatefulSet does not delete its volumes (`concepts/workloads/controllers/statefulset.md:53-55`). Deleting a PVC triggers the reclaim policy. The optional `persistentVolumeClaimRetentionPolicy` can change this, and it requires the `StatefulSetAutoDeletePVC` feature gate (`statefulset.md:389-398`).
- **[C]** Use `Retain` for the database's volumes.

## 10. Prioritized rollout and validation checklist

1. **Secrets:** remove them from Git. Enable and verify encryption at rest. Restrict RBAC for Secrets and for Pod/workload creation (Q8).
2. **Storage:** create the StorageClass with `Retain` and patch existing database PVs (Q9).
3. **Rollout:** `maxUnavailable: 0`, `maxSurge: 1`. Keep the PDB, and confirm drains use the Eviction API (Q1).
4. **Zones:** zone spread with `maxSkew: 1`. Choose `DoNotSchedule` or `ScheduleAnyway` deliberately (Q2).
5. **Probes:** startup probe sized to worst-case startup, then readiness and a cautious liveness probe (Q3).
6. **Termination:** `preStop` plus a grace period sized to the longest request (Q4).
7. **Resources:** CPU requests on all containers. Memory limits based on measured usage (Q5).
8. **HPA:** review behavior and the stabilization window against startup time (Q6).
9. **Networking:** deny-all plus explicit allows, including DNS. Confirm the CNI enforces policies (Q7).

**Limits that still need cluster or application validation:**
- Worst-case startup and request durations, which set the probe thresholds and grace period.
- Spare capacity in two zones when one zone is lost, and node-autoscaler awareness of zones.
- That the CNI actually enforces NetworkPolicy, including DNS egress.
- That the storage provisioner supports `Delete` and `Retain` as documented.
- Database connection limits and quorum behaviour.
- That the metrics pipeline is available.

None of these is guaranteed by the documents reviewed.