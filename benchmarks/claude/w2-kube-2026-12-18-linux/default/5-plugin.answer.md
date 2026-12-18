# Decision memo: production readiness of the six-replica API design (Kubernetes v1.32 docs)

**Verdict: not ready as proposed.** Four parts of the design conflict with the documentation: `maxUnavailable: 2` against `minAvailable: 5`, a fixed 30-second grace period for long requests, default-allow networking, and plain base64 Secrets stored in Git. Each claim below is labelled as a **Guarantee** (documented behaviour), a **Config** (a choice the team makes), a **Prereq** (something that must exist first) or **Not established** (the docs don't say). Paths are relative to `docs/`.

---

## 1. Does the PDB keep five replicas available?

- **Node failure: no.** Node failure is an involuntary disruption (`concepts/workloads/pods/disruptions.md:26-34`). **Guarantee:** "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:127-128`).
- **Node drain: yes, for evictions.** **Guarantee:** `kubectl drain` uses the Eviction API. A rejected eviction is retried until it succeeds or a timeout is reached (`disruptions.md:100-111`). An eviction is allowed only if at least `minAvailable` Pods remain afterwards (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:70-72`). With six replicas and `minAvailable: 5`, only one Pod can be evicted at a time. If one Pod is already down, for example after a node failure, the budget has no room left and drains stall. Setting the budget to the replica count blocks drains completely (`tasks/run-application/configure-pdb.md:157-161`). **Not established:** whether every admin tool or provider uses the Eviction API. The docs say they "should" (`disruptions.md:100-102`).
- **Rolling update: no.** **Guarantee:** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:130-133`). The bounds come from the Deployment itself: available replicas must stay between `replicas - maxUnavailable` and `replicas + maxSurge` (`concepts/workloads/controllers/deployment.md:327-332`, `:1185-1187`). With `maxUnavailable: 2`, availability can drop to four.
- **Recommendation (Config):** use `maxUnavailable: 0` with `maxSurge: 1` or `2`, so availability does not drop below six during a rollout. Terminating Pods still use resources until their grace period ends (`deployment.md:327-332`), so check that the cluster has room for the surge Pods. Consider the `AlwaysAllow` unhealthy-pod eviction policy so a broken Pod does not block drains (`disruptions.md:135-137`).

## 2. Spreading replicas across zones

- **Config:** set `topologyKey: topology.kubernetes.io/zone` and `maxSkew: 1`, aiming for two Pods per zone. A domain is a set of nodes sharing the same label value (`concepts/scheduling-eviction/topology-spread-constraints.md:116-122`).
- **`maxSkew` with `DoNotSchedule`:** limits the difference between a zone's count and the global minimum (`:82-93`). `DoNotSchedule` is the default and leaves a Pod unscheduled rather than break the limit. `ScheduleAnyway` schedules the Pod anyway while preferring placements that reduce skew (`:124-126`), and that preference is weighed together with other scoring factors (`:350-354`).
- **When a zone is unavailable:**
  - The scheduler learns which zones exist only from existing nodes. A zone with no nodes is not considered (`:613-623`).
  - `minDomains` (`DoNotSchedule` only) treats the global minimum as 0 when there are fewer eligible domains than required (`:95-116`). The result can be Pending Pods, which is the same mechanism shown at `:413-420`.
  - **Guarantee gap:** constraints are not re-enforced when Pods are removed, so scale-down can leave the spread unbalanced (`:607-611`).
- **Trade-off:** `DoNotSchedule` protects the spread but can leave replacements Pending during a zone outage. `ScheduleAnyway` restores capacity but may concentrate Pods in fewer zones.

## 3. Probes for slow startup

- **Startup probe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time, for example 30 × 10 = 300 seconds. If it never succeeds, the container is killed (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **When the other probes begin:** all other probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:476-500`).
- **When traffic stops:** a failed readiness check removes the Pod's IP from the Service's endpoints. Readiness defaults to `Failure` until the initial delay ends (`pod-lifecycle.md:476-500`).
- **When the container restarts:** a failed liveness check kills the container and applies the restart policy (`pod-lifecycle.md:476-500`).
- **Recommendation:** point readiness and liveness at the same cheap endpoint, with a higher `failureThreshold` for liveness, so the Pod is marked not-ready before it is killed (`probes.md:19-21`). Readiness and liveness are independent of each other (`probes.md:364-368`).

## 4. Termination order

- **Order of events:**
  1. The Pod is marked Terminating and the grace period starts (default 30 seconds).
  2. The `preStop` hook runs first, and its time counts against the grace period.
  3. If the hook is still running when time runs out, the Pod gets one 2-second extension.
  4. SIGTERM (or the image's STOPSIGNAL) is sent to each container, in arbitrary order.
  5. When the grace period expires, SIGKILL is sent to anything still running.
  
  Sources: `pod-lifecycle.md:571-604`, `:631-636`.
- **Endpoints:** at the same time, the control plane evaluates removing the Pod from EndpointSlices. Terminating endpoints get `ready=false`, so load balancers stop sending regular traffic. Draining can use the `serving` condition (`pod-lifecycle.md:606-626`; `concepts/services-networking/endpoint-slices.md:102-117`).
- **Is 30 seconds enough? Not guaranteed.** Any request longer than the grace period minus the `preStop` time is cut off by SIGKILL. If `preStop` needs longer, the docs say you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:596-601`). **Config:** set the grace period above the longest request time plus the `preStop` duration.

## 5. CPU, memory and HPA

- **Guarantee:** a CPU limit is enforced by throttling and is a hard cap. A memory limit is enforced reactively by OOM kills, only when the kernel detects memory pressure (`concepts/configuration/manage-resources-containers.md:32-61`).
- **Guarantee:** utilization targets are calculated as a percentage of the resource request. If any container in the Pod lacks the request, CPU utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **Prereq:** set CPU requests on every container, including sidecars, and make sure `metrics.k8s.io`, usually Metrics Server, is running (`hpa.md:114-118`).

## 6. HPA with missing metrics and not-ready Pods

- **Base calculation:** `ceil(current × ratio)`, with no action when the ratio is within the 0.1 tolerance. Terminating Pods are ignored and failed Pods are discarded (`hpa.md:131-160`).
- **Pods set aside:** Pods with missing metrics are set aside (`hpa.md:161-162`). Pods that are not yet ready, or whose last sample predates readiness, are also set aside when scaling on CPU (`:163-165`). These windows use 30-second and 5-minute defaults (`:167-178`).
- **Conservative recalculation:** missing metrics are assumed to be 100% of target when scaling down and 0% when scaling up. Not-ready Pods are assumed to be at 0% (`:183-191`).
- **Why the result differs from the raw ratio:** if the recalculated ratio reverses direction or falls within tolerance, nothing happens. The HPA status still reports the original average (`:193-202`).
- **Default stabilization:** scale-down waits 300 seconds, while scale-up acts immediately, adding at most 4 Pods or 100% per 15 seconds (`hpa.md:457-486`). Slow startup therefore damps the reaction during traffic surges.

## 7. Least-privilege networking

- **Guarantee:** a Pod is isolated for ingress or egress only when a policy that selects it lists that direction in `policyTypes`. Allowed connections are then the additive union of all applicable policies, and reply traffic is implicitly allowed (`concepts/services-networking/network-policies.md:53-77`). Policies never conflict.
- **Both ends:** a connection needs the source's egress and the destination's ingress to allow it (`:79-81`).
- **Config:** add default-deny for ingress and egress (`:236-242`). Then allow:
  - ingress from the load balancer or ingress Pods;
  - egress to the database port;
  - egress to cluster DNS.
  
  The DNS rule is my inference: under default-deny egress, name resolution is blocked unless explicitly allowed. The docs I found don't name DNS directly.
- **Prereq:** policies need a network plugin that implements them. Without one they have no effect (`:47-49`). Only TCP, UDP and SCTP are guaranteed (`:266-279`). With `ipBlock`, behaviour after source NAT varies by plugin and provider (`:192-199`).

## 8. Secrets

- **Base64 is not protection.** Base64 values are "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default, and anyone with API or etcd access can read them (`secret.md:35-37`). Committing them to Git exposes them the same way.
- **Pod creation matters:** anyone who can create a Pod, or even a Deployment, in the namespace can read any Secret there (`secret.md:37-40`).
- **Required steps:** enable encryption at rest, give least-privilege RBAC on Secrets, restrict Secret access to specific containers, and consider an external secret store (`secret.md:42-48`). Encryption at rest also protects etcd backups (`tasks/administer-cluster/securing-a-cluster.md:253-265`).
- **RBAC note:** the built-in `view` role deliberately excludes Secrets, and `edit` can run Pods as any ServiceAccount (`reference/access-authn-authz/rbac.md:667-686`). Grant Pod-creation rights as carefully as Secret-read rights.

## 9. Reclaim policy and StatefulSet volumes

- **Guarantee:** a dynamically provisioned PV gets its reclaim policy from the StorageClass, which defaults to `Delete`. To change it afterwards, the PV itself must be edited or patched (`concepts/storage/persistent-volumes.md:203-210`; `concepts/storage/storage-classes.md:128-135`).
- **Inference:** changing the StorageClass does not retroactively change existing PVs. The docs imply this (policy is set at creation) but do not state it outright.
- **`Delete`:** removes both the PV and the backing storage asset (`persistent-volumes.md:203-210`).
- **`Retain`:** keeps the PV in a "Released" state with its data. An admin must clean it up manually, and the PV is not reusable as-is (`:187-199`).
- **StatefulSet behaviour:**
  - By default, deleting or scaling down a StatefulSet does not delete its volumes (`concepts/workloads/controllers/statefulset.md:52-54`).
  - `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`, both default `Retain`) changes that, and applies only to deletion or scale-down, not to Pod replacement after a node failure (`statefulset.md:391-423`).
  - Deleting a PVC directly is a separate action that triggers the PV's reclaim policy (`persistent-volumes.md:180-184`).
- **Config:** use `Retain` for database storage.

## 10. Prioritized rollout and validation checklist

1. **Secrets:** remove them from Git and rotate them. Enable encryption at rest. Scope RBAC for both Secret reads and Pod creation (§8).
2. **Storage:** check the reclaim policy on existing database PVs and patch them to `Retain`. Set the StorageClass `reclaimPolicy` to `Retain` (§9).
3. **Rollout settings:** set `maxUnavailable: 0` and `maxSurge: 1–2`. Keep `minAvailable: 5` only if one-at-a-time drains are acceptable. Add `AlwaysAllow` (§1).
4. **Probes and termination:** add startup, readiness and liveness probes (§3). Add a `preStop` hook and set the grace period above the longest request time plus the `preStop` duration (§4).
5. **Resources:** set CPU requests on every container. Choose limits deliberately (§5).
6. **Zone spread:** use zone topology spread with `maxSkew: 1`. Choose `DoNotSchedule` or `ScheduleAnyway` explicitly (§2).
7. **Network policies:** confirm the network plugin supports NetworkPolicy, then apply default-deny plus explicit rules for the load balancer, database and DNS (§7).
8. **Rehearse failures in staging:** a drain, a rollout, a node kill and a zone loss, while watching available replica counts and HPA status.

**Limits these docs do not guarantee and that still need validation:**
- Actual request duration versus the grace period, and whether the app stops cleanly on SIGTERM (`pod-lifecycle.md:571-604`).
- Whether the network plugin enforces NetworkPolicy and how it treats DNS and source NAT (`network-policies.md:47-49`, `:192-199`).
- Whether node and cluster autoscalers and provider maintenance respect the PDB and know about zones (`disruptions.md:100-102`; `topology-spread-constraints.md:613-623`).
- Real startup time and Metrics Server availability (`hpa.md:114-118`).
- Behaviour of the database client during rolling restarts. The docs don't cover this.
- Whether the storage driver actually honours `Delete` and `Retain`.