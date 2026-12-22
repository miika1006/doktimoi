Searches are done. I'm writing the memo from the evidence I found.

# Decision memo: API Deployment (6 replicas, 3 zones) on Kubernetes v1.32

**Overall verdict:** Don't approve the design as proposed. Three proposals conflict with what the docs say: the PDB with maxUnavailable 2, Secrets kept only as base64 in Git, and default-allow networking. Each item below is labelled as a **Guarantee** (the docs promise it), **Config** (a setting we choose), **Prereq** (a prerequisite) or **Gap** (the docs don't establish it).

---

### 1. Does minAvailable: 5 guarantee five available replicas?

No, it only holds in one of the three cases.

- **Node failure (involuntary):** No protection. "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:130-131`).
- **Node drain (voluntary):** Yes, if the tooling uses the Eviction API. A PDB limits how many replicas are down at once from voluntary disruptions. `kubectl drain` retries rejected evictions until it succeeds or hits a timeout (`disruptions.md:99-120`). With 6 replicas and minAvailable 5, only one Pod can be evicted at a time. Evicted Pods still get their termination grace period (`disruptions.md:143-145`).
  - Drains can stall. The default eviction policy waits for Pods to become healthy, and the docs recommend `AlwaysAllow` (`disruptions.md:138-141`).
  - Requiring zero voluntary evictions makes a drain hang forever (`tasks/run-application/configure-pdb.md:157-161`). Slow startup makes each drain step take longer.
- **Rolling update:** No protection. Deployments "are not limited by PDBs when doing rolling upgrades"; update behaviour is set in the workload spec instead (`disruptions.md:133-136`).
  - **Config:** maxUnavailable: 2 lets availability drop to 4 of 6 (`concepts/workloads/controllers/deployment.md:1191-1199`).
  - **Recommendation:** set `maxUnavailable: 0` with `maxSurge: 1` (or more). This is allowed because maxUnavailable can be 0 when maxSurge isn't 0 (`reference/kubernetes-api/workload-resources/deployment-v1.md:101,106-108`).
  - Keep minAvailable 5 for drains, and add `unhealthyPodEvictionPolicy: AlwaysAllow`.

### 2. Spreading replicas across zones

- **How it works:** Use `topologySpreadConstraints` with `topologyKey` set to the zone node label and `maxSkew: 1`.
  - Under `DoNotSchedule`, maxSkew is the largest allowed difference between a zone's matching Pod count and the global minimum.
  - Under `ScheduleAnyway`, the scheduler only prefers placements that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:82-94`).
  - `minDomains` can only be used with `DoNotSchedule` (`:107-108`).
- **Trade-off when a zone is down:** `DoNotSchedule` keeps the spread even but can leave replacement Pods Pending. `ScheduleAnyway` keeps capacity up but lets the spread drift. Treat this as an inference from the definitions above.
- **Gaps:**
  - The constraints aren't re-checked when Pods are removed, so scaling down can leave zones unbalanced.
  - The scheduler only knows about zones that currently have nodes, so a node group scaled to zero is invisible to it (`:607-623`).
- **Recommendation:** `maxSkew: 1` with `DoNotSchedule`, plus a node autoscaler that understands topology.

### 3. Probes for slow startup

- **startupProbe:** While it is defined, all other probes are disabled until it succeeds. If it fails, the container is killed and handled by its restart policy (`concepts/workloads/pods/pod-lifecycle.md:492-497`). Set `failureThreshold × periodSeconds` to cover the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-320`).
- **readinessProbe:** When it fails, the Pod's IP is removed from the Service's endpoints, so traffic stops. Readiness counts as `Failure` before the initial delay (`pod-lifecycle.md:485-490`).
- **livenessProbe:** When it fails, the kubelet kills and restarts the container (`pod-lifecycle.md:480-483`).
- **Design:** readiness and liveness checks both start only after the startup probe succeeds. Use a conservative liveness probe so that slow, long requests don't cause restarts.

### 4. Termination order — is 30 seconds enough?

1. The Pod is marked Terminating and the kubelet starts shutdown (`pod-lifecycle.md:584-589`).
2. **preStop** runs first. It uses up the same grace period. If it is still running when the period expires, the kubelet adds a one-time 2-second extension (`:591-601`).
3. **SIGTERM** is then sent to each container's PID 1, in no particular order (`:603-610`).
4. **SIGKILL** goes to any process still running once the grace period has expired (`:574-576`).
5. **Endpoints (at the same time as step 1):** the endpoint is kept but marked terminating, with `ready` set to false, so load balancers stop sending regular traffic. The `serving` condition shows whether the Pod could still serve during draining (`:612-632`; `concepts/services-networking/endpoint-slices.md:88-89,104-108`).

**No, 30 seconds is not guaranteed to finish requests.** It is only the default (`:594-595`). If preStop needs longer, you must raise `terminationGracePeriodSeconds` (`:598-601`). **Gap:** request durations are specific to this application, so the grace period has to be sized from measured worst-case request time.

### 5. Resources and HPA

- **CPU limits** are enforced by throttling: a hard limit the container can't exceed (`concepts/configuration/manage-resources-containers.md:36-46`).
- **Memory limits** are enforced reactively with OOM kills, and only when the kernel detects memory pressure (`:48-54`).
- **Requests** can be exceeded when the node has spare capacity (`:29-34`).
- **Utilization-based HPA** measures usage as a ratio to the request, so CPU requests "should be specified" (`tasks/run-application/horizontal-pod-autoscale.md:257-276`). Without a CPU request, utilization has no denominator. That is an inference: these excerpts don't state exactly how the controller behaves in that case (**Gap**).
- Pod utilization is summed across all containers, which can hide one busy container (`:277-281`).

### 6. How HPA treats missing metrics and not-yet-ready Pods

- **Pods set aside:** Pods being deleted are ignored, and failed Pods are discarded. Pods with missing metrics are set aside. For CPU, so are not-yet-ready Pods (`horizontal-pod-autoscale.md:154-165`).
- **What counts as "not yet ready":** controlled by the initial-readiness-delay setting (default 30 seconds) and the CPU-initialization-period setting (default 5 minutes) (`:167-179`).
- **Conservative recalculation:** Pods with missing metrics are assumed to use 100% of target when scaling down and 0% when scaling up. Not-yet-ready Pods are assumed to use 0% when scaling up (`:181-192`).
- **Why the result differs from the raw ratio:**
  - No action is taken if the direction reverses or the ratio is within the tolerance (default 0.1) (`:144-147,194-198`).
  - The status still reports the original average (`:199-202`).
  - Scaling down uses a 300-second stabilization window. Scaling up has none and is capped at 4 Pods or 100% every 15 seconds (`:480-486`).
- **Effect here:** slow-starting Pods will damp scale-up.

### 7. Least-privilege networking

- **Isolation is per direction:** ingress and egress isolation are separate. A Pod becomes isolated in a direction when any policy that selects it lists that direction in `policyTypes`. Allowed traffic then combines additively, as a union with no ordering (`concepts/services-networking/network-policies.md:51-75`).
- **Both ends must allow:** the source's egress policy and the destination's ingress policy (`:77-81`).
- **Baseline:** start with a namespace default-deny for ingress and egress (`:216-222,236-242,256-262`). Then allow ingress to the API from its callers, and egress only to the database port and DNS.
- **DNS:** the DNS Service is `kube-dns` on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:160-174`). Allowing it explicitly is an inference, since the egress rules match both `to` and `ports` (`network-policies.md:120-122`).
- **Prereq:** the CNI plugin must support NetworkPolicy. Without one, a policy has no effect (`:47-49`; `concepts/security/security-checklist.md:54-58`).

### 8. Secrets

- **Base64 is not enough.** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them (`concepts/configuration/secret.md:35-40`). Keeping base64 Secrets in Git is equivalent to plaintext. That is an inference: the docs treat base64 only as an encoding (`secret.md:245-248`).
- **Encryption at rest:** enable it for Secrets. It is separate from, and adds to, encryption of etcd or the host filesystem (`tasks/administer-cluster/encrypt-data.md:12-17`).
- **Restrict Pod creation in RBAC:** anyone who can create a Pod or a workload (such as a Deployment) in a namespace can read every Secret there, and can act as any ServiceAccount there (`secret.md:38-40`; `concepts/security/rbac-good-practices.md:102-108`).

### 9. Reclaim policy and storage

- **StorageClass changes don't reach existing PVs.** A dynamically provisioned PV gets the class's `reclaimPolicy` when it is created (default `Delete`) (`concepts/storage/storage-classes.md:128-135`). Existing PVs must be edited or patched individually (`concepts/storage/persistent-volumes.md:203-210`). My inference is that changing the class doesn't change existing PVs.
- **Retain vs Delete:**
  - `Retain`: when the PVC is deleted, the PV becomes "released" and its data stays until an admin cleans it up manually (`persistent-volumes.md:187-199`).
  - `Delete`: removes both the PV and the external storage asset (`:203-206`).
- **StatefulSet deletion and scaling:** deleting or scaling down a StatefulSet doesn't delete its volumes (`tutorials/stateful-application/cassandra.md:241-247`; `tasks/run-application/run-replicated-stateful-application.md:457-463`). Deleting the PVCs can delete the volumes, depending on the reclaim policy (`cassandra.md:245-247`).
- **PVC retention policy:** `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`, both default `Retain`) needs the `StatefulSetAutoDeletePVC` feature gate (`concepts/workloads/controllers/statefulset.md:391-415`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-143`).
- **For the database:** use `Retain` for production data.

### 10. Prioritized rollout and validation checklist

1. **Critical:** Move Secrets out of Git, turn on encryption at rest, and restrict who can create Pods or workloads (Q8).
2. **Critical:** Change the rollout to `maxUnavailable: 0` / `maxSurge: 1`. Keep minAvailable 5 and add `AlwaysAllow` (Q1).
3. **Critical:** Confirm the CNI supports NetworkPolicy, then apply default-deny plus allows for callers, the database and DNS. Test both ends of each connection (Q7).
4. **High:** Add startup, readiness and liveness probes, and size the startup budget from the worst startup time you measure (Q3).
5. **High:** Measure the longest request time, then set preStop and `terminationGracePeriodSeconds` to fit it (Q4).
6. **High:** Set CPU requests on every container, size memory limits, and tune HPA with the 300-second scale-down window in mind (Q5–6).
7. **Medium:** Add zone spread constraints and use a topology-aware node autoscaler (Q2).
8. **Medium:** Patch existing PVs to `Retain`, and check the database volumes' reclaim policies and PVC handling (Q9).

**Not guaranteed by these docs — still needs testing:**
- (a) Availability during node or zone failure: PDBs don't cover it, and Pods may stay Pending with `DoNotSchedule`.
- (b) Whether in-flight long requests actually finish within the grace period.
- (c) Startup time, and whether the probe thresholds match it.
- (d) That the CNI actually enforces the network policies.
- (e) Whether the CSI driver supports Delete or Retain and topology-aware provisioning.
- (f) Capacity during a drain while slow-starting Pods are still becoming ready.
- (g) How HPA behaves if a container has no CPU request.