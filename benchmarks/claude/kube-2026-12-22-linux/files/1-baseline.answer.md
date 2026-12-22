I have what I need from the docs and am writing the memo now.

# Decision memo: six-replica API Deployment on Kubernetes v1.32

**Short answer:** Not approved as proposed. Several settings either don't do what the design assumes or are unsafe. Paths below are relative to `docs/`. Each point is labelled as a **Guarantee** (documented Kubernetes behaviour), a **Config** (a configuration choice), a **Prereq** (a prerequisite) or a **Gap** (something the docs don't establish).

---

### 1. PDB `minAvailable: 5`

With six replicas, the PDB allows one voluntary eviction at a time (`concepts/workloads/pods/disruptions.md:118-121`, `:126-128`).

- **Node failure:** **Guarantee:** a PDB cannot prevent involuntary disruptions, although they do count against the budget (`disruptions.md:26-32`, `:130-131`). If a failed node or zone holds two replicas, availability drops to four.
- **Node drain:** `kubectl drain` uses the Eviction API, which respects PDBs. Rejected evictions are retried until a timeout (`disruptions.md:107-116`), so the drain may stall (`:195-214`). **Config:** by default, eviction waits for unhealthy Pods to become healthy, so set `unhealthyPodEvictionPolicy: AlwaysAllow` (`:138-141`). Evicted Pods still terminate gracefully (`:143-145`).
- **Rolling update:** **Guarantee:** Deployments are not limited by PDBs during rolling updates; the Deployment spec controls this instead (`disruptions.md:133-136`). With `maxUnavailable: 2`, the rollout can go down to four available replicas, which breaks the intent of the PDB (`concepts/workloads/controllers/deployment.md:1191-1199`).
- **Recommendation:** use `maxUnavailable: 0` with `maxSurge: 1` (both cannot be 0; `deployment.md:1194`, `:1203-1211`). Also set `minReadySeconds` so a new Pod must stay ready for a while before it counts as available (`:1325-1327`). Surge Pods need spare capacity (`:329-330`).

### 2. Spreading across zones

- **`topologyKey`** is a node label key. Nodes that share the same value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-121`). Use the zone label, and check that nodes actually have it (`:198-208`, `:259`).
- **`maxSkew: 1`** with `DoNotSchedule` limits the difference between any zone and the global minimum (`:82-91`). `DoNotSchedule` is the default and leaves a Pod unscheduled rather than break the constraint. `ScheduleAnyway` places the Pod anyway and only prefers lower skew (`:92-93`, `:123-126`, `:350-352`).
- **Unavailable zone:** domains are only known from existing nodes, so a zone with no nodes isn't counted (`:614-619`). Setting `minDomains: 3` (DoNotSchedule only) treats the global minimum as 0 when fewer than three domains are eligible (`:105-115`). Under DoNotSchedule, replacement Pods may then stay Pending.
- **Gap:** spreading isn't maintained when Pods are removed, so scale-down can leave zones unbalanced (`:605-611`).
- **Recommendation:** two constraints: zone spreading with DoNotSchedule plus node spreading with ScheduleAnyway, so they can't deadlock each other (`:390-425`).

### 3. Probes for slow startup

`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md`:

- **Startup probe:** `failureThreshold × periodSeconds` must cover the worst-case startup time. If it never succeeds, the container is killed and handled by `restartPolicy` (`:311-347`).
- **When other probes start:** liveness and readiness don't begin until the startup probe has succeeded (`:398-402`).
- **Liveness:** after `failureThreshold` consecutive failures the container restarts, and the restart honours `terminationGracePeriodSeconds` (`:412-418`).
- **Readiness:** runs for the container's whole life (`:361`). A failure sets `Ready=false` without killing the container (`:419-422`), and an unready Pod gets no traffic through Services (`:356-358`).
- **Config:** keep the liveness check cheap and don't make it depend on the database. Readiness and liveness are independent of each other (`:365-367`).

### 4. Termination order and the 30-second grace period

- The grace-period clock starts **before** `preStop` runs. The container terminates within the grace period whatever the hook does (`reference/kubernetes-api/workload-resources/pod-v1.md:1008`).
- Order: `preStop` runs first, then TERM is sent. If `preStop` overruns, there is a one-off 2-second extension (`concepts/workloads/pods/pod-lifecycle.md:591-610`). When the grace period expires, SIGKILL is sent (`:636-639`; also `:572-577`).
- At the same time, the control plane marks the endpoint as terminating. Terminating endpoints have `ready=false`, and the `serving` condition shows whether the Pod can still serve (`:612-632`).
- **Is 30 seconds enough? No — not guaranteed.** The 30 seconds is a default (`:594`), and `preStop` plus request draining share that budget. The note at `:599-600` says to raise `terminationGracePeriodSeconds` if needed.
- **Gap:** the docs don't say how fast load balancers stop routing traffic, or how long your longest request takes.

### 5. Requests, limits and HPA

- **CPU limit:** enforced by throttling; the container isn't killed for using too much CPU (`concepts/configuration/manage-resources-containers.md:43-46`, `:275-276`).
- **Memory limit:** enforced reactively by OOM kills (`:48-53`, `:265-269`).
- **CPU request:** acts as a scheduling weight (`:255-257`). If only a limit is set, the limit is copied as the request (`:63-66`).
- **Guarantee:** if any container lacks a CPU request, the Pod's CPU utilisation is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:88-102`).
- **Config:** set CPU requests on every container, including sidecars.

### 6. HPA behaviour

- Pods that are being deleted are ignored and failed Pods are discarded. Pods with missing metrics, and Pods that aren't ready yet, are set aside (`horizontal-pod-autoscale.md:153-178`).
- Missing metrics are then counted as 100% usage when scaling down and 0% when scaling up. Not-ready Pods count as 0% on scale-up. If the recalculated ratio reverses direction or falls within the 0.1 tolerance, nothing happens (`:144-147`, `:183-197`).
- The status still reports the original, unadjusted average (`:199-202`).
- Scale-down uses the highest recommendation within a 5-minute window (`:213-218`; `stabilizationWindowSeconds: 300`, `:445`, `:464`).
- For slow starters, the default 5-minute CPU initialization period and 30-second readiness delay matter (`:172-178`).
- **Prereq:** a metrics API, usually Metrics Server, which is installed separately (`:113-118`).

### 7. Least-privilege networking

- **Prereq:** the network plugin must enforce NetworkPolicy. Without it, policies have no effect (`concepts/services-networking/network-policies.md:16`, `:47-49`).
- **Isolation:** a Pod becomes isolated in a direction only once some policy selects it for that direction (`:55-73`).
- **Additive:** policies don't conflict; the allowed traffic is the union of all policies that apply (`:75-77`).
- **Both ends:** a connection needs egress allowed at the source **and** ingress allowed at the destination (`:79-81`).
- **Plan:** default-deny for ingress and egress (`:214-260`). Then allow ingress from the Service's clients, egress to the database port (with matching ingress on the database side), and DNS. A DNS allow rule alongside default-deny is recommended in `concepts/security/multi-tenancy.md:215-220`.
- **Gap:** enforcement is eventually consistent. Pods may start unprotected, or with no connectivity at all (`network-policies.md:360-384`).

### 8. Secrets

- **Base64 is not protection.** It is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default (`:34-39`), so base64-encoded Secrets in Git are effectively plaintext.
- **Required steps:** encryption at rest, least-privilege RBAC, restricting which containers can access a Secret, and considering an external secret store (`secret.md:41-47`).
- **Encryption at rest:** the `identity` provider gives no confidentiality (`tasks/administer-cluster/encrypt-data.md:60-72`). Existing Secrets must be rewritten to become encrypted (`:525-527`, `:590-604`).
- **RBAC:** `list` and `watch` reveal Secret contents just as `get` does (`concepts/security/rbac-good-practices.md:93-98`).
- **Pod creation:** permission to create Pods or Deployments implicitly grants access to the namespace's Secrets and the API access of its service accounts (`rbac-good-practices.md:100-108`; `secret.md:37-39`).

### 9. Storage reclaim policy

- **Guarantee:** a StorageClass's `reclaimPolicy` applies to PVs it provisions dynamically, and defaults to `Delete` (`concepts/storage/storage-classes.md:126-132`). The docs say PVs created manually keep whatever reclaim policy they were given (`:134-135`).
- **Gap:** the docs don't state that changing a class updates existing dynamically provisioned PVs. The reclaim policy is inherited at creation, and PVs otherwise "must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:205-209`). Treat this as a per-PV action.
- **Retain:** deleting the PVC leaves the PV "released", and the storage needs manual cleanup (`persistent-volumes.md:185-199`).
- **Delete:** deleting the PVC removes both the PV and the storage asset behind it (`:201-205`).
- **StatefulSets:** deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-53`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`) can change that (`:391-412`). Deleting a PVC is what triggers the reclaim policy.
- **Recommendation:** use `Retain` for the database.

### 10. Prioritized rollout and validation checklist

1. Encrypt Secrets at rest, rewrite the existing ones, take Secrets out of Git, and tighten RBAC, including who can create Pods (Q8).
2. Set CPU and memory requests and limits, and confirm Metrics Server is installed (Q5, Q6).
3. Add startup, readiness and liveness probes sized to measured startup times (Q3).
4. Use `maxUnavailable: 0`, `maxSurge: 1` and `minReadySeconds`. Keep the PDB, with `AlwaysAllow` (Q1).
5. Add zone spreading with `minDomains`, plus node spreading (Q2).
6. Add `preStop`, and set `terminationGracePeriodSeconds` to at least `preStop` time plus the longest request (Q4).
7. Confirm the CNI enforces NetworkPolicy, then apply default-deny plus allow rules for DNS and the database (Q7).
8. Set database PVs to `Retain` and check each PV individually (Q9).
9. Rehearse a drain, a zone loss and a rollout in staging.

**Limits that still need application or cluster validation (the docs don't guarantee them):**
- Worst-case startup time and longest request time.
- How fast endpoints and load balancers stop sending traffic.
- Whether the cluster has surge capacity in every zone.
- Whether the CNI enforces policies, and how quickly.
- Whether the node autoscaler is aware of zones.
- Whether the database tolerates connection churn.
- Whether five replicas can actually carry peak load.