# Decision memo: six-replica API on Kubernetes v1.32

**Recommendation: do not approve the design as written.** Four parts of it undermine each other: `minAvailable: 5` alongside `maxUnavailable: 2`, a 30-second grace period for long requests, default-allow networking, and base64 Secrets stored in Git. The sections below separate what the docs **guarantee**, what is a **configuration choice**, what is a **prerequisite**, and what the docs **do not establish**. Every path is relative to `docs/`.

## 1. PodDisruptionBudget (PDB) under node failure, drain and rollout

- **Node failure.** A PDB gives no guarantee here. "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:131-132`).
- **Node drain.** This is the case a PDB does protect. `kubectl drain` goes through the Eviction API, which can refuse an eviction and keep retrying until a timeout (`disruptions.md:108-122`). With six replicas and `minAvailable: 5`, only one Pod can be evicted at a time. If any Pod is already unavailable, the drain stalls. A PDB that allows zero evictions means the drain "never completes" (`tasks/run-application/configure-pdb.md:157-161`). The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:139-141`).
- **Rolling update.** Not guaranteed. Pods removed by a rollout count against the budget, but "Deployment and StatefulSet are not limited by PDBs when doing rolling upgrades" (`disruptions.md:134-137`). With `maxUnavailable: 2`, availability can drop to four Pods, below the PDB's five. The docs also say terminating Pods are not counted as available (`concepts/workloads/controllers/deployment.md:327-332`).
- **Recommended rollout configuration:** `maxUnavailable: 0` and `maxSurge: 1` (both are fields of the RollingUpdate strategy, `deployment.md:1183-1187`). This keeps the rollout inside the PDB's intent. Inference: it costs one extra Pod's worth of capacity during the rollout.

## 2. Spreading replicas across zones

- **How the fields work:**
  - `topologyKey` names a node label. Each distinct value of that label is one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-123`).
  - With `DoNotSchedule`, `maxSkew` is the largest allowed difference between any domain and the global minimum (`:86-92`).
  - `DoNotSchedule` is the default and leaves a Pod Pending if the rule cannot be met. `ScheduleAnyway` places the Pod anyway and only prefers lower skew (`:124-126`, `:292-295`).
- **Recommendation:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`. Use `DoNotSchedule` only if you accept Pending Pods; otherwise use `ScheduleAnyway`.
- **When a zone is unavailable:**
  - With `DoNotSchedule`, replacement Pods can stay Pending. `minDomains` changes how the global minimum is calculated (`:95-115`).
  - The scheduler only knows about zones that currently have nodes. A node group scaled to zero is invisible to it (`:614-623`).
  - Spread is not maintained after Pods are removed (`:605-608`).
  - Without any configuration, the built-in default is only `maxSkew: 5` by zone with `ScheduleAnyway` (`:532-547`).

## 3. Probes for slow startup

- **Startup probe.** Use the same endpoint as the liveness probe, with `failureThreshold × periodSeconds` covering the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-340`).
- **When the other probes begin.** Liveness and readiness probes do not run until the startup probe succeeds (`:31-35`; `concepts/workloads/pods/pod-lifecycle.md:492-498`). Their `initialDelaySeconds` also only starts counting after that (`configure-liveness-readiness-startup-probes.md:398-402`).
- **When a container restarts.** If the startup probe fails, the kubelet kills the container (`pod-lifecycle.md:494-497`). A failed liveness probe also triggers a restart (`reference/kubernetes-api/workload-resources/pod-v1.md:1020`).
- **When traffic stops.** A failed readiness probe removes the Pod's IP from the Service endpoints. Before the initial delay, readiness counts as `Failure` (`pod-lifecycle.md:485-490`).
- Give liveness a higher `failureThreshold` than readiness, so a Pod is taken out of traffic before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).

## 4. Termination order

1. The Pod is marked Terminating.
2. If there is a `preStop` hook, it runs, and it uses up the same grace period. If the hook is still running when time runs out, the kubelet adds a one-off 2-second extension (`pod-lifecycle.md:585-601`).
3. TERM is sent to process 1 in each container, in no fixed order (`:603-610`).
4. When the grace period expires, `SIGKILL` is sent (`:636-640`).

**Service endpoints:** at the same time as shutdown starts, the endpoint is marked terminating with `ready=false`, so load balancers stop sending new regular traffic to it. A `serving` condition shows whether the Pod is still able to drain (`:612-632`; `concepts/services-networking/endpoint-slices.md:105-124`).

**Is 30 seconds enough?** It is not guaranteed to be. 30 s is only the default. The API reference says to set the field "longer than the expected cleanup time" (`pod-v1.md:278`), and a longer `preStop` requires raising `terminationGracePeriodSeconds` (`pod-lifecycle.md:598-601`). The docs cannot tell you how long your requests take to finish; you have to measure that.

## 5. CPU and memory resources

- **CPU limit.** Enforced by throttling; a container cannot use more than its limit (`concepts/configuration/manage-resources-containers.md:43-47`).
- **Memory limit.** Enforced reactively by OOM kills when the kernel detects memory pressure (`:48-53`). A container with no memory limit can use the whole node's memory and is more likely to be killed (`tasks/configure-pod-container/assign-memory-resource.md:304-309`).
- **Missing CPU requests break the HPA.** HPA utilization is usage divided by request (`tasks/run-application/horizontal-pod-autoscale.md:263-274`). If any container lacks the request, CPU utilization is undefined and the HPA "will not take any action for that metric" (`:99-101`). Set CPU requests on every container, including sidecars.

## 6. How the HPA behaves

- **Ignored and set-aside Pods.** Pods that are being deleted are ignored, and failed Pods are discarded. Pods with missing metrics, and (for CPU) Pods that are not yet ready, are set aside (`horizontal-pod-autoscale.md:155-166`). A Pod counts as not yet ready based on a 30-second readiness delay and a 5-minute CPU initialization period (`:168-180`).
- **Missing metrics.** These are filled in as 100% of target when scaling down and 0% when scaling up. Not-yet-ready Pods count as 0% on a scale-up (`:185-191`).
- **Why the result can differ from the raw ratio.** If the recalculated ratio reverses direction or falls within tolerance, the HPA does nothing. The status still shows the original, unadjusted value (`:193-202`).
- **Default scale-down.** The stabilization window is 300 s (`:461-482`).
- **Effect on this design:** slow startup will hold back scale-ups.

## 7. Least-privilege networking

- **Prerequisite.** A network plugin that supports NetworkPolicy. Without one, the policies "will have no effect" (`concepts/services-networking/network-policies.md:45-49`).
- **Isolation.** Ingress and egress isolation are independent of each other. A Pod becomes isolated in a direction once any policy selecting it lists that direction in `policyTypes`. Policies are additive (a union), and reply traffic is allowed implicitly (`:53-77`).
- **Both ends of a connection.** A connection needs egress allowed at the source and ingress allowed at the destination (`:79-81`).
- **Plan:**
  - Start with a default-deny for both directions (`:254-262`).
  - Allow ingress from the client side to the API.
  - Allow egress from the API to the database, and ingress on the database side.
  - Allow DNS egress. The DNS Service listens on 53/UDP and 53/TCP (`tutorials/services/connect-applications-service.md:221-232`). The docs I retrieved do not give a dedicated DNS NetworkPolicy recipe.
- **Caveats:**
  - Pods created before the plugin has processed a policy may start unprotected (`network-policies.md:362-366`).
  - Whether a policy change affects existing connections depends on the implementation (`:464-469`).
  - SCTP needs plugin support (`:264-272`).

## 8. Secrets

Base64 encoding is not protection. Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and **anyone who can create a Pod, or indirectly a Deployment, in a namespace can read every Secret in it** (`concepts/configuration/secret.md:35-40`).

- Turn on encryption at rest (`concepts/security/security-checklist.md:255-257`). Existing data stays unencrypted until it is rewritten (`tasks/administer-cluster/encrypt-data.md:139-143`).
- Check the result by reading the raw value in etcd (`tasks/administer-cluster/kms-provider.md:352-366`).
- Limit RBAC both for reading Secrets (`reference/access-authn-authz/rbac.md:139-145`) and for creating Pods or workloads.
- Keeping base64 values in Git exposes them to everyone with repository access. That follows from the encoding, not from any doc, so I have no citation for it.

## 9. Storage reclaim policy

- **Defaults.** Dynamically provisioned PVs take the StorageClass's reclaim policy, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-132`; `reference/kubernetes-api/config-and-storage-resources/persistent-volume-v1.md:120`).
- **Changing the class does not touch existing PVs (inference).** The docs say the PV "must be edited or patched after it is created" if the class doesn't match what you need (`concepts/storage/persistent-volumes.md:201-210`). So changing the StorageClass does not rewrite existing PVs; patch each PV. I found no sentence that says this outright.
- **Retain vs Delete.** With `Retain`, deleting the PVC leaves the PV "released" and cleanup is manual (`:185-199`). With `Delete`, both the PV and the underlying storage asset are removed (`:201-205`).
- **PVC deletion is different from StatefulSet deletion or scaling.** Deleting a PVC triggers the reclaim policy. Deleting a StatefulSet or scaling it down does *not* delete its volumes by default (`concepts/workloads/controllers/statefulset.md:47-54`). That changes only if you set the PVC retention policy (`whenDeleted`/`whenScaled`) to `Delete` (`:400-415`). The tutorial warns that deleting PVCs can delete the data (`tutorials/stateful-application/cassandra.md:239-247`).
- **Recommendation:** use `Retain` for database volumes.

## 10. Prioritized checklist

1. **Secrets:** move them out of Git, enable encryption at rest and verify it in etcd, and restrict both Secret reads and Pod/workload creation through RBAC.
2. **Storage:** patch existing database PVs to `Retain`, and keep the StatefulSet PVC retention policy at `Retain`.
3. **Network:** confirm the network plugin enforces NetworkPolicy, then apply default-deny plus the allows for clients, the database and DNS, and test both ends of each connection.
4. **Rollout:** set `maxUnavailable: 0` and `maxSurge: 1`, keep the PDB at `minAvailable: 5` with `AlwaysAllow`, and run a test drain.
5. **Probes:** add a startup probe sized to the measured worst-case startup, plus separate readiness and liveness probes.
6. **Termination:** add a `preStop` drain and set the grace period above the longest request plus the `preStop` time.
7. **Resources:** set CPU requests on every container and memory limits, and confirm the HPA reports utilization.
8. **Spread:** add a zone spread constraint and test losing one zone.

**What these docs leave for you to validate in the application or cluster:**

- How long requests and startup actually take. The docs only give defaults.
- Capacity in the remaining zones, and node-autoscaler behaviour when a zone fails (the spread known-limitations section).
- Whether the network plugin is conformant, how fast it applies policies, and what it does to existing connections.
- Whether the storage provisioner supports `Delete`/`Retain`, and how the database recovers.
- Whether five replicas are actually enough to carry the load. A PDB counts Pods; it does not measure capacity.