# Decision memo: production API on Kubernetes v1.32

**Decision: do not approve as proposed.** Three defects block approval: the rollout setting contradicts the five-replica goal, base64 Secrets in Git are not protected, and networking is unrestricted. The 30-second grace period and the storage policy also need evidence.

Labels: **[G]** documented guarantee or behavior, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs. *Inference* marks my reasoning. Paths are relative to `docs/`.

### 1. Disruption budget: no general guarantee

- **Node failure [G]:** a PDB cannot prevent involuntary disruptions, though they count against the budget. (`concepts/workloads/pods/disruptions.md:130-131`; `tasks/run-application/configure-pdb.md:148-155`)
- **Node drain [G]:** evictions are allowed only if at least five healthy Pods remain. **[P]** The tool must use the Eviction API, not direct deletion. (`tasks/run-application/configure-pdb.md:133-134`; `concepts/workloads/pods/disruptions.md:107-119`)
- **Rolling update [G]:** Deployments are not limited by PDBs. (`concepts/workloads/pods/disruptions.md:133-136`) With six replicas, `maxUnavailable: 2` permits four available.

**[C]** Use `maxUnavailable: 0, maxSurge: 1`. (`concepts/workloads/controllers/deployment.md:1189-1211`) **[P]** Provide spare capacity, because terminating Pods can push usage above the surge figure. (`concepts/workloads/controllers/deployment.md:327-332`)

*Inference:* keep the HPA minimum above five, since `minAvailable` equal to the replica count blocks drains. (`tasks/run-application/configure-pdb.md:157-161`)

### 2. Zone spreading

`topologyKey` names the node label that defines domains. With `DoNotSchedule`, `maxSkew` is the maximum permitted difference between the target domain and the global minimum. `DoNotSchedule` leaves violating Pods unscheduled, while `ScheduleAnyway` only prefers lower skew **[G]**. (`concepts/scheduling-eviction/topology-spread-constraints.md:82-126`)

**[C]** Use `topology.kubernetes.io/zone`, `maxSkew: 1` and `DoNotSchedule`, targeting 2/2/2. Add a hostname constraint with `ScheduleAnyway`.

**Zone loss:** *Inference:* 2/2/2 drops to four Pods, below five. Keeping five through a zone loss needs at least eight replicas (3/3/2).

- If every node in a zone is unhealthy, eviction proceeds at the normal rate. In a partial outage it slows, or stops in clusters of 50 nodes or fewer. (`concepts/architecture/nodes.md:236-262`)
- Node taints are ignored in skew calculations by default. (`concepts/scheduling-eviction/topology-spread-constraints.md:178-189`) *Inference:* a failed zone can therefore remain the global minimum and leave replacements Pending. Test `nodeTaintsPolicy: Honor`, and avoid `minDomains: 3` if recovery in two zones matters more than strict spread.
- Balance is not maintained after Pods are removed. (`concepts/scheduling-eviction/topology-spread-constraints.md:605-611`)

### 3. Probes

- **Startup:** while it runs, the other probes are disabled. Set `failureThreshold × periodSeconds` above worst-case startup; 30 × 10 s allows 300 s. If it never succeeds, the container is killed and handled by `restartPolicy` **[G]**. (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35`, `:313-347`)
- **Readiness:** begins after startup succeeds. Failure removes the Pod from Service endpoints but does not restart the container **[G]**. (`concepts/workloads/pods/pod-lifecycle.md:485-497`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:411-422`)
- **Liveness:** also begins after startup. Reaching its failure threshold triggers a restart. **[C]** Use a higher threshold than readiness and detect only unrecoverable faults, because poor liveness checks can cause cascading failures. (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:19-21`, `:37-48`)

*Inference:* do not make liveness depend on the database.

### 4. Termination

1. Deletion records the grace deadline. The countdown starts **before** `preStop` runs. (`reference/kubernetes-api/workload-resources/pod-v1.md:1008`)
2. `preStop` runs, then TERM is sent. A hook still running at expiry gets one two-second extension. (`concepts/workloads/pods/pod-lifecycle.md:590-604`)
3. In parallel, the control plane updates endpoints. Terminating endpoints are not removed immediately, but they report `ready: false`; `serving` shows actual readiness for draining. (`concepts/workloads/pods/pod-lifecycle.md:612-632`) The exception is `publishNotReadyAddresses`. (`concepts/services-networking/endpoint-slices.md:91-117`)
4. At expiry, remaining processes receive SIGKILL. (`concepts/workloads/pods/pod-lifecycle.md:634-640`)

**Thirty seconds is a deadline, not a completion guarantee.** **[C]** Set it above `preStop` time + longest supported request + margin. **[P]** The application must handle TERM and finish open requests. Hard node-pressure eviction uses zero grace. (`concepts/scheduling-eviction/node-pressure-eviction.md:32-36`)

### 5. CPU and memory

- A **CPU request** is the denominator for HPA utilization. (`tasks/run-application/horizontal-pod-autoscale.md:88-102`)
- A **CPU limit** is a hard limit enforced by throttling. A **memory limit** is enforced reactively by OOM kills, so an over-limit container may not die immediately **[G]**. (`concepts/configuration/manage-resources-containers.md:43-54`)
- If any container lacks the relevant request, the Pod's CPU utilization is undefined and the HPA takes no action for that metric **[G]**. (`tasks/run-application/horizontal-pod-autoscale.md:99-102`) If only a limit is set and no admission default applies, Kubernetes copies the limit as the request. (`concepts/configuration/manage-resources-containers.md:63-67`)

**[C]** Set explicit requests on every container, including sidecars. CPU limits can have unintended autoscaling effects. (`concepts/security/security-checklist.md:142-148`) **[N]** Correct values require load tests.

### 6. HPA behavior

**[P]** The `metrics.k8s.io` API must be available, generally through metrics-server. (`tasks/run-application/horizontal-pod-autoscale.md:352-360`)

- **Missing metrics:** assumed to be 100% of target for scale-down and 0% for scale-up.
- **Not-yet-ready Pods:** set aside initially, then counted as 0% for scale-up.
- If the recalculated ratio reverses direction or falls within tolerance, no scaling occurs. (`tasks/run-application/horizontal-pod-autoscale.md:159-202`)

*Example (inference):* four Pods at 90% with a 60% target suggest a 1.5 ratio. Two additional unready Pods counted at 0% bring the average to 60%, so nothing scales.

The default downscale window is 300 seconds and uses the **highest** recommendation within it. (`tasks/run-application/horizontal-pod-autoscale.md:213-218`, `:480-486`) Results also differ from the raw ratio because of rounding up, the 0.1 default tolerance (`:135-147`), rate policies and replica bounds. **[C]** Remove `spec.replicas` from the manifest using the documented migration, which avoids a temporary drop to one Pod. (`:564-590`)

### 7. Network least privilege

**[P]** The network plugin must enforce NetworkPolicy; otherwise the objects have no effect. (`concepts/services-networking/network-policies.md:45-49`)

Pods are non-isolated by default, separately for ingress and egress. Once a policy selects a Pod for a direction, only the union of allowed traffic passes. Both source egress and destination ingress must permit a connection; replies are implicitly allowed **[G]**. (`concepts/services-networking/network-policies.md:59-81`)

**[C]** Apply default-deny in both directions (`:254-262`), then allow:

- approved clients → API port;
- API egress → database port, with matching database ingress;
- API egress → cluster DNS.

*Inference:* default-deny egress also blocks DNS, so it needs an explicit rule. My searches found no DNS recipe in this corpus; verify resolver labels, ports and protocols in the cluster.

**[N]** ICMP behavior is undefined (`:264-279`), and the effect of policy changes on existing connections is implementation-defined (`:466-472`).

### 8. Secrets

**Base64 is insufficient.** The docs call an encoded credential "obscured but not secret." (`concepts/configuration/secret.md:305-307`) *Inference:* anyone who can read the repository can decode it. Remove the values from Git and its history, and rotate them.

- **Encryption at rest:** etcd storage is plain text by default. Configure a non-`identity` provider first. (`tasks/administer-cluster/encrypt-data.md:53-73`) Existing Secrets must be rewritten. (`:590-615`) KMS keeps keys outside the cluster. (`:359-367`) This does not protect Git or authorized API reads (*inference*).
- **RBAC:** use namespace-scoped, minimal, non-wildcard permissions. `get`, `list` and `watch` all expose Secret contents. (`concepts/security/rbac-good-practices.md:24-35`, `:93-98`)
- **Pod creation:** anyone who can create Pods or Deployments in a namespace can read its Secrets and use its service accounts' access. Restrict that permission and separate trust levels by namespace. (`concepts/configuration/secret.md:36-48`; `concepts/security/rbac-good-practices.md:100-120`)

### 9. Storage

Dynamically provisioned PVs inherit the class policy at creation, defaulting to `Delete`; otherwise the **PV itself** must be edited or patched. (`concepts/storage/persistent-volumes.md:203-210`; `concepts/storage/storage-classes.md:128-132`) *Inference:* changing or replacing a StorageClass does not retroactively protect existing PVs.

| Event | Result |
|---|---|
| PVC deleted, `Retain` | PV and data remain, released; reclaim manually |
| PVC deleted, `Delete` | PV and backing storage deleted, where the plugin supports it |
| StatefulSet deleted or scaled down | PVCs retained by default |

(`concepts/storage/persistent-volumes.md:185-210`; `concepts/workloads/controllers/statefulset.md:53-55`)

StatefulSet `whenDeleted` or `whenScaled: Delete` removes PVCs, after which the PV policy applies. (`concepts/workloads/controllers/statefulset.md:389-421`, `:438-446`)

**[C]** Use `Retain` for database PVs. For zonal storage, consider `WaitForFirstConsumer`. **[P]** The CSI driver must support it. (`concepts/storage/storage-classes.md:173-200`) **[N]** `Retain` is not a backup.

### 10. Prioritized rollout and validation

**Before production**
1. Remove and rotate Git Secrets; enable encryption, rewrite existing Secrets, and audit RBAC and workload creation.
2. Patch database PVs to `Retain`; complete a restore test.
3. Set `maxUnavailable: 0, maxSurge: 1`; confirm surge capacity.
4. Add probes, CPU and memory requests, and a measured grace period.

**In staging**

5. Confirm plugin enforcement; apply DNS and database allowances with default-deny, then test allowed and denied paths.
6. Add zone spreading; set the HPA minimum to at least six, or eight if five must survive a zone loss.
7. Under load, test a rollout, drain, node loss, zone loss, missing metrics and long requests during termination.

**In production**

8. Roll out gradually, watching availability, Pending Pods, throttling, OOM kills and dropped requests. Halt if fewer than five Pods are available.

**Still requiring validation [N]**
- Whether the longest request finishes and clients or load balancers drain correctly.
- Whether two zones have enough capacity, and how quickly replacements become ready.
- Whether the CNI enforces policies as expected, including on existing connections.
- Whether the database tolerates HPA-driven connection growth, fails over and restores correctly.
- Whether CPU tracks load for long, possibly I/O-bound requests.