I've collected all the evidence I need and am writing the memo now.

# Decision memo: API Deployment design review (Kubernetes v1.32 docs only)

**Verdict:** Don't approve the design as proposed. Five of its choices conflict with the documented behaviour:
- the PDB combined with `maxUnavailable: 2`
- default-allow networking
- base64 Secrets in Git
- an assumed 30-second drain
- relying on the default `Delete` reclaim policy

Labels used below: **[G]** documented guarantee or behaviour, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs. Paths are relative to `docs/`.

## 1. Does the PDB keep five replicas available?

No. It doesn't hold in any of the three cases.

- **Node failure:** "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" [G] (`concepts/workloads/pods/disruptions.md:130-131`).
- **Node drain:** `kubectl drain` goes through the Eviction API. Evictions can be "temporarily rejected" and are retried until a timeout (`disruptions.md:107-116`). With `minAvailable: 5`, evictions are allowed only while at least 5 healthy Pods remain (`tasks/run-application/configure-pdb.md:131-132`). With 6 replicas, that means one eviction at a time [G]. This only applies to tools that use the Eviction API. Deleting Pods or Deployments bypasses PDBs [G] (`disruptions.md:63-66`).
- **Rolling update:** Rolling-update Pods count against the budget, but Deployments "are not limited by PDBs when doing rolling upgrades" [G] (`disruptions.md:133-136`). `maxUnavailable: 2` therefore lets availability fall to 4 (`concepts/workloads/controllers/deployment.md:1189-1199`).

**Recommendation [C]:** use `maxUnavailable: 0` and `maxSurge: 1`. `maxUnavailable` can only be 0 when `maxSurge` is non-zero (`deployment.md:1191-1194`, `1203-1206`). Keep the PDB to pace drains. Be aware that a PDB this tight can stall drains.

## 2. Spreading replicas across zones

- **`maxSkew`** is required and must be greater than 0. With `DoNotSchedule`, it caps the difference between a domain's matching Pod count and the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:83-93`).
- **`topologyKey`** names a node label. Nodes that share the same value form one domain (`:118-123`).
- **`DoNotSchedule`** is the default and leaves the Pod pending. **`ScheduleAnyway`** schedules the Pod anyway while preferring placements that lower the skew (`:125-127`, `:292-295`).

**Recommendation [C]:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, `DoNotSchedule`, with a `labelSelector` that matches the Deployment's Pods.

**When a zone is unavailable** [G]:
- The scheduler learns about zones only from the nodes that currently exist. A zone with no nodes "won't be considered until there is at least one node" (`:607-623`).
- Nothing guarantees balance after Pods are removed (`:607-609`).
- The scheduler won't make an imbalance worse (`reference/kubernetes-api/workload-resources/pod-v1.md:230-235`).
- With `DoNotSchedule`, replacement Pods may stay pending. That behaviour follows from these rules; the docs don't describe zone-outage recovery directly [N].
- Losing one zone removes 2 of the 6 replicas, which is below the PDB's minimum of 5. The PDB can't stop this (Q1).

## 3. Probes for slow startup

- **startupProbe:** use the same check as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup time. The documented example is 30×10 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-340`). All other probes are disabled until it succeeds. If it fails, the kubelet kills the container [G] (`concepts/workloads/pods/pod-lifecycle.md:476-500`; `pod-v1.md:1028`).
- **readinessProbe:** when it fails, the Pod's IP is removed from Service endpoints, so traffic stops. It runs for the container's whole life, and its default state before the initial delay is `Failure` (`pod-lifecycle.md:486-491`; `configure-liveness-readiness-startup-probes.md:349-362`).
- **livenessProbe:** when it fails, the kubelet kills the container and the restart policy applies (`pod-lifecycle.md:480-484`).
- Readiness and liveness don't depend on each other (`configure-liveness-readiness-startup-probes.md:364-368`).

**Not established [N]:** the actual startup time and the right thresholds. These must be measured.

## 4. Termination order, and whether 30 seconds is enough

**Sequence** [G]:
1. The Pod is marked Terminating with its grace period.
2. The kubelet runs `preStop`. The default grace period is 30 s, and a hook that overruns gets a one-off 2 s extension (`pod-lifecycle.md:584-601`).
3. The grace-period countdown "begins before the PreStop hook is executed" (`pod-v1.md:1008`).
4. TERM is then sent to PID 1 (`pod-lifecycle.md:603-605`).
5. In parallel, the control plane evaluates removing the Pod from EndpointSlices. Terminating endpoints get `ready=false`, while `serving` reflects actual readiness (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:102-117`).
6. When the grace period expires, the runtime sends SIGKILL (`pod-lifecycle.md:636-641`).

**Is 30 s guaranteed?** No. If `preStop` needs longer, "you must modify `terminationGracePeriodSeconds`" (`pod-lifecycle.md:598-601`).

**Recommendation [C]:** set the grace period to at least `preStop` time plus the longest request time, both measured [N]. How quickly load balancers stop sending traffic isn't established (`reference/networking/virtual-ips.md:633-642`).

## 5. Resources, and how they affect HPA

- A Pod may use more than its request (`concepts/configuration/manage-resources-containers.md:27-34`).
- **CPU limits** are enforced by throttling and are a hard cap.
- **Memory limits** are enforced reactively with OOM kills, and only under memory pressure (`:36-53`).
- If you set a limit but no request, the request is copied from the limit (`:62-66`).
- CPU limits "can have unintended effects on auto-scaling" (`concepts/security/security-checklist.md:144-152`).
- **Missing CPU requests:** HPA utilization is a percentage of the request. If any container lacks a request, "CPU utilization for the Pod will not be defined and the autoscaler will not take any action" [G] (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).

**Recommendation [C]:** set CPU requests on every container. Set a memory limit, and treat a CPU limit as a deliberate choice rather than a default.

## 6. HPA behaviour

- **Formula:** `ceil(current × currentMetric / desiredMetric)`, with a default tolerance of 0.1. Pods that are being deleted or have failed are ignored (`horizontal-pod-autoscale.md:129-158`).
- **Missing metrics:** those Pods are set aside. They're assumed to be at 100% of target when scaling down and 0% when scaling up (`:160-161`, `:183-186`).
- **Not-yet-ready Pods:** for CPU, Pods that aren't ready (or whose metric predates readiness) are set aside and assumed to use 0%, which dampens scale-up (`:163-165`, `:188-191`).
- If the recomputed ratio reverses direction or falls within tolerance, the HPA doesn't act. The status still shows the original value (`:193-202`).
- **Defaults:** a 300 s scale-down stabilization window. Scale-up has no window, with a cap of 4 Pods or 100% per 15 s (`:461-486`).
- **Prerequisite [P]:** `metrics.k8s.io` is usually provided by Metrics Server, which has to be launched separately (`:111-117`).

Slow startup means new Pods count as 0% for longer. That is my inference from the rules above.

## 7. Least-privilege networking

**Isolation rules** [G]:
- Pods are non-isolated by default.
- A policy whose `policyTypes` includes Ingress or Egress isolates the Pods it selects in that direction.
- Allowed rules combine additively, and replies are implicitly allowed (`concepts/services-networking/network-policies.md:59-78`).
- Both the source Pod's egress and the destination Pod's ingress must allow a connection (`:80-82`).

**Recommendation [C]:**
- Apply a default-deny for both directions (`:256-262`).
- Allow ingress only from the client and ingress Pods.
- Allow egress only to the database port and to DNS.

**DNS:** the docs don't show an explicit DNS egress rule [N]. That egress isolation would block DNS unless a rule allows it is my inference from `:59-66`.

**Prerequisite [P]:** a network plugin that supports NetworkPolicy. Without one, policies "have no effect" (`:47-49`; `concepts/security/multi-tenancy.md:231-234`).

## 8. Secrets

base64 is encoding, not protection (`tasks/administer-cluster/encrypt-data.md:585-588`). Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. Anyone allowed to create Pods, or indirectly Deployments, in a namespace can read every Secret in it (`concepts/configuration/secret.md:35-41`).

**Recommendations [C]:**
- Enable encryption at rest with `EncryptionConfiguration` (`encrypt-data.md:677-709`).
- Use least-privilege RBAC (`secret.md:43-50`). `list` and `watch` reveal Secret contents just as `get` does (`concepts/security/rbac-good-practices.md:95-98`). Prefer namespaced RoleBindings without wildcards (`:27-45`). Namespace boundaries are weak (`:117-120`).
- Consider an external store.

How Secrets in Git should be protected is not covered by these docs [N]. Remove plaintext-equivalent values from Git.

## 9. Storage reclaim policy

- Dynamically provisioned PVs take the StorageClass's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`).
- To change existing PVs, the PV itself must be edited or patched after creation (`concepts/storage/persistent-volumes.md:203-210`). The docs don't say that changing the StorageClass rewrites existing PVs. My inference is that it doesn't [N].
- **Retain:** after the PVC is deleted, the PV is kept as "Released". Reclaiming it requires manual cleanup, including of the external asset (`persistent-volumes.md:181-199`).
- **Delete:** removes both the PV and the external storage asset (`:203-206`).
- **StatefulSets:** deleting or scaling a StatefulSet is controlled separately by `persistentVolumeClaimRetentionPolicy`. `whenDeleted` and `whenScaled` both default to `Retain` (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:137-143`). The docs page lists the `StatefulSetAutoDeletePVC` feature gate as a prerequisite (`concepts/workloads/controllers/statefulset.md:391-411`). Deleting a PVC is what triggers the reclaim policy.

**Recommendation [C]:** use a `Retain` StorageClass for database data.

## 10. Prioritized rollout and validation checklist

1. **Secrets:** enable encryption at rest, purge Secrets from Git, tighten RBAC including Pod and Deployment create rights (Q8).
2. **Storage:** set `Retain` on the StorageClass and patch existing PVs (Q9).
3. **Rollout:** `maxUnavailable: 0`, `maxSurge: 1`. Keep the PDB but test that drains finish (Q1).
4. **Probes:** startup, readiness and liveness sized from measured startup time (Q3).
5. **Termination:** add `preStop` and a grace period sized to the longest request (Q4).
6. **Resources:** CPU requests on every container, memory limits, and a deliberate decision on CPU limits. Confirm Metrics Server is running (Q5–6).
7. **Zone spread:** `DoNotSchedule` across zones, then test zone loss (Q2).
8. **Networking:** default-deny plus explicit allows, after confirming CNI enforcement (Q7).

**Limits the docs don't guarantee** [N], which need application or cluster validation:
- Actual worst-case startup time and request duration.
- Load-balancer drain timing.
- Whether the CNI actually enforces NetworkPolicy.
- Whether node autoscaling handles empty zones.
- How the database tolerates connection churn.
- Whether drains finish within the timeout under a PDB of 5.
- Whether 4 replicas can carry the load during a zone outage.