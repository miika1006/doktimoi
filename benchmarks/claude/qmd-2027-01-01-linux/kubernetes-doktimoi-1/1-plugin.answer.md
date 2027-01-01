# Decision memo: Kubernetes v1.32 review of the API Deployment design

**Verdict: do not approve the design as written.** Four parts of it rely on guarantees the docs don't give: `minAvailable: 5` combined with `maxUnavailable: 2`, a fixed 30-second grace period, default-allow networking, and base64 Secrets kept in Git. Each answer below is labelled **Guarantee** (the docs say it will happen), **Config** (a choice the team makes), **Prereq** (something the cluster must provide) or **Not established** (the docs don't say). All paths are under `docs/`.

---

### 1. PDB `minAvailable: 5`

- **Node failure: not protected.** **Guarantee:** a hardware failure, a VM disappearing or a network partition is an "involuntary disruption" (`concepts/workloads/pods/disruptions.md:26-38`). A PDB cannot prevent these, although they do count against the budget (`disruptions.md:130-131`). Node-pressure eviction ignores both the PDB and `terminationGracePeriodSeconds` (`concepts/scheduling-eviction/node-pressure-eviction.md:32-36`). With 2 Pods per zone, losing one zone leaves 4 replicas (inference).
- **Node drain: protected.** **Guarantee:** a drain uses the Eviction API, which honours the PDB. `kubectl drain` retries rejected evictions until they succeed or a timeout is reached (`disruptions.md:107-121`). With 6 intended replicas and a minimum of 5, only one eviction is allowed at a time. If the budget allowed zero evictions, the drain would never finish (`tasks/run-application/configure-pdb.md:157-161`). **Config:** the docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy so a drain isn't blocked by unhealthy Pods (`disruptions.md:138-141`).
- **Rolling update: not limited.** **Guarantee:** a Deployment rollout is not limited by the PDB, even though its Pods count against the budget (`disruptions.md:133-136`). `maxUnavailable: 2` lets availability fall to 4 (`concepts/workloads/controllers/deployment.md:1191-1199`). Any drain during that window would also be blocked.
- **Recommendation:** use `maxUnavailable: 0` with `maxSurge: 1`. The two cannot both be 0 (`deployment.md:1191-1206`). Budget for extra capacity, because terminating Pods keep using resources until their grace period ends (`deployment.md:327-332`).

### 2. Zone spreading

- **`topologyKey`** names the node label that defines a domain, such as a zone or a node (`topology-spread-constraints.md:345-352`). You can add a second constraint so Pods spread across both nodes and zones (`topology-spread-constraints.md:380-383`).
- **`maxSkew`** with `DoNotSchedule` is the largest allowed gap between a domain's matching-Pod count and the global minimum (`topology-spread-constraints.md:86-92`).
- **`DoNotSchedule` vs `ScheduleAnyway`:** `DoNotSchedule` is the default and refuses to place a Pod that would break the constraint. `ScheduleAnyway` places it anyway and only prefers domains that reduce the skew (`topology-spread-constraints.md:124-126`). `minDomains` works only with `DoNotSchedule` (`topology-spread-constraints.md:107-108`).
- **Defaults:** if you set nothing, the built-in zone constraint is only `maxSkew: 5` with `ScheduleAnyway` (`topology-spread-constraints.md:532-547`). **Config:** set `topologyKey: topology.kubernetes.io/zone` and `maxSkew: 1` explicitly.
- **When a zone is unavailable (Not established as safe):**
  - Domains are discovered only from existing nodes, so a zone with no nodes isn't counted (`topology-spread-constraints.md:607-623`).
  - The constraints aren't re-enforced when Pods are removed, so the spread can become uneven (same lines).
  - **Inference:** with `DoNotSchedule`, replacement Pods may stay Pending while a zone is gone. With `ScheduleAnyway`, they pile into the surviving zones.

### 3. Probes for slow startup

- **Startup probe.** **Guarantee:** while it is defined, all other probes are disabled until it succeeds once. If it fails, the container is killed and restarted according to its restart policy (`concepts/workloads/pods/pod-lifecycle.md:492-500`; `reference/kubernetes-api/workload-resources/pod-v1.md:1028`). Its budget is `failureThreshold × periodSeconds`: for example, 30 × 10 gives 300 s before the kill (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:322-347`).
- **Readiness probe (when traffic stops).** A Pod with a readiness probe starts without receiving traffic. When the probe fails, the Pod's IP is removed from the Service endpoints (`pod-lifecycle.md:485-490, 514-518`).
- **Liveness probe (when the container restarts).** When it fails, the kubelet kills the container and restarts it (`pod-lifecycle.md:479-483`).
- **Config:** size the startup budget from the measured worst-case startup time. Point readiness at real ability to serve, including database reachability if that is required. Keep liveness limited to detecting deadlocks.

### 4. Termination and the 30-second grace period

**Order of events:**
1. The Pod is marked Terminating with a deadline, and the grace period starts counting before `preStop` runs (`pod-v1.md:1008`).
2. `preStop` runs. If it is still running when the grace period expires, the kubelet grants a single extra 2 seconds (`pod-lifecycle.md:585-601`).
3. SIGTERM (or the image's STOPSIGNAL) is sent, in no guaranteed order across containers (`pod-lifecycle.md:572-575, 603-610`).
4. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:576-580`).

**Service endpoints:** at the same time, the control plane removes the Pod from Service endpoints. Terminating endpoints stay in EndpointSlices with `ready=false`. `serving` still reports the Pod's real readiness, which is useful for connection draining (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:100-117`).

**Is 30 s enough? Not guaranteed.** 30 s is only the default (`pod-lifecycle.md:590`). If `preStop` needs longer, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:598-601`). Hard node-pressure eviction uses a 0-second grace period (`node-pressure-eviction.md:32-36`). **Config:** set the grace period to longer than `preStop` time plus the longest request, measured.

### 5. Resources

- **CPU limit:** enforced by throttling, and it is a hard cap (`concepts/configuration/manage-resources-containers.md:36-46`).
- **Memory limit:** enforced by OOM kill, reactively and only under memory pressure, so usage can briefly go over the limit (`manage-resources-containers.md:48-54`).
- **No memory limit:** the container has no upper bound, and it is more likely to be killed in an OOM event (`tasks/configure-pod-container/assign-memory-resource.md:304-309`).
- **CPU requests and HPA:** utilization is calculated against the request. If any container lacks a CPU request, utilization is undefined and the HPA **takes no action** for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102, 257-275`).
- **Config:** set CPU requests on every container, including sidecars.

### 6. HPA behaviour

- **Basic formula:** desired = ceil(current × ratio). No scaling happens if the ratio is within 0.1 of 1.0 (`horizontal-pod-autoscale.md:131-147`).
- **Pods left out of the first calculation:**
  - Pods that are being deleted or have failed are ignored (`horizontal-pod-autoscale.md:150-158`).
  - Pods with missing metrics are set aside (same lines).
  - For CPU, Pods that are not yet ready are also set aside. This is governed by a readiness delay (default 30 s) and a CPU initialization period (default 5 min) (`horizontal-pod-autoscale.md:163-178`).
- **Recalculation:** Pods with missing metrics are then counted at 100% of target when scaling down and 0% when scaling up. Not-yet-ready Pods count as 0% on scale-up. If that reverses the direction or lands within tolerance, the HPA does nothing (`horizontal-pod-autoscale.md:183-197`).
- **Reported status:** the status shows the original, unadjusted average (`horizontal-pod-autoscale.md:199-202`).
- **Metric errors:** if a metric can't be fetched, scale-down is skipped (`horizontal-pod-autoscale.md:204-211`).
- **Default behaviour:** scale-down uses a 300 s stabilization window. Scale-up has no window and adds at most the larger of 4 Pods or 100% every 15 s (`horizontal-pod-autoscale.md:461-486`).
- **Inference:** slow startup plus these rules means scale-up will lag behind load.

### 7. Least-privilege networking

- **Default isolation:** Pods are non-isolated in both directions by default. A policy that selects a Pod and lists a direction in `policyTypes` isolates it for that direction (`concepts/services-networking/network-policies.md:51-72`).
- **Additive policies:** policies combine as a union, so a broad policy cannot be narrowed by a stricter one (`network-policies.md:74-77`).
- **Both ends:** a connection needs the source's egress **and** the destination's ingress to allow it (`network-policies.md:79-81`).
- **Egress-only or deny-all-egress:** you must list `Egress` explicitly in `policyTypes` (`reference/kubernetes-api/policy-resources/network-policy-v1.md:67`).
- **Config:**
  1. Apply default-deny for ingress and egress (`network-policies.md:214-222, 236-242, 256-262`).
  2. Allow ingress to the API only from its clients.
  3. Allow egress from the API to the database port, and ingress on the database side.
- **DNS (Not established):** the corpus doesn't cover DNS under NetworkPolicy. **Inference:** a default-deny egress policy would also block DNS lookups unless you allow them explicitly. Test this.
- **Prereq:**
  - The network plugin must support NetworkPolicy; otherwise policies have no effect (`network-policies.md:47-49`).
  - `endPort` and SCTP depend on the CNI (`network-policies.md:264-273, 301-307`).
  - A Pod may start unprotected before its policy is enforced (`network-policies.md:362-366`).

### 8. Secrets

- **Base64 is not protection.** Secrets are stored unencrypted in etcd by default, and anyone with API or etcd access can read them (`concepts/configuration/secret.md:35-38`). **Inference:** base64 in Git is effectively plaintext.
- **Minimum steps the docs list:** encryption at rest, least-privilege RBAC, limiting Secret access to specific containers, and considering an external secret store (`secret.md:43-50`).
- **Encryption at rest, Prereq:**
  - It needs `--encryption-provider-config`. `identity` as the first provider gives no confidentiality (`tasks/administer-cluster/encrypt-data.md:58-66`).
  - The config file itself must be permission-restricted (`encrypt-data.md:417-422`).
  - Existing Secrets must be rewritten to become encrypted (`encrypt-data.md:590-599`).
- **Pod-creation rights matter.** Anyone who can create Pods, or Deployments, in a namespace can read every Secret there and act as any ServiceAccount in it (`secret.md:38-41`; `concepts/security/rbac-good-practices.md:102-120`).

### 9. Storage reclaim

- **How policy is set:** a dynamically provisioned PV takes the StorageClass's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`; `reference/kubernetes-api/config-and-storage-resources/storage-class-v1.md:95-97`).
- **Changing the StorageClass (inference):** the docs say a PV "must be edited or patched after it is created" if the class doesn't match expectations (`concepts/storage/persistent-volumes.md:203-210`). So changing the class won't change existing PVs; patch each one.
- **Retain:** after the PVC is deleted, the PV is "released" and its data stays. An administrator must reclaim it manually (`persistent-volumes.md:186-200`).
- **Delete:** removes both the PV and the external storage asset (`persistent-volumes.md:203-206`).
- **StatefulSet deletion or scale-down:** by default, neither deletes the volumes (`concepts/workloads/controllers/statefulset.md:47-54`). The optional `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`) can delete PVCs. It defaults to `Retain` and needs the `StatefulSetAutoDeletePVC` feature gate (`statefulset.md:387-426`).
- **Deleting a PVC** can delete the data, depending on the reclaim policy (`tutorials/stateful-application/cassandra.md:239-247`).
- **Config:** use `Retain` for the database.

### 10. Prioritized checklist

1. Move Secrets out of Git, enable and verify encryption at rest, and tighten Secret RBAC and Pod-creation rights (Q8).
2. Confirm the CNI enforces NetworkPolicy, then roll out default-deny plus allows for clients, the database and DNS (Q7).
3. Set `maxUnavailable: 0` and `maxSurge: 1`, use `AlwaysAllow`, and test a node drain (Q1).
4. Set CPU requests on all containers; set a memory limit (Q5).
5. Add a startup probe sized from measurements, plus readiness and liveness probes (Q3).
6. Set an explicit zone spread constraint and run a zone-failure drill (Q2).
7. Add `preStop` and a grace period longer than drain time plus the longest request (Q4).
8. Patch database PVs to `Retain` and test restore (Q9).

**Limits that still need application or cluster validation:**
- How long the longest request takes and whether it finishes within the grace period.
- The real startup time under load.
- Capacity with only 4 replicas after losing a zone, which the PDB cannot prevent.
- Whether the CNI enforces policy and whether egress is actually blocked.
- Whether encryption at rest is actually active, checked in etcd.
- HPA reaction time given the startup time.
- Whether the storage backend honours Delete/Retain and whether backups restore correctly.