I have enough sourced evidence for all ten questions, so here is the memo.

---

# Decision memo: production design review for the six-replica API (Kubernetes v1.32 docs)

**Verdict:** Don't approve it as proposed. Three parts conflict with what the documents say: `maxUnavailable: 2` against `minAvailable: 5`, default-allow networking, and base64 Secrets in Git. The 30-second grace period and the storage reclaim settings are configuration choices that still need checking against real workloads, not guarantees. All paths below are relative to `docs/`.

Labels used: **[G]** documented guarantee or behaviour · **[C]** configuration choice · **[P]** prerequisite · **[N]** not established by these docs · **[Inference]** my reasoning, not quoted from a source.

## 1. Does the PDB guarantee five replicas?

No, in none of the three cases.

- **Node failure:** **[G]** A PDB "does not truly guarantee" that the set number of Pods stays up. A node failure while the set is at its minimum takes it below the budget, because a PDB only protects against voluntary evictions (`tasks/run-application/configure-pdb.md:145-152`). Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:129-130`).
- **Node drain:** **[G]** `kubectl drain` goes through the Eviction API, which respects the PDB. Rejected evictions are retried until they succeed or a timeout is reached (`disruptions.md:107-116`). With `minAvailable: 5`, evictions are allowed only while 5 or more *healthy* Pods remain (`configure-pdb.md:129-130`). "Healthy" means the Pod's `Ready` condition is `True` (`configure-pdb.md:236-240`). **[G]** Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:63-66`). **[C]** The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy so that misbehaving Pods can't block drains (`disruptions.md:137-140`; `configure-pdb.md:242-275`).
- **Rolling update:** **[G]** Pods removed by a rolling upgrade count against the budget, but "workload resources (such as Deployment and StatefulSet) are not limited by PDBs when doing rolling upgrades" (`disruptions.md:132-135`). `maxUnavailable` sets the most Pods that can be unavailable during the update (`concepts/workloads/controllers/deployment.md:1190-1201`). So `maxUnavailable: 2` allows the Deployment to drop to 4 available Pods, below the PDB's 5.

**Recommendation [C]:** Use `maxUnavailable: 0` with `maxSurge: 1` (or 2). `maxSurge` can't be 0 when `maxUnavailable` is 0 (`deployment.md:1203-1208`). Plan capacity for terminating Pods too: they aren't counted as available, so the Deployment can use more resources than `replicas + maxSurge` until their grace period ends (`deployment.md:327-332`). Consider switching the PDB to `maxUnavailable: 1`, which the docs recommend because it follows replica-count changes (`configure-pdb.md:170-172`). That matters here because the HPA changes the replica count.

## 2. Zone spreading

- **[C]** Use `topologyKey: topology.kubernetes.io/zone`, where each zone is one domain (`reference/kubernetes-api/workload-resources/pod-v1.md:225`), with `maxSkew: 1` and a `labelSelector` that matches the API Pods.
- **maxSkew [G]:** With `DoNotSchedule`, `maxSkew` is the largest allowed difference between a zone's matching-Pod count and the global minimum. With `ScheduleAnyway`, it only raises the priority of zones that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:82-93`).
- **DoNotSchedule vs ScheduleAnyway [G]:** `DoNotSchedule` (the default) leaves a Pod unscheduled if it would break the constraint. `ScheduleAnyway` schedules it anyway and prefers lower-skew nodes (`topology-spread-constraints.md:124-126`). That preference is weighed together with other scheduling priorities (`:349-354`).
- **[C]** Add `matchLabelKeys: [pod-template-hash]` so that each rollout revision is spread separately (`:136-149`).
- **When a zone is unavailable:**
  - **[G]** The constraints aren't guaranteed to stay satisfied after Pods are removed (`:605-610`).
  - **[G]** Zones are discovered from existing nodes, so a zone with no nodes isn't considered at all (`:613-619`).
  - **[G]** `minDomains` treats the global minimum as 0 when fewer eligible domains exist than required (`:95-117`).
  - **[Inference]** With `DoNotSchedule`, replacement Pods for a lost zone may stay Pending once the surviving zones reach the skew limit. `ScheduleAnyway` trades even spread for schedulability.
  - **[N]** The docs reviewed don't describe exactly how the skew is calculated when a zone's nodes still exist but are NotReady.

## 3. Probes for slow startup

- **[C]** Add a `startupProbe` whose `failureThreshold × periodSeconds` covers the *worst-case* startup time (for example 30 × 10 s = 300 s). Pair it with a `livenessProbe` that checks for deadlocks and a separate `readinessProbe` (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **When the other probes begin [G]:** "All other probes are disabled if a startup probe is provided, until it succeeds" (`concepts/workloads/pods/pod-lifecycle.md:494-498`; `configure-liveness-readiness-startup-probes.md:32-36`).
- **When the container restarts [G]:** A failing startup or liveness probe makes the kubelet kill the container, which then follows its restart policy (`pod-lifecycle.md:480-484, 494-498`). A startup probe that never succeeds kills the container after the probe budget runs out (`configure-liveness-readiness-startup-probes.md:344-347`).
- **When traffic stops [G]:** A failing readiness probe removes the Pod's IP from all matching Services (`pod-lifecycle.md:486-491`). **[C]** Give liveness a higher `failureThreshold` than readiness, so a Pod is taken out of traffic before it is killed (`configure-liveness-readiness-startup-probes.md:21-23`).

## 4. Termination order and the 30-second grace period

1. **[G]** The Pod is marked Terminating with a deadline. If a `preStop` hook exists, the kubelet runs it. The default grace period is 30 s. If the hook is still running when the period expires, the kubelet grants one extra 2 s (`pod-lifecycle.md:584-602`).
2. **[G]** The grace-period countdown starts *before* `preStop` runs (`pod-v1.md:1702`).
3. **[G]** Next, TERM is sent to process 1 in each container (`pod-lifecycle.md:604-610`).
4. **[G]** When the grace period expires, SIGKILL is sent to anything still running (`pod-lifecycle.md:636-640`).
5. **[G]** In parallel, the endpoints stay in EndpointSlices with `ready=false` and `terminating=true`. `serving` still reports actual readiness, so load balancers can drain connections (`pod-lifecycle.md:612-632`; `concepts/services-networking/endpoint-slices.md:86-117`).

**Is 30 s enough?** No guarantee. `preStop` and the application's own shutdown share the same 30 s. **[N]** How long requests run, and whether in-flight requests finish, is up to the application; the docs don't establish it. **[C]** Set `terminationGracePeriodSeconds` above the longest request time plus the `preStop` time. Evictions honour this setting (`disruptions.md:142-144`).

## 5. Resources

- **CPU limits [G]:** Enforced by throttling, as a hard limit.
- **Memory limits [G]:** Enforced by OOM kills, reactively: a container can go over its limit and only be killed once the kernel detects memory pressure (`concepts/configuration/manage-resources-containers.md:43-53`).
- **Limit without a request [G]:** The limit is copied into the request (`:62-66`).
- **Security guidance [G]:** CPU limits "can have unintended effects on auto-scaling features". Setting a memory limit higher than the request can expose the whole node to OOM issues (`concepts/security/security-checklist.md:143-152`).
- **Missing CPU requests and the HPA [G]:** If any container lacks the relevant request, the Pod's CPU utilization isn't defined and the HPA "will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **[C]** Set CPU and memory requests on every container, including sidecars.

## 6. How the HPA behaves

- **Not-yet-ready Pods [G]:** Pods that are terminating or failed are ignored. Pods missing metrics, or (for CPU) not yet ready, are set aside. Readiness is judged with defaults of a 30 s initial-readiness delay and a 5 min CPU initialization period (`horizontal-pod-autoscale.md:150-178`).
- **Missing metrics [G]:** Missing Pods are assumed to use 100% of the target when scaling down and 0% when scaling up. Not-yet-ready Pods are assumed to use 0% during scale-up.
- **Why scaling differs from the raw ratio [G]:** After those assumptions the ratio is recalculated. If it reverses direction or falls inside the tolerance (default 0.1), nothing happens. The status shows the *original* utilization (`:180-202`, `:144-146`).
- **Downscale stabilization [G]:** The default window is 300 s; scale-up has none and is capped by its policies (`:455-486`).
- **[Inference]** Slow startup together with these readiness windows means scale-up will lag behind load spikes.

## 7. Least-privilege networking

- **[P]** A NetworkPolicy has no effect unless the network plugin enforces it (`concepts/services-networking/network-policies.md:45-49`).
- **Ingress/egress isolation [G]:** Pods are non-isolated by default in both directions. A Pod becomes isolated in a direction when a policy that selects it lists that direction in `policyTypes`. Allowed traffic then combines additively, reply traffic is allowed implicitly, and ingress from the Pod's own node is always allowed. Policies don't conflict; the result is their union. A connection needs **both** egress allowed on the source and ingress allowed on the destination (`:51-81`).
- **[C]** Apply a default deny for all ingress and egress per namespace (`:254-262`; `security-checklist.md:54-58`). Then allow ingress to the API port from the client or ingress controller only, and egress to the database on its port.
- **[G]** Deny rules are only guaranteed for TCP, UDP and SCTP (`network-policies.md:264-279`).
- **[N] DNS:** The page has no line containing "DNS" (exact search, no match). The DNS egress rule needs to be designed and tested against the cluster's DNS setup.
- **[G]** Source-IP rewriting may happen before or after policy processing (`:193-203`).

## 8. Secrets

- **Base64 is not protection [G]:** A base64 value is "obscured but not secret" (`concepts/configuration/secret.md:303-305`).
- **Storage and access [G]:** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them (`secret.md:35-39`).
- **Required steps [G]:** Enable encryption at rest, use least-privilege RBAC, limit Secret access to specific containers, and consider external Secret stores (`secret.md:42-48`).
- **Encryption-at-rest caveats [G]:** A raw key in `EncryptionConfig` only "moderately" improves security; KMS is preferred (`tasks/administer-cluster/encrypt-data.md:355-367`).
- **Why permission to create Pods matters [G]:** Anyone who can create Pods, or a Deployment, in a namespace can read every Secret there (`secret.md:39-41`). They can also use any ServiceAccount's permissions in that namespace (`concepts/security/rbac-good-practices.md:100-120`).
- **Decision:** Base64 Secrets committed to Git are effectively plaintext. Remove them.

## 9. Storage reclaim policy

- **[G]** Dynamically created PVs take the StorageClass's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`).
- **[G]** If the class doesn't match what you need, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`). **[Inference]** So changing the class doesn't rewrite existing PVs; each PV has to be patched.
- **[N]** The task page `change-pv-reclaim-policy` isn't in the corpus.
- **Retain [G]:** Deleting the PVC leaves the PV "Released" with its data intact. Reuse and deletion are manual (`persistent-volumes.md:185-199`).
- **Delete [G]:** Removes both the PV and the backing storage (`:201-205`).
- **[G]** A PVC that a Pod is using isn't removed until that use ends (`:123-137`).
- **StatefulSet vs PVC deletion [G]:** Deleting or scaling down a StatefulSet does *not* delete its volumes (`concepts/workloads/controllers/statefulset.md:47-53`). The exception is when `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) is set to `Delete`. That field requires the `StatefulSetAutoDeletePVC` feature gate, and node-failure replacement keeps the PVC (`statefulset.md:387-422`).
- **[Inference]** Deleting a PVC directly is what triggers the reclaim policy.
- **[C]** Use `Retain` for database volumes.

## 10. Prioritized rollout and validation checklist

1. Remove the Secrets from Git and rotate them. Enable encryption at rest (KMS preferred) and verify it. Tighten RBAC for Secrets *and* for creating Pods or workloads (§8).
2. Confirm the network plugin enforces NetworkPolicy. Apply default deny, then allow ingress, database egress and DNS. Test both ends of each connection (§7).
3. Set the Deployment to `maxUnavailable: 0` with `maxSurge ≥ 1`. Change the PDB to `maxUnavailable: 1` with `AlwaysAllow` (§1).
4. Add the startup, readiness and liveness probes. Size the grace period and `preStop` to the longest request (§3–4).
5. Set requests on every container. Avoid tight CPU limits on the autoscaled container (§5–6).
6. Add zone spread constraints (`maxSkew: 1`, `matchLabelKeys`). Choose `DoNotSchedule` or `ScheduleAnyway` deliberately (§2).
7. Switch database storage to `Retain` and patch the existing PVs (§9).
8. Validate with a drain test, a rollout under load, a scale event and a simulated zone loss.

**Limits these docs don't guarantee and that still need validation:**

- **Request completion:** whether long requests finish within the grace period (§4).
- **Network enforcement and DNS:** that the CNI enforces policy, including the DNS egress rule and source-IP handling (§7).
- **Zone loss:** scheduling and capacity when a zone is lost, and whether the node autoscaler is aware of zones (§2).
- **Startup time:** the real worst-case startup, which the startup probe and HPA timing depend on (§3, §6).
- **Provider disruptions:** what voluntary disruptions the cluster provider triggers on its own (`disruptions.md:59-61`).
- **Database behaviour:** connection limits and database behaviour during surges. The documents don't cover this.