I have the evidence for all ten questions; the memo follows.

# Decision memo: six-replica API on Kubernetes v1.32

**Verdict:** Don't approve the design as proposed. Four parts conflict with what the docs say: the PDB with the rollout, default-allow networking, base64 Secrets in Git, and storage that defaults to `Delete`. The 30 s grace period is also not shown to be enough. All paths are relative to `docs/`.

Labels: **[G]** documented guarantee or behaviour, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs.

## 1. PDB `minAvailable: 5`

- **Node failure:** not protected. **[G]** Involuntary disruptions "cannot be prevented by PDBs", but they count against the budget (`concepts/workloads/pods/disruptions.md:130-131`). A budget "does not truly guarantee" its minimum. A node can fail while the app is already at the minimum (`tasks/run-application/configure-pdb.md:148-155`). With 2 replicas per zone, losing a zone leaves 4.
- **Node drain:** protected, but only through the Eviction API. **[G]** `kubectl drain` evicts and retries rejected requests (`disruptions.md:107-116`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:62-65`). Only Ready Pods count as healthy (`configure-pdb.md:236-239`).
  - With 6 replicas, 5 required means only one eviction at a time.
  - If HPA scales down to 5, every drain blocks (`configure-pdb.md:157-161`).
- **Rolling update:** not limited by the PDB. **[G]** Workload rollouts are not limited by PDBs, although their unavailable Pods count against the budget (`disruptions.md:133-136`). `maxUnavailable: 2` lets the Deployment drop to 4 available Pods (`concepts/workloads/controllers/deployment.md:1191-1199`). During that time, drains are blocked.
- **Recommendation [C]:**
  - Rollout: `maxSurge: 1`, `maxUnavailable: 0` (both allowed, since only one of them may be 0: `deployment.md:1194,1205`).
  - Set `minReadySeconds`, and a `progressDeadlineSeconds` larger than it (`deployment.md:1314-1328`).
  - Set HPA `minReplicas` to at least 7, or express the PDB relative to desired replicas.
  - Consider `unhealthyPodEvictionPolicy: AlwaysAllow` so crash-looping Pods don't block drains (`disruptions.md:138-141`; `configure-pdb.md:254-274`).

## 2. Zone spreading

- **[G]** `topologyKey` is a node label. Nodes with the same value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`).
- **[G]** With `DoNotSchedule` (the default), `maxSkew` is the largest allowed difference from the global minimum, and Pods that would break it are not scheduled. `ScheduleAnyway` only prefers placements that reduce skew (`:82-93,124-126`).
- **[C]** Recommended: `topology.kubernetes.io/zone`, `maxSkew: 1`, `DoNotSchedule`, giving 2/2/2. Add a softer per-host constraint as well (the pattern at `:541-546`).
- **Zone outage:**
  - **[G]** Domains are discovered only from existing nodes (`:614-619`).
  - **[G]** Nothing keeps the constraint satisfied after Pods are removed (`:607-611`).
  - **Inference:** if the failed zone still counts as eligible with 0 Pods, replacement Pods under `DoNotSchedule` stay Pending. The docs show the same Pending behaviour and the fixes at `:292-300,345-350`.
  - **[N]** The docs don't establish how quickly the failed zone stops counting. Recovery capacity therefore needs a test.

## 3. Probes for slow startup

- **[G]** While a startup probe is defined, all other probes are disabled until it succeeds (`concepts/workloads/pods/pod-lifecycle.md:492-497`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:398-402`).
- **Startup probe [C]:** size `failureThreshold × periodSeconds` to the worst-case startup time. The example gives 30 × 10 = 300 s, after which the container is killed (`…probes.md:311-347`).
- **Readiness probe:** **[G]** a failure removes the Pod from Service endpoints without restarting it, and the probe runs for the whole lifecycle (`pod-lifecycle.md:485-490`; `…probes.md:360-362,419-422`). Readiness may also check backends such as the database (`pod-lifecycle.md:524-528`).
- **Liveness probe:** **[G]** after `failureThreshold` consecutive failures, the container is restarted (`…probes.md:412-418`). **[C]** Keep it a cheap self-check that doesn't depend on the database, so a database outage doesn't restart every replica.

## 4. Termination

- **[G]** Order of events (`pod-lifecycle.md:581-644`):
  1. The Pod is marked Terminating and the grace-period clock starts.
  2. `preStop` runs, inside the same grace period.
  3. SIGTERM is sent. Containers receive it in arbitrary order.
  4. When the grace period expires, SIGKILL.
- **[G]** If `preStop` overruns, the kubelet allows only a one-off 2 s extension (`:596-600`).
- **[G]** Endpoint removal is evaluated at the same time as shutdown starts. Terminating endpoints stay in the EndpointSlice with `ready=false`, and `serving` shows whether the Pod can still handle traffic (`:612-632`).
- **Is 30 s enough? No guarantee.** 30 s is only the default (`:594`), and SIGKILL follows when it expires. **[C]** Set `terminationGracePeriodSeconds` to at least preStop time plus the longest request time. **[N]** Request durations and load-balancer drain lag are not in the docs; measure them.

## 5. Resources

- **[G]** CPU limits are enforced by throttling. Memory limits are enforced by OOM kill, reactively, under memory pressure (`concepts/configuration/manage-resources-containers.md:43-53`).
- **[G]** If only a limit is set and no default applies, the limit is copied into the request (`:63-67`).
- **[G]** HPA utilization is a percentage of the request. If any container lacks the request, CPU utilization is undefined and HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **[C]** Set CPU and memory requests on every container, and a memory limit. **[N]** Whether to set a CPU limit (throttling slows long requests) needs load testing.

## 6. HPA behaviour

- **[G]** Basic formula: `ceil(current × ratio)`, with a 0.1 tolerance (`horizontal-pod-autoscale.md:131-147`).
- **[G]** Pods being deleted and failed Pods are ignored. Pods with missing metrics or not yet ready are set aside (`:153-178`).
- **[G]** Not-yet-ready windows: initial readiness delay 30 s, CPU initialization period 5 min.
- **[G]** Then the ratio is recomputed conservatively (`:183-202`):
  - missing metrics count as 100% of target on scale-down and 0% on scale-up;
  - not-yet-ready Pods count as 0% on scale-up;
  - if the direction reverses or falls within tolerance, nothing happens.
- **[G]** Downscale takes the highest recommendation within 5 min, which can be changed with `stabilizationWindowSeconds`. Scale-up has no window (`:213-218,480-486`).
- **Consequence:** slow-starting Pods damp scale-up. Actual scaling therefore differs from the raw ratio.

## 7. Network policy

- **[P]** Policies need a network plugin that enforces them. Without one, they have no effect (`concepts/services-networking/network-policies.md:45-49`).
- **[G]** Pods are non-isolated by default. A Pod becomes isolated in a direction once any policy selects it with that direction in `policyTypes`. Allow-lists add together, and reply traffic is allowed implicitly (`:59-77`).
- **[G]** A connection needs source egress and destination ingress to both allow it (`:79-81`).
- **[C]** Use namespace default-deny for both directions (`:219-260`), then allow:
  - ingress from the ingress/LB tier to the API port;
  - API egress to the database port;
  - database ingress from the API;
  - DNS egress.
- **[G]** Node traffic is always allowed (`:35-36,70-71`). Enforcement may lag behind policy creation (`:362-380`).
- **[N]** This file gives no DNS selector or port example. Confirm the cluster DNS labels and ports locally.

## 8. Secrets

- **base64 is not protection.** **[G]** The docs call base64 "obscured but not secret" (`concepts/configuration/secret.md:306`). Secrets are stored unencrypted in etcd by default (`secret.md:36-37`; `tasks/administer-cluster/encrypt-data.md:55-56`).
- **[G]** Encryption at rest exists only when the first provider in the config is not `identity` (`encrypt-data.md:58-72`).
- **[G]** Anyone who may create Pods, including through a Deployment, can read every Secret in that namespace (`secret.md:38-40`; `concepts/security/rbac-good-practices.md:100-108`).
- **[C]** Remove plaintext Secrets from Git; the docs suggest external secret stores as an option (`secret.md:42-48`). Restrict `create` on workloads and on Secrets with least-privilege RBAC. Use a dedicated namespace (`secret.md:667-674`). Enforce the Baseline or Restricted Pod Security Standard (`rbac-good-practices.md:110-115`).

## 9. Storage

- **[G]** Dynamically provisioned PVs take the class's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`).
- **[G]** To change an existing PV, edit or patch the PV itself (`concepts/storage/persistent-volumes.md:206-210`).
- **Inference:** changing the StorageClass affects only PVs created afterwards. **[N]** The docs don't spell out what happens to existing PVs.
- **`Retain`** **[G]:** after the PVC is deleted, the PV is Released, the data stays, and cleanup is manual (`persistent-volumes.md:185-199`).
- **`Delete`** **[G]:** deleting the PVC also deletes the backing storage asset (`:201-205`).
- **PVC deletion vs StatefulSet changes** **[G]:** deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`) can delete PVCs, and needs a feature gate (`:389-415`). Deleting a PVC triggers the PV's reclaim policy.
- **[C]** Use `Retain` for the database.

## 10. Prioritized checklist

1. Confirm the CNI enforces NetworkPolicy. Apply default-deny, then the allow rules. Test DNS, LB→API, and API→database.
2. Turn on encryption at rest, remove Secrets from Git, and tighten RBAC and Pod Security.
3. Patch database PVs to `Retain` and set the class to `Retain`. Do a restore drill.
4. Add CPU and memory requests and a memory limit. Set HPA `minReplicas` ≥ 7 and review the stabilization window.
5. Add startup, readiness and liveness probes sized to measured startup time.
6. Use the rollout `maxSurge: 1` / `maxUnavailable: 0` with `minReadySeconds`. Keep PDB `minAvailable: 5` only together with replicas ≥ 7, and consider `AlwaysAllow`.
7. Add the zone spread constraint (`maxSkew: 1`, `DoNotSchedule`) plus a per-host constraint.
8. Size `preStop` and the grace period. Verify that terminating endpoints stop getting new traffic.
9. Run drills: a drain during a rollout, a zone outage, and a HPA load ramp.

**Limits that still need validation, because these docs don't guarantee them:**

- Real worst-case startup time and request duration, so the probe thresholds and grace period are big enough.
- Spare capacity in the surviving zones, and how fast the failed zone stops counting for spreading. The PDB doesn't cover involuntary loss.
- CNI enforcement timing, plus DNS and database reachability under default-deny.
- Whether the database copes with 7+ replicas reconnecting at once and with SIGKILL mid-transaction.
- Whether the storage backend supports `Delete`/`Retain`, and whether the StatefulSet PVC retention feature gate is enabled.

I can also publish this memo as a shareable page if that helps.