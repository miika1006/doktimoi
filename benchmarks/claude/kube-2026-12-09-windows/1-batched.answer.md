# Decision memo: production readiness review of the six-replica API Deployment

**Scope:** This review uses only the local Kubernetes v1.32 docs under `docs/`. Each point is labelled as one of four kinds:
- **[G]**: a guarantee the docs state.
- **[C]**: a configuration choice.
- **[P]**: a prerequisite.
- **[N]**: something the docs do not establish.

**Verdict:** Do not approve the design as written. The PDB is not compatible with the rollout settings. 30 seconds is not enough time for long requests to finish. Default-allow networking and base64 Secrets in Git do not protect anything. The storage reclaim behaviour has not been set deliberately.

---

## 1. PDB `minAvailable: 5`

- **Node failure:** **[G]** No. Hardware failure, a VM that disappears and a network partition are involuntary disruptions (`docs/concepts/workloads/pods/disruptions.md:21-34`). PDBs "cannot prevent" these, but they "do count against the budget" (`:130-131`).
- **Node drain:** **[G]** Yes, but only for tools that call the Eviction API, such as `kubectl drain`. The drain retries until the Pods go or a timeout is reached (`:107-121`). Deleting Pods or Deployments directly bypasses the PDB (`:62-65`). With 6 replicas, only one Pod can be evicted at a time. If any Pod is already unhealthy, the drain blocks. The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy (`:138-141`).
- **Rolling update:** **[G]** No. Deployments "are not limited by PDBs when doing rolling upgrades" (`:133-136`). With `maxUnavailable: 2`, the floor is `replicas - maxUnavailable` = 4 available Pods (`docs/concepts/workloads/controllers/deployment.md:1191-1199`), which is below the PDB's 5.
- **Interaction with HPA:** **[N]** The intended Pod count comes from `.spec.replicas` (`disruptions.md:126-128`). If HPA scales down to 5, a fixed `minAvailable: 5` would allow zero evictions. This follows from the docs but is not stated there; test it.

**Recommendation [C]:** Use `maxUnavailable: 0` and `maxSurge: 1`. They cannot both be 0 (`deployment.md:1194, 1203-1206`). Set `minReadySeconds` so a new Pod must stay ready for a while before it counts as available (`:1325-1328`). Set `progressDeadlineSeconds` above `minReadySeconds` (`:1314-1321`).

## 2. Zone spreading

- **maxSkew:** With `DoNotSchedule`, this is the largest allowed difference between a domain's matching Pods and the global minimum. With `ScheduleAnyway`, the scheduler only prefers placements that reduce skew (`docs/concepts/scheduling-eviction/topology-spread-constraints.md:82-93`).
- **topologyKey:** A node label. Each value of that label is one domain (`:117-122`).
- **DoNotSchedule vs ScheduleAnyway:** `DoNotSchedule` is the default and refuses to schedule a Pod that would break the constraint. `ScheduleAnyway` schedules it anyway (`:124-126`).
- **minDomains:** Works only with `DoNotSchedule`. If fewer eligible domains exist than `minDomains`, the global minimum is treated as 0 (`:95-115`).
- **Nodes and domains:** Nodes without the key are bypassed (`:480-490`). The scheduler only knows zones from nodes that currently exist (`:614-623`). Nothing rebalances Pods after they are removed (`:607-611`).

**Recommendation [C]:** Use `topology.kubernetes.io/zone` with `maxSkew: 1`, plus a hostname constraint (`:527-529, :541-546`).

**Zone outage [N]:** The docs do not describe behaviour during a zone outage directly. From the definitions above, `DoNotSchedule` can leave replacement Pods Pending rather than overload the two surviving zones, while `ScheduleAnyway` keeps capacity but leaves the spread uneven afterwards. Choose `ScheduleAnyway` for the zone constraint if capacity matters more than strict spread. Either way, check that the other two zones have headroom for 6 Pods.

## 3. Probes for slow startup

- **startupProbe:** Use the same cheap endpoint as liveness. Set `failureThreshold × periodSeconds` to at least the worst-case startup time (`docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
  - **[G]** While it runs, all other probes are disabled (`docs/concepts/workloads/pods/pod-lifecycle.md:492-497`; `probes.md:31-35`).
  - **[G]** The liveness and readiness `initialDelaySeconds` timers start only after it succeeds (`probes.md:398-402`).
  - **[G]** If it never succeeds, the container is killed and handled by its restart policy (`probes.md:346-347`).
- **readinessProbe:** **[G]** A failure removes the Pod from Service endpoints. Readiness starts as `Failure` (`pod-lifecycle.md:485-490`). It runs for the container's whole life (`probes.md:360-362`). A failed readiness probe does not restart the container (`:419-422`).
- **livenessProbe:** **[G]** After `failureThreshold` failures in a row, the kubelet restarts the container and honours the grace period (`probes.md:412-418`).
  - **[C]** Use a higher threshold than readiness, so a Pod is taken out of traffic before it is killed (`:19-21`).
  - Do not check the database in liveness. Wrong liveness probes cause cascading failures (`:37-47`).
  - A dependency check belongs in readiness only (`pod-lifecycle.md:524-528`).

## 4. Termination order

**[G] Order of events:**
1. The Pod is marked Terminating and the grace-period clock starts (`pod-lifecycle.md:584-589`).
2. The `preStop` hook runs inside that same grace period. If it is still running when the period ends, the kubelet adds one 2-second extension (`:591-601`).
3. SIGTERM is sent, or the image's STOPSIGNAL (`:572, :603-610`).
4. When the grace period expires, SIGKILL is sent (`:573, :636-639`).

**Endpoints:** **[G]** Removing the Pod from EndpointSlices happens at the same time as the kubelet shutdown, not before it. Terminating endpoints have `ready=false` and expose a `serving` condition (`:612-631`).

**Is 30 seconds enough?** **[G]** No. 30 s is only the default (`:594`), and a request still running at expiry is killed. **[C]** Set `terminationGracePeriodSeconds` to at least the preStop time plus the longest request time plus a margin. **[N]** How quickly load balancers stop sending traffic is not specified, so measure it.

## 5. Resources

- **CPU limit:** **[G]** Enforced by throttling. It is a hard ceiling (`docs/concepts/configuration/manage-resources-containers.md:43-46`).
- **Memory limit:** **[G]** Enforced reactively by OOM kill, only under memory pressure (`:48-53`). The container then shows `OOMKilled` (`:922-926`).
- **CPU requests and HPA:** **[G]** HPA calculates utilization as a percentage of the request. If any container lacks a CPU request, utilization is undefined and HPA "will not take any action for that metric" (`docs/tasks/run-application/horizontal-pod-autoscale.md:89-101`).

**[C]** Set CPU requests on every container, including sidecars. Set a memory limit. Decide on a CPU limit with care, because slow startup is CPU-bound and a limit throttles it.

## 6. HPA behaviour

- **Missing metrics:** **[G]** Pods are set aside, and the average is recalculated assuming 100% use for a scale-down or 0% for a scale-up (`hpa.md:160-161, 183-186`).
- **Not-yet-ready Pods:** **[G]** They are set aside and assumed to use 0% on a scale-up. The timing windows are `initial-readiness-delay` (30 s) and `cpu-initialization-period` (5 min) (`:163-178, 188-191`).
- **Why scaling differs from the raw ratio:**
  - The 0.1 tolerance (`:145-147`).
  - No action if the recalculated ratio reverses direction (`:193-197`).
  - The reported status still shows the original value (`:199-202`).
- **Downscale window:** **[G]** HPA picks the highest recommendation from the last 300 s (`:213-218, 480-481`). There is no stabilization window for scale-up (`:484`).
- **Metrics prerequisite:** **[P]** Metrics Server is a separate add-on (`:113-118`).

## 7. Least-privilege networking

- **[P]** You need a network plugin that enforces NetworkPolicy. Without one, policies "will have no effect" (`docs/concepts/services-networking/network-policies.md:45-49`).
- **Isolation:** **[G]** A Pod becomes isolated in a direction only when a policy selecting it lists that direction in `policyTypes`. Reply traffic is allowed automatically (`:51-73`).
- **Additive policies:** Policies are combined as a union, so they never conflict (`:75-77`).
- **Both ends:** **[G]** A connection needs an egress allow at the source and an ingress allow at the destination (`:79-81`).
- **Node exception:** Traffic to and from the Pod's own node is always allowed (`:35-36`).

**[C] Plan:**
1. A default-deny policy for ingress and egress (`:254-262`).
2. Allow ingress to the API only from known clients or the ingress namespace. Target namespaces through `kubernetes.io/metadata.name` (`:347-353`).
3. Allow egress from the API to the database port, with matching ingress on the database side.
4. Allow DNS egress.

**DNS [N]:** This page never mentions DNS. It follows from egress isolation (`:59-65`) that name lookups will fail unless DNS is explicitly allowed.

**Limits:** Only TCP, UDP and SCTP are guaranteed; ICMP behaviour is undefined (`:264-279`). Policy enforcement is eventually applied, and a new Pod may start unprotected or without connectivity (`:362-385`).

## 8. Secrets

**[G]** base64 is not protection. It is "obscured but not secret" (`docs/concepts/configuration/secret.md:306`). Secrets are stored unencrypted in etcd by default, and anyone who can create a Pod or a Deployment in the namespace can read them (`:36-48`).

- **Encryption at rest:** **[P]** Requires `--encryption-provider-config` with a provider other than `identity` listed first. The default `identity` provider gives no confidentiality (`docs/tasks/administer-cluster/encrypt-data.md:60-73, 234-235`). Rewrite existing Secrets so they are encrypted (`:590-603`).
- **RBAC:** `get`, `list` and `watch` all reveal Secret contents (`docs/concepts/security/rbac-good-practices.md:93-98`). Permission to create workloads implicitly grants access to the namespace's Secrets and service accounts (`:100-108`).
- **Privileged containers:** They can read every Secret on their node (`secret.md:671-673`).

**[N]** These docs do not cover secure storage in Git. Remove plaintext Secrets from Git and consider an external secret store (`secret.md:48`).

## 9. Storage reclaim policy

- **[G]** The StorageClass `reclaimPolicy` applies to PVs it creates dynamically, and defaults to `Delete` (`docs/concepts/storage/storage-classes.md:128-135`). PVs that already exist must be "edited or patched after" creation (`docs/concepts/storage/persistent-volumes.md:205-210`). **[N]** No page says that editing a StorageClass changes existing PVs, so treat existing PVs as unchanged.
- **Retain vs Delete:** With `Retain`, deleting the PVC leaves the PV "released" and the data must be reclaimed manually (`:185-199`). With `Delete`, both the PV and the external storage asset are removed (`:201-204`).
- **StatefulSet vs PVC deletion:** **[G]** Deleting or scaling down a StatefulSet does not delete its volumes by default (`docs/concepts/workloads/controllers/statefulset.md:52-53`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) controls PVC deletion. It applies only when the StatefulSet is deleted or scaled down, not when a Pod fails. The page says it needs a feature gate (`:391-420`).
- **Interaction:** Deleting a PVC whose PV uses `Delete` destroys the data.

**[C]** Use `Retain` for database volumes.

## 10. Prioritized checklist

1. Encrypt Secrets at rest and rewrite existing ones. Remove plaintext Secrets from Git. Tighten RBAC, including who can create workloads (§8).
2. Patch the existing database PVs to `Retain` and check each one's policy (§9).
3. Confirm the CNI enforces NetworkPolicy. Apply default-deny, then allows for API ingress, database traffic and DNS. Test both ends of each connection (§7).
4. Change the rollout to `maxUnavailable: 0`, `maxSurge: 1` and `minReadySeconds`. Set the PDB unhealthy-Pod policy to `AlwaysAllow`. Test a drain (§1).
5. Add startup, readiness and liveness probes based on measured startup time (§3).
6. Raise `terminationGracePeriodSeconds` and add a preStop hook. Run a load test with deletions during long requests (§4).
7. Set CPU and memory requests and limits. Verify Metrics Server and HPA status (§5–6).
8. Add zone and host spread constraints. Run a zone-loss drill (§2).

**Limits that still need validation (not guaranteed by the docs):**
- Load-balancer and endpoint propagation delay during termination (§4).
- The real worst-case startup time and request duration that the probe and grace-period numbers depend on.
- Whether the two surviving zones have capacity, and how the scheduler and node autoscaler behave when a zone is lost (§2).
- How fast and how completely the CNI applies NetworkPolicy, and how it handles ICMP (§7).
- Database failover and connection behaviour. The docs cover none of this.
- Interaction between HPA scale-down and the fixed PDB `minAvailable` (§1).