# Decision memo: production readiness of the API Deployment (Kubernetes v1.32 docs)

**Verdict: not ready as proposed.** The design has four problems. The PDB and rollout settings contradict each other. Shutdown is not sized for long requests. Secrets are not protected. Storage uses the default `Delete` reclaim policy. Each fix below is labelled **[G]** for a documented guarantee, **[C]** for a configuration choice, **[P]** for a prerequisite, or **[N]** for something the docs do not establish. Paths are relative to `docs/`.

## 1. PDB minAvailable: 5

- **Node failure [G]: no protection.** Hardware loss, a VM deletion and a network partition are involuntary disruptions (`concepts/workloads/pods/disruptions.md:21-34`). PDBs cannot prevent these, although they count against the budget (`:130-131`). Losing one zone (two Pods) leaves 4 available.
- **Node drain [G], with a caveat.** `kubectl drain` uses the Eviction API and retries rejected evictions (`:107-116`). With 6 intended replicas and 5 required, the Eviction API allows one disruption at a time (`:118-121`). Deleting Pods or Deployments directly bypasses the PDB (`:62-64`). The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy so a drain is not blocked by misbehaving Pods (`:138-141`).
- **Rolling update [G]: not limited by the PDB.** Rollout Pods count against the budget, but the Deployment is not limited by it (`:133-136`). With `maxUnavailable: 2`, availability can fall to 4 (`concepts/workloads/controllers/deployment.md:1191-1199`). Those Pods use up the budget, so a drain running at the same time stalls.
- **Recommendation [C]:** use `maxUnavailable: 0` and `maxSurge: 1`. This is allowed because only one of the two may be 0 (`:1194`, `:1205`). Set `minReadySeconds` and a `progressDeadlineSeconds` longer than it (`:1321-1325`) that covers the slow startup.

## 2. Zone spreading

- **Settings [C]:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, and a `labelSelector` that matches the Pod template labels (`concepts/scheduling-eviction/topology-spread-constraints.md:82-93, 117-120, 492-499`).
- **DoNotSchedule versus ScheduleAnyway:** `DoNotSchedule`, the default, refuses any placement that would break the skew. `ScheduleAnyway` still schedules the Pod and only prefers placements that reduce skew (`:124-126`). An unsatisfiable hard constraint leaves the Pod `Pending` (`:416-419`).
- **Zone unavailable:** with `DoNotSchedule`, replacement Pods may stay Pending. Exactly how a failed zone's nodes count toward the skew is not spelled out **[N]**; test it.
- **Rebalancing [G]:** nothing rebalances Pods afterwards. Removing Pods can leave the spread uneven (`:607-611`). Nodes without the topology label are skipped (`:480-490`).
- **Recommendation:** for the zone constraint, use `ScheduleAnyway`, as in the docs' example (`:527-529`). Availability during a zone outage matters more here than strict balance.

## 3. Probes for slow startup

- **startupProbe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time. If the probe never succeeds, the container is killed (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **When the other probes begin [G]:** liveness and readiness delays start only after the startup probe has succeeded (`:398-402`). Readiness probes then run for the container's whole life (`:360-362`).
- **When traffic stops [G]:** a failed readiness probe sets `Ready=false` and removes the Pod from Service load balancers. The container is not restarted (`:23-26, :419-422`).
- **When a container restarts [G]:** after `failureThreshold` consecutive startup or liveness failures (`:412-418`). Give liveness a higher `failureThreshold` than readiness, so the Pod stops getting traffic before it is killed (`:14-21`).
- **[N]:** whether readiness should check the database is an application decision the docs do not settle.

## 4. Termination order

1. **Clock starts [G]:** the API records a deadline when deletion is requested (`concepts/workloads/pods/pod-lifecycle.md:567-570, 584-589`).
2. **preStop [G]:** the hook runs first, inside the grace period. If it is still running when the period expires, it gets one extra 2 s (`:591-601`).
3. **SIGTERM [G]:** sent to process 1 of each container, in arbitrary order (`:603-610`). The image's STOPSIGNAL may replace TERM (`:572`).
4. **Endpoints [G]:** at the same time, the terminating endpoints are marked `ready=false` but stay in EndpointSlices, with a separate `serving` condition (`:612-631`).
5. **SIGKILL [G]:** sent when the grace period expires (`:637-644`).

**Is 30 s enough? Not guaranteed.** 30 s is only the default (`:129, :594`). The preStop hook and the request drain share the same clock. Set `terminationGracePeriodSeconds` to at least the preStop duration plus the longest request time. Whether the application finishes its requests in that time is **[N]**.

## 5. Resources

- **Requests [G]:** the scheduler places Pods by the sum of requests (`concepts/configuration/manage-resources-containers.md:230-235`).
- **CPU limit [G]:** enforced by throttling, a hard ceiling (`:43-46, :252-254`).
- **Memory limit [G]:** enforced reactively by an OOM kill, which shows as `OOMKilled` (`:48-53, :261-262, :922-926`). Without a memory limit there is no upper bound (`:295-296`).
- **Limit without a request [G]:** Kubernetes copies the limit as the request (`:64-65`).
- **Missing CPU request and HPA [G]:** if any container in the Pod lacks a CPU request, utilization is undefined and HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`).
- **Recommendation [C]:** set a CPU request on every container and size the memory limit.
- **[N]:** a CPU limit may make the slow startup slower. That is an inference to measure, not a documented effect.

## 6. HPA behaviour

- **Formula [G]:** `ceil(current × ratio)`, with a 0.1 tolerance (`horizontal-pod-autoscale.md:135-147`).
- **Pods left out [G]:** Pods with a deletion timestamp are ignored and failed Pods are discarded (`:153-158`).
- **Missing metrics [G]:** those Pods are set aside, then assumed at 100% of target on scale-down and 0% on scale-up (`:160-161, :183-186`).
- **Not-yet-ready Pods [G]:** on CPU they are set aside, then assumed at 0% if the result would be a scale-up (`:163-165, :188-191`). Readiness timing uses `initial-readiness-delay` (30 s) and `cpu-initialization-period` (5 min) (`:167-178`).
- **Why scaling differs from the raw ratio [G]:** if these adjustments reverse the direction, or land within tolerance, nothing happens. The status still reports the unadjusted value (`:193-202`).
- **Downscale stabilization [G]:** scale-down uses the highest recommendation from the last 5 min. Scale-up has no stabilization window (`:213-218, :480-484`).
- **Prerequisite [P]:** a separately installed metrics API, usually Metrics Server (`:113-116`).

## 7. Least-privilege networking

- **Isolation [G]:** a Pod is isolated for ingress or egress only when some policy that selects it lists that type in `policyTypes`. After that, only connections that some policy allows get through. Reply traffic is allowed implicitly (`concepts/services-networking/network-policies.md:51-73`).
- **Additive and two-ended [G]:** policies combine as a union, so order does not matter. A connection needs both the source's egress and the destination's ingress to allow it (`:75-81`).
- **Plan [C]:** start with default-deny for ingress and egress (`:219, :239, :259`). Then allow ingress from the clients/ingress layer, and egress to the database port.
- **DNS [N]:** the documents searched do not give a DNS rule. Under egress isolation, DNS is blocked unless you allow it explicitly. That follows from `:62-64`; test it.
- **CNI [P]:** without a plugin that enforces NetworkPolicy, the objects have no effect (`:16, :45-49`).
- **Timing [N]:** there is no API signal for when a policy is enforced. Pods may start unprotected or without connectivity (`:362-383`).
- **Node traffic [G]:** traffic from the Pod's own node is always allowed under ingress isolation (`:70-71`).

## 8. Secrets

- **Base64 is not protection [G]:** it is "obscured but not secret" (`concepts/configuration/secret.md:306`). Committing it to Git is committing the plaintext.
- **Storage [G]:** etcd stores Secrets unencrypted by default (`:36-37`).
- **Encryption at rest [P]:** the first provider in the list encrypts new writes. The `identity` provider gives no confidentiality (`tasks/administer-cluster/encrypt-data.md:64-66, :147-151`). Existing Secrets must be rewritten to be encrypted (`:592-604`).
- **RBAC [C]:** `list` and `watch` reveal Secret contents just as `get` does (`concepts/security/rbac-good-practices.md:93-97`).
- **Pod creation [G]:** anyone allowed to create Pods or Deployments in a namespace can read every Secret there (`secret.md:38-40`). They also get the API access of any ServiceAccount in that namespace (`rbac-good-practices.md:100-108`).
- **Also:** restrict Secret access to the containers that need it, and consider an external secret store (`secret.md:42-48`).

## 9. Storage reclaim policy

- **Existing PVs [G]:** a dynamically provisioned PV takes its policy from the StorageClass when it is created. The default is `Delete` (`concepts/storage/storage-classes.md:128-135`). Otherwise, existing PVs "must be edited or patched" (`concepts/storage/persistent-volumes.md:205-210`).
- **Can the StorageClass field itself be changed? [N]** The docs do not say.
- **Delete [G]:** deleting the PVC removes both the PV and the backing storage (`:203-205`).
- **Retain [G]:** the PV becomes Released, and cleanup is manual (`:185-199`).
- **StatefulSets [G]:** deleting or scaling down a StatefulSet does not delete its volumes (`concepts/workloads/controllers/statefulset.md:52-54`). The optional `persistentVolumeClaimRetentionPolicy` (`whenDeleted`, `whenScaled`) controls PVC deletion and defaults to `Retain` (`:391-414`).
- **Recommendation:** for database volumes, patch the existing PVs to `Retain` and use a `Retain` class for new ones.

## 10. Prioritized rollout and validation checklist

1. Turn on Secret encryption at rest, then rewrite the existing Secrets. Remove Secrets from Git. Narrow `get`, `list` and `watch` on Secrets, and the right to create Pods.
2. Set the database PVs to `Retain`, then check the retention policy of any StatefulSet involved.
3. Change the rollout to `maxUnavailable: 0` and `maxSurge: 1`, with `progressDeadlineSeconds`. Keep `minAvailable: 5` only if a drain stalling at 5 is acceptable. Set the PDB's unhealthy-Pod eviction policy to `AlwaysAllow`.
4. Add the startup, readiness and liveness probes. Raise `terminationGracePeriodSeconds` and add a preStop hook.
5. Set CPU requests on all containers and memory limits. Confirm the metrics API, then set up HPA.
6. Add the zone spread constraint and test a zone outage.
7. Confirm the CNI enforces NetworkPolicy. Then apply default-deny plus allow rules, including DNS, and test from both ends.

**Limits that still need validation (not guaranteed by these docs):**

- **Request drain time:** whether the application finishes long requests within the grace period, and whether its load balancer honours `serving`.
- **Capacity after a zone loss:** whether 4 Pods can carry the load, and how quickly the replacements are scheduled.
- **NetworkPolicy:** whether the CNI enforces it, how fast, and whether DNS works under egress deny.
- **Storage backend:** whether the volume plugin's `Delete` and `Retain` behave as documented.
- **Platform-initiated disruptions:** whether the provider or a node autoscaler causes voluntary disruptions, and whether that automation respects PDBs (`disruptions.md:81-85`).