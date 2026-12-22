I have all the evidence I need and am writing the memo now.

# Decision memo: six-replica API on Kubernetes v1.32

**Overall decision:** Do not approve the design as proposed. Three parts are unsafe: rolling updates with `maxUnavailable: 2`, a fixed 30-second grace period, and plaintext Secrets. Default-allow networking and the default `Delete` reclaim policy also need to change. All paths below are relative to `docs/`.

Labels used: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[U]** not established by these docs.

---

**1. Does the PDB keep five replicas available?** No, not in all three cases.
- **Node failure:** **[G]** A node failure is an involuntary disruption. "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:23-35`, `:130-131`). Losing a node that runs two replicas leaves four.
- **Node drain:** **[G]** `kubectl drain` uses the Eviction API, which honours the PDB. Rejected evictions are retried until the Pods are gone or a timeout is reached (`disruptions.md:107-116`, `:117-122`). With `minAvailable: 5` of 6, only one Pod can be evicted at a time. **[C]** The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy so that broken Pods do not block a drain (`disruptions.md:138-140`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:62-65`).
- **Rolling update:** **[G]** Deployments "are not limited by PDBs when doing rolling upgrades"; this behaviour is set in the workload spec instead (`disruptions.md:133-136`). `maxUnavailable: 2` allows availability to drop to 4 (`concepts/workloads/controllers/deployment.md:1191-1199`).
- **Recommendation:** **[C]** Use `maxUnavailable: 0` with `maxSurge: 1`. Note that `maxUnavailable` cannot be 0 when `maxSurge` is 0 (`deployment.md:1191-1194`). Spare capacity must exist for the surge Pod **[U]**.

**2. Spreading across zones.**
- **`maxSkew`** is the largest allowed difference between the zone with the most matching Pods and the global minimum. **`topologyKey`** is the node label that defines a domain, such as a zone (`concepts/scheduling-eviction/topology-spread-constraints.md:83-94`, `:120-125`).
- **`DoNotSchedule`** (the default) leaves a Pod Pending if the constraint can't be met. **`ScheduleAnyway`** schedules the Pod anyway and only prefers placements that reduce skew (`:127-129`, `:290-295`, `:350-354`).
- Nodes without the `topologyKey` label are bypassed (`:476-491`).
- **Recommendation:** **[C]** Use `maxSkew: 1` on the zone label with `DoNotSchedule`, and set `labelSelector` to match the Pod template's labels.
- **When a zone is lost:** **[U]** The docs shown do not describe what happens when a whole zone disappears. **Inference:** with `DoNotSchedule`, replacement Pods may stay Pending instead of piling into the surviving zones. Test zone loss before deciding between `DoNotSchedule` and `ScheduleAnyway`.

**3. Probes for slow startup.**
- **Startup probe:** **[C]** Add one sized for the worst startup time, for example `failureThreshold: 30` × `periodSeconds: 10` = 300 s. **[G]** Liveness and readiness probes are disabled until the startup probe succeeds. If it never succeeds, the container is killed and handled by its restart policy (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:322-347`; `concepts/workloads/pods/pod-lifecycle.md:494-498`).
- **When traffic stops:** **[G]** When the readiness probe fails, the Pod's IP is removed from all matching Service endpoints. Readiness defaults to `Failure` before the initial delay (`pod-lifecycle.md:485-490`).
- **When the container restarts:** **[G]** When the liveness probe fails, the container is killed and restarted (`pod-lifecycle.md:479-483`).
- **Recommendation:** **[C]** Use a separate readiness endpoint. Give the liveness probe a higher `failureThreshold` so the Pod goes unready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).

**4. What happens at termination.** The sequence documented in `pod-lifecycle.md:559-645`:
1. The Pod is marked Terminating and the grace-period clock starts. The default is 30 s.
2. The `preStop` hook runs first. If it is still running when the grace period ends, the kubelet adds a single 2-second extension (`:584-597`).
3. SIGTERM is sent; containers may receive it in arbitrary order (`:604-611`).
4. At the same time, the endpoints stay listed but are marked `ready: false` with `terminating` set. Load balancers stop sending new traffic, and `serving` still shows the Pod's actual readiness (`:613-633`; `concepts/services-networking/endpoint-slices.md:88-89`, `:104-106`).
5. When the grace period ends, SIGKILL is sent (`:637-641`).

**Is 30 seconds enough?** **[G]** No. Nothing guarantees that requests finish within 30 s, and "If the preStop hook needs longer … you must modify terminationGracePeriodSeconds" (`:598-601`). **[U]** The right value depends on your longest request time, which you need to measure.

**5. CPU and memory resources.**
- **CPU limit:** **[G]** Enforced by throttling; the container cannot use more CPU than the limit.
- **Memory limit:** **[G]** Enforced by OOM kill, reactively. The kernel only kills the container when it detects memory pressure (`concepts/configuration/manage-resources-containers.md:36-54`).
- **Requests:** Using more than the request is allowed when the node has room (`:29-34`).
- **Effect on HPA:** **[G]** CPU utilization is measured as a percentage of the request. If any container lacks a CPU request, "CPU utilization for the Pod will not be defined and the autoscaler will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-103`).
- **Recommendation:** **[C]** Set CPU requests on every container. Set memory limits deliberately, since exceeding them means OOM kills.

**6. HPA behaviour.**
- **Basic formula:** desired replicas = ceil(current replicas × current metric ÷ target). The HPA skips scaling when the ratio is within the default tolerance of 0.1 (`horizontal-pod-autoscale.md:133-150`).
- **What is excluded:** Terminating and failed Pods are ignored. Pods with missing metrics, and CPU metrics from Pods that are not yet ready, are set aside. This uses a 30 s initial-readiness delay and a 5-minute CPU initialization period (`:155-180`).
- **Conservative recalculation:** For missing metrics, the HPA assumes 100% usage when scaling down and 0% when scaling up. Not-yet-ready Pods count as 0% when scaling up. If the recalculated ratio reverses direction or falls within tolerance, no scaling happens (`:185-197`).
- **Reported value:** The status shows the original average, not the adjusted one (`:199-202`).
- **Downscale window:** Defaults to 300 s; scale-up has no window (`:461-486`).
- **Why this matters here:** Slow startup means new Pods dampen scale-up, so actual scaling can differ from the raw ratio.

**7. Least-privilege networking.**
- **Default deny:** **[C]** Add a namespace policy that denies all ingress and egress (`concepts/services-networking/network-policies.md:256-262`; `concepts/security/security-checklist.md:55-58`).
- **How isolation works:** **[G]** A Pod becomes isolated for ingress or egress once any policy selecting it lists that direction. Allowed traffic is then the additive union of the rules, and reply traffic is implicitly allowed (`network-policies.md:59-73`).
- **Both ends must allow it:** **[G]** The source's egress policy and the destination's ingress policy must both permit a connection (`:79-81`).
- **Allow-rules to add:** **[C]** Ingress from the load balancer/clients to the API, egress from the API to the database, and ingress on the database from the API.
- **DNS:** **[C]** A full egress deny also blocks DNS, so explicitly allow egress to `kube-dns` on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:160-171`).
- **CNI support:** **[P]** Policies only work if the network plugin supports them. Otherwise "creating a NetworkPolicy … will have no effect" (`network-policies.md:47-49`). Deny is only guaranteed for TCP, UDP and SCTP (`:266-279`).

**8. Secrets.**
- **Base64 is not protection.** **[G]** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and so can anyone who can create Pods or Deployments in the namespace (`concepts/configuration/secret.md:35-41`). Committing base64 Secrets to Git is effectively plaintext; the docs say nothing to make it safe.
- **Required steps:** **[C/P]** Turn on encryption at rest with an `EncryptionConfiguration`, and restrict access to that file because it holds the keys (`tasks/administer-cluster/encrypt-data.md:417-446`). Apply least-privilege RBAC and consider an external secret store (`secret.md:43-49`).
- **`list` and `watch` also leak:** **[G]** They reveal Secret contents, not just `get` (`concepts/security/rbac-good-practices.md:95-98`).
- **Why Pod creation matters:** **[G]** Permission to create workloads implicitly grants access to the namespace's Secrets and to any ServiceAccount there. Namespace boundaries are weak (`rbac-good-practices.md:102-120`). Privileged containers can read every Secret on their node (`secret.md:669-674`).

**9. Storage reclaim policy.**
- **Changing the StorageClass:** **[G]** Dynamically provisioned PVs take the class's `reclaimPolicy` when they are created; the default is `Delete` (`concepts/storage/storage-classes.md:128-135`). Otherwise "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). **Inference:** changing the class does not update existing PVs; patch each one.
- **Retain vs Delete:** With **Retain**, the PV survives PVC deletion as "Released" and needs manual cleanup (`:187-199`). With **Delete**, both the PV and the backing storage are removed (`:203-206`).
- **StatefulSet deletion or scale-down:** **[G]** This does not delete volumes by default (`tutorials/stateful-application/cassandra.md:241-247`). Deleting the PVC is what can destroy data under `Delete`.
- **Retention policy:** `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, both default `Retain`) needs the `StatefulSetAutoDeletePVC` feature gate **[P]**. It does not apply when a Pod is replaced after a node failure (`concepts/workloads/controllers/statefulset.md:389-424`).
- **Recommendation:** **[C]** Use `Retain` for the database.

**10. Rollout and validation checklist, in priority order.**
1. Turn on Secret encryption at rest, remove Secrets from Git, and tighten RBAC, including who can create Pods (Q8).
2. Set `reclaimPolicy: Retain` and patch existing database PVs (Q9).
3. Change the rollout to `maxUnavailable: 0` / `maxSurge: 1`. Keep the PDB, add `AlwaysAllow`, and confirm drains can finish (Q1).
4. Add startup, readiness and liveness probes, and set `terminationGracePeriodSeconds` plus a `preStop` hook to cover the longest request (Q3–4).
5. Set CPU requests on every container, set memory limits, and tune HPA behaviour (Q5–6).
6. Confirm CNI support, then apply default deny plus explicit allows including DNS. Test connectivity in both directions (Q7).
7. Add zone spread constraints and run a zone-failure drill (Q2).

**Limits these docs do not guarantee — validate in the application or cluster:**
- **[U]** Longest request duration and whether shutdown finishes within the grace period.
- **[U]** Real startup time to size the startup probe threshold.
- **[U]** Spare capacity for the surge Pod and for rescheduling after a zone loss.
- **[U]** Whether the CNI plugin enforces NetworkPolicy.
- **[U]** Whether the storage provisioner supports `Delete`, and how its volumes behave across zones.
- **[U]** Availability of Metrics Server; it is a separate add-on (`horizontal-pod-autoscale.md:114-118`).