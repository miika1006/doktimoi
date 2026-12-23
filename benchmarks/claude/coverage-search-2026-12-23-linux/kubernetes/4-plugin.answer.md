# Decision memo: API Deployment production design review (Kubernetes v1.32 docs)

**Recommendation:** Don't approve the design as proposed. Five items need to change before go-live: the PDB and rollout settings, termination timing, networking, Secret handling, and storage reclaim settings. Citations are `path:lines` under `docs/`. Each claim is tagged: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs or my own inference.

## 1. PDB minAvailable: 5

With six replicas, `minAvailable: 5` allows only one voluntary eviction at a time.

- **Node failure:** this is an involuntary disruption. PDBs "cannot prevent" these, though they "do count against the budget" (`concepts/workloads/pods/disruptions.md:130-131`) **[G]**. Five available replicas are not guaranteed.
- **Node drain:** tools that use the Eviction API respect PDBs (`disruptions.md:107-109`) **[G]**. Drain therefore proceeds one Pod at a time, and stalls if the budget is already used up. Setting `minAvailable` to the replica count makes a drain never complete (`tasks/run-application/configure-pdb.md:157-162`). The docs recommend `unhealthyPodEvictionPolicy: AlwaysAllow` so misbehaving Pods don't block drains (`disruptions.md:139-142`) **[C]**.
- **Rolling update:** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-137`) **[G]**. `maxUnavailable: 2` allows availability to drop to 4.
- **Recommended rollout:** `maxUnavailable: 0`, `maxSurge: 1`. Zero is valid as long as maxSurge isn't also zero (`concepts/workloads/controllers/deployment.md:1189-1194`, `1201-1206`) **[C]**. This needs spare capacity for one surge Pod **[P]**.

## 2. Zone spreading

- Set `topologyKey: topology.kubernetes.io/zone`. Nodes with the same label value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`).
- With `DoNotSchedule` (the default), `maxSkew` is the maximum allowed difference from the global minimum (`:86-92`, `:124-126`). `ScheduleAnyway` still places the Pod but favours lower skew (`:92-93`; `reference/kubernetes-api/workload-resources/pod-v1.md:230-232`).
- If you set nothing, the built-in default is only `maxSkew: 5` per zone with `ScheduleAnyway` (`topology-spread-constraints.md:532-547`). That is weak for six replicas.
- **Recommendation [C]:** `maxSkew: 1`, `DoNotSchedule`, `minDomains: 3`. When fewer eligible domains exist than `minDomains`, the global minimum is treated as 0 (`:95-116`). Add a second `ScheduleAnyway` constraint per hostname.
- **When a zone is unavailable [N, inference]:** with `DoNotSchedule` and `minDomains: 3`, replacement Pods may stay Pending rather than pile into the surviving zones. With `ScheduleAnyway`, they would be placed in the surviving zones. The docs don't describe zone-outage behaviour directly, so test it.

## 3. Probes for slow startup

- **Startup probe:** use the same check as the liveness probe, with `failureThreshold × periodSeconds` covering the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-340`).
- **When the other probes begin:** "All other probes are disabled if a startup probe is provided, until it succeeds." A failed startup probe kills the container (`concepts/workloads/pods/pod-lifecycle.md:493-498`) **[G]**.
- **When traffic stops:** a failed readiness probe removes the Pod IP from Service endpoints. Readiness defaults to `Failure` before the initial delay (`pod-lifecycle.md:486-490`) **[G]**.
- **When a container restarts:** a failed liveness probe makes the kubelet kill the container, subject to its restart policy (`:480-484`) **[G]**.
- **Recommendation [C]:** keep liveness lightweight and don't tie it to the database. Use readiness for dependency gating. This split is my own design choice; the docs don't prescribe it.

## 4. Termination

- **Grace-period clock:** the Pod is marked Terminating with a deadline. The grace-period countdown "begins before the PreStop hook is executed" (`reference/kubernetes-api/workload-resources/pod-v1.md:1008`) **[G]**.
- **preStop:** runs first. If it overruns, the kubelet grants a one-off 2-second extension (`pod-lifecycle.md:585-601`).
- **SIGTERM:** sent next, to each container in arbitrary order (`:603-610`).
- **Endpoints:** at the same time, the control plane starts removing the Pod from EndpointSlices. Terminating endpoints have `ready=false`, but `serving` still shows actual readiness (`:612-635`; `concepts/services-networking/endpoint-slices.md:110-124`).
- **SIGKILL:** when the grace period expires, any remaining processes are killed (`pod-lifecycle.md:637-640`).
- **Is 30 seconds enough?** No, it is only the default (`:594-595`). Nothing in the docs guarantees that long requests finish within it **[N]**. Set `terminationGracePeriodSeconds` to at least preStop delay + longest request + margin **[C]**. Evictions honour this setting (`disruptions.md:143-145`).

## 5. Resources

- **Requests:** a container may use more than its request (`concepts/configuration/manage-resources-containers.md:27-33`).
- **CPU limits:** enforced by throttling, so CPU over the limit slows the process; it is not killed (`:42-45`) **[G]**.
- **Memory limits:** enforced reactively by OOM kills, which can come late (`:47-53`) **[G]**. With no memory limit, a container can use all the node's memory and is more likely to be OOM-killed (`tasks/configure-pod-container/assign-memory-resource.md:304-309`).
- **Limit without request:** the limit is copied into the request (`manage-resources-containers.md:63-66`).
- **Effect on HPA:** if any container lacks a CPU request, the Pod's utilization is undefined and the HPA "will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:99-102`). Utilization is measured against the request (`:271-274`).
- **Recommendation [C]:** set CPU requests on every container and set memory limits. Treat CPU limits with care, because throttling can lengthen long requests **[N, inference]**.

## 6. HPA behaviour

- **Not-yet-ready Pods:** detected using a 30-second readiness delay and a 5-minute CPU initialization period (`horizontal-pod-autoscale.md:167-178`).
- **Missing metrics:** treated as 100% usage for a scale-down and 0% for a scale-up. Not-yet-ready Pods count as 0% during a scale-up (`:184-191`).
- **Why scaling differs from the raw ratio:** the controller skips any change that reverses direction or falls within the 0.1 tolerance (`:141-147`, `:193-197`). Status still reports the original, unadjusted utilization (`:199-202`).
- **Default downscale window:** 300 seconds (`:461-482`). Slow startup makes scale-ups lag **[N, inference]**.

## 7. Least-privilege networking

- **Prerequisite:** the network plugin must implement NetworkPolicy. Without one, policies "have no effect" (`concepts/services-networking/network-policies.md:45-49`) **[P]**. Optional fields such as `endPort` and SCTP also depend on CNI support (`:264-273`, `:301-307`).
- **Isolation:** a Pod is only isolated for egress once a policy that selects it lists Egress. Allowed rules are additive, and replies are implicitly allowed (`:59-65`). Ingress works the same way: policies are additive and never conflict (`:73-77`).
- **Both ends:** a connection needs both the source's egress and the destination's ingress to allow it (`:78-81`) **[G]**.
- **Plan [C]:** start with default-deny for ingress and egress (`:254-262`). Then allow:
  - ingress from the ingress/gateway Pods to the API port;
  - API egress to the database port, plus matching ingress on the database side;
  - DNS egress. The DNS details are my inference; the retrieved passages don't spell them out **[N]**.

## 8. Secrets

- **Base64 is not protection.** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and anyone who can create Pods, including indirectly through a Deployment, can read every Secret in the namespace (`concepts/configuration/secret.md:35-40`; `tasks/administer-cluster/encrypt-data.md:53-56`) **[G]**.
- **Required steps:** encryption at rest, least-privilege RBAC, restricting Secrets to specific containers, and considering external stores (`secret.md:44-48`).
- **Existing data:** turning on encryption only covers new writes. Existing objects stay unencrypted until they are rewritten (`encrypt-data.md:139-143`).
- **Recommendation:** take Secret values out of Git. Also restrict who can create Pods and Deployments in the namespace, not just who can read Secrets **[C]**.

## 9. Storage reclaim policy

- **How PVs get their policy:** dynamically provisioned PVs take the StorageClass `reclaimPolicy` at creation, and it defaults to `Delete`. Manually created PVs keep the policy they were given (`concepts/storage/storage-classes.md:126-135`). To change an existing PV, you must edit or patch it (`concepts/storage/persistent-volumes.md:201-210`).
- **Effect of changing the class [N, inference]:** changing the StorageClass therefore doesn't rewrite existing PVs. Verify this.
- **Retain:** after the PVC is deleted, the PV is "released" and the data and storage asset remain until cleaned up manually (`:185-199`).
- **Delete:** removes both the PV and the external storage asset. A finalizer ensures the backend volume is deleted (`:201-209`, `:325-328`).
- **Deleting a PVC vs deleting or scaling a StatefulSet:** deleting a PVC triggers the reclaim policy. Deleting or scaling down a StatefulSet does not delete its volumes (`concepts/workloads/controllers/statefulset.md:47-54`). The exception is the optional `persistentVolumeClaimRetentionPolicy`, which needs a feature gate and defaults to `Retain` (`:387-425`). Deleting the PVCs themselves may delete the data (`tutorials/stateful-application/cassandra.md:239-247`).
- **Recommendation:** use `Retain` for the database storage **[C]**.

## 10. Prioritized checklist

1. Encrypt Secrets at rest, rewrite existing Secrets, remove Secret values from Git, and tighten RBAC, including who can create Pods.
2. Confirm the CNI enforces NetworkPolicy, then apply default-deny plus explicit allows, including DNS and the database.
3. Set CPU requests on all containers and memory limits; check the HPA reports metrics.
4. Add startup, readiness, and liveness probes sized to the measured worst-case startup time.
5. Set `maxUnavailable: 0`, `maxSurge: 1`, and a PDB with `AlwaysAllow`; reserve surge capacity.
6. Add a zone spread constraint (`DoNotSchedule`, `minDomains: 3`) and run a zone-loss game day.
7. Add a preStop drain delay and a grace period longer than the longest request.
8. Set the database storage to `Retain` (StorageClass and patched existing PVs) and confirm StatefulSet PVC retention.

**Limits these docs don't guarantee, which need validation:**

- Whether long requests finish within the chosen grace period.
- How long endpoint removal takes to propagate to load balancers and clients.
- Whether the HPA reacts fast enough given slow startup and the 5-minute CPU initialization period.
- Whether there is capacity and quota for surge Pods and for zone-loss rescheduling.
- How the database handles connections during failover and rollouts.
- Whether the CNI supports the specific policy features you plan to use.

The docs don't establish that five replicas stay available during an involuntary failure.