# Decision memo: how resilient is the six-replica API design?

**Scope.** This review uses only the local Kubernetes v1.32 documentation. All paths are relative to `docs/`. Each point is labelled as one of four kinds:
- **[G]** a documented guarantee
- **[C]** a configuration choice
- **[P]** a prerequisite
- **[N]** something these documents do not establish

**Verdict:** **Not ready.** Four parts of the proposal conflict with the documented behaviour: the PDB and rollout settings don't fit together, the 30-second grace period is unproven for long requests, network access is open by default, and the Secrets handling is unsafe. The storage defaults also put data at risk.

---

### 1. Does the PDB guarantee five available replicas?
No, it doesn't guarantee five in any of the three cases.

- **Node failure.** This is an involuntary disruption. **[G]** A PDB can't prevent it, although the lost Pods still count against the budget (`concepts/workloads/pods/disruptions.md:21-65`, `:130-131`). If a node fails while the app is already at the minimum, availability drops below that minimum (`tasks/run-application/configure-pdb.md:148-156`).
- **Node drain.** **[G]** `kubectl drain` uses the Eviction API, which respects the PDB. With 6 replicas and `minAvailable: 5`, it allows only one eviction at a time and retries rejected evictions until a timeout (`disruptions.md:107-121`). **[G]** If zero evictions are allowed, a drain never completes (`configure-pdb.md:158-162`).
- **Rolling update.** **[G]** Deployments are not limited by PDBs during rolling upgrades, although those Pods count against the budget (`disruptions.md:133-136`). With `maxUnavailable: 2`, the Deployment may go down to 4 available Pods (`concepts/workloads/controllers/deployment.md:1189-1200`). That is below 5, and any drain running at the same time will be blocked.

**Recommendation [C]:** Set the rollout to `maxUnavailable: 0, maxSurge: 1`. A value of 0 is allowed as long as maxSurge isn't 0 (`deployment.md:1195-1208`). Express the PDB as `maxUnavailable: 1`, because that form adjusts automatically when the replica count changes (`configure-pdb.md:173-176`). Add `unhealthyPodEvictionPolicy: AlwaysAllow` (`disruptions.md:138-141`). Note that Pods still terminating are not counted as available (`deployment.md:327-332`).

### 2. How should replicas be spread across zones?
**[C]** Use `topologySpreadConstraints` with:
- `topologyKey: topology.kubernetes.io/zone`, a node label: nodes with the same value form one domain
- `maxSkew: 1`
- a `labelSelector` matching the app
- `matchLabelKeys: [pod-template-hash]`

Sources: `concepts/scheduling-eviction/topology-spread-constraints.md:76-126`, `:150-160`.

**[G]** What the settings mean:
- **`maxSkew`:** with `DoNotSchedule`, this is the largest allowed difference between a zone's Pod count and the global minimum.
- **`DoNotSchedule`:** the default; the scheduler refuses to place a Pod that would break the constraint.
- **`ScheduleAnyway`:** the Pod is still placed, with a preference for zones that reduce the skew (`:76-126`, `:345-354`). That preference is weighed together with other scheduling priorities.

**[G]** If a constraint can't be met, the Pod stays `Pending` (`:390-425`).

**Zone outages [G]:**
- The spread is not maintained when Pods are removed.
- The scheduler only knows about zones that currently have nodes.
- A zone scaled to zero nodes is not counted (`:605-623`).

**[N]** The documents don't spell out what happens to `DoNotSchedule` while a zone is down but still has nodes. Test it.

**Recommendation:** Use `DoNotSchedule` only if 4 Pods across 2 zones is enough capacity. Otherwise, use `ScheduleAnyway` with extra capacity.

### 3. Which probes fit slow startup?
**[C]** Set a startup probe with `failureThreshold × periodSeconds` greater than the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).

**[G]** How the three probes interact:
- **Startup probe:** liveness and readiness probes don't start until it succeeds (`:31-35`, `:398-402`). If it never succeeds, the container is killed and restarted according to `restartPolicy` (`:343-347`).
- **Liveness probe:** after `failureThreshold` consecutive failures, the container restarts, honouring the grace period (`:413-419`).
- **Readiness probe:** a failure only sets `Ready=false`. The container keeps running, and a Pod that isn't ready is removed from Service load balancers (`:22-28`, `:419-423`). Readiness and liveness are independent of each other (`:364-368`).

**[C]** Let readiness fail sooner than liveness (`:18-20`). Liveness should only detect states that can't recover, such as deadlocks (`:37-41`).

### 4. Termination order and the 30-second grace period
**[G]** The sequence:
1. The grace-period clock starts **before** the `preStop` hook runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1688-1713`).
2. `preStop` runs. If it's still running when the grace period expires, it gets a one-time extension of 2 seconds.
3. SIGTERM is sent, or the image's STOPSIGNAL if it defines one (`concepts/workloads/pods/pod-lifecycle.md:559-582`, `:584-610`).
4. When the grace period expires, SIGKILL is sent (`:636-645`).

**[G]** At the same time, the endpoint is marked terminating with `ready=false`, so load balancers stop sending it regular traffic. `serving` reflects the Pod's actual readiness while it terminates (`pod-lifecycle.md:612-634`, `concepts/services-networking/endpoint-slices.md:86-117`).

**Is 30 seconds enough?** No, it isn't guaranteed. `preStop` time and request-drain time both come out of the same 30 seconds. A longer `preStop` requires raising `terminationGracePeriodSeconds` (`pod-lifecycle.md:597-600`). **[N]** Whether your requests finish in time depends on the application. Measure the p99 request duration and set the grace period to the `preStop` delay plus that p99, plus a margin.

### 5. Resources and HPA
**[G]**
- **CPU limits** are enforced by throttling. **Memory limits** are enforced reactively by OOM kills (`concepts/configuration/manage-resources-containers.md:27-67`).
- If only a limit is set, it is copied into the request (`:61-65`).
- CPU limits can affect autoscaling. A memory limit above the request exposes the node to OOM issues (`concepts/security/security-checklist.md:142-152`).
- HPA utilization is measured as a percentage of the **request**. If a container has no request, utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).

**[C]** Set CPU requests on every container, including sidecars, and set memory request equal to the memory limit.

### 6. HPA behaviour
**[G]**
- Pods with missing metrics are set aside. They are then assumed to use 100% of target on scale-down and 0% on scale-up.
- Pods that aren't ready yet are assumed to use 0% on scale-up. The defaults are a 30-second initial-readiness delay and a 5-minute CPU initialization period.
- If adjusting for these reverses the scaling direction, or lands within the 0.1 tolerance, nothing happens (`horizontal-pod-autoscale.md:129-165`, `:167-202`).
- The default scale-down stabilization window is 300 seconds. Scale-up has no window and is capped at the larger of 100% or 4 Pods per 15 seconds (`:455-486`).

So scaling differs from the raw ratio because of tolerance, set-aside Pods, stabilization and rate policies. Slow-starting Pods sit in the 0% category, which further dampens scale-up. **[C]** Set `minReplicas ≥ 6`. **[P]** Metrics Server is required (`:113-117`).

### 7. Least-privilege networking
**[G]**
- Pods are non-isolated by default.
- A policy whose `policyTypes` includes Ingress or Egress isolates the Pod in that direction. The allowed traffic is then the union of all policies that apply, and reply traffic is allowed automatically.
- A connection needs **both** egress permission at the source and ingress permission at the destination (`concepts/services-networking/network-policies.md:51-81`).
- An egress-only or deny-egress policy must list `Egress` explicitly (`reference/kubernetes-api/policy-resources/network-policy-v1.md:53-67`).

**[C]** Configure:
- default-deny for all traffic (`network-policies.md:254-262`)
- ingress from the load balancer or ingress-controller namespace to the API port
- egress from the API to the database port
- the matching ingress rule on the database side

**DNS:** default-deny egress blocks DNS too. kube-dns serves on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:158-169`), so add an egress rule for it. **[N]** The NetworkPolicy page doesn't give a DNS example; this rule follows from the documented semantics.

**[P]** The CNI plugin must support NetworkPolicy, or the policies have no effect (`network-policies.md:45-49`). Only TCP, UDP and SCTP filtering is guaranteed (`:264-280`).

### 8. Is base64 enough to protect Secrets?
No.

**[G]**
- Secrets are stored unencrypted in etcd by default.
- Anyone with API or etcd access can read them.
- Anyone who can create a Pod, or indirectly a Deployment, in the namespace can read every Secret in it.
- The required steps are: encryption at rest, least-privilege RBAC, limiting which containers can access Secrets, and considering an external secret store (`concepts/configuration/secret.md:35-53`).

**[G]** The default `identity` provider gives no confidentiality (`tasks/administer-cluster/encrypt-data.md:53-73`, `:213-308`). Prefer KMS v2. The `get`, `list` and `watch` verbs all reveal Secret contents (`reference/access-authn-authz/authorization.md:79-106`).

**[G]** Permission to create workloads also implicitly grants access to Secrets and to the ServiceAccounts in that namespace (`concepts/security/rbac-good-practices.md:93-120`).

base64 in Git is effectively plaintext. Remove the Secrets from the repository and rotate them.

### 9. Storage and reclaim policy
**[G]**
- Dynamically provisioned PVs take the StorageClass `reclaimPolicy`, which defaults to `Delete`.
- To change a PV that already exists, it must be "edited or patched after it is created" (`concepts/storage/storage-classes.md:126-135`, `concepts/storage/persistent-volumes.md:201-210`).
- So changing the class only affects newly provisioned PVs. **[N]** These docs don't establish this directly; it's an inference.

**[G]** Compared:
- **`Delete`** removes both the PV and the storage asset behind it.
- **`Retain`** keeps a released PV with its data, and an administrator must clean it up manually (`persistent-volumes.md:185-199`).

**[G]** PVCs that are in use aren't removed until no Pod uses them (`:123-136`).

**[G]** StatefulSet PVC retention defaults to `Retain` for both `whenDeleted` and `whenScaled`. It applies only when the StatefulSet is deleted or scaled down, not when Pods are replaced (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-140`, `concepts/workloads/controllers/statefulset.md:387-436`). Deleting a PVC is what then triggers the PV's reclaim policy.

**[C]** Use `Retain` for database volumes and patch the PVs that already exist.

### 10. Prioritized rollout and validation checklist
1. **[P]** Confirm the CNI enforces NetworkPolicy. Then apply default-deny, plus rules for DNS, ingress, and the database at both ends.
2. **[P]** Enable encryption at rest (KMS v2). Remove Secrets from Git and rotate them. Restrict RBAC for Secrets and for Pod and workload creation.
3. **[C]** Patch database PVs to `Retain`. Set the StorageClass `reclaimPolicy` explicitly.
4. **[C]** Set the PDB to `maxUnavailable: 1` with AlwaysAllow. Set the Deployment to `maxUnavailable: 0, maxSurge: 1`.
5. **[C]** Add zone spread with `matchLabelKeys`.
6. **[C]** Add startup, readiness and liveness probes, a `preStop` delay, and a longer grace period.
7. **[C]** Set CPU and memory requests. Set HPA `minReplicas: 6` and keep the 300-second scale-down window.
8. Test a drain, a rollout under load, and a simulated zone outage.

**Limits the documents don't guarantee. Validate these yourself:**
- **[N]** Request drain time compared with the grace period. Termination is bounded by SIGKILL, but whether requests finish depends on the app.
- **[N]** Capacity in the two surviving zones and scheduler behaviour during a zone outage (`topology-spread-constraints.md:605-623`).
- **[N]** The real worst-case startup time used for the startup probe budget.
- **[N]** CNI behaviour beyond TCP, UDP and SCTP.
- **[N]** Database connection limits during surge and scale-up. The documents don't cover this.
- **[N]** Whether the cluster's tools (node autoscaler, provider upgrades) use the Eviction API (`disruptions.md:56-61`).