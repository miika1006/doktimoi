# Decision memo: six-replica API Deployment on Kubernetes v1.32

**Scope.** This review uses only the supplied corpus. Paths are relative to `/tmp/document-task-BCxZjX/docs/`. Each point is labelled as a **Guarantee** (behaviour the docs state), a **Config** (a choice the team makes), a **Prereq** (something the cluster must provide) or **Not established** (something the docs do not settle).

**Verdict.** Do not approve the design as proposed. The PDB and the rollout settings contradict each other. The networking and Secrets choices are unsafe. The storage defaults can delete data.

---

### 1. Does the PDB keep five replicas available?

No, not in any of the three cases.

- **Node failure.** This is an involuntary disruption (`concepts/workloads/pods/disruptions.md:26-34`). **Guarantee:** a PDB cannot prevent it, although the lost Pods still count against the budget (`:130-131`).
- **Node drain.** This is voluntary (`:50`). Drain goes through the Eviction API, which respects the PDB and retries rejected evictions (`:107-116`). With `minAvailable: 5` of 6, only one Pod can be evicted at a time (`:118-121`). Deleting Pods directly bypasses the PDB (`:62-65`).
  - Only Pods whose `Ready` condition is true count as healthy (`tasks/run-application/configure-pdb.md:238-240`).
  - Under the default `IfHealthyBudget` policy, Pods that never become Ready can block a drain (`:254-264`). The docs recommend `AlwaysAllow` (`disruptions.md:138-141`; `configure-pdb.md:266-274`).
- **Rolling update.** Pods taken down by a rollout count against the budget, but Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). `maxUnavailable: 2` lets availability fall to 4 of 6 (`concepts/workloads/controllers/deployment.md:1191-1199`). That breaks the intended floor of 5.

**Recommendation (Config):** set `maxUnavailable: 0` and `maxSurge: 1`. Surge is allowed as long as both values are not 0 (`deployment.md:1194, 1203-1206`). Add `unhealthyPodEvictionPolicy: AlwaysAllow`.

### 2. Spreading replicas across zones

- **`topologyKey`** names a node label. Nodes with the same value for that label form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`). Nodes that lack the key are skipped entirely (`:480-490`).
- **`maxSkew` with `DoNotSchedule`** (the default) is a hard cap on how far any zone's Pod count may exceed the global minimum. Pods that would break it are not scheduled (`:86-91, 124-125`).
- **`ScheduleAnyway`** only ranks nodes that reduce skew higher (`:92-93, 126`).

**Config:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, `DoNotSchedule`, plus `matchLabelKeys: [pod-template-hash]` so the count is per revision (`:142-160`).

**If a zone is unavailable:**
- The scheduler learns domains only from existing nodes. A zone with zero nodes is not considered (`:614-619`).
- Spread is not re-checked when Pods are removed (`:607-608`).
- Losing one zone at 2/2/2 removes two Pods at once. That is an involuntary loss and the PDB cannot stop it (Q1).
- **Not established:** exactly how `DoNotSchedule` replacements behave during an outage. You need to test this.

### 3. Probes for slow startup

- **Startup probe.** All other probes are disabled until it succeeds. If it fails, the container is killed (`concepts/workloads/pods/pod-lifecycle.md:492-497`). Give it `failureThreshold × periodSeconds` at least as long as the worst-case startup. Example: 30 × 10 s gives 300 s, then liveness takes over (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:315-347`). Liveness and readiness delays only begin after startup succeeds (`:398-402`).
- **Readiness probe: when traffic stops.** When readiness fails, the Pod's IP is removed from the Service endpoints (`pod-lifecycle.md:485-490`). The container keeps running and keeps being probed (`…probes.md:419-422`). Readiness runs for the Pod's whole life (`:360-362`).
- **Liveness probe: when a container restarts.** It restarts after `failureThreshold` consecutive failures, honouring the grace period (`:412-418`). Point liveness at a cheap endpoint with a higher threshold than readiness (`:19-21`). Keep database checks in readiness only (`pod-lifecycle.md:524-528`), so a database outage doesn't restart all six Pods.

### 4. Termination order and the 30-second grace period

1. The Pod is marked Terminating and the kubelet runs `preStop` (`pod-lifecycle.md:584-594`). **Guarantee:** the grace-period countdown starts before `preStop` runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1008`).
2. If `preStop` overruns, the kubelet adds only a one-off 2-second extension (`pod-lifecycle.md:596-601`).
3. SIGTERM is sent, possibly replaced by the image's STOPSIGNAL (`:572, 603-610`).
4. When the grace period expires, remaining processes get SIGKILL (`:573, 636-639`).
5. At the same time as step 1, endpoints are marked terminating with `ready=false`, so regular traffic stops. A separate `serving` condition supports draining (`:612-632`).

**Not established:** the docs give no guarantee that 30 s (the default, `:594`) finishes long requests. Set `terminationGracePeriodSeconds` to at least preStop time plus the longest request plus a margin, and measure it. Remember that a drain respects this value (`disruptions.md:143-145`).

### 5. Resources

- **CPU limits** are enforced by throttling (`concepts/configuration/manage-resources-containers.md:43-46`).
- **Memory limits** are enforced reactively by OOM kills under memory pressure (`:48-53`).
- A container can use more than its request (`:30-34`).
- If you set a limit but no request, the limit is copied as the request (`:63-67`).
- **HPA dependency:** utilization is a percentage of the request. If any container lacks a CPU request, "the autoscaler will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:91-101`).

**Config:** set CPU and memory requests on every container, including sidecars, and a memory limit. Treat a CPU limit as a deliberate choice, because throttling can stretch long requests.

### 6. HPA behaviour

- **Missing metrics:** those Pods are set aside. The average is then recomputed assuming 100% usage for a scale-down and 0% for a scale-up (`horizontal-pod-autoscale.md:160-161, 183-186`).
- **Not-yet-ready Pods:** these are also set aside and assumed to use 0% on scale-up (`:163-165, 188-191`).
- **Timing flags:** `initial-readiness-delay` defaults to 30 s and `cpu-initialization-period` to 5 min (`:167-178`). Slow startup makes both of these matter.
- **Why scaling differs from the raw ratio:**
  - Ratios within ±0.1 tolerance are skipped (`:145-147`).
  - If the recomputed ratio reverses direction, no action is taken (`:193-197`).
  - The status field shows the *unadjusted* utilization (`:199-202`).
  - If one metric can't be fetched, scale-down is skipped (`:204-211`).
  - The highest recommendation in the downscale stabilization window (default 5 min) wins (`:213-218`).
- **Prereq:** Metrics Server or an equivalent must be running (`:113-118`).

### 7. Least-privilege networking

- **Prereq:** NetworkPolicy does nothing unless the CNI plugin enforces it (`concepts/services-networking/network-policies.md:47-49`).
- **Default:** with no policies, everything is allowed (`:208-212`).
- **Isolation:** a policy with "Ingress" or "Egress" in `policyTypes` isolates that direction for the Pods it selects. Reply traffic is allowed implicitly (`:59-73`).
- **Additive:** policies never conflict. What is allowed is the union of all applicable policies (`:75-77`).
- **Both ends:** a connection needs the source's egress and the destination's ingress to allow it (`:79-81`).

**Config:**
1. Default-deny for both ingress and egress in the namespace (`:234-242, 254-259`).
2. Allow ingress to the API only from the ingress tier.
3. Allow egress from the API to the database, with a matching ingress rule on the database.
4. Allow DNS egress, as recommended (`concepts/security/multi-tenancy.md:217-220`).

Two caveats:
- Traffic from the Pod's own node is always allowed (`network-policies.md:35-36, 70-71`).
- Source-IP rewriting can undermine `ipBlock` rules (`:200-206`).

### 8. Secrets

Base64 is an encoding, not protection. Secrets sit unencrypted in etcd by default (`concepts/configuration/secret.md:35-37`). Committing them to Git adds another copy outside the cluster. The docs list the steps to take (`:42-48`):
- **Prereq:** enable encryption at rest. It is off unless `--encryption-provider-config` is set with a non-`identity` first provider (`tasks/administer-cluster/encrypt-data.md:12-17, 61-64`).
- **Config:** least-privilege RBAC on Secrets; restrict Secret access to specific containers; consider an external secret store.

**Pod creation matters:** anyone who can create Pods, or Deployments, in the namespace can read every Secret there (`secret.md:38-40`). They can also mount arbitrary Secrets and ServiceAccounts (`reference/access-authn-authz/authorization.md:348-370`). So `create` on workloads must be restricted as tightly as `get` on Secrets.

### 9. Storage reclaim policy

- **Defaults:** a StorageClass defaults to `Delete`. Dynamically provisioned PVs take the class's policy when they are created (`concepts/storage/storage-classes.md:128-132`). Manually created PVs keep the policy they were given (`:134-135`).
- **Changing the class does not change existing PVs.** Existing PVs "must be edited or patched" individually (`concepts/storage/persistent-volumes.md:205-210`).
- **Delete:** deleting the PVC removes both the PV object and the backing storage asset (`:201-205`).
- **Retain:** deleting the PVC leaves the PV "released" with its data intact. Cleanup and reuse are manual (`:185-199`).
- **StatefulSets:** deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) can change that. It applies only to StatefulSet deletion or scale-down, not to node-failure replacement (`:391-423`).
- **PVC deletion is what triggers the reclaim policy** (`tutorials/stateful-application/cassandra.md:245-247`).

**Config:** use `Retain` for database volumes and patch any existing `Delete` PVs.

### 10. Prioritized rollout and validation checklist

1. **Secrets:** remove them from Git and rotate them. Enable and verify encryption at rest. Narrow RBAC on Secrets and on workload creation (Q8).
2. **Storage:** patch database PVs to `Retain` and confirm the PVC retention policy (Q9).
3. **Rollout:** `maxUnavailable: 0`, `maxSurge: 1`. Keep `minAvailable: 5` (or `maxUnavailable: 1`) with `AlwaysAllow` (Q1).
4. **Probes:** a startup probe sized to the measured worst case; readiness that includes dependencies; a conservative liveness probe (Q3).
5. **Termination:** `preStop` plus a grace period sized to the longest request (Q4).
6. **Resources:** requests on every container, then the HPA (Q5–6).
7. **Zone spread:** a zone spread constraint, then check the zone labels on all nodes (Q2).
8. **Network policy:** confirm the CNI enforces NetworkPolicy, then apply default-deny plus allow rules including DNS. Test both directions of each connection (Q7).
9. **Drills:** run a drain, a rollout and a simulated zone loss while watching the PDB's `currentHealthy` (`configure-pdb.md:228-240`).

**Limits these docs do not guarantee, so you must validate them:**
- **(a)** That 30 s, or any grace period, completes the API's long requests. Also that the application handles SIGTERM correctly (`pod-lifecycle.md:572-573`).
- **(b)** That five replicas survive node or zone failure. PDBs cannot prevent involuntary loss (`disruptions.md:130-131`).
- **(c)** That the CNI enforces NetworkPolicy (`network-policies.md:47-49`).
- **(d)** Database failover and connection limits when the HPA scales out. The docs say nothing about the application's database.
- **(e)** Scheduling behaviour when a zone is lost or scaled to zero under `DoNotSchedule` (`topology-spread-constraints.md:614-623`).
- **(f)** That Metrics Server is available and reports metrics promptly (`horizontal-pod-autoscale.md:113-118`).