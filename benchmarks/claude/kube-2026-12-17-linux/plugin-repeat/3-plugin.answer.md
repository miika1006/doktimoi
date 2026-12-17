# Decision memo: six-replica API on Kubernetes v1.32

**Verdict:** Do not approve the design as written. Four parts are unsafe or misread the docs: the PDB and rollout settings work against each other, the networking default is wrong, Secrets stored as base64 in Git are not protected, and the storage reclaim policy is unspecified. Each item below separates **Guarantee** (what the docs promise), **Config** (a choice the team makes), **Prereq** (something that must already be in place) and **Not established** (what these docs do not show). All paths are under `docs/`.

---

### 1. PDB `minAvailable: 5`: node failure, drain and rolling update

- **Node failure.** A PDB does not protect against this. The docs list hardware failure, VM loss and network partition as involuntary disruptions (`concepts/workloads/pods/disruptions.md:23-36`). These "cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:94-131`). The docs say plainly that a budget "does not truly guarantee" the minimum. It "can only protect against voluntary evictions" (`tasks/run-application/configure-pdb.md:148-168`).
- **Node drain.** **Guarantee:** `kubectl drain` uses the Eviction API, which honours the PDB, and it keeps retrying rejected evictions until the Pods terminate or a timeout is reached (`disruptions.md:94-131`). An eviction is allowed only if at least 5 Pods stay available afterwards (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:70-72`). With 6 replicas, that means one Pod at a time. By default the drain waits for Pods to become healthy. The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:133-145`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:61-65`).
- **Rolling update.** The PDB does not limit it. Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-137`). With `maxUnavailable: 2`, the rollout may cut availability to 4 Pods (`concepts/workloads/controllers/deployment.md:1189-1199`). That breaks the intent behind `minAvailable: 5`.
- **Recommendation (Config):** set `maxUnavailable: 0` and `maxSurge: 1` (or 2). The two fields cannot both be 0 (`deployment.md:1189-1212`). During a rollout, terminating Pods are not counted as available, so resource use can exceed `replicas + maxSurge` until their grace period ends (`deployment.md:327-332`). Make sure the cluster has room for that.

### 2. Spreading replicas across zones

- **How the fields work (Guarantee).**
  - `topologyKey` is a node label. Nodes that share a value for that label form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:95-126`).
  - With `DoNotSchedule`, `maxSkew` is the largest allowed gap between any domain and the global minimum (`:78-93`). `DoNotSchedule` is the default and leaves a Pod Pending if the constraint can't be met (`:95-126`, `:266-333`).
  - `ScheduleAnyway` only gives preference to domains that reduce skew, and that preference is weighed together with other scheduling priorities (`:350-354`).
- **Config:** use `topologyKey: topology.kubernetes.io/zone` (or whatever zone label your nodes carry), `maxSkew: 1`, and `minDomains: 3` with `DoNotSchedule`.
- **If a zone is unavailable.**
  - Losing a zone removes 2 of 6 Pods. That leaves 4, below the PDB's 5, and the PDB cannot prevent it (see question 1).
  - Domains are discovered only from nodes that exist. A zone with zero nodes is not considered (`:607-623`).
  - When there are fewer eligible domains than `minDomains`, the global minimum is treated as 0 (`:95-126`).
  - *Inference:* under `DoNotSchedule`, replacement Pods may then stay Pending rather than pile into the surviving zones. Under `ScheduleAnyway` they would schedule but could end up unevenly spread.
  - Spread is not maintained after Pods are removed. For example, scaling down can leave replicas unbalanced (`:607-610`).

### 3. Probes for slow startup

- **Guarantee:**
  - While a startup probe is defined and hasn't succeeded, all other probes are disabled. If it fails, the container is killed and its restart policy applies.
  - A failed liveness probe makes the kubelet kill the container.
  - A failed readiness probe removes the Pod's IP from the endpoints of every matching Service. This is when traffic stops; the container is not restarted.
  - Readiness counts as `Failure` before its initial delay (`concepts/workloads/pods/pod-lifecycle.md:476-500`).
- **Config:** give the startup probe a `failureThreshold × periodSeconds` that covers worst-case startup, e.g. 30 × 10 s = 300 s. Once the startup probe succeeds, liveness takes over. If it never succeeds, the container is killed at 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- Add a readiness probe that checks whether the app can actually serve, including database reachability. Keep the liveness probe shallow so a database outage does not trigger restarts. *(That split is a design choice; the docs do not say it.)*

### 4. Termination order: is 30 s enough?

- **Order (Guarantee):**
  1. The Pod is marked Terminating and the grace-period clock starts.
  2. The `preStop` hook runs. If it is still running when the grace period expires, the kubelet grants a one-off 2-second extension.
  3. SIGTERM is sent to process 1 in each container, in arbitrary order (`pod-lifecycle.md:584-610`).
  4. At the same time, the control plane starts removing the Pod from Service endpoints. Terminating endpoints stay listed, but with `ready=false`, so load balancers stop sending regular traffic. The `serving` condition can be used for draining.
  5. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:610-645`; `concepts/services-networking/endpoint-slices.md:102-117`).
- **Not guaranteed:** 30 s is only the default. The `preStop` hook and SIGTERM handling both have to fit inside it, and the docs say you "must modify `terminationGracePeriodSeconds`" if the hook needs longer (`pod-lifecycle.md:591-603`).
- Evicted Pods honour this same grace period (`disruptions.md:143-145`).
- Set the grace period to at least the longest request time plus drain time, and confirm by testing.

### 5. Resources

- **Guarantee:**
  - A CPU limit is enforced by throttling.
  - A memory limit is enforced by OOM kills, reactively, when the kernel detects memory pressure. A container may briefly exceed its limit before it is killed (`concepts/configuration/manage-resources-containers.md:32-61`).
  - If any container in the Pod lacks a CPU request, utilization is undefined and the HPA "will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **Config:** set CPU requests on every container, including sidecars. Set memory limits. Treat CPU limits with care: throttling can lengthen long requests and slow startup. *(That effect is an inference.)*

### 6. HPA behaviour

- **Guarantee:**
  - Pods with missing metrics are set aside. They are then assumed to use 100% of target on a scale-down and 0% on a scale-up.
  - Pods that are not yet ready, or whose metric predates readiness, are set aside for CPU scaling.
  - If recomputing the ratio reverses the scaling direction, or lands within the 0.1 tolerance, nothing happens (`horizontal-pod-autoscale.md:131-165`, `:167-202`).
  - A Pod counts as "not yet ready" based on a 30 s initial-readiness delay and a 5-minute CPU-initialization period (`:167-178`).
  - The default scale-down stabilization window is 300 s. Scale-up has no window and adds at most 4 Pods or 100% per 15 s (`:457-486`).
  - Status reports the original utilization, not the adjusted ratio (`:198-202`).
- So, during slow startup the actual scaling will not match the raw ratio, and scaling up is damped.

### 7. Least-privilege networking

- **Guarantee:**
  - Pods are non-isolated by default.
  - A Pod becomes isolated for ingress or egress once any policy that selects it lists that direction in `policyTypes`.
  - Policies are additive: the allowed set is the union of all applicable policies.
  - A connection needs both the source's egress and the destination's ingress to allow it (`concepts/services-networking/network-policies.md:53-81`).
- **Prereq:** without a network plugin that implements NetworkPolicy, policies "will have no effect" (`network-policies.md:47-49`).
- **Config:**
  - Start with namespace default-deny for both ingress and egress (`:256-262`).
  - Allow ingress to the API only from the ingress or client Pods.
  - Allow API egress to the database on its port, and allow database ingress from the API.
  - Allow DNS egress. Cluster DNS is `kube-dns` on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:160-181`).
- **Not established:** the policy docs I retrieved give no specific DNS rule. That default-deny egress blocks DNS is my inference.

### 8. Secrets

- Base64 is not protection. Encoded values are "obscured but not secret" (`concepts/configuration/secret.md:305-307`).
- **Guarantee:** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. Anyone allowed to create Pods in a namespace, or indirectly a Deployment, can read every Secret in that namespace (`secret.md:35-53`).
- **Config:**
  - Turn on encryption at rest. It is optional and must be configured (`tasks/administer-cluster/securing-a-cluster.md:253-265`).
  - Use least-privilege RBAC for Secrets, and restrict who can create Pods and workloads.
  - Remove the plaintext-equivalent values from Git; use an external store instead (`secret.md:42-53`).
  - Encrypt etcd backups (`securing-a-cluster.md:253-256`).

### 9. Storage reclaim policy

- **Guarantee:**
  - Dynamically provisioned PVs take their reclaim policy from the StorageClass, which defaults to `Delete`. If that is wrong, the PV itself "must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`; `concepts/storage/storage-classes.md:127-135`).
  - *Inference:* changing the StorageClass therefore does not change existing PVs. Patch each PV to `Retain`.
- **Retain vs Delete:** with `Retain`, deleting the PVC leaves the PV "Released", and an administrator must clean it up and delete the storage asset by hand (`persistent-volumes.md:187-199`). With `Delete`, both the PV and the external asset are removed (`:203-206`).
- **PVC deletion vs StatefulSet:**
  - Deleting or scaling down a StatefulSet does not delete its volumes (`concepts/workloads/controllers/statefulset.md:49-55`).
  - The optional `persistentVolumeClaimRetentionPolicy` has `whenDeleted` and `whenScaled` settings, both defaulting to `Retain`, and it needs the `StatefulSetAutoDeletePVC` feature gate (`statefulset.md:387-446`).
  - When a PVC is deleted, the PV's reclaim policy decides whether the data survives.

### 10. Prioritized rollout and validation checklist

1. **Secrets:** remove them from Git, turn on encryption at rest, and tighten RBAC, including who can create Pods (Q8).
2. **Storage:** patch existing database PVs to `Retain` and set the StorageClass explicitly (Q9).
3. **Rollout:** set `maxUnavailable: 0` and `maxSurge: 1` to fit the PDB, and add `AlwaysAllow` for unhealthy-Pod eviction (Q1).
4. **Probes:** add startup, readiness and liveness probes sized from measured startup time (Q3).
5. **Termination:** add `preStop` and raise the grace period above the longest request (Q4).
6. **Resources and HPA:** set CPU requests everywhere and memory limits, then review the HPA defaults (Q5–6).
7. **Zone spread:** add the topology spread settings from Q2. Consider 9 replicas so that losing a zone still leaves at least 5. *(That sizing is an inference.)*
8. **Networking:** confirm the CNI enforces NetworkPolicy, then apply default-deny plus allow rules and test DNS and database paths (Q7).

**Limits that still need application or cluster validation:**
- Whether requests finish within the grace period. Nothing guarantees this.
- Actual worst-case startup time against the startup probe threshold.
- Whether the CNI enforces NetworkPolicy.
- That a zone outage drops availability below 5. No PDB prevents this.
- Whether the node autoscaler is aware of topology.
- Whether the database tolerates connection churn and failover. The docs do not cover this.
- Whether the storage backend's Delete and Retain behave as documented.