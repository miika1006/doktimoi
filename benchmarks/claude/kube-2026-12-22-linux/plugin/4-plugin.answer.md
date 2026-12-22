# Decision memo: hardening the six-replica API on Kubernetes v1.32

**Recommendation:** Don't approve the design as proposed. Five of its assumptions are unsafe:

- the PDB does not protect rolling updates;
- `maxUnavailable: 2` goes against `minAvailable: 5`;
- 30 seconds is a default, not a guarantee that requests finish;
- default-allow networking and base64-encoded Secrets in Git give no protection;
- the default `Delete` reclaim policy risks losing data.

Each answer below is labelled by type: **[G]** a documented guarantee, **[C]** a configuration choice, **[P]** a prerequisite, **[N]** something the docs do not establish. Paths are relative to `docs/`.

---

### 1. Does `minAvailable: 5` guarantee five available replicas?

No. The PDB covers only one of the three cases.

- **Node failure:** Not protected. "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" **[G]** (`concepts/workloads/pods/disruptions.md:131-132`). Hardware failure, a kernel panic, a network partition and node-pressure eviction are all involuntary (`disruptions.md:26-38`). If a node holding two replicas fails, four remain.
- **Node drain:** Protected, because `kubectl drain` goes through the Eviction API. Rejected evictions are retried until the Pods terminate or a timeout is reached **[G]** (`disruptions.md:107-121`). With six replicas and `minAvailable: 5`, one voluntary eviction is allowed at a time (example logic at `disruptions.md:118-121`). This only holds if tooling uses the Eviction API. Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:62-65`) **[P]**.
  - *Inference:* after a zone or node loss leaves fewer than five healthy Pods, the PDB allows no evictions, so drains stall. The docs describe the same effect for a zero-eviction budget (`tasks/run-application/configure-pdb.md:157-161`).
- **Rolling update:** Not protected. Deployments "are not limited by PDBs when doing rolling upgrades"; update failures are handled by the workload's own spec **[G]** (`disruptions.md:133-136`). `maxUnavailable` is the number of Pods that may be unavailable, and percentages round down (`concepts/workloads/controllers/deployment.md:1191-1199`). So `maxUnavailable: 2` allows four available Pods, which breaks the intent of the PDB.

**Recommended rollout:** `maxUnavailable: 0` and `maxSurge: 1` (or 2) **[C]**. `maxUnavailable` "cannot be 0 if maxSurge is 0" (`deployment.md:1194`). Add readiness gating (Q3) so new Pods only count once they are ready. Surge needs spare cluster capacity; see Q10.

### 2. Spreading replicas across zones

- **`topologyKey`** names a node label. Nodes with the same value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:121-126`). Use the zone label here **[C]**.
- **`maxSkew`** is required and must be greater than zero. Under `DoNotSchedule` it is the maximum allowed difference from the global minimum. Under `ScheduleAnyway` the scheduler only gives higher precedence to placements that reduce skew (`:83-93`).
- **`DoNotSchedule`** (the default) leaves the Pod unscheduled. **`ScheduleAnyway`** still schedules it and just prefers lower skew (`:128-130`).
- **Recommendation:** `maxSkew: 1`, which gives two Pods per zone **[C]**. Choosing `DoNotSchedule` means a zone outage can leave Pods Pending. Choosing `ScheduleAnyway` keeps capacity at the cost of balance. That trade-off is your call.
- **Limits:**
  - Spread is not maintained when Pods are removed; scale-down can leave Pods unbalanced (`:607-611`).
  - The scheduler only knows the zones that currently have nodes. A node group scaled to zero isn't considered (`:614-620`).
  - `minDomains` changes how the global minimum is calculated (`:95-117`).
- **Zone loss:** One zone holds about two Pods, so losing it leaves four, which is below `minAvailable` **[N]**. The docs do not establish that replacement Pods will find room in the other zones.

### 3. Probes for slow startup

- **Startup probe:** "All other probes are disabled if a startup probe is provided, until it succeeds." If it fails, the container is killed and its restart policy applies **[G]** (`concepts/workloads/pods/pod-lifecycle.md:494-499`).
- **Sizing:** Set `failureThreshold × periodSeconds` to cover the worst-case startup time. Example: 30 × 10 gives 300 s; if it never succeeds, the container is killed after 300 s, and once it succeeds the liveness probe takes over (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-318`, `:322-348`) **[C]**.
- **When traffic stops (readiness):** When the readiness probe fails, the Pod's IP is removed from the Service endpoints. Readiness defaults to `Failure` before the initial delay **[G]** (`pod-lifecycle.md:485-490`).
- **When a container restarts (liveness):** A failed liveness probe kills the container (`pod-lifecycle.md:480-484`).
- **Recommendation:** Use a cheap endpoint for readiness, and give liveness a higher `failureThreshold` than readiness. That way a Pod is taken out of traffic before it is killed (`probes.md:19-21`).
- **[N]:** The worst-case startup time has to be measured; the docs can't supply it.

### 4. Termination order, and whether 30 seconds is enough

1. Deletion records a grace period; the default is 30 s (`pod-lifecycle.md:577-590`).
2. `preStop` runs first. If it is still running when the grace period ends, the kubelet grants one extra 2 s. If `preStop` needs longer, you must raise `terminationGracePeriodSeconds` (`:588-601`).
3. SIGTERM (or the image's STOPSIGNAL) then goes to PID 1 in each container, in arbitrary order (`:571-574`, `:603-609`).
4. In parallel, the control plane removes the Pod from EndpointSlices. Terminating endpoints get `ready=false`; `serving` shows whether they can still serve while draining (`:611-633`; `concepts/services-networking/endpoint-slices.md:104-108`).
5. When the grace period expires, SIGKILL goes to any remaining processes (`pod-lifecycle.md:575-576`, `:637-640`).

30 seconds is a default, not a guarantee **[N]**. Requests still running after `preStop`, SIGTERM handling and the grace period are killed. Set the grace period above your longest request plus the `preStop` time **[C]**.

### 5. CPU and memory resources

- **CPU limits** are hard limits enforced by throttling (`concepts/configuration/manage-resources-containers.md:43-46`), via CFS quota by default (`concepts/policy/node-resource-managers.md:33-34`).
- **Memory limits** are enforced reactively by OOM kills, which only happen under memory pressure (`manage-resources-containers.md:48-53`).
- So CPU overuse makes the app slower, while memory overuse gets it killed.
- **HPA and missing CPU requests:** HPA computes utilization against the container's CPU request. "If some of the Pod's containers do not have the relevant resource request set, CPU utilization … will not be defined and the autoscaler will not take any action" **[G]** (`tasks/run-application/horizontal-pod-autoscale.md:89-103`). Every container needs a CPU request **[P]**.

### 6. HPA behaviour with missing metrics and not-ready Pods

- **Base formula:** `ceil(current × currentMetric / desiredMetric)`, skipped when the ratio is within the 0.1 tolerance (`horizontal-pod-autoscale.md:133-148`).
- **What gets set aside or ignored:**
  - Pods being deleted are ignored and failed Pods are discarded.
  - Pods with missing metrics are set aside.
  - For CPU, Pods that are not yet ready are set aside, controlled by a 30 s initial-readiness delay and a 5-minute CPU-initialization period (`:154-178`).
- **Conservative recalculation:**
  - Pods with missing metrics are assumed to use 100% on scale-down and 0% on scale-up.
  - Not-ready Pods are assumed to use 0% on scale-up.
  - If the recalculated ratio reverses direction or falls within tolerance, no action is taken (`:180-197`).
- **Status:** The status reports the original utilization (`:199-202`).
- **Scale-down window:** By default 300 s. Scale-up has no window, and its default policy adds at most 4 Pods or 100% per 15 s (`:461-486`).
- **Effect for this API:** Slow startup keeps new Pods "not yet ready", which dampens scale-up. So actual scaling will differ from the raw ratio.

### 7. Replacing default-allow networking

- **Isolation:** Pods are non-isolated by default. A policy that selects a Pod and lists `Ingress` or `Egress` isolates it in that direction. After that, only connections the policy lists are allowed, plus reply traffic (and, for ingress, traffic from the Pod's own node) (`concepts/services-networking/network-policies.md:59-73`).
- **Additive:** Policies combine as a union and never conflict (`:75-77`).
- **Both ends:** The source's egress policy and the destination's ingress policy must both allow a connection (`:79-81`).
- **Plan [C]:**
  1. Default-deny ingress and egress in the namespace.
  2. Allow ingress from the client tier.
  3. Allow egress to the database port.
  4. Allow egress to DNS.
- **[N]:** The docs read here give no DNS-specific recipe. Allowing DNS egress is inferred from the egress model.
- **CNI support [P]:**
  - Policies have no effect unless the network plugin supports them (`:92-95`).
  - Only TCP, UDP and SCTP behaviour is defined (`:266-279`).
  - Behaviour of `ipBlock` with source-IP rewriting depends on the plugin (`:192-203`).

### 8. Are base64-encoded Secrets protected?

No. Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and anyone who can create a Pod or a Deployment in the namespace can read every Secret there (`concepts/configuration/secret.md:35-47`). Base64 "is obscured but not secret" (`secret.md:305-307`).

- **Required steps [C/P]:**
  - Enable encryption at rest.
  - Write least-privilege RBAC rules.
  - Limit which containers can access each Secret (`secret.md:42-47`).
- **Encryption config:** The encryption configuration file holds keys, so its file permissions must be locked down. The `identity` fallback can still read unencrypted data (`tasks/administer-cluster/encrypt-data.md:417-446`).
- **Why Pod creation matters:** Permission to create workloads implicitly grants access to Secrets, volumes and any ServiceAccount in the namespace. Namespaces are weak boundaries; enforce Baseline or Restricted Pod Security (`concepts/security/rbac-good-practices.md:102-120`).
- **Git:** Keep plaintext-equivalent Secrets out of Git **[N]**. The docs read here don't cover GitOps tooling.

### 9. Reclaim policy and persistent volumes

- **New PVs:** Dynamically created PVs take `reclaimPolicy` from their StorageClass. It defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`).
- **Existing PVs:** If the class doesn't match what users expect, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). *Inference:* changing the StorageClass does not change existing PVs; patch each one.
- **`Delete`:** Removes both the PV object and the external storage asset (`persistent-volumes.md:203-206`).
- **`Retain`:** When the PVC is deleted, the PV becomes "released" but cannot be claimed again until an admin cleans it up by hand (`:187-199`).
- **StatefulSet deletion vs PVC deletion:**
  - Deleting or scaling down a StatefulSet does not delete its volumes (`concepts/workloads/controllers/statefulset.md:52-54`). The `persistentVolumeClaimRetentionPolicy` setting defaults to `Retain` (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-145`). Its policies apply only to deletion or scale-down (`statefulset.md:417-421`). Using it requires the `StatefulSetAutoDeletePVC` feature gate (`statefulset.md:391-394`) **[P]**.
  - Deleting a PVC triggers the PV's own reclaim policy, so with `Delete` the data is destroyed.
- **Recommendation:** Use `Retain` for database volumes **[C]**.

### 10. Prioritized rollout and validation checklist

1. Set `maxUnavailable: 0` and `maxSurge: 1`, keep the PDB, and drain only via the Eviction API (Q1).
2. Add a startup probe sized to the measured worst case, plus readiness and liveness probes (Q3).
3. Set CPU requests on every container. Set memory limits, and add a CPU limit only after testing throttling (Q5).
4. Raise `terminationGracePeriodSeconds`, add a `preStop` hook, and check the `serving`/`terminating` behaviour (Q4).
5. Add zone spread with `maxSkew: 1` and decide between `DoNotSchedule` and `ScheduleAnyway` (Q2).
6. Roll out default-deny network policy, then the allow rules including DNS; test on the actual CNI (Q7).
7. Enable encryption at rest, write least-privilege RBAC, enforce Pod Security, and remove Secrets from Git (Q8).
8. Patch existing PVs to `Retain` and audit PVC deletion rights (Q9).
9. Tune HPA behaviour and confirm Metrics Server is running (`horizontal-pod-autoscale.md:111-115`) (Q6).

**Limits that still need application or cluster validation:**
- The worst-case startup time and the longest request duration (Q3, Q4).
- Whether the CNI enforces NetworkPolicy, and how it handles DNS (Q7).
- Spare capacity for surge Pods and for replacements after a zone loss, given autoscaler zone awareness (`topology-spread-constraints.md:614-624`).
- Whether the database tolerates connection churn during scaling and termination.
- Behaviour when Metrics Server metrics are missing.
- Whether the storage driver supports `Delete`/`Retain` as expected.