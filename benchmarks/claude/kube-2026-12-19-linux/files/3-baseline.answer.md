# Decision memo: review of the production design for the six-replica API

**Scope.** This review uses only the Kubernetes v1.32 docs in `docs/`. All paths below are relative to that folder, and line ranges point to the source text. Each finding is labelled **G** (documented guarantee), **C** (configuration choice), **P** (prerequisite) or **N** (the docs do not establish it).

**Verdict:** The design is not ready to approve as proposed. The PDB and rollout settings conflict, the 30-second grace period has not been justified, networking allows all traffic, Secrets stored in Git are only base64-encoded, and the storage reclaim policy has not been chosen.

---

### 1. Does the PDB guarantee five available replicas?

No, in none of the three cases.
- **Node failure:** This is an involuntary disruption. A PDB "cannot prevent" it, although it still counts against the budget (**G**, `concepts/workloads/pods/disruptions.md:21-34, 130-131`).
- **Node drain:** `kubectl drain` goes through the Eviction API, which does respect the PDB. With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time (`disruptions.md:107-121`). By default, Pods that are Running but not Ready cannot be evicted while the application is already disrupted. A Pod that is slow to start or failing can therefore block the drain. The docs recommend `unhealthyPodEvictionPolicy: AlwaysAllow` (`disruptions.md:138-141`; `tasks/run-application/configure-pdb.md:236-275`). Setting `minAvailable` equal to the replica count means the drain never completes (`configure-pdb.md:157-160`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:62-65`).
- **Rolling update:** Deployments "are not limited by PDBs" during rollouts, but Pods taken down by a rollout still use up the budget (**G**, `disruptions.md:133-136`). With `maxUnavailable: 2`, the old ReplicaSet can drop to 4 available Pods straight away (`concepts/workloads/controllers/deployment.md:1191-1199`). That breaks the five-replica goal and also blocks drains while the rollout runs.

**Recommendation (C):**
- Set `maxUnavailable: 0` and `maxSurge: 1`. `maxUnavailable` may be 0 only if `maxSurge` is above 0 (`deployment.md:1191-1210`). This needs spare node capacity (**P**).
- Add `minReadySeconds` so a new Pod counts as available only after it has stayed Ready for a while (`deployment.md:1325-1328`).
- Set the PDB's `unhealthyPodEvictionPolicy: AlwaysAllow`.
- Keep the HPA minimum at 6 or higher, so that `minAvailable: 5` still leaves one Pod free to be evicted.

### 2. Spreading replicas across zones

- **`topologyKey`** names a node label. Nodes that share the same value form one domain, and nodes without the label are skipped (`concepts/scheduling-eviction/topology-spread-constraints.md:117-121, 292-295`).
- **`maxSkew`**:
  - With `DoNotSchedule`, it is the largest allowed difference between any domain's Pod count and the global minimum.
  - With `ScheduleAnyway`, it only weights the choice toward domains that reduce the skew (`:82-93`).
- **`DoNotSchedule`** (the default) leaves a Pod Pending if the constraint can't be met. **`ScheduleAnyway`** places the Pod anyway while still preferring to reduce skew (`:123-126, 294-295`).

**Recommendation (C):**
- Use `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, `whenUnsatisfiable: DoNotSchedule`, `minDomains: 3`. `minDomains` works only with `DoNotSchedule` (`:95-115`).
- Add a hostname constraint with `ScheduleAnyway`.
- Add `matchLabelKeys: [pod-template-hash]` so skew is counted per revision during rollouts (`:134-159`).

**Zone loss (partly N):**
- Under `DoNotSchedule`, replacement Pods that would break the skew stay Pending. That keeps the spread even but loses capacity.
- `ScheduleAnyway` fills the surviving zones instead.
- The scheduler learns zones only from existing nodes. Pods on tainted nodes are still counted. Removing Pods can leave the spread uneven, and nothing rebalances it automatically (`:605-620`).
- The docs do not give exact timings for losing a whole zone. Test this.

### 3. Probes for slow startup

- **startupProbe:** Use the same endpoint as liveness, with `failureThreshold × periodSeconds` longer than the worst startup time. The example gives 30 × 10 = 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-346`). While it is running, the liveness and readiness probes are disabled, and their `initialDelaySeconds` do not start counting until it succeeds (`concepts/workloads/pods/pod-lifecycle.md:492-497, 552-557`; `configure-liveness-readiness-startup-probes.md:31-35, 398-402`). If it never succeeds, the kubelet kills the container and the restart policy applies.
- **readinessProbe:** Runs for the container's whole life. When it fails, the Pod's IP is removed from all matching Services' endpoints and traffic stops, but the container is not restarted (`pod-lifecycle.md:485-490`; `configure-liveness-readiness-startup-probes.md:357-371, 412-420`). The readiness check may include the database dependency (`pod-lifecycle.md:524-528`).
- **livenessProbe:** After `failureThreshold` failures in a row, the container is killed and restarted (`:412-417`). Use a cheap endpoint with a higher threshold than readiness, so the Pod is marked not-ready before it is killed (`:19-21`). Do not check the database in liveness, because a database outage would then restart every replica (**C**).

### 4. Termination order

- Deletion records a grace period. If a `preStop` hook is defined, it runs **first and within** that grace period. If the hook is still running when the period expires, the kubelet adds a one-off 2-second extension (`pod-lifecycle.md:584-601`).
- After that, containers receive TERM (or the image's STOPSIGNAL) in no guaranteed order. When the grace period ends, KILL is sent (`:572-577, 603-610, 636-645`).
- **At the same time**, the control plane starts removing the Pod from Service endpoints. A terminating endpoint has `ready=false` but can still report `serving` (`:612-632`). Evictions honor `terminationGracePeriodSeconds` (`disruptions.md:143-145`).

**Is 30 seconds enough? Not guaranteed (N).** The 30 seconds must cover the `preStop` time plus draining in-flight requests. Long requests can be killed. If the hook needs more time, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:599-600`). Measure the p99/max request duration and set the grace period to cover the preStop delay plus that duration plus a margin.

### 5. Resources

- **Requests:** The scheduler uses requests to place Pods (`concepts/configuration/manage-resources-containers.md:230-236`).
- **CPU limits:** Enforced by throttling. CPU is slowed, not killed (`:43-46`).
- **Memory limits:** Enforced reactively by OOM kills (`:48-53`).
- If only a limit is set, the request defaults to the limit (`:64-66`).
- **HPA:** Utilization is calculated as a percentage of the **request**. If any container lacks a CPU request, utilization is undefined and the HPA takes no action for that metric (**G**, `tasks/run-application/horizontal-pod-autoscale.md:90-101, 256-260`).

**Recommendation (C):** Set CPU requests on every container, including sidecars, and set a memory limit sized from load tests. A CPU limit risks throttling during the slow startup; decide on it deliberately (the docs offer no default here).

### 6. HPA behaviour

- Raw ratio: `desired = ceil(current × current/target)`. No scaling happens within the 0.1 tolerance (`horizontal-pod-autoscale.md:137-147`).
- Pods being deleted are ignored, and failed Pods are discarded.
- Pods with missing metrics are set aside. They are then counted as 100% of target on scale-down and 0% on scale-up.
- For CPU, Pods that are not yet ready (30 s readiness delay and 5-minute CPU initialization period by default) are set aside, then counted as 0% on scale-up.
- If the adjusted ratio reverses direction or falls within the tolerance, the HPA does nothing (`:153-202`).
- Scale-down uses the highest recommendation from the past **5 minutes** (300 s) (`:213-218, 478-484`).

So actual scaling is deliberately damped and lags the raw ratio. Slow startup makes scale-up slower to take effect. The status shows the original, unadjusted utilization (`:198-202`).

### 7. Least-privilege networking

- **Prerequisite (P):** The CNI plugin must enforce NetworkPolicy. Without one, the policies "will have no effect" (`concepts/services-networking/network-policies.md:16, 45-49`).
- **Isolation:** A Pod becomes isolated for ingress or egress once any policy that selects it lists that direction in `policyTypes`. Allowed traffic is the union of all applicable policies, and reply traffic is allowed implicitly (`:51-77`).
- **Both ends:** A connection needs the source's egress **and** the destination's ingress to allow it (`:79-81`).

**Plan (C):**
1. Apply default-deny for both ingress and egress in the namespace.
2. Allow ingress to the API port only from the ingress/load-balancer sources.
3. Allow egress from the API to the database port, and allow the database's ingress from the API.
4. Explicitly allow egress to cluster DNS. Egress isolation blocks DNS like any other traffic. These docs have no DNS-specific example (**N**), so validate it.

Policy enforcement is eventually consistent, and a new Pod may start with no connectivity, so the app should retry or use an init container (`:362-392`).

### 8. Secrets

Base64 is encoding, not protection. A base64 value is "obscured but not secret" (`concepts/configuration/secret.md:306-307`).
- Secrets are stored **unencrypted in etcd by default** (`:34-40`).
- Enable encryption at rest with a provider other than `identity` as the first provider. `identity` "does not provide any confidentiality protection" (`tasks/administer-cluster/encrypt-data.md:64-70, 95-98`).
- Use least-privilege RBAC and separate namespaces (`secret.md:42-48, 667-674`).
- Anyone who can create Pods **or Deployments** in a namespace can read every Secret in it and act as any ServiceAccount there (`secret.md:38-40`; `concepts/security/rbac-good-practices.md:102-108`).

Remove the plaintext-equivalent Secrets from Git, rotate them, and consider an external secret store (`secret.md:47`).

### 9. Storage reclaim

- A dynamically provisioned PV gets its StorageClass's `reclaimPolicy` at creation. The default is `Delete` (`concepts/storage/storage-classes.md:126-135`).
- Changing the class afterwards is not documented to update existing PVs; this is an inference (**N**). The docs say that if the class was wrong, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`).
- **Retain:** After the PVC is deleted, the PV becomes Released and its data stays. Reclaiming it is a manual job (`:185-198`).
- **Delete:** Removes both the PV and the backing storage asset (`:201-205`).
- **StatefulSet:** Deleting or scaling down a StatefulSet does *not* delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). `persistentVolumeClaimRetentionPolicy` can change that for `whenDeleted` and `whenScaled` only; node-failure replacement Pods keep their PVC (`:391-423`).
- Deleting a PVC is what triggers the PV's reclaim policy.

For database data, use `Retain`, and patch the existing PVs individually.

### 10. Prioritized rollout and validation checklist

1. Encrypt Secrets at rest, move them out of Git, rotate them, and tighten RBAC, including who can create Pods and Deployments (Q8).
2. Set storage to `Retain` and patch the existing PVs (Q9).
3. Set CPU and memory requests and a memory limit, then enable the HPA with a minimum of 6 or more (Q5–6).
4. Add startup, readiness and liveness probes. Size the startup budget from measured startup times (Q3).
5. Use `maxUnavailable: 0`, `maxSurge: 1`, `minReadySeconds`, and a PDB with `minAvailable: 5` plus `AlwaysAllow` (Q1).
6. Add zone and host spread constraints with `matchLabelKeys` (Q2).
7. Add `preStop` and size `terminationGracePeriodSeconds` from measured request times (Q4).
8. Confirm the CNI enforces policy, then apply default-deny and the allow rules, including DNS (Q7).
9. Game-day tests: drain a node, kill a node, run a rollout under load, simulate losing a zone.

**Limits that need application or cluster validation (not guaranteed by these docs):**
- **Draining in-flight requests:** Whether long requests finish within the grace period depends on the application (`pod-lifecycle.md:572-577`).
- **Surviving a zone outage:** Spare capacity in the remaining zones, and Pending behaviour under `DoNotSchedule` (`topology-spread-constraints.md:605-620`).
- **NetworkPolicy:** Enforcement timing and CNI support, including DNS reachability (`network-policies.md:45-49, 380-392`).
- **Provider-driven voluntary disruptions:** Their frequency and whether they use the Eviction API (`disruptions.md:81-89, 107-109`).
- **HPA timing:** How quickly scaling reacts given slow startup and the CPU initialization window (`horizontal-pod-autoscale.md:168-178`).
- **Database behaviour:** Failover and connection limits when replicas surge to 7 or more Pods. These docs do not cover this at all.