# Decision memo: production API on Kubernetes v1.32

**Decision: do not approve as proposed.** The rollout setting contradicts the availability target. The 30-second drain is unproven, and networking, Secrets and storage need explicit protection.

Paths are relative to `docs/`. **Documented** means stated behavior, **Choice** our configuration, **Prerequisite** a required condition, and **Not established** something the docs do not settle. Inferences are marked.

## 1. Disruption budget

**Documented:** `minAvailable: 5` does not guarantee five available replicas.

- **Node failure:** A PDB cannot prevent involuntary disruption, though the loss counts against the budget. Failure can push availability below five. `concepts/workloads/pods/disruptions.md:130-131`, `tasks/run-application/configure-pdb.md:148-155`
- **Node drain:** `kubectl drain` uses evictions, which may be rejected and retried until completion or timeout. The budget applies only to tools using the Eviction API. `concepts/workloads/pods/disruptions.md:107-116`
- **Rolling update:** Unavailable Pods count against the budget, but the Deployment is not limited by it. `concepts/workloads/pods/disruptions.md:133-136` With six replicas, `maxUnavailable: 2` permits four available.

**Choice:** Use `maxUnavailable: 0`, `maxSurge: 1`. `concepts/workloads/controllers/deployment.md:1189-1211` **Prerequisite:** Spare capacity. Terminating Pods can push resource use beyond `replicas + maxSurge`. `concepts/workloads/controllers/deployment.md:327-332` Avoid simultaneous drains and rollouts, and keep HPA `minReplicas` at six or more: a budget equal to the replica count blocks drains. `tasks/run-application/configure-pdb.md:157-161`

## 2. Zone spreading

**Documented:** `topologyKey` names the node label defining domains. With `DoNotSchedule`, `maxSkew` is the maximum permitted difference between the target domain and the global minimum. Unsatisfied Pods are not scheduled. `ScheduleAnyway` still schedules, preferring lower skew. `concepts/scheduling-eviction/topology-spread-constraints.md:82-126`

**Choice:** Target 2/2/2 using `topology.kubernetes.io/zone`, `maxSkew: 1` and a selector matching the API Pods. I recommend `ScheduleAnyway`, favoring recovery over strict balance. Choose `DoNotSchedule` if imbalance is worse than Pending Pods.

**Zone loss (inference):** Losing one zone leaves about four replicas.

- By default, Pods stay bound to unreachable nodes for five minutes. `concepts/scheduling-eviction/taint-and-toleration.md:274-282`
- Under `DoNotSchedule`, if the failed zone's nodes still count, its minimum can fall to zero and block a third Pod in each surviving zone. Node taints are ignored in this calculation by default. `concepts/scheduling-eviction/topology-spread-constraints.md:179-185`
- If those nodes disappear, the zone is no longer a known domain. Setting `minDomains: 3` would then still force the minimum to zero. `concepts/scheduling-eviction/topology-spread-constraints.md:102-115`

Balance is not maintained after Pods are removed. `concepts/scheduling-eviction/topology-spread-constraints.md:605-623` Keeping five available immediately after zone loss needs at least eight replicas, spread 3/3/2 (arithmetic, not a guarantee).

## 3. Probes

**Documented:**

- **Startup:** Disables the other probes until it succeeds. Failure kills the container, subject to restart policy.
- **Readiness:** Failure removes the Pod from matching Service endpoints; it does not restart the container.
- **Liveness:** Failure kills the container, subject to restart policy.

`concepts/workloads/pods/pod-lifecycle.md:479-497`, `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:398-420`

**Choice:** Set startup `failureThreshold × periodSeconds` above worst-case startup; the documented 30 × 10 example allows 300 seconds. `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347` Readiness should reflect ability to serve. Liveness should detect only faults a restart can fix, so avoid a database check there (engineering judgment).

**Not established:** Your worst-case startup time, or how quickly every client stops sending traffic.

## 4. Termination

**Documented sequence:**

1. Deletion sets the grace deadline. The clock starts *before* `preStop`. `reference/kubernetes-api/workload-resources/pod-v1.md:1008`
2. `preStop` runs, then the runtime sends TERM. A hook still running at expiry gets one two-second extension. `concepts/workloads/pods/pod-lifecycle.md:589-604`
3. Concurrently, the control plane updates endpoints. Terminating endpoints are not removed immediately, but report `ready: false`; `serving` exposes actual readiness for draining. `concepts/workloads/pods/pod-lifecycle.md:612-632`
4. At expiry, remaining processes receive SIGKILL. `concepts/workloads/pods/pod-lifecycle.md:636-642`

**Thirty seconds is not guaranteed to finish requests.** It is a deadline shared by the hook and application shutdown.

**Choice:** Set the grace period above `preStop` time + longest supported request + margin. **Prerequisite:** The application handles TERM by draining. **Not established:** Load-balancer and client connection behavior.

## 5. CPU and memory

**Documented:**

- **CPU request:** Typically a weighting under contention. **CPU limit:** a hard ceiling. `concepts/configuration/manage-resources-containers.md:252-258` Excess CPU use is throttled, not killed. `concepts/configuration/manage-resources-containers.md:275-276`
- **Memory limit:** Enforced reactively through OOM kills, so a container may exceed it temporarily. `concepts/configuration/manage-resources-containers.md:43-53`
- **HPA:** Utilization is a percentage of the request. If any container lacks the relevant request, the Pod's CPU utilization is undefined and HPA takes no action for that metric. `tasks/run-application/horizontal-pod-autoscale.md:89-102`

**Choice:** Set CPU requests on every container, including sidecars, from load tests. Set memory limits with headroom. Use CPU limits only after measuring latency, since throttling can affect autoscaling. `concepts/security/security-checklist.md:142-148`

## 6. HPA behavior

**Documented:**

- **Missing metrics:** Assumed to be 100% of the target for scale-down and 0% for scale-up.
- **Not-yet-ready Pods:** Set aside for CPU scaling, then assumed to use 0% when scaling up. Defaults are a 30-second initial-readiness delay and a five-minute CPU initialization period.
- **No action:** If the recalculated ratio reverses direction or falls within tolerance.

`tasks/run-application/horizontal-pod-autoscale.md:158-202`

The default downscale window is **300 seconds**, using the highest recommendation in that window. `tasks/run-application/horizontal-pod-autoscale.md:213-218`, `tasks/run-application/horizontal-pod-autoscale.md:480-486` Results therefore differ from the raw ratio because of these adjustments, rounding up, the 0.1 default tolerance, stabilization and scaling policies.

**Prerequisite:** A resource metrics API, usually from the separately launched Metrics Server. `tasks/run-application/horizontal-pod-autoscale.md:114-118` Also remove `spec.replicas` from the manifest using the documented procedure, or applies can fight HPA. `tasks/run-application/horizontal-pod-autoscale.md:564-588`

## 7. Network least privilege

**Documented:** Pods are non-isolated by default. Ingress and egress isolation are independent, and allow rules are additive. A Pod-to-Pod connection needs permission from both source egress and destination ingress. `concepts/services-networking/network-policies.md:51-81`

**Choice:** Apply default-deny for both directions `concepts/services-networking/network-policies.md:254-262`, then allow:

- approved clients → API port;
- API egress → database port, *and* database ingress ← API;
- API egress → cluster DNS, on UDP and TCP 53 where DNS uses the documented ports. `tasks/administer-cluster/dns-debugging-resolution.md:158-174`

The DNS rule is an inference: default-deny egress blocks anything not allowed.

**Prerequisite:** A network plugin that enforces NetworkPolicy; otherwise policies have no effect. `concepts/services-networking/network-policies.md:43-49` NetworkPolicy provides no TLS and cannot target Services by name. `concepts/services-networking/network-policies.md:440-462`

## 8. Secrets

**No, base64 is not sufficient.** The docs call a base64 value "obscured but not secret". `concepts/configuration/secret.md:304-307` Remove these values from Git and rotate them (inference: repository readers can decode them).

**Documented:** Secrets are unencrypted in etcd by default. `concepts/configuration/secret.md:35-49`

- **Encryption at rest:** Configure a non-`identity` provider first, then rewrite existing Secrets, since only writes are encrypted. `tasks/administer-cluster/encrypt-data.md:58-73`, `tasks/administer-cluster/encrypt-data.md:590-604` A local key does not protect against host compromise; KMS keeps the key-encryption key outside Kubernetes. `tasks/administer-cluster/encrypt-data.md:317-335` This does not protect Git copies or authorized API reads.
- **RBAC:** Prefer namespaced, minimal grants without wildcards. `get`, `list` and `watch` all reveal contents. `concepts/security/rbac-good-practices.md:25-35`, `concepts/security/rbac-good-practices.md:93-98`
- **Pod creation:** Anyone able to create Pods or Deployments can mount that namespace's Secrets and use its service accounts. Restrict it like Secret access. `concepts/security/rbac-good-practices.md:100-120`

## 9. Storage

**Documented:** Dynamically provisioned PVs inherit the class's reclaim policy, which defaults to `Delete`; otherwise the PV itself must be edited or patched. `concepts/storage/persistent-volumes.md:203-210` Therefore, changing the class policy should not alter existing PVs (inference). **Not established:** Whether the API permits editing that field in place.

After PVC deletion:

- **Retain:** The PV becomes "released", its data remains, and reclamation is manual.
- **Delete:** The PV and external asset are removed where the plugin supports it.

`concepts/storage/persistent-volumes.md:185-210`

StatefulSet deletion or scale-down does not delete volumes by default. `concepts/workloads/controllers/statefulset.md:52-54` An optional, feature-gated PVC retention policy can set `whenDeleted` or `whenScaled` to `Delete`; the PV reclaim policy then applies (inference). `concepts/workloads/controllers/statefulset.md:389-423`

**Choice:** Use `Retain` on database PVs and both StatefulSet settings, if a StatefulSet is used. Consider `WaitForFirstConsumer` for zonal storage, where the driver supports it. `concepts/storage/storage-classes.md:171-197` `Retain` is not a backup.

## 10. Prioritized checklist

**P0: before production**
1. Remove and rotate Git Secrets; enable encryption, rewrite Secrets, and audit RBAC and Pod-creation rights.
2. Inspect each existing PV's policy, patch to `Retain`, and test a database restore.
3. Set `maxUnavailable: 0`, `maxSurge: 1`; confirm surge capacity.
4. Set probes, requests and grace period from measurements.

**P1: staging**

5. Confirm CNI enforcement; stage DNS and database allows before default-deny, then test allowed and denied paths.
6. Apply zone spreading; set HPA `minReplicas` ≥ 6 and verify metrics.
7. Roll out under load with longest requests; require at least five available and no unacceptable request loss.

**P2: failure tests**

8. Separately test node drain, abrupt node loss and zone loss; record availability, Pending Pods and recovery time.
9. Test load spikes, missing metrics and scale-down.

**Still requiring validation:**
- Request completion within the grace period, including client and load-balancer draining.
- Surviving-zone capacity and actual zone-failure recovery.
- CNI enforcement in this cluster.
- Database failover, connection limits as the API scales, and backup recovery.
- CSI driver reclaim and topology behavior.
- Whether CPU tracks load for long, possibly I/O-bound requests.

**Approval gate:** Complete P0 and P1, then accept the P2 results against an explicit availability objective.