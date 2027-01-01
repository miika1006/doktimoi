# Decision memo: six-replica API on Kubernetes v1.32

**Recommendation:** Don't approve the design as written. Four parts need to change before production: the rollout settings (`maxUnavailable: 2` conflicts with `minAvailable: 5`), Secret handling, default-allow networking, and storage reclaim settings. Citations below are `path:lines`, relative to `/tmp/document-task-chkDBT/docs/`.

---

### 1. Does the PDB guarantee five replicas?

No. A PDB only limits voluntary disruptions that go through the Eviction API (`concepts/workloads/pods/disruptions.md:100-109`).

- **Node failure:** This is an involuntary disruption. A PDB cannot prevent it, although it does count against the budget (`disruptions.md:130-131`). **Nothing is guaranteed here.**
- **Node drain:** `kubectl drain` evicts Pods, and the eviction can be rejected and retried until a timeout (`disruptions.md:111-116`). With `minAvailable: 5`, an eviction is allowed only if it leaves five or more *healthy* Pods (`tasks/run-application/configure-pdb.md:131-132`). So this case is guaranteed **only for tools that use the Eviction API**. Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:63-64`).
  - At six replicas, only one eviction can happen at a time. If one Pod is already unhealthy, drains stall.
  - The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:138-140`).
- **Rolling update:** Rollout Pods count against the budget, but "Deployment and StatefulSet are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With `maxUnavailable: 2`, the Deployment may drop to four available Pods (`concepts/workloads/controllers/deployment.md:1191-1199`). That breaks the five-replica intent.

**Recommended rollout:** `maxUnavailable: 0` with `maxSurge: 1` (or more). Zero is allowed when `maxSurge` is non-zero (`deployment.md:1194, 1203-1206`). The surge Pods need spare capacity, and total Pods can exceed `replicas + maxSurge` (`deployment.md:329-330`).

The PDB's "intended" count comes from the workload's `.spec.replicas` (`disruptions.md:125-127`). Because HPA changes replicas, a fixed `5` is a deliberate choice you need to review. Setting `minAvailable` equal to the replica count blocks evictions entirely (`configure-pdb.md:157`).

### 2. Spreading replicas across zones

- **Fields:** Use `topologyKey: topology.kubernetes.io/zone` (example at `concepts/scheduling-eviction/topology-spread-constraints.md:527-529`). Nodes with the same label value form one domain (`:117-122`).
- **maxSkew:** With `DoNotSchedule` (the default), `maxSkew` is the maximum difference between a zone's matching Pods and the global minimum. With `ScheduleAnyway`, the scheduler only gives preference to placements that reduce skew (`:82-93, 124-126`). For six Pods in three zones, `maxSkew: 1` gives 2/2/2.
- **Zone unavailable:**
  - With `DoNotSchedule`, a Pod that would violate the skew is not scheduled, so it stays Pending. Fixes are to raise `maxSkew` or switch to `ScheduleAnyway` (`:345-351, 422-423`).
  - Zones are discovered only from existing nodes. A zone with zero nodes is not counted (`:613-619`).
  - `minDomains` (DoNotSchedule only) treats the global minimum as 0 when fewer domains exist than required (`:95-115`).
  - The spread is not maintained when Pods are removed, for example on scale-down (`:607-611`).
- **Choice:** Use `DoNotSchedule` for strict zone balance, and pair it with capacity headroom.

### 3. Probes for slow startup

- **startupProbe:** While it is configured, it disables the other probes until it succeeds. If it fails, the container is killed and restarted under its restart policy (`concepts/workloads/pods/pod-lifecycle.md:492-497`). Use the liveness endpoint and set `failureThreshold × periodSeconds` to cover worst-case startup, leaving liveness at its defaults (`:546-557`).
- **readinessProbe:** Traffic stops when readiness fails, because the Pod's IP is removed from Service endpoints. Before the initial delay, readiness defaults to `Failure` (`:486-490`). It may also check backend dependencies such as the database (`:523-528`).
- **livenessProbe:** When it fails, the container is killed and restarted (`:479-483`).

### 4. Termination order

1. Deletion sets the grace period (30 s by default), and the kubelet starts shutdown (`pod-lifecycle.md:581-590`).
2. The `preStop` hook runs inside the grace period. Only a one-off 2-second extension is given if it overruns (`:591-601`).
3. TERM is sent to PID 1, or the image's STOPSIGNAL (`:572, 603-610`).
4. At the same time, endpoints are marked terminating with `ready: false`, so load balancers stop sending regular traffic. `serving` shows the Pod's actual readiness (`:614-632`).
5. When the grace period expires, remaining processes get SIGKILL (`:637-639`).

**30 seconds is not guaranteed to finish long requests.** The window is the default, not a measured value, and it includes `preStop`. Set `terminationGracePeriodSeconds` to at least preStop time plus the longest request time (`:599-601`).

### 5. Resources

- **CPU requests** drive scheduling: the sum of requests must fit in node capacity (`concepts/configuration/manage-resources-containers.md:230-236`).
- **CPU limits** are enforced by throttling (`:43-46`).
- **Memory limits** are enforced reactively by OOM kills under memory pressure (`:48-54`). The `OOMKilled` reason is shown at `:901, 922`.
- **Missing CPU requests break HPA:** if any container lacks the request, CPU utilization is undefined and HPA takes no action (`tasks/run-application/horizontal-pod-autoscale.md:93-101, 256-260`). Set requests on **every** container.

### 6. HPA behaviour

- **Basic formula:** `ceil(current × ratio)`, with a default tolerance of 0.1 (`horizontal-pod-autoscale.md:128-147`).
- **Excluded Pods:** Pods being deleted are ignored and failed Pods are discarded. Pods with missing metrics or not yet ready are set aside. The not-ready windows default to 30 s (initial readiness delay) and 5 min (CPU initialization period) (`:153-178`).
- **Conservative recomputation:** Missing-metric Pods are treated as 100% of target on scale-down and 0% on scale-up. Not-yet-ready Pods are treated as 0% on scale-up. If that reverses the direction or lands within tolerance, nothing happens (`:183-198`).
- **Downscale stabilization:** The highest recommendation within 5 minutes is used (`:212-217, 478-481`). There is no scale-up stabilization window (`:484`).

So actual scaling differs from the raw ratio, and the reported status still shows the unadjusted average (`:199-202`).

### 7. Least-privilege networking

- **Isolation:** A Pod becomes isolated for ingress or egress once any policy selects it with that `policyType`. After that, only listed traffic is allowed, and replies are implicit (`concepts/services-networking/network-policies.md:52-73`).
- **Additive:** Policies are unioned and never conflict (`:75-77`).
- **Both ends:** The source's egress and the destination's ingress must both allow a connection (`:79-81`). API-to-database needs API egress *and* database ingress.
- **Plan:**
  - Default-deny ingress and egress (`:214-266`).
  - Allow ingress from the client or ingress source.
  - Allow egress to the database.
  - Allow DNS: the docs recommend a deny-default plus a rule allowing DNS queries (`concepts/security/multi-tenancy.md:217-220`).
- **CNI prerequisite:** Without an enforcing plugin, policies have no effect (`network-policies.md:16, 47-49`). Enforcement is eventual, and a new Pod may start unprotected or without connectivity (`:362-383`).

### 8. Secrets

- **Base64 is not protection.** It is "obscured but not secret" (`concepts/configuration/secret.md:306`). Secrets are stored unencrypted in etcd by default (`:36-37`), so base64 Secrets committed to Git are effectively plaintext.
- **Required steps** (`secret.md:42-47`):
  - Enable encryption at rest.
  - Set least-privilege RBAC.
  - Restrict Secret access to specific containers.
  - Consider external secret stores.
- **`list`/`watch` count as read:** these verbs reveal Secret contents, not just `get` (`concepts/security/rbac-good-practices.md:95-98`).
- **Pod creation matters:** Permission to create Pods or Deployments implicitly grants read access to the namespace's Secrets and its ServiceAccounts (`secret.md:38-40`; `rbac-good-practices.md:100-108`).

### 9. Storage reclaim

- **Changing a StorageClass does not change existing PVs.** Dynamic PVs get the class's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`). Existing PVs must be patched individually (`concepts/storage/persistent-volumes.md:203-210`).
- **Retain:** After the PVC is deleted, the PV becomes "Released" and the data stays. Reclaiming it is manual (`persistent-volumes.md:185-199`).
- **Delete:** Deleting the PVC removes both the PV and the backing asset (`:201-205`).
- **StatefulSet deletion or scale-down is separate from PVC deletion:**
  - By default, deleting or scaling down a StatefulSet does not delete its volumes (`concepts/workloads/controllers/statefulset.md:52-54`).
  - `persistentVolumeClaimRetentionPolicy` `whenDeleted`/`whenScaled` (default `Retain`) controls this. It needs the `StatefulSetAutoDeletePVC` feature gate and applies only to deletion or scale-down, not to node-failure replacement (`:391-422`).
- **For the database:** use `Retain`.

### 10. Prioritized checklist

1. Move Secrets out of Git. Enable encryption at rest. Audit RBAC for `get`/`list`/`watch` on Secrets and for Pod-create rights.
2. Set `reclaimPolicy: Retain` on the class and patch existing database PVs.
3. Set `maxUnavailable: 0`, `maxSurge: 1`, and a PDB with `AlwaysAllow`. Run a drain test with one Pod already unhealthy.
4. Add startup, readiness and liveness probes. Measure the p99 startup time first.
5. Set `preStop` and a grace period of at least the longest request. Test with a rollout under load.
6. Set CPU and memory requests on all containers, plus memory limits. Confirm HPA reports utilization.
7. Add a zone spread (`maxSkew: 1`, `DoNotSchedule`) and simulate losing a zone.
8. Confirm the CNI enforces NetworkPolicy, then apply default-deny with DNS, client ingress and database egress rules.

**What the docs don't guarantee (needs validation):**
- Whether requests finish within the grace period depends on the application.
- There's no protection against involuntary node or zone failure.
- Whether spare capacity exists for surge Pods and for rescheduling after a zone loss isn't established.
- NetworkPolicy enforcement timing and CNI behaviour vary by plugin.
- Metrics Server availability is a separate add-on (`horizontal-pod-autoscale.md:114-117`).
- Whether the database tolerates connection churn during rollouts isn't covered.
- Rebalancing after scale-down isn't provided (`topology-spread-constraints.md:607-611`).