Searches are done. I'm writing the memo now.

# Decision Memo: Six-Replica API on Kubernetes v1.32

**Verdict:** Don't approve the design as proposed. `minAvailable: 5` combined with `maxUnavailable: 2` is inconsistent. The 30-second grace period hasn't been justified for long requests. Default-allow networking and base64 Secrets in Git are not protection. The storage reclaim behaviour must be set on purpose.

Each point below is tagged as one of: **[G]** documented guarantee or behaviour, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs. Anything marked "inference" is my reasoning and has no citation.

---

### 1. Does the PDB keep five replicas available?
- **Node failure: no. [G]** Hardware failure, a kernel panic and a node network partition are *involuntary* disruptions (`concepts/workloads/pods/disruptions.md:26-46`). The budget "can only protect against voluntary evictions." A node can fail while the set is already at its minimum, which takes it below the budget (`tasks/run-application/configure-pdb.md:148-161`).
- **Node drain: yes, as long as the tool uses the Eviction API. [G/P]** `kubectl drain` evicts Pods and retries rejected evictions until they succeed or a timeout is reached (`disruptions.md:107-121`). An eviction is allowed only if `minAvailable` Pods remain available afterwards (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:72`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time, and only while all six are healthy. Setting `minAvailable` equal to the replica count blocks drains completely (`configure-pdb.md:148-161`). Unhealthy Pods also block drains unless the unhealthy-Pod eviction policy is `AlwaysAllow` (`disruptions.md:133-145`).
- **Rolling update: no. [G]** Pods replaced by a rolling update count against the budget, but Deployments "are not limited by PDBs when doing rolling upgrades." Rollout safety is set in the workload spec (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability can drop to 4 (`concepts/workloads/controllers/deployment.md:327-332, 1185-1187`).
- **Recommendation [C]:** Use `maxUnavailable: 0` and `maxSurge: 1` (or 2) so availability doesn't go below 6 because of the rollout. Note that terminating Pods aren't counted as available, and they still use resources until their grace period ends (`deployment.md:327-332`). Keep `minAvailable: 5` and add `AlwaysAllow` for unhealthy Pods.

### 2. Spreading replicas across zones
- `topologyKey` names a node label. Nodes with the same value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-123`). Use the zone label. Nodes without that label are skipped (`:292-295`).
- `maxSkew` is the largest allowed difference between a domain's matching Pod count and the global minimum, when `DoNotSchedule` is used. With `ScheduleAnyway`, the scheduler only *prefers* domains that reduce skew (`:82-93, 125-127`). `DoNotSchedule` is the default and leaves Pods Pending when the constraint can't be met (`:125-127, 292-295`).
- **Recommendation [C]:** `maxSkew: 1` across zones, which gives 2/2/2.
- **Zone unavailable:** with `DoNotSchedule`, replacement Pods may stay Pending (inference from `:292-295`). With `ScheduleAnyway`, they land in the surviving zones. `minDomains` changes the global-minimum calculation when fewer eligible domains exist (`:95-116`). **[N]** Constraints aren't re-checked when Pods are removed, so scaling down can leave the spread uneven. The scheduler only knows about zones that currently have nodes, which matters for node pools scaled to zero (`:607-623`).

### 3. Probes for slow startup
- **Startup probe [C]:** Use the same check as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup time. For example, 30 × 10 s gives 300 s. If it never succeeds, the container is killed and handled according to `restartPolicy` (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **When the other probes start [G]:** Liveness and readiness probes don't run until the startup probe succeeds (`:31-35`).
- **When traffic stops [G]:** A failing readiness probe removes the Pod's IP from all matching Services. Readiness counts as `Failure` before the initial delay (`concepts/workloads/pods/pod-lifecycle.md:485-490`).
- **When the container restarts:** after liveness failures. Give liveness a higher `failureThreshold` than readiness so the Pod is marked not-ready before it is killed (`probes.md:19-21`).

### 4. Termination order
1. If a `preStop` hook exists, it runs first. It uses up the grace period, which defaults to 30 s. If the hook is still running when the period ends, the kubelet grants a one-off 2 s extension (`pod-lifecycle.md:591-601`).
2. SIGTERM goes to PID 1 of each container, in no particular order (`:602-611`).
3. At the same time, the control plane starts removing the Pod from EndpointSlices. Terminating endpoints show `ready=false`, and `serving` shows actual readiness (`:613-634`; `concepts/services-networking/endpoint-slices.md:102-124`).
4. When the grace period runs out, the runtime sends SIGKILL (`pod-lifecycle.md:636-645`).

**Is 30 s enough? [N]** The docs don't guarantee that requests finish in time. A `preStop` that needs longer requires raising `terminationGracePeriodSeconds` (`:597-600`). Set the grace period above your longest request plus the preStop time, and measure that.

### 5. CPU and memory
- A container may use more than its request if the node has spare capacity (`concepts/configuration/manage-resources-containers.md:27-35`).
- A CPU limit is enforced by **throttling**. A memory limit is enforced reactively by **OOM kill**, and only under memory pressure (`:36-61`).
- **HPA [G]:** Utilization is calculated as a percentage of the request. If any container lacks the relevant request, utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`). CPU requests on every container are therefore required. Metrics Server must also be deployed separately (`:113-118`) **[P]**.

### 6. HPA behaviour
- **Missing metrics:** for a scale-down, those Pods are assumed to use 100% of target; for a scale-up, 0% (`horizontal-pod-autoscale.md:183-186`).
- **Not-yet-ready Pods:** for a scale-up, they're assumed to use 0%. The readiness windows are 30 s (initial-readiness-delay) and 5 min (cpu-initialization-period) (`:167-181, 188-191`).
- **Why scaling can differ from the raw ratio:** after these adjustments the ratio is recalculated. If the direction reverses or the result is within tolerance, nothing happens. The status still reports the *original* utilization (`:193-202`).
- **Default downscale stabilization** is 300 s. Scale-up has no stabilization window and adds at most 4 Pods or 100% every 15 s (`:480-486`). Slow startup makes added capacity arrive late, so validate it.

### 7. Least-privilege networking
- **[P]** NetworkPolicy only works if the network plugin enforces it. Without one, creating a policy "will have no effect" (`concepts/services-networking/network-policies.md:47-49`).
- Pods are non-isolated by default. A policy that selects a Pod and lists `Ingress` or `Egress` in `policyTypes` isolates that direction. Policies are additive, so the allowed traffic is the union of all applicable policies. **Both** the source's egress and the destination's ingress must allow a connection (`:53-81`). Isolated ingress still allows traffic from the Pod's own node (`:66-71`).
- **Plan [C]:**
  1. A namespace default-deny for ingress and egress (`:256-262`).
  2. Allow ingress to the API port only from the ingress or front-end selector.
  3. Allow egress to the database's pod/namespace selector or `ipBlock` on the database port. `ipBlock` handling under NAT varies by plugin (`:192-199`).
  4. Allow DNS egress. The docs show `kube-dns` in `kube-system` on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:160-171`). The NetworkPolicy page doesn't spell out a DNS rule, so this step is my inference.

### 8. Secrets
- **Base64 is not protection. [G]** Base64 values are "obscured but not secret" (`concepts/configuration/secret.md:305-307`).
- By default Secrets are stored unencrypted in etcd, and anyone with API or etcd access can read them. **Anyone who can create a Pod in a namespace, including indirectly by creating a Deployment, can read any Secret in it** (`:35-40`).
- **Required:** encryption at rest, least-privilege RBAC on Secrets, restricting Secret access to specific containers, and considering an external Secret store (`:42-50`). Encryption at rest is optional and has to be configured (`tasks/administer-cluster/securing-a-cluster.md:253-265`). The built-in `edit` role can read Secrets and run Pods as any ServiceAccount, while `view` deliberately can't read Secrets (`reference/access-authn-authz/rbac.md:667-686`).
- Remove the plaintext Secrets from Git. The docs don't cover Git tooling **[N]**.

### 9. Storage reclaim
- Dynamically provisioned PVs take the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`).
- Under `Delete`, removing a PV deletes the PV object and the external storage asset. If the class policy doesn't match what you want, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). **Inference:** changing the class doesn't rewrite existing PVs, so each one needs a patch.
- Under `Retain`, deleting the PVC leaves a "Released" PV. Cleanup and asset deletion are manual (`:187-199`).
- **PVC vs StatefulSet:** deleting or scaling down a StatefulSet doesn't delete its volumes. Deleting the PVCs may delete the volumes, depending on the class and reclaim policy (`tutorials/stateful-application/cassandra.md:241-247`). If the opt-in `whenScaled: Delete` retention policy is set, PVCs are garbage-collected for Pods removed by scale-down only (`concepts/workloads/controllers/statefulset.md:447-453`).
- **Recommendation [C]:** use `Retain` for database data.

### 10. Prioritized rollout and validation checklist
1. Remove Secrets from Git. Enable encryption at rest. Restrict Secrets and Pod-creation rights with RBAC (Q8).
2. Confirm the network plugin enforces NetworkPolicy. Apply default-deny plus allows for the API, the database and DNS. Test every flow from both ends (Q7).
3. Set the reclaim policy to `Retain` for database storage and patch existing PVs (Q9).
4. Set CPU requests on every container. Set memory limits. Deploy Metrics Server (Q5).
5. Add startup, readiness and liveness probes sized from measured startup time (Q3).
6. Rollout: `maxUnavailable: 0`, `maxSurge: 1`. PDB: `minAvailable: 5` with `AlwaysAllow` for unhealthy Pods (Q1).
7. Zone spread: `maxSkew: 1` on the zone key. Choose `DoNotSchedule` or `ScheduleAnyway` after a zone-loss drill (Q2).
8. Set the grace period and preStop from measured longest-request time. Check how your load balancer uses `serving` (Q4).
9. Run drills: node drain, node kill, zone loss, rollout under load, and HPA scale-up/down.

**Limits that still need validation (not guaranteed by these docs):**
- That requests finish within the grace period (Q4).
- That six replicas, or five, survive node or zone failure (Q1, Q2).
- That HPA adds capacity fast enough given slow startup and the readiness windows (Q3, Q6).
- That the CNI handles `ipBlock` and NAT for the database path (Q7).
- How the database behaves during failover and with its connection limits (no documentation found).
- Whether the storage backend actually honours the reclaim policy in practice (Q9).