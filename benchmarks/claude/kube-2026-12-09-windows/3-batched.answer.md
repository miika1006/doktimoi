# Decision memo: the six-replica, three-zone API on Kubernetes v1.32

**Decision: not approved as proposed.** Four parts of the design are unsafe or rely on things the docs do not promise:
- The PDB plus `maxUnavailable: 2` cannot keep five replicas available during a rollout.
- Default-allow networking leaves every Pod open.
- Base64-encoded Secrets in Git are not protected.
- The 30 s grace period is a hard upper bound on shutdown, not a promise that requests finish.

All paths below are relative to `docs/`. Each point is labelled as one of: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs.

---

### 1. Does the PDB hold five replicas?
**No, not in all three cases.**
- **Node failure:** this is an involuntary disruption. A PDB cannot prevent it, but the lost Pods still count against the budget. [G] (`concepts/workloads/pods/disruptions.md:26-34`, `:130-131`)
- **Node drain:** `kubectl drain` goes through the Eviction API, which respects the PDB. Evictions that would break the budget are rejected and retried. [G] (`disruptions.md:107-121`) Deleting Pods or Deployments directly bypasses the PDB. [G] (`:62-65`)
  - "Healthy" means the Pod's `Ready` condition is true. [G] (`tasks/run-application/configure-pdb.md:236-240`)
  - The default `IfHealthyBudget` policy can block a drain when Pods are unready. `AlwaysAllow` is recommended instead. [C] (`configure-pdb.md:254-274`, `disruptions.md:138-141`)
- **Rolling update:** "workload resources … are not limited by PDBs when doing rolling upgrades". [G] (`disruptions.md:133-136`) With `maxUnavailable: 2` on six replicas, the Deployment may drop to 4 available Pods. [G] (`concepts/workloads/controllers/deployment.md:1191-1199`)

With 6 replicas, `minAvailable: 5` allows only one voluntary disruption at a time. One unready Pod, for example during slow startup, uses up the whole budget.

**Recommendation:** set `maxUnavailable: 0` and `maxSurge: 1`. Surge must be non-zero when `maxUnavailable` is 0. (`deployment.md:1194`, `:1203-1206`) Add `minReadySeconds`, and set `progressDeadlineSeconds` greater than `minReadySeconds` (`deployment.md:1314-1325`). Also set `unhealthyPodEvictionPolicy: AlwaysAllow`. [C]

### 2. How should replicas be spread across zones?
- **`maxSkew`:** with `DoNotSchedule`, it is the largest allowed difference between the number of matching Pods in a zone and the global minimum. With `ScheduleAnyway`, the scheduler only prefers placements that reduce skew. [G] (`concepts/scheduling-eviction/topology-spread-constraints.md:82-93`)
- **`topologyKey`:** a node label. Nodes with the same value form one domain, and nodes without the label are skipped. [G] (`:117-122`, `:292-294`)
- **`DoNotSchedule` vs `ScheduleAnyway`:** `DoNotSchedule` is the default and leaves a Pod Pending when the constraint cannot be met. `ScheduleAnyway` places the Pod anyway. [G] (`:124-126`, `:294-295`)
- **`minDomains`:** only works with `DoNotSchedule`. [G] (`:95-115`)

**Recommendation:** `topologyKey: topology.kubernetes.io/zone` (the well-known label, `:209`), `maxSkew: 1`, `whenUnsatisfiable: DoNotSchedule`, and `minDomains: 3`. [C]

**Known limits:**
- Spreading is not maintained when Pods are removed, so scale-down can leave zones unbalanced. [G] (`:605-611`)
- The scheduler only knows zones that currently have nodes. A zone scaled to zero is invisible. [G] (`:614-619`)
- If a zone is unavailable, `DoNotSchedule` can leave replacement Pods Pending. `ScheduleAnyway` puts them in the surviving zones instead. [G/C]
- How a real zone outage plays out is **[N]**.

### 3. Which probes fit slow startup?
- **`startupProbe`:** while it is configured and has not yet succeeded, all other probes are disabled. If it fails, the container is killed and restarted according to its restart policy. [G] (`concepts/workloads/pods/pod-lifecycle.md:492-497`)
  - Size `failureThreshold × periodSeconds` to cover the worst-case startup time. The docs' example is 30 × 10 = 300 s. After that the container is killed. [C] (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`)
- **`readinessProbe`:** starts after the startup probe succeeds and runs for the Pod's whole lifecycle. When it fails, the Pod's IP is removed from Service endpoints, so traffic stops. The container is not restarted. [G] (`pod-lifecycle.md:485-490`, `...probes.md:23-33`, `:361`)
- **`livenessProbe`:** when it fails, the kubelet kills the container. [G] (`pod-lifecycle.md:479-483`) Point it at a cheap endpoint with a higher `failureThreshold` than readiness. Do not include database checks in it, because badly designed liveness probes can cause cascading failures. [C] (`...probes.md:19-21`, `:37-46`; dependency checks belong in readiness, `pod-lifecycle.md:524-528`)

### 4. Termination order, and is 30 s enough?
The sequence on Pod deletion:
1. The Pod is marked Terminating. The kubelet runs `preStop`, and that time counts against `terminationGracePeriodSeconds` (default 30 s). If `preStop` is still running when the period ends, the kubelet adds one extra 2 s. (`pod-lifecycle.md:584-600`)
2. SIGTERM is sent to PID 1, or to the image's `STOPSIGNAL` if it defines one. (`:572`, `:603-604`)
3. At the same time, endpoints for the Pod stay in the EndpointSlice but are marked terminating with `ready=false`. A `serving` condition shows whether the Pod can still drain traffic. (`:612-632`)
4. When the grace period ends, SIGKILL is sent. (`:636-639`)

**30 s is not guaranteed to finish requests.** It is only the upper bound before SIGKILL. [G] Set the grace period above the longest request plus the `preStop` time. [C] Whether load balancers actually stop sending traffic in time is **[N]**.

### 5. Requests, limits and HPA
- **Requests** drive scheduling and are reserved for the container. [G] (`concepts/configuration/manage-resources-containers.md:18-23`)
- **CPU limit:** hard. The kernel throttles the container. [G] (`:43-46`)
- **Memory limit:** enforced reactively. The kernel may OOM-kill the container under memory pressure. [G] (`:48-53`; `OOMKilled`, `:922`)
- **Missing CPU requests break HPA:** if any container lacks a CPU request, CPU utilization is undefined and the HPA takes no action on that metric. [G] (`tasks/run-application/horizontal-pod-autoscale.md:90-101`)
- **Prerequisite:** a separately installed Metrics Server. [P] (`:113-118`)

### 6. How HPA handles missing metrics and not-yet-ready Pods
- Pods with missing metrics, and Pods that are not yet ready when scaling on CPU, are first set aside. [G] (`horizontal-pod-autoscale.md:153-178`)
- The ratio is then recomputed conservatively:
  - missing metrics count as 100% of target on scale-down and 0% on scale-up;
  - not-yet-ready Pods count as 0% on scale-up. (`:183-191`)
- If the recomputed ratio reverses direction or falls within the 0.1 tolerance, nothing scales. [G] (`:145-147`, `:193-197`)
- Status still reports the raw utilization, not the adjusted one. (`:199-202`)
- **Downscale stabilization:** default window is 5 minutes (300 s). The HPA picks the highest recommendation from that window. [G] (`:213-218`, `:480-484`)

This is why actual scaling can differ from the raw ratio. Slow startup makes it worse, because new Pods count as not-yet-ready for longer. The relevant timers are `cpu-initialization-period` (default 5 min) and initial readiness delay (default 30 s) (`:172-178`).

### 7. Replacing default-allow with least privilege
- **[P]** Enforcement needs a network plugin that supports NetworkPolicy. Without one, NetworkPolicy objects have no effect. (`concepts/services-networking/network-policies.md:47-49`)
- **Isolation:**
  - Pods are non-isolated by default in both directions.
  - A Pod becomes isolated for ingress or egress once any policy selects it with that type in `policyTypes`.
  - Allowed traffic is the additive union of all applicable policies, and evaluation order does not matter. (`:51-77`)
- **Both ends of a connection:** the source Pod's egress and the destination Pod's ingress must both allow it. (`:79-81`)
- **Plan:** [C]
  1. Apply namespace default-deny for ingress and egress (`:254-262`).
  2. Allow ingress to the API only from its clients.
  3. Allow egress from the API only to the database port.
  4. Allow ingress on the database side from the API.
  5. Allow egress to cluster DNS.
- **DNS:** the NetworkPolicy doc has no DNS example. The DNS port and the DNS Pods' labels are **[N]** and must be checked in the cluster.
- **Protocols:** only TCP, UDP and SCTP behaviour is defined. (`:264-279`)

### 8. Is base64 enough for Secrets?
**No.**
- Base64 is "obscured but not secret". (`concepts/configuration/secret.md:306`)
- Secrets are stored unencrypted in etcd by default. (`secret.md:35-37`)
- **[P]** Enable encryption at rest with a first provider other than `identity`. (`tasks/administer-cluster/encrypt-data.md:53-73`) Then rewrite existing Secrets so they are actually encrypted. (`:603-607`)
- **RBAC:** `get`, `list` and `watch` on Secrets all reveal their contents. (`concepts/security/rbac-good-practices.md:93-98`)
- **Pod creation:** anyone allowed to create Pods, or workloads such as Deployments, in a namespace can read every Secret there. They can also act as any ServiceAccount in that namespace. (`secret.md:38-40`, `rbac-good-practices.md:100-107`)
- **Remove plaintext Secrets from Git.** [C] The docs' recommended options are listed in `secret.md:42-48`.

### 9. Reclaim policy: what happens to existing PVs?
- Dynamically provisioned PVs inherit the StorageClass `reclaimPolicy`, which defaults to `Delete`. (`concepts/storage/storage-classes.md:128-132`)
- To change an existing PV, the docs say "the PV must be edited or patched". (`concepts/storage/persistent-volumes.md:205-209`) The inference [N-explicit] is that changing the StorageClass later does not update existing PVs. Verify per PV.
- **Retain:** after the PVC is deleted, the PV is "released" and the data stays. Reclaiming it is manual, and the storage asset remains even after the PV is deleted. (`persistent-volumes.md:185-199`)
- **Delete:** removes both the PV and the external storage asset. (`:201-205`)
- **PVC deletion** is what triggers the reclaim policy. (`:180-183`)
- **StatefulSet deletion or scale-down** does not delete the PVCs by default. (`concepts/workloads/controllers/statefulset.md:52-53`) This is controlled by `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`, default `Retain`), which needs a feature gate and applies only to deletion and scale-down. (`statefulset.md:389-418`)
- **Recommendation:** use `Retain` for the database StorageClass. [C]

### 10. Prioritized rollout and validation checklist
1. **[P]** Confirm the CNI enforces NetworkPolicy, encryption at rest is enabled and existing Secrets are rewritten, and Metrics Server is installed. (Q7, Q8, Q5)
2. Take plaintext Secrets out of Git. Audit RBAC for Secret `get`/`list`/`watch` and for Pod/workload creation. (Q8)
3. Set CPU and memory requests on every container, plus a memory limit. Decide deliberately whether to set a CPU limit, since it causes throttling. (Q5)
4. Configure startup, readiness and liveness probes as in Q3. (Q3)
5. Add `preStop`, and set the grace period to at least the longest request plus the `preStop` time. (Q4)
6. Rollout settings: `maxUnavailable: 0`, `maxSurge: 1`, `minReadySeconds`, a progress deadline. PDB with `unhealthyPodEvictionPolicy: AlwaysAllow`. (Q1)
7. Zone spread constraint, using `minDomains: 3`. (Q2)
8. Default-deny network policies plus explicit allows, including DNS. Test both ends of each connection. (Q7)
9. Set the database StorageClass to `Retain` and patch existing PVs. Check the StatefulSet's PVC retention policy. (Q9)
10. Rehearse: drain one node, run a rollout under load, lose a zone, and run an HPA load test.

**Limits that still need application or cluster validation (not guaranteed by these docs):**
- Whether in-flight long requests finish within the grace period, and whether the load balancer stops sending traffic in time. (`pod-lifecycle.md:612-632`)
- Spreading and capacity when a zone is lost or a zone's node group is scaled to zero. (`topology-spread-constraints.md:605-619`)
- How long policy enforcement takes to apply, and what happens to ICMP and other protocols, since that depends on the CNI. (`network-policies.md:275-279`, `:362-380`)
- Actual startup time compared with the startup probe budget, and how HPA behaves during the 5-minute CPU initialization period. (`horizontal-pod-autoscale.md:172-178`)
- Whether the database tolerates API Pods restarting and failing over. No Kubernetes document establishes this.