Searches are done; I have the evidence I need, so here is the memo.

# Decision memo: production design for a six-replica API on Kubernetes v1.32

**Verdict:** Do not approve the design as proposed. Five parts conflict with the documentation: the PDB and rollout settings, the reliance on the PDB to cover node and zone failure, the 30-second grace period, default-allow networking, and base64-only Secrets in Git. The storage plan is acceptable only if the reclaim policy is chosen on purpose.

Labels used below: **G** = documented guarantee, **C** = configuration choice, **P** = prerequisite, **N** = not established by these documents.

---

### 1. Does the PDB guarantee five available replicas?

No.

- **Node failure.** **G:** A PDB "does not truly guarantee" its number. It protects only against voluntary evictions (`tasks/run-application/configure-pdb.md:148-156`). Involuntary disruptions "cannot be prevented by PDBs", although they do count against the budget (`concepts/workloads/pods/disruptions.md:129-131`).
- **Node drain.** **G:** `kubectl drain` uses the Eviction API, which respects the PDB and retries rejected evictions (`disruptions.md:106-121`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time. A drain may stall if a replacement Pod cannot become ready. By default, the drain also waits for unhealthy Pods; the `AlwaysAllow` unhealthy-Pod eviction policy is recommended to avoid that (`disruptions.md:137-141`).
- **Rolling update.** **G:** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With `maxUnavailable: 2`, the rollout can drop to 4 available Pods. That is below the PDB's 5.

**Recommendation (C):** Use `maxSurge: 1, maxUnavailable: 0`. Both values cannot be 0 together, and maxSurge rounds up (`concepts/workloads/controllers/deployment.md:1189-1206`). For the PDB, prefer `maxUnavailable: 1`, because it follows replica-count changes such as HPA scaling (`configure-pdb.md:174-176`). Keep the PDB short of zero evictions: zero evictions makes drains never complete (`configure-pdb.md:158-162`).

**N:** Losing a whole zone removes about 2 of 6 Pods at once. The documents establish no protection against that.

### 2. Spreading replicas across zones

- **`maxSkew`** is required and must be greater than 0. With `DoNotSchedule`, it is the largest allowed difference from the global minimum. With `ScheduleAnyway`, it only gives priority to placements that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:80-93`).
- **`topologyKey`** is a node label key. Nodes with the same value form one domain, and the scheduler balances Pods across domains (`topology-spread-constraints.md:118-122`).
- **`DoNotSchedule`** is the default and does not schedule a Pod that would break the constraint. **`ScheduleAnyway`** schedules the Pod anyway and prefers lower skew (`topology-spread-constraints.md:124-126`). That preference is weighed together with other scoring (`:335-354`).

**Recommendation (C):** Use the zone label as `topologyKey`, `maxSkew: 1`, and `DoNotSchedule`, so the 6 Pods land as 2/2/2.

**Zone unavailable:**
- **G:** The scheduler learns domains only from existing nodes. A zone with zero nodes is not considered (`:605-623`).
- **G:** If `minDomains` is set and fewer eligible domains exist, the global minimum is treated as 0. That can leave Pods Pending (`:95-116`).
- **G:** Constraints are not re-checked when Pods are removed, so the spread can become unbalanced (`:607-608`).
- **N:** How fast Pods recover to 6 during a zone outage.

### 3. Probes for slow startup

- **Startup probe.** **G:** While a startup probe is defined, all other probes are disabled until it succeeds. If it fails, the container is killed (`concepts/workloads/pods/pod-lifecycle.md:474-500`). **C:** Set `failureThreshold × periodSeconds` to cover the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`). Liveness and readiness delays start only after the startup probe succeeds (`:398-402`).
- **When traffic stops.** **G:** When readiness fails, the Pod is removed from Service endpoints, but the container is not restarted (`pod-lifecycle.md:486-491`; `configure-liveness-readiness-startup-probes.md:413-424`). Readiness runs for the container's whole lifetime (`:349-362`).
- **When a container restarts.** **G:** A container restarts after `failureThreshold` consecutive liveness or startup failures (`:413-420`).

### 4. Termination order, and whether 30 seconds is enough

- **G:** The grace-period clock starts **before** the preStop hook runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1700-1702`).
- **G:** The order is: preStop runs (default grace 30 s; a one-off 2 s extension if preStop is still running), then SIGTERM, with containers receiving it in arbitrary order (`pod-lifecycle.md:584-610`). When the grace period expires, SIGKILL is sent (`:634-640`).
- **G:** At the same time, the endpoint is marked terminating with `ready=false`, so load balancers stop sending regular traffic. `serving` shows the Pod's actual readiness for draining (`:612-632`; `concepts/services-networking/endpoint-slices.md:100-117`).

**30 seconds is not guaranteed** to finish long requests. If preStop needs longer, `terminationGracePeriodSeconds` must be raised (`pod-lifecycle.md:599-602`).

**C:** Set the grace period to at least preStop time plus the longest request time.

**N:** Exactly when every client, proxy and load balancer stops sending traffic.

### 5. Resources

- **G:** A container may use more than its request (`concepts/configuration/manage-resources-containers.md:27-34`).
- **G:** A CPU limit is enforced by throttling. A memory limit is enforced reactively by OOM kill (`:42-55`).
- **G:** If only a limit is set, the request is copied from it (`:64-67`).
- **G:** CPU limits can affect autoscaling. A memory limit above the request can expose the whole node to OOM (`concepts/security/security-checklist.md:142-152`).
- **G:** If a container has no CPU request, CPU utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-101`).

**C:** Set CPU requests on every container, set memory request equal to memory limit, and use CPU limits with care.

### 6. HPA behavior

- **P:** Metrics Server must be deployed separately (`horizontal-pod-autoscale.md:113-117`).
- **Missing metrics (G):** The average is recomputed as if missing Pods used 100% of target on scale-down and 0% on scale-up.
- **Not-yet-ready Pods (G):** They are counted as 0% on scale-up. Readiness timing uses a 30 s initial-readiness delay and a 5-minute CPU-initialization window.
- **G:** If the recalculated ratio reverses direction or falls within tolerance, the HPA does nothing (`:167-202`).
- **Default downscale stabilization (G):** 300 s. Scale-up has no stabilization window and adds at most 100% or 4 Pods per 15 s (`:455-486`).

Because of these adjustments, actual scaling differs from the raw ratio.

### 7. Least-privilege networking

- **P:** NetworkPolicy works only if the network plugin supports it. Otherwise the policies have no effect (`concepts/services-networking/network-policies.md:45-49`).
- **G:** Ingress and egress isolation are independent of each other. Policies add together (union). A connection needs both egress from the source **and** ingress to the destination to be allowed (`:51-81`).
- **G:** An empty `podSelector` selects every Pod in the namespace. If `policyTypes` is omitted, it defaults to Ingress, plus Egress if egress rules are present (`:103-112`).

**C:**
1. Apply default deny for both ingress and egress (`:254-262`).
2. Allow ingress to the API only from known clients on its port.
3. Allow egress from the API to the database's port.
4. Add a matching ingress rule on the database side.
5. Explicitly allow egress to cluster DNS.

**N:** A scoped search of the network-policies document found no DNS guidance. The DNS rule has to be validated in the cluster.

### 8. Secrets

Base64 is not enough.

- **G:** Base64 values are "obscured but not secret" (`concepts/configuration/secret.md:240-307`).
- **G:** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and so can anyone who can create Pods, or Deployments, in the namespace (`secret.md:36-53`).
- **G:** Permission to create workloads implicitly grants access to the namespace's Secrets and to the API access of its service accounts (`concepts/security/rbac-good-practices.md:100-120`).

**C:**
- Configure encryption at rest. The key file must be readable only by the kube-apiserver user (`tasks/administer-cluster/encrypt-data.md:415-446`).
- Grant least-privilege RBAC on Secrets and on Pod creation.
- Mount Secrets as files rather than environment variables.
- Disable service account token automount where it is not needed (`security-checklist.md:245-275`).
- Move Secrets out of Git, for example into an external store.

### 9. Storage reclaim policy

- **G:** Dynamically provisioned PVs take their reclaim policy from the StorageClass, and the default is `Delete`. After creation, the policy has to be changed by patching the PV (`concepts/storage/persistent-volumes.md:201-210`; `concepts/storage/storage-classes.md:126-135`).
- **N:** The docs imply, but do not state outright, that changing a StorageClass's policy leaves existing PVs unchanged. The task page for changing a PV's reclaim policy is not in this corpus.
- **Retain (G):** After the PVC is deleted, the PV is "released" and its data stays. Cleanup is manual, and the storage asset survives even after the PV is deleted (`persistent-volumes.md:185-199`).
- **Delete (G):** Deletes both the PV object and the external storage asset.
- **StatefulSet (G):** `persistentVolumeClaimRetentionPolicy` has `whenDeleted` and `whenScaled`, both defaulting to `Retain`. They apply only when the StatefulSet is deleted or scaled down, not when a Pod is replaced after node failure. The v1.32 documentation describes this as gated by `StatefulSetAutoDeletePVC` (`concepts/workloads/controllers/statefulset.md:387-436`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-145`).

**C:** Use `Retain` for the database's volumes, and patch any PVs that were already provisioned.

### 10. Prioritized rollout and validation checklist

1. **Secrets:** enable encryption at rest, apply RBAC, remove Secrets from Git, then rotate the exposed values (§8).
2. **Storage:** patch the database PVs to `Retain` and confirm the PVC retention policy (§9).
3. **Resources:** set CPU and memory requests and limits, and confirm Metrics Server is running (§5–6).
4. **Probes:** add a startup probe sized to the worst-case startup, plus readiness and liveness probes (§3).
5. **Termination:** add a preStop hook and set a grace period longer than the longest request (§4).
6. **Rollout and PDB:** `maxSurge: 1`, `maxUnavailable: 0`; PDB `maxUnavailable: 1` with `AlwaysAllow` (§1).
7. **Zone spread:** zone `topologyKey`, `maxSkew: 1`, `DoNotSchedule` (§2).
8. **NetworkPolicy:** confirm CNI support, apply default deny, then add allows for clients, the database and DNS (§7).
9. **Tests:** drain a node, run a rollout under load, simulate a zone failure, and test HPA scale-up while Pods start slowly.

**Limits that still need application or cluster validation:**
- Real worst-case startup time and request duration (§3–4).
- Capacity to keep 5 replicas during a zone outage (§1–2).
- Whether the CNI enforces NetworkPolicy, and what DNS egress it needs (§7).
- Whether the load balancer honors terminating endpoints (§4).
- The database's own tolerance of failover and connection draining. The documents do not cover it.