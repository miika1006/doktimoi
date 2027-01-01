# Decision memo: six-replica, three-zone API on Kubernetes v1.32

**Recommendation:** Do not approve the design as proposed. Three parts conflict with what the documentation guarantees: `maxUnavailable: 2` against `minAvailable: 5`, default-allow networking, and base64-only Secrets in Git. The 30-second grace period, CPU-based HPA and storage reclaim settings each depend on configuration you have to check. Citations are paths under `docs/` with line ranges.

**Labels used below:** **G** = documented guarantee; **C** = configuration choice; **P** = prerequisite; **N** = not established by these docs.

---

### 1. PDB `minAvailable: 5`

With 6 replicas, this PDB allows exactly one voluntary eviction at a time. The intended count comes from the workload's `.spec.replicas` (`concepts/workloads/pods/disruptions.md:118-128`).

- **Node failure:** This is an involuntary disruption. A PDB "cannot" prevent it, but it counts against the budget (**G**, `disruptions.md:130-131`). Losing a node with two Pods leaves you at 4. Further drains will then block.
- **Node drain:** `kubectl drain` uses the Eviction API. Evictions that would break the budget are rejected and retried until a timeout (**G**, `disruptions.md:107-116`, worked example at `:195-223`). Limits on this:
  - Deleting Pods or Deployments directly bypasses PDBs (`disruptions.md:62-65`).
  - Preemption respects PDBs only "best effort" (`concepts/scheduling-eviction/pod-priority-preemption.md:230-238`).
  - Setting `unhealthyPodEvictionPolicy: AlwaysAllow` is recommended so misbehaving Pods don't stall drains (`disruptions.md:138-141`).
- **Rolling update:** Deployments "are not limited by PDBs" during rolling upgrades. The workload's own strategy decides (**G**, `disruptions.md:133-136`). With `maxUnavailable: 2`, availability can drop to 4 of 6, which violates the intent of the PDB.

**Recommended rollout (C):** `maxUnavailable: 0` and `maxSurge: 1`. The two fields cannot both be 0, and surge rounds up (`concepts/workloads/controllers/deployment.md:1191-1211`). This keeps 6 available Pods during updates. It needs spare capacity for one extra Pod (**P**).

### 2. Zone spreading

Use `topologyKey: topology.kubernetes.io/zone`, because each zone is a domain of that key (`reference/kubernetes-api/workload-resources/pod-v1.md:224-226`). Set `maxSkew: 1` so the spread is 2/2/2.

- **`DoNotSchedule` (the default):** `maxSkew` is a hard cap on the difference from the global minimum. A Pod that would break it is not scheduled (`concepts/scheduling-eviction/topology-spread-constraints.md:82-91,124-126`; example at `pod-v1.md:222`).
- **`ScheduleAnyway`:** This only prefers placements that reduce skew (`topology-spread-constraints.md:92-93,126`).
- **Rollouts:** Add `matchLabelKeys: [pod-template-hash]` so skew is computed per revision (`topology-spread-constraints.md:134-159`).

**Zone outage:**
- Domains are discovered from existing nodes. A zone with no nodes "won't be considered" (`topology-spread-constraints.md:614-619`).
- Nothing rebalances Pods after removal (`:607-611`).
- **N:** The docs don't spell out what happens to replacement Pods when a zone's nodes exist but are unusable. With `DoNotSchedule`, you could reasonably expect them to stay Pending. Test this.
- Losing one zone removes 2 Pods, leaving 4, which is below the PDB.

**C:** Either set `DoNotSchedule` for zones and keep per-zone headroom, or use `ScheduleAnyway` if staying available matters more than even spread.

### 3. Probes for slow startup

- **`startupProbe`:** Point it at the liveness endpoint. Set `failureThreshold × periodSeconds` above your worst-case startup time; the `periodSeconds` default is 10s (`concepts/workloads/pods/pod-lifecycle.md:544-557`).
- **When the other probes begin:** All other probes are disabled until the startup probe succeeds. If it fails, the container is killed (**G**, `pod-lifecycle.md:492-497`; `reference/.../pod-v1.md:1028`).
- **When traffic stops:** When readiness fails, the Pod's IP is removed from Service endpoints. Before the initial delay, readiness is `Failure` (`pod-lifecycle.md:485-490`). Readiness probes run for the container's whole lifetime (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:361`).
- **When a container restarts:** When liveness fails, the kubelet kills the container and applies its restart policy (`pod-lifecycle.md:479-483`).
- **Database checks:** A readiness probe that also checks required back-ends is a documented option (`:524-528`). Whether to include the database in it is **N** for your failure modes; validate it.

### 4. Termination

The sequence is (`pod-lifecycle.md:572-645`):

1. The Pod is marked Terminating with its grace period, and the clock starts.
2. `preStop` runs inside that grace period. If it overruns, there is a single 2-second extension.
3. SIGTERM goes to PID 1, or the image's STOPSIGNAL if set. Across containers the order is arbitrary.
4. In parallel, endpoints stay in EndpointSlices with `terminating` status and `ready=false`, so load balancers stop sending regular traffic. `serving` shows actual readiness during draining.
5. When the grace period expires, remaining processes get SIGKILL and the Pod object is removed.

Evictions honor `terminationGracePeriodSeconds` (`disruptions.md:143-145`).

**Is 30 seconds enough?** It is not guaranteed. 30s is only the default (`pod-lifecycle.md:594`), and the docs say to raise it if `preStop` needs more time (`:598-601`). **C:** Set it to at least `preStop` duration plus the longest request time plus shutdown time. Whether requests actually finish is **N** and must be measured.

### 5. Resources

- **Requests** drive scheduling and are reserved for the container (`concepts/configuration/manage-resources-containers.md:18-23`).
- **CPU limits** are enforced by throttling, a hard cap (`:43-46`).
- **Memory limits** are enforced reactively by OOM kills under memory pressure (`:48-53`).
- If only a limit is set, the request is copied from the limit (`:63-66`).
- **HPA:** Utilization is a percentage of the request. If any container lacks a CPU request, utilization is undefined and "the autoscaler will not take any action" (**G**, `tasks/run-application/horizontal-pod-autoscale.md:89-102`).

**C:** Set CPU requests on every container, including sidecars. Set memory limits. Treat a CPU limit as a deliberate throttling choice.

### 6. HPA behaviour

- **Control loop:** The HPA runs every 15s by default. It computes `ceil(current × metric/target)` and skips scaling within a 0.1 tolerance (`horizontal-pod-autoscale.md:76-80,131-147`).
- **Pods set aside or ignored:**
  - Pods being deleted are ignored, and failed Pods are discarded.
  - Pods with missing metrics are set aside.
  - For CPU, not-yet-ready Pods are also set aside. The defaults here are a 30s initial-readiness delay and a 5-minute CPU initialization period (`:153-178`).
- **Conservative recompute:** Missing Pods are counted as 100% for scale-down and 0% for scale-up. Not-yet-ready Pods are counted as 0% on scale-up. If the recompute reverses direction or lands within tolerance, the HPA does nothing (`:183-197`). Status still reports the raw average (`:199-202`).
- **Multiple metrics:** If one metric errors while others suggest scale-down, scaling is skipped (`:204-209`).
- **Default downscale window:** 300s, using the highest desired state in that window. Scale-up has no window and adds at most 4 Pods or 100% every 15s (`:448-453,461-486`).
- **Slow startup:** This dampens scale-up, so set `minReplicas` with headroom (**C**).
- **P:** Metrics Server must be launched separately (`:113-118`).

### 7. Network least privilege

- **Isolation:** A Pod is isolated for ingress or egress only when some policy selects it with that `policyType`. Allowed traffic is then the union of the policies, and reply traffic is implicit (`concepts/services-networking/network-policies.md:53-77`).
- **Both ends:** The source's egress and the destination's ingress must both allow a connection (`:79-81`).
- **Starting point:** Apply namespace default-deny for ingress and egress (`:254-262`). Then add:
  - ingress from the Service's clients to the API port;
  - egress from the API to the database port;
  - egress to DNS, which is `kube-dns` on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:160-173`).

  Default-deny egress blocks all egress (`network-policies.md:234-242`). The docs I found don't call out DNS explicitly (**N**). Including it is my inference.
- **Limits:**
  - Node-originated traffic is always allowed (`:35-36,70-72`).
  - Only TCP, UDP and SCTP are guaranteed to be filtered (`:275-279`).
- **P:** You need a CNI that enforces NetworkPolicy; otherwise policies "will have no effect" (`:45-49`; `concepts/security/multi-tenancy.md:232-233`).

### 8. Secrets

Base64 is the data format, not protection. Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. Anyone who can create Pods, or indirectly Deployments, in the namespace can read any Secret there (**G**, `concepts/configuration/secret.md:35-41`).

**Required:**
- **Encryption at rest (P):** Without `--encryption-provider-config`, or with `identity` first in the provider list, nothing is encrypted (`tasks/administer-cluster/encrypt-data.md:53-66`). This covers API data only, not mounted volumes (`:21-32`).
- **Least-privilege RBAC:** `get`, `list` and `watch` all reveal contents (`concepts/security/rbac-good-practices.md:95-98`). Permission to create workloads implicitly grants the namespace's Secrets, PVs and ServiceAccount privileges (`:100-108`).
- **Limit exposure:** Restrict Secrets to specific containers and consider external stores (`secret.md:42-48`).

Keeping encoded Secrets in Git is not addressed by these docs (**N**); treat it as plaintext exposure.

### 9. Storage reclaim

- **Where the policy comes from:** A StorageClass's `reclaimPolicy` is applied when a PV is dynamically provisioned, and defaults to `Delete` (`concepts/storage/storage-classes.md:34-36,126-135`).
- **Changing the class:** Existing PVs keep their policy. The docs say a PV "must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:205-210`). The linked change-reclaim-policy task is not in this corpus (**N**).
- **Dynamically provisioned PVs** default to `Delete` (`reference/kubernetes-api/config-and-storage-resources/persistent-volume-v1.md:120`).
- **Retain:** Deleting the PVC leaves the PV "Released" and the data in place, and cleanup is manual (`persistent-volumes.md:185-199`).
- **Delete:** Deleting the PVC removes both the PV and the external storage asset (`:201-205`).
- **StatefulSet vs PVC deletion:** Deleting a StatefulSet or scaling it down affects PVCs only through `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`). The default is `Retain`, and the docs say the feature gate must be enabled (`concepts/workloads/controllers/statefulset.md:387-423`). A Pod replaced after node failure keeps its PVC (`:417-421`). PVC deletion itself is what triggers the PV reclaim policy.

**C:** Use `Retain` for the database volumes.

### 10. Prioritized rollout and validation checklist

1. Move Secrets out of Git, confirm encryption at rest, and tighten RBAC, including who can create workloads (§8).
2. Confirm the CNI enforces NetworkPolicy. Apply default-deny plus allow rules for clients, the database and DNS, then test connections from both ends (§7).
3. Set `maxUnavailable: 0`, `maxSurge: 1`, keep `minAvailable: 5`, and add `unhealthyPodEvictionPolicy: AlwaysAllow` (§1).
4. Add zone topology spread and reserve capacity for surge and zone loss (§2).
5. Tune the startup, readiness and liveness probes from measured startup time (§3).
6. Set `terminationGracePeriodSeconds` and `preStop` from measured request lengths, and check endpoint draining (§4).
7. Set CPU requests on every container, confirm Metrics Server is running, and choose `minReplicas` and the downscale window (§5–6).
8. Patch existing database PVs to `Retain` and check StatefulSet retention settings (§9).
9. Run drills: drain a node, fail a zone, do a rolling update under load, and force a scale-up.

**Limits these docs do not guarantee and that need validation:**
- That long requests finish within the grace period (`pod-lifecycle.md:596-601`).
- That zones have capacity to reschedule Pods, and that drains can finish (`disruptions.md:212-223`; `topology-spread-constraints.md:614-619`).
- That the CNI enforces policy, including on non-L4 protocols (`network-policies.md:45-49,275-279`).
- That PDBs hold under preemption (`pod-priority-preemption.md:234-238`).
- That the storage plugin supports `Delete` and cleans up as expected (`persistent-volumes.md:203`).
- That the HPA reacts fast enough for slow-starting Pods (`horizontal-pod-autoscale.md:163-191`).