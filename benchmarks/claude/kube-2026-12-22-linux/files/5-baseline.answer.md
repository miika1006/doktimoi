I've written the memo below. Everything in it comes from the supplied docs, and each point cites its file and line range under `docs/`.

---

# Decision memo: production API Deployment review (Kubernetes v1.32 docs)

**Verdict:** Do not approve the design as proposed. Three parts conflict with what the docs say:
- **Rollout setting:** `maxUnavailable: 2` doesn't fit the five-replica goal.
- **Secrets:** base64 values in Git are not protection.
- **Networking:** default-allow is the opposite of least privilege.

Four other parts need explicit configuration or validation: the 30 s grace period, CPU-based HPA, zone spreading and the storage reclaim policy.

Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs.

## 1. PDB `minAvailable: 5`

- **Node failure:** not protected. Involuntary disruptions "cannot be prevented by PDBs" but "do count against the budget" (`concepts/workloads/pods/disruptions.md:130-131`). The PDB task page says a budget "does not truly guarantee" the minimum, because a node can fail while you are already at the minimum (`tasks/run-application/configure-pdb.md:148-155`). **[G, negative]**
- **Node drain:** protected only if the tool uses the Eviction API. `kubectl drain` evicts and retries rejected requests (`disruptions.md:107-116`). With 6 intended replicas and 5 required, only one eviction is allowed at a time (`disruptions.md:118-121`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:62-65`). "Healthy" means `Ready=True` (`configure-pdb.md:236-240`). Under the default `IfHealthyBudget` policy, an application that is already below budget can block a drain (`configure-pdb.md:248-264`). The docs recommend `AlwaysAllow` (`disruptions.md:138-141`). **[C]**
- **Rolling update:** not limited at all. Rollouts count against the budget, but Deployments "are not limited by PDBs" during updates (`disruptions.md:133-136`). `maxUnavailable: 2` allows 4 available Pods out of 6 (`concepts/workloads/controllers/deployment.md:1191-1199`).

**Recommendation:**
- Set `maxUnavailable: 0` and `maxSurge: 1`. A zero value is allowed when `maxSurge` is non-zero (`deployment.md:1194, 1203-1206`).
- Add `minReadySeconds` so a new Pod must stay ready before it counts as available (`deployment.md:1323-1328`).
- Set `progressDeadlineSeconds` above the slow startup time (`deployment.md:1314-1321`).
- The PDB's intended count comes from the workload's `.spec.replicas` (`disruptions.md:126-128`). When HPA changes replicas, a fixed 5 allows more or fewer evictions. Pick the PDB form on purpose. Note that `minAvailable` percentages round differently from `maxUnavailable` (`configure-pdb.md:85-102`).

## 2. Zone spreading

- **`topologyKey`** names a node label. Nodes with the same value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`). Use `topology.kubernetes.io/zone` (`:527-528`). **[P]** Nodes must actually carry that label (`:196-208`), and nodes without the key are skipped (`:480-483`).
- **`maxSkew`** is the allowed gap between a domain and the global minimum when `DoNotSchedule` is set. With `ScheduleAnyway` it only sets a scheduling preference (`:82-93`).
- **`DoNotSchedule`** is the default and refuses to place the Pod. **`ScheduleAnyway`** places it anyway, favouring lower skew (`:124-126`).
- **`minDomains`** works only with `DoNotSchedule` (`:95-115`).
- **`matchLabelKeys`** can keep old and new revisions separate during a rollout (`:134-142`).

**Recommendation:** `maxSkew: 1` on zone, plus a hostname constraint (`:152-154`).
- Use `DoNotSchedule` for zones only if leaving Pods Pending is acceptable. Otherwise use `ScheduleAnyway`.
- The fixes for unsatisfiable constraints are documented at `:345-350` and `:422-423`.

**When a zone is unavailable:**
- The scheduler learns about domains only from existing nodes. A zone with no nodes "won't be considered" (`:614-619`).
- Spreading is not maintained when Pods are removed (`:607-608`).
- **[N]** The docs don't establish exactly how replacement Pods behave during a partial zone outage. Test it.

## 3. Probes for slow startup

- **startupProbe:** Set `failureThreshold × periodSeconds` to cover the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-318`). In the docs' example that is 30 × 10 = 300 s. If it never succeeds, the container is killed and handled by `restartPolicy` (`:342-347`).
- **When the other probes begin:** Liveness and readiness probes don't start until the startup probe succeeds (`:31-35`). Their `initialDelaySeconds` also starts counting only after that (`:398-402`).
- **When traffic stops:** A failed readiness probe sets `Ready=false` without restarting the container (`:419-422`). The Pod is then removed from Service load balancers (`:23-29`). Readiness probes run for the whole lifecycle (`:360-362`).
- **When a container restarts:** After `failureThreshold` consecutive liveness or startup failures (`:412-418`).
- **Liveness design:** Use a cheap endpoint with a higher `failureThreshold` than readiness (`:19-21`). Bad liveness probes can cause cascading failures (`:37-48`). Don't make liveness depend on the database. **[C]**

## 4. Termination and the 30 s grace period

The sequence (`concepts/workloads/pods/pod-lifecycle.md:579-645`):

1. Deletion records the grace period, and the Pod shows as Terminating (`:584-589`).
2. `preStop` runs, and its time comes out of the grace period. If it is still running at the deadline, there is a single 2 s extension (`:591-601`).
3. Then SIGTERM is sent, or the image's `STOPSIGNAL` if it has one (`:572, 603-610`).
4. **Service endpoints:** at the same time, the control plane evaluates removing the Pod from endpoints. Terminating endpoints get `ready=false` and are not used for regular traffic. A `serving` condition supports connection draining (`:612-632`).
5. When the grace period expires, SIGKILL is sent (`:637-639`, `:573-577`).

**Is 30 s guaranteed to finish requests?** No. 30 s is only the default (`:594`), and the docs say to raise it if `preStop` needs longer (`:599-601`). **[N]** Whether long requests finish depends on the application. Measure the p99 request time plus drain time, and set the grace period above it.

## 5. Resources

- **CPU limit:** Enforced by throttling, as a hard ceiling (`concepts/configuration/manage-resources-containers.md:43-46, 252-254`).
- **Memory limit:** Enforced reactively by OOM kill, after which the container may restart (`:48-53, 261-265`).
- **CPU request:** Acts as a weighting when CPU is contended (`:255-257`). The scheduler places Pods by the sum of requests (`:232-241`).
- **HPA without CPU requests:** HPA utilization is a percentage of the request. If any container in the Pod lacks a request, utilization is undefined and HPA "will not take any action" (`tasks/run-application/horizontal-pod-autoscale.md:91-102`).
- **[C]** Set CPU and memory requests on every container, including sidecars. CPU limits will slow startup through throttling, so test them.

## 6. HPA behaviour

- **Formula:** `ceil(current × ratio)`, with a 0.1 tolerance (`horizontal-pod-autoscale.md:131-147`).
- **Excluded Pods:** Pods being deleted are ignored and failed Pods are discarded (`:153-158`).
- **Missing metrics:** These Pods are set aside, then assumed to be at 100% of target when scaling down and 0% when scaling up (`:160-161, 183-186`).
- **Not-yet-ready Pods:** On CPU, unready Pods are set aside and assumed to be at 0% when scaling up. The timing flags default to 30 s (initial readiness delay) and 5 min (CPU initialization period) (`:163-191`).
- **Why results differ from the raw ratio:** If the adjusted ratio reverses direction or falls within tolerance, nothing happens. The status still reports the unadjusted average (`:193-202`).
- **Downscale stabilization:** The controller takes the highest recommendation within a 5-minute window, so scale-downs are gradual (`:213-218`, `:480-486`).
- **Prerequisite [P]:** Metrics Server must be deployed separately (`:113-118`).
- Slow startup and a startupProbe slow down scale-up in practice.

## 7. Least-privilege networking

- **Prerequisite [P]:** You need a network plugin that enforces NetworkPolicy. Without one, policies "will have no effect" (`concepts/services-networking/network-policies.md:16, 45-49`).
- **Isolation:** Pods are unrestricted in both directions until a policy selects them for Ingress or Egress (`:51-73`).
- **Additive policies:** Policies are combined as a union, so evaluation order doesn't matter (`:75-77`).
- **Both ends:** A connection needs both the source's egress and the destination's ingress to allow it (`:79-81`).
- **Exceptions:** Traffic from the node, and traffic to the Pod itself, are always allowed (`:33-36`). Default-deny examples are at `:219-259`.

**Plan:**
- Default-deny ingress and egress.
- Allow ingress from the client namespaces and Pods only.
- Allow egress to the database port.
- Allow egress to cluster DNS.

**[N]** This page doesn't cover DNS. Allowing DNS is an inference from egress isolation (`:59-65`), so test it.

## 8. Secrets

- **Base64 is not protection.** Base64 "is obscured but not secret" (`concepts/configuration/secret.md:306`).
- **Unencrypted by default:** Secrets are stored unencrypted in etcd (`:35-37`).
- **Encryption at rest:** The default `identity` provider gives no confidentiality (`tasks/administer-cluster/encrypt-data.md:64-66, 234-235`). After enabling a real provider, rewrite existing Secrets (`:596-603`).
- **RBAC:** `list` and `watch` reveal Secret contents just as `get` does (`concepts/security/rbac-good-practices.md:93-98`).
- **Why Pod creation matters:** Anyone who can create Pods, or a Deployment, can read every Secret in that namespace (`secret.md:38-40`). They also get the API rights of any ServiceAccount there (`rbac-good-practices.md:100-108`).
- **Other steps:** Restrict Secrets to specific containers and consider external stores (`secret.md:42-48`). Isolate by namespace, and watch for `privileged` containers (`secret.md:667-674`).
- **[C]** Remove the plaintext-equivalent values from Git.

## 9. Storage reclaim policy

- Dynamically provisioned PVs take the StorageClass `reclaimPolicy` when they are created. The default is `Delete` (`concepts/storage/storage-classes.md:128-131`; `persistent-volumes.md:205-210`).
- The docs say existing PVs "must be edited or patched after creation" (`persistent-volumes.md:207-210`).
- **[N]** No supplied page says outright that changing a StorageClass leaves existing PVs alone. That is inferred from the policy being applied at creation. The "change PV reclaim policy" task page isn't in this corpus.

**Retain vs. Delete:**
- **Retain:** after the PVC is deleted, the PV is Released and the data stays. Cleanup is manual (`persistent-volumes.md:185-199`).
- **Delete:** both the PV and the external storage asset are removed (`:201-205`).

**PVC deletion vs. StatefulSet deletion or scaling:**
- Deleting a PVC triggers the reclaim policy (`:180-183`).
- Deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`).
- `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`) controls this. It needs a feature gate and defaults to `Retain` (`:391-415`). It doesn't apply when a Pod is replaced after node failure (`:416-420`).
- **[C]** Use `Retain` for database volumes, and patch existing PVs.

## 10. Prioritized checklist

1. **Secrets:** Remove from Git, rotate them, enable a non-identity encryption provider and rewrite existing Secrets. Audit RBAC for `get`/`list`/`watch` on Secrets and for Pod-creating verbs (Q8).
2. **Networking:** Confirm the network plugin enforces NetworkPolicy, then apply default-deny plus allow rules for clients, the database and DNS (Q7).
3. **Storage:** Patch database PVs to `Retain` and set the StorageClass explicitly (Q9).
4. **Resources:** Set requests on every container and decide on CPU limits (Q5).
5. **Probes:** Add a startupProbe sized to worst-case startup, plus readiness and conservative liveness probes (Q3).
6. **Rollout:** Use `maxUnavailable: 0`, `maxSurge: 1`, `minReadySeconds`, and `progressDeadlineSeconds` above startup time (Q1).
7. **PDB:** Set `unhealthyPodEvictionPolicy: AlwaysAllow` and review how the PDB behaves at HPA's min and max replicas (Q1, Q6).
8. **Spreading:** Add zone and hostname constraints and confirm the node labels exist (Q2).
9. **Termination:** Add a `preStop` drain and raise the grace period above measured request time (Q4).
10. **Validation drills:** Drain a node, kill a node, roll out during load, simulate a zone loss, and test HPA scale-up and scale-down.

**Limits these documents do not guarantee (need application or cluster validation):**
- That long requests finish within any grace period (`pod-lifecycle.md:599-601`).
- Availability during node or zone failure, since PDBs don't cover it (`configure-pdb.md:148-155`).
- Whether the network plugin actually enforces policy, and how DNS egress behaves (`network-policies.md:45-49`).
- That spreading stays balanced after scale-down or when a zone is missing (`topology-spread-constraints.md:605-619`).
- How fast HPA reacts with slow-starting Pods, and whether Metrics Server is available (`horizontal-pod-autoscale.md:113-118, 163-191`).
- Database consistency on failover. No supplied page addresses this application-level behaviour. **[N]**