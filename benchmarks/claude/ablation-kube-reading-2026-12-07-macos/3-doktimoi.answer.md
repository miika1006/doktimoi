# Decision memo: production readiness review of the six-replica API (Kubernetes v1.32 docs)

**Verdict: do not approve the design as written.** Four parts of it conflict with what the docs say: the PDB and rollout settings together, default-allow networking, Secrets kept in Git with only base64 encoding, and the default reclaim policy for dynamic storage. Several other parts depend on prerequisites that still need to be checked. All paths below are relative to `docs/`.

Labels used: **[G]** documented guarantee · **[C]** configuration choice · **[P]** prerequisite · **[N]** the docs do not establish this · *Inference* means my reasoning, not a quote.

---

### 1. Does the PDB keep five replicas available?

- **Node failure: no.** A node failure is an involuntary disruption. PDBs cannot prevent these, although they still count against the budget (`concepts/workloads/pods/disruptions.md:21-35`, `:130-131`). The docs state plainly that a budget "does not truly guarantee" the minimum, because a node can fail while the workload is already at minimum size (`tasks/run-application/configure-pdb.md:148-155`). Pods on an unreachable node stay bound for 300 s by default because of tolerations added automatically (`concepts/scheduling-eviction/taint-and-toleration.md:275-283`). If a whole zone fails, two of the six Pods are lost (*inference*).
- **Node drain: yes, as long as the tool uses the Eviction API.** `kubectl drain` evicts Pods and retries rejected evictions (`disruptions.md:107-116`). With six replicas and `minAvailable: 5`, only one eviction is allowed at a time (`disruptions.md:118-121`; `configure-pdb.md:131-132`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:61-64`). The default `IfHealthyBudget` policy can stall a drain when Pods are unhealthy, so `AlwaysAllow` is recommended (`disruptions.md:139-142`; `reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:81-93`).
- **Rolling update: no.** Deployments are not limited by PDBs during rolling updates (`disruptions.md:133-137`). With `maxUnavailable: 2`, availability can drop to `replicas − 2` = 4 (`concepts/workloads/controllers/deployment.md:1191-1200`).

**Recommendation [C]:**
- Rollout: `maxUnavailable: 0` with `maxSurge: 1` (or 2). `maxUnavailable` cannot be 0 unless `maxSurge` is non-zero (`deployment.md:1194-1195`, `:1202-1206`). Expect extra resource use while old Pods are terminating (`deployment.md:327-332`).
- PDB: express it as `maxUnavailable: 1`. The docs recommend this form because it adjusts automatically when the replica count changes (`configure-pdb.md:174-176`), and the HPA will change the count.

### 2. Spreading replicas across zones

Settings and their meaning:
- **`topologyKey: topology.kubernetes.io/zone`.** Each value of this node label is one domain, and nodes without the label are skipped (`concepts/scheduling-eviction/topology-spread-constraints.md:118-122`, `:291-293`).
- **`maxSkew: 1`.** This is the largest allowed difference between a domain's Pod count and the global minimum (`:83-91`).
- **`whenUnsatisfiable: DoNotSchedule`** (the default). The Pod stays Pending rather than worsen the skew (`:124-126`, `:293-295`). The scheduler can leave an existing imbalance in place but will not make it worse (`reference/kubernetes-api/workload-resources/pod-v1.md:230-235`).
- **`ScheduleAnyway`.** The scheduler only gives preference to placements that reduce skew (`topology-spread-constraints.md:92-93`).
- **`matchLabelKeys: [pod-template-hash]`.** This scopes the spread calculation to one revision during rollouts (`:150-160`).

Recommended spec **[C]:** a zone constraint with `maxSkew: 1` and `DoNotSchedule`, plus a hostname constraint with `ScheduleAnyway`.

**When a zone is unavailable [N/limit]:**
- Constraints are not re-checked when Pods are removed, so scale-down can leave the spread uneven (`:605-610`).
- The scheduler learns about zones only from existing nodes. A zone whose nodes are all gone, or scaled to zero, is not counted until it has a node again (`:614-623`).
- With `DoNotSchedule`, replacement Pods may stay Pending, depending on the counts at that moment (*inference* from `:293-295`).
- The docs do not say whether the two surviving zones can carry the full load. That has to be tested.

### 3. Probes for slow startup

- **startupProbe.** While it runs, all other probes are disabled. If it fails, the kubelet kills the container (`concepts/workloads/pods/pod-lifecycle.md:494-498`). Size `failureThreshold × periodSeconds` to the worst-case startup time; for example, 30 × 10 s gives 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **readinessProbe.** A failure removes the Pod's IP from the Service endpoints, which stops traffic but does not restart the container. Readiness starts as `Failure` until the initial delay has passed (`pod-lifecycle.md:486-491`).
- **livenessProbe.** A failure kills the container, which then follows its restart policy (`pod-lifecycle.md:480-484`). Liveness begins only after the startup probe has succeeded once (`configure-liveness-readiness-startup-probes.md:343-346`).

The right thresholds depend on this application and are not given by the docs **[N]**. A liveness check should not depend on the database (*inference*).

### 4. Termination order, and whether 30 seconds is enough

1. The Pod is marked Terminating with a deadline (`pod-lifecycle.md:584-590`).
2. The `preStop` hook runs. The grace-period clock is already running at this point (`reference/kubernetes-api/workload-resources/pod-v1.md:1700-1701`). If the hook outlasts the grace period, there is one 2-second extension (`pod-lifecycle.md:592-600`).
3. SIGTERM is sent to process 1, or the image's STOPSIGNAL if it sets one. Containers receive it in no guaranteed order (`pod-lifecycle.md:572`, `:603-610`).
4. At the same time, the endpoints stay in the EndpointSlice but with `ready=false`, so load balancers stop sending normal traffic to them. `serving` still reports actual readiness (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:86-117`).
5. When the grace period expires, SIGKILL is sent and the Pod object is removed (`pod-lifecycle.md:636-645`).

**Is 30 seconds guaranteed? No.** It is only the default (`pod-lifecycle.md:594`). Requests longer than the grace period minus the `preStop` time will be killed.

**Recommendation [C]:** set `terminationGracePeriodSeconds` to at least the `preStop` time plus the longest request plus a margin (`pod-lifecycle.md:598-600`).

### 5. Resources

- Usage above the request is allowed. CPU limits are enforced by throttling, and memory limits by OOM kills, which happen reactively under memory pressure (`concepts/configuration/manage-resources-containers.md:27-53`).
- If only a limit is set, the request defaults to that limit (`:62-66`).
- CPU limits "can have unintended effects on auto-scaling". A memory limit higher than the request can expose the node to OOM issues (`concepts/security/security-checklist.md:142-152`).
- **HPA:** if any container lacks a CPU request, utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).

**Recommendation [C]:** set CPU and memory requests on every container, including sidecars.

### 6. HPA behaviour

- **Formula:** `ceil(current × currentMetric/desiredMetric)`, with no action inside a tolerance of 0.1 (`horizontal-pod-autoscale.md:129-148`).
- **Ignored and set-aside Pods:** Pods being deleted are ignored and failed Pods are discarded. Pods with missing metrics, and unready Pods (for CPU), are set aside (`:150-165`).
- **Not-yet-ready Pods:** two settings decide which Pods count as not yet ready. A Pod that became ready within 30 s of starting counts as not yet ready (`--horizontal-pod-autoscaler-initial-readiness-delay`). Any ready transition within the first 5 minutes counts as the first one (`--horizontal-pod-autoscaler-cpu-initialization-period`) (`:167-179`).
- **Missing metrics:** these are assumed to be 100% of target when scaling down and 0% when scaling up. Not-yet-ready Pods are assumed to be at 0%. If the recalculation reverses the scaling direction or falls within the tolerance, the HPA does nothing (`:184-197`).
- **Scale-down stabilization:** the default window is 300 s, and the HPA uses the highest desired value seen in that window (`:433-453`, `:455-486`).

All of these explain why actual scaling can differ from the raw ratio. The HPA also depends on Metrics Server, which has to be deployed separately **[P]** (`:114-118`). The slow startup interacts with these readiness windows, so it needs to be tested.

### 7. Least-privilege networking

- **Isolation:** Pods are non-isolated by default. A policy that selects a Pod with `Ingress` or `Egress` in its `policyTypes` isolates that direction. Allowed rules are combined as a union, so policies never conflict (`concepts/services-networking/network-policies.md:51-77`).
- **Both ends:** a connection needs the source's egress policy and the destination's ingress policy to allow it (`:79-81`).
- **Node traffic:** traffic to and from a Pod's own node is always allowed (`:33-35`).

**Plan [C]:**
1. Default-deny all traffic in the namespace (`:254-262`).
2. Allow ingress only from the Service's clients.
3. Allow egress to the database's selector and port.
4. Allow egress to DNS. The docs recommend a DNS allowance alongside default-deny (`concepts/security/multi-tenancy.md:217-221`).
5. Allow ingress on the database side as well.

When `policyTypes` is omitted, `Egress` is set only if the policy has egress rules (`reference/kubernetes-api/policy-resources/network-policy-v1.md:64-66`).

**Prerequisite [P]:** the CNI plugin must enforce NetworkPolicy. If it does not, policies are silently ignored (`network-policies.md:17`, `:92-95`; `multi-tenancy.md:232-234`). Only TCP, UDP and SCTP are guaranteed to be filtered (`network-policies.md:266-279`).

### 8. Secrets

Base64 is not protection. Secrets are stored unencrypted in etcd by default, and anyone with API or etcd access can read them (`concepts/configuration/secret.md:35-40`).

Required steps **[C]** (`secret.md:42-49`):
- Enable encryption at rest. A KMS provider is preferred, because a raw key in the config file improves security only moderately (`tasks/administer-cluster/encrypt-data.md:355-366`).
- Grant least-privilege RBAC. `list` and `watch` also reveal Secret contents (`concepts/security/rbac-good-practices.md:93-98`).
- Restrict which containers can access each Secret.
- Consider an external Secret store.

Permission to create Pods or Deployments in a namespace effectively grants read access to every Secret and ServiceAccount in it (`secret.md:37-40`; `rbac-good-practices.md:100-120`).

*Inference:* encryption at rest does not protect copies kept in Git. The Git workflow must change; the docs say nothing specific about Git **[N]**.

### 9. Storage reclaim policy

- **Where the policy comes from:** a dynamically provisioned PV takes its reclaim policy from the StorageClass, and the default is `Delete` (`concepts/storage/storage-classes.md:126-132`). StorageClass fields are applied at provisioning time (`:34-37`). *Inference:* changing the class does not rewrite existing PVs; they must be patched one by one (`concepts/storage/persistent-volumes.md:201-210`).
- **Retain:** after the PVC is deleted, the PV becomes "released" and the data stays. Reclaiming it is a manual process (`persistent-volumes.md:177-199`).
- **Delete:** both the PV and the external storage asset are removed (`:201-205`).
- **PVC deletion:** a PVC still in use by a Pod is protected from removal until no Pod uses it (`:123-139`).
- **StatefulSet deletion or scale-down:** this keeps PVCs by default (`concepts/workloads/controllers/statefulset.md:47-53`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) applies only to deletion and scale-down, not to node failure (`:387-422`).

This API is a Deployment, so those StatefulSet rules apply to the database tier only.

### 10. Prioritized checklist

1. **Security:** turn on encryption at rest with KMS, remove plaintext Secrets from Git, tighten RBAC (including who can create Pods), and apply default-deny NetworkPolicies with DNS and database allowances. Confirm the CNI enforces them.
2. **Data:** set the storage class to `reclaimPolicy: Retain` and patch existing PVs; confirm the database's PVC retention policy.
3. **Rollout:** set the Deployment to `maxSurge: 1` with `maxUnavailable: 0`, and the PDB to `maxUnavailable: 1` with `AlwaysAllow` for unhealthy Pods.
4. **Probes and termination:** add the startup, readiness and liveness probes, and size the grace period plus `preStop` to the longest request.
5. **Requests:** set requests on every container; review whether CPU limits are needed.
6. **Placement:** add the zone spread constraint and verify the zone labels on nodes.
7. **Validation:** run a drain test, a rollout under load, a zone-failure drill and an HPA load test.

**Still unproven by these documents [N]:**
- Whether four Pods (one zone lost) can handle peak load.
- The worst-case startup time and the longest request duration.
- Whether the CNI enforces policies, including any DNS and egress details specific to the cluster.
- Whether the node autoscaler is aware of zones (`topology-spread-constraints.md:620-623`).
- Whether clients and the database tolerate connection drains.
- Whether the HPA reacts quickly enough given the 5-minute CPU initialization window.