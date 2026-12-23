I have all the evidence I need. Writing the memo now.

# Decision memo: six-replica API on Kubernetes v1.32

**Verdict: do not approve the design as proposed.** Four parts of it conflict with the documentation: the rollout setting clashes with the PDB, the networking is default-allow, the Secret handling is unsafe, and the storage reclaim default is risky. Citations are `path:lines` under `docs/`. Each point is labelled **Guarantee** (the docs promise it), **Config** (a setting the team chooses), **Prereq** (something that must already be in place) or **Not established** (the docs don't settle it).

## 1. PDB `minAvailable: 5`

- **Node failure.** **Guarantee:** a PDB does not prevent involuntary disruptions, although they do count against the budget (`concepts/workloads/pods/disruptions.md:130-131`). Hardware loss, VM deletion and kernel panic are involuntary (`disruptions.md:29-34`). If a node holding two Pods fails, you drop to four.
- **Node drain.** **Guarantee:** only tools that call the Eviction API respect the PDB. `kubectl drain` retries rejected evictions until it succeeds or times out (`disruptions.md:107-117`). With six replicas and a minimum of five, one Pod can be evicted at a time (`disruptions.md:118-121`). The drain blocks if the replacement Pod can't be scheduled (`disruptions.md:201-222`). Evicted Pods honour `terminationGracePeriodSeconds` (`disruptions.md:143-145`).
- **Rolling update.** **Guarantee:** a Deployment is not limited by PDBs during a rolling update (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability can fall to four, below the PDB.
- **Recommendation (Config):** `maxUnavailable: 0`, `maxSurge: 1`. That combination is valid because the two fields may not both be 0 (`concepts/workloads/controllers/deployment.md:1191-1194,1205-1208`). Availability during a rollout then never falls below the desired count (`deployment.md:1196-1199`). Also add the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:138-141`). Keep spare capacity so the surge Pod can be scheduled.

## 2. Zone spreading

- **Config:** `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`.
  - `topologyKey` groups nodes that share the same label value into one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:119-124`).
  - Under `DoNotSchedule`, `maxSkew` is the largest allowed difference from the global minimum (`:82-91`).
- **`DoNotSchedule` vs `ScheduleAnyway`:**
  - `DoNotSchedule` is the default and leaves a Pod unscheduled if placing it would break the constraint (`:126-128`).
  - `ScheduleAnyway` still schedules the Pod and only prefers nodes that reduce skew (`:92-93,128`).
  - `minDomains` works only with `DoNotSchedule`. Below that many domains, the global minimum is treated as 0 (`:95-117`).
- **If a zone goes down:**
  - The scheduler learns about zones only from existing nodes. A zone with no nodes is not counted (`:614-620`).
  - The constraints are not re-enforced when Pods are removed (`:607-608`).
  - **Not established:** whether replacement Pods fit in the two remaining zones. With `DoNotSchedule` plus `minDomains: 3`, they may stay Pending. With `ScheduleAnyway`, they land unevenly. Pick one deliberately.

## 3. Probes for slow startup

- **Config:**
  - Add a `startupProbe` where `failureThreshold × periodSeconds` covers the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-318`). The docs' example is 30 × 10 s = 300 s (`:322-344`).
  - Liveness takes over only after the startup probe succeeds once. If it never succeeds, the container is killed and handled by `restartPolicy` (`:344-347`).
  - Use a separate readiness probe.
- **When traffic stops:** when the readiness probe fails, the Pod is removed from Service endpoints but keeps running (`reference/kubernetes-api/workload-resources/pod-v1.md:1022-1024`, `probes.md:419-422`).
- **When a container restarts:** after `failureThreshold` consecutive liveness or startup failures (default 3) (`probes.md:412-418`).
- Give liveness a higher `failureThreshold` than readiness, so the Pod shows as not-ready before it is killed (`probes.md:19-21`).

## 4. Termination

- **Order:**
  1. The Pod is marked Terminating.
  2. `preStop` runs, and it counts against the grace period. The default grace period is 30 s, with a one-off 2 s extension if needed (`concepts/workloads/pods/pod-lifecycle.md:584-600`).
  3. TERM is sent to process 1 in each container, in no fixed order (`:602-610`).
  4. When the period expires, SIGKILL is sent (`:636-640`).
- **Endpoints:** at the same time, the endpoint stays in the EndpointSlice with `ready: false` and `terminating` set. Draining clients can check `serving` (`pod-lifecycle.md:612-634`, `concepts/services-networking/endpoint-slices.md:100-124`).
- **Is 30 s enough? No guarantee.** If `preStop` needs more time, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:597-600`). Size it from the measured duration of your longest requests.

## 5. Resources

- **CPU limits:** enforced by throttling, a hard cap (`concepts/configuration/manage-resources-containers.md:43-46`). The demo shows throttling down to the limit (`tasks/configure-pod-container/assign-cpu-resource.md:110-122`).
- **Memory limits:** enforced reactively by OOM kills, only under memory pressure (`manage-resources-containers.md:48-53`). An OOMKilled container restarts (`assign-memory-resource.md:153-191`). Without a memory limit a container can use all node memory and is more likely to be OOM-killed (`assign-memory-resource.md:304-309`).
- **HPA:** if any container in the Pod lacks a CPU request, utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-101`). **Prereq:** set CPU requests on every container, sidecars included.

## 6. HPA behaviour

- **What's set aside:**
  - Pods being deleted are ignored, failed Pods are discarded, and Pods with missing metrics are set aside (`horizontal-pod-autoscale.md:153-161`).
  - For CPU, Pods not yet ready are also set aside (initial-readiness delay 30 s, CPU-initialization period 5 min) (`:163-180`).
- **How the result is dampened:**
  - Missing metrics count as 100% for a scale-down and 0% for a scale-up (`:185-187`).
  - Not-ready Pods count as 0% on a scale-up (`:188-191`).
  - If the recomputed ratio reverses direction or falls within the tolerance, nothing happens (`:193-197`).
  - The status still reports the raw value (`:199-202`).
- **Downscale stabilization:** 300 s by default. The highest recommendation in that window wins (`:213-219`, `:461-482`). A slow-starting app makes scale-ups lag.

## 7. Least-privilege networking

- **Prereq:** you need a CNI plugin that implements NetworkPolicy. Without one, the policies have no effect (`concepts/services-networking/network-policies.md:46-50`).
- **Isolation:** Pods are non-isolated in both directions by default. A policy that selects a Pod and lists `Ingress` or `Egress` in `policyTypes` isolates it in that direction (`:59-72`).
- **Additive:** policies are additive, so the result is the union of what they allow (`:73-77`).
- **Both ends:** the source's egress policy and the destination's ingress policy must both allow a connection (`:79-81`).
- **Plan:**
  1. Apply default-deny ingress and egress to the namespace (`:254-262`).
  2. Allow ingress to the API from the Service's clients.
  3. Allow egress from the API to the database, and ingress at the database from the API.
  4. Allow DNS egress. The DNS Service listens on 53/UDP and 53/TCP (`tutorials/services/connect-applications-service.md:221-232`).
- **Not established:** I found no ready-made DNS-allow policy in the docs; that rule is my inference. Traffic from a Pod's own node is always allowed (`network-policies.md:36-37,70`). Deny is guaranteed only for TCP, UDP and SCTP (`:266-275`).

## 8. Secrets

- **base64 is not protection.** It is "obscured but not secret" (`concepts/configuration/secret.md:305-307`).
- By default, Secrets are stored unencrypted in etcd. Anyone who can create a Pod or Deployment in a namespace can read every Secret in it (`secret.md:35-41`).
- **Required (Config/Prereq):**
  - Turn on encryption at rest and RBAC least privilege (`secret.md:44-48`).
  - Existing data stays unencrypted until it is rewritten (`tasks/administer-cluster/encrypt-data.md:139-143`).
  - Restrict who can create workloads.
  - Take Secrets out of Git.

## 9. Storage reclaim

- **Guarantee:**
  - Dynamically provisioned PVs inherit the StorageClass's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-132`, `persistent-volumes.md:201-208`).
  - Existing PVs "must be edited or patched after" they are created (`persistent-volumes.md:206-210`).
- **Inference:** changing the StorageClass does not change PVs that already exist. Patch each PV yourself.
- **`Retain` vs `Delete`:**
  - With `Retain`, deleting the PVC leaves the PV "Released", and cleanup is manual (`persistent-volumes.md:186-199`).
  - With `Delete`, both the PV and the backing storage are removed (`:201-205`).
- **PVC vs StatefulSet deletion:**
  - Deleting or scaling down a StatefulSet does not delete its volumes (`concepts/workloads/controllers/statefulset.md:52-54`). Its `persistentVolumeClaimRetentionPolicy` defaults to `Retain` (`statefulset.md:406-425`).
  - Deleting the PVC itself can delete the data, depending on the reclaim policy (`tutorials/stateful-application/cassandra.md:239-247`).
- Use `Retain` for the database.

## 10. Prioritized checklist

1. Install a CNI plugin that enforces NetworkPolicy. Apply default-deny plus the allow rules from section 7, then test DNS and the database path from both ends.
2. Turn on encryption at rest and rewrite existing Secrets. Remove Secrets from Git and audit RBAC for Secret access and for creating Pods or Deployments.
3. Set `reclaimPolicy: Retain` and patch existing PVs. Confirm which retention policy the StatefulSet uses.
4. Set `maxUnavailable: 0`, `maxSurge: 1`, keep spare node capacity, and add the PDB with `AlwaysAllow`. Rehearse a drain.
5. Add the zone spread constraint, choose between `DoNotSchedule` and `ScheduleAnyway`, and simulate losing a zone.
6. Add startup, readiness and liveness probes, then measure.
7. Set CPU and memory requests and limits on every container. Check the HPA's status.
8. Add `preStop` and set the grace period above the longest request time.

**Still needs validation, not guaranteed by the docs:**
- The worst-case startup time that the startup probe budget must cover.
- How long the longest request and the drain take, which sets the grace period. Eviction still ends in SIGKILL.
- Whether two zones have capacity for all six replicas, plus a surge Pod.
- Whether the CNI plugin actually enforces policy, including for non-TCP/UDP/SCTP traffic.
- Whether the database tolerates connection churn.
- Whether node failures will push availability below five, which no PDB can prevent.