# Decision memo: production readiness of the API Deployment (Kubernetes v1.32 docs)

**Verdict:** Do not approve the design as proposed. Four parts conflict with what the docs say: the PDB does not cover rolling updates, `maxUnavailable: 2` is weaker than the PDB's floor of five, Secrets in Git are only base64-encoded, and default-allow networking leaves the API unrestricted. The 30-second grace period and the default `Delete` reclaim policy are also unproven or risky for long requests and stateful data.

All paths below are relative to `docs/`. Each point is labelled as a **Guarantee** (documented behaviour), **Config** (a configuration choice), **Prereq** (prerequisite), **Gap** (something the docs do not establish) or **Inference** (my own conclusion, not stated in the docs).

---

### 1. Does the PDB keep five replicas available?

No, not in all three cases.

- **Node failure:** **Guarantee:** the PDB does not protect against this. "A disruption budget does not truly guarantee" the specified count, and "can only protect against voluntary evictions" (`tasks/run-application/configure-pdb.md:148-155`). Hardware failure, kernel panic and node loss are involuntary disruptions (`concepts/workloads/pods/disruptions.md:23-36`). These "cannot be prevented by PDBs" but do count against the budget (`disruptions.md:130-131`).
- **Node drain:** **Guarantee:** this case is protected. `kubectl drain` uses the Eviction API, retries rejected evictions, and stops at a timeout (`disruptions.md:107-115`). With 6 replicas and a floor of 5, only one Pod can be evicted at a time (`disruptions.md:117-120`). If fewer than five Pods are healthy, the drain stalls. The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:138-141`).
- **Rolling update:** **Guarantee:** the PDB does not apply. "Workload resources (such as Deployment…) are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). Deleting Pods or Deployments also bypasses PDBs (`disruptions.md:62-65`). With `maxUnavailable: 2`, availability can fall to 4 of 6 (`concepts/workloads/controllers/deployment.md:1191-1200`).

**Recommendation:**
- Use `maxUnavailable: 0` and `maxSurge: 1`. Both cannot be 0 at once (`deployment.md:1194, 1204-1205`).
- Terminating Pods are not counted as available, so expect extra Pods and extra resource use during a rollout (`deployment.md:327-332`).
- Consider expressing the PDB as `maxUnavailable: 1`. The docs recommend `maxUnavailable` because it follows replica changes (`configure-pdb.md:174-176`), which matters once HPA changes the replica count.

### 2. Spreading replicas across zones

- **Config:** Set `topologyKey: topology.kubernetes.io/zone` and `maxSkew: 1`. `maxSkew` must be greater than zero (`concepts/scheduling-eviction/topology-spread-constraints.md:82-93`).
- **DoNotSchedule:** `maxSkew` is the maximum difference from the global minimum, and a Pod that would break it stays Pending (`topology-spread-constraints.md:86-91, 292-295`).
- **ScheduleAnyway:** the scheduler only prefers lower skew, and that preference is weighed together with other scoring factors (`topology-spread-constraints.md:92-93, 350-354`).
- **Gap:** The docs make no guarantee about losing a zone.
  - Constraints are not re-enforced when Pods are removed.
  - Zones are discovered only from existing nodes, so a zone scaled to zero nodes is not considered (`topology-spread-constraints.md:607-623`).
  - **Inference:** with DoNotSchedule, replacement Pods may stay Pending during a zone outage. With ScheduleAnyway they may pile into the surviving zones.
- Losing one zone removes 2 of 6 replicas. That is involuntary and puts the service below the PDB floor.
- **Recommendation:** use ScheduleAnyway for zones, or DoNotSchedule only after testing a zone outage.

### 3. Probes for slow startup

- **Startup probe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time (for example 30 × 10 s = 300 s). If it never succeeds, the container is killed and handled by its `restartPolicy` (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **When the other probes begin:** **Guarantee:** liveness and readiness probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:494-499`; `configure-liveness-readiness-startup-probes.md:31-35`). Their `initialDelaySeconds` also starts counting only after that success (`configure-liveness-readiness-startup-probes.md:398-402`).
- **When traffic stops:** when readiness fails, the Pod's IP is removed from the endpoints of matching Services (`pod-lifecycle.md:486-491`).
- **When a container restarts:** when liveness fails, the kubelet kills the container and applies its restart policy (`pod-lifecycle.md:480-484`).
- Readiness and liveness do not depend on each other (`configure-liveness-readiness-startup-probes.md:364-368`).
- **Config:** give readiness its own endpoint, separate from liveness (`pod-lifecycle.md:520-522`). Do not make liveness check the database.

### 4. Termination order

1. The Pod is marked Terminating, and the grace-period clock starts (`pod-lifecycle.md:584-590`).
2. `preStop` runs inside the grace period, which defaults to 30 s. If it overruns, there is one 2-second extension. If it needs longer, raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:591-603`).
3. TERM is sent to process 1 of each container, in no fixed order (`pod-lifecycle.md:605-610`).
4. At the same time, the control plane starts removing the Pod from Service endpoints:
   - Terminating endpoints stay listed, but always with `ready=false`, so load balancers stop sending them regular traffic.
   - The `serving` condition shows actual readiness during draining (`pod-lifecycle.md:612-633`; `concepts/services-networking/endpoint-slices.md:102-117`).
5. When the grace period expires, any process still running gets `SIGKILL` (`pod-lifecycle.md:637-641`).

**Is 30 seconds enough?** No guarantee. Any request longer than the remaining grace period is killed. Evictions during a drain honour the same setting (`disruptions.md:143-145`).

**Config:** set the grace period to at least the `preStop` delay plus the longest request plus a margin. Note that a longer grace period also slows drains and rollouts (`deployment.md:327-332`).

### 5. CPU, memory and HPA

- **CPU limits:** enforced by throttling. A CPU limit is a hard cap (`concepts/configuration/manage-resources-containers.md:44-47`).
- **Memory limits:** enforced reactively by OOM kills, and only when the kernel detects memory pressure. Throttling slows the container; an OOM kill terminates it (`manage-resources-containers.md:49-54`).
- **Requests:** a request is not a ceiling. Containers may use more than they request (`manage-resources-containers.md:32-34`).
- **HPA:** CPU utilization is calculated against the request. If some containers lack a CPU request, the Pod's utilization is undefined and "the autoscaler will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **Prereq:** HPA usually needs Metrics Server, which must be launched separately (`horizontal-pod-autoscale.md:111-116`).
- **Config:** set a CPU request on every container, including sidecars.

### 6. HPA behaviour with missing metrics and not-ready Pods

- **Not-yet-ready Pods:** for CPU, these are set aside (`horizontal-pod-autoscale.md:163-165`). Two settings decide what counts as not yet ready:
  - `--horizontal-pod-autoscaler-initial-readiness-delay`, default 30 s.
  - `--horizontal-pod-autoscaler-cpu-initialization-period`, default 5 min (`horizontal-pod-autoscale.md:167-178`).
- **Missing metrics:** these Pods are assumed to use 100% of the target when scaling down and 0% when scaling up. When scaling up, not-ready Pods are also assumed to use 0%.
- **Why scaling differs from the raw ratio:** the ratio is recalculated with these assumptions. If the new ratio reverses direction or falls within tolerance (default 0.1), nothing happens. The HPA status still shows the original, unadjusted utilization (`horizontal-pod-autoscale.md:180-202`; `reference/command-line-tools-reference/kube-controller-manager.md:550-555`).
- **Downscale stabilization:** default 300 s. Scale-up has no stabilization window and is limited to the larger of 100% or 4 Pods per 15 s (`horizontal-pod-autoscale.md:457-486`).
- **Inference:** slow startup plus the 5-minute CPU initialization period means scale-up reacts late. Size `minReplicas` for expected peaks.

### 7. Least-privilege networking

- **Prereq:** NetworkPolicy works only if the network plugin supports it. Without one, a policy "will have no effect" (`concepts/services-networking/network-policies.md:47-49`). Confirm the CNI first.
- **Isolation:**
  - With no policies in a namespace, all traffic is allowed (`network-policies.md:210-212`).
  - A Pod becomes isolated in a direction once any policy that selects it lists that direction in `policyTypes`. Reply traffic is implicitly allowed. Traffic from the Pod's own node is always allowed in (`network-policies.md:53-73`).
- **Additive policies:** policies never conflict. The allowed set is the union of all policies that apply (`network-policies.md:75-77`).
- **Both ends:** a connection needs egress allowed at the source and ingress allowed at the destination (`network-policies.md:79-81`).
- **Plan:**
  1. Apply default-deny for ingress and egress (`network-policies.md:256-262`).
  2. Allow ingress to the API only from the Ingress or client namespace.
  3. Allow API egress to the database port, and allow database ingress from the API.
- **DNS:** **Gap:** the docs I searched do not show a DNS allow rule. **Inference:** default-deny egress will block DNS lookups through the cluster DNS server (`dnsPolicy` defaults to `ClusterFirst`, `concepts/services-networking/dns-pod-service.md:239-268`), so add an explicit egress rule for DNS and test it.

### 8. Secrets

Base64 is not protection.
- The docs call base64 "obscured but not secret" (`concepts/configuration/secret.md:305-307`).
- Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them (`secret.md:35-39`).

**Required steps:**
- **Prereq:** enable encryption at rest (`tasks/administer-cluster/securing-a-cluster.md:258-262`; `tasks/administer-cluster/encrypt-data.md:19`).
- **Config:** give least-privilege RBAC access to Secrets, restrict them to specific containers, and consider an external secret store (`secret.md:43-50`).
- **Why Pod creation matters:** anyone who can create a Pod, or a Deployment, in the namespace can read every Secret in it (`secret.md:39-41`). Workload creation also grants access to PVs and to any ServiceAccount's permissions, so namespace boundaries are weak (`concepts/security/rbac-good-practices.md:102-120`).
- **Gap:** the docs do not cover keeping Secrets in Git. **Inference:** do not commit plaintext or base64 Secret manifests.

### 9. Storage reclaim policy

- **Defaults:** dynamically provisioned PVs take the StorageClass's `reclaimPolicy`, which defaults to `Delete`. Manually created PVs keep whatever policy they were given (`concepts/storage/storage-classes.md:128-135`).
- **Changing an existing PV:** the docs say "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:206-210`).
  - **Inference:** changing the StorageClass does not rewrite existing PVs. Patch each PV yourself.
- **Delete:** removes the PV object and the backing storage asset (`persistent-volumes.md:203-206`).
- **Retain:** after the PVC is deleted, the PV becomes "Released" and is not reusable until an administrator cleans it up by hand (`persistent-volumes.md:187-199`).
- **PVC deletion vs StatefulSet deletion/scaling:**
  - Deleting a PVC is what triggers the reclaim policy.
  - Deleting or scaling a StatefulSet leaves its PVCs in place by default (`Retain`). `persistentVolumeClaimRetentionPolicy` can change this with `whenDeleted` and `whenScaled`, which requires the `StatefulSetAutoDeletePVC` feature gate.
  - These policies do not apply when a Pod is replaced after a node failure (`concepts/workloads/controllers/statefulset.md:389-425`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:137-143`).
- **Recommendation:** use `Retain` for database volumes.

### 10. Prioritized rollout and validation checklist

1. **Secrets:** remove Secrets from Git, enable encryption at rest, tighten RBAC (including who can create Pods/Deployments), and enforce Pod Security (§8).
2. **Storage:** set database StorageClass/PVs to `Retain`, patch existing PVs, and confirm StatefulSet PVC retention (§9).
3. **Rollout and PDB:** `maxUnavailable: 0`, `maxSurge: 1`; PDB `maxUnavailable: 1` with the `AlwaysAllow` unhealthy-Pod policy (§1).
4. **Probes:** a startup probe sized to the worst-case startup, separate readiness and liveness endpoints (§3).
5. **Termination:** a `preStop` hook plus a grace period based on measured request times (§4).
6. **Resources:** CPU requests on all containers, memory limits, and Metrics Server installed (§5, §6).
7. **Zone spread:** ScheduleAnyway or a tested DoNotSchedule zone constraint (§2).
8. **Networking:** confirm CNI NetworkPolicy support, then default-deny, then explicit allows including DNS (§7).
9. **Tests:** drain a node, run a rolling update under load, fail a zone, load-test the HPA, and do a restore drill.

**Limits that still need application or cluster validation** (the docs do not guarantee them):
- **Longest request time vs grace period:** 30 s is only a default; requests over the grace period get SIGKILL (`pod-lifecycle.md:637-641`).
- **Capacity during a zone outage:** losing a zone is involuntary, and the PDB does not protect against it (`configure-pdb.md:148-155`).
- **NetworkPolicy enforcement:** depends on the CNI (`network-policies.md:47-49`).
- **HPA reaction time:** slow startup and the CPU initialization period delay scale-up (`horizontal-pod-autoscale.md:167-202`).
- **Real memory headroom:** OOM kills happen reactively, under memory pressure (`manage-resources-containers.md:49-54`).