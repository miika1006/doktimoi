# Decision memo: six-replica API Deployment (Kubernetes v1.32 docs)

**Verdict: do not approve as proposed.** Four parts of the design conflict with the docs. The PDB does not protect rolling updates. `maxUnavailable: 2` drops the Deployment below the five Pods the PDB is meant to keep. Base64 is not protection for Secrets. Dynamically provisioned storage defaults to `Delete`. Each answer below is labelled **G** (documented guarantee), **C** (configuration choice), **P** (prerequisite) or **U** (the docs do not establish it). All paths are relative to `docs/`.

## 1. Does the PDB guarantee five replicas?

No, in none of the three cases.
- **Node failure (G):** Node failure is an involuntary disruption (`concepts/workloads/pods/disruptions.md:23-35`). A PDB cannot prevent it, although the lost Pods still count against the budget (`disruptions.md:130-131`). The docs say a budget "does not truly guarantee" the number of available Pods. A node that fails while the app is already at the minimum takes it below the minimum (`tasks/run-application/configure-pdb.md:148-155`).
- **Node drain (G):** A drain is voluntary and goes through eviction. An eviction is allowed only if at least `minAvailable` Pods are still available afterwards (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:70-72`). With 6 replicas, `minAvailable: 5` allows one eviction at a time. By default, the drain waits for unhealthy Pods to become healthy. The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:138-141`). If `minAvailable` equals the replica count, a drain never completes (`configure-pdb.md:157-161`).
- **Rolling update (G):** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). Deleting Deployments or Pods also bypasses the PDB (`disruptions.md:61-64`).

**Recommendation (C):** Use `maxUnavailable: 0` and `maxSurge: 1` (or 2). Kubernetes keeps `availableReplicas` between `replicas - maxUnavailable` and `replicas + maxSurge` (`concepts/workloads/controllers/deployment.md:327-332`, `1185-1187`). Consider a PDB with `maxUnavailable: 1` instead of `minAvailable: 5`, because it adjusts automatically when HPA changes the replica count (`configure-pdb.md:174-176`). Plan for extra capacity: terminating Pods keep using resources until their grace period ends (`deployment.md:327-332`).

## 2. Spreading replicas across zones

- **`maxSkew` (G):** The maximum allowed difference in matching-Pod count between any zone and the global minimum. It must be greater than zero (`concepts/scheduling-eviction/topology-spread-constraints.md:78-93`).
- **`topologyKey` (G):** Spreading applies only to nodes that carry that label. Nodes without the label are skipped (`topology-spread-constraints.md:292-295`).
- **`DoNotSchedule` vs `ScheduleAnyway` (G):** `DoNotSchedule` is the default and leaves the Pod Pending when the constraint cannot be met (`reference/kubernetes-api/workload-resources/pod-v1.md:230-233`). `ScheduleAnyway` only prefers zones with fewer Pods, and that preference is weighed against other scheduling priorities (`topology-spread-constraints.md:350-354`).
- **Recommendation (C):** Use `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1` and `DoNotSchedule`, so each zone gets 2 Pods.
- **When a zone is unavailable (G/U):** With `DoNotSchedule`, replacement Pods may stay Pending. The scheduler learns about zones only from existing nodes, so a zone scaled to zero nodes is not considered. Scaling down can also leave the spread imbalanced (`topology-spread-constraints.md:607-623`). The docs do not establish whether the remaining zones have spare capacity, or whether your node autoscaler understands topology spread (U).

## 3. Probes for slow startup

- **Startup probe (C):** Set `failureThreshold × periodSeconds` to cover the worst-case startup time. The docs' example is 30 × 10 s = 300 s. If the startup probe never succeeds, the container is killed and handled by `restartPolicy` (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **When the other probes begin (G):** Liveness and readiness probes do not start until the startup probe succeeds. Their delays also start only then (`configure-liveness-readiness-startup-probes.md:31-35`, `398-402`; `concepts/workloads/pods/pod-lifecycle.md:494-498`).
- **When traffic stops (G):** A failed readiness probe removes the Pod's IP from the Service endpoints. A Pod also becomes not ready when its node is not ready (`pod-lifecycle.md:486-491`; `configure-liveness-readiness-startup-probes.md:23-29`).
- **When the container restarts (G):** A failed liveness probe causes the kubelet to kill the container (`pod-lifecycle.md:480-484`).
- **Recommendation (C):** Give the liveness probe a higher `failureThreshold` than readiness. The Pod then stops receiving traffic before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).

## 4. Termination order, and whether 30 seconds is enough

1. The Pod is marked as terminating with a deadline, and the grace-period clock starts.
2. The `preStop` hook runs inside that same grace period. If it is still running when the period expires, the kubelet grants one extra 2 seconds (`pod-lifecycle.md:584-603`).
3. TERM is sent to each container, in arbitrary order (`pod-lifecycle.md:605-610`). Runtimes may send the image's STOPSIGNAL instead (`pod-lifecycle.md:572`).
4. When the grace period expires, KILL is sent to any remaining processes (`pod-lifecycle.md:573-577`).

**Service endpoints (G):** While the kubelet starts shutdown, the control plane marks the Pod's endpoints as terminating with `ready: false`, so load balancers stop sending it regular traffic. The `serving` condition shows whether the Pod can still handle traffic during draining (`pod-lifecycle.md:612-634`).

**Is 30 seconds enough? Not guaranteed.** 30 s is only the default (`pod-lifecycle.md:594-595`), and `preStop` must finish within it (`pod-lifecycle.md:600-603`). Measure the longest request time (U). Then set `terminationGracePeriodSeconds` to cover `preStop` plus draining plus a margin. Make sure the application handles SIGTERM (C).

## 5. Resources and autoscaling

- **CPU limit (G):** Enforced by throttling. It is a hard cap (`concepts/configuration/manage-resources-containers.md:44-47`).
- **Memory limit (G):** Enforced by OOM kills, and only reactively, when the kernel detects memory pressure (`manage-resources-containers.md:49-55`).
- **Limit without a request (G):** If only a limit is set, the request is copied from the limit (`manage-resources-containers.md:63-67`).
- **Missing CPU requests and HPA (G):** HPA calculates utilization as a percentage of the request. If any container is missing the CPU request, utilization is undefined and HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-103`).
- **Recommendation (C):** Set CPU and memory requests on every container, including sidecars, and a memory limit. Test CPU limits for throttling under long requests (U).

## 6. How HPA handles missing metrics and not-ready Pods

- **Set-aside Pods (G):** Pods missing metrics are set aside. For CPU, so are Pods that are not yet ready (`horizontal-pod-autoscale.md:160-165`). This is governed by `--horizontal-pod-autoscaler-initial-readiness-delay` (default 30 s) and `--horizontal-pod-autoscaler-cpu-initialization-period` (default 5 min) (`horizontal-pod-autoscale.md:167-178`).
- **Conservative recalculation (G):** Missing metrics are assumed to be 100% of target when scaling down and 0% when scaling up. Not-ready Pods are assumed to be 0% for scale-up. If the result reverses the direction or falls within tolerance, HPA does nothing. The status still reports the original raw value (`horizontal-pod-autoscale.md:180-202`). This is why the actual scaling can differ from the raw ratio.
- **Downscale stabilization (G):** The default window is 300 s. Scale-up has no window and is limited to 100% or 4 Pods per 15 s (`horizontal-pod-autoscale.md:457-486`).
- **Slow startup (U):** The 5-minute CPU-initialization default may be shorter than the real startup time. Validate it.

## 7. Least-privilege networking

- **Isolation (G):** Pods are open in both directions by default. A Pod becomes isolated for ingress or egress when any policy selects it with that `policyType`. Policies are additive: the allowed traffic is the union. A connection needs both egress on the source and ingress on the destination (`concepts/services-networking/network-policies.md:53-81`).
- **Plan (C):**
  1. Add namespace default-deny for ingress and egress (`network-policies.md:256-262`; the separate ingress and egress forms are at `216-222` and `236-242`).
  2. Allow ingress from the client/ingress Pods on the API port.
  3. Allow egress to the database on its port, and add a matching ingress rule on the database side.
  4. Allow egress to DNS.
- **DNS (U):** I did not retrieve DNS-specific policy guidance. The requirement to allow DNS egress after default-deny is my inference from the egress rules (`network-policies.md:59-65`), not something the docs state directly.
- **Prerequisite (P):** Policies need a network plugin that supports them. Without one, they have no effect (`network-policies.md:47-49`).

## 8. Secrets

**Base64 is not enough (G).** Base64 is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. Anyone who can create a Pod in the namespace, or a Deployment that creates Pods, can read any Secret there (`secret.md:36-41`).

The required steps are encryption at rest, least-privilege RBAC, limiting Secret access to specific containers, and considering an external Secret store (`secret.md:43-50`). Encryption at rest is optional and must be enabled (`tasks/administer-cluster/securing-a-cluster.md:258-262`). It applies to new or updated objects, so you need to check it with etcdctl (`tasks/administer-cluster/kms-provider.md:341-344`) (P).

**Recommendation:** Remove Secrets from Git. Keeping base64 Secrets in Git is exposure outside the cluster; the docs do not address Git specifically (U).

## 9. Storage reclaim policy

- **Defaults (G):** Dynamically provisioned PVs take their reclaim policy from the StorageClass, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`; `reference/kubernetes-api/config-and-storage-resources/storage-class-v1.md:95-97`).
- **`Delete` (G):** Removes both the PV and the backing storage asset (`concepts/storage/persistent-volumes.md:203-210`).
- **`Retain` (G):** After the PVC is deleted, the PV becomes "released" and the data stays. An admin must reclaim it by hand (`persistent-volumes.md:187-199`).
- **Changing the StorageClass (G/inference):** The docs say that if the class was wrong, "the PV must be edited or patched after it is created" (`persistent-volumes.md:206-210`). My inference is that changing the class does not change existing PVs, so each existing PV must be patched.
- **PVC deletion vs StatefulSet deletion or scale-down:** These are separate mechanisms. Deleting a PVC triggers the PV's reclaim policy. For a StatefulSet, `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`, default `Retain`) decides whether PVCs are deleted. It requires the `StatefulSetAutoDeletePVC` feature gate and does not apply when a Pod is replaced after node failure (`concepts/workloads/controllers/statefulset.md:389-436`) (P).
- **For this design (C):** Use `Retain` for database volumes.

## 10. Prioritized rollout and validation checklist

1. **Secrets:** Remove them from Git, enable and verify encryption at rest, and restrict RBAC for Secrets and for Pod/Deployment creation (Q8).
2. **Storage:** Patch existing PVs to `Retain`, set `Retain` on the StorageClass, and review StatefulSet PVC retention (Q9).
3. **Rollout:** Set `maxUnavailable: 0`, `maxSurge ≥ 1`, a PDB with `maxUnavailable: 1`, and `AlwaysAllow` for unhealthy-Pod eviction. Rehearse a node drain (Q1).
4. **Probes:** Size the startup probe to worst-case startup, plus readiness and a more tolerant liveness probe (Q3).
5. **Termination:** Add a `preStop` hook, handle SIGTERM, and set a grace period based on measurements (Q4).
6. **Resources:** Set requests on all containers. Check HPA with the 300 s downscale window and the initialization period (Q5–6).
7. **Zone spread:** `maxSkew: 1` across zones. Run a zone-loss drill (Q2).
8. **Networking:** Confirm the CNI enforces policies, apply default-deny, then the allow rules. Test DNS and database connectivity in both directions (Q7).

**Limits that need application or cluster testing, because the docs do not guarantee them:**
- Longest request time compared with the grace period.
- Worst-case startup time compared with the startup probe budget and the HPA CPU-initialization period.
- Spare capacity in the remaining zones, and whether the node autoscaler understands topology spread.
- Whether the CNI actually enforces NetworkPolicy.
- Whether the storage driver supports `Delete`/`Retain` as expected.
- Throttling under CPU limits.
- Five-Pod availability during node failure, which no PDB can provide.