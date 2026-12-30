# Decision memo: production API design (Kubernetes v1.32)

**Decision: do not approve as proposed.** The main blockers are the rollout setting, unprotected Secrets, open networking and an untested 30-second shutdown.

**Labels:** **[G]** documented behavior, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs. Inferences are marked.

### 1. Disruption budget
No, `minAvailable: 5` does not guarantee five available replicas.

- **Node failure:** [G] PDBs cannot prevent involuntary disruptions, though these count against the budget.
- **Drain:** [G] Eviction API requests are refused if they would leave fewer than five healthy Pods. Direct deletion bypasses the PDB.
- **Rolling update:** [G] Deployments are not limited by PDBs. `maxUnavailable: 2` permits four available Pods.

[C] Use `maxUnavailable: 0, maxSurge: 1`, with `minReadySeconds` above zero. [P] This needs spare capacity, and terminating Pods consume extra. Keep the HPA minimum above five, because at five replicas this PDB blocks every drain.

Sources: `docs/concepts/workloads/pods/disruptions.md:62-65,107-116,130-136`; `docs/tasks/run-application/configure-pdb.md:131-132,148-161`; `docs/concepts/workloads/controllers/deployment.md:327-332,1189-1211,1323-1328`

### 2. Zone spreading
[C] Target 2/2/2 using `maxSkew: 1` and `topologyKey: topology.kubernetes.io/zone`, with a selector matching the Pod labels.

- **`topologyKey`** names the node label that defines a domain. [P] Nodes must carry it consistently.
- **`maxSkew`**, under `DoNotSchedule`, caps the difference between the target zone's matching Pods and the global minimum.
- **`DoNotSchedule`** leaves violating Pods pending. **`ScheduleAnyway`** only prefers lower skew.

**Zone loss:** 2/2/2 immediately drops to four Pods, below the target of five. Unreachable nodes wait about five minutes by default before eviction begins. Taints are ignored in skew calculations by default, so (inference) the failed zone can still count as a zero-Pod domain, leaving replacements pending under `DoNotSchedule`. If its nodes disappear from the cluster, it stops counting, unless `minDomains: 3` forces the minimum to zero.

[C] Use `DoNotSchedule` with `nodeTaintsPolicy: Honor` and test zone loss; fall back to `ScheduleAnyway` if replacements stay pending. To keep five Pods after losing a zone, run at least eight (3/3/2). [G] Spread is not maintained when Pods are removed.

Sources: `docs/concepts/scheduling-eviction/topology-spread-constraints.md:82-132,179-185,256-260,605-619`; `docs/concepts/architecture/nodes.md:218-225,253-267`

### 3. Probes
[C] Use all three:

- **Startup:** set `failureThreshold × periodSeconds` above the measured worst-case startup. The documented 30 × 10 s example allows 300 seconds.
- **Readiness:** check ability to serve, including strictly required backends.
- **Liveness:** check only the application's own health, so a database outage does not trigger restarts.

[G] Readiness and liveness begin only after startup succeeds. Readiness failure removes the Pod from Service endpoints, but the container keeps running. Startup or liveness failure, after `failureThreshold` consecutive failures, kills the container, subject to restart policy. [N] Correct thresholds and endpoint quality need measurement.

Sources: `docs/concepts/workloads/pods/pod-lifecycle.md:479-497,524-528,546-557`; `docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347,398-422`

### 4. Termination
[G] The sequence is:

1. Deletion marks the Pod terminating, and the grace-period clock starts **before** `preStop`.
2. `preStop` runs, then SIGTERM is sent to process 1 in each container. If the hook outlasts the grace period, it gets a one-off two-second extension.
3. Concurrently, the control plane updates EndpointSlices. Terminating endpoints report `ready: false`, while `serving` tracks actual readiness. They are not removed immediately.
4. At expiry, remaining processes receive SIGKILL.

Exceptions: `publishNotReadyAddresses` keeps `ready` true, and kube-proxy can use terminating endpoints under the `Local` traffic policy when all local endpoints are terminating.

**Thirty seconds is a deadline, not a completion guarantee.** [C] Set it above `preStop` time plus the longest permitted request plus cleanup. [P] The application must stop accepting work and drain on SIGTERM. [N] Client retries and load-balancer propagation time are unknown.

Sources: `docs/concepts/workloads/pods/pod-lifecycle.md:584-645`; `docs/reference/kubernetes-api/workload-resources/pod-v1.md:276-278,1006-1008`; `docs/concepts/services-networking/endpoint-slices.md:93-106`; `docs/reference/networking/virtual-ips.md:623-631`

### 5. Resources
- **CPU request:** [G] used for scheduling, and typically as a weighting under contention.
- **CPU limit:** [G] enforced by throttling. Runtimes do not kill containers for excessive CPU use.
- **Memory limit:** [G] enforced reactively by OOM kills, so an over-limit container may not die immediately.

[G] Utilization is a percentage of the request. If any container in a Pod lacks a CPU request, that Pod's CPU utilization is undefined and the HPA takes no action for that metric. If only a limit is set, Kubernetes copies it as the request, absent an admission default.

[C] Set CPU and memory requests on every container, including sidecars. Load-test any CPU limit, since throttling could lengthen startup and requests (inference).

Sources: `docs/concepts/configuration/manage-resources-containers.md:43-53,63-67,232-241,252-265,275-276`; `docs/tasks/run-application/horizontal-pod-autoscale.md:89-102`

### 6. Autoscaling
[P] The resource metrics API must be available, usually through Metrics Server.

[G] The raw calculation is `ceil(currentReplicas × current/desired)`. The result can differ because:

- Pods missing metrics are assumed to use 100% of target for scale-down and 0% for scale-up.
- Not-yet-ready Pods are set aside, then counted as 0% when scaling up.
- No scaling occurs within the default 0.1 tolerance, or if the recalculated ratio reverses direction.
- Downscaling uses the highest recommendation from the past **five minutes** by default. Scale-up has no default stabilization window.
- Rate policies and replica bounds also apply.

Slow startup therefore dampens scale-up just when capacity is needed. [C] Set the minimum for baseline load, and remove `spec.replicas` from the manifest using the documented migration, because careless removal can briefly reduce the Deployment to one Pod. [N] CPU may not track load for long, database-bound requests.

Sources: `docs/tasks/run-application/horizontal-pod-autoscale.md:113-118,135-218,461-486,564-589`

### 7. Networking
[P] The CNI plugin must enforce NetworkPolicy; otherwise policies have no effect.

[G] Ingress and egress isolation are independent. A Pod is isolated in a direction once any policy selects it for that direction. Policies are additive, with no explicit deny rules. A connection needs permission from **both** source egress and destination ingress.

[C] Apply default-deny in both directions, plus:

- API ingress from approved clients on the serving port.
- API egress to the database port, with matching database ingress from API Pods.
- API egress to cluster DNS, and DNS ingress if those Pods are isolated. The docs' example shows port 53 on UDP and TCP; verify yours.

[G] Policies cannot target Services by name, and traffic from a Pod's own node is still allowed. [N] The effect on existing connections, and the source IP seen behind load balancers, depend on the implementation.

Sources: `docs/concepts/services-networking/network-policies.md:35-36,47-81,196-206,254-262,452-462,464-472`; `docs/tasks/debug/debug-application/debug-service.md:530-536`

### 8. Secrets
**Base64 is not protection.** The docs describe one base64 credential as "obscured but not secret." Treat credentials already in Git as exposed: rotate them and stop committing them (our judgment; the supplied docs don't address Git).

- **Encryption at rest:** [G] etcd storage is unencrypted by default, and listing `identity` first means no encryption. [C] Prefer KMS v2, since locally stored keys do not protect against host compromise. [P] Use identical configuration on all API servers, then rewrite existing Secrets, because only new writes are encrypted.
- **RBAC:** [C] use namespace-scoped, minimal roles. [G] `list` and `watch` reveal contents just as `get` does.
- **Pod creation:** [G] anyone who can create Pods or Deployments in a namespace can read any Secret there and use its service accounts. Restrict this right, and separate trust levels by namespace.

Sources: `docs/concepts/configuration/secret.md:35-48,305-307`; `docs/tasks/administer-cluster/encrypt-data.md:55-73,278-292,315-320,508-527,590-607`; `docs/concepts/security/rbac-good-practices.md:25-36,93-120`

### 9. Storage
[G] Dynamically provisioned PVs receive the class's reclaim policy at creation, defaulting to `Delete`. Changing the class therefore does not update existing PVs; patch each PV. [N] The docs do not say whether the class field can be edited in place.

- **Retain:** after PVC deletion, the PV becomes "released" and its data remains. It needs manual reclamation before reuse.
- **Delete:** removes the PV and backing storage, where the plugin supports it.

**PVC deletion** triggers the PV's reclaim policy, though PVCs in active use are protected. **StatefulSet deletion or scale-down** keeps PVCs by default. Setting `whenDeleted` or `whenScaled` to `Delete` removes PVCs, which then triggers the reclaim policy.

[C] Use `Retain` at both levels for the database, and `WaitForFirstConsumer` for zonal storage if the driver supports it. [N] Retention is not backup, replication or tested recovery.

Sources: `docs/concepts/storage/storage-classes.md:126-135,177-200`; `docs/concepts/storage/persistent-volumes.md:123-130,180-210`; `docs/concepts/workloads/controllers/statefulset.md:52-54,387-423,438-445`

### 10. Prioritized checklist

**Before launch**
1. Rotate exposed credentials, enable and verify encryption, and restrict Secret and workload-creation rights.
2. Patch database PVs to `Retain`, then prove a restore.
3. Set the rollout to 0 unavailable/1 surge and add resource requests and probes.
4. Measure the longest request, then set the grace period and implement draining.
5. Confirm CNI enforcement, then test allowed and denied paths, including DNS.

**Validate in staging**

6. Roll out under load, confirming at least five Pods stay available and no requests drop.
7. Drain a node, kill a node, then simulate zone loss.
8. Load-test the HPA with slow-starting Pods and missing metrics.

**Not guaranteed by these documents**
- Requests finishing within any chosen grace period.
- Five replicas being enough capacity, or CPU being the right scaling signal.
- Spare capacity for surge or zone failover.
- Database failover, connection limits, consistency and backup recovery.
- CNI, load-balancer and storage-driver behavior in this cluster.

Sources: findings 1–9; `docs/concepts/workloads/pods/disruptions.md:225-232`; `docs/concepts/security/security-checklist.md:54-58,247-251`