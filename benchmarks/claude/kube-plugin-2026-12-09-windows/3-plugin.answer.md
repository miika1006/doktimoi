Status: research done; writing the memo now.

# Decision memo: API Deployment production design (Kubernetes v1.32 docs only)

**Verdict: do not approve as proposed.** Five of the choices conflict with each other or are unsafe: `minAvailable: 5` with `maxUnavailable: 2`, the unvalidated 30 s grace period, default-allow networking, Secrets kept in Git with only base64, and the default `Delete` reclaim policy.

Each finding is tagged: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs.

---

### 1. Does the PDB keep five replicas available?

**No, not in all three cases.**

- **Node failure.** This is an involuntary disruption (`concepts/workloads/pods/disruptions.md:21-34`). A PDB cannot prevent it, although it does count against the budget **[G]** (`disruptions.md:130-131`).
- **Node drain.** This is voluntary. `kubectl drain` uses the Eviction API, which respects the PDB and retries rejected evictions **[G]** (`disruptions.md:107-121`). An eviction is allowed only if at least 5 healthy Pods remain afterwards (`tasks/run-application/configure-pdb.md:106-146`). With 6 replicas, one eviction is allowed at a time. Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:61-65`).
- **Rolling update.** Deployments "are not limited by PDBs when doing rolling upgrades" **[G]** (`disruptions.md:133-136`). With `maxUnavailable: 2`, only 4 of 6 Pods are guaranteed available during the update (`concepts/workloads/controllers/deployment.md:1189-1199`). That breaks the five-replica goal.

**Recommendation [C]:** use `maxUnavailable: 0` with `maxSurge: 1`. `maxUnavailable` may be 0 when `maxSurge` is not 0 (`deployment.md:1201-1206`). Consider `unhealthyPodEvictionPolicy: AlwaysAllow` so a crash-looping Pod cannot block drains (`disruptions.md:138-141`; `configure-pdb.md:242-278`). Keep `minAvailable` below the replica count: setting it equal to the replica count means a drain never completes (`configure-pdb.md:157-161`).

### 2. Zone spreading

- `topologyKey: topology.kubernetes.io/zone` makes each zone a domain (`concepts/scheduling-eviction/topology-spread-constraints.md:116-121`).
- `maxSkew` is the largest allowed difference between a domain's Pod count and the global minimum (`:83-93`).
- `DoNotSchedule` (the default) refuses placements that would break the skew. `ScheduleAnyway` only prefers placements that reduce skew (`:123-125`).
- The scheduler never makes the spread *more* imbalanced, but it can stay imbalanced (`reference/kubernetes-api/workload-resources/pod-v1.md:230-235`).

**Recommendation [C]:** `maxSkew: 1`, zone key, `DoNotSchedule`, `labelSelector` set to the app labels, and `matchLabelKeys: [pod-template-hash]` so each rollout revision is counted separately (`:137-150`). Optionally add a hostname constraint with `ScheduleAnyway`.

**When a zone is unavailable [N/G]:**
- The constraints are not re-enforced when Pods are removed (`:605-608`).
- Zones are discovered only from existing nodes. A zone with zero nodes is not considered until it has a node again (`:614-623`).
- With `DoNotSchedule`, replacement Pods may stay Pending if no placement satisfies the skew. This is an inference from `:123-124`; validate it.
- `minDomains` treats the global minimum as 0 when fewer domains are eligible (`:108-111`).

### 3. Probes for slow startup

- **Startup probe [C]:** set `failureThreshold × periodSeconds` to cover the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **Other probes begin** only after the startup probe succeeds. All other probes are disabled until then (`concepts/workloads/pods/pod-lifecycle.md:494-497`), and liveness and readiness delays do not start until then either (`configure-liveness-readiness-startup-probes.md:398-402`).
- **Traffic stops** when the readiness probe fails `failureThreshold` times. The Pod's `Ready` condition becomes false and its IP is removed from the Service endpoints (`configure-liveness-readiness-startup-probes.md:419-423`; `pod-lifecycle.md:486-491`).
- **A container restarts** when the liveness probe or startup probe fails `failureThreshold` times (`configure-liveness-readiness-startup-probes.md:413-418`).
- **Readiness design:** a readiness probe can also check required back-end services such as the database. The liveness probe should check only the app itself (`pod-lifecycle.md:525-529`). Giving liveness a higher `failureThreshold` than readiness takes the Pod out of traffic before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).

### 4. Termination order

1. The Pod is marked Terminating. The grace-period clock starts **before** `preStop` runs (`pod-lifecycle.md:584-597`; `pod-v1.md:1699-1700`).
2. `preStop` runs. If it is still running when the grace period ends, the kubelet grants a one-off 2 s extension (`pod-lifecycle.md:598-603`).
3. SIGTERM is sent to PID 1 of each container (`pod-lifecycle.md:605-610`).
4. At the same time as step 1, the endpoint is marked terminating with `ready=false`, so load balancers stop sending regular traffic. The `serving` condition still allows draining (`pod-lifecycle.md:612-631`; `concepts/services-networking/endpoint-slices.md:86-124`).
5. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:636-640`).

**Is 30 s guaranteed to finish requests?** No **[N]**. 30 s is only the default, and the docs require raising `terminationGracePeriodSeconds` when `preStop` needs longer (`pod-lifecycle.md:594-603`). Set it to at least `preStop` time plus the longest request time, and measure both. Evictions honor this setting (`disruptions.md:143-145`).

### 5. Resources

- **Requests** are not caps (`concepts/configuration/manage-resources-containers.md:27-34`).
- **CPU limits** are enforced by throttling (`:43-46`).
- **Memory limits** are enforced reactively by OOM kills under memory pressure (`:48-54`).
- A limit set without a request becomes the request (`:62-67`).
- CPU limits can affect autoscaling, and a memory limit above the request can expose the node to OOM (`concepts/security/security-checklist.md:142-152`).
- **HPA effect:** if any container lacks a CPU request, Pod CPU utilization is undefined and the HPA takes no action on that metric **[G]** (`tasks/run-application/horizontal-pod-autoscale.md:89-102`). Set CPU requests on every container, including sidecars.
- **Prerequisite [P]:** a separately launched Metrics Server (`:114-118`).

### 6. HPA behavior

- **Formula:** `ceil(current × currentMetric / desiredMetric)`, with no action within a 0.1 tolerance (`horizontal-pod-autoscale.md:129-153`).
- **Excluded Pods:** Pods being deleted are ignored and failed Pods are discarded. Pods with missing metrics are set aside, and so are not-yet-ready Pods when scaling on CPU (`:155-169`).
- **Readiness windows:** controlled by `--horizontal-pod-autoscaler-initial-readiness-delay` (default 30 s) and `cpu-initialization-period` (default 5 min) (`:171-184`). Slow startup interacts with both.
- **Missing metrics:** these Pods are assumed to use 100% of target on scale-down and 0% on scale-up. Not-yet-ready Pods are assumed at 0% on scale-up. If this reverses the direction or lands within tolerance, the HPA does nothing (`:189-202`).
- **Multiple metrics:** if a scale-down is suggested while some metric cannot be fetched, the scale-down is skipped (`:204-211`).
- **Downscale stabilization:** default window is 300 s, using the highest recommendation in that window (`:213-218`, `:455-483`).

For these reasons, actual scaling can differ from the raw ratio. HPA `minReplicas` must also stay above the PDB floor. That is an inference; the docs do not state it.

### 7. Least-privilege networking

- **Isolation:** Pods are non-isolated by default. A policy that selects a Pod and lists `Ingress` or `Egress` in `policyTypes` isolates it in that direction, and the allow lists then combine **additively** (union, no conflicts) (`concepts/services-networking/network-policies.md:51-77`).
- **Both ends:** a connection is allowed only if the source's egress **and** the destination's ingress both allow it (`:79-81`).
- **Plan [C]:** start with default deny-all for ingress and egress (`:234-262`). Then allow ingress from the ingress or client Pods to the API port, and egress to the database's IP or Pod on its port.
- **DNS:** the docs show `kube-dns` in `kube-system` on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:158-171`). That DNS needs an explicit egress allow under egress isolation is inferred from `network-policies.md:59-65`. No documented DNS policy example was found **[N]**.
- **CNI prerequisite [P]:** without a plugin that implements NetworkPolicy, the objects have no effect (`network-policies.md:45-49`).
- **Protocols:** only TCP, UDP and SCTP are guaranteed. Behavior for ICMP and similar protocols is undefined (`:264-280`).

### 8. Secrets

Base64 is not protection.
- Secrets are stored **unencrypted in etcd by default**. Anyone with API or etcd access can read them (`concepts/configuration/secret.md:34-41`).
- **Required steps:** encryption at rest, least-privilege RBAC, limiting Secret access to specific containers, and considering an external secret store (`secret.md:43-50`; `tasks/administer-cluster/encrypt-data.md:1-32`; `tasks/administer-cluster/securing-a-cluster.md:251-265`). Encryption at rest does not cover mounted volumes (`encrypt-data.md:22-32`).
- **Why Pod creation matters:** anyone who can create Pods or Deployments in the namespace can mount any Secret there and use any ServiceAccount (`secret.md:38-41`; `concepts/security/rbac-good-practices.md:100-120`; `reference/access-authn-authz/authorization.md:348-376`).
- **Git:** the docs do not address Secrets in Git **[N]**. By inference from the above, remove plaintext or base64 Secret manifests from Git.

### 9. Storage reclaim

- **Inherited policy:** dynamically provisioned PVs take the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`).
- **Delete** removes the PV and the backing storage asset (`concepts/storage/persistent-volumes.md:201-210`).
- **Retain** leaves the PV "Released". The data stays on the volume, and an administrator must clean it up and remove the asset manually (`:185-199`).
- **Changing the StorageClass:** the docs say a PV "must be edited or patched after it is created" if the class policy was wrong (`:205-210`). This implies existing PVs keep their own policy. The docs do not explicitly describe what an edit to the StorageClass does **[N]**.
- **PVC deletion vs. StatefulSet:** deleting a PVC triggers the PV reclaim policy. PVC removal is postponed while a Pod still uses the claim (`:123-135`). StatefulSet `persistentVolumeClaimRetentionPolicy` `whenDeleted` and `whenScaled` both default to `Retain` (PVCs are kept); `Delete` removes them (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-142`). These policies apply only to StatefulSet deletion or scale-down, not to node-failure replacement (`concepts/workloads/controllers/statefulset.md:417-421`).

**Recommendation [C]:** use `Retain` for database storage.

### 10. Prioritized checklist

1. **Secrets:** enable encryption at rest, remove Secrets from Git, apply least-privilege RBAC including on Pod and Deployment creation, and audit ServiceAccounts.
2. **Storage:** set the StorageClass to `Retain` and patch existing PVs. Verify `persistentVolumeClaimRetentionPolicy`.
3. **Rollout:** `maxUnavailable: 0`, `maxSurge: 1`. PDB `minAvailable: 5` with `AlwaysAllow`. Test a drain.
4. **Probes:** startup probe sized to measured worst-case startup. Separate readiness and liveness checks.
5. **Termination:** `preStop` plus a grace period sized to measured request length. Verify draining via `serving`.
6. **Resources and HPA:** CPU requests on every container, Metrics Server installed, and stabilization behavior reviewed.
7. **Zone spread:** `maxSkew: 1`, `DoNotSchedule`, `matchLabelKeys`. Run a zone-loss drill.
8. **Network:** confirm the CNI enforces NetworkPolicy, apply default deny, then add allows for clients, DB and DNS. Test both directions.

**Limits still to validate (not guaranteed by these docs):**
- Whether the longest real request finishes within the grace period.
- Whether the CNI actually enforces policies, including DNS behavior.
- Zone-failure capacity and scheduling under `DoNotSchedule`.
- Actual startup time compared with the startup-probe budget and the HPA readiness windows.
- How the database handles connection churn and failover.
- Whether node autoscalers respect topology domains (`topology-spread-constraints.md:620-623`).