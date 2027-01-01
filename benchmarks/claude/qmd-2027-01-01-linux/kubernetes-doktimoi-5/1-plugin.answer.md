# Decision memo: six-replica API on Kubernetes v1.32

**Recommendation: do not approve the design as written.** Three parts of it either contradict each other or rest on guarantees the supplied docs do not give:
- The rollout setting (`maxUnavailable: 2`) conflicts with the PDB (`minAvailable: 5`).
- The 30-second grace period is not shown to be enough for long requests.
- Base64 Secrets stored in Git are not protected.

Below, **Guarantee** means the docs state it, **Config** means it is our choice, **Prereq** means it depends on the cluster, and **Not established** means the docs don't show it. Citations are `path:lines` under the docs folder.

---

**1. Does the PDB guarantee five available replicas?**

No, not in any of the three cases.
- **Node failure:** This is an involuntary disruption (`concepts/workloads/pods/disruptions.md:26-34`). "Involuntary disruptions… cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:126-131`). The docs also say a budget "does not truly guarantee" its minimum (`tasks/run-application/configure-pdb.md:148-155`).
- **Node drain:** This is a voluntary eviction, so the PDB applies here. With 6 replicas and minAvailable 5, only one Pod can be evicted at a time. If the budget is already used up, the drain waits. If the budget were set to the full replica count, the drain would never complete (`configure-pdb.md:157-161`). Deleting Pods or Deployments directly skips the PDB entirely (`disruptions.md:62-65`).
- **Rolling update:** Pods taken down by a rollout count against the budget, but "Deployment and StatefulSet are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With `maxUnavailable: 2`, the rollout may drop to 4 available Pods (`concepts/workloads/controllers/deployment.md:1190-1200`). That is below the PDB's 5, and the PDB will not stop it.
- **Recommended config:** `maxUnavailable: 0` with `maxSurge: 1`. This is valid because only one of the two may be 0 (`deployment.md:1194, 1205`). Surge Pods also count against capacity and the 130% ceiling (`deployment.md:1207-1211`).
- **Inference:** If a drain runs during a rollout, it will likely stall, because the rollout has already used the budget.

**2. How should replicas be spread across zones?**

Use `topologyKey` set to the zone node label, `maxSkew: 1`, and a `labelSelector` that matches the API Pods (`concepts/scheduling-eviction/topology-spread-constraints.md:60-126`).
- **maxSkew:** Under `DoNotSchedule`, this is the largest allowed difference from the global minimum across zones. `DoNotSchedule` is the default (`:81-91, :122-126`).
- **topologyKey:** Nodes with the same label value form one domain. Nodes without the label are skipped (`:111-116, :290-295`).
- **DoNotSchedule vs. ScheduleAnyway:** With `DoNotSchedule`, a Pod that can't meet the constraint stays Pending (`:290-295`). With `ScheduleAnyway`, the Pod is always scheduled, but the spread preference is "jointly normalized" with other priorities, so balance is not guaranteed (`:350-354`).
- **Zone outage (not established):** The docs do not describe what happens when a zone goes down. **Inference:** if a zone with nodes that still count as eligible can't take Pods, `DoNotSchedule` may leave replacement Pods Pending, while `ScheduleAnyway` piles them into the surviving zones. `minDomains` only works with `DoNotSchedule` (`:95-110`). This needs a failure test.

**3. Which probes fit slow startup?**
- **startupProbe:** Use the same check as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup. All other probes are disabled until it succeeds. If it never succeeds, the container is killed and handled by `restartPolicy` (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`; `concepts/workloads/pods/pod-lifecycle.md:493-498`).
- **readinessProbe:** Before its first check, readiness counts as Failure. When it fails, the Pod's IP is removed from the Service's endpoints, so traffic stops there; the container is not restarted (`pod-lifecycle.md:485-490`). It keeps running for the container's whole lifetime (`configure-liveness-readiness-startup-probes.md:360-362`).
- **livenessProbe:** Takes over after startup succeeds. When it fails, the container is killed and restarted (`pod-lifecycle.md:479-483`).
- **Readiness and liveness are independent.** Use `initialDelaySeconds` or the startup probe to delay readiness (`configure-liveness-readiness-startup-probes.md:364-368`).
- **Config:** The thresholds need real startup measurements.

**4. Termination order and the 30-second grace period**

The order is as follows (`pod-lifecycle.md:559-640`):
1. The Pod is marked Terminating, and the grace-period clock starts. The default is 30 seconds.
2. The `preStop` hook runs. Its time comes out of the same grace period, with a one-time 2-second extension if it overruns.
3. SIGTERM (or the image's STOPSIGNAL) is sent to each container, in arbitrary order.
4. At the same time, the control plane starts removing the Pod from EndpointSlices. Terminating endpoints get `ready=false`, while the `serving` condition still shows their actual readiness (`concepts/services-networking/endpoint-slices.md:104-108`).
5. When the grace period ends, SIGKILL is sent.

**30 seconds is not guaranteed to finish long requests.** The docs say: "If the preStop hook needs longer… you must modify terminationGracePeriodSeconds" (`pod-lifecycle.md:596-601`). Set it from the measured worst request time plus the preStop time.

**5. CPU requests, CPU limits, memory limits, and HPA**
- **Requests:** A container may use more than its request if the node has spare capacity (`concepts/configuration/manage-resources-containers.md:27-34`).
- **CPU limit:** Enforced by throttling; it is a hard cap (`:42-46`).
- **Memory limit:** Enforced by OOM kill, and only reactively under memory pressure (`:48-54`).
- **Missing CPU requests break HPA:** If any container lacks the request, "CPU utilization for the Pod will not be defined and the autoscaler will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:99-102`). Utilization is measured as usage divided by request (`:271-274`).
- **Sidecars:** Usage is summed across containers, which can hide one hot container. Consider a `ContainerResource` metric (`:276-281, :300-311`).

**6. HPA with missing metrics and not-yet-ready Pods**

These rules come from `horizontal-pod-autoscale.md:129-202`:
- Pods being deleted are ignored, and failed Pods are discarded.
- Pods with missing metrics are set aside. For scale-down they are assumed to use 100% of the target; for scale-up, 0%.
- For CPU, Pods that are not yet ready are set aside and then treated as using 0%, which damps scale-up. The related flags default to 30 seconds and 5 minutes.
- No scaling happens if the ratio is within the 0.1 tolerance, or if the recomputed ratio reverses direction.
- The status field reports the original, unadjusted utilization.
- Scale-down uses a default 300-second stabilization window. Scale-up has none and is capped at 4 Pods or 100% per 15 seconds (`:461-486`).

This is why actual scaling can differ from the raw ratio. Slow startup makes scale-up lag further behind.

**7. Least-privilege networking**
- **Prereq:** NetworkPolicy is enforced only by a network plugin that supports it. Without one, policies "will have no effect" (`concepts/services-networking/network-policies.md:47-49`). Some plugins don't support `endPort` (`:301-307`).
- **Isolation:** A Pod is isolated for ingress or egress only when a policy selecting it lists that direction in `policyTypes`. Allowed traffic is the union of all applicable policies, and reply traffic is implicitly allowed (`:59-77, :109-113`).
- **Both ends:** A connection needs both the source's egress and the destination's ingress to allow it (`:79-81`).
- **Plan (Config):**
  - Default-deny for both ingress and egress (`:214-262`).
  - Allow ingress to the API only from the ingress or client Pods.
  - Allow egress from the API to the database port.
  - Allow ingress to the database from the API.
- **DNS (not established):** No excerpt covers DNS. **Inference:** under egress isolation, DNS must be explicitly allowed, and that must be tested.

**8. Is base64 enough for Secrets?**

No. By default, Secrets are stored unencrypted in etcd. Anyone with API or etcd access can read them. Anyone who can create a Pod, even indirectly by creating a Deployment, can read every Secret in that namespace (`concepts/configuration/secret.md:35-40`).
- **Minimum steps** (`secret.md:42-48`): turn on encryption at rest, use least-privilege RBAC, restrict which containers can see each Secret, and consider an external secret store.
- **Encryption at rest:** Existing Secrets must be rewritten to become encrypted (`tasks/administer-cluster/encrypt-data.md:590-599`).
- **RBAC:** `list` and `watch` permissions effectively reveal Secret contents (`concepts/security/rbac-good-practices.md:95-98`). The built-in `edit` role can read Secrets and run Pods as any ServiceAccount (`reference/access-authn-authz/rbac.md:667-672`).
- **Git:** Base64 values in Git are effectively plaintext. **Inference:** move them out of Git.

**9. Reclaim policy, PVs, and StatefulSet volumes**
- **StorageClass vs. PV:** Dynamically provisioned PVs inherit the StorageClass's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`). The docs say the StorageClass should be set correctly up front, "otherwise, the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`).
- **Existing PVs (not established):** The docs do not say that editing a StorageClass changes existing PVs. **Inference:** treat it as not retroactive, and patch each PV yourself.
- **Delete:** Deleting the PVC removes both the PV and the backing storage (`persistent-volumes.md:203-206`).
- **Retain:** After the PVC is deleted, the PV becomes "Released". Cleanup and deletion of the storage are manual (`:187-199`).
- **StatefulSets:** PVCs are kept by default when the StatefulSet is deleted or scaled down. `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`) can change that, and it requires the `StatefulSetAutoDeletePVC` feature gate. It applies only to deletion or scale-down, not to replacing a failed Pod (`concepts/workloads/controllers/statefulset.md:391-421`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:132-143`).
- **Net effect:** Under a `Delete` reclaim policy, deleting the PVC is what destroys the data. Deleting or scaling the StatefulSet does not, by default.

**10. Prioritized rollout and validation checklist**

Do these in order:
1. **Secrets:** Remove them from Git and rotate them. Turn on encryption at rest and rewrite existing Secrets. Narrow RBAC for Secrets and for Pod creation.
2. **Storage:** Set the database PVs and StorageClass to `Retain`, and check each existing PV.
3. **Resources:** Add CPU and memory requests to every container before relying on the HPA.
4. **Probes:** Add startup, readiness, and liveness probes sized from measurements.
5. **Rollout:** Set `maxUnavailable: 0` and `maxSurge: 1`. Keep the PDB, but know it only protects against evictions.
6. **Zone spread:** Add a zone topology spread constraint and decide between `DoNotSchedule` and `ScheduleAnyway`.
7. **Termination:** Add a `preStop` hook and set `terminationGracePeriodSeconds` from the measured worst-case request time.
8. **Networking:** Confirm the network plugin enforces NetworkPolicy, then apply default-deny plus the allow rules, including DNS.
9. **Drills:** Drain a node in the middle of a rollout, take down a zone, and run a load test that triggers HPA scaling.

Limits that still need application or cluster validation, because these docs don't guarantee them:
- **Drain time:** whether the grace period covers the longest request, and how quickly clients stop sending to terminating endpoints.
- **Zone loss:** scheduling behavior and capacity when a zone is lost. The docs don't describe it.
- **Plugin support:** whether the network plugin enforces NetworkPolicy, and which DNS rules are needed.
- **Storage backend:** whether it honors reclaim policies, and whether the feature gate is on.
- **Node drains:** whether PDB-blocked drains fit the maintenance windows.
- **Autoscaling lag:** how fast the HPA reacts given slow startup and the readiness windows.