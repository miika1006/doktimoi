# Decision memo: API Deployment on Kubernetes v1.32

**Verdict:** The design should not ship as proposed. Several of its safety assumptions are not guarantees in the v1.32 docs. Labels used below: **[G]** documented guarantee or behavior, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs. "Inference" marks my own reasoning rather than quoted text.

---

**1. PDB minAvailable: 5**

- **Node failure:** A PDB does not protect against node failure. "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" [G] (`concepts/workloads/pods/disruptions.md:130-132`).
- **Node drain:** Drain is a voluntary disruption (`disruptions.md:40-52`). Tools that call the Eviction API respect PDBs (`disruptions.md:107-109`). With 6 replicas and minAvailable 5, only one eviction is allowed at a time (inference). A budget that allows zero evictions blocks a drain forever (`tasks/run-application/configure-pdb.md:157-161`). By default, a drain also waits for unhealthy pods to become healthy, so the docs recommend the `AlwaysAllow` unhealthy-pod eviction policy [C] (`disruptions.md:138-141`).
- **Rolling update:** Pods taken down by a rollout count against the budget, but "Deployment and StatefulSet are not limited by PDBs when doing rolling upgrades" [G] (`disruptions.md:134-137`). With `maxUnavailable: 2`, the Deployment may drop to 4 available pods (`concepts/workloads/controllers/deployment.md:1191-1199`). That breaks the minAvailable 5 intent. It also uses up the budget, so drains are blocked while the rollout runs (inference).
- **Recommendation [C]:** Use `maxUnavailable: 0` with `maxSurge: 1` (or more). `maxUnavailable` may only be 0 when `maxSurge` is not 0 (`deployment.md:1191-1194`). Keep minAvailable 5, or relax it to 4 if drains must keep moving. Add `AlwaysAllow`.

**2. Zone spreading**

- **maxSkew** is the largest allowed difference between the number of matching pods in a domain and the global minimum. It defaults to 1, and 0 is not allowed (`reference/kubernetes-api/workload-resources/pod-v1.md:222`).
- **topologyKey** sets the domain. For zones you would use a zone node label; the docs' examples use `topology.kubernetes.io/zone`, which is an inference from examples, not a stated rule.
- **DoNotSchedule** (the default) leaves a pod unscheduled if placing it would break the skew limit. **ScheduleAnyway** places it anyway but prefers nodes that keep skew low (`concepts/scheduling-eviction/topology-spread-constraints.md:124-126`). That preference is weighed together with other scheduling priorities (`topology-spread-constraints.md:350-354`).
- **Recommendation [C]:** `maxSkew: 1` across zones, using `whenUnsatisfiable: DoNotSchedule`, with `minDomains: 3`. When fewer eligible domains exist than `minDomains`, the global minimum is treated as 0 (`topology-spread-constraints.md:109-112`).
- **When a zone is unavailable:** The scheduler learns which zones exist only from existing nodes. A zone with no nodes is not considered (`topology-spread-constraints.md:614-623`). Inference: with DoNotSchedule and minDomains 3, replacement pods may stay Pending, which keeps the skew but loses capacity. ScheduleAnyway keeps capacity but piles pods into the remaining zones.
- **Not guaranteed [N]:** Spread is not kept when pods are removed (`topology-spread-constraints.md:607-611`). Losing one zone takes out about 2 of the 6 pods, which is below 5. The PDB cannot prevent that.

**3. Probes for slow startup**

- **Startup probe:** Give it a `failureThreshold × periodSeconds` that covers the worst-case startup time, for example 30×10 = 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-348`).
- **When the other probes begin:** Liveness and readiness probes do not start, and their delays do not count, until the startup probe succeeds [G] (`configure-liveness-readiness-startup-probes.md:31-35`, `398-402`; `concepts/workloads/pods/pod-lifecycle.md:494-499`).
- **When traffic stops:** A failing readiness probe removes the Pod's IP from Service endpoints. Readiness counts as failed before the initial delay (`pod-lifecycle.md:486-491`; `configure-liveness-readiness-startup-probes.md:23-29`).
- **When a container restarts:** The container is killed and follows the restart policy when the liveness or startup probe fails (`pod-lifecycle.md:480-484`, `494-498`).
- **Recommendation [C]:** Readiness should check dependencies cheaply. Liveness should use a higher `failureThreshold`, so a pod is marked not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).

**4. Termination**

- **Sequence:** The `preStop` hook runs first, inside the grace period. The default grace period is 30 s. If `preStop` is still running when the grace period ends, the kubelet gives one extra 2 s (`pod-lifecycle.md:588-600`). Then SIGTERM is sent, and containers may receive it in any order (`pod-lifecycle.md:602-609`). When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:572-575`, `634-640`).
- **Endpoints:** At the same time, the control plane starts removing the pod from EndpointSlices. Terminating endpoints show `ready: false`. Use `serving` to check whether a terminating pod can still handle traffic (`pod-lifecycle.md:611-632`; `concepts/services-networking/endpoint-slices.md:104-107`). Eviction also honors `terminationGracePeriodSeconds` (`disruptions.md:143-145`).
- **Is 30 s enough?** **No.** Nothing in the docs guarantees that long requests finish in 30 s [N]. If `preStop` needs longer, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:597-600`). Set it to at least the longest request plus the `preStop` delay [C].

**5. Resources**

- **CPU limit:** A hard limit, enforced by throttling (`concepts/configuration/manage-resources-containers.md:43-46`) through CFS quota (`concepts/policy/node-resource-managers.md:33-35`).
- **Memory limit:** Enforced after the fact by OOM kills, and only under memory pressure (`manage-resources-containers.md:48-53`).
- **Throttling versus OOM:** Going over the CPU limit slows the container down. Going over the memory limit can kill it.
- **HPA and requests:** HPA utilization is a percentage of the request. If any container lacks a request, utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **Requirements:** Set a CPU request on **every** container, including sidecars [P]. Utilization-based HPA also needs Metrics Server, which is installed separately [P] (`horizontal-pod-autoscale.md:113-118`).

**6. HPA behavior**

- **Exclusions:** Pods being deleted and failed pods are ignored. Pods with missing metrics, and (for CPU) pods that are not yet ready, are set aside (`horizontal-pod-autoscale.md:153-165`).
- **Readiness windows:** "Not yet ready" is judged with two windows: `--horizontal-pod-autoscaler-initial-readiness-delay` (30 s) and `--horizontal-pod-autoscaler-cpu-initialization-period` (5 min) (`horizontal-pod-autoscale.md:166-178`).
- **Conservative recalculation:** Pods with missing metrics are counted as 100% for scale-down and 0% for scale-up. Not-yet-ready pods are counted as 0% during scale-up. If the recalculated ratio reverses direction or falls within tolerance, the HPA does nothing (`horizontal-pod-autoscale.md:180-197`).
- **Status:** The status shows the original, unadjusted average (`horizontal-pod-autoscale.md:199-202`).
- **Defaults:** The scale-down stabilization window is 300 s. Scale-up has none, and can add up to 4 pods or 100% every 15 s (`horizontal-pod-autoscale.md:461-486`).
- **Why scaling differs from the raw ratio:** The adjustments above, plus the 300 s window. Slow startup makes the result even more damped (inference).

**7. Network policy**

- **Isolation:** Pods are not isolated by default. A pod becomes isolated for ingress or egress once a policy that selects it lists that direction in `policyTypes`. Allowed rules add together, and reply traffic is allowed automatically (`concepts/services-networking/network-policies.md:59-78`).
- **Both ends:** A connection needs egress allowed at the source **and** ingress allowed at the destination (`network-policies.md:79-81`).
- **Prerequisite [P]:** The network plugin must implement NetworkPolicy. Without one, the policies have no effect (`network-policies.md:47-49`).
- **Plan [C]:**
  - Start with a policy that selects the API pods with both directions in `policyTypes`.
  - Allow ingress only from the ingress/load-balancer pods on the app port.
  - Allow egress only to the database pods or CIDR on the database port.
  - Allow egress to DNS. Inference: once egress is isolated, DNS is blocked unless allowed. kube-dns listens on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:166-172`).
  - Add a matching ingress policy on the database side.
- **Not established [N]:** Whether the plugin supports `endPort` (`network-policies.md:301-306`).

**8. Secrets**

- **Base64 is not protection.** It is encoding (`tasks/administer-cluster/encrypt-data.md:585-588`). Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. Anyone who can create a Pod, or indirectly a Deployment, in the namespace can read every Secret there (`concepts/configuration/secret.md:35-40`).
- **Required steps:** Turn on encryption at rest, use least-privilege RBAC, limit Secret access to specific containers, and consider an external secret store (`secret.md:42-48`). The docs say workload creation implicitly grants access to Secrets and to service-account permissions (`concepts/security/rbac-good-practices.md:102-109`).
- **Recommendation [C]:** Remove plaintext/base64 Secrets from Git. Inference: anyone with repository access can decode them.

**9. Storage reclaim**

- **How dynamically provisioned PVs get their policy:** They take the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`).
- **Changing the class afterwards:** The docs say that otherwise "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). Inference: changing the StorageClass does not change existing PVs. Patch each PV yourself.
- **Delete:** Removes both the PV and the external storage asset (`persistent-volumes.md:203-206`).
- **Retain:** Keeps the PV in Released state, and cleanup is manual (`persistent-volumes.md:187-199`).
- **PVC deletion versus StatefulSet deletion/scaling:**
  - Deleting a PVC triggers the reclaim policy.
  - Deleting or scaling down a StatefulSet does **not** delete its volumes (`concepts/workloads/controllers/statefulset.md:53-55`).
  - The exception is `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`; the default is Retain). It needs the `StatefulSetAutoDeletePVC` feature gate [P], and applies only to deletion or scale-down, not to node-failure replacement (`statefulset.md:389-420`).
- **Recommendation [C]:** Database volumes should use `Retain`.

**10. Prioritized rollout and validation checklist**

1. **[P]** Confirm the network plugin enforces NetworkPolicy, Metrics Server is running, encryption at rest is on, and the feature gates you need are enabled.
2. Move Secrets out of Git, enable encryption, and tighten RBAC, including who can create Pods/Deployments (§8).
3. Patch the database PVs to `Retain` and set the class for new PVs (§9).
4. Set CPU/memory requests on every container and pick limits deliberately (§5).
5. Add startup, readiness and liveness probes sized to measured startup time (§3).
6. Size `terminationGracePeriodSeconds` and `preStop` to the longest request (§4).
7. Use `maxUnavailable: 0` / `maxSurge ≥1`, minAvailable 5, `AlwaysAllow` (§1).
8. Add zone spread constraints and confirm all three zones have nodes (§2).
9. Apply default-deny NetworkPolicies, then allow-lists including DNS, and test both ends (§7).
10. Test the HPA under load, scale-down after 300 s, and the effect of pods that are not ready (§6).

**Limits that still need validation, because the docs do not guarantee them [N]:**

- (a) That real requests finish within the chosen grace period.
- (b) That the remaining replicas can handle full traffic after losing a zone, when 4 or fewer pods stay up.
- (c) That the network plugin really enforces policy, and how it handles `endPort`.
- (d) That the database tolerates connection drops during SIGTERM/SIGKILL.
- (e) That cluster or node autoscaling recreates nodes in an empty zone (`topology-spread-constraints.md:614-623`).
- (f) Probe thresholds compared with real worst-case startup time.