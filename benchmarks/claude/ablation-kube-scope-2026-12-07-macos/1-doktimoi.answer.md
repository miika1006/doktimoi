# Decision memo: production review of the six-replica API design (Kubernetes v1.32 docs)

**Verdict:** Do not approve the design as proposed. The PDB, rollout settings, 30-second grace period, default-allow networking and Secrets kept in Git do not give the protection the team expects. Each section below separates **Guarantee** (what the docs say Kubernetes does), **Config** (a choice the team makes), **Prereq** (something the cluster must provide) and **Unestablished** (what the docs do not show). Paths are relative to `docs/`.

## 1. PDB `minAvailable: 5`
- **Node failure (Guarantee):** A PDB cannot stop involuntary disruptions such as hardware failure, but those losses do count against the budget (`concepts/workloads/pods/disruptions.md:21-35`, `:130-131`). So five available replicas is **not guaranteed**.
- **Node drain (Guarantee):** `kubectl drain` goes through the Eviction API, which respects the PDB and retries rejected evictions (`disruptions.md:107-116`). With `minAvailable: 5`, an eviction is allowed only if at least five healthy Pods remain (`tasks/run-application/configure-pdb.md:131-132`). With six replicas, that means one eviction at a time. Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:61-64`). The default `IfHealthyBudget` policy can block a drain when Pods are unhealthy; the docs recommend `AlwaysAllow` (`disruptions.md:138-141`; `configure-pdb.md:242-273`).
- **Rolling update (Guarantee):** Pods taken down by a rollout count against the budget, but Deployments are **not limited** by the PDB (`disruptions.md:133-137`). With `maxUnavailable: 2`, the rollout may drop to 4 available Pods (`concepts/workloads/controllers/deployment.md:1189-1200`). That conflicts with the intent behind `minAvailable: 5`.
- **Recommendation (Config):** Use `maxUnavailable: 0` and `maxSurge: 1`. `maxUnavailable` may be 0 only when `maxSurge` is not 0 (`deployment.md:1191-1195`, `:1202-1206`). Set `progressDeadlineSeconds` longer than worst-case startup (`deployment.md:1312-1321`). The surge Pod needs spare cluster capacity, and you need to check that.

## 2. Zone spreading
- **Config:** Use `maxSkew: 1` with `topologyKey: topology.kubernetes.io/zone`, so six replicas sit 2/2/2. Under `DoNotSchedule`, `maxSkew` is the largest allowed difference from the global minimum. Under `ScheduleAnyway`, it only sets placement priority (`reference/kubernetes-api/workload-resources/pod-v1.md:221-223`).
- **`DoNotSchedule` vs `ScheduleAnyway` (Guarantee):** `DoNotSchedule` is the default and leaves a Pod Pending when the constraint cannot be met (`pod-v1.md:229-231`; `concepts/scheduling-eviction/topology-spread-constraints.md:290-294`). `ScheduleAnyway` always places the Pod and only prefers less-loaded zones (`topology-spread-constraints.md:350-354`).
- **When a zone is unavailable:** Spreading is not guaranteed once Pods are removed, and Kubernetes does not rebalance automatically. Zones are discovered from existing nodes, so a zone scaled to zero nodes is not considered (`topology-spread-constraints.md:605-623`). Volumes cannot attach across zones (`reference/labels-annotations-taints/_index.md:1119-1121`).
  - *Inference:* with `DoNotSchedule`, replacement Pods may stay Pending instead of going to the surviving zones. Prefer `ScheduleAnyway` for zone spread if capacity matters more than balance, then rebalance afterwards.

## 3. Probes for slow startup
- **Startup probe (Config):** Use the same endpoint as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup time. The docs' example is 30×10 = 300 s. If the startup probe never succeeds, the container is killed (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **When the other probes begin (Guarantee):** Liveness and readiness probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:492-496`; `configure-liveness-readiness-startup-probes.md:398-402`).
- **When traffic stops (Guarantee):** A failed readiness probe sets `Ready=false`, and a Pod that is not ready is removed from Service load balancers. The container is **not** restarted (`configure-liveness-readiness-startup-probes.md:419-422`, `:26-31`).
- **When a container restarts (Guarantee):** After `failureThreshold` consecutive failures of the startup or liveness probe, the container is restarted, honouring the termination grace period (`configure-liveness-readiness-startup-probes.md:412-418`).
- **Liveness design:** Liveness should detect only unrecoverable failures such as a deadlock (`configure-liveness-readiness-startup-probes.md:37-41`).

## 4. Termination
- **Order (Guarantee):**
  1. The Pod is marked Terminating.
  2. The `preStop` hook runs, and it counts against the grace period (default 30 s). If it is still running when the period ends, the kubelet adds a one-off 2-second extension (`pod-lifecycle.md:584-600`).
  3. SIGTERM (or the image's STOPSIGNAL) goes to PID 1 in each container, in arbitrary order (`pod-lifecycle.md:602-610`, `:572`).
  4. When the grace period expires, SIGKILL goes to any process still running (`pod-lifecycle.md:636-640`).
- **Endpoints (Guarantee):** At the same time, the control plane evaluates removing the Pod from EndpointSlices. Terminating endpoints stay listed with `ready=false`, so they get no regular traffic, while `serving` shows whether they can still drain (`pod-lifecycle.md:612-630`; `concepts/services-networking/endpoint-slices.md:86-117`).
- **Is 30 s enough?** No. Nothing in the docs guarantees that 30 seconds finishes long requests. The `preStop` hook shares that budget, and the docs say to raise `terminationGracePeriodSeconds` when needed (`pod-lifecycle.md:597-600`). Set it from the measured maximum request duration plus the `preStop` time.

## 5. Resources
- **Requests (Guarantee):** A container may use more than its request when the node has room (`concepts/configuration/manage-resources-containers.md:27-34`).
- **CPU limit (Guarantee):** Enforced by throttling. It is a hard limit (`manage-resources-containers.md:42-45`).
- **Memory limit (Guarantee):** Enforced reactively by OOM kills, and only under memory pressure (`manage-resources-containers.md:47-53`).
- **Limit without request:** If only a limit is set, it is copied as the request (`manage-resources-containers.md:63-67`).
- **Effect on HPA (Guarantee):** Utilization-based HPA computes utilization as a percentage of the request. If any container lacks a CPU request, utilization is undefined and the HPA takes **no action** on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`). Set CPU requests on every container.

## 6. HPA behaviour
- **Missing metrics and not-ready Pods (Guarantee):**
  - Missing metrics are assumed to be 100% of target on scale-down and 0% on scale-up.
  - Not-yet-ready Pods are assumed to be at 0% on scale-up.
  - If the recalculated ratio reverses direction or falls within tolerance, the HPA does not scale. Status still reports the raw utilization (`horizontal-pod-autoscale.md:167-202`).
- **Slow startup:** Readiness timing interacts with the 30 s initial-readiness delay and the 5-minute CPU initialization period (`horizontal-pod-autoscale.md:167-179`).
- **Downscale stabilization (Guarantee):** The default window is 300 s, using the highest recommendation from that window. Scale-up has no stabilization window by default (`horizontal-pod-autoscale.md:455-486`; `reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:90-170`).
- **Prereq:** A metrics API, usually Metrics Server, deployed separately (`horizontal-pod-autoscale.md:114-118`).
- **Config:** Set HPA `minReplicas ≥ 6`. *Inference:* if the HPA scales below six, `minAvailable: 5` blocks almost all evictions.

## 7. Network least privilege
- **Isolation (Guarantee):** A Pod becomes isolated for ingress or egress once any policy selecting it lists that direction. Allowed traffic is the union of the policies (they are additive), and reply traffic is allowed implicitly (`concepts/services-networking/network-policies.md:51-76`).
- **Both ends (Guarantee):** A connection needs the source's egress **and** the destination's ingress to allow it (`network-policies.md:78-81`).
- **Plan (Config):**
  - Start with default-deny for ingress and egress (`network-policies.md:214-262`).
  - Allow ingress only from the client or ingress Pods.
  - Allow egress to the database port, and allow ingress on the database side.
  - An egress-only or deny-egress policy must set `policyTypes: ["Egress"]` explicitly (`reference/kubernetes-api/policy-resources/network-policy-v1.md:62-66`).
- **DNS (Unestablished):** The NetworkPolicy pages give no DNS rule. The DNS Service uses 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:168`). *Inference:* with default-deny egress you must allow egress to it explicitly.
- **Prereq:** A CNI plugin that implements NetworkPolicy. Without one, policies have no effect (`network-policies.md:45-49`; `concepts/security/security-checklist.md:54-57`).

## 8. Secrets
- **Base64 is not protection.** Base64 is "obscured but not secret" (`concepts/configuration/secret.md:303-305`).
- **Storage (Guarantee):** Secrets are stored unencrypted in etcd by default.
- **Required steps (Config):** Enable encryption at rest, use least-privilege RBAC, restrict Secret access to specific containers, and consider an external secret store (`secret.md:35-48`; `tasks/administer-cluster/encrypt-data.md:415-446`, `:574-577` for checking the stored prefix).
- **Pod creation matters (Guarantee):** Anyone who can create Pods or Deployments in a namespace can read every Secret there and act as any ServiceAccount in it (`secret.md:37-40`; `concepts/security/rbac-good-practices.md:100-120`).
- **Git (Unestablished):** The docs give no rule for keeping Secrets in Git. *Inference:* base64 manifests in Git are plaintext to anyone who can read the repository. Do not commit them.

## 9. Storage reclaim
- **Defaults (Guarantee):** Dynamically provisioned PVs take the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`; `reference/kubernetes-api/config-and-storage-resources/storage-class-v1.md:93-95`).
- **Changing the policy:** The docs say a PV "must be edited or patched after it is created" if the class policy does not fit (`concepts/storage/persistent-volumes.md:201-210`). *Inference:* changing the StorageClass does not change existing PVs, so patch each important PV. The docs do not state this explicitly.
- **Retain vs Delete (Guarantee):**
  - `Retain`: after the PVC is deleted, the PV becomes Released. The storage asset survives, and cleanup is manual.
  - `Delete`: deleting the PVC removes both the PV and the external storage asset (`persistent-volumes.md:178-210`).
- **StatefulSet deletion or scale-down (Guarantee):** If the database runs as a StatefulSet in the cluster, deleting or scaling it down does **not** delete its PVCs by default. `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) changes that. It is feature-gated and does not apply to Pod replacement after a node failure (`concepts/workloads/controllers/statefulset.md:47-53`, `:387-436`).
- **Distinction:** Deleting a PVC triggers the reclaim policy. Deleting a StatefulSet triggers only the retention policy.

## 10. Prioritized checklist
1. **Secrets:** Remove plaintext Secrets from Git and rotate them. Enable and verify encryption at rest. Narrow RBAC, including who can create Pods (Q8).
2. **Storage:** Set `Retain` on database PVs, then confirm each PV's actual policy (Q9).
3. **Resources:** Set CPU requests on every container, plus memory limits. Confirm Metrics Server is running. Set HPA `minReplicas ≥ 6` (Q5–6).
4. **Probes and rollout:** Add startup, readiness and liveness probes. Use `maxUnavailable: 0`, `maxSurge: 1`, and a `progressDeadlineSeconds` above startup time (Q1, Q3).
5. **Termination:** Size the grace period and `preStop` from measured request times. Test draining with `serving` endpoints (Q4).
6. **Spreading and PDB:** Add zone spread. Set the PDB to `unhealthyPodEvictionPolicy: AlwaysAllow`. Run a test drain (Q1–2).
7. **Network:** Confirm the CNI enforces policy, then apply default-deny plus allow rules for clients, the database and DNS. Test both ends of each connection (Q7).

**Limits these docs do not guarantee, so they need validation:**
- Whether long requests finish within the chosen grace period, and whether load balancers honour draining (Q4).
- Whether the cluster has surge capacity and enough nodes in each zone to reschedule during a zone outage. The docs say nothing about rebalancing (Q2).
- Whether the CNI enforces NetworkPolicy, including non-TCP/UDP traffic, which is undefined (`network-policies.md:272-279`) (Q7).
- How the database handles failover, connection draining and data consistency. The docs do not cover this.
- Whether the storage driver supports `Delete`/`Retain` behaviour and any zone pinning (Q9).