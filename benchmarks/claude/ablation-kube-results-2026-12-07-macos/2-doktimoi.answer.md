# Decision memo: production readiness of the six-replica API design

**Scope:** Kubernetes v1.32 documentation in the local corpus only. Paths are relative to `docs/`. **Overall verdict:** do not approve the design as proposed. Four parts conflict with the documentation or are unsafe: rolling updates with `maxUnavailable: 2`, default-allow networking, base64-encoded Secrets in Git, and relying on the default reclaim policy for database storage.

---

### 1. PDB `minAvailable: 5`: what it guarantees in each case

- **Node failure:** not guaranteed. A hardware or VM failure is an *involuntary* disruption (`concepts/workloads/pods/disruptions.md:21-89`). A PDB cannot prevent involuntary disruptions, though they do count against the budget (`disruptions.md:92-131`).
- **Node drain:** this is the case the PDB does protect. `kubectl drain` uses the Eviction API. That API rejects evictions that would break the budget, and drain keeps retrying until it succeeds or times out (`disruptions.md:92-131`; `tutorials/stateful-application/zookeeper.md:1004-1055`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time. There is a catch: if the HPA scales the Deployment down to 5, `minAvailable` equals the replica count. That allows zero voluntary evictions, and "the drain never completes" (`tasks/run-application/configure-pdb.md:157-161`).
- **Rolling update:** not guaranteed. Pods taken down by a rolling update count against the budget, but "Deployment and StatefulSet are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-145`). With `maxUnavailable: 2`, the rollout may go down to 4 available Pods (`reference/kubernetes-api/workload-resources/deployment-v1.md:79-111`).
- **Recommendation:** set `maxUnavailable: 0, maxSurge: 1`. `maxSurge` cannot be 0 when `maxUnavailable` is 0 (`deployment-v1.md:79-111`). Plan for extra capacity, because terminating Pods are not counted as available and still use resources until their grace period ends (`concepts/workloads/controllers/deployment.md:327-332`). Either keep HPA `minReplicas` at 6 or more, or use `maxUnavailable: 1` on the PDB. Consider the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:133-145`).

### 2. Spreading replicas across zones

Use `topologySpreadConstraints` with `topologyKey: topology.kubernetes.io/zone` and `maxSkew: 1`. Under `DoNotSchedule`, `maxSkew` is the largest allowed difference between a zone's count of matching Pods and the global minimum. `DoNotSchedule` is the default, and the scheduler will not place a Pod that would break the constraint. `ScheduleAnyway` only favours placements that reduce skew (`reference/kubernetes-api/workload-resources/pod-v1.md:209-263`; `concepts/scheduling-eviction/topology-spread-constraints.md:335-354`). That preference is weighed together with other scoring.

**When a zone is unavailable:** the documentation does not describe zone outages directly. It does document three related limits:
- Constraints are not re-enforced when Pods are removed.
- The scheduler only knows about zones that currently have nodes.
- A zone whose node group has scaled to zero is not considered at all (`topology-spread-constraints.md:605-623`).

*Inference:* with `DoNotSchedule`, replacement Pods may stay Pending if the remaining zones would exceed the skew. `ScheduleAnyway` keeps capacity but accepts imbalance. Because the PDB depends on 5 healthy Pods, I recommend `ScheduleAnyway` for zones, or `DoNotSchedule` only after testing a zone loss.

### 3. Probes for slow startup

- **Startup probe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`). Until it succeeds, the liveness and readiness probes are disabled. If it fails, the kubelet kills the container (`concepts/workloads/pods/pod-lifecycle.md:474-500`).
- **When the other probes begin:** their `initialDelaySeconds` only starts counting after the startup probe succeeds (`configure-liveness-readiness-startup-probes.md:398-429`).
- **When traffic stops:** when the readiness probe fails, the Pod's IP is removed from the Service endpoints, but the container is *not* restarted (`pod-lifecycle.md:474-500`; `configure-liveness-readiness-startup-probes.md:398-429`).
- **When a container restarts:** after `failureThreshold` consecutive liveness (or startup) failures. The restart honours `terminationGracePeriodSeconds` (`configure-liveness-readiness-startup-probes.md:398-429`).
- Point the startup and liveness probes at the same endpoint, and leave the liveness defaults alone (`pod-lifecycle.md:544-557`). Readiness and liveness probes do not depend on each other (`configure-liveness-readiness-startup-probes.md:349-388`).

### 4. Termination order

The order is (`pod-lifecycle.md:584-610`, `612-634`, `636-645`):
1. The Pod is marked Terminating with a deadline. The kubelet runs `preStop`. The default grace period is 30 seconds, and it is one clock that covers `preStop` too.
2. If `preStop` is still running when the grace period ends, the kubelet adds a single 2-second extension.
3. TERM is sent to each container's process 1.
4. When the grace period ends, SIGKILL is sent to anything still running.
5. In parallel, the endpoint is marked terminating in the EndpointSlice with `ready: false`, so load balancers stop sending it regular traffic. Connection draining can still check `serving`.

**Is 30 seconds guaranteed to finish requests?** No. Requests still running when the deadline arrives are killed. A `preStop` that needs more time requires raising `terminationGracePeriodSeconds` (`pod-lifecycle.md:584-610`). Evictions also honour this setting (`disruptions.md:133-145`). The right value has to come from measuring the application's longest requests.

### 5. Resources

- **CPU:** limits are enforced by throttling.
- **Memory:** limits are enforced reactively by OOM kills, and only when the kernel detects memory pressure.
- **Limit without a request:** the request defaults to the limit.

(`concepts/configuration/manage-resources-containers.md:27-67`)

For the HPA: CPU utilization is measured as a percentage of the CPU request. If any container in the Pod has no request, utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-121`). **Configuration choice:** set CPU requests on every container, including sidecars. Set memory limits based on measured usage.

### 6. HPA behaviour

- **Base formula:** `ceil(current × currentMetric/desiredMetric)`. Changes within the 0.1 tolerance are skipped.
- **Pods ignored or set aside:** Pods being deleted are ignored and failed Pods are discarded. Pods with missing metrics are set aside. When scaling on CPU, Pods that are not yet ready are also set aside. A Pod counts as not yet ready based on the default 30 s initial-readiness delay and the 5-minute CPU initialization period.
- **Missing metrics:** the average is recomputed conservatively. Those Pods are assumed to use 100% of the target for a scale-down and 0% for a scale-up.
- **Not-yet-ready Pods:** assumed to use 0% when the HPA would otherwise scale up.
- **Result:** if this adjustment reverses the scaling direction or lands within tolerance, the HPA does nothing. The HPA status still reports the raw utilization.

(`horizontal-pod-autoscale.md:129-202`)

The default scale-down stabilization window is 300 s. Scale-up has no window, and its default policy allows adding up to 4 Pods or 100% every 15 s (`horizontal-pod-autoscale.md:455-486`). Metrics need `metrics.k8s.io`, usually provided by Metrics Server, which must be deployed separately (`horizontal-pod-autoscale.md:89-121`). With slow startup, scaling will lag behind demand.

### 7. Least-privilege networking

- **Prerequisite:** a network plugin that enforces NetworkPolicy. Without one, NetworkPolicy objects have no effect (`concepts/services-networking/network-policies.md:45-81`).
- **How isolation works:** a Pod becomes isolated for ingress or egress once any policy selects it with that direction in `policyTypes`. Allowed traffic is the union of all applicable policies; policies never conflict. A connection succeeds only if the source's egress *and* the destination's ingress both allow it (`network-policies.md:51-81`).
- **Start from default deny:** apply a namespace-wide default-deny for ingress and egress (`network-policies.md:254-262`). Then allow ingress from the client namespaces or Pods, and egress to the database.
- **Database side:** if the database runs in-cluster, its ingress must also allow the API Pods. Note that `ipBlock` may see rewritten source IPs (`network-policies.md:142-203`).
- **Ingress default `policyTypes`:** if `policyTypes` is omitted, Ingress is always set. An egress-only policy must set `policyTypes: ["Egress"]` explicitly (`reference/kubernetes-api/policy-resources/network-policy-v1.md:53-67`).
- **DNS:** the NetworkPolicy page never mentions DNS. An exact search for "DNS" and "port 53" returned no lines. The cluster DNS Service listens on 53/UDP and 53/TCP in `kube-system` (`tasks/administer-cluster/dns-debugging-resolution.md:158-181`). *Inference:* once egress is denied, add an explicit DNS egress rule.

### 8. Secrets

Base64 is not protection. Base64-encoded values are "obscured but not secret" (`concepts/configuration/secret.md:240-307`). Secrets are stored unencrypted in etcd by default (`secret.md:1-53`). That page names four steps:
- Enable encryption at rest.
- Grant least-privilege RBAC access to Secrets.
- Limit which containers can read each Secret.
- Consider an external secret store.

Pod creation rights matter because anyone who can create a Pod in a namespace, including indirectly through a Deployment, can read every Secret in that namespace (`secret.md:1-53`). The built-in `edit` role can read Secrets and run Pods as any ServiceAccount (`reference/access-authn-authz/rbac.md:667-686`).

Encryption at rest:
- The `identity` provider means no encryption (`tasks/administer-cluster/encrypt-data.md:80-143`).
- Existing Secrets must be rewritten before they are encrypted (`encrypt-data.md:590-615`).
- KMS is stronger than a raw key held in the encryption config (`encrypt-data.md:347-404`).

Take plaintext-equivalent Secrets out of Git.

### 9. Reclaim policy

A dynamically provisioned PV takes its reclaim policy from the StorageClass, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`).
- **Delete:** removes the PV and the underlying storage asset when the claim is released.
- **Retain:** keeps the volume in a "released" state, and clean-up becomes a manual job (`concepts/storage/persistent-volumes.md:178-210`).

**Changing the StorageClass:** the documentation says the policy is inherited when the PV is created, and that a PV must otherwise "be edited or patched after it is created" (`persistent-volumes.md:201-210`). *Inference:* changing the StorageClass does not change existing PVs, so each one has to be patched. The linked task page is not in the index.

**PVC deletion vs. StatefulSet deletion or scaling:** deleting a PVC triggers the reclaim policy. Deleting or scaling down a StatefulSet does not delete its volumes (`concepts/workloads/controllers/statefulset.md:47-64`). The exception is `persistentVolumeClaimRetentionPolicy` set to `Delete`; it defaults to `Retain` and depends on the `StatefulSetAutoDeletePVC` feature gate (`statefulset.md:387-436`). For database data, use `Retain`.

### 10. Prioritized rollout and validation checklist

1. Encrypt Secrets at rest, rewrite the existing ones, remove Secrets from Git, and tighten RBAC, including who can create Pods (Q8).
2. Set storage to `Retain` and patch the existing PVs (Q9).
3. Change the rollout to `maxUnavailable: 0 / maxSurge: 1`. Keep HPA `minReplicas` above the PDB minimum (Q1).
4. Set CPU requests on every container, size memory limits, and confirm Metrics Server is running (Q5, Q6).
5. Add the startup, readiness and liveness probes (Q3). Set the grace period and `preStop` from measured request times (Q4).
6. Add zone spread constraints and test losing a zone (Q2).
7. Confirm the CNI enforces NetworkPolicy, then apply default deny plus allow rules, including DNS. Test both ends of each connection (Q7).
8. Run a test drain, a rollout, and a node kill, while watching availability.

**Limits these documents do not guarantee, which still need validation:**
- That in-flight requests finish within the grace period.
- That the CNI actually enforces NetworkPolicy, including `endPort` (`network-policies.md:281-307`).
- Availability during involuntary node or zone failure.
- How well the database handles connection churn and failover.
- Whether the cluster has spare capacity for surge and rescheduled Pods (`tutorials/stateful-application/zookeeper.md:1136-1153`).
- That autoscaling responds fast enough for slow-starting Pods.