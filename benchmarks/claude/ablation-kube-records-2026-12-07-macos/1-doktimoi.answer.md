# Decision memo: production API on Kubernetes v1.32

**Verdict: don't approve the design as written.** A Pod Disruption Budget (PDB) with `minAvailable: 5` combined with `maxUnavailable: 2` doesn't work together. The 30-second grace period is untested against long requests. Default-allow networking and base64-encoded Secrets in Git don't protect anything. And the storage reclaim policy defaults to deletion.

Labels used below: **G** = documented guarantee, **C** = configuration choice, **P** = prerequisite, **N** = not established by the docs.

### 1. Does the PDB guarantee five replicas?
No, not in any of the three cases.
- **Node failure (involuntary):** PDBs can't prevent involuntary disruptions, though those disruptions do count against the budget (G) (`concepts/workloads/pods/disruptions.md:21-65`, `:92-131`). If a node fails while the app is at the minimum, availability drops below the budget (`tasks/run-application/configure-pdb.md:148-176`).
- **Node drain (voluntary):** drains that go through the Eviction API respect the PDB (G). With six replicas and `minAvailable: 5`, only one Pod can be evicted at a time. If a Pod is unready, the default `IfHealthyBudget` policy can block the drain. The docs recommend `AlwaysAllow` (C) (`disruptions.md:133-145`; `configure-pdb.md:242-278`). Deleting Pods or Deployments directly skips the PDB entirely (`disruptions.md:21-65`).
- **Rolling update:** Deployments are "not limited by PDBs when doing rolling upgrades", although Pods replaced in a rollout still count against the budget (`disruptions.md:133-145`). With `maxUnavailable: 2`, availability can fall to 4 (`concepts/workloads/controllers/deployment.md:1183-1310`).

**Recommendation (C):** use `maxUnavailable: 0` with `maxSurge: 1` (or 2). Surge can't be 0 when `maxUnavailable` is 0 (`deployment.md:1183-1310`). Replace the PDB with `maxUnavailable: 1`, which the docs prefer because it adjusts as the replica count changes (`configure-pdb.md:148-176`). Plan capacity for the surge Pods: terminating Pods keep using resources until their grace period ends (`deployment.md:327-332`).

### 2. Zone spreading
- Set `topologyKey: topology.kubernetes.io/zone`, where each zone is one domain (`reference/kubernetes-api/workload-resources/pod-v1.md:209-263`).
- `maxSkew` is the largest allowed difference between a zone's Pod count and the global minimum. With `DoNotSchedule` it's a hard limit; with `ScheduleAnyway` it only acts as a preference (`pod-v1.md:209-263`; `concepts/scheduling-eviction/topology-spread-constraints.md:76-93`).
- `ScheduleAnyway` always schedules the Pod, preferring less-loaded zones, but that preference is weighed against other scoring (`topology-spread-constraints.md:335-354`).
- **Zone outage:** with `DoNotSchedule`, the scheduler won't make the imbalance worse, so replacement Pods may stay Pending (`pod-v1.md:209-263`). If a zone loses its eligible nodes, it may drop out of the skew calculation. Adding `minDomains: 3` (DoNotSchedule only) treats the global minimum as 0 and caps each zone at `maxSkew` Pods (`topology-spread-constraints.md:95-126`). The docs don't spell out how a zone that loses all its nodes is counted; treat that as **inference** and test it.

**Recommendation (C):** `maxSkew: 1`. Pick `DoNotSchedule` + `minDomains` if strict spread matters more than capacity during an outage, or `ScheduleAnyway` if capacity matters more. Remember that a node or zone failure costs two replicas at once, which the PDB can't prevent.

### 3. Probes
- **Startup probe:** use the same check as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup. For example, 30 × 10 = 300 s; if it never succeeds, the container is killed and restarted according to `restartPolicy` (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`; `concepts/workloads/pods/pod-lifecycle.md:544-557`).
- **When the other probes begin:** liveness and readiness don't start until the startup probe succeeds (G) (`configure-liveness-readiness-startup-probes.md:1-48`, `:398-429`).
- **When traffic stops:** after `failureThreshold` consecutive readiness failures, the Pod is marked `Ready=false` and removed from the Service's endpoints. The container keeps running (`:398-429`; `pod-lifecycle.md:474-500`).
- **When a container restarts:** a liveness failure triggers a restart, which honors `terminationGracePeriodSeconds` (`:398-429`). Liveness should detect only unrecoverable states such as deadlock, and its threshold should be higher than readiness's. A badly tuned liveness probe can cause cascading failures under load (`:1-48`).
- A database outage should fail readiness, not liveness (**inference**).

### 4. Termination order
1. The Pod is marked Terminating.
2. The grace-period clock starts before `preStop` runs.
3. `preStop` runs. If it's still running when the grace period expires, the kubelet grants one extra 2 seconds.
4. SIGTERM is sent, or the image's STOPSIGNAL, in arbitrary order across containers.
5. Once the grace period expires, SIGKILL is sent (`pod-lifecycle.md:559-582`, `:584-610`; `pod-v1.md:1688-1713`).

Meanwhile, the control plane marks the Pod's endpoints as terminating: `ready=false` but `serving` still reflects readiness. Load balancers stop sending regular traffic, and connection draining relies on the `serving` condition (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:86-117`).

**Is 30 s enough? Not guaranteed.** `preStop` uses up part of the same 30 seconds. The docs say to set the grace period longer than your expected cleanup time (`pod-v1.md:269-295`). Kubelet node-pressure evictions may use a shorter grace period, or none (`concepts/scheduling-eviction/node-pressure-eviction.md:185-206`). How quickly the load balancer reacts and how long your longest request runs are both **N**.

### 5. Resources
- A CPU limit causes throttling (G). Going over a memory limit can get the container OOM-killed, but only once the kernel detects memory pressure, so enforcement is reactive (`concepts/configuration/manage-resources-containers.md:27-67`).
- If you set a limit with no request, the request defaults to the limit (`:27-67`).
- The HPA computes utilization against requests. If any container lacks a CPU request, utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-121`).

**Action (C):** set CPU and memory requests on every container, including sidecars, plus a memory limit. Whether to add a CPU limit, given throttling on long requests, depends on load testing (**N**).

### 6. HPA behaviour
- **Base formula:** `ceil(currentReplicas × current/desired)`. The HPA skips scaling when the ratio is within the 0.1 tolerance and ignores Pods that are being deleted (`horizontal-pod-autoscale.md:129-165`).
- **Not-yet-ready Pods** are set aside for CPU calculations (initial readiness delay 30 s, CPU initialization period 5 min) (`:167-202`).
- **Missing metrics:** those Pods are assumed to use 100% of target when scaling down and 0% when scaling up. Not-yet-ready Pods are assumed to use 0% when scaling up. If the adjusted ratio reverses direction or falls within tolerance, the HPA does nothing (`:167-202`).
- **Default scale-down:** 300-second stabilization window. Scale-up has no window and is capped at 100% or 4 Pods per 15 seconds (`:455-486`).

Results therefore differ from the raw ratio. Slow startup makes this matter: a new Pod spends a long time not ready. Requires metrics-server or `metrics.k8s.io` (**P**) (`:89-121`). Set `minReplicas` ≥ 6 so the HPA can't undercut the PDB math (**inference**).

### 7. Least-privilege networking
- **P:** NetworkPolicy has no effect unless the network plugin enforces it (`concepts/services-networking/network-policies.md:45-81`). Support for `endPort` depends on the CNI (`:281-307`).
- **Isolation:** ingress and egress are isolated separately. A Pod becomes isolated in a direction once any policy that selects it lists that direction. Allow rules add up (union), and reply traffic is allowed implicitly (`:45-81`, `:83-140`).
- **Both ends:** a connection needs the source's egress rule and the destination's ingress rule to allow it (`:45-81`).

**Plan:** default-deny ingress and egress in the namespace (`:254-262`), then allow:
- ingress from the ingress or load-balancer source to the API port;
- egress from the API to the database's port;
- ingress at the database for that same connection.

Be careful with `ipBlock` and NAT (`:142-203`). **DNS:** the NetworkPolicy page doesn't mention DNS at all (exact search found no match), and no `port: 53` example exists anywhere in the corpus. Once egress is denied you must explicitly allow traffic to the `kube-dns` Service on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:158-181`). The exact rule is **N** and needs testing.

### 8. Secrets
**base64 is not protection.** Encoded values are "obscured but not secret" (`concepts/configuration/secret.md:306`). By default, Secrets are stored unencrypted in etcd. Anyone who can create a Pod, or indirectly a Deployment, in a namespace can read every Secret in it (`secret.md:1-53`).

The docs require:
- encryption at rest;
- least-privilege RBAC;
- restricting which containers can access a Secret;
- considering an external secret store (`secret.md:1-53`).

**Encryption at rest:** an `identity` provider listed first means no encryption. Once data has been rewritten, remove `identity` (`tasks/administer-cluster/encrypt-data.md:80-143`, `:636-652`). The built-in `edit` role can read Secrets and run Pods as any ServiceAccount in the namespace, which is privilege escalation (`reference/access-authn-authz/rbac.md:667-686`; `tasks/administer-cluster/securing-a-cluster.md:230-249`).

**Remove plaintext Secrets from Git.** The specific Git tooling to use instead isn't covered (**N**).

### 9. Storage reclaim
- Dynamically provisioned PVs take the StorageClass's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`; `concepts/storage/persistent-volumes.md:201-210`).
- **Existing PVs:** the docs tie the policy to provisioning time and say otherwise "the PV must be edited or patched after it is created" (`persistent-volumes.md:201-210`). So changing the class doesn't rewrite existing PVs; that's an inference from this wording, and the change-policy task page isn't in the index. Patch each existing PV.
- **Retain:** deleting the PVC leaves the PV "Released", and an admin cleans it up by hand (`persistent-volumes.md:185-210`). **Delete:** deleting the PVC removes both the PV and the backing storage asset (`persistent-volumes.md:185-210`).
- **StatefulSet:** `persistentVolumeClaimRetentionPolicy` defaults to `Retain` for both deletion and scale-down. It applies only to deletion or scale-down; a Pod replaced after node failure keeps its PVC (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-157`; `concepts/workloads/controllers/statefulset.md:387-436`). Deleting a PVC under `Delete` loses the data (`tutorials/stateful-application/cassandra.md:239-263`).

### 10. Prioritized checklist
1. Remove Secrets from Git and rotate them. Enable encryption at rest, then remove `identity`. Audit RBAC for Secret read and Pod-create rights (Q8).
2. Set `Retain` on the database StorageClass and patch existing PVs. Confirm the StatefulSet retention policy (Q9).
3. Confirm the CNI enforces NetworkPolicy. Apply default-deny, then the allow rules plus DNS, and test each path (Q7).
4. Rollout: `maxUnavailable: 0`, `maxSurge: 1`. PDB `maxUnavailable: 1` with `AlwaysAllow`. Verify node capacity for surge Pods (Q1).
5. Probes: startup budget above measured worst-case startup. Readiness for traffic; liveness only for deadlock (Q3).
6. Termination: `preStop` plus a grace period longer than the longest request. Add app-level SIGTERM draining (Q4).
7. Requests on all containers, memory limits, metrics API, HPA `minReplicas` ≥ 6 (Q5–6).
8. Zone spread with `maxSkew: 1`. Choose the `whenUnsatisfiable` mode deliberately (Q2).
9. Game days: drain a node, kill a node, run a rollout under load, simulate a zone outage.

**Still needs application or cluster validation, not guaranteed by these docs:**
- (a) Whether 30 s or any chosen grace period covers in-flight long requests, and how fast load balancers stop routing (Q4).
- (b) Real worst-case startup time and probe thresholds (Q3).
- (c) Whether the CNI enforces NetworkPolicy, `endPort` and NAT behaviour, and the exact DNS egress rule (Q7).
- (d) Spare capacity in each zone for surge Pods and rescheduling after a zone loss (Q1–2).
- (e) How the database handles connection churn during rollouts and failover. The docs don't cover it.
- (f) HPA responsiveness given slow startup and the CPU initialization windows (Q6).