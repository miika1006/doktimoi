# Decision memo: production review of the six-replica API Deployment (Kubernetes v1.32 docs)

**Verdict:** Do not approve the design as proposed. Four items conflict with what the docs say:
- the PDB is expected to protect rollouts, but it doesn't;
- `maxUnavailable: 2` is allowed to undercut the PDB;
- the cluster allows all network traffic by default;
- the Secrets in Git are only base64-encoded.

The storage reclaim default (`Delete`) also needs a decision before the database data is put at risk.

Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs.

---

### 1. Does the PDB guarantee five available replicas?
No, it holds in none of the three cases.

- **Node failure:** This is an involuntary disruption (`concepts/workloads/pods/disruptions.md:21-35`). "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:126-131`) **[G]**. Each zone runs two replicas, so losing a zone leaves four.
- **Node drain:** This is a voluntary disruption (`disruptions.md:49-51`). The budget is respected only by tools that call the Eviction API (`disruptions.md:107-109`; `tutorials/stateful-application/zookeeper.md:1150-1153`) **[P]**. Deleting Pods or Deployments directly bypasses PDBs (`disruptions.md:62-65`).
- **Rolling update:** Pods taken down by a rollout count against the budget, but "Deployment and StatefulSet are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`) **[G]**. With `maxUnavailable: 2`, the rollout may drop to four available Pods (`concepts/workloads/controllers/deployment.md:1189-1194`).

**Recommendation [C]:** Set `maxUnavailable: 0` with `maxSurge: 1` or `2`. The docs allow this because only one of the two values may be 0 (`deployment.md:1189-1194`, `1201-1206`).

Also set the HPA `minReplicas` to at least 6. If `minAvailable` equals the replica count, voluntary evictions are blocked and the drain never completes (`tasks/run-application/configure-pdb.md:157-166`). It's my inference that HPA scaling down to 5 would cause exactly this. Using `maxUnavailable: 1` in the PDB instead of `minAvailable: 5` would avoid the problem (also inference).

### 2. Spreading replicas across zones
**[C]** Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`.

- With `DoNotSchedule`, `maxSkew` is the largest allowed difference from the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:86-92`).
- `DoNotSchedule` is the default and leaves a Pod unscheduled if it would break the constraint. `ScheduleAnyway` places the Pod anyway and only prefers lower skew (`topology-spread-constraints.md:124-126`; `reference/kubernetes-api/workload-resources/pod-v1.md:230-232`).
- The scheduler's built-in default is a soft zone constraint with `maxSkew: 5`, which is too loose here (`topology-spread-constraints.md:532-547`).
- Add `matchLabelKeys: [pod-template-hash]` so the old and new revisions are spread separately (`topology-spread-constraints.md:134-160`).

**When a zone is unavailable:** Zones are only known from existing nodes, so a zone with no nodes isn't considered. Spreading isn't maintained when Pods are removed (`topology-spread-constraints.md:605-620`) **[N]**.

My inference about the trade-off: `DoNotSchedule` may leave replacement Pods Pending during a zone outage, while `ScheduleAnyway` keeps capacity but crowds the surviving zones. A reasonable split is a hard constraint on hostname and a soft one on zone.

### 3. Probes for slow startup
- **Startup probe:** Use the same endpoint as the liveness probe, with `failureThreshold × periodSeconds` covering the worst-case startup time. The docs' example is 30 × 10 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-340`; `concepts/workloads/pods/pod-lifecycle.md:544-557`) **[C]**.
- **When the other probes begin:** All other probes are disabled until the startup probe succeeds. If the startup probe fails, the kubelet kills the container and the restart policy applies (`pod-lifecycle.md:492-497`) **[G]**.
- **When traffic stops:** A failed readiness probe removes the Pod's IP from Service endpoints. Readiness defaults to `Failure` before the initial delay (`pod-lifecycle.md:485-490`).
- **When a container restarts:** A failed liveness probe kills the container and the restart policy applies (`pod-lifecycle.md:474-483`).
- Readiness and liveness can be used together (`configure-liveness-readiness-startup-probes.md:383-388`).

Keep the liveness probe free of dependency checks. That's an inference; the docs don't establish it.

### 4. Termination order, and whether 30 seconds is enough
1. The Pod is marked Terminating and the kubelet runs `preStop`. The grace period defaults to 30 s and includes the hook. If the hook overruns, the kubelet grants one 2-second extension. If the hook needs longer, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:580-603`).
2. The kubelet sends TERM to process 1 in each container. The order across containers is arbitrary (`pod-lifecycle.md:604-611`).
3. **At the same time**, the control plane considers removing the Pod from EndpointSlices. Terminating endpoints get `ready=false` and expose a `serving` condition (`pod-lifecycle.md:613-633`; `concepts/services-networking/endpoint-slices.md:110-124`).
4. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:637-640`).

**Conclusion [N]:** 30 seconds is not guaranteed to finish long requests. Set the grace period from the measured p99 request duration plus the `preStop` time.

### 5. CPU and memory resources
- Requests are not caps (`concepts/configuration/manage-resources-containers.md:27-34`).
- A CPU limit is enforced by throttling. A memory limit is enforced by OOM kill, reactively, under memory pressure (`manage-resources-containers.md:43-56`) **[G]**.
- With no memory limit, a container may use all of the node's memory and is more likely to be OOM-killed (`tasks/configure-pod-container/assign-memory-resource.md:304-309`).
- If only a limit is set, the request is copied from the limit (`manage-resources-containers.md:63-66`).
- **Effect on the HPA:** Utilization is calculated as a percentage of the request. If any container lacks a CPU request, utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-103`) **[G]**.

**[C]** Set CPU requests on every container, including sidecars, plus memory requests and limits. Be careful with CPU limits on a slow-starting process, because throttling can lengthen startup (inference).

### 6. HPA with missing metrics and not-ready Pods
- The basic formula is `ceil(current × metric/target)`, with a 0.1 tolerance (`horizontal-pod-autoscale.md:129-150`).
- Pods that are being deleted are ignored, and failed Pods are discarded. Pods with missing metrics are set aside. Not-yet-ready Pods are set aside for CPU scaling (`horizontal-pod-autoscale.md:155-165`).
- On scale-up, not-ready Pods are assumed to use 0%, which dampens the increase. If recalculating reverses the direction or lands within tolerance, the HPA does nothing. The status still reports the original utilization (`horizontal-pod-autoscale.md:188-202`).
- The default scale-down stabilization window is 300 s (`horizontal-pod-autoscale.md:461-482`).
- Metrics Server is a separate add-on (`horizontal-pod-autoscale.md:113-117`) **[P]**.

Slow startup therefore delays useful scale-up. Check this under load testing.

### 7. Least-privilege networking
- Add namespace default-deny policies for ingress and for egress; each one affects only its own direction (`concepts/services-networking/network-policies.md:214-222`, `234-242`).
- Policies are additive: the allowed connections are the union of what the policies allow. Both the source's egress and the destination's ingress must allow a connection (`network-policies.md:73-81`).
- **[C]** Then explicitly allow:
  - ingress from the ingress or load-balancer source to the API port;
  - egress from the API to the database port;
  - ingress to the database from the API;
  - egress for DNS. I couldn't find a DNS passage, so this is an inference from default-deny egress.
- **[P]** A NetworkPolicy has no effect unless the network plugin implements it (`network-policies.md:45-49`). Support for `endPort` and SCTP depends on the plugin (`network-policies.md:264-273`, `301-307`).

### 8. Are base64-encoded Secrets enough?
No. Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. Anyone allowed to create Pods, including indirectly through Deployments, can read any Secret in that namespace (`concepts/configuration/secret.md:35-40`).

Required steps (`secret.md:42-49`):
- enable encryption at rest;
- give least-privilege RBAC access to Secrets;
- restrict which containers can access each Secret;
- consider an external secret store.

Permission to create workloads also grants the API access of any ServiceAccount in the namespace (`concepts/security/rbac-good-practices.md:100-108`).

Existing objects stay unencrypted until they are rewritten (`tasks/administer-cluster/encrypt-data.md:139-143`). Plaintext in Git needs to be removed and the credentials rotated (inference).

### 9. Storage reclaim policy
- A dynamically provisioned PV takes its class's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`; `reference/kubernetes-api/config-and-storage-resources/persistent-volume-v1.md:120`).
- The class is applied when a volume is provisioned (`storage-classes.md:32-36`). Otherwise, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`).
- So changing the class does not rewrite existing PVs. That's an inference from these passages; patch each PV individually.
- **Retain:** After the PVC is deleted, the PV stays "released" with its data and must be reclaimed manually (`persistent-volumes.md:185-191`).
- **Delete:** Removes the PV and the external storage asset (`persistent-volumes.md:201-205`).
- **Deleting a PVC** triggers the reclaim policy (`persistent-volumes.md:178-183`).
- **Deleting or scaling a StatefulSet:** PVCs are kept by default. `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`) applies only to deletion or scale-down, not to a Pod replaced after node failure. The v1.32 page says this needs the `StatefulSetAutoDeletePVC` feature gate (`concepts/workloads/controllers/statefulset.md:387-426`) **[P]**.

**[C]** Use `Retain` for database volumes.

### 10. Prioritized rollout and validation checklist
1. Remove plaintext Secrets from Git and rotate them. Enable encryption at rest and verify existing Secrets were rewritten. Tighten RBAC, including who can create Pods (Q8).
2. Confirm the CNI enforces NetworkPolicy. Apply default-deny with the allows for the API, database and DNS. Test both ends of each connection (Q7).
3. Patch the database PVs to `Retain` and review StatefulSet retention (Q9).
4. Set CPU and memory requests on all containers and confirm Metrics Server is running (Q5, Q6).
5. Add startup, readiness and liveness probes sized to the measured startup time (Q3).
6. Size `preStop` and the grace period to drain long requests (Q4).
7. Set `maxUnavailable: 0`/`maxSurge: 1`, HPA `minReplicas ≥ 6`, a PDB that still allows one eviction, and zone spreading (Q1, Q2).
8. Rehearse a drain, a rollout and a single-zone loss.

**Still needs validation; the docs don't guarantee these:**
- the actual worst-case startup time and request duration that the probes and grace period are sized to;
- how fast load balancers stop sending traffic after an endpoint becomes terminating;
- spare capacity in each zone to reschedule Pods after a zone loss, and how the node autoscaler behaves;
- whether the CNI supports NetworkPolicy;
- whether the storage backend honors `Delete`/`Retain`;
- how the database tolerates connection churn during rollouts.