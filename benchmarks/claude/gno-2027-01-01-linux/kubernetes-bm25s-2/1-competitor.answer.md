# Decision memo: Kubernetes v1.32 review of the six-replica API design

**Verdict:** Do not approve the design as proposed. Three parts conflict with what the documentation says. First, the PDB and the rollout settings work against each other. Second, the 30-second grace period is not shown to be long enough for long requests. Third, base64 Secrets stored in Git are not protected. Each answer below is marked as one of: **Guarantee** (the docs promise it), **Config** (a choice we make), **Prereq** (something that must exist in the cluster) or **Gap** (the docs do not establish it). Paths are relative to `/tmp/document-task-pIhlj1/docs/`.

## 1. Does the PDB guarantee five available replicas?

No, and the answer differs by case.
- **Node failure.** This is an involuntary disruption (`concepts/workloads/pods/disruptions.md:26-34`). A PDB cannot prevent it, although it still counts against the budget (`disruptions.md:130-131`). With two Pods per zone, losing one zone leaves four.
- **Node drain.** `kubectl drain` goes through the Eviction API, which respects the PDB and retries rejected evictions (`disruptions.md:107-116`). With six replicas and `minAvailable: 5`, only one Pod can be evicted at a time (`disruptions.md:118-121`). Deleting Pods or Deployments directly skips the PDB entirely (`disruptions.md:62-65`).
- **Rolling update.** Pods taken down by a rollout count against the budget. However, a Deployment "is not limited by PDBs" during a rollout (`disruptions.md:133-136`). So `maxUnavailable: 2` is allowed to bring availability down to four. While that happens, drains are blocked because the budget is already used up.

**Recommendation (Config):** use `maxUnavailable: 0` with `maxSurge: 1`. This combination is valid because only one of the two values may be 0 (`concepts/workloads/controllers/deployment.md:1191-1194, 1203-1206`). Also set `unhealthyPodEvictionPolicy: AlwaysAllow` so that Pods which are already unhealthy do not block a drain (`disruptions.md:138-141`).

**Gap:** the surge Pod needs spare capacity to be scheduled. If it cannot be placed, the rollout stalls (`disruptions.md:212-215`).

## 2. How should replicas be spread across zones?

**Config:** set `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1` and `whenUnsatisfiable: DoNotSchedule`. Add `matchLabelKeys: [pod-template-hash]` so that each revision is counted separately during a rollout (`concepts/scheduling-eviction/topology-spread-constraints.md:134-160, 206-211`).

- **maxSkew** is the largest allowed difference between a zone's count of matching Pods and the smallest zone's count (`topology-spread-constraints.md:82-91`).
- **topologyKey** names a node label. Nodes that share the label's value form one domain. Nodes without the label are skipped (`topology-spread-constraints.md:117-120, 292-295`).
- **DoNotSchedule** is the default. A Pod that would break the constraint stays Pending. **ScheduleAnyway** only prefers placements that reduce skew (`topology-spread-constraints.md:124-126`).

**If a zone is unavailable:**
- With DoNotSchedule, replacement Pods can stay Pending. `minDomains` can force the global minimum to 0 (`topology-spread-constraints.md:107-115`).
- The scheduler only knows about zones that currently have nodes (`topology-spread-constraints.md:614-619`).
- Spread is not maintained after Pods are removed, for example after a scale-down (`topology-spread-constraints.md:607-611`).

**Gap:** whether to prefer availability (ScheduleAnyway) or strict balance (DoNotSchedule) during a zone outage is a business decision. The docs do not make it for us.

## 3. Which probes fit slow startup?

- **Startup probe.** While a startup probe is defined and has not yet succeeded, all other probes are disabled. If it fails, the container is killed and restarted according to its restart policy (`concepts/workloads/pods/pod-lifecycle.md:492-497`). Size `failureThreshold × periodSeconds` to cover the worst-case startup time. For example, 30 × 10 s gives 300 s, after which liveness takes over (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`; `pod-lifecycle.md:552-557`).
- **Readiness probe.** A failing readiness probe removes the Pod's IP from Service endpoints, so traffic stops but the container is not restarted (`pod-lifecycle.md:485-490`). Readiness runs for the container's whole life (`configure-liveness-readiness-startup-probes.md:360-362`). It is also the right place to check that the database is reachable (`pod-lifecycle.md:524-528`).
- **Liveness probe.** A failing liveness probe kills the container (`pod-lifecycle.md:479-483`).

Readiness and liveness do not depend on each other (`configure-liveness-readiness-startup-probes.md:364-368`).

**Config:** the liveness probe must not check the database. Otherwise a database outage would restart every replica. This is an inference from the docs' own split of liveness versus readiness (`pod-lifecycle.md:524-528`).

## 4. Termination order, and is 30 seconds enough?

The documented sequence:
1. The Pod is marked Terminating. The grace-period clock starts before `preStop` runs (`reference/kubernetes-api/workload-resources/pod-v1.md`, the preStop field description in the search output).
2. `preStop` runs. If it is still running when the grace period ends, it gets a one-off 2-second extension (`pod-lifecycle.md:584-601`).
3. TERM (SIGTERM) is sent to each container, in no guaranteed order (`pod-lifecycle.md:572, 603-610`).
4. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:573-575, 636-639`).
5. In parallel with step 1, the control plane reconsiders the Pod's EndpointSlice entries. Terminating endpoints are reported with `ready=false`, and a separate `serving` condition shows whether the Pod can still handle traffic (`pod-lifecycle.md:612-632`).

30 seconds is the default grace period (`pod-lifecycle.md:594`). Nothing in the docs guarantees that long requests finish within it. The docs say you must raise `terminationGracePeriodSeconds` if `preStop` needs more time (`pod-lifecycle.md:598-601`). Evictions during a drain honor this setting (`disruptions.md:143-145`).

**Gap:** the longest request time, and whether load balancers actually use the `serving` condition, must be measured in our environment.

## 5. CPU requests, CPU limits, memory limits, and HPA

- **CPU limit.** Enforced by throttling. It is a hard ceiling (`concepts/configuration/manage-resources-containers.md:43-46, 252-254`). Exceeding it does not kill the container (`manage-resources-containers.md:275-276`).
- **CPU request.** Used for scheduling and as a weight when CPU is contended (`manage-resources-containers.md:230-236, 255-257`).
- **Memory limit.** Enforced reactively through OOM kills (`manage-resources-containers.md:48-53, 261-265`).
- **Default request.** If only a limit is set, the limit is copied into the request (`manage-resources-containers.md:63-67`).

**HPA impact:** HPA measures utilization as a percentage of the CPU request. If any container in the Pod lacks a CPU request, utilization is undefined and HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).

**Config:** set CPU requests on every container. Note that a tight CPU limit will make slow startup slower still; this is an inference from the throttling behavior.

## 6. How HPA handles missing metrics and not-yet-ready Pods

- Pods that are being deleted are ignored, and failed Pods are discarded (`horizontal-pod-autoscale.md:153-158`).
- Pods with missing metrics are set aside. When scaling on CPU, Pods that are not ready yet are set aside too. The related timing windows default to 30 s and 5 min (`horizontal-pod-autoscale.md:160-178`).
- The controller then recalculates conservatively. Missing Pods are treated as 100% of target when scaling down and 0% when scaling up. Not-ready Pods are treated as 0% when scaling up. If the result reverses direction or falls within the 0.1 tolerance, nothing happens (`horizontal-pod-autoscale.md:141-147, 180-197`).
- Downscaling uses the highest recommendation seen within a stabilization window of 5 minutes by default (`horizontal-pod-autoscale.md:213-218`).

This is why actual scaling can differ from the raw ratio. Also, the HPA status shows the *original* utilization, not the adjusted value (`horizontal-pod-autoscale.md:199-202`).

**Prereq:** Metrics Server must be installed; it is a separate add-on (`horizontal-pod-autoscale.md:113-118`).

## 7. Replacing default-allow networking

By default, Pods accept all ingress and send all egress (`concepts/services-networking/network-policies.md:59, 67, 210-212`).

- **Isolation.** A Pod becomes isolated in a direction once any policy that selects it lists that direction in `policyTypes` (`network-policies.md:60-73, 109-113`).
- **Additive.** Policies never conflict; the allowed set is the union of all policies that apply (`network-policies.md:75-77`).
- **Both ends.** A connection needs the source's egress and the destination's ingress to both allow it (`network-policies.md:79-81`).

**Config:**
1. Default-deny ingress and egress in the namespace (`network-policies.md:254-262`).
2. Allow ingress to the API only from its clients.
3. Allow egress from the API to the database only.
4. Allow egress to DNS. The docs recommend a DNS allow rule alongside default-deny (`concepts/security/multi-tenancy.md:217-222`).

**Prereq:** the CNI plugin must enforce NetworkPolicy. Without it, the policies have no effect (`network-policies.md:45-49`; `multi-tenancy.md:231-233`).

**Gap:**
- Whether `ipBlock` matches before or after address rewriting depends on the network plugin (`network-policies.md:196-206`).
- Only TCP, UDP and SCTP are guaranteed to be filtered (`network-policies.md:275-279`).
- Node traffic is always allowed (`network-policies.md:35-36`).

## 8. Is base64 enough for Secrets?

No. By default Secrets are stored unencrypted in etcd. Anyone with API access or etcd access can read them (`concepts/configuration/secret.md:35-37`). The same applies to anyone who can read the Git repository; base64 is encoding, not encryption (this point is an inference).

**Required steps (Config/Prereq):**
- Enable encryption at rest (`secret.md:42-48`; `tasks/administer-cluster/encrypt-data.md:12-17`). It does not cover data on mounted volumes (`encrypt-data.md:21-32`).
- Apply least-privilege RBAC. Use namespaced RoleBindings and no wildcards (`concepts/security/rbac-good-practices.md:25-36`). `list` and `watch` on Secrets reveal their contents just as `get` does (`rbac-good-practices.md:93-98`).
- Control Pod-creation rights. Permission to create Pods, or objects like Deployments that create Pods, implicitly gives access to that namespace's Secrets and service accounts (`secret.md:38-40`; `rbac-good-practices.md:100-108`).

## 9. StorageClass reclaim policy and storage lifecycle

A dynamically provisioned PV takes the reclaim policy its StorageClass had when the PV was created. The default is `Delete` (`concepts/storage/storage-classes.md:128-132`). Existing PVs must be edited or patched individually (`concepts/storage/persistent-volumes.md:205-210`).

**Gap:** the docs do not say that changing a StorageClass updates PVs that already exist, so assume it does not.

**Retain vs Delete:**
- **Retain:** deleting the PVC leaves the PV "Released" with its data intact. Cleaning it up is manual (`persistent-volumes.md:185-199`).
- **Delete:** removes both the PV object and the storage asset behind it (`persistent-volumes.md:201-206`).

**PVC deletion vs StatefulSet lifecycle:** deleting a PVC triggers the PV's reclaim policy (`persistent-volumes.md:180-183`). For StatefulSets, `persistentVolumeClaimRetentionPolicy` has two settings, `whenDeleted` and `whenScaled`, both defaulting to Retain. They apply only when the StatefulSet is deleted or scaled down, not when a Pod is replaced after node failure (`concepts/workloads/controllers/statefulset.md:391-423`). If you force-delete Pods while the StatefulSet controller is down, check the PVC owner references (`statefulset.md:455-463`).

**Config:** use `Retain` for database volumes.

## 10. Prioritized rollout and validation checklist

1. Move Secrets out of Git. Enable encryption at rest. Restrict RBAC for Secrets and for Pod creation (§8).
2. Confirm the CNI enforces NetworkPolicy. Then apply default-deny plus the DNS, client and database allow rules (§7).
3. Set `maxUnavailable: 0`, `maxSurge: 1`, and PDB `unhealthyPodEvictionPolicy: AlwaysAllow` (§1).
4. Add startup, readiness and liveness probes; keep database checks out of liveness (§3).
5. Set CPU and memory requests on every container, and confirm Metrics Server is running (§5–6).
6. Add zone topology spread with `matchLabelKeys` (§2).
7. Set the grace period and `preStop` from measured request durations (§4).
8. Set database PVs to `Retain` and audit the policies on existing PVs (§9).
9. Test: drain a node while a rollout is running, simulate a zone loss, and load-test HPA scaling.

**Limits that still need application or cluster validation:**
- **Request duration vs grace period.** The docs give no upper bound on how long draining takes (§4).
- **Capacity for surge and rescheduled Pods, especially after a zone loss.** No capacity is guaranteed (`disruptions.md:212-215`; `topology-spread-constraints.md:614-619`).
- **CNI behavior.** NetworkPolicy enforcement and `ipBlock`/NAT handling depend on the plugin (§7).
- **Database availability.** The docs say nothing about the database's own availability or connection limits when HPA adds replicas.
- **Provisioner support.** Whether the storage provisioner supports the chosen reclaim policy and encryption depends on the plugin (`persistent-volumes.md:203`; `encrypt-data.md:26-31`).