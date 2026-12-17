# Decision memo: production review of the six-replica API Deployment (Kubernetes v1.32 docs)

**Recommendation: don't approve the design as written.** Four parts of it rest on assumptions the docs contradict: the PDB plus rollout settings, Secrets in Git, default-allow networking, and the default `Delete` reclaim policy. The fixes are listed in Q10. All paths below are relative to `docs/`.

---

### 1. Does the PDB guarantee five available replicas?

**No, not in any of the three cases.**

- **Node failure.** This is an involuntary disruption (`concepts/workloads/pods/disruptions.md:29`). The docs say plainly that a budget "does not truly guarantee" availability: a node can fail while the set is already at its minimum, and the budget "can only protect against voluntary evictions" (`tasks/run-application/configure-pdb.md:148-156`).
- **Node drain.** Draining uses the eviction API, so the PDB does apply. With six replicas and `minAvailable: 5`, only one Pod can be evicted at a time. If you set `minAvailable` equal to the replica count, a drain can never finish (`configure-pdb.md:158-162`). By default a drain also waits for unhealthy Pods to become healthy; the docs recommend the `AlwaysAllow` unhealthy-pod eviction policy instead (`disruptions.md:133-145`).
- **Rolling update.** Pods taken down by a rollout count against the budget, but Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-137`). With `maxUnavailable: 2`, only 6 − 2 = 4 Pods are guaranteed available (`concepts/workloads/controllers/deployment.md:1189-1199`). That contradicts the target of five.

**Recommended rollout:** `maxUnavailable: 0` with `maxSurge: 1` (both are allowed, as long as they aren't both 0; `deployment.md:1189-1212`). Express the PDB as `maxUnavailable: 1`, which the docs prefer because it adjusts automatically as the replica count changes, and that matters here because the HPA changes it (`configure-pdb.md:172-176`). Budget for extra capacity during rollouts: terminating Pods aren't counted as available, so resource use can exceed `replicas + maxSurge` (`deployment.md:327-332`).

### 2. How should replicas be spread across zones?

Use `topologyKey: topology.kubernetes.io/zone`. Nodes that share the same label value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`; `reference/kubernetes-api/workload-resources/pod-v1.md:226`). Set `maxSkew: 1` for a 2/2/2 layout.

- **`DoNotSchedule`** (the default) caps the difference from the global minimum. A Pod that would break the cap stays unscheduled (`topology-spread-constraints.md:82-93, 124-126`).
- **`ScheduleAnyway`** only prefers lower skew. That preference is weighed together with other scheduling priorities (`topology-spread-constraints.md:350-354`).

**If a zone is unavailable:** with `DoNotSchedule`, replacement Pods may stay Pending instead of piling into the surviving zones. With `ScheduleAnyway`, they get scheduled but unevenly. The docs list further limits (`topology-spread-constraints.md:607-623`):
- Spread isn't maintained when Pods are removed, so scale-down can leave an imbalance.
- The scheduler only knows about zones that currently have nodes. A node pool scaled to zero isn't considered.

How Pods behave during a zone outage is an inference from these rules, not a documented scenario.

### 3. Which probes fit slow startup?

Add a `startupProbe` whose `failureThreshold × periodSeconds` covers the worst-case startup time. The docs' example gives 30 × 10 s = 300 s. If the probe never succeeds, the container is killed and its `restartPolicy` applies (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).

- **When the other probes begin:** all other probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:492-497`). Liveness and readiness delays only start counting after that (`configure-liveness-readiness-startup-probes.md:398-402`).
- **When traffic stops:** when readiness fails, the Pod's IP is removed from the Service endpoints (`pod-lifecycle.md:486-490`).
- **When a container restarts:** when liveness fails, the kubelet kills the container (`pod-lifecycle.md:480-484`).
- **Thresholds:** give liveness a higher `failureThreshold` than readiness, so a Pod is marked not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).

### 4. What is the termination order, and is 30 seconds enough?

1. The Pod is marked Terminating with a deadline.
2. `preStop` runs. The default grace period is 30 s; if `preStop` is still running when it expires, the kubelet adds a one-off 2 s extension.
3. SIGTERM goes to PID 1 in each container (`pod-lifecycle.md:584-610`).
4. When the grace period ends, SIGKILL goes to any remaining processes (`pod-lifecycle.md:572-578`).

`preStop` time counts against the same clock, so a long `preStop` needs a larger `terminationGracePeriodSeconds` (`pod-lifecycle.md:599-602`).

**Service endpoints:** terminating endpoints stay in EndpointSlices with `ready=false`, so load balancers stop sending them regular traffic. The `serving` condition can be used for connection draining (`pod-lifecycle.md:624-634`).

**30 seconds is not guaranteed to finish requests.** It's a configuration choice; nothing in the docs ties it to request duration. Evictions honor the grace period (`disruptions.md:143-145`), but the docs say kubelet soft eviction can cap it (`reference/config-api/kubelet-config.v1beta1.md:1137-1140`). Measure your longest request, then set the grace period above `preStop` time plus that drain time.

### 5. CPU requests, CPU limits, memory limits, and the HPA

- **Requests** are a floor, not a cap: a container may use more than it requests (`concepts/configuration/manage-resources-containers.md:29-34`).
- **CPU limits** are enforced by throttling.
- **Memory limits** are enforced reactively by OOM kills, and only when the kernel detects memory pressure (`manage-resources-containers.md:43-56`).
- If you set a limit but no request, the limit is copied in as the request (`:62-66`).

**Missing CPU requests break utilization-based scaling.** If any container in the Pod lacks a CPU request, the Pod's CPU utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`). Utilization is measured against requests (`:257-275`). Usage is summed across containers, which can hide one container running hot (`:277-281`).

### 6. How the HPA handles missing metrics and unready Pods

- Pods with missing metrics, and CPU metrics from not-yet-ready Pods, are set aside (`horizontal-pod-autoscale.md:155-165`).
- Readiness timing uses two windows: an initial readiness delay (30 s) and a CPU initialization period (5 min) (`:167-178`). Slow startup interacts with both.
- Missing Pods are then assumed to use 100% of target when scaling down and 0% when scaling up. Not-yet-ready Pods are assumed to use 0% when scaling up. If the recomputed ratio reverses direction or falls within the tolerance (0.1), nothing happens (`:180-202, 146-148`).
- **Default scale-down stabilization is 300 s.** Scale-up has no window and is capped at 100% or 4 Pods per 15 s, whichever is larger (`:457-486`).

That's why the result can differ from the raw ratio.

### 7. Replacing default-allow networking

- **Isolation is per direction.** Pods start non-isolated in both directions. A policy that selects a Pod with "Egress" (or "Ingress") in `policyTypes` isolates it in that direction.
- **Policies are additive.** The allow lists of all applicable policies combine. Reply traffic is allowed implicitly (`concepts/services-networking/network-policies.md:53-65`).
- **Both ends of a connection count.** The source's egress policy and the destination's ingress policy must both allow it (`:79-81`).

**Plan:** add a namespace-wide default deny for both ingress and egress (`:256-262`). Then allow specifically:
- ingress from your ingress or load-balancer path;
- egress to the database port;
- DNS.

**DNS is not covered by these docs.** I searched the NetworkPolicy page and found no DNS guidance. My inference is that a default-deny egress policy will also block name lookups unless you allow them explicitly.

**Policy effects vary by environment:**
- Behavior for `ipBlock` and source NAT depends on the network plugin (`:193-203`).
- Deny is only guaranteed for TCP, UDP and SCTP (`:266-279`).
- **The CNI must support NetworkPolicy.** Without a controller that implements it, policies "will have no effect" (`:47-49`). This is a prerequisite to confirm, not something you can assume.

### 8. Is base64 enough to protect Secrets?

**No.** By default Secrets are stored unencrypted in etcd. Anyone with API or etcd access can read them, and anyone who can create a Pod in the namespace (including indirectly, for example by creating a Deployment) can read any Secret in that namespace (`concepts/configuration/secret.md:35-40`).

The docs' required steps (`secret.md:42-47`):
- enable encryption at rest;
- grant least-privilege RBAC on Secrets;
- restrict which containers can access each Secret.

**Encryption at rest** needs an `EncryptionConfiguration`. Its `identity` fallback still reads plaintext, and the key file must be protected (`tasks/administer-cluster/encrypt-data.md:417-446`). Verify the result with `etcdctl` (`tasks/administer-cluster/kms-provider.md:341-344`).

**RBAC:** grant at namespace scope, avoid wildcards, and keep powerful service accounts away from Pods (`concepts/security/rbac-good-practices.md:27-60`).

**Git:** the docs say nothing about base64 Secrets in Git. My inference is that base64 is reversible encoding, so committing it amounts to committing plaintext.

### 9. Reclaim policy: PVs, PVCs and StatefulSets

**Changing a StorageClass doesn't touch existing PVs.** Dynamically provisioned PVs take their reclaim policy from the class (default `Delete`). If the class was wrong, each existing PV "must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`; `concepts/storage/storage-classes.md:128-135`). That PVs keep their policy when the class changes is an inference from that "edit or patch" wording.

**Retain vs Delete:**
- **`Retain`:** deleting the PVC leaves the PV "released" with its data, and an administrator reclaims it manually (`persistent-volumes.md:187-199`).
- **`Delete`:** deleting the claim removes the PV and the external storage asset (`:203-206`).

**PVC deletion vs StatefulSet deletion or scaling:**
- By default, deleting or scaling down a StatefulSet does *not* delete its volumes (`concepts/workloads/controllers/statefulset.md:49-54`).
- `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`, both default `Retain`) needs the `StatefulSetAutoDeletePVC` feature gate. It applies only when the set is deleted or scaled down, not when a Pod is replaced after node failure (`statefulset.md:389-436`).
- Once a PVC is actually deleted, the PV's reclaim policy decides what happens to the data.

### 10. Prioritized rollout and validation checklist

1. Encrypt Secrets at rest and verify with etcdctl. Take Secrets out of Git. Lock down Secret and Pod-creation RBAC (Q8).
2. Set storage to `Retain`: patch the existing PVs as well as the StorageClass, and confirm PVC retention settings (Q9).
3. Set the rollout to `maxUnavailable: 0`, `maxSurge: 1`. Change the PDB to `maxUnavailable: 1` with the `AlwaysAllow` unhealthy-pod eviction policy. Test a node drain (Q1).
4. Add zone spread: `maxSkew: 1` on the zone key, choosing deliberately between `DoNotSchedule` and `ScheduleAnyway`. Run a zone-loss drill (Q2).
5. Add startup, readiness and liveness probes sized from measured startup time (Q3).
6. Size the grace period and `preStop` from measured request duration, and test that connections drain (Q4).
7. Set CPU requests on every container and memory limits. Load-test the HPA, including during startup (Q5–6).
8. Apply default deny, then explicit allows (database, ingress, DNS). Confirm the CNI enforces them (Q7).

**Limits these documents don't guarantee and that need your own validation:**
- whether worst-case request duration fits inside the grace period;
- worst-case startup time against the startup-probe budget and HPA readiness timing;
- whether the CNI actually enforces NetworkPolicy, and how it handles DNS and NAT;
- surge capacity in each zone, and node autoscaler awareness of zones;
- whether the database tolerates reconnect storms when Pods are replaced (the docs don't cover this at all);
- whether the storage driver supports `Delete` or `Retain` as expected.