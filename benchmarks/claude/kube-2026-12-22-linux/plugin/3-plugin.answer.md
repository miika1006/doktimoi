# Decision memo: the proposed production design for the API Deployment (Kubernetes v1.32 docs only)

**Recommendation:** Do not approve the design as written. Four parts are unsafe or don't fit together: the PDB and rollout settings conflict, networking is default-allow, Secrets are only base64-encoded in Git, and storage would get the default `Delete` reclaim policy. The probes, termination, HPA and topology spread each need explicit settings and testing.

Each claim is labelled: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs. Paths are relative to `docs/`.

---

### 1. Does the PDB guarantee five available replicas?

No, in none of the three cases.

- **Node failure.** Node failure is an *involuntary* disruption (`concepts/workloads/pods/disruptions.md:21-34`). Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:130-131`) **[G]**. If a node holds two replicas, availability drops to four.
- **Node drain.** A drain is *voluntary* (`disruptions.md:48-50`). `kubectl drain` uses the Eviction API and retries rejected evictions until the Pods are gone or a timeout is reached (`disruptions.md:107-116`). An eviction is allowed only if at least `minAvailable` Pods remain afterwards (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:70-72`) **[G]**. With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time. Because startup is slow, drains will be slow. By default, unhealthy Pods block the drain; the docs recommend the `AlwaysAllow` unhealthy-pod eviction policy (`disruptions.md:138-141`) **[C]**.
- **Rolling update.** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-137`) **[G]**. With `maxUnavailable: 2`, the old ReplicaSet can scale down immediately, so availability can fall to 4 (`concepts/workloads/controllers/deployment.md:1189-1199`).

**Recommended rollout:** `maxUnavailable: 0` with `maxSurge: 1` (or 2). The docs allow `maxUnavailable` to be 0 only if `maxSurge` is non-zero (`deployment.md:1203-1211`) **[C]**. This keeps six available Pods during a rollout, provided the cluster has spare capacity for the surge Pods **[P]**. Also budget headroom for node loss: run 7 or more replicas, or set `minAvailable: 4` (inference).

### 2. Spreading replicas across zones

Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1` (`concepts/scheduling-eviction/topology-spread-constraints.md:500-531`).

- **topologyKey** is a node-label key. Each distinct label value is a domain (`topology-spread-constraints.md:116-121`).
- **maxSkew** is the largest allowed difference from the global minimum when using `DoNotSchedule`. With `ScheduleAnyway`, the scheduler only gives preference to placements that reduce skew (`topology-spread-constraints.md:82-93`).
- **DoNotSchedule** is the default and leaves the Pod Pending when the constraint can't be met. **ScheduleAnyway** schedules the Pod anyway while minimising skew (`topology-spread-constraints.md:123-125`, `:292-295`).

**When a zone is unavailable** (inference from the above): with `DoNotSchedule`, replacement Pods may stay Pending. With `ScheduleAnyway`, they land in the surviving zones. The docs give three limits **[N]**:
- Constraints aren't guaranteed to hold after Pods are removed.
- The scheduler only knows about zones that have at least one node.
- Scaling down can leave the spread imbalanced.

(`topology-spread-constraints.md:607-623`)

**Suggestion:** `DoNotSchedule` with `minDomains: 3` for strict placement (`topology-spread-constraints.md:95-114`), or `ScheduleAnyway` if keeping capacity matters more during a zone outage **[C]**.

### 3. Probes for slow startup

- **startupProbe** (for example `failureThreshold: 30`, `periodSeconds: 10`, which gives up to 300 s), as in `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:322-340`. All other probes are disabled until it succeeds. If it fails, the container is killed and its restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:476-500`) **[G]**. Liveness and readiness delays start only after the startup probe succeeds (`configure-liveness-readiness-startup-probes.md:398-402`).
- **readinessProbe** runs for the container's whole lifecycle. A failure removes the Pod's IP from Service endpoints, which stops traffic, but does not restart the container (`configure-liveness-readiness-startup-probes.md:351-388`; `pod-lifecycle.md:486-491`).
- **livenessProbe**: a failure kills and restarts the container (`pod-lifecycle.md:479-484`). Keep the liveness check cheap and independent of the database, so a DB outage doesn't cause restart storms (inference).

### 4. Termination order

From `pod-lifecycle.md:559-660`:

1. The Pod is marked Terminating and the grace-period clock starts. The default is 30 s.
2. The `preStop` hook runs, and it counts against the grace period. If it is still running when the period expires, the kubelet grants a one-off 2 s extension (`:596-601`).
3. SIGTERM is sent to PID 1 in each container, in arbitrary order. The runtime may send the image's `STOPSIGNAL` instead (`:571-572`).
4. At the same time, the endpoint is marked terminating in EndpointSlices with `ready=false`, so load balancers stop sending it regular traffic. `serving` still shows the Pod's actual readiness (`:620-630`; `concepts/services-networking/endpoint-slices.md:102-117`).
5. When the grace period expires, SIGKILL is sent (`:633-637`).

**Is 30 s enough?** Nothing guarantees that long requests finish in 30 s **[N]**. The docs say that if `preStop` needs longer, "you must modify `terminationGracePeriodSeconds`" (`:599-601`). Set the grace period to at least the longest request time plus preStop time **[C]**. Note that eviction also uses this grace period (`disruptions.md:143-145`).

### 5. Resources

- **CPU limits** are enforced by throttling: a slower container, not a killed one. **Memory limits** are enforced by OOM kills, reactively and only under memory pressure (`concepts/configuration/manage-resources-containers.md:43-61`) **[G]**.
- **Missing CPU requests:** if any container lacks the relevant request, the Pod's CPU utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-103`). Utilization is calculated as a percentage of requested CPU (`reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v1.md:92`).

**Action:** set CPU and memory requests on every container, including sidecars **[C]**.

### 6. HPA behaviour

- **Missing metrics:** the average is recomputed assuming those Pods use 100% of the target on scale-down and 0% on scale-up.
- **Not-yet-ready Pods:** on scale-up they are assumed to use 0%.
- If the recomputed ratio reverses the scaling direction or falls within the tolerance, the HPA does nothing. The status still reports the original average (`horizontal-pod-autoscale.md:180-202`).
- **Scale-down stabilization:** the default window is 300 s. Scale-up has no window: up to 100% or 4 Pods every 15 s, whichever is larger (`horizontal-pod-autoscale.md:457-486`).

So actual scaling will often differ from the raw ratio, and slow startup makes this more pronounced. Requires the `metrics.k8s.io` API (`tasks/run-application/horizontal-pod-autoscale-walkthrough.md:263-267`) **[P]**.

### 7. Least-privilege networking

- **Default is fully open.** Pods are non-isolated by default. A Pod becomes isolated for ingress or egress once any policy with that `policyType` selects it (`concepts/services-networking/network-policies.md:53-73`).
- **Policies are additive.** They are combined as a union, so evaluation order doesn't matter.
- **Both ends must allow a connection:** the source's egress policy and the destination's ingress policy (`network-policies.md:75-81`).

**Plan:**
1. Apply default-deny for both ingress and egress (`network-policies.md:256-262`).
2. Allow ingress from the ingress controller or clients on the API port.
3. Allow egress from the API to the database's port.
4. Allow ingress on the database from the API Pods.
5. Allow egress to DNS. The DNS Service listens on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:160-181`), and the protocol must be specified because it defaults to TCP (`reference/kubernetes-api/policy-resources/network-policy-v1.md:207-209`).

The DNS egress rule is my inference: the policy page reviewed contains no DNS example.

**Prerequisite:** a network plugin that implements NetworkPolicy. Without one, policies "will have no effect" (`network-policies.md:47-49`) **[P]**. Only TCP, UDP and SCTP behaviour is defined (`network-policies.md:266-279`).

### 8. Secrets

- **Base64 is not protection.** It is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default (`secret.md:35-37`). **Remove plaintext Secrets from Git.**
- **Enable encryption at rest**, which is optional and therefore must be configured. It makes etcd backups unreadable (`tasks/administer-cluster/securing-a-cluster.md:253-265`). Restrict access to the encryption configuration file, which contains keys (`tasks/administer-cluster/encrypt-data.md:417-422`). Rewrite existing Secrets so they are encrypted (`tasks/administer-cluster/kms-provider.md:372-377`).
- **Why Pod-creation rights matter:** anyone who can create Pods, Deployments or other workloads in a namespace can read every Secret there and act as any service account in it (`secret.md:37-40`; `concepts/security/rbac-good-practices.md:102-120`).
- **RBAC:** grant least privilege, and treat namespaces as the trust boundary.

### 9. Storage reclaim policy

Dynamically provisioned PVs inherit the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`).

**Changing the class doesn't change existing PVs.** The docs say an existing PV "must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). That changing the class leaves existing PVs alone is my inference from that wording.

| Policy | When the PVC is deleted |
|---|---|
| `Retain` | The PV becomes "Released" and is not reused. Cleanup is manual, and the storage asset survives even if the PV object is deleted (`persistent-volumes.md:187-199`). |
| `Delete` | Both the PV and the external storage asset are deleted (`persistent-volumes.md:203-206`). |

**StatefulSet deletion or scale-down** is a separate question: it does *not* delete PVCs by default (`Retain`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`) controls this, and it requires the `StatefulSetAutoDeletePVC` feature gate. A replacement Pod after a node failure keeps its existing PVC (`concepts/workloads/controllers/statefulset.md:389-436`).

**For database volumes:** use `Retain`.

### 10. Prioritized checklist

1. Move Secrets out of Git, enable and verify encryption at rest, and audit RBAC (Q8).
2. Set `maxUnavailable: 0` and `maxSurge: 1`, and reconcile the PDB with node-loss headroom, using `AlwaysAllow` (Q1).
3. Set requests and limits on all containers, then confirm the HPA reports utilization (Q5–6).
4. Add startup, readiness and liveness probes, then run a timed cold start (Q3).
5. Raise `terminationGracePeriodSeconds` and add a preStop or drain step. Test with in-flight long requests (Q4).
6. Add zone topology spread and run a zone-failure drill (Q2).
7. Apply default-deny plus explicit allows, including DNS, and test with the real CNI (Q7).
8. Set the StorageClass to `Retain` and patch existing PVs (Q9).
9. Drain a node under load and check availability stays at or above 5.

**Limits that still need validation, because the docs don't establish them:**
- Actual worst-case request duration versus the grace period.
- Whether the CNI enforces NetworkPolicy and which protocols it covers.
- Whether spare cluster capacity exists for surge Pods and rescheduling during a zone outage.
- How the database behaves under connection churn.
- HPA reaction time given slow startup.
- Whether the drain timeouts used by cluster automation (configured outside these docs) suit the slow drains.