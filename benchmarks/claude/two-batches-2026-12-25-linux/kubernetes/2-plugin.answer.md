# Decision memo: six-replica API on Kubernetes v1.32

**Overall verdict:** The design can't be approved as written. Four of the proposals rest on things the cited docs say are not guaranteed:

- **The PDB value (minAvailable: 5) is not a floor.** The PDB does not bind rolling updates or node failures.
- **`maxUnavailable: 2` conflicts with the PDB's intent.** It allows the Deployment to drop to four replicas during a rollout.
- **base64 is not protection.** It is encoding, not encryption.
- **Dynamic provisioning defaults to `Delete`.** Volumes get the `Delete` reclaim policy unless the StorageClass sets something else.

Each claim below is labelled: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs.

---

### 1. Does the PDB guarantee five available replicas?
No, in none of the three cases.

- **Node failure:** **[G]** This is an involuntary disruption. PDBs "cannot prevent" involuntary disruptions, though those disruptions do count against the budget (`concepts/workloads/pods/disruptions.md:26-34`, `:130-131`).
- **Node drain:** **[G]** `kubectl drain` uses the Eviction API, which respects the PDB. Rejected evictions are retried until a timeout (`disruptions.md:107-116`). With 6 replicas and minAvailable 5, only one eviction at a time is allowed (`:118-121`). Deleting Pods or Deployments directly bypasses PDBs (`:60-63`). **[C]** Consider `AlwaysAllow` for the unhealthy Pod eviction policy, so unhealthy Pods don't stall drains (`:138-141`). Setting minAvailable equal to the replica count would block drains completely (`tasks/run-application/configure-pdb.md:157-161`).
- **Rolling update:** **[G]** Deployments "are not limited by PDBs when doing rolling upgrades". Failure handling during updates is set in the workload spec instead (`disruptions.md:133-136`). So `maxUnavailable: 2` permits four available replicas.
- **Recommendation [C]:** Use `maxUnavailable: 0` with `maxSurge: 1` (or 2). Rollout parameters are described in `concepts/workloads/controllers/deployment.md:1185-1187`. Note that terminating Pods are not counted in `availableReplicas`, so resource use can exceed `replicas + maxSurge` until the grace period expires (`deployment.md:327-332`). Budget node capacity for that surge.

### 2. Zone spreading
- **How the fields work [G]:**
  - `topologyKey` is a node-label key; each distinct value of that label is one domain.
  - With `DoNotSchedule`, `maxSkew` is the largest allowed difference from the global minimum across eligible domains.
  - `ScheduleAnyway` only gives priority to placements that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:86-93`, `:95-126`).
  - That preference is "jointly normalized" with other scoring priorities (`:347-354`).
  - `minDomains` works only with `DoNotSchedule`. Below that many domains, the global minimum is treated as 0 (`:95-117`).
- **Recommendation [C]:** Use the zone label, `maxSkew: 1`, and `DoNotSchedule`, giving 2/2/2 across the three zones.
- **When a zone is unavailable:** **[N]** None of the passages I read describes exactly what the scheduler does when a whole zone goes down. **Inference:** a strict `DoNotSchedule` constraint can leave replacement Pods Pending. `ScheduleAnyway` trades even spread for being able to schedule. Losing a zone removes two replicas involuntarily, so the PDB cannot prevent it (Q1).

### 3. Probes for slow startup
- **[G]** If a startup probe is set, all other probes are disabled until it succeeds. If it fails, the container is killed and its restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:492-497`). Liveness and readiness delays only begin after the startup probe succeeds (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:398-402`).
- **[G]** When readiness fails, the Pod's IP is removed from Service endpoints. That is when traffic stops; the container is not restarted. When liveness fails, the container is killed (`pod-lifecycle.md:476-490`).
- **[C]** Size the startup probe's `failureThreshold × periodSeconds` to cover the worst-case startup time. Point liveness at the same cheap endpoint as readiness but with a higher `failureThreshold`, so the Pod goes NotReady before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).

### 4. Termination
- **[G] Sequence:**
  1. The Pod is marked Terminating with its grace period.
  2. `preStop` runs. The default grace period is 30s, plus a single 2-second extension if `preStop` is still running (`pod-lifecycle.md:584-601`).
  3. The grace-period countdown starts *before* `preStop` runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1701`).
  4. SIGTERM is sent, to containers in arbitrary order (`pod-lifecycle.md:602-610`).
  5. When the grace period expires, KILL is sent (`:572-577`).
- **[G] Endpoints:** At the same time, terminating endpoints get `ready=false`. Load balancers stop sending regular traffic, and `serving` shows actual readiness during draining (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:102-117`).
- **Is 30s guaranteed?** No. `preStop` time and request draining share the same 30 seconds. If `preStop` needs more time, `terminationGracePeriodSeconds` "must" be raised (`pod-lifecycle.md:598-601`). **[G]** Hard node-pressure evictions kill Pods with no grace period at all (`concepts/scheduling-eviction/node-pressure-eviction.md:210-212`).

### 5. Resources
- **[G]** CPU limits are enforced by throttling. Memory limits are enforced by OOM kills, reactively and only under memory pressure (`concepts/configuration/manage-resources-containers.md:36-61`).
- **[G]** HPA utilization is current usage divided by the *requested* amount, so requests "should be specified" (`tasks/run-application/horizontal-pod-autoscale.md:257-275`).
- **Missing CPU requests:** **[N]** The passages I retrieved don't say exactly how HPA behaves when requests are missing. **Inference:** utilization cannot be computed without them. Treat CPU requests on every container as mandatory.
- **[G]** Usage is summed across containers, so one hot container can be hidden by the others (`:277-281`).

### 6. HPA behaviour
- **[G] Pods excluded or set aside:**
  - Terminating and failed Pods are ignored.
  - Pods missing metrics are set aside.
  - For CPU, not-yet-ready Pods are set aside (`horizontal-pod-autoscale.md:153-165`), using a 30s initial-readiness delay and a 5-minute CPU initialization period (`:166-179`).
- **[G] Conservative recalculation:** Missing metrics are counted as 100% of the target when scaling down and 0% when scaling up. Not-yet-ready Pods are counted as 0% when scaling up. If the recalculated ratio reverses direction or falls within tolerance, nothing happens (`:183-202`).
- **[G] Defaults:** The scale-down stabilization window defaults to 300s, and scale-up happens immediately (`:457-486`).
- **Why scaling differs from the raw ratio:** the set-aside Pods, the conservative recalculation, the tolerance and the stabilization window all change the outcome.

### 7. Network policy
- **[G] Isolation is per direction:** A Pod is isolated for a direction only when some policy selects it with that policy type. Allowed traffic is the additive union of all applicable policies, and reply traffic is allowed implicitly (`concepts/services-networking/network-policies.md:53-77`).
- **[G] Both ends:** A connection needs both the source's egress and the destination's ingress to allow it (`:79-81`).
- **[C] Least privilege:**
  - Default-deny for ingress and egress (`:236-242`).
  - Allow ingress to the API from the ingress or frontend namespace only.
  - Allow egress from the API to the database port, and ingress to the database from the API.
- **[N] DNS:** No retrieved passage covers DNS rules. **Inference:** egress isolation blocks DNS unless you allow it explicitly. Test this.
- **[P] CNI:** Policies have no effect without a network plugin that implements them (`:47-49`). Enforcement is "eventual" (`:380-394`), and the effect on existing connections depends on the implementation (`:466-472`).

### 8. Secrets
- **base64 is not protection.** **[G]** base64 is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). By default Secrets are stored unencrypted in etcd. Anyone who can create a Pod, or indirectly a Deployment, in the namespace can read any Secret there (`secret.md:35-48`).
- **[C] Encryption at rest:** Configure `EncryptionConfiguration`, restrict access to the key file, and keep `identity` only as a migration fallback (`tasks/administer-cluster/encrypt-data.md:417-446`).
- **[C] RBAC:** `get`, `list` and `watch` all reveal Secret data, so restrict all three (`reference/access-authn-authz/authorization.md:93-97`; `concepts/security/rbac-good-practices.md:95-98`). Also restrict who can create workloads in the namespace.
- **Git:** Remove plaintext Secrets from Git. **[N]** The docs here don't cover a specific Git tool; they point to external stores (`secret.md:47`).

### 9. Storage reclaim
- **[G] Policy is copied at creation:**
  - A dynamically provisioned PV inherits the class's `reclaimPolicy`, which defaults to `Delete`.
  - Manually created PVs keep whatever policy they were given at creation (`concepts/storage/storage-classes.md:128-135`).
  - A PV whose policy is wrong "must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`).
- **Effect on existing PVs:** **Inference** from those passages: changing the class won't change existing PVs, so patch each PV.
- **[G] `Retain` vs `Delete`:**
  - `Retain` leaves a Released PV, and the backing asset survives even if the PV is deleted (`:187-199`).
  - `Delete` removes both the PV and the external asset (`:203-206`).
- **[G] StatefulSets:** Deleting or scaling down a StatefulSet does not delete its PVCs by default (`tutorials/stateful-application/cassandra.md:241-242`). `persistentVolumeClaimRetentionPolicy` `whenDeleted`/`whenScaled` can change that (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-141`; requires the feature gate per `concepts/workloads/controllers/statefulset.md:391-402`).
- **The real risk:** deleting a PVC whose PV uses `Delete` destroys the data.

### 10. Prioritized checklist
1. **Secrets:** Remove from Git, enable encryption at rest, tighten RBAC on Secrets and on workload creation (Q8).
2. **Storage:** Set the database class to `Retain` and patch existing PVs (Q9).
3. **Rollout:** `maxUnavailable: 0` with surge, and confirm there is node capacity for the surge (Q1).
4. **Probes:** Startup, readiness and liveness probes sized from measured startup time (Q3).
5. **Termination:** Measure the longest request. Set `terminationGracePeriodSeconds` to cover `preStop` plus draining (Q4).
6. **Resources:** CPU and memory requests on every container, a memory limit, and only a considered CPU limit (Q5).
7. **Spread and PDB:** Zone spread plus the PDB, then rehearse a drain and a zone loss (Q1–2).
8. **HPA:** Validate behaviour under a load test (Q6).
9. **Network policy:** Default-deny with explicit allows (DNS, DB, ingress), tested on the actual CNI (Q7).

**Limits that need application or cluster validation, not guaranteed by these docs:**
- Whether long requests finish within the grace period.
- Whether the CNI enforces NetworkPolicy, and how it treats existing connections.
- Scheduling and capacity during a zone outage.
- Whether drains finish within their timeouts while the PDB allows only one eviction.
- Whether the database tolerates connection churn during rollouts.