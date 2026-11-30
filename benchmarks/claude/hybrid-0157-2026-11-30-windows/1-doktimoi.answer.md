# Decision memo: API Deployment production readiness (Kubernetes v1.32 docs)

**Verdict:** Do not approve the design as proposed. Three parts are unsafe: the PDB and rollout settings, the 30-second grace period, and keeping base64 Secrets in Git. Networking and storage both need explicit configuration before go-live. All paths below are relative to `docs/`.

Labels used: **[G]** documented guarantee or behaviour, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs.

---

### 1. Does the PDB guarantee five available replicas?

No. The answer differs by case.

- **Node failure.** [G] A PDB "can only protect against voluntary evictions" and "does not truly guarantee" its minimum (`tasks/run-application/configure-pdb.md:148-156`). Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:92-145`). Losing one zone removes two of the six replicas, leaving four.
- **Node drain.** [G] `kubectl drain` uses the Eviction API, which respects PDBs and retries rejected evictions (`disruptions.md:92-145`). With `minAvailable: 5` of 6, only one Pod can be evicted at a time. Risk: if the HPA scales the Deployment to 5 replicas, the PDB allows zero evictions, and the "drain never completes" (`configure-pdb.md:158-162`).
- **Rolling update.** [G] Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:92-145`). `maxUnavailable: 2` lets availability drop to 4 (`concepts/workloads/controllers/deployment.md:1189-1199`).

**Recommendation [C]:**
- PDB: use `maxUnavailable: 1` instead of `minAvailable: 5`. The docs recommend `maxUnavailable` because it "automatically responds to changes in the number of replicas" (`configure-pdb.md:174-176`). Add `unhealthyPodEvictionPolicy: AlwaysAllow` (`disruptions.md:139-142`).
- Deployment: use `maxUnavailable: 0` with `maxSurge: 1`. `maxSurge` cannot be 0 when `maxUnavailable` is 0 (`deployment.md:1201-1211`). The surge Pod needs spare cluster capacity [P].

### 2. Spreading replicas across zones

[C] Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`, which gives a 2/2/2 layout.

- **maxSkew** [G]: with `DoNotSchedule`, this is the largest allowed difference between a domain's matching Pods and the global minimum. With `ScheduleAnyway`, it only gives precedence to placements that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:76-93`).
- **topologyKey** [G]: nodes with the same label value form one domain (`:95-130`).
- **DoNotSchedule vs ScheduleAnyway** [G]: `DoNotSchedule` (the default) refuses to place the Pod. `ScheduleAnyway` always schedules, and its preference is "jointly normalized with other internal scheduling priorities" (`:95-130`, `:335-354`).

**When a zone is unavailable:**
- [G] Domains are discovered from existing nodes only (`:605-623`).
- [G] The node controller taints unreachable nodes and changes eviction rates per zone (`concepts/architecture/nodes.md:231-267`).
- [G] `nodeTaintsPolicy` defaults to `Ignore`, so tainted nodes still count as eligible domains (`topology-spread-constraints.md:167-194`).
- [N] Inference, needs a test: a failed zone could keep the global minimum at 0, so `DoNotSchedule` could block replacement Pods in the healthy zones.
- [G] Spread is not maintained when Pods are removed, for example on scale-down (`:605-623`).

**Recommendation:** use `ScheduleAnyway`, or `DoNotSchedule` with `nodeTaintsPolicy: Honor`. Validate either choice with a zone-failure drill.

### 3. Probes for slow startup

[G] Behaviour by probe type (`concepts/workloads/pods/pod-lifecycle.md:474-500`; `reference/kubernetes-api/workload-resources/pod-v1.md:1014-1028`):

| Probe | Effect on failure | Timing |
|---|---|---|
| startupProbe | The container is killed and restarted under `restartPolicy` | All other probes are disabled until it succeeds |
| readinessProbe | Traffic stops: the Pod IP is removed from Service endpoints. No restart | Before its initial delay the state is `Failure` |
| livenessProbe | The container is killed and restarted | Starts after the startup probe succeeds |

[C] Give the startup probe the same endpoint as the liveness probe, with `failureThreshold × periodSeconds` covering the worst-case startup time. The docs' example is 30 × 10 s = 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`; `pod-lifecycle.md:544-557`). Keep the liveness probe fast so it still catches deadlocks.

[N] The docs do not say which dependency checks belong in the readiness probe, such as whether to check the database.

### 4. Termination order and the 30-second grace period

[G] Order of events (`pod-lifecycle.md:559-610`, `:612-634`, `:634-645`):
1. The Pod is marked Terminating and the grace-period clock starts.
2. `preStop` runs inside the grace period. If it is still running when the period expires, the kubelet allows one 2-second extension.
3. SIGTERM (or the image's STOPSIGNAL) is sent to each container, in arbitrary order.
4. When the period expires, SIGKILL goes to any remaining processes and the Pod object is force-removed.

Endpoint removal happens **"at the same time"** as the kubelet starts shutdown, not before it. Terminating endpoints report `ready=false` and expose a `serving` condition for draining. With `externalTrafficPolicy: Local`, kube-proxy can still route to terminating endpoints (`reference/networking/virtual-ips.md:619-642`).

**Is 30 seconds enough?** It is not guaranteed. 30 s is only the default. `preStop` uses up part of that budget, and the docs say to raise `terminationGracePeriodSeconds` if `preStop` needs more time (`pod-lifecycle.md:559-610`). Forced deletion skips the wait entirely (`:648-678`).

[C] Set the grace period to cover the longest request plus the `preStop` delay. [N] The real request length must be measured.

### 5. CPU, memory and HPA

[G] Resource behaviour (`concepts/configuration/manage-resources-containers.md:27-67`):
- A container may use more than its request.
- Exceeding the CPU limit causes throttling.
- Exceeding the memory limit can cause an OOM kill, but only "reactively", under memory pressure.
- A limit with no request makes Kubernetes copy the limit into the request.

[G] OOM-killed containers restart according to `restartPolicy`, and QoS sets the OOM priority (`concepts/scheduling-eviction/node-pressure-eviction.md:432-460`).

[G] The HPA computes utilization against the resource *request*. If a container lacks the request, "CPU utilization for the Pod will not be defined and the autoscaler will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:88-102`). Usage is summed across all containers, which can hide one hot container (`:255-281`).

[C] Set CPU requests on every container, and set memory limits. Whether to use a CPU limit is a throttling trade-off to test.

### 6. HPA: missing metrics, unready Pods and stabilization

[G] The formula is `desiredReplicas = ceil(currentReplicas × current/desired)`. The HPA does nothing when the ratio is within the 0.1 tolerance. It ignores Pods being deleted, discards failed Pods, and sets aside Pods with missing metrics or not yet ready (`horizontal-pod-autoscale.md:129-165`).

When it recalculates (`:167-202`):
- Pods with missing metrics count as 100% of target on scale-down and 0% on scale-up.
- Not-yet-ready Pods count as 0% on scale-up.
- If the adjusted ratio reverses direction or falls within tolerance, no action is taken.
- The status still shows the original, unadjusted average.

[G] Readiness windows default to 30 s (initial readiness delay) and 5 minutes (CPU initialization period) (`:167-202`). [N] The docs do not say whether those defaults suit this app's startup time.

[G] Default scale-down stabilization is 300 s, using the highest recommendation from that window. Scale-up has no window and is capped at 100% or 4 Pods per 15 s (`:433-453`, `:455-486`).

Scaling therefore lags and is dampened compared with the raw ratio.

### 7. Least-privilege networking

[P] NetworkPolicy needs a network plugin that implements it. "Without a controller… no effect" (`concepts/services-networking/network-policies.md:45-49`).

[G] How policies combine (`:51-81`):
- Pods are non-isolated by default.
- A policy that selects a Pod and lists `Ingress` or `Egress` in `policyTypes` isolates it in that direction.
- Allowed rules are additive (a union), so evaluation order does not matter.
- A connection needs both the source's egress and the destination's ingress to allow it.
- Reply traffic is allowed implicitly.

[C] Proposed policy set:
- Default-deny all traffic in the namespace (`:234-262`).
- Allow ingress to the API only from the ingress or load-balancer source, on the API port.
- Allow egress from the API only to the database selector and port (example: `:120-140`).
- Allow ingress at the database side as well.
- Allow egress to cluster DNS.

[N] The DNS rule follows from egress isolation, but the documents searched show no DNS policy example. The selectors and ports need testing.

### 8. Secrets

Base64 is not sufficient. [G] Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. Anyone allowed to create a Pod in the namespace can read every Secret in it, including indirectly by creating a Deployment (`concepts/configuration/secret.md:1-53`). Base64 appears in the docs only as an encoding step (`tasks/inject-data-application/distribute-credentials-secure.md:84-94`).

[C] Required steps:
- Enable encryption at rest.
- Grant least-privilege RBAC on Secrets.
- Restrict Pod and workload creation rights.
- Limit Secret access to the containers that need it.
- Consider an external secret store (`secret.md:1-53`; `concepts/security/security-checklist.md:245-275`).
- Protect etcd access (`concepts/security/api-server-bypass-risks.md:93-116`).

[N] The docs do not cover Git exposure as such. Remove the plaintext-equivalent manifests from Git.

### 9. Storage reclaim policy

[G] A dynamically provisioned PV takes its policy from the class's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`). Otherwise "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`).

[N] The docs do not explicitly say that changing a class rewrites existing PVs. Assume it does not, and patch each existing PV. The linked change-reclaim-policy task page is not in this corpus.

**Retain vs Delete** [G]:
- **Retain:** when the PVC is deleted, the PV becomes Released. The data and the external storage asset remain and must be cleaned up manually (`persistent-volumes.md:185-199`).
- **Delete:** deleting removes both the PV and the external asset (`:201-210`, `:710-718`).

**PVC deletion vs StatefulSet deletion or scaling** [G]:
- Deleting or scaling down a StatefulSet does not delete its volumes (`concepts/workloads/controllers/statefulset.md:47-64`; `tutorials/stateful-application/basic-stateful-set.md:543-568`), unless a `whenDeleted`/`whenScaled: Delete` retention policy is set (`statefulset.md:438-463`).
- Deleting the PVCs can delete the volumes, depending on class and policy: "Never assume you'll be able to access data if its volume claims are deleted" (`tutorials/stateful-application/cassandra.md:239-263`).

[C] Use `Retain` for the database's data.

### 10. Prioritized rollout and validation checklist

1. Enable Secret encryption at rest, apply least-privilege RBAC and Pod-creation rights, and move Secrets out of Git (§8).
2. Confirm the network plugin enforces NetworkPolicy. Apply default-deny, then the API, database and DNS allows, and test each path (§7).
3. Set the database PVs to `Retain`, patch the existing ones, and verify (§9).
4. Set CPU requests on all containers, set memory limits, and confirm the HPA reports utilization (§5).
5. Add startup, readiness and liveness probes sized to measured worst-case startup (§3).
6. Change the PDB to `maxUnavailable: 1` with `AlwaysAllow`, and the rollout to `maxSurge: 1` / `maxUnavailable: 0` (§1).
7. Spread across zones with `maxSkew: 1`, and test a zone outage (§2).
8. Size `terminationGracePeriodSeconds` and `preStop` to the longest request, and test for dropped requests during a rollout (§4).
9. Load-test HPA behaviour, including the 300 s scale-down lag (§6).

**Limits that still need application or cluster validation:**
- The longest request duration and whether shutdown completes within the grace period. Endpoint removal is concurrent with shutdown (§4).
- Real startup time against the probe thresholds and the HPA readiness windows (§3, §6).
- Cluster capacity for surge Pods, and node-autoscaler awareness of zones (`topology-spread-constraints.md:605-623`).
- Zone-loss behaviour under `DoNotSchedule` and the taint policies (§2).
- CNI enforcement and DNS egress (§7).
- The storage plugin's support for `Delete`/`Retain`, and the effect on existing PVs (§9).