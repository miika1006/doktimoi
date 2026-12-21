# Decision memo: production API on Kubernetes v1.32

**Verdict:** Do not approve the design as proposed. The PDB and the rollout settings conflict. Networking and Secret handling are unsafe. Storage reclaim behaviour still has to be checked. Citations are paths under `docs/` with line ranges.

---

### 1. Does the PDB guarantee five available replicas?

**No, in none of the three cases is it a guarantee.**

- **Node failure:** This is an involuntary disruption. A PDB cannot prevent it, although the lost Pods count against the budget (`concepts/workloads/pods/disruptions.md:130-131`). The docs say a budget "does not truly guarantee" its number, because a node can fail while the app is already at the minimum (`tasks/run-application/configure-pdb.md:148-155`).
- **Node drain:** This is the only case the PDB actually limits. `kubectl drain` goes through the Eviction API and retries when evictions are refused (`disruptions.md:107-116`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time, and only while 5 or more Pods are healthy (`configure-pdb.md:131-132`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:62-65`).
- **Rolling update:** Pods taken down by a rollout count against the budget, but Deployments "are not limited by PDBs" during rollouts (`disruptions.md:133-136`). `maxUnavailable: 2` therefore allows 6 − 2 = 4 available Pods (`concepts/workloads/controllers/deployment.md:1191-1199`). That is below the PDB's 5, and nothing enforces the PDB here.

**Recommended rollout configuration (a configuration choice, not a guarantee):**
- `maxUnavailable: 0` and `maxSurge: 1` or `2`. The two fields cannot both be 0 (`deployment.md:1194, 1205`).
- A non-zero `minReadySeconds`, so a new Pod must stay ready for a while before it counts as available (`deployment.md:1325-1328`).
- `progressDeadlineSeconds` set greater than `minReadySeconds`. A failed rollout is only reported; it is not rolled back automatically (`deployment.md:1314-1321`).
- Surge needs spare cluster capacity (`deployment.md:329-330`).
- Consider `unhealthyPodEvictionPolicy: AlwaysAllow` so unhealthy Pods do not block drains (`disruptions.md:138-141`).

### 2. How should replicas be spread across zones?

Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1` (example at `concepts/scheduling-eviction/topology-spread-constraints.md:527-528`).

- **topologyKey:** Each distinct value of this node label is one domain (`:117-120`).
- **maxSkew with DoNotSchedule:** The limit is the difference between the target domain and the *global minimum* (`:86-91`).
- **maxSkew with ScheduleAnyway:** The scheduler only prefers placements that reduce skew (`:92-93`).
- **DoNotSchedule** (the default) leaves the Pod unscheduled. **ScheduleAnyway** places it anyway (`:124-126`).
- **minDomains** works only with DoNotSchedule. If fewer domains are eligible than `minDomains`, the global minimum is treated as 0 (`:107-115`).

**What happens when a zone is unavailable** is only partly documented:
- Domains are discovered from existing nodes. A zone with zero nodes is not considered at all (`:614-619`).
- Spread is not maintained after Pods are removed (`:607-608`).
- My inference: with DoNotSchedule, replacement Pods may stay Pending instead of going to the surviving zones. With ScheduleAnyway, availability comes first.

Choose one of these consciously and test losing a zone.

### 3. Which probes fit slow startup?

- **startupProbe:** Set `failureThreshold × periodSeconds` to cover the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-318`). All other probes are disabled until it succeeds (`concepts/workloads/pods/pod-lifecycle.md:492-497`). If it never succeeds, the container is killed and restarted under `restartPolicy`; the example gives 300 s (`probes.md:342-347`).
- **readinessProbe:** Until it succeeds, the Pod gets no traffic (`pod-lifecycle.md:514-518`). If it fails later, the Pod's IP is removed from all matching Services (`:485-490`). It keeps running for the container's whole life (`probes.md:361`).
- **livenessProbe:** If it fails, the kubelet restarts the container (`pod-lifecycle.md:479-483`). Keep the liveness defaults and point the startup probe at the same endpoint (`:552-557`).

Readiness may check that the database is reachable, but liveness should not. Otherwise a database outage would make Kubernetes restart every replica (`:524-528`).

### 4. Termination order and the 30-second grace period

1. The Pod is marked Terminating and the grace-period clock starts (`pod-lifecycle.md:584-589`).
2. `preStop` runs. It uses up the same grace period and gets only a one-off 2-second extension (`:591-601`).
3. SIGTERM is sent to PID 1. Containers receive it in no guaranteed order (`:572, 603-610`).
4. At the same time, the endpoints are marked `ready=false` and `terminating`. Only consumers that check `serving` can keep draining traffic (`:612-632`; `concepts/services-networking/endpoint-slices.md:95-115`).
5. When the grace period ends, SIGKILL is sent (`:636-639`).

**30 seconds is not guaranteed to finish requests.** It is simply the default (`:594`). Long requests need a measured `terminationGracePeriodSeconds` that also covers the time `preStop` takes.

### 5. CPU requests, CPU limits, memory limits, and HPA

- A container may use more than its request if the node has spare capacity (`concepts/configuration/manage-resources-containers.md:29-34`).
- **CPU limit:** enforced by throttling. It is a hard ceiling, and the container is not killed (`:43-46`).
- **Memory limit:** enforced reactively by OOM kill, and only under memory pressure (`:48-53`).
- **HPA:** Utilization is a percentage of the request (`tasks/run-application/horizontal-pod-autoscale.md:92-94`). If any container lacks a CPU request, utilization "will not be defined" and the HPA takes no action on that metric (`:99-100, 257-259`).

**Requirement:** set CPU and memory requests on every container, sidecars included.

### 6. HPA with missing metrics and not-yet-ready Pods

- Pods with missing metrics and Pods that are not ready yet are set aside (`horizontal-pod-autoscale.md:160-165`).
- "Not yet ready" depends on two controller flags: an initial-readiness delay of 30 s and a CPU-initialization period of 5 min (`:167-178`). Slow startup interacts with both.
- Pods with missing metrics are assumed to use 100% of the target when scaling down and 0% when scaling up. Not-yet-ready Pods are assumed to use 0% when scaling up (`:183-191`).
- If the result reverses direction or falls within the 0.1 tolerance, nothing happens (`:145-147, 193-197`).
- The reported status still shows the raw average (`:199-202`).
- Scale-down takes the highest recommendation from a 300-second window (`:213-218, 480-481`). Scale-up has no stabilization window (`:484`).

The actual scaling can therefore differ a lot from the raw `ceil(current × ratio)` (`:135-139`).

### 7. Least-privilege networking

- **Prerequisite:** a network plugin that enforces NetworkPolicy. Without one, the objects have no effect (`concepts/services-networking/network-policies.md:45-49`). Creating policies proves nothing until enforcement is tested.
- Pods are non-isolated by default. Any policy that selects a Pod for a direction isolates it in that direction, and replies to allowed connections are allowed implicitly (`:59-73`).
- Policies are additive (a union) and never conflict (`:75-77`).
- A connection needs **both** egress allowed on the source and ingress allowed on the destination (`:79-81`).
- Traffic to and from the Pod's own node is always allowed (`:35-36, 70-71`).

**Plan:** default-deny ingress and egress (`:254+`), then allow ingress from the Service's clients, egress to the database, and egress to DNS. The NetworkPolicy doc has no DNS example (searching it for DNS found nothing), so DNS egress is an inferred need that must be validated. Deny-all is guaranteed only for TCP, UDP and SCTP (`:275-279`). Enforcement is eventually consistent (`:362-380`).

### 8. Is base64 enough for Secrets?

**No.** Base64 is "obscured but not secret" (`concepts/configuration/secret.md:306-307`). By default, Secrets are stored unencrypted in etcd (`:36-37`).

Required steps (`:42-48`):
- **Encryption at rest:** The `identity` provider gives no confidentiality (`tasks/administer-cluster/encrypt-data.md:60-66`). Existing Secrets must be rewritten to become encrypted (`:590-603`).
- **Least-privilege RBAC:** `list` and `watch` on Secrets reveal their contents just as `get` does (`concepts/security/rbac-good-practices.md:93-98`).
- **Pod-creation rights:** Anyone allowed to create Pods, or a Deployment, can read every Secret in the namespace (`secret.md:38-40`). They also get the API access of any ServiceAccount there (`rbac-good-practices.md:100-108`).
- Privileged containers can read every Secret used on their node (`secret.md:671-674`).

Remove the base64 Secrets from Git. The docs suggest external secret stores (`secret.md:48`).

### 9. StorageClass reclaim policy and existing PVs

- Dynamically provisioned PVs take the class's `reclaimPolicy` **when they are created**. The default is `Delete` (`concepts/storage/storage-classes.md:126-135`).
- To change existing PVs, you must edit or patch each PV (`concepts/storage/persistent-volumes.md:205-210`).
- The docs do not say that changing a class rewrites existing PVs. The linked change-pv-reclaim-policy task is not in this corpus.

**Retain vs Delete:**
- **Retain:** After the PVC is deleted, the PV is "Released" and the data stays. Reclaiming it is manual (`persistent-volumes.md:185-199`).
- **Delete:** Removes both the PV and the backing storage asset (`:201-205`).

**PVC deletion vs StatefulSet deletion or scaling:**
- Deleting a PVC triggers the PV's reclaim policy (`persistent-volumes.md:180-183`).
- For StatefulSets, `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`, default `Retain`) controls whether PVCs are deleted at all (`concepts/workloads/controllers/statefulset.md:391-423`).
- These policies do not apply when a Pod is replaced after a node failure (`:417-421`).

For database volumes, use `Retain`.

### 10. Prioritized rollout and validation checklist

1. Enable encryption at rest and rewrite existing Secrets. Remove Secrets from Git. Restrict Secret `get`/`list`/`watch` and Pod-creation rights (Q8).
2. Confirm the CNI enforces NetworkPolicy. Apply default-deny, then the explicit allows including DNS, and test connectivity in both directions (Q7).
3. Set database StorageClass/PVs to `Retain`, patch existing PVs, and verify each PV's policy (Q9).
4. Set requests on every container, a memory limit, and a CPU limit only after looking at throttling (Q5).
5. Add a startup probe sized to measured worst-case startup, a dependency-aware readiness probe, and a conservative liveness probe (Q3).
6. Use `maxUnavailable: 0`, `maxSurge: 1`, `minReadySeconds`, a PDB with `minAvailable: 5`, and `AlwaysAllow` (Q1).
7. Add the zone topology spread and run a zone-loss drill (Q2).
8. Set the grace period from the measured longest request plus `preStop` time, and check that the load balancer honours `serving` (Q4).
9. Load-test HPA, including scale-down after 5 min and behaviour during startup (Q6).

**Limits these documents do not establish; validate them in the application or cluster:**
- Actual request duration, and whether the grace period covers it.
- Actual startup time, and how it interacts with the HPA readiness windows.
- Whether the CNI enforces NetworkPolicy, and how quickly.
- Whether the load balancer honours `serving` on terminating endpoints.
- Whether pending Pods recover when a zone is lost.
- Whether there is spare capacity for surge Pods.
- Database failover and connection-draining behaviour.
- Whether the storage driver supports `Delete` and `Retain` as documented.