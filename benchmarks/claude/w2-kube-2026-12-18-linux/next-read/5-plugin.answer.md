I have all the evidence I need and am writing the memo now.

# Decision memo: six-replica API design review (Kubernetes v1.32 docs)

**Verdict:** Do not approve as proposed. Three parts work against each other or protect less than they appear to: `minAvailable: 5` with `maxUnavailable: 2`, default-allow networking, and base64 Secrets in Git. All paths below are relative to `docs/`. Each point is labelled as one of: **Guarantee** (the docs promise it), **Config** (a setting the team chooses), **Prereq** (something that must already be in place) or **Not established** (the docs don't settle it). "Inference" marks my own reasoning, which has no citation.

**1. PDB and its three cases**
- **Node failure:** no protection. The PDB cannot stop involuntary disruptions, though they still count against the budget (`concepts/workloads/pods/disruptions.md:131-132`). Hardware failure and a node dropping out of the cluster are listed as involuntary (`concepts/workloads/pods/disruptions.md:23-38`). The budget "does not truly guarantee" the stated number of Pods (`tasks/run-application/configure-pdb.md:148-155`).
- **Node drain:** protected, but only by tools that use the Eviction API. `kubectl drain` retries rejected evictions until a timeout (`concepts/workloads/pods/disruptions.md:107-116`). Evicted Pods still get their grace period (`disruptions.md:143-145`).
- **Scheduler preemption:** best effort only. The PDB can be violated (`concepts/scheduling-eviction/pod-priority-preemption.md:232-238`).
- **Rolling update:** not limited by the PDB. Rollout Pods count against the budget, but the Deployment's own strategy controls the rollout (`disruptions.md:134-137`). The Deployment keeps available replicas between `replicas - maxUnavailable` and `replicas + maxSurge` (`concepts/workloads/controllers/deployment.md:327-332`). So `maxUnavailable: 2` allows 4 of 6 Pods to be available, below the intended 5.
- **HPA interaction (inference):** if the HPA scales down to 5 replicas, `minAvailable: 5` means zero voluntary evictions, and drains never finish (`configure-pdb.md:157-161`).
- **Recommendation (Config):**
  - Use PDB `maxUnavailable: 1`, which the docs recommend because it adapts as the replica count changes (`configure-pdb.md:172-176`).
  - Use Deployment `maxUnavailable: 0` and `maxSurge: 1`.
  - Consider the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:139-142`).
  - Surge Pods need spare capacity. Terminating Pods are not counted as available, so resource use can exceed `replicas + maxSurge` (`deployment.md:327-332`).

**2. Spreading across zones**
- **Settings:** `topologyKey` names a node label. Each value of that label is one domain, for example one zone (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`).
- **`maxSkew` with `DoNotSchedule`:** the maximum allowed difference from the global minimum. With `ScheduleAnyway`, it only gives preference to placements that reduce skew (`:78-93`).
- **`DoNotSchedule` (the default):** the Pod is not scheduled if the constraint can't be met. `ScheduleAnyway` still schedules it, preferring nodes that minimize skew (`:125-126`). That preference is weighed together with other scoring (`:350-354`).
- **`minDomains`:** requires `DoNotSchedule` and counts missing domains as zero (`:95-116`).
- **Recommendation (Config):** `topology.kubernetes.io/zone`, `maxSkew: 1`, `DoNotSchedule`, and `minDomains: 3`.
- **If a zone is unavailable:**
  - Inference: strict spreading can leave replacement Pods Pending, while `ScheduleAnyway` keeps capacity but skews placement.
  - Not established: the scheduler only knows about zones from existing nodes. A node group scaled to zero is invisible to it (`:607-623`).
  - Not established: spreading is not maintained when Pods are removed, so scaling down can leave zones imbalanced (`:607-610`).

**3. Probes for slow startup**
- **Startup probe:** use the same check as liveness, with `failureThreshold × periodSeconds` at least the worst-case startup time. The docs' example is 30 × 10 = 300 s. If it never succeeds, the container is killed (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **When the other probes begin:** all other probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:492-498`). Liveness and readiness delays start only after that (`configure-liveness-readiness-startup-probes.md:398-402`).
- **When traffic stops:** when readiness fails, the Pod's IP is removed from Service endpoints. Readiness is `Failure` before its initial delay (`pod-lifecycle.md:485-490`). The container keeps running and `Ready` is set to false (`configure-liveness-readiness-startup-probes.md:419-423`).
- **When a container restarts:** after `failureThreshold` consecutive liveness or startup failures (`:413-418`; `pod-lifecycle.md:478-482`).
- **Config:** give liveness a higher `failureThreshold` than readiness, so the Pod goes not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).

**4. Termination order**
- **Sequence:**
  1. The Pod is marked Terminating and the grace-period clock starts.
  2. `preStop` runs.
  3. If the hook overruns, the kubelet allows a one-time 2-second extension.
  4. SIGTERM is sent to PID 1 in each container, in arbitrary order (`pod-lifecycle.md:584-612`).
  5. When the grace period expires, SIGKILL is sent (`:636-640`).
- **Same clock:** `preStop` time comes out of the grace period. If the hook needs longer, raise `terminationGracePeriodSeconds` (`:597-602`).
- **Endpoints:** in parallel, endpoints are marked terminating with `ready=false`, so load balancers stop sending regular traffic. The `serving` condition shows whether the Pod can still serve while draining (`:614-632`; `concepts/services-networking/endpoint-slices.md:102-117`).
- **Is 30 seconds enough? No guarantee.** 30 s is only the default (`pod-lifecycle.md:594`). Whether long requests finish in time is **Not established**. Measure the p99 request length plus `preStop` time, and set the grace period above that.

**5. Resources**
- Containers may use more than their request if the node has spare capacity (`concepts/configuration/manage-resources-containers.md:27-35`).
- **CPU limit:** a hard limit enforced by throttling.
- **Memory limit:** enforced reactively by OOM kills, only under memory pressure (`:36-61`).
- **HPA:** utilization is measured as a percentage of the request (`tasks/run-application/horizontal-pod-autoscale.md:89-95`). If any container lacks a CPU request, utilization is undefined and the HPA takes no action on that metric (`:100-103`). **Prereq:** set CPU requests on every container, including sidecars.

**6. HPA behaviour**
- **Prereq:** the metrics API, usually Metrics Server, deployed separately (`horizontal-pod-autoscale.md:115-118`, `352-361`).
- **Basic ratio:** `ceil(current × ratio)`, with no action within a 0.1 tolerance (`:131-148`). Pods that are terminating or failed are ignored (`:150-158`).
- **Missing metrics:**
  - Pods without metrics are set aside, then assumed to use 100% of target when scaling down and 0% when scaling up.
  - Not-yet-ready Pods are assumed to use 0%. This damps scaling (`:160-191`).
  - The "not yet ready" windows are 30 s and 5 min (`:167-178`). Slow startup interacts with these.
- **Final decision:** the ratio is recalculated, and no action is taken if the direction reverses (`:193-197`). Status shows the original, unadjusted value (`:199-202`).
- **Scale-down:** the default stabilization window is 300 s. Scale-up has no stabilization window, but is limited per 15 s to 4 Pods or 100%, whichever is larger (`:457-486`).
- **Why results differ from the raw ratio:** tolerance, the adjustments above, stabilization, and rate policies.

**7. Network least privilege**
- **Prereq:** the network plugin (CNI) must support NetworkPolicy. Without an implementing controller, policies have no effect (`concepts/services-networking/network-policies.md:47-49`).
- **Isolation:** a Pod becomes isolated for a direction only when a policy that selects it lists that direction in `policyTypes`. Reply traffic is allowed automatically, and policies combine additively (`:59-65`).
- **Both ends:** a connection needs the source's egress policy and the destination's ingress policy to allow it (`:79-81`).
- **Config:**
  - Default-deny ingress and egress for the namespace.
  - Ingress to the API only from the ingress tier.
  - Egress from the API only to the database port.
  - Matching ingress on the database side (`:120-138` shows the pattern).
- **DNS:** I found no DNS-specific policy example. Inference: once egress is denied, DNS lookups also need an explicit egress allow; validate this on your CNI.
- **`ipBlock`:** whether address rewriting (NAT) happens before or after policy checks varies by plugin (`:194-199`).

**8. Secrets**
- **Base64 is not protection.** Base64 is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. Anyone who can create a Pod in the namespace can read any Secret there, including indirectly by creating a Deployment (`secret.md:35-47`).
- **Required:**
  - Encryption at rest, which is optional (**Prereq**, `tasks/administer-cluster/securing-a-cluster.md:253-265`).
  - Least-privilege RBAC.
  - Restricting Secret access to specific containers.
- **RBAC note:** the `edit` role can run Pods as any ServiceAccount (`reference/access-authn-authz/rbac.md:667-672`).
- **Git:** the base64 files in Git should be removed. A secret-management tool to replace them is **Not established** by these docs.

**9. Storage reclaim**
- **Defaults:** dynamically provisioned PVs inherit the StorageClass `reclaimPolicy`, which defaults to `Delete`. Manually created PVs keep the policy they had at creation (`concepts/storage/storage-classes.md:128-135`).
- **Changing the StorageClass:** the docs say that if the class wasn't configured as intended, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). Inference: changing the StorageClass does not alter existing PVs; patch each PV.
- **`Delete`:** removes both the PV and the external storage asset (`persistent-volumes.md:203-206`).
- **`Retain`:** after the PVC is deleted, the PV is "Released" and must be cleaned up and deleted manually (`:187-199`).
- **StatefulSets:** deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). PVCs are kept until deleted manually (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:132`). The optional `persistentVolumeClaimRetentionPolicy` changes this (feature gate, `statefulset.md:391-398`). It does not apply to replacements after node failure (`:417-421`).
- **The real risk:** deleting a PVC under `Delete` destroys the data. Use `Retain` for database volumes.

**10. Prioritized checklist**
1. Confirm the CNI enforces NetworkPolicy. Apply default-deny, then allow rules on both ends, plus DNS egress. Test denied paths.
2. Enable encryption at rest, remove Secrets from Git, and tighten RBAC, including who can create Pods and workloads.
3. Patch existing PVs to `Retain`, and set `reclaimPolicy: Retain` on the class.
4. Set PDB `maxUnavailable: 1` and Deployment `maxUnavailable: 0` / `maxSurge: 1`. Check surge capacity in each zone.
5. Add zone spreading (`maxSkew: 1`, `DoNotSchedule`, `minDomains: 3`).
6. Add startup, readiness and liveness probes sized from measured startup time.
7. Add a `preStop` hook and a grace period above measured drain time. Handle SIGTERM.
8. Set CPU and memory requests and limits on all containers. Confirm Metrics Server is running.
9. Validate: drain a node, simulate a zone outage, run a rollout under load, run an HPA load test.

**Limits that still need validation (not guaranteed by these docs):**
- **(a)** Five available replicas during node or zone failure; the PDB cannot prevent this (`configure-pdb.md:148-155`).
- **(b)** Long requests finishing within any particular grace period (`pod-lifecycle.md:597-602`).
- **(c)** Zone capacity and whether the autoscaler is aware of zones, needed to place Pending or surge Pods (`topology-spread-constraints.md:612-623`).
- **(d)** Whether the CNI handles NetworkPolicy, `ipBlock` and NAT the same way (`network-policies.md:194-199`).
- **(e)** Database failover and data consistency, which these docs do not address.