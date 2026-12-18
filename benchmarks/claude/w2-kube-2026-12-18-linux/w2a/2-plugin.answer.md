# Decision memo: six-replica API on Kubernetes v1.32

**Verdict: not ready to approve as proposed.** Three problems stand out:

- **Rollout settings:** `maxUnavailable: 2` conflicts with the stated goal of keeping five replicas available.
- **Secrets:** base64-encoded Secrets in Git are not protected.
- **Networking:** default-allow networking is the opposite of least privilege.

Several other items depend on things the cluster must provide, such as a network plugin that enforces policy, encryption at rest, and a metrics API.

Each point below is labelled as one of: **Guarantee** (the docs say Kubernetes does this), **Config** (a setting the team chooses), **Prereq** (something the cluster must provide), or **Not established** (the docs don't say). Lines marked "Inference" are my reasoning, not quoted from the docs.

---

### 1. Does the PDB keep five replicas available?

- **Node failure: no.** "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:130-131`). Hardware failure, a deleted VM and a network partition are all listed as involuntary (`disruptions.md:26-37`). Inference: if two replicas share a node or zone, losing it leaves four.
- **Node drain: yes, but only through the Eviction API.** Tools must call the Eviction API instead of deleting Pods. `kubectl drain` retries rejected evictions until it finishes or times out (`disruptions.md:107-121`). With 6 replicas and `minAvailable: 5`, one eviction is allowed at a time (`disruptions.md:118-121`). The PDB is a budget, not a promise of five. Inference: if one Pod is already unready, for example still starting up, the PDB allows no evictions and the drain stalls. If you require zero voluntary evictions, "the drain never completes" (`tasks/run-application/configure-pdb.md:157-161`). The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:138-141`).
- **Deployment rolling update: no.** Rollouts count against the budget, but "workload resources (such as Deployment…) are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-137`). `maxUnavailable` sets the floor during a rollout. It defaults to 25% and absolute values are rounded down (`concepts/workloads/controllers/deployment.md:1191-1199`). With `maxUnavailable: 2`, only 4 of 6 must stay available.
- **Recommendation (Config):** use `maxUnavailable: 0` with `maxSurge: 1`, or at most `maxUnavailable: 1`. Note that `maxUnavailable` "cannot be 0 if maxSurge is 0" (`deployment.md:1191-1194`). Terminating Pods are not counted as available, so rollouts temporarily use more resources (`deployment.md:327-332`). Plan spare capacity for the surge.

### 2. Spreading replicas across zones

- **How the fields work:** `maxSkew` is required and must be greater than 0. With `DoNotSchedule`, it is the largest allowed gap between a zone's matching Pod count and the global minimum. With `ScheduleAnyway`, the scheduler only prefers placements that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:78-93`). `topologyKey` is a node label, and nodes with the same value form one domain. `DoNotSchedule` is the default (`topology-spread-constraints.md:118-127`). `minDomains` works only with `DoNotSchedule` (`:95-117`).
- **Recommendation (Config):** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, `DoNotSchedule`. That gives 2/2/2 across three zones.
- **When a zone is unavailable:** with `DoNotSchedule`, a Pod that can't meet the constraint stays Pending (`:290-295`). `ScheduleAnyway` places it and accepts the imbalance.
- **Limits:** the constraint is not re-checked when Pods are removed, so scale-down can leave Pods unbalanced. The scheduler only knows about zones that currently have nodes, so a zone scaled to zero nodes is ignored (`:607-623`).
- **Not established:** whether any choice keeps five Pods available while a whole zone is down. Inference: at 2 per zone, losing a zone leaves four.

### 3. Probes for slow startup

- **startupProbe:** if one is defined, "All other probes are disabled… until it succeeds." If it fails, the container is killed and the restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:492-497`).
- **Sizing:** `failureThreshold × periodSeconds` must cover the worst-case startup. The docs' example of 30 × 10 gives 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`). Liveness and readiness delays only start counting after the startup probe succeeds (`:398-402`).
- **readinessProbe:** when it fails, the Pod's IP is removed from all matching Service endpoints. **This is when traffic stops.** Before the initial delay, readiness is `Failure` (`pod-lifecycle.md:485-490`).
- **livenessProbe:** when it fails, the kubelet kills the container. **This is when a container restarts** (`pod-lifecycle.md:479-483`). The docs suggest using the same endpoint as readiness with a higher `failureThreshold`, so a Pod is marked not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).

### 4. Termination order

1. The Pod is marked Terminating and the grace-period clock starts. If `preStop` is set and the grace period isn't 0, the hook runs. The default grace period is 30 s (`pod-lifecycle.md:583-595`).
2. If `preStop` is still running when the grace period expires, the kubelet allows one extra 2 seconds. If the hook needs longer, you must raise `terminationGracePeriodSeconds` (`:597-602`).
3. Each container's process 1 then receives TERM, in arbitrary order unless sidecars are used (`:604-611`).
4. At the same time, the endpoint shows as terminating with `ready=false`, so load balancers stop sending regular traffic to it. `serving` still shows actual readiness, which allows connection draining (`:613-637`; `concepts/services-networking/endpoint-slices.md:102-117`).
5. When the grace period ends, any remaining processes get SIGKILL (`pod-lifecycle.md:639-643`).

- **Is 30 seconds enough? No guarantee.** The `preStop` hook and the TERM handling share the same 30-second budget.
- **Not established:** how long your longest request takes. Measure it, then set the grace period to `preStop` time plus drain time plus a margin. Inference: a longer grace period also lengthens rollouts (`deployment.md:327-332`).

### 5. CPU, memory, and HPA

- **Limits are enforced by the kernel (Guarantee):** CPU limits by throttling, a hard limit. Memory limits by OOM kill, enforced reactively, so a container can exceed its limit before being killed (`concepts/configuration/manage-resources-containers.md:36-54`).
- **Missing CPU requests break the HPA:** utilization is measured as a percentage of the request. If any container lacks the request, "CPU utilization for the Pod will not be defined and the autoscaler will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **Config:** set CPU and memory requests on every container, including sidecars, and set a memory limit.
- **Not established:** whether a CPU limit is right for this latency profile. Throttling can slow long requests, so load-test with and without one.

### 6. HPA behaviour

- **Base calculation:** the ratio of current to target metric, with a default tolerance of 0.1 (`horizontal-pod-autoscale.md:140-148`).
- **Excluded Pods:** Pods being deleted are ignored and failed Pods are discarded. Pods with missing metrics, and for CPU any Pod not yet ready, are set aside (`:153-166`). "Not yet ready" uses timing windows: a 30 s initial readiness delay and a 5-minute CPU initialization period (`:167-181`).
- **Dampening:** when scaling up, Pods with missing metrics or not yet ready are assumed to be using 0%. When scaling down, missing metrics are treated conservatively (the 100% scale-down assumption is in the omitted lines 182-187, which I did not read). If the recalculated ratio reverses direction or falls within tolerance, nothing happens. The HPA status still reports the original average (`:188-202`). This is why scaling can differ from the raw ratio.
- **Defaults:** scale-down uses a 300 s stabilization window. Scale-up has no window and adds at most the larger of 100% or 4 Pods per 15 s (`:457-486`).
- **Prereq:** `metrics.k8s.io`, usually provided by Metrics Server, which is installed separately (`:113-118`).
- **Inference:** if the HPA raises replicas above 6, `minAvailable: 5` allows more evictions. If you want a fixed tolerance, consider expressing it as `maxUnavailable` instead.

### 7. Least-privilege networking

- **Prereq:** the network plugin must implement NetworkPolicy. Without one, policies "will have no effect" (`concepts/services-networking/network-policies.md:47-49`).
- **Isolation:** a Pod becomes isolated in a direction once any policy selecting it lists that direction. Policies are additive (allowed traffic is the union), so order doesn't matter. A connection needs **both** egress allowed on the source **and** ingress allowed on the destination (`network-policies.md:67-81`).
- **Plan (Config):**
  1. Default-deny ingress and egress in the namespace (`:256-262`).
  2. Allow ingress to the API from the ingress or caller Pods on the serving port.
  3. Allow egress from the API to the database on its port, plus a matching ingress rule on the database side.
  4. Allow DNS egress.
- **DNS:** the kube-dns Service listens on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:160-171`). **Not established:** the docs I retrieved give no DNS-allow policy example, so test name resolution after applying default-deny.
- **Protocol limits:** deny-all is only guaranteed for TCP, UDP and SCTP. ICMP and other protocols are undefined (`:266-279`).

### 8. Secrets

- **Base64 is not enough.** Base64-encoded values are "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. **Anyone who can create a Pod, or even a Deployment, in the namespace can read any Secret there** (`secret.md:35-40`).
- **Encryption at rest** is optional and must be configured by the cluster administrator (Prereq). It protects etcd backups (`tasks/administer-cluster/securing-a-cluster.md:253-265`).
- **Config:**
  - Remove the Secrets from Git.
  - Use least-privilege RBAC for both Secret reads and workload creation.
  - Restrict Secret access to the containers that need it (`secret.md:47`).
  - Consider an external secret store (`secret.md:48`).

### 9. Storage reclaim policy

- **New volumes:** dynamically provisioned PVs inherit the StorageClass `reclaimPolicy`, which defaults to `Delete`.
- **Existing volumes:** "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). Manually created PVs keep the policy they were given (`concepts/storage/storage-classes.md:128-135`). Inference: changing the StorageClass does not rewrite existing PVs, so patch each PV.
- **Retain vs Delete:** with **Retain**, deleting the PVC leaves the PV "released" and unavailable to new claims, and an administrator cleans it up manually (`persistent-volumes.md:187-199`). With **Delete**, both the PV and the external storage asset are removed (`:203-206`).
- **PVC deletion vs StatefulSet deletion/scaling:**
  - Deleting a PVC triggers the reclaim policy.
  - StatefulSet deletion and scale-down are governed separately by `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`). Both default to `Retain` (`concepts/workloads/controllers/statefulset.md:391-394, 417-436`). This field requires the `StatefulSetAutoDeletePVC` feature gate.
  - These policies apply only to deletion or scale-down. A Pod replaced after node failure keeps its existing PVC (`statefulset.md:417-421`).
- **Recommendation:** use `Retain` for database data.

### 10. Prioritized rollout and validation checklist

1. Remove Secrets from Git, confirm encryption at rest, and tighten RBAC, including Pod/Deployment create rights (§8).
2. Confirm the CNI enforces NetworkPolicy. Apply default-deny plus allows for callers, the database and DNS. Test from both ends (§7).
3. Set `maxUnavailable: 0` and `maxSurge: 1`. Set the PDB unhealthy-Pod policy to `AlwaysAllow` (§1).
4. Add zone spread with `maxSkew: 1` and `DoNotSchedule`, and verify each zone has nodes (§2).
5. Size the startup probe from measured worst-case startup. Make the liveness threshold higher than readiness (§3).
6. Measure the longest request and set `preStop` and the grace period from it (§4).
7. Set CPU and memory requests on all containers and confirm the metrics API works (§5–6).
8. Patch existing PVs to `Retain` and set the StatefulSet PVC retention policy (§9).
9. Validate in staging: drain a node, run a rollout, simulate losing a zone, and run an HPA load test.

**Limits these documents do not guarantee; validate them in the application or cluster:**
- Five-replica availability during node or zone failure (§1–2).
- Whether 30 s, or any grace period, finishes the longest requests (§4).
- Whether every scaled-down zone keeps at least one node, so spread constraints can see it (§2).
- CPU-throttling latency impact, and whether memory limits avoid OOM under load (§5).
- That a DNS allow rule actually works with the cluster's DNS and CNI (§7).
- The database's own tolerance of connection churn during rollouts. The docs do not cover this.