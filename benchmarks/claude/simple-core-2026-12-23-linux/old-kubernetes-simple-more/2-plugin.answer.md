I have the evidence I need and am writing the memo now.

# Decision memo: six-replica API on Kubernetes v1.32

**Decision:** Do not approve the design as proposed. Four parts conflict with what the docs guarantee:
- `maxUnavailable: 2` together with `minAvailable: 5`
- default-allow networking
- base64-only Secrets in Git
- the default `Delete` reclaim policy for storage that holds stateful data

The design can be approved once the changes below are made. Every path is relative to `docs/`.

## 1. What the PDB guarantees

- **Node failure.** A node failure is an involuntary disruption. "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:131-132`). Five replicas are **not guaranteed**.
- **Node drain.** `kubectl drain` uses the Eviction API. Evictions can be "temporarily rejected", and the tool keeps retrying until a timeout is reached (`disruptions.md:107-117`). The intended pod count comes from `.spec.replicas` (`disruptions.md:119-129`). With 6 replicas and `minAvailable: 5`, only one voluntary eviction can happen at a time. This guarantee holds only for tools that call the Eviction API. A PDB that allows zero evictions makes a drain never complete (`tasks/run-application/configure-pdb.md:157-162`). The docs also recommend the `AlwaysAllow` unhealthy-pod eviction policy (`disruptions.md:139-141`).
- **Rolling update.** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:134-137`). `maxUnavailable: 2` therefore allows availability to drop to 4 of 6 (`concepts/workloads/controllers/deployment.md:1191-1200`).
- **Recommended rollout:** `maxUnavailable: 0`, `maxSurge: 1`. This is valid because only one of the two may be 0 (`deployment.md:1194`, `deployment.md:1205-1206`). Plan spare capacity so that pods evicted or surged can be scheduled right away (`tutorials/stateful-application/zookeeper.md:1153`).

## 2. Spreading replicas across zones

Use one `topologySpreadConstraint` with these settings:
- `topologyKey: topology.kubernetes.io/zone`. Nodes that share a label value form a single domain (`concepts/scheduling-eviction/topology-spread-constraints.md:116-121`).
- `maxSkew: 1`.
- A `labelSelector` that matches the API pods.

How the two `whenUnsatisfiable` modes behave:
- With `DoNotSchedule`, `maxSkew` caps the difference between the pod count in a zone and the global minimum (`:86-92`). It is the default and leaves a pod unscheduled rather than break the rule (`:124-126`).
- `ScheduleAnyway` only gives preference to placements that reduce skew (`:93-94`).
- With no constraints configured, the built-in default is zone `maxSkew: 5` with `ScheduleAnyway` (`:532-547`). That is too loose for this design.

**When a zone is unavailable:** losing a zone removes two pods, leaving four. That is involuntary and goes below the PDB (§1). The docs list several limits:
- Constraints are not guaranteed to stay satisfied after pods are removed (`:605-608`).
- The scheduler only knows about zones that currently have nodes (`:614-620`).

How replacement pods behave under `DoNotSchedule` during a zone outage is **not established**. It depends on which domains count as eligible and on `minDomains` (`:95-115`). Validate it with a test. My recommendation is `DoNotSchedule` with headroom in each zone, and you should rehearse a zone loss.

## 3. Probes for slow startup

- **startupProbe.** Set `failureThreshold × periodSeconds` to cover the worst-case startup time. The docs' example uses 30×10s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:322-340`). Liveness and readiness probes "do not start until it succeeds" (`:31-35`). Their `initialDelaySeconds` timers also start only after that success (`:398-402`). If the startup probe fails, the container is killed (`concepts/workloads/pods/pod-lifecycle.md:492-497`).
- **readinessProbe.** Traffic stops when it fails: the Pod's IP is removed from all matching Service endpoints. The default before the initial delay is `Failure` (`pod-lifecycle.md:485-490`).
- **livenessProbe.** The container restarts when it fails, according to the restart policy (`pod-lifecycle.md:479-483`).

The checks should be cheap, and liveness should not depend on the database. That second point is an inference, not a documented rule.

## 4. Termination order

1. The Pod is marked Terminating, and the grace-period clock starts when the deletion is recorded (`pod-lifecycle.md:579-587`).
2. `preStop` runs first. It counts against the grace period, which defaults to 30s. If the hook is still running when the period expires, the kubelet adds a one-off 2s extension (`:589-600`).
3. SIGTERM is then sent to the containers in arbitrary order (`:602-609`).
4. At the same time, the control plane removes the Pod from service. Its endpoints remain in EndpointSlices marked `terminating`, with `ready=false`. A `serving` condition is available for draining (`:611-632`; `concepts/services-networking/endpoint-slices.md:119-124`).
5. When the grace period expires, SIGKILL is sent (`:636-640`).

**Is 30 seconds enough?** No, nothing guarantees it. Requests that outlast `preStop` plus shutdown time are killed. Set `terminationGracePeriodSeconds` to at least the longest request plus the `preStop` time (`:597-600`). The real request-duration limit must come from measuring the application.

## 5. Resources

- **CPU limits** throttle usage (`tasks/configure-pod-container/assign-cpu-resource.md:110-122`) and "can have unintended effects on auto-scaling" (`concepts/security/security-checklist.md:142-148`).
- **Memory limits:** a container that keeps going over its limit is terminated and then restarted (`tasks/configure-pod-container/assign-memory-resource.md:130-136`).
- **No memory limit** means the container can trigger the node's OOM killer (`:304-309`). A memory limit higher than the request can expose the node to OOM issues (`security-checklist.md:150-152`).
- **Missing CPU requests:** HPA utilization is a percentage of the request (`tasks/run-application/horizontal-pod-autoscale.md:89-95`). If any container lacks a CPU request, utilization is undefined and the HPA takes no action on that metric (`:99-101`).

**Configuration:** set CPU and memory requests on every container, including sidecars. Set memory limit equal to request. Treat CPU limits as an explicit choice you test.

## 6. HPA behaviour

- **Ignored pods:** Pods being deleted are ignored, and failed Pods are discarded (`horizontal-pod-autoscale.md:155-158`).
- **Missing metrics:** these Pods are set aside. They are then assumed to use 100% of the target on a scale-down and 0% on a scale-up (`:160-161`, `:183-186`).
- **Not-yet-ready Pods:** when scaling on CPU, they are set aside and assumed to use 0% on a scale-up (`:163-165`, `:188-191`). The readiness window (30s) and the CPU initialization period (5 min) are controller flags (`:167-179`).
- **Why scaling differs from the raw ratio:** if the recalculated ratio reverses direction or falls within tolerance, nothing happens, while the status still reports the original average (`:193-202`).
- **Downscale stabilization:** the default window is 300s, and the HPA uses the highest recommendation within it (`:213-218`, `:461-482`).

Slow startup combined with a 0% assumption means scale-ups are deliberately dampened. Set `minReplicas` high enough to absorb load spikes.

## 7. Networking with least privilege

- **Isolation:** Pods are non-isolated by default. A Pod becomes isolated for a direction once any policy selects it with that `policyType`. Reply traffic is then implicitly allowed (`concepts/services-networking/network-policies.md:55-72`).
- **Additive policies:** policies only add allowed connections; they never conflict.
- **Both ends:** a connection needs the source's egress and the destination's ingress to allow it (`:73-81`).
- **Plan:**
  1. Default-deny ingress and egress (`:234-242`).
  2. Allow ingress to the API from the ingress or client pods.
  3. Allow API egress to the database port, and DB ingress from the API.
  4. Allow egress to cluster DNS. The DNS Service listens on `53/UDP` and `53/TCP` (`tutorials/services/connect-applications-service.md:221-232`).

  The docs I retrieved give no DNS-specific policy recipe, so test step 4.
- **Prerequisite:** "Creating a NetworkPolicy resource without a controller that implements it will have no effect" (`:45-49`). Only TCP, UDP and SCTP are guaranteed to be covered (`:275-279`), and `endPort` needs CNI support (`:301-307`).

## 8. Secrets

base64 is not protection. Secrets are stored unencrypted in etcd by default, and anyone who can create a Pod or Deployment in a namespace can read every Secret in it (`concepts/configuration/secret.md:35-40`). Encoded values are "obscured but not secret" (`:305-307`). Committing them to Git publishes them.

Required steps (`secret.md:42-48`):
- Turn on encryption at rest. Existing Secrets stay unencrypted until they are rewritten, and `identity` should be removed once that is done (`tasks/administer-cluster/encrypt-data.md:139-143`; `tasks/administer-cluster/kms-provider.md:334-335`).
- Prefer KMS (`encrypt-data.md:359-362`).
- Use least-privilege RBAC: `get`, `list` and `watch` all reveal the contents (`concepts/security/rbac-good-practices.md:93-98`; `reference/access-authn-authz/authorization.md:93-97`).
- Restrict who can create workloads, because that implicitly grants access to Secrets and to service accounts (`rbac-good-practices.md:100-108`).

## 9. Storage reclaim policy

A StorageClass's `reclaimPolicy` applies when a PV is dynamically provisioned, and it defaults to `Delete` (`concepts/storage/storage-classes.md:126-132`; `storage-classes.md:34-36`). Existing PVs that were already provisioned "must be edited or patched" (`concepts/storage/persistent-volumes.md:205-210`). The docs do not explicitly state "changing the class leaves existing PVs alone"; that conclusion is an inference from these passages.

| Policy | What happens when the PVC is deleted |
|---|---|
| `Retain` | The PV becomes Released and must be reclaimed by hand. The storage asset survives even after the PV is deleted (`persistent-volumes.md:185-199`). |
| `Delete` | Both the PV and the external asset are removed (`:201-205`). |

**StatefulSets:** deleting or scaling down a StatefulSet does not delete its volumes. Deleting the PVCs might, depending on the reclaim policy (`tutorials/stateful-application/cassandra.md:239-247`). `persistentVolumeClaimRetentionPolicy` defaults to `Retain` and applies only when the StatefulSet is deleted or scaled down, not when a node fails (`concepts/workloads/controllers/statefulset.md:400-424`).

**Configuration:** use `Retain` for database volumes and patch any existing PVs.

## 10. Prioritized checklist

1. Set CPU and memory requests on all containers, and memory limit equal to request (§5).
2. Add the startup, readiness and liveness probes; measure P99 startup time (§3).
3. Set `terminationGracePeriodSeconds` to at least the longest request plus `preStop`, add a `preStop` drain, and validate with in-flight load (§4).
4. Set `maxUnavailable: 0` and `maxSurge: 1`, keep `minAvailable: 5`, and confirm surge capacity exists (§1).
5. Add zone spread with `maxSkew: 1` and `DoNotSchedule`, then rehearse a zone loss (§2).
6. Tune HPA `minReplicas` and behaviour, and load-test the scale-up delay (§6).
7. Confirm the CNI enforces NetworkPolicy, apply default-deny plus allows, and test DNS and the database path (§7).
8. Turn on encryption at rest, rewrite existing Secrets, remove Secrets from Git, and audit RBAC (§8).
9. Set `Retain` on database volumes, patch existing PVs, and test a restore (§9).
10. Drain-test one node with the Eviction API.

**Limits the docs do not guarantee; validate them yourselves:**
- Long requests finishing within the grace period, and clients/load balancers honouring the terminating/`serving` endpoint state.
- Scheduler and node-autoscaler behaviour during a zone outage, and keeping five replicas through any involuntary failure.
- Whether the CNI enforces policies, including DNS, `endPort` and non-TCP/UDP/SCTP traffic.
- Database failover and data durability; storage-backend `Delete`/`Retain` semantics.
- Real CPU throttling and its effect on HPA signals.