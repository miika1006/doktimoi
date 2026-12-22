# Decision memo: API Deployment design review (Kubernetes v1.32 docs only)

**Verdict: not ready for production.** Four parts of the proposal are unsafe as written: `minAvailable: 5` combined with `maxUnavailable: 2`, the unproven 30 s grace period, default-allow networking, and base64 Secrets in Git. The claim types below are marked **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, and **[N]** not established by the docs. Paths are relative to `docs/`.

### 1. Does the PDB keep five replicas available?
No, not in any of the three cases.
- **Node failure:** this is an involuntary disruption. These "cannot be prevented by PDBs; however they do count against the budget" **[G]** (`concepts/workloads/pods/disruptions.md:130-131`, examples at 29-30).
- **Node drain:** the PDB is enforced only when the tool uses the Eviction API. `kubectl drain` retries rejected evictions until done or until it times out **[G/P]** (`disruptions.md:107-117`). With 6 replicas and `minAvailable: 5`, one eviction is allowed at a time. If any Pod is already unhealthy, the budget is zero and the drain stalls. Setting `minAvailable` equal to the replica count means "the drain never completes" (`tasks/run-application/configure-pdb.md:157-161`). The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy **[C]** (`disruptions.md:138-141`).
- **Rolling update:** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). `maxUnavailable: 2` lets the old ReplicaSet drop immediately to 4 available Pods (`concepts/workloads/controllers/deployment.md:1191-1201`).
- **Recommendation [C]:** set `maxUnavailable: 0` and `maxSurge: 1` (or 25%). Both cannot be 0 at the same time (`deployment.md:1194-1196, 1205-1208`). Keep the PDB at `minAvailable: 5` (or `maxUnavailable: 1`) and add `AlwaysAllow`.

### 2. How should replicas spread across zones?
- `topologyKey` is a node label key; each label value is one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:116-121`).
- With `DoNotSchedule`, `maxSkew` caps the difference between a domain's count and the global minimum. With `ScheduleAnyway`, the scheduler only prefers placements that reduce skew (83-93).
- `DoNotSchedule` is the default and leaves an unplaceable Pod Pending (125-127, 292-295).
- **Recommendation [C]:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, `DoNotSchedule`, and `minDomains: 3`. `minDomains` requires `DoNotSchedule`. When fewer eligible domains exist, the global minimum is treated as 0 (95-115). Add a hostname constraint with `ScheduleAnyway`. The built-in defaults are weak: zone `maxSkew: 5` with `ScheduleAnyway` (539-547).
- **If a zone is unavailable:** under `DoNotSchedule` with `minDomains: 3`, the remaining zones can take at most `maxSkew` Pods each, so replacement Pods may stay Pending. That protects the spread but costs capacity. Choose this trade-off deliberately.
- **[N]** The constraints are not maintained after Pods are removed, so a scale-down can leave zones imbalanced. Zones with zero nodes are invisible to the scheduler (607-623).

### 3. Which probes fit a slow-starting app?
- **startupProbe:** while one is defined, all other probes are disabled until it succeeds. If it fails, the container is killed and the restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:494-498`).
- **Sizing:** choose `failureThreshold × periodSeconds` to cover the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-340`, example 30×10 s). Liveness and readiness delays start only after the startup probe succeeds (398-402).
- **When traffic stops:** a failed readiness probe removes the Pod's IP from all matching Services. Readiness defaults to `Failure` before the initial delay (`pod-lifecycle.md:485-490`).
- **When the container restarts:** a failed liveness probe kills the container (479-483). Use liveness only if the process can deadlock without crashing (504-510).
- **[N]** The thresholds themselves have to be measured from the application.

### 4. Termination order, and is 30 seconds enough?
- **Order [G]:** the Pod is marked Terminating, then the `preStop` hook runs. The default grace period is 30 s, and the hook gets a one-off 2 s extension if it overruns. After that, SIGTERM is sent to PID 1, in arbitrary order across containers. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:568-575, 586-608, 635-640`).
- **The clock includes preStop:** if `preStop` needs more time, you must raise `terminationGracePeriodSeconds` (598-601).
- **Endpoints:** at the same time, the control plane evaluates removing the Pod from EndpointSlices. Terminating endpoints stay listed with `ready=false`, so they get no regular traffic. `serving` shows whether the Pod is actually still ready (610-630; `concepts/services-networking/endpoint-slices.md:102-117`).
- **Is 30 s guaranteed? No [N].** Nothing in the docs says long requests finish within 30 s. Set the grace period to the longest request duration plus the `preStop` delay, and validate it.

### 5. CPU requests, limits, and the HPA
- A container may use more than its request if the node has spare capacity (`concepts/configuration/manage-resources-containers.md:27-33`).
- **CPU limits** are enforced by throttling and are a hard cap (42-46).
- **Memory limits** are enforced reactively by OOM kills, and only under memory pressure (48-53). If only a limit is set, the request defaults to the limit (62-66).
- **HPA impact [G]:** if any container in the Pod has no request for the metric's resource, CPU utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`). So every container, sidecars included, needs a CPU request.

### 6. Missing metrics, not-yet-ready Pods, and stabilization
- Pods that are being deleted or have failed are ignored. Pods with missing metrics are set aside. For CPU, Pods that are not yet ready, or whose latest sample predates readiness, are also set aside (`horizontal-pod-autoscale.md:153-165`).
- The default readiness windows are 30 s (initial-readiness delay) and 5 min (CPU-initialization period) (167-179).
- For missing metrics, the HPA assumes 100% use on scale-down and 0% on scale-up. Not-yet-ready Pods count as 0% when scaling up. If the recomputed ratio reverses direction or falls within tolerance, nothing happens. The status still reports the raw average (183-202).
- **Defaults:** scale-down stabilization is 300 s. Scale-up has no stabilization window; it can add at most 4 Pods or 100% of current replicas every 15 s (480-486).
- **Why results differ from the raw ratio:** set-aside Pods, the conservative assumptions, tolerance, stabilization, and rate policies all change the outcome. Slow startup makes this dampening longer.

### 7. Least-privilege networking
- **Isolation:** a Pod becomes isolated for ingress or egress only when some policy selects it with that `policyType`. Allowed rules combine additively, and reply traffic is implicit (`concepts/services-networking/network-policies.md:59-73`).
- **Both ends:** a connection needs egress allowed at the source and ingress allowed at the destination (79-81).
- **Plan [C]:**
  - Default-deny for both ingress and egress.
  - Allow ingress from the ingress or client Pods.
  - Allow egress to the database Pods or CIDR.
  - Allow ingress on the database side.
  - Allow egress for DNS.
- **DNS caution [N]:** the docs I retrieved give no DNS policy example, so test that name resolution still works.
- **Prerequisite [P]:** without a network plugin that implements NetworkPolicy, policies "will have no effect" (47-49; `concepts/security/multi-tenancy.md:231-234`).

### 8. Is base64 enough for Secrets?
No.
- Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them (`concepts/configuration/secret.md:35-37`). Base64 is only an encoding (inference); committing it to Git exposes the values.
- **Encryption at rest:** it is not enabled unless `--encryption-provider-config` is set and the first provider is not `identity`, which gives "no confidentiality protection" (`tasks/administer-cluster/encrypt-data.md:58-66`).
- **Required steps:** encryption at rest, least-privilege RBAC, restricting Secrets to specific containers, and considering external secret stores (`secret.md:42-48`).
- **Why Pod creation matters:** anyone allowed to create Pods, or indirectly Deployments, can read every Secret in the namespace (`secret.md:37-40`). Workload creation also grants any ServiceAccount's API access. Enforce Baseline or Restricted Pod Security, and treat namespaces as the trust boundary (`concepts/security/rbac-good-practices.md:102-120`).

### 9. Storage reclaim policy
- A dynamically provisioned PV inherits the StorageClass `reclaimPolicy` when it is created; the default is `Delete` (`concepts/storage/storage-classes.md:128-135`). The docs say a PV whose policy is wrong "must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`).
- **Existing PVs (inference):** changing the class policy does not change PVs that already exist. Patch each existing PV.
- **Retain:** deleting the PVC leaves a "released" PV, and an admin cleans it up manually (`persistent-volumes.md:187-199`).
- **Delete:** removes both the PV and the backing storage asset (203-206).
- **StatefulSet deletion or scale-down:** by default this does not delete PVCs (`tutorials/stateful-application/cassandra.md:241-247`; `tasks/run-application/run-replicated-stateful-application.md:457-462`).
- **PVC deletion:** may delete the data, depending on the reclaim policy (`cassandra.md:244-247`).
- **Retention policy:** `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, both defaulting to `Retain`) changes this. It requires the `StatefulSetAutoDeletePVC` feature gate **[P]** (`concepts/workloads/controllers/statefulset.md:389-423`).
- **Recommendation:** use `Retain` for database volumes.

### 10. Prioritized rollout and validation checklist
1. **Secrets:** remove them from Git and rotate them. Enable and verify encryption at rest, tighten RBAC including Pod creation, and enforce Pod Security (Q8).
2. **Storage:** confirm the DB StorageClass and patch existing PVs to `Retain`. Check the StatefulSet retention policy (Q9).
3. **Rollout and PDB:** switch to `maxUnavailable: 0` with `maxSurge ≥ 1`. Add `AlwaysAllow`. Test a drain under load (Q1).
4. **Probes:** add a startup probe sized from the measured p99 startup time, plus readiness and liveness probes (Q3).
5. **Termination:** add a `preStop` delay, size the grace period from the longest request, and handle SIGTERM (Q4).
6. **Resources:** set CPU requests on every container and memory limits. Decide on a CPU limit with throttling in mind (Q5).
7. **HPA:** keep the default behaviour first, then load-test scale-up during slow startup (Q6).
8. **Spread:** zone constraint with `minDomains`, then run a zone-loss drill (Q2).
9. **Network:** confirm CNI support, then roll out default-deny with explicit allows. Test DNS and DB access from both ends (Q7).

**Limits the docs do not guarantee and that still need validation:**
- (a) Long requests finishing within any grace period (Q4).
- (b) Capacity surviving node or zone failure, since the PDB cannot prevent it and replacements may stay Pending (Q1–2).
- (c) Probe thresholds actually matching real startup and failure behaviour (Q3).
- (d) The CNI really enforcing policies, including DNS egress (Q7).
- (e) Database consistency and backups, which none of these docs cover.
- (f) Timely HPA reaction given the 300 s scale-down window and not-ready dampening (Q6).