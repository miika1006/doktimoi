# Decision memo: API Deployment production readiness (Kubernetes v1.32 docs)

**Recommendation:** Do not approve the design as proposed. Five of the proposed settings (`maxUnavailable: 2`, default-allow networking, base64 Secrets in Git, a 30-second grace period assumed to be enough, and storage left on the default reclaim policy) either contradict the PDB goal or rely on guarantees the docs do not give. Each finding below is labelled **Guarantee** (documented behaviour), **Config** (a choice the team makes), **Prereq** (something the cluster must provide), or **Not established** (the docs don't say).

---

### 1. PDB `minAvailable: 5` across node failure, drain and rollout
- **Node failure: not protected.** Hardware, VM or partition loss are involuntary disruptions. A PDB cannot prevent them, although they still count against the budget (Guarantee: `docs/concepts/workloads/pods/disruptions.md:26-34, 130-131`). With two Pods per zone, losing one zone leaves 4 Pods, which is below 5.
- **Node drain: protected only through the Eviction API.** `kubectl drain` evicts Pods and retries when an eviction is rejected (`disruptions.md:107-116`). With 6 replicas and a floor of 5, only one Pod can be evicted at a time (same arithmetic as `disruptions.md:118-121`). Deleting Pods or Deployments directly skips the PDB (`disruptions.md:62-65`). Drains can also get stuck when capacity is short (`disruptions.md:212-223`). The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy (Config: `disruptions.md:138-141`).
- **Rolling update: not limited by the PDB.** Pods taken down by a rollout count against the budget, but Deployments are not held back by PDBs (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability may drop to 4 (`docs/concepts/workloads/controllers/deployment.md:1191-1199`).
- **Recommended rollout:** `maxUnavailable: 0` with `maxSurge: 1`. This combination is valid because only *both* being 0 is forbidden (`deployment.md:1194, 1205`). Add `minReadySeconds` so a new Pod must stay ready for a while before it counts as available (`docs/reference/kubernetes-api/workload-resources/deployment-v1.md:75-77`).
- **Inference, not stated in the docs:** the PDB's "intended" count comes from `.spec.replicas` (`disruptions.md:126-128`). If the HPA scales down to 5, an absolute `minAvailable: 5` allows zero evictions and blocks drains. Consider keeping the HPA minimum at 6 or higher, or expressing the PDB as `maxUnavailable: 1`.

### 2. Zone spreading
- **Settings:** use `topologyKey: topology.kubernetes.io/zone`. Nodes that share the same value of that label form one domain (`docs/concepts/scheduling-eviction/topology-spread-constraints.md:117-122`). Use `maxSkew: 1`.
- **`DoNotSchedule` (the default):** the skew limit is measured against the global minimum, and a Pod that would break it is not scheduled (`topology-spread-constraints.md:86-91, 124-126`).
- **`ScheduleAnyway`:** the Pod is still scheduled, with nodes that reduce skew preferred (`:92-93, 126`).
- **Rollouts:** `matchLabelKeys: [pod-template-hash]` makes the spread count each revision separately (`:134-160`).
- **Zone unavailable:** domains are discovered from nodes that currently exist. A zone with no nodes is not considered (`:614-619`). So the scheduler may pack the two remaining zones, or, under `DoNotSchedule`, leave replacements Pending. `minDomains` (only valid with `DoNotSchedule`) treats the global minimum as 0 while fewer domains than that exist (`:107-115`).
- **Not guaranteed:** spread is not maintained when Pods are removed; a scale-down can leave zones unbalanced (`:607-611`).

### 3. Probes for slow startup
- **Startup probe:** point it at the liveness endpoint and size `failureThreshold × periodSeconds` to cover the worst-case startup time. The docs' example gives 30×10 = 300 s (`docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **When the other probes begin:** liveness and readiness are disabled until the startup probe succeeds (`docs/concepts/workloads/pods/pod-lifecycle.md:492-497`). Their `initialDelaySeconds` only starts counting after that (`configure-liveness-readiness-startup-probes.md:398-402`).
- **When traffic stops:** a failing readiness probe removes the Pod from the Service endpoints without restarting it (`pod-lifecycle.md:485-490`; `configure-liveness-readiness-startup-probes.md:419-422`). Readiness keeps running for the container's whole life (`:360-362`).
- **When a container restarts:** a failing liveness or startup probe kills the container after `failureThreshold` consecutive failures, and the restart policy applies (`pod-lifecycle.md:479-483`; `configure-liveness-readiness-startup-probes.md:412-418`).
- **Database dependency:** the database check belongs in readiness, not liveness (`pod-lifecycle.md:524-528`).

### 4. Termination order
- **Sequence:** the Pod is marked Terminating. The preStop hook runs, then SIGTERM is sent, and SIGKILL follows once the grace period expires (`pod-lifecycle.md:584-603, 636-645`).
- **The grace clock covers preStop:** the countdown starts *before* preStop runs (`docs/reference/kubernetes-api/workload-resources/pod-v1.md:1008`). If preStop overruns, the kubelet grants only a one-off 2-second extension (`pod-lifecycle.md:596-601`).
- **Endpoints:** removal from EndpointSlices is evaluated at the same time as shutdown begins. Terminating endpoints are marked `ready: false`, with a separate `serving` condition (`pod-lifecycle.md:612-632`).
- **Is 30 seconds guaranteed? No.** 30 s is only the default (`pod-lifecycle.md:594`). Any request still running at expiry is killed. Set the grace period from the measured longest request plus the preStop delay.

### 5. Resources
- **Requests** drive scheduling and are reserved for the container (`docs/concepts/configuration/manage-resources-containers.md:18-23`).
- **CPU limit:** enforced by throttling, a hard cap (`:43-46`).
- **Memory limit:** enforced reactively by OOM kill under memory pressure (`:48-53`).
- **Limit without request:** the limit is copied as the request (`:63-66`).
- **HPA impact:** HPA utilization is measured as a share of the request. If any container lacks a CPU request, utilization is undefined and the HPA takes no action on that metric (`docs/tasks/run-application/horizontal-pod-autoscale.md:89-102, 271-274`). CPU requests on every container are therefore required.

### 6. HPA behaviour
- **Formula:** `ceil(current × currentMetric/desiredMetric)`, with a 0.1 tolerance (`horizontal-pod-autoscale.md:131-147`).
- **Pods that are ignored or set aside:** Pods being deleted are ignored and failed Pods discarded. Pods with missing metrics are set aside. For CPU, not-yet-ready Pods are set aside too (`:153-165`), using a 30 s readiness delay and a 5-minute CPU initialization window (`:167-178`).
- **How the ratio is dampened:** missing metrics are assumed to be 100% of target on scale-down and 0% on scale-up. Not-yet-ready Pods are assumed to be 0% on scale-up. If the recomputed ratio reverses direction or falls within tolerance, nothing happens (`:183-197`).
- **Other reasons scaling differs from the raw ratio:** status reports the *original* average (`:199-202`). The largest recommendation seen in the last 5 minutes is used for scale-down (`:213-218`). Metrics also require the aggregation layer and metrics-server to be installed (Prereq: `:352-361`).
- **Slow startup:** expect a delay before new Pods' CPU counts toward scaling decisions.

### 7. Least-privilege networking
- **CNI support:** NetworkPolicy does nothing without a network plugin that implements it (Prereq: `docs/concepts/services-networking/network-policies.md:47-49`).
- **Isolation:** Pods are open by default. Ingress and egress isolation are separate, and each starts once any policy selecting the Pod lists that direction (`:53-73`).
- **Policies are additive:** allowed traffic is the union of all applicable policies (`:75-77`).
- **Both ends must agree:** a connection needs the source's egress *and* the destination's ingress to allow it (`:79-81`).
- **Plan:** deploy default-deny for both ingress and egress (`:254-262`; `docs/concepts/security/security-checklist.md:54-58`). Then allow Service ingress from the callers only, and API egress to the database only.
- **DNS:** a deny-all egress policy blocks DNS lookups unless you allow them explicitly. My searches found no DNS-specific guidance in the corpus (**Not established**), so the DNS egress rule must be tested.
- **Other limits:** traffic to and from the Pod's own node is always allowed (`:35-36`). Only TCP, UDP and SCTP are guaranteed to be filtered (`:275-279`).

### 8. Secrets
- **Base64 is not protection.** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them (`docs/concepts/configuration/secret.md:35-37`).
- **Encryption at rest:** without `--encryption-provider-config`, or with `identity` as the first provider, there is no encryption at rest (`docs/tasks/administer-cluster/encrypt-data.md:55-66`).
- **RBAC:** required steps are encryption at rest, least-privilege RBAC, limiting Secrets to specific containers, and optionally an external secret store (`secret.md:42-48`). `list` and `watch` also reveal Secret contents, not just `get` (`docs/concepts/security/rbac-good-practices.md:93-98`).
- **Pod creation matters:** anyone who can create Pods or Deployments can read any Secret in the namespace (`secret.md:38-40`). They can also act as any ServiceAccount there (`rbac-good-practices.md:100-108`).
- **Git:** remove the Secret values from Git.

### 9. Storage reclaim policy
- **Existing PVs are not changed.** Dynamically provisioned PVs take the class's `reclaimPolicy`, which defaults to `Delete` (`docs/concepts/storage/storage-classes.md:126-135`). Changing it later requires editing or patching each existing PV (`docs/concepts/storage/persistent-volumes.md:205-210`).
- **Retain:** after the PVC is deleted, the PV becomes "Released" and the data stays. Reclaiming it is manual (`persistent-volumes.md:185-199`).
- **Delete:** removes both the PV and the backing storage asset (`:201-206`).
- **PVC deletion vs StatefulSet deletion or scaling:** `persistentVolumeClaimRetentionPolicy` (`whenDeleted` and `whenScaled`, both default `Retain`) applies only when a StatefulSet is deleted or scaled down. It does not apply when a Pod is replaced after a node failure (`docs/concepts/workloads/controllers/statefulset.md:391-423`). The PV reclaim policy applies once a PVC is actually deleted.
- **For the database:** use `Retain`.

### 10. Prioritized rollout and validation checklist
1. Confirm prerequisites: NetworkPolicy-capable CNI, metrics-server, and encryption at rest (`network-policies.md:47-49`; `horizontal-pod-autoscale.md:352-361`; `encrypt-data.md:61-66`).
2. Secrets: remove them from Git, apply least-privilege RBAC and restrict who can create workloads (`secret.md:42-48`; `rbac-good-practices.md:100-120`).
3. Storage: set `Retain` and patch existing PVs (`persistent-volumes.md:205-210`).
4. Rollout: `maxUnavailable: 0`, `maxSurge: 1`, `minReadySeconds`; PDB with `AlwaysAllow` and the HPA-minimum check (§1).
5. Zone spread: `maxSkew: 1` by zone; decide between `DoNotSchedule` and `ScheduleAnyway` (§2).
6. Probes and a grace period sized from measurements (§3–4).
7. CPU and memory requests and limits (§5).
8. Default-deny policies plus allow rules, with connectivity tests (§7).

**Limits that still need application or cluster validation** (none of these are guaranteed by the docs):
- Actual worst-case startup time and longest request duration.
- Whether the application drains cleanly on SIGTERM or preStop.
- Whether DNS and database egress still work under deny-all.
- Whether there is enough spare capacity to absorb a lost zone.
- Node-autoscaler awareness of zones with no nodes (`topology-spread-constraints.md:614-623`).
- Whether the storage driver supports `Delete`/`Retain` as expected.
- Whether the HPA responds acceptably under real metric delays.
- Which tools in the cluster drain nodes through the Eviction API rather than deleting Pods directly (`disruptions.md:58-60, 107-109`).