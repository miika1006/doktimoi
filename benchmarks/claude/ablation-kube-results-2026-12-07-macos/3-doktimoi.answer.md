I have the evidence I need. Here is the memo.

---

# Decision memo: API Deployment production design review (Kubernetes v1.32 docs)

**Recommendation: do not approve as proposed.** The PDB and the rollout settings contradict each other. Plaintext-equivalent Secrets in Git and default-allow networking are not acceptable. Storage needs an explicit reclaim decision. All paths below are relative to `docs/`.

Each answer separates four kinds of claim: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs.

## 1. Does the PDB guarantee five replicas?

No, in two of the three cases.

- **Node failure:** **[G]** This is an involuntary disruption ("hardware failure", "node disappears") (`concepts/workloads/pods/disruptions.md:21-34`). "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:92-145`, specifically lines 130-131). If a node holding two replicas fails, availability drops to four.
- **Node drain:** **[G]** Drain goes through the Eviction API. Evictions that would breach the budget are rejected and retried until the timeout (`disruptions.md:108-117`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time. **[C]** Drain waits for unhealthy Pods by default. The docs recommend the `AlwaysAllow` unhealthy-pod eviction policy (`disruptions.md:139-142`). **[G]** Deleting Pods or Deployments directly bypasses PDBs (`disruptions.md:62-65`).
- **Rolling update:** **[G]** Deployments "are not limited by PDBs when doing rolling upgrades", although those Pods still count against the budget (`disruptions.md:133-137`). `maxUnavailable: 2` allows availability to fall to 4 (`concepts/workloads/controllers/deployment.md:1183-1210`).

**Recommendation [C]:** set `maxUnavailable: 0, maxSurge: 1`. Surge cannot be 0 when maxUnavailable is 0, and the reverse also holds (`deployment.md:1191-1204`). Expect extra resource use, because terminating Pods are not counted toward availableReplicas (`deployment.md:327-332`). `maxUnavailable: 1` is the most the five-replica goal allows.

## 2. Zone spreading

**[C]** Use `topologySpreadConstraints` with `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, and a labelSelector that matches the app. With `whenUnsatisfiable: DoNotSchedule`, maxSkew is the largest allowed gap between a zone's count and the global minimum. With `ScheduleAnyway`, the scheduler only prefers placements that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:76-126`). DoNotSchedule leaves the Pod Pending (`:262-333`, specifically 292-295). ScheduleAnyway always schedules, but the preference is weighed against other scoring (`:343-354`). **[C]** Add `minDomains: 3`, which only works with DoNotSchedule. If fewer eligible domains exist, the global minimum is treated as 0 (`:76-126`). Use `matchLabelKeys: [pod-template-hash]` so a rollout's old and new ReplicaSets are spread separately (`:150-160`).

**Zone unavailable [N/G]:** The scheduler learns zones only from existing nodes. A zone scaled to zero nodes is not considered (`:605-623`). **[G]** "No guarantee that the constraints remain satisfied when Pods are removed" (`:605-609`). With DoNotSchedule and minDomains 3, replacements for a lost zone may stay Pending. That is the trade-off to choose deliberately: strict balance (Pending Pods) versus capacity (ScheduleAnyway).

## 3. Probes for slow startup

**[C]** Use a `startupProbe` on the same endpoint as liveness, with `failureThreshold × periodSeconds` covering worst-case startup. The docs' example uses 30 × 10 s = 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`; `concepts/workloads/pods/pod-lifecycle.md:544-557`). **[G]** "All other probes are disabled if a startup probe is provided, until it succeeds." A failed startup probe kills the container (`pod-lifecycle.md:474-500`). Liveness and readiness delays start only after startup succeeds (`configure-…-probes.md:398-402`).

- **Traffic stops** when readiness fails `failureThreshold` times. The kubelet keeps the container running and sets Ready=false (`:413-421`). The Pod IP is removed from Service endpoints (`pod-lifecycle.md:486-490`).
- **Restart** happens when liveness or startup fails `failureThreshold` times (`configure-…-probes.md:413-418`).

**[C]** Give liveness a higher failureThreshold than readiness, so the Pod is not-ready before it is killed (`:19-22`). Liveness must reflect only unrecoverable failure (`:37-41`). It should not depend on the database, though that last point is my inference.

## 4. Termination order; is 30 s enough?

**[G]** The Pod is marked Terminating with a deadline (`pod-lifecycle.md:584-590`). The `preStop` hook runs first. The default grace period is 30 s. If preStop is still running when the grace period expires, the kubelet adds one 2-second extension (`:591-601`). Then SIGTERM goes to PID 1, in arbitrary order across containers (`:603-610`). When the grace period expires, SIGKILL goes to any remaining processes (`:636-640`). preStop time comes out of the same grace-period clock. **[G]** At the same time, endpoints are marked `terminating` with `ready=false`. They are not removed immediately, and `serving` reflects actual readiness (`:612-634`; `concepts/services-networking/endpoint-slices.md:86-117`).

**30 s is not guaranteed to finish long requests [N].** Nothing in the docs bounds request duration. **[C]** Set `terminationGracePeriodSeconds` larger than (preStop drain + longest request), as the docs' note requires when the hook needs longer (`pod-lifecycle.md:597-600`). Eviction honors this value (`disruptions.md:144-145`).

## 5. Resources

**[G]** A CPU limit is enforced by throttling. A memory limit is enforced by OOM kill, reactively, and only under memory pressure (`concepts/configuration/manage-resources-containers.md:27-67`, specifically 42-53). If only a limit is set, the request defaults to that limit (`:62-66`). **[G]** CPU limits "can have unintended effects on auto-scaling". A memory limit higher than the request can expose the node to OOM (`concepts/security/security-checklist.md:138-152`). **[G]** HPA utilization is a percentage of the request. If any container lacks the request, utilization is undefined and "the autoscaler will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-102`). **[C]** Set CPU requests on every container, including sidecars. Set memory request equal to the limit. Weigh omitting a CPU limit against the throttling risk.

## 6. HPA behaviour

**[G]** Pods with missing metrics are set aside (`horizontal-pod-autoscale.md:160-161`). They are then assumed to use 100% of target on scale-down and 0% on scale-up. Not-yet-ready Pods are assumed to use 0% on scale-up. The result is recomputed, and if the direction reverses or falls within tolerance, nothing happens (`:167-202`). The readiness window is set by `--horizontal-pod-autoscaler-initial-readiness-delay` (default 30 s) and `--horizontal-pod-autoscaler-cpu-initialization-period` (default 5 min) (`:167-178`). Status shows the *original* utilization (`:198-202`). **[G]** The default scale-down stabilization window is 300 s. Scale-up has no window and is capped at 100% or 4 Pods per 15 s (`:455-486`).

Scaling therefore lags the raw ratio. Slow-starting Pods damp scale-up, so set `minReplicas` with headroom; this is my inference.

## 7. Least-privilege networking

**[P]** NetworkPolicy needs a network plugin that enforces it. Without one, creating a policy "will have no effect" (`concepts/services-networking/network-policies.md:45-49`; `concepts/security/multi-tenancy.md:230-234`). **[G]** Pods are non-isolated by default. Any policy that selects a Pod with Ingress or Egress in its policyTypes isolates it in that direction. Policies are additive (a union), and replies are allowed implicitly. A connection needs both the source's egress and the destination's ingress to allow it. Traffic from the Pod's node is always allowed (`network-policies.md:51-81`, `:1-44`).

**[C]** Apply a namespace default-deny for both ingress and egress (`:234-262`). Then allow:

- ingress from the ingress controller or clients on the API port
- egress to the database on its port
- egress to DNS, which multi-tenancy guidance recommends (`multi-tenancy.md:217-220`)

**[N]** `network-policies.md` gives no DNS port. A search found no "dns" or "53" in that file, so verify the DNS selectors and ports. The database also needs a matching ingress policy. **[G]** Enforcement on new Pods and existing connections may lag or be implementation-defined (`network-policies.md:355-394`, `:464-472`).

## 8. Secrets

**base64 is not protection.** **[G]** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. Anyone who can create a Pod, or a Deployment, in the namespace can read any Secret there (`concepts/configuration/secret.md:35-51`). Required steps from that page:

- encryption at rest
- least-privilege RBAC
- restricting Secret access to specific containers
- considering external stores

**[G]** Permission to create workloads implicitly grants access to Secrets, PVs, and every ServiceAccount's API access in the namespace. Namespace boundaries are "weak" (`concepts/security/rbac-good-practices.md:100-120`). **[P]** Encryption applies on write, so existing data must be rewritten and verified (`tasks/administer-cluster/kms-provider.md:339-344`). Remove the Secrets from Git. **[N]** These docs do not cover Git-side tooling.

## 9. Storage reclaim

**[G]** Dynamically provisioned PVs take the StorageClass `reclaimPolicy` (default `Delete`) when they are created (`concepts/storage/storage-classes.md:126-135`). Otherwise "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`). **[N]** The docs do not explicitly say what changing an existing class does to existing PVs. Because the policy is assigned at creation and patching is per-PV, my inference is that existing PVs keep their old policy. Patch them individually and verify.

- **Retain:** after the PVC is deleted, the PV becomes "Released". The data remains and must be reclaimed manually (`persistent-volumes.md:185-199`).
- **Delete:** removes the PV and the backing storage asset (`:201-206`).

**[G]** Deleting or scaling down a StatefulSet does not delete its volumes (`concepts/workloads/controllers/statefulset.md:47-54`). `persistentVolumeClaimRetentionPolicy` defaults to Retain, and only applies on StatefulSet deletion or scale-down (`:387-421`). Deleting a *PVC*, however, can delete the volume, depending on the reclaim policy (`tutorials/stateful-application/cassandra.md:239-246`).

## 10. Prioritized rollout and validation checklist

1. **[P]** Confirm the CNI enforces NetworkPolicy. Apply default-deny, then the DNS, database, and ingress allows. Test from both ends.
2. **[P]** Enable and verify encryption at rest. Remove Secrets from Git. Restrict get/list on Secrets and Pod/workload creation through RBAC.
3. Patch database PVs to `Retain` and set the StorageClass reclaim policy deliberately.
4. Set CPU and memory requests on every container. Configure the HPA with `minReplicas` ≥ 6 and leave the default 300 s scale-down window.
5. Configure startup, readiness, and liveness probes, and measure the worst-case startup time.
6. Add preStop, and set the grace period to cover drain plus the longest request.
7. Use `maxUnavailable: 0, maxSurge: 1`. Keep the PDB at `minAvailable: 5` with `AlwaysAllow`.
8. Add zone spread constraints. Test a drain, a node loss, and a zone loss.

**Limits that still need validation (not guaranteed by these docs):**

- **(a)** Request duration versus the grace period. 30 s or any other value is not proven sufficient.
- **(b)** Availability during node or zone failure. The PDB cannot prevent involuntary loss, and Pending Pods are possible under DoNotSchedule.
- **(c)** Real startup time, which is the basis for the probe thresholds.
- **(d)** CNI enforcement timing and how it handles existing connections.
- **(e)** Cluster spare capacity for surge Pods and rescheduling.
- **(f)** Behaviour of the stateful database during failover. These documents do not cover the application side.