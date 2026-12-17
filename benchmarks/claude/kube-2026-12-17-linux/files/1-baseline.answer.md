# Decision memo: production review of the six-replica, three-zone API on Kubernetes v1.32

**Verdict:** Do not approve the design as written. Several parts assume guarantees that the docs do not give. The PDB, the rollout settings, Secret handling and default-allow networking all need changing. File paths below are relative to `docs/`. Each point is labelled: **[G]** = documented guarantee, **[C]** = configuration choice, **[P]** = prerequisite, **[N]** = the docs do not establish this.

## 1. Does the PDB guarantee five available replicas?

No.

- **Node failure.** **[G]** PDBs cannot prevent involuntary disruptions, though these still count against the budget (`concepts/workloads/pods/disruptions.md:130-131`). A budget "does not truly guarantee" the minimum; a node failure while the app is at the minimum takes it below the minimum (`tasks/run-application/configure-pdb.md:148-155`).
- **Node drain.** **[G]** Drain goes through the Eviction API, which honours the PDB. `kubectl drain` retries rejected evictions until they succeed or a timeout is reached (`disruptions.md:107-116`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time (`configure-pdb.md:131-132`, `disruptions.md:117-121`).
  - Risk: if HPA scales down to 5, `minAvailable` equals the replica count, so no voluntary evictions are allowed and the drain never completes (`configure-pdb.md:157-160`).
  - Risk: with the default `IfHealthyBudget` policy, Pods that are running but not ready can block the drain (`configure-pdb.md:254-264`). The docs recommend `AlwaysAllow` (`disruptions.md:138-141`).
- **Rolling update.** **[G]** Workload controllers "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). `maxUnavailable: 2` allows availability to fall to 4 (`concepts/workloads/controllers/deployment.md:1191-1200`).

**[C] Recommended rollout:** `maxUnavailable: 0`, `maxSurge: 1` (or 2). `maxUnavailable` may be 0 only if `maxSurge` is not 0 (`deployment.md:1194, 1203-1205`). Add a `minReadySeconds` value so a new Pod must stay ready for a while before it counts as available (`deployment.md:1325-1328`). Set `progressDeadlineSeconds` higher than `minReadySeconds` (`deployment.md:1314-1321`). Note that surge Pods add resource use until the old Pods' grace periods end (`deployment.md:329-331`).

For the PDB, either set HPA `minReplicas` to at least 7, or switch to a PDB with `maxUnavailable: 1`.

## 2. Spreading replicas across zones

- **`topologyKey`** **[G]**: the node label key. Nodes with the same label value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`). Use `topology.kubernetes.io/zone` (example at `:527-529`).
- **`maxSkew`** **[G]**: the largest allowed difference between a domain's matching-Pod count and the global minimum (`:82-93`).
- **`DoNotSchedule` vs `ScheduleAnyway`**:
  - `DoNotSchedule` (the default) leaves the Pod Pending if the constraint can't be met (`:125`, `:294-295`).
  - `ScheduleAnyway` places the Pod anyway and only prefers placements that reduce skew (`:126`).
- **When a zone is unavailable** **[G]**:
  - Two replicas are lost at once, which already breaks the "five" target.
  - Under `DoNotSchedule`, replacement Pods may stay Pending.
  - Domains are discovered only from existing nodes, so a zone with zero nodes is not considered (`:612-618`).
  - The constraint is not re-enforced when Pods are removed (`:607-608`).
  - `minDomains` can force the global minimum to 0 when fewer domains are eligible (`:95-115`).

**[C] Recommendation:** zone constraint with `maxSkew: 1` and `ScheduleAnyway`, so the app survives a zone outage, plus a hostname constraint. Add `matchLabelKeys: [pod-template-hash]` so skew is counted per revision during rollouts (`:134-164`).

## 3. Probes for slow startup

- **Startup probe** **[C]**: set `failureThreshold × periodSeconds` to cover the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-318`). **[G]** Liveness and readiness probes do not start until the startup probe succeeds (`:31-33`, `:398-400`). If the startup probe never succeeds, the container is killed and the `restartPolicy` applies (`:346-347`).
- **Readiness** **[G]**: a failure sets `Ready=false` and removes the Pod from Service load balancers. The container is not restarted (`:23-26`, `:419-422`). Readiness probes run for the container's whole lifetime (`:361`).
- **Liveness** **[G]**: after `failureThreshold` consecutive failures, the container restarts, honouring its grace period (`:412-418`). **[C]** Use a higher `failureThreshold` than readiness so the Pod is marked not ready before it is killed (`:19-21`).
- **[N]** The right thresholds for this app are not in the docs.

## 4. Termination order

**[G]** The sequence (`concepts/workloads/pods/pod-lifecycle.md:584-644`):

1. The Pod is marked Terminating.
2. The `preStop` hook runs (`:591-594`).
3. SIGTERM is sent; without sidecars, containers receive it in arbitrary order (`:603-610`).
4. At the same time, the control plane starts removing the Pod from EndpointSlices. Terminating endpoints show `ready: false`, and `serving` shows their actual readiness for draining (`:612-631`).
5. When the grace period expires, SIGKILL is sent (`:637-639`).

**[G]** The grace-period countdown starts *before* `preStop` runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1008`). If `preStop` is still running when the period ends, only a one-off 2-second extension is given (`pod-lifecycle.md:596-600`).

**Is 30 s guaranteed to finish requests? No.** It is only the default (`pod-lifecycle.md:594`). The API asks you to set it longer than the expected cleanup time (`pod-v1.md:278`). **[C]** Set `terminationGracePeriodSeconds` to at least the `preStop` delay plus the maximum request duration plus a margin. **[N]** How long load balancers take to stop sending traffic is not specified.

## 5. Resources

- **Requests** **[G]**: the scheduler ensures the sum of requests fits within node capacity (`concepts/configuration/manage-resources-containers.md:503`).
- **CPU limits** **[G]**: enforced by throttling, as a hard limit (`:43-46`).
- **Memory limits** **[G]**: enforced reactively by OOM kills (`:48-53`; `OOMKilled` at `:901-922`). If only a limit is set, it may be copied as the request (`:65`).
- **HPA and missing CPU requests** **[G]**: utilization is a percentage of the request. If any container lacks a CPU request, utilization is undefined and HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:91-101`).

**[C]** Set CPU requests on every container, including sidecars. **[N]** Whether to use CPU limits, given the throttling risk, needs load testing.

## 6. HPA behaviour

All of the following are **[G]** unless marked:

- **Missing metrics:** those Pods are set aside. They are then assumed to use 100% of the target on scale-down and 0% on scale-up, which dampens scaling (`horizontal-pod-autoscale.md:160-161`, `:183-186`).
- **Not-yet-ready Pods:** set aside, then assumed to use 0% on scale-up (`:163-165`, `:188-191`). The readiness windows default to 30 s and 5 min (`:170-178`). Slow startup interacts with both.
- **No action:** if the recalculated ratio reverses direction or falls within the 0.1 tolerance (`:145-147`, `:193-197`). With multiple metrics, the largest result wins, and scale-down is skipped if any metric fails (`:204-211`).
- **Downscale stabilization:** 300 s by default. The highest recommendation in the window is used, so scale-down is gradual (`:213-218`, `:480-481`). There is no scale-up window (`:484`).
- **[P]** A metrics API, usually Metrics Server, must be installed separately (`:113-116`).

## 7. Least-privilege networking

**[P]** NetworkPolicy has no effect without a network plugin that enforces it (`concepts/services-networking/network-policies.md:16`, `:47-49`).

**[G]** How policies work:

- A Pod is isolated in a direction only when some policy that selects it lists that direction in `policyTypes`.
- Allowed connections are the union of what the applicable policies allow; policies are additive and don't conflict (`:59-77`).
- Both the source's egress and the destination's ingress must allow a connection (`:79-81`).
- Ingress isolation still allows traffic from the Pod's own node (`:70-71`).

**[C] Plan:**

1. A default-deny policy for ingress and egress (`:254-262`).
2. Allow ingress only from the Service's clients.
3. Allow egress to the database.
4. Allow egress to cluster DNS.

**[N]** The NetworkPolicy doc does not mention DNS. The need follows from Pods using the cluster DNS server (`concepts/services-networking/dns-pod-service.md:247-250`), so validate it. Also:

- A Pod may start before its policy is enforced (`network-policies.md:362-386`).
- Behaviour for non-TCP/UDP/SCTP traffic is undefined (`:275-279`).

## 8. Secrets

**Base64 is not protection** **[G]**:

- Base64 values are "obscured but not secret" (`concepts/configuration/secret.md:305-306`).
- Secrets are stored unencrypted in etcd by default (`:36-37`).
- Anyone who can create a Pod, or a Deployment, in a namespace can read every Secret there (`:38-40`).

**Required steps** **[G]**: encryption at rest, least-privilege RBAC, limiting Secret access to specific containers, and considering an external Secret store (`:42-48`).

**Encryption at rest:**

- **[G]** The default `identity` provider gives no confidentiality (`tasks/administer-cluster/encrypt-data.md:64-66`, `:310`).
- **[C]** Existing Secrets must be rewritten to be encrypted (`:592-604`).
- **[G]** Local keys don't protect against a compromised host; KMS keeps the key outside the cluster (`:315-335`).

**RBAC:**

- **[G]** `list` and `watch` reveal Secret contents, not just `get` (`concepts/security/rbac-good-practices.md:93-98`).
- **[G]** Permission to create workloads implicitly grants access to the namespace's Secrets and to its service accounts (`:100-108`).

**[C]** Remove Secrets from Git.

## 9. Storage reclaim policy

- **Changing a StorageClass `reclaimPolicy`** **[G]**: it applies when PVs are dynamically provisioned. Existing PVs keep their policy and must be patched one by one (`concepts/storage/storage-classes.md:33-36`, `:126-135`; `concepts/storage/persistent-volumes.md:203-210`). The default is `Delete` (`storage-classes.md:131-132`).
- **Retain** **[G]**: the PV becomes "released" and the storage asset survives. Reclaiming it is a manual job (`persistent-volumes.md:185-199`).
- **Delete** **[G]**: removes the PV and the external storage asset (`:201-206`).
- **PVC deletion vs StatefulSet changes** **[G]**:
  - Deleting a PVC triggers the reclaim policy.
  - Deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-53`).
  - Its `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) can delete PVCs (`:391-415`). **[P]** That needs a feature gate (`:392-394`).
  - Once a PVC is deleted, the PV's reclaim policy decides the data's fate.

**[C]** Use `Retain` for database volumes.

## 10. Prioritized rollout checklist

1. **Secrets:** remove them from Git; enable KMS encryption at rest; rewrite existing Secrets; restrict `get`/`list`/`watch` and Pod creation in RBAC.
2. **Storage:** set the StorageClass to `Retain` and patch the existing PVs; confirm StatefulSet retention policies.
3. **Resources:** add CPU requests to all containers; set memory limits; confirm metrics-server works.
4. **Probes:** add a startup probe sized to the worst-case startup; separate readiness and liveness probes.
5. **Termination:** add a `preStop` delay and raise the grace period to cover request duration.
6. **Rollout:** `maxUnavailable: 0`, `maxSurge: 1`, `minReadySeconds`, `progressDeadlineSeconds`.
7. **PDB:** HPA `minReplicas` of at least 7, or a PDB with `maxUnavailable: 1`; `unhealthyPodEvictionPolicy: AlwaysAllow`.
8. **Spreading:** zone and hostname spread constraints with `matchLabelKeys`.
9. **Networking:** confirm the plugin enforces policy, then default-deny plus allows for clients, the database and DNS.
10. **Validation:** a game day covering drain, zone loss, rollout and load tests.

**Still needs application or cluster validation, not guaranteed by these docs [N]:**

- Real startup time and maximum request duration versus the probe and grace-period settings.
- How long endpoint removal takes before load balancers stop sending traffic.
- Whether the plugin enforces NetworkPolicy and when (`network-policies.md:380-381`).
- Whether capacity exists to keep five replicas through a zone loss or a node autoscaler scaling to zero (`topology-spread-constraints.md:612-618`).
- How the database tolerates connection churn during surges.
- Whether Metrics Server is available, and whether throttling hurts latency.