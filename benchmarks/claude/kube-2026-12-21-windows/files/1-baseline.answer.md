# Decision memo: six-replica API on Kubernetes v1.32

**Verdict:** Do not approve the design as proposed. The rollout settings conflict with the PDB. The 30-second grace period is not shown to be long enough for long requests. Networking and Secrets handling are insecure by default. The storage behaviour depends on reclaim policy choices the team has not made yet. All evidence comes from the local docs. Paths are relative to `docs/`.

Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs.

---

### 1. Does the PDB keep five replicas available?

- **Node failure: no.** Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:130-131`). The budget "does not truly guarantee" that the minimum stays up. A node failure while the app is already at the minimum takes it below (`tasks/run-application/configure-pdb.md:148-155`). **[G]**
- **Node drain: yes, within limits.** `kubectl drain` goes through the Eviction API, which respects PDBs and retries rejected evictions (`disruptions.md:107-121`). With 6 replicas and minAvailable 5, only one Pod can be evicted at a time (`configure-pdb.md:131-132`). Two side effects:
  - If one node holds two replicas, the drain blocks until a replacement Pod is ready (`disruptions.md:195-214`).
  - The default unhealthy-Pod policy waits for Pods to become healthy. `AlwaysAllow` is recommended instead (`disruptions.md:138-141`).
- **Deployment rolling update: no.** Rolling updates count against the budget, but Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability can fall to 4 of 6 (`concepts/workloads/controllers/deployment.md:1191-1199`). That violates the intent of minAvailable 5. **[G]**

**Recommendation [C]:**
- Set `maxUnavailable: 0` and `maxSurge: 1`. maxUnavailable may be 0 when maxSurge is not 0 (`deployment.md:1194, 1203-1206`).
- Add `minReadySeconds` and `progressDeadlineSeconds` (`deployment.md:1314-1325`).
- Surge needs spare cluster capacity (`deployment.md:329-330`).
- Note that minAvailable 5 is a fixed number while the HPA changes the replica count.

### 2. Zone spreading

- **maxSkew** is the maximum allowed difference between the matching-Pod count in a domain and the global minimum. **topologyKey** is the node label whose values define the domains (`concepts/scheduling-eviction/topology-spread-constraints.md:82-91, 117-122`).
- **Recommendation [C]:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, which gives 2/2/2. Optionally add a hostname constraint with `ScheduleAnyway` (`:527-546`).
- **DoNotSchedule** (the default) leaves a Pod Pending rather than break the skew limit. **ScheduleAnyway** schedules the Pod anyway and only favours the less loaded domains (`:124-126`).
- **When a zone is unavailable:**
  - With DoNotSchedule, replacement Pods can stay Pending. Raising maxSkew or switching to ScheduleAnyway are the documented ways out (`:345-350, 422-423`).
  - `minDomains` works only with DoNotSchedule. If fewer eligible domains exist than minDomains, the global minimum is treated as 0 (`:107-115`).
  - The scheduler knows only the zones that currently have nodes (`:614-617`). Removing Pods, for example on scale-down, does not rebalance them (`:607-608`). **[N]** The docs do not establish that the cluster recovers its balance on its own.

### 3. Probes for slow startup

- **startupProbe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time. While it runs, all other probes are disabled. If it never succeeds, the container is killed and its restart policy applies (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`; `concepts/workloads/pods/pod-lifecycle.md:492-497`).
- **When traffic stops:** when readiness fails, the Pod's IP is removed from Service endpoints. Readiness defaults to Failure before the initial delay (`pod-lifecycle.md:485-490`). It "runs on the container during its whole lifecycle" (`probes.md:360-362`).
- **When a container restarts:** only when liveness or startup fails (`pod-lifecycle.md:479-483`).
- **Design rule:** readiness and liveness do not depend on each other (`probes.md:364-368`). Liveness should therefore not check the database, so that a database outage only removes traffic rather than restarting containers. That last point is an inference from the docs, not something they state. **[C]**

### 4. Termination order and the 30-second grace period

1. Deletion records the grace period, and the kubelet starts shutting the Pod down.
2. `preStop` runs first, inside the same grace-period clock. If it overruns, the kubelet gives one 2-second extension (`pod-lifecycle.md:584-601`).
3. TERM (or the image's STOPSIGNAL) is then sent, to containers in arbitrary order (`:572, 603-610`).
4. At the same time, endpoints are marked terminating with `ready=false` but stay in EndpointSlices. Draining logic can check the `serving` condition (`:612-632`).
5. When the grace period expires, SIGKILL is sent (`:573, 636-639`).

**30 seconds is not guaranteed to finish requests.** It is only the default (`:594`). If `preStop` needs more time, you "must modify `terminationGracePeriodSeconds`" (`:599-600`). **[N]** Actual request duration and load-balancer behaviour need to be measured.

### 5. Resources

- A **CPU limit** is a hard ceiling. Exceeding it causes throttling, not termination (`concepts/configuration/manage-resources-containers.md:43-45, 252-254`).
- A **CPU request** sets weighting when CPU is contended (`:255-257`).
- A **memory limit** is enforced by OOM kills, which happen when the kernel detects memory pressure. If PID 1 is killed, the container restarts (`:48-50, 261-265`). The status shows the reason `OOMKilled` (`:922`).
- **HPA dependency:** HPA utilization is a percentage of the request. If any container lacks a CPU request, utilization is undefined and HPA "will not take any action" (`tasks/run-application/horizontal-pod-autoscale.md:90-102`).
- **[C]** Set CPU requests on every container, including sidecars.

### 6. HPA behaviour

- The base formula is `ceil(current × ratio)`, skipped when the ratio is within the 0.1 tolerance (`horizontal-pod-autoscale.md:131-147`).
- Pods that are terminating or failed are ignored. Pods with missing metrics, or not yet ready (CPU metrics), are set aside (`:153-165`). The readiness windows default to 30 s and 5 min (`:167-178`).
- Missing metrics are then counted as 100% of target on scale-down and 0% on scale-up. Not-yet-ready Pods count as 0% on scale-up. If the recalculated ratio reverses direction or falls within tolerance, nothing scales (`:183-197`).
- The status shows the raw, unadjusted utilization (`:199-202`). This is why actual scaling can differ from the raw ratio.
- **Downscale stabilization** defaults to 5 minutes and uses the highest recommendation within that window (`:213-218, 445-450`).
- Slow startup lengthens the not-yet-ready period, which dampens scale-up.

### 7. Least-privilege networking

- **[P]** NetworkPolicy needs a network plugin that enforces it. Without one, policies have "no effect" (`concepts/services-networking/network-policies.md:16, 47-49`).
- By default, Pods are non-isolated in both directions. A policy that selects a Pod with Ingress or Egress in `policyTypes` isolates it in that direction. Reply traffic is allowed implicitly (`:53-73`).
- Policies are additive. The result is the union of all applicable policies, so evaluation order does not matter (`:75-77`).
- A connection needs **both** egress allowed at the source and ingress allowed at the destination (`:79-81`).

**Plan [C]:**
1. Default-deny ingress and egress (`:234-254`).
2. Allow ingress from the Service's clients.
3. Allow API egress to the database's Pods and port, plus a matching ingress policy on the database side.
4. Allow DNS egress explicitly.

**[N]** None of the local docs found here explains DNS egress for NetworkPolicy, so validate it in practice. Handling of `hostNetwork` traffic varies by plugin (`:400-404`). Policies take effect with a delay, and their timing is not guaranteed (`:362-380`).

### 8. Secrets

**Base64 is not protection.** A base64 value is "obscured but not secret" (`concepts/configuration/secret.md:306`). Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them (`:36-37`). Committing them to Git exposes them to everyone with repository access. That last point is an inference, not stated in the docs.

- **Encryption at rest [P]:** the API server needs `--encryption-provider-config` with a provider other than `identity` listed first (`tasks/administer-cluster/encrypt-data.md:60-73`). Existing Secrets must be rewritten to become encrypted: `kubectl get secrets --all-namespaces -o json | kubectl replace -f -` (`:590-603`).
- **RBAC [C]:** `list` and `watch` reveal Secret contents just as `get` does (`concepts/security/rbac-good-practices.md:93-98`).
- **Pod creation matters:** permission to create Pods or Deployments gives indirect access to Secrets and to service-account permissions in that namespace (`secret.md:38-40`; `rbac-good-practices.md:100-108`). Enforce the Baseline or Restricted Pod Security Standard (`:110-113`), and remember that privileged containers can read every Secret on their node (`secret.md:671-674`).

### 9. Storage reclaim policy

- Dynamically provisioned PVs inherit the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-132`).
- **Changing the class does not change existing PVs.** The docs say PVs must be edited or patched after creation (`concepts/storage/persistent-volumes.md:205-210`). That existing PVs keep their old policy is an inference from this; the docs do not state it directly.
- **Retain:** when the PVC is deleted, the PV becomes "released" and its data remains. Reclaiming it is manual (`:185-199`).
- **Delete:** removes both the PV and the external storage asset (`:201-205`).
- **StatefulSet:** deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) controls whether PVCs are deleted. The doc says it needs the `StatefulSetAutoDeletePVC` feature gate (`:391-414`). After a PVC is deleted, the PV's reclaim policy decides what happens to the data.
- **[C]** Use `Retain` for the database.

### 10. Prioritized rollout checklist

1. **[P] Before any traffic:**
   - Confirm the network plugin enforces NetworkPolicy.
   - Enable encryption at rest and rewrite existing Secrets.
   - Remove Secrets from Git.
   - Tighten RBAC: no broad `list`/`watch`, and restricted Pod creation.
   - Enforce a Pod Security Standard.
2. **Storage:** set `reclaimPolicy: Retain` and verify each existing PV.
3. **Workload:**
   - CPU and memory requests on all containers; memory limit.
   - Probes: startup, then readiness, with a lightweight liveness probe.
   - `preStop` plus a measured grace period.
4. **Availability:**
   - Zone spread with maxSkew 1.
   - PDB with minAvailable 5 and `AlwaysAllow` for unhealthy Pods.
   - Rolling update with maxUnavailable 0 and maxSurge 1.
5. **Network:** default-deny, then allow ingress, database, and DNS rules. Test both ends of each connection.
6. **HPA:** confirm Metrics Server is installed (`horizontal-pod-autoscale.md:113-116`), then tune stabilization.
7. **Game days:** a drain, a simulated zone loss, a rollout under load, and a load test.

**Limits that still need application or cluster validation:**
- Worst-case request and startup durations versus the grace period and startup-probe budget **[N]**.
- Whether there is spare capacity for surge and for Pods displaced from a lost zone **[N]**.
- How well the CNI enforces policy and how long enforcement takes, including DNS rules **[N]**.
- How the load balancer drains terminating endpoints **[N]**.
- Whether the database tolerates connection churn during rollouts **[N]**.
- Recovery of zone balance after failures, which the docs say is not guaranteed **[G]**.