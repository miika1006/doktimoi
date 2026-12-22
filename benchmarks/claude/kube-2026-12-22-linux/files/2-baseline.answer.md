# Decision memo: API Deployment production readiness (Kubernetes v1.32 docs)

**Verdict: not ready as proposed.** The PDB conflicts with the rollout strategy. The 30-second grace period has not been validated against request length. Secrets and the network are unprotected, and the storage reclaim behavior is left to defaults. All paths below are relative to `docs/`.

Labels: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs.

## 1. PDB minAvailable: 5

- **Node failure:** not protected. **[G]** PDBs cannot prevent involuntary disruptions, but those disruptions still count against the budget (`concepts/workloads/pods/disruptions.md:130-131`). The budget "does not truly guarantee" the minimum (`tasks/run-application/configure-pdb.md:146-152`).
- **Node drain:** protected. **[G]** `kubectl drain` uses the Eviction API, which respects the PDB (`disruptions.md:107-121`). With 6 replicas and minAvailable 5, one eviction is allowed at a time, and only Ready pods count as healthy (`configure-pdb.md:131-132, 233-236`). Deleting Pods or Deployments directly bypasses PDBs (`disruptions.md:62-65`).
- **Rolling update:** not protected. **[G]** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability can fall to 4 (`concepts/workloads/controllers/deployment.md:1191-1199`).
- **Risk with HPA:** if the HPA scales the Deployment down to 5, minAvailable 5 means zero voluntary evictions allowed, so drains never complete (`configure-pdb.md:157-160`).

**Recommendation [C]:**
- Rolling update: `maxUnavailable: 0`, `maxSurge: 1`. Both cannot be 0 at the same time (`deployment.md:1194, 1205-1206`).
- Set `minReadySeconds` so new Pods must stay Ready for a while before they count as available (`deployment.md:1325-1328`).
- Set `progressDeadlineSeconds` greater than `minReadySeconds` (`deployment.md:1314-1321`).
- Either set HPA `minReplicas` ≥ 6 or switch the PDB to `maxUnavailable: 1`.
- Use `unhealthyPodEvictionPolicy: AlwaysAllow` so unhealthy Pods do not block drains (`disruptions.md:138-141`; `configure-pdb.md:240-262`).

## 2. Zone spreading

- **topologyKey [G]:** nodes with the same value for this label form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`).
- **maxSkew with DoNotSchedule [G]:** maxSkew is the largest allowed difference from the global minimum (lines 82-91). DoNotSchedule is the default and leaves a Pod unscheduled if placing it would break the constraint (lines 124-126).
- **ScheduleAnyway [G]:** the Pod is still scheduled, with skew only used as a preference (lines 92-93, 126).
- **Recommendation [C]:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, `whenUnsatisfiable: DoNotSchedule`. Add `matchLabelKeys: [pod-template-hash]` so each revision is spread on its own during rollouts (lines 134-148).

**When a zone fails:**
- **[G]** The node controller evicts Pods from a fully failed zone at the normal rate. It reduces or stops evictions when a zone is only partly unhealthy or the cluster is small (`concepts/architecture/nodes.md:236-261`).
- **[G]** `nodeTaintsPolicy` defaults to Ignore (`topology-spread-constraints.md:179-185`). A failed zone whose nodes still exist can therefore stay an eligible domain with a low count. Under DoNotSchedule, that can leave replacement Pods Pending.
- **[G]** Zones with no nodes are not known to the scheduler (lines 613-618).
- **[G]** Spread is not rebalanced after Pods are removed (lines 605-611).
- **[N]** The docs do not establish whether 4 surviving replicas can carry the full load. Either accept temporary Pending replicas, or use ScheduleAnyway and accept imbalance.

## 3. Probes for slow startup

- **startupProbe [C]:** size `failureThreshold × periodSeconds` to cover worst-case startup (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-346`). Liveness and readiness checks do not start until it succeeds (lines 31-35, 396-400; `concepts/workloads/pods/pod-lifecycle.md:492-497`).
- **When traffic stops [G]:** when the readiness probe fails, the Pod is marked unready and removed from Service endpoints, but the container is not restarted (`probes.md:23-29, 418-422`; `pod-lifecycle.md:485-490`). Readiness runs for the whole container lifecycle (`probes.md:362-364`).
- **When a container restarts [G]:** when a liveness or startup probe fails `failureThreshold` times in a row (`probes.md:413-417`; `pod-lifecycle.md:479-483`).
- **Use a cheap liveness check [C]:** readiness and liveness are independent of each other (`probes.md:366-368`). A liveness check that depends on the database could restart every replica during a database outage. The docs do not give that example; it is a design inference.

## 4. Termination

**Order of events [G]:**
1. The grace-period clock starts **before** preStop runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1008`).
2. preStop runs. If it is still running when the grace period ends, it gets a one-time 2-second extension (`pod-lifecycle.md:591-600`).
3. TERM (or the image's STOPSIGNAL) is sent (lines 572, 603-610).
4. When the grace period ends, SIGKILL is sent (lines 573, 636-639).

**Endpoints [G]:** at the same time, the control plane evaluates removing the Pod from EndpointSlices. Terminating endpoints stay listed with `ready=false`. The `serving` condition shows actual readiness during termination (`pod-lifecycle.md:612-632`; `concepts/services-networking/endpoint-slices.md:89-115`).

**Is 30 seconds enough?** **[N]** Nothing guarantees that requests finish in 30 seconds; 30 seconds is just the default (`pod-lifecycle.md:594`). Set `terminationGracePeriodSeconds` above preStop time plus the longest request time.

## 5. Resources

- **CPU limit [G]:** enforced by throttling. CPU overuse never kills a container (`concepts/configuration/manage-resources-containers.md:43-46, 275-276`).
- **Memory limit [G]:** enforced reactively by OOM kills (lines 48-53, 262-266). Using more memory than requested under node memory pressure risks eviction (lines 272-273).
- **CPU request [G]:** acts as a weighting when CPU is contended (lines 254-256).
- **HPA dependency [G]:** utilization is measured as a percentage of the request. If any container lacks a CPU request, utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:90-101`).
- **Recommendation [C]:** set CPU requests on **every** container, including sidecars. Set memory limits based on measured usage. **[N]** The docs do not establish a right CPU limit for long requests; load-test for throttling.

## 6. HPA behavior

- **Missing metrics [G]:** Pods without metrics are set aside, then assumed to use 100% of target on scale-down and 0% on scale-up (`horizontal-pod-autoscale.md:160-161, 183-186`).
- **Not-yet-ready Pods [G]:** for CPU, these are set aside and assumed to use 0% when scaling up. The readiness window defaults to 30 seconds and the CPU initialization period to 5 minutes (lines 163-178, 188-191).
- **No action [G]:** if the recalculated ratio reverses direction or is within the 0.1 tolerance (lines 140-147, 193-197).
- **Downscale stabilization [G]:** the HPA uses the highest recommendation from a 5-minute window (300 seconds), so scale-down is gradual (lines 212-218, 480-481).
- **Why scaling differs from the raw ratio:** the status shows the raw average, but the adjusted ratio drives scaling (lines 199-202).
- **Slow startup matters [N]:** startup longer than the 5-minute initialization period affects scale-up timing. Validate this under load.

## 7. Least-privilege networking

- **CNI support [P]:** NetworkPolicy only works with a network plugin that enforces it (`concepts/services-networking/network-policies.md:14-16, 47-48`).
- **Isolation [G]:** Pods are non-isolated by default. Any policy that selects a Pod and lists a direction in `policyTypes` isolates it in that direction. Reply traffic is allowed (lines 52-73).
- **Additive [G]:** policies combine as a union, and order does not matter (lines 75-77).
- **Both ends [G]:** the source's egress and the destination's ingress must both allow a connection (lines 79-81).

**Plan [C]:**
- Default-deny ingress and egress in the namespace (examples at lines 219-259).
- Allow ingress to the API from its clients and ingress controller.
- Allow egress to the database, and matching ingress on the database side.
- Allow egress to DNS. The docs recommend a DNS exception with deny-by-default (`concepts/security/multi-tenancy.md:217-220`).

**Caveats [G/N]:** a Pod created before the plugin applies a policy may start unprotected, and nothing in the API shows when a policy is in effect (`network-policies.md:362-384`). Test connectivity in practice.

## 8. Secrets

**Base64 is not protection [G].** Base64 "is obscured but not secret" (`concepts/configuration/secret.md:306`). Secrets are stored unencrypted in etcd by default (lines 36-37), so committing them to Git exposes them.

**Required [P/C]:**
- **Encryption at rest:** enabled only when the first provider is not `identity`; `identity` gives no confidentiality (`tasks/administer-cluster/encrypt-data.md:60-72`). Existing Secrets must be rewritten to be encrypted (lines 525-527, 596-604).
- **Least-privilege RBAC:** `list` and `watch` reveal Secret contents just like `get` (`concepts/security/rbac-good-practices.md:93-98`).
- **Pod-creation rights also matter:** anyone who can create Pods, or Deployments, in a namespace can read every Secret there and use any ServiceAccount's permissions (`secret.md:38-41`; `rbac-good-practices.md:100-108`).
- **Remove plaintext from Git:** consider external secret stores (`secret.md:43-47`). How to purge Git history is **[N]**.

## 9. Storage reclaim

- **[G]** Dynamically provisioned PVs get the class's `reclaimPolicy` when they are created. The default is Delete (`concepts/storage/storage-classes.md:34-36, 128-132`).
- **Existing PVs:** changing the class afterwards does not change existing PVs. Existing PVs must be edited or patched individually (`concepts/storage/persistent-volumes.md:207-212`). Whether a StorageClass can be updated in place is **[N]** in this corpus.
- **Retain [G]:** deleting the PVC leaves the PV "Released" with its data; cleanup is manual (lines 185-199).
- **Delete [G]:** deleting the PVC removes both the PV and the backing storage asset (lines 201-206).
- **StatefulSets [G]:** deleting or scaling down a StatefulSet does not delete PVCs by default (`concepts/workloads/controllers/statefulset.md:52-54`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default Retain) needs the `StatefulSetAutoDeletePVC` feature gate. It applies only to StatefulSet deletion or scale-down, not node failure (lines 391-423).
- **Recommendation [C]:** use Retain for database data.

## 10. Prioritized checklist

1. **Secrets:** confirm encryption at rest, rewrite existing Secrets, remove them from Git, and tighten RBAC, including who can create Pods and workloads.
2. **Storage:** set database PVs to Retain and patch the existing ones.
3. **Rollout:** `maxUnavailable: 0`, `maxSurge: 1`, `minReadySeconds`, a progress deadline. Align the PDB with HPA `minReplicas`, and set AlwaysAllow eviction.
4. **Probes:** add a startupProbe sized to measured worst-case startup, plus readiness and liveness probes.
5. **Termination:** add preStop and a grace period longer than the longest request.
6. **Resources/HPA:** CPU requests on all containers; check HPA status during scaling.
7. **Zone spread:** DoNotSchedule with `matchLabelKeys`, then run a zone-loss drill.
8. **Networking:** confirm the CNI enforces NetworkPolicy, then default-deny with DNS and database allows, and test both ends.

**Limits that still need validation:**
- (a) Whether the longest request finishes within preStop plus the grace period.
- (b) Whether 4 replicas can carry full load after losing a zone, and whether replacement Pods get scheduled.
- (c) Whether the CNI actually enforces NetworkPolicy, and how quickly.
- (d) Throttling under the chosen CPU limits, and HPA reaction time given slow startup.
- (e) Whether the database survives connection churn during rollouts.
- (f) Whether the provisioner's Delete really removes the storage asset, and backup and restore.