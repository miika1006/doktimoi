Evidence is gathered; writing the memo now.

# Decision memo: API Deployment production design review (Kubernetes v1.32 docs)

**Verdict: do not approve as proposed.** The design has five blocking problems. The PDB and rollout settings conflict with each other. The 30-second shutdown is not a guarantee. Network access is open by default. Secrets are effectively plaintext. The storage default deletes data along with its claim. All paths below are relative to `docs/`.

Labels used: **[G]** documented guarantee or behaviour, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these documents.

---

### 1. PDB `minAvailable: 5`

- **Node failure:** not protected. **[G]** A PDB "does not truly guarantee" the minimum and "can only protect against voluntary evictions" (`tasks/run-application/configure-pdb.md:148-176`). Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:92-131`; examples of involuntary disruptions at `:21-65`).
- **Node drain:** protected, but only partly. **[G]** Drain uses the Eviction API and retries refused evictions (`concepts/workloads/pods/disruptions.md:92-131`). Under `minAvailable`, an eviction is allowed only if 5 Pods stay available (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:57-79`). With 6 replicas, one Pod can be evicted at a time. If one Pod is already unavailable, drains stall. Deleting Pods or Deployments bypasses the PDB (`disruptions.md:21-65`).
- **Rolling update:** not limited by the PDB. **[G]** "workload resources (such as Deployment...) are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). `maxUnavailable: 2` allows 4 available Pods (`concepts/workloads/controllers/deployment.md:1189-1199`), which is below the PDB minimum.
- **Recommendation [C]:** use `maxUnavailable: 0` with `maxSurge: 1`. `maxSurge` cannot be 0 when `maxUnavailable` is 0 (`deployment.md:1201-1310`). Consider expressing the PDB as `maxUnavailable: 1`, because that form adapts to replica changes (`configure-pdb.md:148-176`). Keep spare capacity so evicted Pods can reschedule (`tutorials/stateful-application/zookeeper.md:1136-1153`).

### 2. Zone spreading

- **[G]** `topologyKey` is a node label. Each distinct value of that label is one domain, so `topology.kubernetes.io/zone` makes each zone a domain (`concepts/scheduling-eviction/topology-spread-constraints.md:95-126`; `reference/kubernetes-api/workload-resources/pod-v1.md:209-263`).
- **[G]** With `DoNotSchedule`, `maxSkew` is the maximum difference from the global minimum across eligible domains (`topology-spread-constraints.md:76-93`). `DoNotSchedule` is the default and refuses placement. `ScheduleAnyway` only prefers lower skew, and that preference is weighed against other scheduling priorities (`:95-126`, `:350-354`).
- **[G]** The scheduler does not rebalance existing Pods. It only refuses to make the imbalance worse (`pod-v1.md:209-263`).
- **[G]** Only Pods that carry their own constraints are spread. The built-in default constraints are `ScheduleAnyway` with zone `maxSkew: 5` (`:532-578`), which is too weak for this design.
- **Recommendation [C]:** set `maxSkew: 1` on the zone key with `DoNotSchedule`. Add a hostname constraint with `ScheduleAnyway`.
- **Zone loss [N]:** the docs do not describe a full zone outage. Inference: a hard constraint can leave replacement Pods Pending. `minDomains` (DoNotSchedule only) caps placement when fewer eligible domains exist than expected (`:95-126`). This must be tested.

### 3. Probes for slow startup

- **[G]** A startup probe disables the other probes until it succeeds. If it fails, the container is killed and restarted according to `restartPolicy` (`concepts/workloads/pods/pod-lifecycle.md:474-500`).
- **[C]** Size `failureThreshold × periodSeconds` to cover the worst-case startup time. For example, 30 × 10 gives 300 s, after which the container is killed (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **Traffic stops when [G]:** readiness fails. The Pod IP is then removed from Service endpoints. Readiness is `Failure` before the initial delay.
- **Restart happens when [G]:** liveness fails (`pod-lifecycle.md:474-500`).
- **Liveness caution [G]:** liveness should indicate only unrecoverable failure. A common pattern is the same endpoint as readiness with a higher `failureThreshold` (`configure-liveness-readiness-startup-probes.md:1-41`).
- **Recommendation [C]:** readiness should check DB reachability. Liveness should not, or a DB outage would restart every replica (inference).

### 4. Termination

- **[G] Order:** the Pod is marked terminating. If a `preStop` hook exists, it runs first. Then TERM is sent to PID 1 of each container (`pod-lifecycle.md:584-610`).
- **[G] Clock:** the grace-period countdown starts before `preStop` runs (`pod-v1.md:1701-1703`). The default grace period is 30 s. If `preStop` overruns, the kubelet grants only a one-off 2 s extension (`pod-lifecycle.md:584-610`). When the grace period expires, the runtime sends SIGKILL (`:612-660`).
- **[G] Endpoints:** endpoint removal is evaluated at the same time as kubelet shutdown starts. Terminating endpoints show `ready=false`, so they get no regular traffic. `serving` stays visible for draining (`:612-660`; `concepts/services-networking/endpoint-slices.md:86-117`).
- **Is 30 s enough?** **No, nothing in these docs guarantees it.** Set `terminationGracePeriodSeconds` to at least `preStop` time plus the longest request. This is a **[C]** choice and must be measured.

### 5. Resources

- **[G]** A CPU limit is enforced by throttling, a hard limit. A memory overrun is enforced reactively by an OOM kill, only under memory pressure (`concepts/configuration/manage-resources-containers.md:27-67`).
- **[G]** If only a limit is set, the request is copied from the limit (`:27-67`).
- **[G]** CPU limits "can have unintended effects on auto-scaling". A memory limit above the request exposes the node to OOM (`concepts/security/security-checklist.md:138-152`).
- **[G] HPA:** utilization is calculated as a percentage of the request. If any container in the Pod lacks a request, utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-121`).
- **Recommendation [C]:** set CPU requests on **every** container.

### 6. HPA behaviour

- **[G] Missing metrics:** affected Pods are set aside. The average is then recomputed assuming 100% of target on scale-down and 0% on scale-up (`horizontal-pod-autoscale.md:129-165`, `:167-202`).
- **[G] Not-ready Pods:** for CPU, Pods that are not yet ready are set aside and assumed to use 0% on scale-up. Readiness timing uses `initial-readiness-delay` (30 s) and `cpu-initialization-period` (5 min) (`:167-202`).
- **[G] Why scaling differs from the raw ratio:**
  - No action is taken if the recalculated ratio reverses direction or falls within the 0.1 tolerance.
  - The status shows the original utilization, not the adjusted one (`:129-165`, `:167-202`).
  - The default downscale stabilization window is 300 s. Scale-up has no window but is limited to adding 4 Pods or 100% every 15 s (`:455-486`; `reference/command-line-tools-reference/kube-controller-manager.md:508-562`).
- **[P]** CPU metrics require `metrics.k8s.io`, usually provided by Metrics Server, which must be deployed separately (`horizontal-pod-autoscale.md:89-121`).
- **Note:** slow startup means new Pods stay not-ready for longer and dampen scale-up (inference).

### 7. Networking

- **[G]** Pods are non-isolated by default. A Pod becomes isolated for a direction once any policy selecting it lists that direction in `policyTypes`. Policies are additive (a union of allowed connections). A connection needs both the source's egress and the destination's ingress to allow it (`concepts/services-networking/network-policies.md:51-81`).
- **[P]** Policies need a CNI plugin that implements them. Without one, a policy "will have no effect" (`:45-49`; `security-checklist.md:52-93`).
- **[G]** `ipBlock` behaviour under NAT varies by plugin and environment (`network-policies.md:142-203`).
- **Recommendation [C]:**
  1. Default-deny all ingress and egress per namespace (`:254-262`).
  2. Allow ingress from the ingress or caller Pods on the API port.
  3. Allow egress to the database on its port.
  4. Add matching ingress on the database side.
- **DNS [N]:** the policy docs give no DNS rule. They only show `kube-dns` serving 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:158-181`). Inference: egress to DNS must be allowed explicitly, otherwise name resolution breaks.

### 8. Secrets

- **Base64 is not protection.** **[G]** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and so can anyone who can create a Pod, or even a Deployment, in the namespace (`concepts/configuration/secret.md:1-53`).
- **[G]** Creating workloads implicitly grants access to Secrets and service-account permissions. Namespace boundaries are weak (`concepts/security/rbac-good-practices.md:100-120`).
- **Required [C/P]:**
  - Encryption at rest (`tasks/administer-cluster/securing-a-cluster.md:251-265`), verified with `etcdctl` (`tasks/administer-cluster/kms-provider.md:339-368`).
  - Least-privilege RBAC that also restricts Pod and Deployment creation.
  - Remove Secrets from Git. Inference: Git storage is outside every documented control.

### 9. Storage

- **[G]** A dynamically provisioned PV inherits the StorageClass reclaim policy, which defaults to `Delete`. Delete removes both the PV and the external storage asset. Retain keeps a "released" PV that must be reclaimed manually (`concepts/storage/persistent-volumes.md:180-210`; `concepts/storage/storage-classes.md:126-135`).
- **Changing the class [N]:** no read passage says existing PVs change when the StorageClass changes. The docs say existing PVs "must be edited or patched after [they are] created" (`persistent-volumes.md:201-210`). Inference: changing the class affects only new PVs, so patch existing PVs to `Retain` individually.
- **[G] StatefulSet vs PVC deletion:** deleting or scaling down a StatefulSet does not delete its volumes by default. Deleting the PVCs may delete the data, depending on the reclaim policy (`tutorials/stateful-application/cassandra.md:239-263`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) applies only to StatefulSet deletion or scale-down, not to node failure (`concepts/workloads/controllers/statefulset.md:387-436`).

### 10. Prioritized rollout checklist

1. Enable encryption at rest and verify it in etcd. Move Secrets out of Git. Apply least-privilege RBAC, including on Pod creation (Q8).
2. Set `Retain` on the database StorageClass and patch existing PVs. Verify `reclaimPolicy` on each PV (Q9).
3. Confirm the CNI enforces NetworkPolicy. Apply default-deny, then the API, database and DNS allows. Test both ends of each connection (Q7).
4. Rollout: `maxUnavailable: 0`, `maxSurge: 1`, PDB `maxUnavailable: 1`. Rehearse a drain (Q1).
5. Zone spread: `maxSkew: 1` with `DoNotSchedule`. Run a zone-loss drill (Q2).
6. Probes: startup probe sized to the p100 startup time, readiness for traffic, conservative liveness (Q3).
7. Termination: `preStop` plus a grace period at least as long as the longest request. Test under load (Q4).
8. Set CPU requests on all containers. Review CPU limits. Install Metrics Server. Load-test the HPA (Q5, Q6).

**Limits that still need application or cluster validation:**

- **Request duration vs grace period:** whether in-flight requests finish within the grace period. The docs offer no guarantee (Q4).
- **Zone capacity:** whether the remaining zones can absorb rescheduled Pods. Zone-loss behaviour is not documented (Q2).
- **CNI enforcement:** whether the CNI actually enforces policies, including how `ipBlock` behaves under NAT and whether DNS is reachable (Q7).
- **Storage backend:** whether the volume plugin supports Delete, and whether the database's own consistency survives a failover. The docs say nothing about the database (Q9).
- **Node-failure availability:** availability during a node failure, which no PDB can provide (Q1).