# Decision memo: production review of the six-replica API on Kubernetes v1.32

**Verdict:** Don't approve the design as proposed. Five parts need to change first: the PDB/rollout combination, the shutdown timing, the open network, the Secrets in Git, and the storage reclaim policy. Spreading across zones and autoscaling can work, but only once the settings below are in place and tested. All paths are relative to `docs/`.

---

### 1. PDB `minAvailable: 5`: what it actually guarantees

A PDB only limits voluntary disruptions that go through the Eviction API (`concepts/workloads/pods/disruptions.md:100-110`).

- **Node failure (involuntary):** No guarantee. "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:131-132`). Hardware failure, a kernel panic, a network partition and out-of-resources eviction are all involuntary (`disruptions.md:29-34`). The PDB doesn't hold even for scheduler preemption, where respecting it is only best effort (`concepts/scheduling-eviction/pod-priority-preemption.md:230-238`).
- **Node drain:** This is the case the PDB covers. `kubectl drain` evicts Pods and keeps retrying requests that were rejected (`disruptions.md:112-117`). With 6 replicas and a budget of 5, one Pod can be evicted at a time (by analogy with `disruptions.md:119-122`). By default an unhealthy Pod blocks the drain until it is healthy again, and the docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:139-142`).
- **Rolling update:** No guarantee. Deployments "are not limited by PDBs when doing rolling upgrades", although those Pods still count against the budget (`disruptions.md:134-137`). So `maxUnavailable: 2` can legitimately drop availability to 4.

**Recommendation:** use `maxUnavailable: 0` with `maxSurge: 1`. `maxUnavailable` may be 0 as long as `maxSurge` isn't 0, and its default is 25% (`concepts/workloads/controllers/deployment.md:1189-1194`). Expect extra Pods during the rollout, because terminating Pods aren't counted as available (`deployment.md:327-332`). Set the PDB's unhealthy-Pod eviction policy to `AlwaysAllow`. Keep spare capacity so evicted Pods can be rescheduled straight away (`tutorials/stateful-application/zookeeper.md:1150-1153`).

### 2. Spreading replicas across zones

- **`topologyKey`:** a node-label key. Each distinct label value is one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`). Nodes without the label are skipped (`:292-295`).
- **`maxSkew`:** the largest allowed difference between a domain's count of matching Pods and the global minimum (`:86-92`).
- **`DoNotSchedule` vs `ScheduleAnyway`:** `DoNotSchedule` (the default) leaves a Pod pending rather than break the constraint. `ScheduleAnyway` only prefers placements that reduce skew (`:124-126`, `:292-295`). If you configure nothing, the cluster default is `ScheduleAnyway` with zone `maxSkew: 5` (`:532-547`). That is far too loose for 6 Pods in 3 zones.

**Recommendation:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, `whenUnsatisfiable: DoNotSchedule`, which gives 2/2/2. Consider adding a hostname constraint as well.

**When a zone is unavailable:** constraints that can't all be met leave Pods `Pending` (`:413-420`). `minDomains` (only with `DoNotSchedule`) treats the global minimum as 0 when there are fewer eligible domains than required (`:107-115`). The docs don't spell out exactly how a failed zone affects skew. Treat this as something to test: with `DoNotSchedule` you may end up with fewer than 6 running replicas, and the PDB can't stop that, because a zone failure is involuntary.

### 3. Probes for slow startup

- **Startup probe:** while it is running, the liveness and readiness probes are disabled. If it fails, the container is killed and restarted (`concepts/workloads/pods/pod-lifecycle.md:492-497`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35`). Size `failureThreshold × periodSeconds` to cover the worst-case startup time (`…-probes.md:313-319`), for example 30×10s (`:322-340`). The liveness and readiness initial delays only start counting after the startup probe succeeds (`:398-402`).
- **Readiness probe (controls traffic):** if it fails, the Pod's IP is removed from Service endpoints and the container is not restarted (`pod-lifecycle.md:485-490`; `…-probes.md:419-422`). Before the initial delay, readiness defaults to `Failure` (`pod-lifecycle.md:488-489`).
- **Liveness probe (controls restarts):** after `failureThreshold` consecutive failures (default 3), the container is restarted (`…-probes.md:412-418`; `pod-lifecycle.md:479-483`).

Use a cheap liveness check so that slow requests don't cause restarts. The thresholds themselves have to be measured against the real application.

### 4. Termination order: is 30 seconds enough?

1. The Pod is marked Terminating. The kubelet runs `preStop`, and the default grace period is 30s (`pod-lifecycle.md:584-594`). The grace-period clock is already running while `preStop` runs.
2. If `preStop` overruns, the kubelet allows a single 2-second extension. If `preStop` needs longer, you must raise `terminationGracePeriodSeconds` (`:596-601`).
3. SIGTERM is sent to PID 1 in each container, in arbitrary order (`:603-610`).
4. At the same time, the control plane starts removing the Pod from EndpointSlices. Terminating endpoints show `ready=false`, with `serving` showing actual readiness (`:612-631`; `concepts/services-networking/endpoint-slices.md:110-124`).
5. When the grace period ends, SIGKILL is sent (`pod-lifecycle.md:635-640`).

**Thirty seconds is not guaranteed to finish requests.** Set `terminationGracePeriodSeconds` to at least the longest request time plus `preStop` time plus a margin. The application must handle SIGTERM by finishing the requests it already has. Evictions also use this setting (`disruptions.md:144-146`).

### 5. Resources

- **CPU limits** are throttled: a hard cap enforced by the kernel (`concepts/configuration/manage-resources-containers.md:42-46`).
- **Memory limits** are enforced by OOM kills, reactively and only under memory pressure (`:48-53`).
- **No memory limit** means memory use is unbounded and the container is more likely to be OOM-killed (`tasks/configure-pod-container/assign-memory-resource.md:304-309`).
- **HPA utilization** is calculated as a percentage of the request. If any container in the Pod has no CPU request, the Pod's utilization is undefined and the HPA does nothing for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).

So CPU requests on every container, including sidecars, are a prerequisite for this HPA.

### 6. HPA behaviour

- **Ignored Pods:** Pods with a deletion timestamp are ignored and failed Pods are discarded (`horizontal-pod-autoscale.md:154-158`).
- **Missing metrics:** these Pods are set aside. The average is then recomputed assuming 100% of target when scaling down and 0% when scaling up (`:160-161`, `:183-186`).
- **Not-yet-ready Pods:** for CPU, these Pods are set aside too (`:163-165`). The initial readiness delay defaults to 30s and the CPU initialization period to 5 minutes (`:167-180`). If a scale-up was due, not-yet-ready Pods are counted as 0%, which dampens it further (`:188-191`).
- **Why scaling differs from the raw ratio:** if the recomputed ratio reverses direction or falls within tolerance, nothing happens (`:193-197`). Tolerance defaults to 0.1 (`reference/command-line-tools-reference/kube-controller-manager.md:550-555`). The status still reports the original, unadjusted utilization (`horizontal-pod-autoscale.md:199-202`).
- **Downscale stabilization:** the default window is 300s (`:461-482`).

Slow startup combined with these rules means scale-up will lag behind load.

### 7. Least-privilege networking

- **Default:** with no policies in a namespace, all ingress and egress is allowed (`concepts/services-networking/network-policies.md:208-212`).
- **Start from default deny:** add a default-deny policy for both ingress and egress (`:254-262`).
- **Allow lists:** then add allow rules for the ingress source to the API, the API to the database port, and the API to DNS. Cluster DNS is on 53/UDP and 53/TCP (`tutorials/services/connect-applications-service.md:221-232`).
- **Additive policies:** policies never conflict. What is allowed is the union of all applicable policies (`network-policies.md:73-77`). A single broad allow-all rule therefore cancels any denial in that direction (`:224-252`).
- **Both ends of a connection:** the source's egress and the destination's ingress must both allow it (`:79-81`).
- **CNI support:** without a network plugin that supports NetworkPolicy, the policies have no effect (`:45-49`). `endPort` also depends on the plugin (`:301-307`). Deny is only guaranteed for TCP, UDP and SCTP (`:275-279`).

### 8. Secrets

Base64 encoding is not protection. Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and anyone allowed to create Pods, or even Deployments, in the namespace can read every Secret there (`concepts/configuration/secret.md:35-41`).

What to do:
- Enable encryption at rest, apply least-privilege RBAC, restrict which containers can access each Secret, and consider an external secret store (`secret.md:42-48`; `concepts/security/security-checklist.md:255-257`).
- Existing data stays unencrypted until it is rewritten (`tasks/administer-cluster/encrypt-data.md:139-143`).
- Remove the `identity` provider once migration is done (`tasks/administer-cluster/kms-provider.md:334-335`).
- Treat permission to create workloads as Secret access and as service-account access (`concepts/security/rbac-good-practices.md:100-108`).
- Take the Secrets out of Git. This is an inference: base64 in Git means plaintext for anyone who can read the repository.

### 9. Storage reclaim policy

- **Defaults:** dynamically provisioned PVs take the StorageClass's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`).
- **Changing the policy on existing PVs:** the docs say that if the class doesn't match expectations, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:205-210`). That implies changing the class doesn't change existing PVs. This is an inference; the docs never state it outright. Patch each existing PV.
- **`Delete`:** removes both the PV and the underlying storage (`persistent-volumes.md:201-206`).
- **`Retain`:** when the PVC is deleted, the PV stays behind as "Released" and has to be cleaned up and reused by hand (`:185-199`).
- **PVC deletion vs StatefulSet deletion or scaling:** deleting or scaling down a StatefulSet does not delete its volumes (`concepts/workloads/controllers/statefulset.md:47-54`). The default PVC retention policy is `Retain`; `whenDeleted` and `whenScaled` can be set to `Delete`. These policies apply only to deletion or scale-down, not to replacing a Pod after node failure (`statefulset.md:406-425`). Deleting the PVCs themselves may delete the data, depending on the reclaim policy (`tutorials/stateful-application/cassandra.md:239-247`).

For the database volumes, use `Retain`.

### 10. Prioritized checklist

1. Move Secrets out of Git, enable and verify encryption at rest, and audit RBAC, including who can create workloads (Q8).
2. Set `Retain` on the StorageClass and patch existing PVs. Confirm the StatefulSet PVC retention policy (Q9).
3. Confirm the CNI enforces NetworkPolicy. Apply default deny plus allow rules for the ingress source, the database and DNS. Test both directions of each connection (Q7).
4. Rollout: `maxSurge: 1`, `maxUnavailable: 0`. PDB: `minAvailable: 5` with the `AlwaysAllow` unhealthy-Pod eviction policy. Keep spare capacity (Q1).
5. Zone spread: `maxSkew: 1` with `DoNotSchedule` (Q2).
6. Probes: a startup probe sized to worst-case startup, separate readiness and liveness endpoints (Q3).
7. Raise `terminationGracePeriodSeconds`, add a `preStop` hook and handle SIGTERM in the app (Q4).
8. CPU requests on every container, a memory limit, and a review of CPU limits for throttling (Q5–Q6).
9. Rehearse a drain, a rollout, the loss of one zone and an HPA load test.

### What these docs do not guarantee and you still have to validate

- Availability during node or zone failure. PDBs don't cover involuntary disruption.
- That in-flight long requests finish within any grace period. This depends on how the app handles SIGTERM and on how fast clients and load balancers react to endpoint removal.
- Whether there is enough per-zone capacity for 2/2/2 plus surge Pods.
- The CNI's actual enforcement of policies, `endPort` and non-TCP/UDP/SCTP protocols.
- HPA response time given slow startup and the 300s downscale window.
- The database's own consistency and failover behaviour.