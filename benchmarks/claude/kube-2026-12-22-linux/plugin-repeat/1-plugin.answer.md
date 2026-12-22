# Decision memo: six-replica API on Kubernetes v1.32

**Verdict:** Do not approve the design as proposed. Three problems need fixing first:

- **PDB and rollout:** `minAvailable: 5` combined with `maxUnavailable: 2` is not a five-replica guarantee.
- **Secrets:** base64 Secrets in Git are not protection.
- **Storage:** dynamic storage defaults to `Delete`, and changing it later is risky.

Each answer below is labeled **Guarantee** (the docs say it happens), **Config** (a choice the team makes), **Prereq** (something that must already exist) or **Not established** (the docs don't say). "Inference" means my own reasoning, not a quote from the docs.

---

**1. Does the PDB guarantee five available replicas?**

No, in all three cases.

- **Node failure.** **Guarantee:** a PDB "does not truly guarantee" the minimum. A node failure can push the app below it, and the budget "can only protect against voluntary evictions" (`tasks/run-application/configure-pdb.md:148-156`). A failed node is an involuntary disruption (`concepts/workloads/pods/disruptions.md:26-34`). PDBs can't prevent these, but they "do count against the budget" (`disruptions.md:130-131`).
- **Node drain.** **Guarantee:** `kubectl drain` goes through the Eviction API. The API rejects evictions that would break the budget, and drain keeps retrying until it succeeds or times out (`disruptions.md:107-116`; `reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:72`). With six replicas and `minAvailable: 5`, only one Pod can be evicted at a time (same logic as `disruptions.md:117-122`). Two caveats:
  - Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:62-65`).
  - By default, drain waits for Pods to become healthy, and the docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:138-141`).
- **Rolling update.** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With `maxUnavailable: 2`, the Deployment may drop to 4 available Pods, because `maxUnavailable` sets how many Pods may be unavailable during the update (`concepts/workloads/controllers/deployment.md:1190-1200`).
- **Recommendation (Config):** set `maxUnavailable: 0` and `maxSurge: 1` (or 2). Both can't be 0 together (`deployment.md:1194`, `1205-1206`). This keeps the rollout itself from going below six. A node failure in the middle of a rollout can still drop availability.

**2. How should replicas be spread across zones?**

- **Config:** use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`.
  - `topologyKey` groups nodes that share the same label value into one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:118-123`).
  - With `DoNotSchedule`, `maxSkew` is the largest allowed difference between a zone's Pod count and the global minimum (`topology-spread-constraints.md:82-91`). A 2/2/1 layout forces the next Pod into zone 3 (`reference/kubernetes-api/workload-resources/pod-v1.md:222`).
- **DoNotSchedule vs ScheduleAnyway:**
  - `DoNotSchedule` (the default) refuses to place a Pod that would break the constraint.
  - `ScheduleAnyway` places it anyway and only prefers zones that reduce skew (`topology-spread-constraints.md:124-126`). That preference is weighed against other scheduling priorities (`topology-spread-constraints.md:350-354`).
- **When a zone is unavailable:**
  - `minDomains` only works with `DoNotSchedule`. If there are fewer eligible domains than `minDomains`, the global minimum is treated as 0 (`topology-spread-constraints.md:107-116`).
  - **Inference:** with `DoNotSchedule`, losing a zone can leave replacement Pods Pending once the skew limit is reached. `ScheduleAnyway` keeps capacity but gives up even spreading.
  - **Not established:** the docs don't say whether a dead zone's domain still counts as "eligible." Test this.

**3. Which probes fit slow startup?**

- **Guarantee:** while a `startupProbe` is defined, all other probes are disabled until it succeeds. If it fails, the container is killed and handled by its restart policy (`concepts/workloads/pods/pod-lifecycle.md:494-498`).
- **When traffic stops:** a failing readiness probe removes the Pod's IP from the Service endpoints. Readiness starts as `Failure` (`pod-lifecycle.md:485-490`), and readiness runs for the container's whole life (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:360-368`).
- **When a container restarts:** a failing liveness probe kills the container (`pod-lifecycle.md:479-483`).
- **Config:** a startup probe with `failureThreshold × periodSeconds` longer than the worst-case startup time. The docs' example gives 300 s (`…startup-probes.md:322-340`). Readiness and liveness don't depend on each other (`…startup-probes.md:365-368`). Give liveness a higher `failureThreshold` than readiness, so the Pod is taken out of traffic before it is killed (`…startup-probes.md:19-21`).

**4. Termination order, and is 30 seconds enough?**

- **Guarantee — the sequence:**
  1. The Pod is marked Terminating.
  2. `preStop` runs. The grace-period countdown starts **before** `preStop` runs (`pod-v1.md:1701`).
  3. If `preStop` is still running when the grace period ends, the kubelet adds a single 2-second extension (`pod-lifecycle.md:591-600`).
  4. Containers then receive TERM, in no guaranteed order (`pod-lifecycle.md:602-610`).
  5. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:638-642`).
- **Endpoints:** at the same time, terminating endpoints get `ready=false`, so load balancers stop sending regular traffic. They stay in EndpointSlices with a `serving` condition so connections can drain (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:102-117`).
- **Is 30 s enough?** The default is 30 s (`pod-lifecycle.md:594`), and nothing guarantees requests finish in that time. If `preStop` needs longer, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:597-600`). Set it above preStop time plus your longest request.

**5. CPU and memory requests and limits**

- **Guarantee:**
  - A CPU limit is a hard limit enforced by **throttling**.
  - A memory limit is enforced reactively by **OOM kill**, and only under memory pressure (`concepts/configuration/manage-resources-containers.md:43-54`).
- **Effect on HPA:** utilization is a percentage of requested CPU (`reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v1.md:92`). If any container lacks a CPU request, the Pod's utilization is undefined and the HPA "will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:99-102`).
- **Config:** set CPU requests on every container (`horizontal-pod-autoscale.md:257-260`).

**6. How the HPA handles missing metrics and not-yet-ready Pods**

- **Raw formula:** `desired = ceil(current × ratio)`. No action is taken if the ratio is within 0.1 of target (`horizontal-pod-autoscale.md:131-149`).
- **Pods set aside:** terminating Pods are ignored. Pods with missing metrics, and Pods not yet ready on CPU, are set aside (`horizontal-pod-autoscale.md:154-165`).
- **Missing metrics:** assumed to be 100% of target when scaling down and 0% when scaling up.
- **Not-yet-ready Pods:** assumed to be 0%, which dampens scale-up.
- **Recalculation:** if the adjusted ratio reverses direction or falls within tolerance, nothing happens (`horizontal-pod-autoscale.md:183-197`). The readiness-delay and CPU-initialization defaults are 30 s and 5 min (`horizontal-pod-autoscale.md:167-178`).
- **Default stabilization:** scale-down uses a 300 s window. Scale-up is immediate, capped at 4 Pods or 100% per 15 s (`horizontal-pod-autoscale.md:457-486`).
- **Inference:** slow startup plus these rules means scaling lags the raw ratio. Keep HPA `minReplicas` at 6 or more so the PDB math still holds.

**7. Replacing default-allow networking**

- **Isolation:** a Pod becomes isolated for a direction only when some policy selects it with that `policyType`. Rules then combine additively (`concepts/services-networking/network-policies.md:59-73`). Policies never conflict; their effect is the union (`network-policies.md:76-78`).
- **Both ends:** a connection needs egress allowed on the source **and** ingress allowed on the destination (`network-policies.md:79-81`).
- **Config:** start with default-deny for ingress and egress (`network-policies.md:256-262`). Then allow ingress from the ingress or load-balancer tier, and egress to the database on its port. The database side must also allow ingress from the API.
- **DNS:** **not established** — I found no DNS-allow example in these docs. The docs do list kube-dns on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:160-171`). **Inference:** a default-deny egress policy blocks name resolution unless you add explicit egress to DNS.
- **Prereq:** the CNI plugin must support NetworkPolicy. Otherwise policies "have no effect" (`network-policies.md:47-49`; `concepts/security/multi-tenancy.md:231-234`).
- **Caveat:** the order of `ipBlock` rules relative to NAT is undefined (`network-policies.md:192-199`).

**8. Is base64 enough for Secrets?**

No.

- **Guarantee:** by default, Secrets are stored **unencrypted** in etcd. Anyone with API or etcd access can read them. Anyone who can create a Pod, or even a Deployment, in the namespace can read any Secret there (`concepts/configuration/secret.md:35-40`).
- **Required steps from the docs:** encryption at rest, least-privilege RBAC, limiting which containers get Secrets, and considering an external secret store (`secret.md:42-50`).
- **Encryption at rest:** configured with an `EncryptionConfiguration`. The key file itself must be locked down (`tasks/administer-cluster/encrypt-data.md:415-446`). Encryption applies only to data written after it is enabled (`tasks/administer-cluster/kms-provider.md:341-344`). KMS v2 is preferred (`kms-provider.md:10-12`).
- **RBAC:** `list` and `watch` reveal Secret contents just like `get` (`concepts/security/rbac-good-practices.md:95-98`). Permission to create workloads implicitly grants access to the namespace's Secrets and ServiceAccounts (`rbac-good-practices.md:102-120`).
- **Not established:** how to protect Secrets in Git. Keep plaintext Secrets out of Git.

**9. Reclaim policy and storage lifecycle**

- **Retain vs Delete:**
  - Dynamically provisioned PVs inherit the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`).
  - `Delete` removes both the PV and the external storage asset.
  - `Retain` leaves a "Released" PV that an admin must reclaim manually (`concepts/storage/persistent-volumes.md:187-210`).
- **Changing the StorageClass:** the docs say that if the class wasn't configured correctly, "the PV must be edited or patched after it is created" (`persistent-volumes.md:206-210`). **Inference:** changing the StorageClass does not change existing PVs; patch each PV.
- **PVC deletion vs StatefulSet deletion:**
  - Deleting a PVC triggers the PV's reclaim policy (`persistent-volumes.md:187-210`).
  - Deleting or scaling down a StatefulSet does *not* delete its volumes (`concepts/workloads/controllers/statefulset.md:53-55`). By default, its PVCs are kept until deleted manually; `persistentVolumeClaimRetentionPolicy` can change that (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:132`).
- **Note:** the API here is a Deployment, so this matters only if the database runs in-cluster.

**10. Prioritized rollout and validation checklist**

1. Confirm the CNI supports NetworkPolicy. Apply default-deny, then the allow rules for the Service path, the database (both ends) and DNS. Test from real Pods (§7).
2. Enable KMS v2 encryption at rest, then rewrite existing Secrets. Remove Secrets from Git. Restrict `get`/`list`/`watch` on Secrets and the right to create workloads (§8).
3. Set `Retain` on the database StorageClass and patch existing PVs. Document the manual reclaim process (§9).
4. Set the rollout to `maxUnavailable: 0`, `maxSurge: 1`. Keep `minAvailable: 5` and add `AlwaysAllow` (§1).
5. Add zone spreading with `maxSkew: 1`, and decide between `DoNotSchedule` and `ScheduleAnyway` (§2).
6. Add startup, readiness and liveness probes. Raise the grace period above the longest request (§3–4).
7. Set CPU requests and a memory limit. Set HPA `minReplicas ≥ 6` (§5–6).

**Limits the docs do not guarantee (validate these yourself):**

- Actual worst-case startup and request duration, so the probe thresholds and grace period are right (§3–4).
- Behavior when a zone fails: capacity, Pending Pods, and whether the dead zone counts as eligible (§2).
- How quickly the load balancer or proxy reacts to `ready=false` and honors `serving`, since `ipBlock` and NAT behavior vary by CNI (§4, §7).
- How fast the HPA reacts given the startup time and metrics availability (§6).
- How the database behaves during failover. No document reviewed establishes this.