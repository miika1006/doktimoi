# Decision memo: six-replica API, Kubernetes v1.32 design review

**Verdict: not ready for production yet.** Six of the proposed settings rely on guarantees the docs do not give, and the PDB and the rollout settings work against each other. Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[U]** not established by these docs.

### 1. PDB `minAvailable: 5`
- **Node failure:** **[G]** A PDB cannot prevent involuntary disruptions, but they do count against the budget (`concepts/workloads/pods/disruptions.md:130-131`). Hardware loss, VM deletion and network partition are involuntary (`disruptions.md:23-34`). If one node holds two replicas, availability can drop to four.
- **Node drain:** **[G]** Drain is a voluntary disruption (`disruptions.md:47-50`). An eviction is allowed only if `minAvailable` Pods remain afterwards (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:70-72`). Evicted Pods still get their full grace period (`disruptions.md:143-145`).
  - With five of six required, only one Pod can be evicted at a time.
  - If a Pod is already unhealthy, drain may stall. The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:138-141`).
  - Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:62-65`).
- **Rolling update:** **[G]** Deployments "are not limited by PDBs when doing rolling upgrades." Update failures are controlled by the workload's own spec (`disruptions.md:133-136`).
  - `maxUnavailable: 2` allows four available Pods, which breaks the intent of five (`concepts/workloads/controllers/deployment.md:1191-1199`).
- **Recommendation [C]:** set `maxUnavailable: 0` and `maxSurge: 1` (or 25%). `maxSurge` must not be 0 when `maxUnavailable` is 0 (`deployment.md:1203-1206`).
  - Budget extra capacity: terminating Pods are not counted as available, so they keep using resources beyond `replicas + maxSurge` (`deployment.md:327-332`).

### 2. Zone spreading
- **[G] Meaning of the fields:**
  - `maxSkew` is the largest allowed difference from the global minimum when using `DoNotSchedule` (`concepts/scheduling-eviction/topology-spread-constraints.md:78-93`).
  - `topologyKey` only counts nodes that carry that label; unlabelled nodes are skipped (`topology-spread-constraints.md:287-295`).
  - `DoNotSchedule` leaves the Pod Pending if the constraint can't be met (`topology-spread-constraints.md:293-295`).
  - `ScheduleAnyway` always schedules the Pod and only prefers less-crowded zones. That preference is weighed together with other scoring factors (`topology-spread-constraints.md:350-354`).
  - `minDomains` treats the global minimum as 0 when fewer eligible domains exist (`topology-spread-constraints.md:109-114`).
- **Recommendation [C]:** use the zone label as `topologyKey`, `maxSkew: 1` and `DoNotSchedule` (2/2/2). Optionally add a per-node `ScheduleAnyway` constraint (`topology-spread-constraints.md:380-383`).
- **Zone outage [U]:** the docs show that `DoNotSchedule` Pods stay Pending when the constraint can't be satisfied (`topology-spread-constraints.md:413-420`). They do not describe a zone outage specifically. Losing a zone can remove two replicas at once, below `minAvailable: 5`. This needs a failure test.

### 3. Probes for slow startup
- **[G] Startup probe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time. If the startup probe never succeeds, the container is killed (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **[G] When the other probes begin:** all other probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:494-498`). Liveness and readiness delays also wait for it (`configure-liveness-readiness-startup-probes.md:398-402`).
- **[G] When traffic stops:** a readiness failure removes the Pod's IP from Service endpoints. Readiness is `Failure` before its initial delay (`pod-lifecycle.md:486-491`).
- **[G] When a container restarts:** a liveness failure kills the container and applies the restart policy (`pod-lifecycle.md:479-484`).
- **[C]** Give liveness a higher `failureThreshold` than readiness, so a Pod stops getting traffic before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).

### 4. Termination
- **[G] Order of events:**
  1. The Pod is marked terminating. If a `preStop` hook exists, the kubelet runs it.
  2. The default grace period is 30 s. A `preStop` hook that overruns gets a one-time 2 s extension.
  3. TERM is then sent to process 1 in each container (`pod-lifecycle.md:584-610`).
- **[G] Service endpoints:** at the same time, terminating endpoints remain in EndpointSlices with `ready: false`, so load balancers stop sending regular traffic. The `serving` condition can be used for draining (`pod-lifecycle.md:612-631`).
- **[G] Kill:** when the grace period expires, `SIGKILL` goes to any processes still running (`pod-lifecycle.md:636-640`).
- **Is 30 s enough? [U]** Nothing guarantees long requests finish in 30 s. The docs say to raise `terminationGracePeriodSeconds` if `preStop` needs longer (`pod-lifecycle.md:597-601`). Size it to the longest request plus the `preStop` time, then measure.

### 5. Resources
- **[G] CPU limits** are enforced by throttling. **Memory limits** are enforced reactively by OOM kills, which happen only under memory pressure (`concepts/configuration/manage-resources-containers.md:43-56`).
- **[G]** If only a limit is set, the request defaults to the limit (`manage-resources-containers.md:63-67`).
- **[G] HPA impact:** if any container lacks a CPU request, Pod CPU utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-103`).
- **[C]** Set CPU requests on every container, including sidecars, and set memory requests and limits.

### 6. HPA behaviour
- **[G] Pods that are left out or discounted:**
  - Deleting Pods are ignored and failed Pods are discarded.
  - Pods with missing metrics, and (for CPU) Pods that are not ready yet or whose last sample predates readiness, are set aside (`horizontal-pod-autoscale.md:153-165`).
- **[G] How set-aside Pods are counted:**
  - Missing metrics count as 100% of target on scale-down and 0% on scale-up.
  - Not-yet-ready Pods count as 0% on scale-up.
  - If the recalculated ratio reverses direction or falls within tolerance, nothing happens (`horizontal-pod-autoscale.md:183-197`).
- **[G] Tolerance** is 0.1 by default (`horizontal-pod-autoscale.md:146-148`).
- **[G] Stabilization:** scale-down uses a 300 s window by default; scale-up has none (`horizontal-pod-autoscale.md:457-486`).
- **Why scaling differs from the raw ratio:** these adjustments, the tolerance and the window all change the result. The HPA status still shows the original utilization (`horizontal-pod-autoscale.md:199-202`). Slow startup means new Pods damp scale-up for a long time.

### 7. Network least privilege
- **[G] Default is wide open:** Pods are non-isolated by default. A policy whose `policyTypes` includes Ingress or Egress isolates that direction (`concepts/services-networking/network-policies.md:53-73`).
- **[G] Policies add up:** allowed traffic is the union of all applicable policies (`network-policies.md:75-77`).
- **[G] Both ends must allow it:** the source's egress and the destination's ingress must both allow a connection (`network-policies.md:79-81`).
- **[C] Plan:** apply a default deny for all ingress and egress (`network-policies.md:256-262`). Then allow:
  - ingress from the clients that call the API,
  - egress to the database,
  - ingress on the database side,
  - egress to DNS.
- **DNS [U]:** the docs show kube-dns on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:160-171`). No DNS-specific allow example was found, so this needs testing.
- **[P] CNI support:** policies need a network plugin that implements them; otherwise they have no effect (`network-policies.md:47-49`).
- **ipBlock [U]:** whether ipBlock rules see addresses before or after NAT depends on the plugin (`network-policies.md:194-199`).

### 8. Secrets
- **Base64 is not protection.** **[G]** Base64 is "obscured but not secret" (`concepts/configuration/secret.md:305-307`).
- **[G] Default exposure:**
  - Secrets are stored unencrypted in etcd.
  - Anyone with API access can read or change them, and so can anyone with etcd access.
  - Anyone allowed to create Pods in a namespace, including indirectly through a Deployment, can read every Secret in that namespace (`secret.md:35-40`).
- **[C][P] Required steps:**
  - turn on encryption at rest,
  - use least-privilege RBAC,
  - limit Secret access to specific containers,
  - consider an external secret store (`secret.md:42-48`; `tasks/administer-cluster/securing-a-cluster.md:253-265`; `concepts/security/security-checklist.md:248-250`).
- Remove plaintext/base64 Secrets from Git. **[U]** Which tool to use instead (for example, encrypting Secrets before they go into Git) is not covered by these docs.

### 9. Storage reclaim
- **[G] Changing a StorageClass's `reclaimPolicy`** applies to PVs it provisions from then on; the default is `Delete` (`concepts/storage/storage-classes.md:128-133`). Existing dynamically provisioned PVs keep the policy they inherited, so they must be patched individually (`concepts/storage/persistent-volumes.md:203-210`). That existing PVs are unaffected is **inferred** from these two passages; no single sentence states it.
- **[G] Retain vs Delete:**
  - `Retain`: after the PVC is deleted, the PV becomes "released" and its data stays. Cleanup and asset deletion are manual (`persistent-volumes.md:187-199`).
  - `Delete`: removes both the PV object and the external storage (`persistent-volumes.md:203-206`).
- **[G] Deleting a PVC vs a StatefulSet:**
  - Deleting a PVC triggers the reclaim policy (`persistent-volumes.md:180-183`).
  - Deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`).
  - `whenDeleted` and `whenScaled` default to `Retain` (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-143`). They apply only to StatefulSet deletion or scale-down, not to node-failure replacement (`statefulset.md:417-423`).
- **[C]** Use `Retain` for database volumes.

### 10. Prioritized checklist
1. Encrypt Secrets at rest, apply RBAC that also covers who can create Pods, and remove Secrets from Git (Q8).
2. Set CPU and memory requests on all containers (Q5) before relying on the HPA.
3. Size the startup probe to the worst startup time; set readiness and a more lenient liveness probe (Q3).
4. Set the grace period to the longest request plus `preStop`; check draining via the `serving` condition (Q4).
5. Use `maxUnavailable: 0` / `maxSurge: 1`, and budget surge plus terminating-Pod capacity (Q1).
6. Keep the PDB but add `AlwaysAllow` for unhealthy Pods. Test a drain with one Pod already down (Q1).
7. Add zone spreading with `maxSkew: 1` (Q2).
8. Confirm CNI support, then roll out default-deny and the specific allows, including DNS and the database (Q7).
9. Patch existing database PVs to `Retain`, then change the StorageClass (Q9).

**Limits that still need application or cluster testing [U]:**
- **(a)** The actual duration of long requests versus the grace period.
- **(b)** Capacity when a whole zone is lost: whether two lost replicas break the five-replica target, and whether replacement Pods stay Pending.
- **(c)** Whether the CNI actually enforces NetworkPolicy, including DNS and ipBlock/NAT behaviour.
- **(d)** Worst-case startup time and whether the HPA reacts fast enough given its dampening.
- **(e)** The database's own tolerance for failover and reconnects. These docs do not cover it.