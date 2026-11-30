# Decision memo: production readiness of the zone-spread API Deployment (Kubernetes v1.32 docs)

**Verdict:** Do not approve the design as proposed. Four parts conflict with the documentation: the rollout settings, default-allow networking, Secrets stored in Git, and the storage reclaim defaults. The PDB is a useful control, but it only applies to voluntary evictions. All paths below are relative to `docs/`.

Labels used: **[G]** documented guarantee/behavior, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs.

## 1. What the PDB (minAvailable: 5) covers

- **Node failure:** No protection. **[G]** "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:92-145`). A budget "does not truly guarantee" its count, because a node can fail while the workload is already at the minimum (`tasks/run-application/configure-pdb.md:148-176`). If a zone holding two replicas is lost, four remain.
- **Node drain:** Protected. **[G]** `kubectl drain` uses the Eviction API. Rejected evictions are retried until they succeed or a timeout is reached, so with 6 replicas and a minimum of 5, only one Pod is evicted at a time (`disruptions.md:92-145`). **[C]** The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy so that unhealthy Pods do not block a drain. If minAvailable equaled the replica count, the drain would never complete (`configure-pdb.md:148-176`).
- **Rolling update:** Not limited. **[G]** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-145`). With `maxUnavailable: 2`, the Deployment may drop to 4 available Pods. Percentages round down, and maxUnavailable can be 0 only if maxSurge is not 0 (`concepts/workloads/controllers/deployment.md:1189-1215`).
- **Recommendation [C]:** Use `maxSurge: 1, maxUnavailable: 0`, or at most `maxUnavailable: 1`. Consider `maxUnavailable: 1` in the PDB instead of minAvailable; the docs recommend it because it follows replica changes (`configure-pdb.md:148-176`). **[P]** This only works if readiness reflects real availability (see question 3).

## 2. Spreading replicas across zones

**[C]** Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`. Each label value is one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:104-130`).

**[G]** What the settings mean:
- `maxSkew` is the largest permitted difference between a domain's count of matching Pods and the global minimum (`…:76-93`).
- `DoNotSchedule` is the default. A Pod that would break the constraint is not scheduled.
- `ScheduleAnyway` still schedules the Pod and only prefers placements with less skew. That preference is weighed together with other scheduling priorities (`…:104-130`, `…:335-354`).
- `minDomains` works only together with `DoNotSchedule` (`…:104-130`).

**When a zone is unavailable:**
- **[G]** Pods on not-ready or unreachable nodes stay bound for 300 seconds by default (`concepts/scheduling-eviction/taint-and-toleration.md:261-290`).
- **[G]** The scheduler learns zones only from existing nodes. Spreading is not maintained after Pods are removed (`topology-spread-constraints.md:605-623`).
- **[N]** The docs do not spell out how `DoNotSchedule` behaves during a zone outage. Replacement Pods may stay Pending, so the outage behavior must be tested. `ScheduleAnyway` trades even spread for schedulability.

## 3. Probes for slow startup

**[G]** While a startup probe is defined, all other probes are disabled until it succeeds. A failed startup probe or liveness probe kills the container, which then follows the restart policy. A failed readiness probe removes the Pod's IP from the Service endpoints. Readiness defaults to Failure before its initial delay (`concepts/workloads/pods/pod-lifecycle.md:474-500`).

**[C]** Give the startup probe the same check as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup time. For example, 30 × 10 s allows 300 s; if startup never succeeds, the container is killed after 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`, `pod-lifecycle.md:544-557`). Keep liveness strict for deadlock detection.

Summary:
- **Traffic stops** when readiness fails.
- **The container restarts** when startup or liveness fails.
- **Liveness and readiness begin** only after the startup probe has succeeded once.

## 4. Termination order and the 30-second grace period

**[G]** The sequence is:
1. The Pod is marked terminating, and the grace-period clock starts.
2. The preStop hook runs. The clock "begins before the PreStop hook is executed" (`reference/kubernetes-api/workload-resources/pod-v1.md:992-1012`).
3. If preStop overruns, the kubelet grants a one-time 2-second extension.
4. SIGTERM is sent, possibly replaced by the image's STOPSIGNAL. Containers receive it in arbitrary order.
5. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:568-610`, `:634-660`).

**[G]** At the same time, terminating endpoints stay in EndpointSlices with `ready=false`, so load balancers stop sending regular traffic to them. `serving` shows the Pod's actual readiness while it terminates (`pod-lifecycle.md:612-634`, `concepts/services-networking/endpoint-slices.md:100-117`).

**Thirty seconds is not guaranteed to finish long requests.** It is only the default (`pod-lifecycle.md:568-610`), and preStop time counts against it. **[C]** Set `terminationGracePeriodSeconds` to at least preStop time plus the longest request plus a margin. **[N]** The docs do not establish how quickly external load balancers stop routing to a terminating Pod.

## 5. Requests, limits, throttling and OOM

**[G]**
- A container may use more than its request if the node has capacity.
- A CPU limit is a hard limit, enforced by throttling.
- A memory limit is enforced reactively: the container is OOM-killed under memory pressure, and the kubelet can restart it.
- A limit set without a request is copied as the request (`concepts/configuration/manage-resources-containers.md:27-67`).
- Under node OOM, low-QoS containers that use far more memory than they requested are killed first (`concepts/scheduling-eviction/node-pressure-eviction.md:432-460`).

**[G] Effect on HPA:** If any container lacks a CPU request, the Pod's CPU utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:93-102`). Usage is summed across containers, which can hide one hot container (`…:255-281`).

**[C]** Set CPU and memory requests on every container, including sidecars, and set a memory limit. **[N]** Whether to set a CPU limit, given throttling on a latency-sensitive API, needs load testing.

## 6. How the HPA computes scaling

**[G]**
- Pods being deleted are ignored, and failed Pods are discarded.
- Pods with missing metrics are set aside. For CPU, Pods that are not yet ready, or whose metric predates readiness, are also set aside. The readiness window defaults to 30 s and the CPU initialization period to 5 min.
- For missing metrics, the average is recomputed assuming 100% of target for a scale-down and 0% for a scale-up. Not-yet-ready Pods count as 0% for a scale-up.
- If the recomputed ratio reverses direction or falls within tolerance, no scaling happens.
- The HPA status shows the original, unadjusted average (`horizontal-pod-autoscale.md:150-205`).
- **Defaults:** a 300-second scale-down stabilization window. Scale-up has no window and may add 4 Pods or 100% per 15 s, whichever is larger (`…:455-486`).

For this design, slow startup means new Pods dampen further scale-up while they start, so the replica count can differ from the raw ratio.

## 7. Least-privilege networking

**[P]** NetworkPolicy has no effect without a network plugin that implements it (`concepts/services-networking/network-policies.md:45-49`).

**[G]**
- Ingress and egress isolation are independent. A Pod becomes isolated in a direction once any policy selects it with that direction in its policy types.
- Allowed connections are the union of all applicable policies, and reply traffic is implicitly allowed.
- Ingress from the Pod's own node is always allowed.
- A connection needs both the source's egress and the destination's ingress to allow it (`…:51-81`).
- A default-deny ingress policy does not affect egress (`…:214-222`). An allow-all egress policy overrides any later restriction (`…:244-252`).

**[C]** Apply default-deny for both ingress and egress. Then allow ingress from the client tier or ingress controller, and egress to the database port. Allow the database's own ingress from the API.

**[N]** The retrieved documents do not include a DNS egress example. It follows from egress isolation that DNS must be allowed explicitly; validate this.

## 8. Secrets

**Base64 encoding is not protection.**
- **[G]** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. Anyone who can create a Pod, or indirectly a Deployment, in a namespace can read any Secret in that namespace (`concepts/configuration/secret.md:1-53`).
- **[C]** Required steps: encryption at rest, least-privilege RBAC on Secrets, restricted container access, and an external store if possible. Prefer volume mounts over environment variables (`concepts/security/security-checklist.md:245-275`).
- **Decision:** Remove Secret manifests from Git. The docs establish that base64 offers no protection. **[N]** They do not cover Git workflows.

## 9. Reclaim policy and storage

**[G]**
- Dynamically provisioned PVs take the StorageClass's `reclaimPolicy`, which defaults to `Delete`. Manually created PVs keep the policy they were given at creation (`concepts/storage/storage-classes.md:126-135`).
- **Delete** removes both the PV and the external storage asset. Otherwise, a PV "must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`).
- **Retain** keeps the PV as "released" after its PVC is deleted. Reclaiming it is manual, and the storage asset still exists after the PV object is deleted (`…:185-199`).

**[N]** The documents do not say that changing a class's policy rewrites existing PVs. Treat existing PVs as unchanged and patch them one by one.

**PVC deletion versus StatefulSet deletion or scale-down:**
- **[G]** Deleting or scaling down a StatefulSet does not delete its volumes (`concepts/workloads/controllers/statefulset.md:47-64`).
- **[G]** `persistentVolumeClaimRetentionPolicy` defaults to `Retain` for both `whenDeleted` and `whenScaled`; `Delete` removes the PVCs (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-157`).
- Deleting the PVC is what triggers the PV's reclaim policy.

**[C]** Use `Retain` for database data.

## 10. Prioritized rollout and validation checklist

1. **[P]** Confirm the network plugin enforces NetworkPolicy. Apply default-deny for ingress and egress, then explicit allows (Q7).
2. Enable encryption at rest, tighten RBAC including Pod-create rights, and remove Secrets from Git (Q8).
3. Set the database StorageClass and existing PVs to `Retain`, and keep the StatefulSet retention policy at `Retain` (Q9).
4. Set requests on all containers and a memory limit. Then enable CPU HPA (Q5–6).
5. Configure startup, readiness and liveness probes sized to measured startup time (Q3).
6. Change the rollout to `maxSurge: 1, maxUnavailable: 0`. Use PDB `maxUnavailable: 1` with `AlwaysAllow` (Q1).
7. Add a zone spread constraint with `maxSkew: 1` (Q2).
8. Size `terminationGracePeriodSeconds` and preStop to the longest request (Q4).
9. Test a drain, a rollout, a node kill and a zone outage under load.

**Limits that still need validation (not guaranteed by these docs):**
- Availability during node or zone failure: PDBs do not cover involuntary loss, and nodes are held for 300 s.
- Whether the longest requests finish within the grace period, and how fast external load balancers drain.
- Scheduling of replacement Pods under `DoNotSchedule` during a zone outage, and how node autoscaling interacts with spreading.
- Whether the network plugin enforces policy, and whether DNS works under egress isolation.
- HPA responsiveness given slow startup and the 300-second scale-down window.
- Behavior of existing PVs after a StorageClass policy change.