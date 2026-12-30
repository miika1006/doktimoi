# Decision memo: production readiness of the API design

**Decision: do not approve as proposed.** Before launch, change the rollout settings, zone spread, probes, shutdown budget, network policy, Secret handling and storage policy.

Citations are relative to `/tmp/document-task-nY3jTY/docs`. "Inference" marks my reasoning; "Recommend" marks a configuration choice.

## 1. PDB versus three kinds of disruption

No, `minAvailable: 5` does not guarantee five available replicas.

- **Node failure:** not protected. PDBs cannot prevent involuntary disruptions, though these count against the budget (`concepts/workloads/pods/disruptions.md:130-131`). A failure can push availability below the minimum (`tasks/run-application/configure-pdb.md:148-155`).
- **Node drain:** protected when the tool uses the Eviction API. `kubectl drain` retries rejected evictions until they succeed or a configurable timeout is reached (`concepts/workloads/pods/disruptions.md:107-116`). With six healthy replicas, one eviction is allowed at a time.
- **Rolling update:** not limited by the PDB, although unavailable Pods count against it (`concepts/workloads/pods/disruptions.md:133-136`). `maxUnavailable: 2` therefore permits four available.

**Recommend:** `maxUnavailable: 0`, `maxSurge: 1`. This is valid because only one of the two may be zero (`concepts/workloads/controllers/deployment.md:1191-1209`). Prerequisite: spare capacity, since terminating Pods can push usage beyond `replicas + maxSurge` (`concepts/workloads/controllers/deployment.md:327-332`). Set `minReadySeconds` so new Pods must stay ready before counting as available (`concepts/workloads/controllers/deployment.md:1325-1328`).

Keep the HPA minimum at six or more. If replicas equal `minAvailable`, drains cannot complete (`tasks/run-application/configure-pdb.md:157-161`).

## 2. Zone spreading

- `topologyKey` names the node label that defines a domain. Use `topology.kubernetes.io/zone`.
- Under `DoNotSchedule`, `maxSkew` is the maximum permitted difference between the target domain's matching Pods and the global minimum.
- `DoNotSchedule` leaves violating Pods unscheduled. `ScheduleAnyway` only prioritizes lower skew.

Sources: `concepts/scheduling-eviction/topology-spread-constraints.md:82-125,205-211`.

**Recommend:** `maxSkew: 1`, targeting 2/2/2.

**Zone loss:** 2/2/2 leaves four replicas, already below five (inference). Replacement is not immediate: by default, Pods stay bound to unreachable nodes for five minutes (`concepts/scheduling-eviction/taint-and-toleration.md:274-282`). If the failed zone still counts as an eligible domain with zero Pods, `DoNotSchedule` can block replacements in the healthy zones (inference). `ScheduleAnyway` avoids that block but permits imbalance.

I recommend `ScheduleAnyway` if recovery matters more than strict balance. To keep five replicas through a zone loss, run at least nine at 3/3/3, leaving six (inference).

Constraints are not maintained after Pods are removed, and the scheduler only knows zones that have existing nodes (`concepts/scheduling-eviction/topology-spread-constraints.md:608-624`).

## 3. Probes for slow startup

- **Startup:** set `failureThreshold × periodSeconds` above worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-318`). Liveness and readiness probes do not start until it succeeds (same file, `:31-35`).
- **Readiness:** failure removes the Pod from Service endpoints (`concepts/workloads/pods/pod-lifecycle.md:485-490`). The container keeps running (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:418-421`).
- **Liveness:** reaching `failureThreshold` restarts the container, as it does for startup probes (same file, `:411-417`).

**Recommend:** check required back-end services in readiness, not liveness (`concepts/workloads/pods/pod-lifecycle.md:524-528`). Poor liveness probes can cause cascading failures under load (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:43-48`). The right thresholds require measured startup times.

## 4. Termination

1. Deletion sets the grace deadline. The countdown begins **before** `preStop` runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1008`).
2. `preStop` runs, then TERM is sent to process 1 in each container. A hook still running at expiry gets a one-off two-second extension (`concepts/workloads/pods/pod-lifecycle.md:591-604`).
3. In parallel, endpoints are marked terminating with `ready: false`, so load balancers will not use them for regular traffic. They are not removed immediately; `serving` exposes actual readiness for draining (`concepts/workloads/pods/pod-lifecycle.md:612-632`).
4. At expiry, remaining processes receive SIGKILL (`concepts/workloads/pods/pod-lifecycle.md:636-640`).

**Thirty seconds is not a guarantee that requests finish.** It is the default limit, shared with `preStop`. Set it above hook time plus the longest supported request plus margin, and have the application drain on SIGTERM. Some node-pressure evictions ignore the configured period entirely (`concepts/scheduling-eviction/node-pressure-eviction.md:32-36`).

## 5. CPU and memory

- **CPU request:** typically a weighting for CPU time under contention (`concepts/configuration/manage-resources-containers.md:255-257`).
- **CPU limit:** a hard ceiling enforced by throttling, not killing (same file, `:43-46`).
- **Memory limit:** enforced reactively through OOM kills; a container over its limit may not be killed immediately (same file, `:48-53`).

If any container in a Pod lacks a CPU request, that Pod's CPU utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:97-101`). Exception: a limit without a request is copied as the request unless an admission-time default applies (`concepts/configuration/manage-resources-containers.md:63-67`).

**Recommend:** explicit CPU requests on every container, including sidecars. CPU limits can have unintended effects on autoscaling (`concepts/security/security-checklist.md:142-148`), so load-test them.

## 6. HPA behaviour

The raw calculation is `ceil(currentReplicas × current/desired)`, with no action inside the default 0.1 tolerance (`tasks/run-application/horizontal-pod-autoscale.md:131-147`). Results can differ because:

- Pods missing metrics are assumed to use 100% of the desired value for scale-down and 0% for scale-up.
- Not-yet-ready Pods are assumed to use 0% when scaling up.
- If the recalculated ratio reverses direction or falls within tolerance, nothing happens (same file, `:157-197`).
- Downscaling uses the highest recommendation from a window that defaults to five minutes (same file, `:211-216`).
- Default policies also limit the scale-up rate (same file, `:480-486`).

Slow startup therefore dampens scale-up. Prerequisite: the resource metrics API, usually provided by the separately launched Metrics Server (same file, `:112-117`). Remove `spec.replicas` from the Deployment manifest so applies do not reset the scale (same file, `:564-570`).

## 7. Least-privilege networking

Pods are non-isolated by default in each direction. A selecting policy isolates them for the directions it covers; allowed connections are the union of all applicable policies. **Both** source egress and destination ingress must allow a connection (`concepts/services-networking/network-policies.md:59-81`).

**Recommend:**

1. Default-deny ingress and egress (same file, `:254-262`).
2. Allow approved clients to the API port.
3. Allow API egress to the database, with matching database ingress.
4. Allow DNS queries, as the docs advise alongside default deny (`concepts/security/multi-tenancy.md:217-222`). The example DNS Service exposes 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:165-170`); verify yours.

Prerequisite: a supporting network plugin, without which policies have **no effect** (`concepts/services-networking/network-policies.md:47-49`). The API does not show when a policy has taken effect (same file, `:380-381`).

## 8. Secrets

Base64 is not sufficient: the docs call a base64-encoded credential "obscured but not secret" (`concepts/configuration/secret.md:305-307`). **Recommend:** remove Secrets from Git and rotate every exposed credential. The supplied passages I found do not discuss Git directly.

- **Encryption at rest:** Secrets are stored unencrypted in etcd by default (`concepts/configuration/secret.md:35-40`). Configure a non-`identity` provider first, then rewrite existing Secrets, because encryption happens on write (`tasks/administer-cluster/encrypt-data.md:592-608`). This does not protect Git copies or stop authorized API reads (inference).
- **RBAC:** use namespace-level, minimal, non-wildcard permissions (`concepts/security/rbac-good-practices.md:26-37`). `list` and `watch` reveal contents just as `get` does (same file, `:95-98`).
- **Pod creation:** anyone who can create Pods or Deployments in a namespace can read any Secret there (`concepts/configuration/secret.md:38-40`). Restrict workload creation and separate trust levels by namespace.

## 9. Storage reclaim and deletion

Dynamically provisioned PVs inherit the class's policy, which defaults to `Delete`; otherwise the PV itself must be edited or patched (`concepts/storage/persistent-volumes.md:203-210`). So changing the class should not be expected to update existing PVs (inference). **Patch each existing database PV.**

| Event | Result |
|---|---|
| PVC deleted, `Retain` | PV becomes "released", data remains, manual reclamation needed (`concepts/storage/persistent-volumes.md:187-199`) |
| PVC deleted, `Delete` | PV and external storage removed, where the plugin supports it (`concepts/storage/persistent-volumes.md:203-205`) |
| StatefulSet deleted or scaled down | PVCs retained by default; `whenDeleted` and `whenScaled` can each be set to `Delete` (`concepts/workloads/controllers/statefulset.md:389-418`) |

The risk is the chain: a StatefulSet `Delete` policy removes the PVC, and the PV's policy then decides the data's fate. **Recommend** `Retain` at both levels. For zone-constrained storage use `WaitForFirstConsumer`, if the CSI driver supports it (`concepts/storage/storage-classes.md:177-197`). `Retain` is not a backup (inference).

## 10. Prioritized checklist

**Before launch**
1. Rotate credentials, remove them from Git, enable encryption, rewrite Secrets, and audit RBAC and Pod creators.
2. Patch database PVs to `Retain`; test backup and restore.
3. Set CPU requests, probes and the termination period from measurements.
4. Apply rollout 0/1, zone spread and an HPA minimum of at least six (nine for the zone-loss target).
5. Confirm plugin support, then stage DNS and application allow rules with default deny.

**Validation**
6. Roll out under load; confirm availability never falls below five.
7. Drain a node, then separately simulate node and zone loss.
8. Terminate Pods during the longest requests; count failures.
9. Load-test scaling, including missing metrics and slow startup.
10. Test both permitted and denied network connections.

**Not guaranteed by these documents**
- That long requests finish, or that clients retry safely.
- That surviving zones have capacity for replacements or surge Pods.
- That your network plugin enforces the policies, or how quickly.
- That the database handles failover, zone loss or HPA-driven connection growth.
- That your CSI driver supports the required topology and deletion behaviour, or that backups restore.