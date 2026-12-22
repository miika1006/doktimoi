I have the evidence I need from the docs, so I'm writing the memo now.

# Decision memo: reviewing the six-replica API design against the Kubernetes v1.32 docs

**Verdict:** Don't approve the design as proposed. With six replicas, `minAvailable: 5` leaves room for only one voluntary eviction at a time. `maxUnavailable: 2` conflicts with that. Under the default-allow network, base64 Secrets in Git and the default `Delete` reclaim policy, the documented defaults are unsafe. All paths below are relative to `docs/`.

Labels used below: **[G]** documented guarantee or behaviour, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs.

---

### 1. Does the PDB guarantee five available replicas?

**No, not in any of the three cases.**

- **Node failure:** **[G]** Hardware failure, a VM that disappears and node-pressure eviction are involuntary disruptions (`concepts/workloads/pods/disruptions.md:26-34`). "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:130-131`).
- **Node drain:** **[G]** `kubectl drain` uses the Eviction API, which respects the PDB. Rejected evictions are retried until the pods terminate or a timeout is reached (`disruptions.md:107-120`). With 6 replicas and 5 required, only one pod can be evicted at a time (same logic as `disruptions.md:117-120`).
  - **[G]** If the budget allows zero evictions, the drain never completes (`tasks/run-application/configure-pdb.md:157-161`).
  - **[C]** The docs recommend the `AlwaysAllow` unhealthy-pod eviction policy so that misbehaving pods don't block drains (`disruptions.md:138-141`).
  - **[G]** Deleting pods or Deployments directly bypasses the PDB (`disruptions.md:62-65`).
- **Rolling update:** **[G]** Rollout pods "do count against the disruption budget, but workload resources (such as Deployment…) are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). `maxUnavailable: 2` therefore allows 4 available pods.

**Recommendation [C]:** Use `maxUnavailable: 0` with `maxSurge: 1`, or `maxUnavailable: 1`. `maxUnavailable` cannot be 0 if `maxSurge` is also 0, and percentages round down (`concepts/workloads/controllers/deployment.md:1191-1199`). Also consider `minAvailable: 4` (or `maxUnavailable: 1`) on the PDB. That way a pod still mid-rollout or failed on a node doesn't block drains for long.

### 2. How should replicas be spread across zones?

**[C]** Use `topologySpreadConstraints` (`concepts/scheduling-eviction/topology-spread-constraints.md:53-71`) with these settings:
- `topologyKey: topology.kubernetes.io/zone`
- `maxSkew: 1`
- `labelSelector` matching the app

With six replicas this gives a 2/2/2 layout.

**[G]** What the fields mean:
- **`maxSkew`:** With `DoNotSchedule`, `maxSkew` is the maximum allowed difference from the global minimum (`:83-91`).
- **`ScheduleAnyway`:** The scheduler only gives preference to placements that reduce skew (`:92-93`).
- **`DoNotSchedule`:** The incoming Pod stays Pending if the constraint can't be met (`:292-295`).
- **`topologyKey`:** Nodes without the topology label are skipped (`:292-295`).
- **`minDomains`:** If there are fewer eligible domains than `minDomains`, the global minimum is treated as 0 (`:109-114`).

**When a zone is unavailable:**
- **[N]** The docs don't describe zone-outage behaviour directly.
- **Inference:** With `DoNotSchedule`, replacement pods may stay Pending. Setting `minDomains: 3` would make that strict behaviour deliberate. `ScheduleAnyway` would keep capacity available at the cost of balance. The team has to choose between those two.

### 3. Which probes fit slow startup?

**[C]** Add a `startupProbe` using the same check as the liveness probe. Set `failureThreshold × periodSeconds` to cover the worst-case startup time; the docs' example is 30 × 10 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-340`).

**[G]** How each probe behaves:
- **Other probes begin** only after the startup probe succeeds; until then they are disabled. A failed startup probe kills the container (`concepts/workloads/pods/pod-lifecycle.md:493-498`; `reference/kubernetes-api/workload-resources/pod-v1.md:1028`).
- **Traffic stops** when readiness fails: the Pod IP is removed from the Service endpoints. Readiness starts as `Failure` before the initial delay (`pod-lifecycle.md:485-490`).
- **The container restarts** when liveness fails: the kubelet kills it and applies the restart policy (`pod-lifecycle.md:479-483`).

**[C]** Keep the liveness probe a shallow check that only shows the process is alive. **Inference:** a database dependency belongs in readiness, not liveness.

### 4. What happens during termination, and is 30 seconds enough?

**[G]** Termination order:
1. The preStop hook runs first if one is defined. The default grace period is 30 s. If preStop is still running when the grace period expires, the kubelet gives a one-off 2 s extension (`pod-lifecycle.md:587-597`).
2. TERM is then sent to PID 1 in each container, in arbitrary order (`:604-611`).
3. When the grace period expires, SIGKILL is sent to any processes still running (`:571-573`, `:636-640`).
4. At the same time as shutdown starts, the endpoint is marked terminating with `ready=false`. Load balancers stop sending regular traffic, and the `serving` condition shows actual readiness for draining (`:613-630`; `concepts/services-networking/endpoint-slices.md:104-108`).

**The grace-period clock:** **Inference:** the preStop hook appears to run inside the grace period, since the docs say a preStop hook that "needs longer… you must modify `terminationGracePeriodSeconds`" (`:598-601`).

**Is 30 s enough?** **[N]** No. Nothing guarantees that 30 s finishes long requests. Set the grace period to longer than your longest request plus preStop time.

### 5. CPU requests, limits, throttling, OOM and HPA

- **[G]** CPU limits are enforced by throttling (`concepts/configuration/manage-resources-containers.md:43-46`).
- **[G]** A container that keeps using more memory than its limit is terminated, and then restarted if possible (`tasks/configure-pod-container/assign-memory-resource.md:132-136`).
- **[G]** CPU limits "can have unintended effects on auto-scaling". Setting a memory limit above the request can expose the node to OOM (`concepts/security/security-checklist.md:143-152`).
- **[G]** HPA calculates utilization as a percentage of the request. If any container is missing a request, "CPU utilization for the Pod will not be defined and the autoscaler will not take any action" (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).

**[C]** Set CPU requests on every container, and set a memory limit equal to the memory request.

### 6. How HPA handles missing metrics, unready Pods and scale-down

**[G]** The basic formula is `ceil(current × ratio)`, with a 0.1 tolerance (`horizontal-pod-autoscale.md:131-148`). Several things make the result differ from that raw ratio:
- **Terminating and failed pods:** Pods being deleted are ignored, and failed pods are discarded (`:156-160`).
- **Missing metrics:** Pods without metrics are assumed to use 100% of the target on scale-down and 0% on scale-up (`:184-186`).
- **Not-yet-ready pods:** When scaling on CPU, these are set aside. If they are present when scaling up, they are assumed to use 0%, which dampens the scale-up (`:165-191`).
- **Initialization periods:** The readiness delay is 30 s and the CPU initialization period is 5 min (`:169-182`).
- **Reversal:** If the recalculated ratio reverses direction, no scaling happens (`:193-197`).
- **Status display:** The HPA status shows the original utilization, not the recalculated ratio (`:199-202`).
- **Default stabilization:** Scale-down uses a 300 s stabilization window. Scale-up has no window and adds at most 100% or 4 pods per 15 s (`:461-486`).

**[P]** HPA needs `metrics.k8s.io`, usually provided by Metrics Server (`:111-116`).

### 7. Replacing default-allow networking with least privilege

**[G]** How isolation works:
- **Default:** With no policies, all traffic in the namespace is allowed (`concepts/services-networking/network-policies.md:210-212`).
- **Isolation:** A pod becomes isolated for ingress or egress only when a policy that selects it lists that direction in `policyTypes` (`:59-73`).
- **Additive:** Allow lists combine additively, and there are no explicit deny rules (`:66`, `:73`, `:459-460`).
- **Both ends:** A connection is allowed only if the source's egress policy and the destination's ingress policy both allow it (`:79-81`).
- **Node and localhost traffic:** Traffic from the pod's own node is always allowed into an ingress-isolated pod (`:70-72`), and pods can't block localhost or traffic from their node (`:461-462`).
- **Layer 4 only:** NetworkPolicy covers TCP, UDP and SCTP (`:266-279`).
- **No targeting by name:** You can't select Services by name or handle TLS (`:440-456`).
- **`ipBlock`:** Behaviour with NAT varies by plugin (`:192-203`).

**[P]** Without a network plugin that supports NetworkPolicy, policies have no effect (`:47-49`).

**[C]** Recommended policies:
- Default-deny for both ingress and egress (`:256-262`).
- Allow ingress to the API from the ingress or load-balancer source.
- Allow egress from the API to the database.
- Allow ingress at the database from the API.
- Allow egress to DNS.

**[N]** DNS: the retrieved docs don't give a DNS-specific rule. **Inference:** once egress is isolated, DNS lookups need an explicit allow rule.

### 8. Is base64 enough to protect Secrets?

**No.**
- **[G]** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and anyone who can create a Pod or Deployment in the namespace can read all Secrets in it (`concepts/configuration/secret.md:35-41`).
- **[G]** Base64 "is obscured but not secret" (`secret.md:305-307`).
- **[C]** The docs list these steps:
  - Turn on encryption at rest through `EncryptionConfiguration` (`tasks/administer-cluster/encrypt-data.md:683-699`).
  - Use least-privilege RBAC.
  - Limit Secret access to specific containers.
  - Consider external secret stores (`secret.md:43-49`).
- **[G]** Permission to create workloads implicitly grants access to Secrets, PersistentVolumes and the permissions of any ServiceAccount in the namespace. Boundaries within a namespace are weak (`concepts/security/rbac-good-practices.md:102-120`).

**[N]** The docs don't cover Git storage specifically. **Inference:** keeping plain base64 Secrets in Git exposes them to everyone with repository access.

### 9. StorageClass reclaim policy and existing volumes

- **[G]** Dynamically provisioned PVs take their reclaim policy from the StorageClass when they are created, and the default is `Delete`. To change an existing PV, you must "edit or patch" the PV itself (`concepts/storage/persistent-volumes.md:203-210`; `concepts/storage/storage-classes.md:128-135`).
- **Inference:** Changing the StorageClass later doesn't change PVs that already exist.
- **[G] Retain:** After the PVC is deleted, the PV is "released" and the data stays. Cleanup is manual (`persistent-volumes.md:186-200`).
- **[G] Delete:** Removes both the PV and the external storage asset (`:203-206`).
- **[G] StatefulSet deletion or scale-down:** Neither deletes the volumes (`tutorials/stateful-application/cassandra.md:241-247`; `tasks/run-application/run-replicated-stateful-application.md:457-463`). Deleting the PVCs, however, may delete the data, depending on the reclaim policy.
- **[P]/[C]** `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`) controls automatic PVC deletion. It requires the `StatefulSetAutoDeletePVC` feature gate (`concepts/workloads/controllers/statefulset.md:391-411`).

**[C]** Use `Retain` for database volumes.

### 10. Prioritized rollout and validation checklist

1. **Secrets:** Turn on encryption at rest, remove plain Secrets from Git, and restrict get/list on Secrets and Pod/Deployment creation through RBAC (Q8).
2. **Storage:** Use a `Retain` StorageClass and patch existing PVs; check that PVC deletion follows a runbook (Q9).
3. **Network:** Confirm the CNI enforces NetworkPolicy, then apply default-deny plus allow rules for ingress, the database and DNS. Test both ends of each connection (Q7).
4. **Rollout and PDB:** Set `maxUnavailable: 0` with `maxSurge: 1`, size the PDB so drains can make progress, and set the `AlwaysAllow` eviction policy (Q1).
5. **Probes:** Add a startup probe sized to the worst-case startup; keep liveness shallow and readiness meaningful (Q3).
6. **Termination:** Add a preStop drain and set a grace period longer than the longest request (Q4).
7. **Resources and HPA:** Set CPU requests everywhere, use a memory limit equal to the request, and check that Metrics Server is present (Q5–6).
8. **Zone spread:** Use `maxSkew: 1` on the zone key and choose `DoNotSchedule` or `ScheduleAnyway` explicitly (Q2).

**Limits still to validate, because these docs don't guarantee them:**
- **(a)** Actual worst-case startup time and longest request duration, against the probe settings and the grace period.
- **(b)** Whether there's spare capacity to place replacement pods in two zones, and whether the PDB lets drains finish, during a zone outage.
- **(c)** Whether the CNI actually enforces the policies, including how DNS and `ipBlock` behave behind NAT.
- **(d)** Whether HPA reacts fast enough given the 30 s / 5 min readiness handling and the 300 s scale-down window.
- **(e)** Database connection limits and failover when HPA scales the replica count up.
- **(f)** Whether the storage backend honours `Retain` and whether backups restore.