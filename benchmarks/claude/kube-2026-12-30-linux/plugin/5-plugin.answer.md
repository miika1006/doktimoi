# Decision memo: production API design on Kubernetes v1.32

**Decision: do not approve as proposed.** The rollout setting conflicts with the availability goal. Open networking and base64 Secrets in Git are unacceptable. The 30-second grace period and the storage policy are unproven.

Paths are relative to `docs/`. **D** = documented behaviour, **C** = configuration choice, **P** = prerequisite, **N** = not established by the docs. Uncited recommendations and items marked "inference" are my judgement.

## 1. Disruption budget

No, five replicas are not guaranteed in all three cases.

- **Node failure (D):** PDBs cannot prevent involuntary disruptions, though these count against the budget. Availability can fall below five. [`concepts/workloads/pods/disruptions.md:130-131`, `tasks/run-application/configure-pdb.md:148-155`]
- **Node drain (D):** `kubectl drain` uses evictions, which are allowed only if five healthy Pods remain. Direct deletion bypasses the PDB. [`concepts/workloads/pods/disruptions.md:62-66,104-118`, `tasks/run-application/configure-pdb.md:127-128`]
- **Rolling update (D):** Unavailable Pods count against the budget, but the PDB does not limit the Deployment. `maxUnavailable: 2` therefore permits four available. [`concepts/workloads/pods/disruptions.md:133-136`, `concepts/workloads/controllers/deployment.md:1189-1199`]

**C:** Use `maxUnavailable: 0`, `maxSurge: 1`, and a non-zero `minReadySeconds`. **P:** There must be spare capacity, because terminating Pods can push consumption above `replicas + maxSurge`. [`concepts/workloads/controllers/deployment.md:327-332,1201-1211,1325-1328`]

Keep the HPA minimum at six or more: at five replicas, `minAvailable: 5` blocks drains. Consider `AlwaysAllow` for unhealthy Pods. [`tasks/run-application/configure-pdb.md:157-161,246-275`]

## 2. Zone spreading

**C:** Target 2/2/2, using `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, and a selector matching the API Pods.

- **`topologyKey` (D):** Nodes sharing the same value for this label form one domain.
- **`maxSkew` (D):** With `DoNotSchedule`, this is the maximum permitted difference between a domain's matching Pods and the global minimum.
- **`DoNotSchedule` (D):** Leaves a violating Pod unscheduled.
- **`ScheduleAnyway` (D):** Schedules it anyway, preferring lower skew.

[`concepts/scheduling-eviction/topology-spread-constraints.md:82-93,117-126`]

**Zone loss (inference from those rules):** 2/2/2 leaves four Pods.

- If the failed zone still counts as a domain with zero matching Pods, `DoNotSchedule` can leave replacements Pending.
- If its nodes disappear, the scheduler sees two domains and 3/3 becomes possible.
- `minDomains: 3` would then treat the minimum as zero and block that recovery.

Domains are discovered from existing nodes, and balance is not maintained when Pods are removed. [`concepts/scheduling-eviction/topology-spread-constraints.md:107-115,605-622`]

**Recommendation:** Use `ScheduleAnyway` if recovering capacity matters more than strict balance. Otherwise, accept Pending Pods.

## 3. Probes

- **Startup (D):** Liveness and readiness probes begin only after it succeeds. Set `failureThreshold × periodSeconds` above worst-case startup; exhausting it kills the container, subject to restart policy. [`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35,311-347`]
- **Readiness (D):** Failure removes the Pod from Service endpoints but leaves the container running. It runs throughout the container's life. [`concepts/workloads/pods/pod-lifecycle.md:485-490`, `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:349-367,417-421`]
- **Liveness (D):** Repeated failure restarts the container. Poor probes can cause cascading failures under load. [`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:37-48,411-417`]

**C:** Check only unrecoverable process failure in liveness. I would exclude the database, since a database outage could otherwise restart every replica (inference).

## 4. Termination

**Order (D):**

1. The Pod is marked terminating and the grace-period clock starts.
2. `preStop` runs, **consuming the same grace period**. If it is still running at expiry, the kubelet requests a one-off two-second extension.
3. The runtime sends TERM to process 1 in each container.
4. At expiry, remaining processes receive SIGKILL.

[`reference/kubernetes-api/workload-resources/pod-v1.md:1008`, `concepts/workloads/pods/pod-lifecycle.md:559-604,636-640`]

Endpoint handling happens in parallel. Terminating endpoints are not removed immediately, but their `ready` status is false; `serving` exposes their actual readiness. [`concepts/workloads/pods/pod-lifecycle.md:612-631`, `concepts/services-networking/endpoint-slices.md:91-117`]

With the `Local` traffic policy, kube-proxy may still forward to terminating endpoints when all of a node's local endpoints are terminating. [`reference/networking/virtual-ips.md:619-634`]

**No, 30 seconds does not guarantee completion.** It is a deadline.

- **C:** Set the period above `preStop` time + longest supported request + margin.
- **N:** The docs cannot show that this application handles SIGTERM or that external load balancers drain in time.

## 5. Resources

- **CPU request (D):** Typically a weighting under contention, and the denominator for HPA utilization.
- **CPU limit (D):** A hard ceiling enforced by throttling. Runtimes do not kill containers for excessive CPU use.
- **Memory limit (D):** Enforced reactively through OOM kills, so an overrun may not be killed immediately.

[`concepts/configuration/manage-resources-containers.md:36-55,243-277`, `tasks/run-application/horizontal-pod-autoscale.md:271-274`]

If any container lacks a CPU request, the Pod's CPU utilization is undefined and the HPA takes no action for that metric. [`tasks/run-application/horizontal-pod-autoscale.md:88-102`] One exception is that a CPU limit without a request is copied as the request, unless an admission-time default applies. [`concepts/configuration/manage-resources-containers.md:64-67`]

**C:** Set CPU requests on every container, including sidecars. CPU limits can have unintended effects on autoscaling, so load-test them. [`concepts/security/security-checklist.md:142-148`]

## 6. HPA behaviour

**P:** The resource metrics API must be available, usually through the separately launched Metrics Server. [`tasks/run-application/horizontal-pod-autoscale.md:113-118`]

The base calculation is `ceil(currentReplicas × current/desired)`. The result may differ (D) because:

- Ratios within the default 0.1 tolerance are skipped.
- Pods with missing metrics count as 100% of target for scale-down and 0% for scale-up.
- Not-yet-ready Pods count as 0% for scale-up. The defaults are a 30-second initial readiness delay and a 5-minute CPU initialization period.
- If the recalculated ratio reverses direction, no action is taken.
- Downscaling uses the highest recommendation from the past **300 seconds**. Upscaling has no default stabilization, but is limited to the greater of 4 Pods or 100% every 15 seconds.

[`tasks/run-application/horizontal-pod-autoscale.md:129-217,461-486`]

**C:** Remove `spec.replicas` from the manifest using the documented migration. Simply deleting it can briefly reduce the Deployment to one Pod. [`tasks/run-application/horizontal-pod-autoscale.md:564-599`]

**N:** The docs do not show that CPU tracks this API's load, or that the database can handle connections from the maximum replica count.

## 7. Networking

**P:** The network plugin must implement NetworkPolicy; otherwise, policies have no effect. [`concepts/services-networking/network-policies.md:45-49`]

**D:** Ingress and egress isolation are independent. Policies are additive, so an existing allow-all policy defeats narrower ones. Both the source's egress and the destination's ingress must allow a Pod-to-Pod connection. Replies to allowed connections are implicitly allowed. [`concepts/services-networking/network-policies.md:51-81,224-252`]

**C:** Apply default-deny in both directions, then allow:

- Approved clients → API port (ingress).
- API → database port (egress), plus matching database ingress if it runs in the cluster.
- API → cluster DNS. Default-deny also covers DNS (inference). The documented DNS Service exposes 53/UDP and 53/TCP.

[`concepts/services-networking/network-policies.md:254-262`, `tasks/administer-cluster/dns-debugging-resolution.md:160-173`]

**N:** The API does not reveal when a policy has taken effect. ICMP behaviour is undefined. [`concepts/services-networking/network-policies.md:275-279,362-385`]

## 8. Secrets

**No.** Base64 is only the serialized form of Secret data; the docs describe a base64 registry credential as "obscured but not secret". [`reference/kubernetes-api/config-and-storage-resources/secret-v1.md:47`, `concepts/configuration/secret.md:305-307`] Remove the values from Git and rotate them, treating them as exposed.

- **Encryption at rest:** Secrets are unencrypted in etcd by default. Configure a non-`identity` provider first, preferably KMS v2, then rewrite existing Secrets, because encryption applies on write. This does not protect Git copies (inference). [`tasks/administer-cluster/encrypt-data.md:55-73,359-361,590-609`, `tasks/administer-cluster/kms-provider.md:11-13`]
- **RBAC:** Use namespaced, minimal roles without wildcards. `list` and `watch` reveal Secret contents just as `get` does. [`concepts/security/rbac-good-practices.md:27-35,93-98`]
- **Pod creation:** Anyone who can create a Pod or Deployment in a namespace can read its Secrets, and can use its service accounts' API access. [`concepts/configuration/secret.md:37-42`, `concepts/security/rbac-good-practices.md:100-120`]

## 9. Storage

Dynamically provisioned PVs inherit the class's policy, which defaults to `Delete`. The docs say an unsuitable PV must itself be edited or patched. I infer that changing a StorageClass does **not** update existing PVs. [`concepts/storage/persistent-volumes.md:201-210`, `concepts/storage/storage-classes.md:126-135`]

| After PVC deletion | Result (D) |
|---|---|
| `Retain` | PV becomes "released"; data remains and needs manual reclamation |
| `Delete` | PV and backing storage are removed, where the plugin supports it |

[`concepts/storage/persistent-volumes.md:185-210`]

Deleting or scaling down a StatefulSet retains its PVCs by default, so PV reclamation is not triggered. Setting `whenDeleted` or `whenScaled` to `Delete` changes that. [`concepts/workloads/controllers/statefulset.md:52-54,387-423`]

**C:** Patch database PVs to `Retain`. Use `WaitForFirstConsumer` where the CSI driver supports it, because `Immediate` can provision zonal storage without knowing Pod scheduling requirements. [`concepts/storage/storage-classes.md:173-198`] `Retain` is not a backup.

## 10. Prioritized checklist

**Before production**
1. Remove and rotate Git Secrets; enable encryption and verify it in etcd; audit Secret and workload-creation permissions.
2. Patch and inspect every database PV; test a restore.
3. Confirm CNI enforcement, then stage default-deny with the allow rules. Test permitted and forbidden paths.
4. Set rollout to 0 unavailable/1 surge, HPA minimum ≥6, and CPU requests on every container.
5. Measure startup and request durations; set probes and grace period accordingly.

**Validate in staging**

6. Roll out under load; confirm availability never drops below six without other disruption.
7. Drain a node, then separately simulate node and zone loss; record Pending Pods and recovery.
8. Terminate Pods during the longest requests; count failures.
9. Load-test scaling with slow starts and missing metrics.

**Then** release gradually, with rollback criteria for errors, latency, restarts and database connections.

**Not guaranteed by these documents:**
- Requests finish before SIGKILL.
- Four Pods can carry peak load after a zone loss, or replacements will have capacity.
- The database survives failover, connection growth or restore.
- The installed CNI and CSI drivers behave as required.
- CPU is a suitable scaling signal.