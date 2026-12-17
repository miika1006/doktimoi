# Decision memo: six-replica API on Kubernetes v1.32

**Recommendation:** Do not approve the design as proposed. Three parts conflict with each other or are unsafe: the PDB together with `maxUnavailable: 2`, plaintext Secrets in Git, and the default `Delete` reclaim policy. The probes, spreading, HPA and network policy also need explicit settings.

Labels used below: **[G]** documented guarantee or behaviour, **[C]** configuration choice, **[P]** prerequisite, **[N]** something these docs do not establish. Anything marked "inference" is my reasoning, not quoted text.

---

**1. Does the PDB guarantee five available replicas?** No.
- **Node failure:** this is an involuntary disruption (`concepts/workloads/pods/disruptions.md:26-34`). A PDB cannot prevent involuntary disruptions, though they do count against the budget (`disruptions.md:130-131`) **[G]**. You can drop below five.
- **Node drain:** `kubectl drain` uses the Eviction API. It retries rejected evictions until the Pods are gone or a timeout is reached (`disruptions.md:107-117`). With `minAvailable: 5`, an eviction is allowed only if it leaves at least 5 healthy Pods (`tasks/run-application/configure-pdb.md:131-132`) **[G]**. With six replicas, that means one eviction at a time. If a Pod is already unhealthy, the drain stalls. The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:138-141`; `reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:81-93`) **[C]**.
- **Rolling update:** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-137`) **[G]**. `maxUnavailable: 2` allows 6−2 = 4 available Pods (`concepts/workloads/controllers/deployment.md:1191-1199`), which breaks the intent of a five-Pod floor.
- **Recommended rollout [C]:** `maxUnavailable: 0` with `maxSurge: 1` (or 2). The two cannot both be 0 (`deployment.md:1191-1194`; `reference/kubernetes-api/workload-resources/deployment-v1.md:100-108`). Terminating Pods are not counted as available, and they consume extra resources until their grace period ends (`deployment.md:327-332`), so plan for surge capacity.

**2. How should replicas be spread across zones?** Use `topologyKey: topology.kubernetes.io/zone` (or your zone label) with `maxSkew: 1`. `topologyKey` groups nodes into domains by label value. Nodes without the label are skipped (`concepts/scheduling-eviction/topology-spread-constraints.md:117-121, 298-301`).
- **`DoNotSchedule` [G]:** `maxSkew` is the maximum allowed difference from the global minimum, and a Pod that would violate it stays Pending (`topology-spread-constraints.md:82-90, 298-301`).
- **`ScheduleAnyway` [G]:** this only prefers less-loaded domains, weighed together with other scheduling priorities (`topology-spread-constraints.md:91-93, 350-354`).
- **`minDomains`:** works only with `DoNotSchedule`. Below that number of domains, the global minimum is treated as 0 (`topology-spread-constraints.md:95-115`).
- **When a zone is unavailable [N]:** the scheduler learns domains from existing nodes, so a zone with no nodes is not considered (`topology-spread-constraints.md:614-619`). Inference: with `DoNotSchedule` and `minDomains: 3`, replacement Pods may stay Pending. With `ScheduleAnyway`, they pack into the surviving zones.
- Spreading is not maintained after Pods are removed, so scale-down can leave zones imbalanced (`topology-spread-constraints.md:607-611`).
- **Recommendation:** `DoNotSchedule` if strict zone balance matters more than capacity during a zone outage; otherwise `ScheduleAnyway`. This must be decided together with the PDB.

**3. Which probes fit slow startup?**
- **startupProbe:** use the same check as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup time. The example uses 30 × 10 s = 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **When the other probes begin [G]:** all other probes are disabled until the startup probe succeeds. A startup failure kills the container, which then follows the restart policy (`concepts/workloads/pods/pod-lifecycle.md:492-497`).
- **When traffic stops [G]:** when the readiness probe fails, the Pod's IP is removed from the endpoints of matching Services (`pod-lifecycle.md:486-491`).
- **When a container restarts [G]:** when the liveness probe fails, the kubelet kills the container (`pod-lifecycle.md:479-483`).
- Readiness and liveness are independent of each other (`configure-liveness-readiness-startup-probes.md:364-368`).
- **Tuning [C]:** give liveness a higher `failureThreshold` than readiness, so a Pod is not-ready for a while before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`). Liveness should detect only unrecoverable states such as deadlock (`configure-liveness-readiness-startup-probes.md:37-41`). Inference: liveness should not depend on the database, or a database outage would restart every replica.

**4. Termination order, and whether 30 seconds is enough.**
- **Order [G]:** the grace-period countdown starts before `preStop` runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1701`). `preStop` runs first. If it is still running when the grace period expires, the kubelet adds a one-off 2-second extension. Then SIGTERM, or the image's STOPSIGNAL, is sent to the containers in arbitrary order. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:572-577, 591-611, 634-638`).
- **Endpoints [G]:** at the same time, the control plane evaluates removing the Pod from EndpointSlices. Terminating endpoints stay listed but have `ready=false`, so load balancers stop sending them regular traffic. `serving` shows actual readiness during termination (`pod-lifecycle.md:613-631`; `concepts/services-networking/endpoint-slices.md:93-117`).
- **Is 30 s enough? [N]:** 30 seconds is only the default, not a guarantee that requests finish. If `preStop` needs longer, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:597-603`). Measure the longest request duration and size the grace period from that.

**5. Requests, limits, throttling, OOM and HPA.**
- **CPU limits [G]:** enforced by throttling, as a hard limit (`concepts/configuration/manage-resources-containers.md:44-47`).
- **Memory limits [G]:** enforced reactively by OOM kills under memory pressure (`manage-resources-containers.md:49-55`). Requests let a container use more than requested if the node has room (`manage-resources-containers.md:32-34`).
- **Missing CPU requests:** HPA utilization is a percentage of the request. If any container lacks a CPU request, utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`) **[G]**.
- **Prerequisite [P]:** a metrics provider. Metrics Server must be launched separately (`horizontal-pod-autoscale.md:112-116`).
- **Recommendation [C]:** set CPU requests on every container.

**6. HPA with missing metrics and not-ready Pods.**
- **Ignored and set aside [G]:** Pods with a deletion timestamp are ignored. Failed Pods are discarded. Pods with missing metrics are set aside. For CPU, so are not-yet-ready Pods (`horizontal-pod-autoscale.md:155-165`). The readiness window defaults to 30 s and the CPU initialization period to 5 minutes (`horizontal-pod-autoscale.md:167-179`).
- **Assumed values [G]:** missing-metric Pods are assumed to use 100% of target when scaling down and 0% when scaling up. Not-ready Pods are assumed to use 0% (`horizontal-pod-autoscale.md:184-191`).
- **Why the result differs from the raw ratio [G]:** if the recalculated ratio reverses direction or falls within tolerance (0.1 by default), nothing happens (`horizontal-pod-autoscale.md:146-148, 193-197`). The status still reports the raw average (`horizontal-pod-autoscale.md:199-202`).
- **Stabilization [G]:** the default scale-down window is 300 s. Scale-up has none (`horizontal-pod-autoscale.md:457-486`).
- Inference: slow startup keeps new Pods "not ready" for longer, which dampens scale-up.

**7. Least-privilege networking.**
- **Isolation [G]:** a Pod becomes isolated for a direction only when a policy selecting it lists that direction in `policyTypes`. Allowed traffic is the union of all applicable policies, and reply traffic is implicitly allowed (`concepts/services-networking/network-policies.md:53-77`).
- **Both ends:** a connection needs the source's egress and the destination's ingress to allow it (`network-policies.md:79-81`).
- **Plan [C]:** add default-deny ingress and egress (`network-policies.md:236-242`). Then allow ingress to the API from its clients, egress from the API to the database port, and ingress at the database from the API.
- **DNS [N]:** these docs do not give a DNS-specific policy recipe. Inference: once egress is denied, you need an explicit allow to `kube-dns` on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:166-170`).
- **CNI [P]:** a policy has no effect without a network plugin that supports it (`network-policies.md:47-49`). Whether `ipBlock` is matched before or after IP rewriting depends on the plugin (`network-policies.md:196-199`).

**8. Secrets.**
- **Base64 is not protection [G]:** base64 is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default (`secret.md:35-37`). Committing them to Git exposes them to everyone with repository access.
- **Required steps:** enable encryption at rest **[P]** (`secret.md:42-48`; `tasks/administer-cluster/securing-a-cluster.md:258-262`). Use least-privilege RBAC, restrict which containers can read each Secret, and consider external secret stores.
- **Why Pod-creation rights matter [G]:** anyone allowed to create a Pod in a namespace can read any Secret there, including indirectly through a Deployment (`secret.md:37-40`). RBAC must therefore cover workload-creation rights, not only Secret reads.

**9. StorageClass reclaim policy.**
- **[G]:** dynamically provisioned PVs inherit the class's `reclaimPolicy`, which defaults to `Delete`. A PV whose policy is wrong "must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`; `concepts/storage/storage-classes.md:128-135`).
- **Existing PVs:** inference, not stated outright: changing the StorageClass does not change PVs that already exist. Patch each one.
- **Delete vs Retain [G]:** `Delete` removes both the PV and the external storage asset. With `Retain`, deleting the PVC leaves the PV "Released", and the data must be cleaned up manually (`persistent-volumes.md:187-199`).
- **StatefulSet behaviour:** deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`).
  - The optional `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) can change this. The concept page says the `StatefulSetAutoDeletePVC` feature gate must be enabled **[P]** (`statefulset.md:391-411`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-142`).
  - The policy applies only to deletion or scale-down, not to replacing a Pod after node failure (`statefulset.md:417-421`).
  - Deleting a PVC by hand then triggers the PV's own reclaim policy.
- **Recommendation [C]:** use `Retain` for the database volumes.

**10. Prioritized rollout and validation checklist.**
1. Remove Secrets from Git. Enable encryption at rest. Restrict RBAC for Secrets and for Pod/Deployment creation (Q8).
2. Set the database PVs and StorageClass to `Retain`, and patch existing PVs (Q9).
3. Set CPU and memory requests and limits, confirm Metrics Server is running, and set the HPA's `minReplicas` to at least 6 (inference, not quoted) (Q5, Q6).
4. Add the startup, readiness and liveness probes (Q3).
5. Use `maxUnavailable: 0` with `maxSurge: 1`. Keep the PDB but consider `minAvailable: 4`, or `maxUnavailable: 1` with `AlwaysAllow`, so drains can proceed (Q1).
6. Add zone topology spreading and test a zone outage (Q2).
7. Size `preStop` and the grace period from measured request durations (Q4).
8. Confirm the CNI enforces NetworkPolicy, then add default-deny plus explicit allows, including DNS. Test both ends of each connection (Q7).

**Limits these docs do not guarantee and that need validation:**
- The worst-case startup time and longest request duration. Only measurement can size the probes and grace period.
- Whether the cluster's CNI enforces NetworkPolicy, and how it treats DNS and `ipBlock`.
- Zone and node capacity for surge Pods and zone-outage rescheduling, including autoscaler awareness of topology.
- Survival of node failures, which no PDB prevents.
- Whether the database tolerates connection churn during rollouts.
- Backup and encryption of etcd and storage.