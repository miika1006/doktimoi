# Decision memo: six-replica API Deployment, reviewed against the Kubernetes v1.32 docs

**Verdict: not ready for production as proposed.** The proposed PDB and rollout settings don't fit together. Secrets in Git are effectively plaintext. Default-allow networking and a 30-second grace period have never been checked against this application. All paths below are under `docs/`.

**1. PDB minAvailable: 5**
- **Node failure (involuntary):** the PDB gives no protection here. "Involuntary disruptions… cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:130-131`).
- **Node drain (voluntary):** the PDB is enforced only when tools call the Eviction API (`disruptions.md:107-109`). In that case, any eviction that would drop below 5 is refused (`disruptions.md:206-210`). With 6 replicas, only one Pod can be evicted at a time. If any replica is unhealthy, the drain stalls, because by default it waits for Pods to become healthy. The docs recommend the `AlwaysAllow` unhealthy-pod eviction policy (`disruptions.md:137-141`). At minAvailable 6 the drain would never finish (`tasks/run-application/configure-pdb.md:157-161`).
- **Rolling update:** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). So `maxUnavailable: 2` lets availability drop to 4 (`reference/kubernetes-api/workload-resources/deployment-v1.md:108`). That breaks the intent of minAvailable 5.
- **Recommendation (a configuration choice):** use `maxUnavailable: 0` with `maxSurge: 1` (or 25%). `maxUnavailable` can't be 0 if maxSurge is also 0 (`deployment-v1.md:108`). Consider minAvailable 4 or `maxUnavailable: 1` on the PDB so drains can still proceed. Even then, 5 available Pods is not guaranteed.

**2. Spreading across zones**
- Use `topologyKey: topology.kubernetes.io/zone`. Nodes that share the same label value form one domain. Nodes without the label are skipped (`concepts/scheduling-eviction/topology-spread-constraints.md:121-126, 290-295`).
- `maxSkew: 1` with `DoNotSchedule` caps the difference between any zone and the global minimum at 1 (`:83-91`). `DoNotSchedule` is the default and leaves a Pod Pending if the constraint can't be met. `ScheduleAnyway` still schedules the Pod and only prefers placements that reduce skew (`:92-93, 128-130`).
- **When a zone is unavailable:** the scheduler learns about zones only from existing nodes. A zone with no nodes isn't counted (`:615-623`). `minDomains: 3` (DoNotSchedule only) treats the global minimum as 0 when fewer domains are eligible (`:98-120`). That keeps Pods Pending rather than packing them into the remaining zones.
- Spread is not maintained after Pods are removed, for example on scale-down (`:607-611`).
- **Recommendation:** use `DoNotSchedule` and maxSkew 1 for zones, plus a `ScheduleAnyway` constraint on hostname. Accept that losing a zone can leave Pods Pending.

**3. Probes for slow startup**
- Add a startupProbe with `failureThreshold × periodSeconds` covering the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-340`).
- Until the startupProbe succeeds, all other probes are disabled. If it fails, the kubelet kills the container and applies the restart policy (`concepts/workloads/pods/pod-lifecycle.md:492-497`).
- **When traffic stops:** when readiness fails, the Pod's IP is removed from the Service endpoints. Readiness defaults to Failure before the initial delay (`pod-lifecycle.md:485-490`).
- **When the container restarts:** when liveness fails, the container is killed and restarted (`:479-483`).
- Give liveness a higher failureThreshold than readiness, so the Pod is marked not-ready before it is hard-killed (`configure-liveness-readiness-startup-probes.md:19-21`).

**4. Termination**
- The order is:
  1. The Pod is marked Terminating and the grace-period clock starts.
  2. The preStop hook runs inside that window. If it overruns, the kubelet allows a one-off 2-second extension.
  3. SIGTERM is sent to PID 1. Containers receive it in arbitrary order.
  4. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:565-605, 627-631`).
- Endpoint removal happens at the same time as shutdown. Terminating endpoints are kept, but with `ready=false`. Their `serving` condition shows actual readiness (`pod-lifecycle.md:609-625`; `concepts/services-networking/endpoint-slices.md:88-89, 104-108`).
- **Is 30 seconds enough?** It is only the default (`pod-lifecycle.md:590-591`). The docs say you must raise `terminationGracePeriodSeconds` if preStop needs longer (`:596-601`). Nothing guarantees that long requests finish within 30 seconds. Set the value from the measured longest request plus the preStop delay.

**5. Resources**
- CPU limits are enforced by throttling. They are a hard kernel limit (`concepts/configuration/manage-resources-containers.md:36-47`).
- Memory limits are enforced reactively by OOM kills, and only under memory pressure (`:48-54`).
- If any container lacks a CPU request, the Pod's CPU utilization is undefined. The HPA then takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`). The target is a percentage of requested CPU (`reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v1.md:92`).
- **Recommendation:** set CPU requests on every container, including sidecars, and set memory limits from profiling.

**6. HPA behavior**
- The basic formula is `ceil(current × metric/target)`, with a 0.1 tolerance (`horizontal-pod-autoscale.md:129-150`).
- Pods missing metrics, and CPU metrics from not-yet-ready Pods, are set aside. The not-ready windows are 30 seconds and 5 minutes by default (`:157-180`).
- Missing metrics are then assumed to be 100% of target on scale-down and 0% on scale-up. Not-yet-ready Pods are assumed to be at 0% (`:182-191`).
- If the adjusted ratio reverses direction or falls within tolerance, no scaling happens. The status still reports the raw average (`:193-202`).
- The default scale-down stabilization window is 300 seconds. Scale-up has none (`:461-486`).
- **Consequence:** slow-starting Pods dampen scale-up, so scaling can lag behind the raw ratio.

**7. Networking**
- A Pod becomes isolated only when some policy selects it with Ingress or Egress in its `policyTypes`. Allow rules from multiple policies add together. Reply traffic is allowed implicitly (`concepts/services-networking/network-policies.md:59-73`).
- A connection needs the source's egress and the destination's ingress to both allow it (`:79-81`).
- Policies have no effect unless the networking plugin supports them (`:93-95`). Only TCP, UDP and SCTP are guaranteed (`:266-279`).
- **Recommendation:** use a default-deny policy for ingress and egress. Then allow:
  - Service and ingress sources to reach the API port
  - API egress to the database port
  - database ingress from the API
  - egress to cluster DNS
- **Not established:** the retrieved text doesn't cover DNS explicitly. Adding DNS egress is an inference from egress isolation (`:59-65`). Test it.

**8. Secrets**
- Base64 is "obscured but not secret" (`concepts/configuration/secret.md:305-307`).
- Secrets are stored unencrypted in etcd by default. Anyone who can create a Pod or Deployment in the namespace can read them (`secret.md:35-41`).
- Required steps:
  - enable encryption at rest (`secret.md:42-44`; `tasks/administer-cluster/encrypt-data.md:19, 417-446`)
  - restrict who can read the encryption config file (`encrypt-data.md:417-422`)
  - give least-privilege RBAC on Secrets (`secret.md:45-47`)
- Treat workload-creation rights as access to Secrets and service accounts. Treat the namespace as a weak boundary (`concepts/security/rbac-good-practices.md:102-120`).
- **Do not commit base64 Secrets to Git.** Remove them and rotate the credentials. Rotation is an inference; the docs don't state it.

**9. Storage**
- Dynamically provisioned PVs get the StorageClass's reclaim policy, which defaults to `Delete` (`concepts/storage/storage-classes.md:127-132`).
- The docs say you must edit or patch an existing PV if the class's policy wasn't what you wanted (`concepts/storage/persistent-volumes.md:203-210`). This implies that changing the class doesn't change existing PVs. That is an inference; the docs don't state it directly.
- **Delete:** deletes the PV object and the backing storage asset (`persistent-volumes.md:203-206`).
- **Retain:** after the PVC is deleted, the PV becomes Released and must be reclaimed by hand (`:187-199`).
- **PVC deletion** applies the reclaim policy. **StatefulSet deletion or scale-down** does not delete volumes (`concepts/workloads/controllers/statefulset.md:52-54`), unless `persistentVolumeClaimRetentionPolicy` is used, which requires a feature gate (`:391-394`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:143`). Replacing a Pod after node failure keeps its PVC (`statefulset.md:417-421`).
- **Recommendation:** use `Retain` for the database's StorageClass, and patch existing PVs explicitly.

**10. Prioritized rollout and validation checklist**
1. Remove Secrets from Git and rotate them. Enable and verify encryption at rest. Audit RBAC for Secret reads and Pod or workload creation.
2. Set Deployment `maxUnavailable: 0`, `maxSurge: 1`. Change the PDB to minAvailable 4 (or maxUnavailable 1) with `AlwaysAllow`. Run a test drain on each zone.
3. Add startup, readiness and liveness probes, and measure the worst-case startup time.
4. Add a preStop delay, size `terminationGracePeriodSeconds` from the longest request, and test draining through `serving` endpoints.
5. Set CPU requests on every container, and check that the HPA reports utilization.
6. Add zone spread constraints, and test cordoning a whole zone.
7. Confirm the CNI supports NetworkPolicy, then roll out default-deny. Test DNS and database connectivity from both ends.
8. Set the database PVs to `Retain`, and rehearse restore and reclaim.

**Limits that still need validation**
- Whether 30 seconds, or any grace period, covers real request lengths (`pod-lifecycle.md:596-601`).
- Whether the CNI enforces policies, and what happens to non-TCP/UDP traffic (`network-policies.md:93-95, 276-279`).
- Whether five replicas really carry the load, and whether HPA reacts fast enough given the not-ready dampening and 300-second window (`horizontal-pod-autoscale.md:182-191, 461-486`).
- Whether three zones have spare capacity for `DoNotSchedule` (`topology-spread-constraints.md:615-623`).
- What the database does when the API restarts or loses connections. The docs don't cover this.