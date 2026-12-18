I have all the evidence I need; writing the memo now.

# Decision memo: API Deployment design review (Kubernetes v1.32 docs)

**Recommendation:** Do not approve the design as proposed. Four parts conflict with the docs or are unsafe:
- The PDB/rollout pairing.
- Default-allow networking.
- Treating base64-encoded Secrets in Git as protected.
- Relying on the default `Delete` reclaim policy for important data.

The other parts can be approved only after the validation steps in Q10. All paths are relative to `docs/`.

---

### 1. PDB `minAvailable: 5`

- **Node drain (a guarantee, with limits).** Drain uses the Eviction API, which respects PDBs. Evictions that would breach the budget are rejected and retried until a timeout (`concepts/workloads/pods/disruptions.md:107-116`). The "intended" count comes from the workload's `.spec.replicas` (`disruptions.md:125-127`). With 6 replicas, only one Pod at a time can be evicted. If too few Pods are healthy, the drain can stall indefinitely (`tasks/run-application/configure-pdb.md:157-161`). The docs recommend the `AlwaysAllow` unhealthy-pod eviction policy (`disruptions.md:138-141`).
- **Node failure (no guarantee).** "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:130-131`). Hardware loss and network partition are listed as involuntary (`disruptions.md:26-34`). Losing one zone takes 2 of the 6 Pods, leaving 4. That is below the budget, and any drain is blocked until replacements are ready.
- **Rolling update (no guarantee).** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With `maxUnavailable: 2`, the rollout guarantees only 6 − 2 = 4 available Pods (`concepts/workloads/controllers/deployment.md:1191-1201`). That contradicts the intent of `minAvailable: 5`.
- **Recommendation (configuration choice):** use `maxUnavailable: 0` with `maxSurge: 1` (or 2). Both cannot be 0 (`deployment.md:1194, 1205-1207`). Terminating Pods don't count as available, so extra capacity is used until their grace periods expire (`deployment.md:327-332`). Consider raising replicas so that losing one zone still leaves at least 5.

### 2. Zone spreading

- `topologyKey` is a node-label key; each label value is one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:118-123`).
- `maxSkew` must be greater than 0. With `DoNotSchedule` (the default), it is the maximum allowed difference from the global minimum. With `ScheduleAnyway`, the scheduler only favours placements that reduce skew (`topology-spread-constraints.md:83-93, 125-127`).
- **Recommendation:** `maxSkew: 1` on the zone label with `DoNotSchedule` gives a hard 2/2/2 spread. The trade-off is that Pods stay Pending when the constraint can't be met.
- **Zone outage behaviour:**
  - `minDomains` (only with `DoNotSchedule`) treats the global minimum as 0 when there are too few eligible domains (`topology-spread-constraints.md:95-116`).
  - The scheduler only knows the zones that currently have nodes. A node pool scaled to zero is invisible (`topology-spread-constraints.md:614-623`).
  - Constraints are not re-enforced when Pods are removed, so scale-down can leave an imbalance (`topology-spread-constraints.md:607-611`).
  - **Not established by the docs:** whether replacement Pods land in the surviving zones during an outage. That depends on the `whenUnsatisfiable`/`minDomains` settings and needs testing.

### 3. Probes for slow startup

- **startupProbe:** while one is defined, all other probes are disabled until it succeeds. If it fails, the container is killed and its restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:494-499`). Set `failureThreshold × periodSeconds` to cover the worst-case startup time, e.g. 30 × 10 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-340`).
- **readinessProbe:** when it fails, the Pod's IP is removed from Service endpoints, so this is where traffic stops. The container is not restarted (`pod-lifecycle.md:486-492`).
- **livenessProbe:** when it fails, the kubelet kills the container (`pod-lifecycle.md:479-484`). It should detect only unrecoverable states such as deadlock (`configure-liveness-readiness-startup-probes.md:37-41`). Give it a higher `failureThreshold` than readiness so the Pod goes not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).

### 4. Termination

- **Order of events:**
  1. The Pod is marked Terminating and the grace-period clock starts (default 30 s).
  2. `preStop` runs inside that grace period. If it is still running when the period expires, the kubelet grants a one-off 2-second extension (`pod-lifecycle.md:585-598`).
  3. TERM is sent to PID 1, or the image's STOPSIGNAL (`pod-lifecycle.md:569-575, 603-604`).
  4. When the period ends, SIGKILL is sent (`pod-lifecycle.md:636-640`).
- **Endpoints:** at the same time, the control plane starts removing the Pod from EndpointSlices. Terminating endpoints get `ready=false`, and `serving` shows actual readiness (`pod-lifecycle.md:610-630`; `concepts/services-networking/endpoint-slices.md:93-117`).
- **Is 30 s enough? No guarantee.** `preStop` time counts against the same 30 s, and the docs say you must raise `terminationGracePeriodSeconds` if `preStop` needs longer (`pod-lifecycle.md:599-601`). For long requests, set the grace period from the measured maximum request duration plus `preStop` time. Eviction honours this grace period (`disruptions.md:143-145`).

### 5. Resources

- **CPU limits** are enforced by throttling, as a hard kernel limit (`concepts/configuration/manage-resources-containers.md:43-47`).
- **Memory limits** are enforced reactively by OOM kills, which happen only under memory pressure (`manage-resources-containers.md:48-53`).
- **HPA dependency on requests:** utilization is calculated as a percentage of the container **request**. If any container lacks the request, "CPU utilization for the Pod will not be defined and the autoscaler will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-102`). CPU requests on every container are therefore a prerequisite. An `AverageValue` target is an alternative (`tasks/run-application/horizontal-pod-autoscale-walkthrough.md:269-271`).

### 6. HPA behaviour

- **Raw formula:** `desired = ceil(current × current/target)`, with a default tolerance of 0.1 (`horizontal-pod-autoscale.md:131-149`).
- **Pods set aside:**
  - Deleting Pods are ignored and failed Pods are discarded.
  - Pods with missing metrics are set aside. When the average is recomputed, they are assumed to use 100% of the target on scale-down and 0% on scale-up.
  - For CPU, not-yet-ready Pods are set aside, then treated as 0% on scale-up. This uses `--horizontal-pod-autoscaler-initial-readiness-delay` (30 s) and `--horizontal-pod-autoscaler-cpu-initialization-period` (5 min).
  - If the adjusted ratio reverses direction or falls within tolerance, the HPA does nothing (`horizontal-pod-autoscale.md:155-197`).
- **Stabilization:** the default downscale window is 300 s; scale-up has no window but is rate-limited by policies (100% or 4 Pods per 15 s) (`horizontal-pod-autoscale.md:457-486`).
- **Why results differ from the raw ratio:** tolerance, the conservative handling of missing and unready Pods, stabilization, and the scaling policies. Slow startup will dampen scale-up. Note also that the status reports the *original* utilization, not the adjusted one (`horizontal-pod-autoscale.md:199-202`).

### 7. Network least privilege

- **Isolation:** Pods are non-isolated by default. A Pod becomes isolated for a direction once any policy selects it with that direction in `policyTypes`. Allowed traffic is then the **additive union** of the matching policies, and reply traffic is implicitly allowed (`concepts/services-networking/network-policies.md:51-77`).
- **Both ends:** a connection needs egress allowed at the source *and* ingress allowed at the destination (`network-policies.md:79-81`).
- **Plan:**
  - Apply default-deny for ingress and egress (`network-policies.md:236-242, 256-262`).
  - Allow ingress to the API from its clients on the Service port.
  - Allow API egress to the database on its port.
  - Allow matching ingress on the database side.
- **DNS:** the passages I retrieved don't give a DNS-specific example. *Inference:* default-deny egress also blocks name resolution, so add an explicit egress rule to the cluster DNS service.
- **CNI prerequisite:** without a network plugin that implements NetworkPolicy, policies "will have no effect" (`network-policies.md:47-49`). `endPort` also depends on CNI support (`network-policies.md:301-307`).

### 8. Secrets

- **base64 is not protection:** it is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. Anyone allowed to create a Pod — even indirectly, e.g. by creating a Deployment — can read every Secret in that namespace (`secret.md:35-40`).
- **Required steps (`secret.md:42-47`):**
  - Turn on encryption at rest. Restrict who can read the encryption config file, because it holds keys (`tasks/administer-cluster/encrypt-data.md:417-446`).
  - Use least-privilege RBAC. The built-in `edit` role can read Secrets and run Pods as any ServiceAccount; `view` deliberately cannot read Secrets (`reference/access-authn-authz/rbac.md:667-686`).
  - Restrict Secret access to specific containers.
- **Git:** committing base64 values exposes them to everyone with repository access. *Inference:* the docs do not endorse Git storage.

### 9. Storage reclaim policy

- **Existing PVs:** dynamically provisioned PVs take the class's `reclaimPolicy` (default `Delete`) when they are created (`concepts/storage/storage-classes.md:128-135`). Otherwise "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). *Inference:* changing the StorageClass later does not change existing PVs; patch each one.
- **Retain:** deleting the PVC leaves the PV "Released"; reclamation is manual (`persistent-volumes.md:187-199`).
- **Delete:** removes both the PV and the external storage asset (`persistent-volumes.md:203-206`).
- **StatefulSets:** deleting or scaling down a StatefulSet does *not* delete its volumes (`concepts/workloads/controllers/statefulset.md:52-54`). `persistentVolumeClaimRetentionPolicy` (default `Retain`) can change this and requires the `StatefulSetAutoDeletePVC` feature gate (`statefulset.md:391-394`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-145`). PVC deletion is a separate event: depending on the reclaim policy it can destroy data (`tutorials/stateful-application/cassandra.md:241-247`).
- **Recommendation:** use `Retain` for the database volumes.

### 10. Prioritized checklist

1. **Secrets:** remove them from Git and rotate them. Enable encryption at rest. Tighten RBAC, including who can create Pods/Deployments (Q8).
2. **Storage:** set `Retain` on the class and patch existing PVs. Verify backups (Q9).
3. **Rollout and PDB:** `maxUnavailable: 0`, `maxSurge: 1–2`. Keep `minAvailable: 5` only if replicas can absorb a zone loss; add `AlwaysAllow` unhealthy-pod eviction (Q1).
4. **Probes:** startup, readiness and liveness probes sized from measured startup time (Q3).
5. **Termination:** grace period ≥ longest request + `preStop` time; test draining against `serving` endpoints (Q4).
6. **Resources and HPA:** CPU requests on every container, memory limits, and a review of HPA behaviour (Q5–6).
7. **Zone spreading:** `maxSkew: 1` on the zone label, with `DoNotSchedule` vs `ScheduleAnyway` decided after a zone-loss drill (Q2).
8. **Networking:** confirm CNI support, then default-deny plus explicit allows including DNS. Test connectivity from both ends (Q7).

**Limits the docs do not guarantee — validate these:**
- Actual worst-case request duration and whether the app finishes in-flight requests on SIGTERM. Kubernetes only supplies signals and deadlines (Q4).
- Whether the CNI enforces NetworkPolicy (and `endPort`) (`network-policies.md:47-49`).
- Whether 4 surviving Pods carry the load during a zone outage, and whether replacements schedule given spread constraints and node-pool state (Q1–2).
- Real startup time for probe thresholds, and whether Metrics Server is available for the HPA (`horizontal-pod-autoscale.md:114-118`).
- Whether the storage provisioner supports `Delete`/`Retain` and actually releases the backing asset (`tasks/run-application/run-replicated-stateful-application.md:524-529`).
- Database-side connection limits and failover behaviour. The supplied docs don't cover these.