# Decision memo: production readiness of the six-replica API design

**Basis:** Kubernetes v1.32 docs only. Paths are relative to `docs/`. Each point is labelled as a **Guarantee** (the docs promise it), **Config** (a choice the team makes), **Prereq** (something that must be in place first), or **Not established** (the docs don't say).

**Verdict:** Don't approve the design as written. `minAvailable: 5` together with `maxUnavailable: 2` doesn't fit, and Secrets stored only as base64 aren't protected. Default-allow networking, the 30-second grace period and the storage reclaim setting all depend on choices the team hasn't made yet.

---

### 1. Does the PDB keep five replicas available?
- **Node failure: no.** Node failure is an involuntary disruption. PDBs can't prevent these, though they do count against the budget (`concepts/workloads/pods/disruptions.md:26-34`, `:129-130`).
- **Node drain: yes, partly (Guarantee).** `kubectl drain` uses the Eviction API, which respects PDBs. It retries rejected evictions until they succeed or a timeout is reached (`disruptions.md:107-116`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time (same pattern as `disruptions.md:118-121`). This protection is lost if someone deletes Pods or Deployments directly (`disruptions.md:62-65`).
- **Rolling update: no.** Deployments aren't limited by PDBs during rolling upgrades. The rollout's own strategy controls this instead (`disruptions.md:132-136`).
- **The proposed rollout breaks the budget.** `maxUnavailable: 2` lets availability drop to 4 (`concepts/workloads/controllers/deployment.md:1191-1199`).
- **Recommendation (Config):** use `maxUnavailable: 0` with `maxSurge: 1`. The docs allow `maxUnavailable` to be 0 as long as `maxSurge` isn't 0 (`deployment.md:1191-1194`, `:1203-1207`). This needs spare capacity for one extra Pod.
- Don't raise the PDB to `minAvailable: 6`. That allows zero voluntary evictions, and node drains would never finish (`tasks/run-application/configure-pdb.md:157-161`).

### 2. Spreading replicas across zones
- **`topologyKey`** names a node label. Nodes with the same value for that label count as one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:113-118`).
- **`maxSkew`** is the largest allowed difference between a domain's Pod count and the smallest count in any eligible domain (`:83-91`).
- **`DoNotSchedule`** (the default) leaves a Pod pending if it can't meet the constraint. **`ScheduleAnyway`** still places the Pod but prefers placements that reduce skew. That preference is weighed together with other scoring, such as resource usage (`:121-126`, `:292-295`, `:350-354`).
- **Nodes missing the label are skipped** for both placement and skew counting (`:476-490`).
- **Config:** use the zone label as `topologyKey`, `maxSkew: 1`, and a label selector that matches the Pod template's own labels (`:492-499`).
- **Zone outage — Not established.** No doc I found describes what happens when a whole zone goes down. **Inference:** with `DoNotSchedule`, replacement Pods could stay pending while one zone has none, and `minDomains` changes how the smallest count is calculated (`:94-112`). Test this before relying on it.

### 3. Probes for slow startup
- **Startup probe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-318`). In the docs' example, 30 × 10 gives 300 seconds. If the probe never succeeds, the container is killed and handled by the restart policy (`:341-348`).
- **When the other probes begin:** liveness and readiness probes, and their initial delays, don't start until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:492-497`; task doc `:31-35`, `:398-402`).
- **When traffic stops:** a failed readiness probe removes the Pod from all matching Service endpoints. Readiness counts as failed until its initial delay passes (`pod-lifecycle.md:485-490`).
- **When a container restarts:** a failed liveness probe kills the container, and the restart policy applies (`pod-lifecycle.md:479-483`, `:504-510`).
- **Config:** use readiness to control traffic and a conservative liveness probe for deadlocks. Size the startup threshold from measured startup times.

### 4. Termination order
1. The Pod is marked Terminating and its deadline is recorded.
2. The `preStop` hook runs. The hook counts against the grace period, and the kubelet allows only a single 2-second extension (`pod-lifecycle.md:579-601`).
3. SIGTERM is sent to each container (or the image's STOPSIGNAL), in no guaranteed order (`:569`, `:603-610`).
4. At the same moment, the Pod's endpoint is marked `terminating` with `ready=false`, so load balancers stop sending it regular traffic. Its `serving` condition can still be used to drain connections (`:612-632`; `concepts/services-networking/endpoint-slices.md:88-89`, `:104-107`).
5. When the grace period runs out, SIGKILL is sent and the Pod object is removed (`pod-lifecycle.md:636-645`).

**Is 30 seconds enough? Not guaranteed.** 30 seconds is just the default (`:590-591`). The docs say a long `preStop` hook requires raising `terminationGracePeriodSeconds` (`:598-600`). Set it from the longest request time measured in production, plus the `preStop` duration.

### 5. CPU, memory and autoscaling
- **Requests:** a container may use more than its request if the node has spare capacity (`concepts/configuration/manage-resources-containers.md:29-34`).
- **CPU limit:** a hard cap enforced by throttling (`:42-46`).
- **Memory limit:** enforced reactively by the out-of-memory (OOM) killer, only under memory pressure. A container can briefly go over its limit and then be killed (`:48-53`).
- **Throttling vs. OOM:** going over the CPU limit slows the container down; going over the memory limit can kill it.
- **Missing CPU requests break the autoscaler.** If any container lacks a CPU request, utilization isn't defined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`).
- **Config:** set CPU requests on every container, including sidecars.

### 6. HPA behaviour
- **Missing metrics:** affected Pods are set aside, and the average is recalculated conservatively. They're assumed to use 100% of the target when scaling down, and 0% when scaling up (`horizontal-pod-autoscale.md:153-165`, `:183-186`).
- **Not-yet-ready Pods:** for CPU, Pods that are still starting, or whose last sample predates readiness, are set aside and assumed to use 0% (`:163-165`, `:188-191`). This matters for a slow-starting app.
- **Why scaling can differ from the raw ratio:** if the recalculated ratio flips direction or falls within tolerance, nothing happens. The status still shows the original average (`:193-202`).
- **Defaults:** scale-down uses a 300-second stabilization window. Scale-up has none, but is capped at 4 Pods or 100% per 15 seconds (`:480-486`).

### 7. Least-privilege networking
- **Isolation:** Pods accept all ingress and egress traffic until a policy selects them for that direction (`concepts/services-networking/network-policies.md:53-65`).
- **Policies are additive:** the allowed traffic is the union of all policies that apply (`:75-77`).
- **Both ends must agree:** a connection only works if the source's egress policy and the destination's ingress policy both allow it (`:79-81`).
- **Prereq:** the cluster's network plugin must enforce NetworkPolicy. Without one, policies do nothing (`:47-49`).
- **Config:** start with default-deny for ingress and egress. Then allow ingress from the Service's clients and egress to the database's port (egress rules match on `to` and `ports`, `:120-122`).
- **DNS — Not established.** My searches found no DNS-specific guidance. **Inference:** once egress is isolated, DNS lookups are blocked unless an egress rule allows them.

### 8. Are base64 Secrets in Git protected?
- **No.** Base64 "is obscured but not secret" (`concepts/configuration/secret.md:305-307`).
- **No encryption by default:** Secrets are stored unencrypted in etcd unless the API server is configured otherwise. The `identity` provider gives no confidentiality (`secret.md:36-38`; `tasks/administer-cluster/encrypt-data.md:55-66`).
- **Minimum steps the docs list:** encryption at rest, least-privilege RBAC, limiting which containers can access Secrets, and considering an external secret store (`secret.md:43-48`).
- **RBAC:** `list` and `watch` reveal Secret contents just as `get` does (`concepts/security/rbac-good-practices.md:95-98`).
- **Why Pod creation matters:** anyone who can create Pods, or Deployments, in a namespace can read every Secret in it and use any service account there (`secret.md:38-40`; `rbac-good-practices.md:102-109`). Treat namespaces as the trust boundary (`:117-120`).
- **Not established:** the docs give no guidance on Git workflows. Stop committing plaintext-equivalent Secrets.

### 9. Storage reclaim policy
- **Defaults:** dynamically provisioned volumes (PVs) take their reclaim policy from the StorageClass, which defaults to `Delete` (`reference/kubernetes-api/config-and-storage-resources/storage-class-v1.md:95-97`; `concepts/storage/persistent-volumes.md:203-208`).
- **Existing PVs:** the docs say existing PVs "must be edited or patched after it is created" (`persistent-volumes.md:208-211`). **Inference:** changing the StorageClass doesn't retroactively change existing PVs.
- **`Retain`:** after the claim (PVC) is deleted, the PV is "released" and the data stays. Reclaiming it is manual, and the underlying storage outlives the PV object (`:187-201`).
- **`Delete`:** removes both the PV and the external storage (`:203-206`).
- **StatefulSet deletion and scaling:** these are separate from PVC deletion. `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, each `Retain` or `Delete`) applies only when a StatefulSet is deleted or scaled down. It requires the `StatefulSetAutoDeletePVC` feature gate. Replacing a failed Pod keeps its PVC (`concepts/workloads/controllers/statefulset.md:391-421`).
- **Config:** use `Retain` for database data. Patch any existing PVs explicitly.

### 10. Prioritized rollout and validation checklist
1. **Secrets:** move them out of Git, turn on encryption at rest, and tighten RBAC on Secret reads and Pod creation (Q8).
2. **Storage:** patch database PVs to `Retain`, and set the StorageClass `reclaimPolicy` deliberately (Q9).
3. **Rollout:** `maxUnavailable: 0` and `maxSurge: 1`, keeping the PDB at `minAvailable: 5` (Q1).
4. **Probes:** a startup probe sized to measured startup time, plus separate readiness and liveness probes (Q3).
5. **Termination:** a `preStop` hook and a grace period longer than the longest request (Q4).
6. **Resources:** CPU requests on every container, and memory limits based on measured usage (Q5–6).
7. **Zone spread:** `DoNotSchedule` with `maxSkew: 1`, after confirming every node has the zone label (Q2).
8. **Networking:** default-deny with explicit allows, after confirming the network plugin enforces policies (Q7).

**Limits the documents don't guarantee — validate these:**
- **Request duration vs. grace period:** whether in-flight requests finish within the grace period. 30 seconds is only a default.
- **Zone outage:** scheduling and capacity during a real zone failure, including whether surge Pods have room.
- **Node failure:** losing a node with two Pods can drop below 5 replicas, and no PDB prevents it.
- **Network plugin and DNS:** whether the plugin enforces NetworkPolicy, and that DNS and database traffic still flow afterwards.
- **Autoscaling during slow startup:** HPA response while new Pods are still starting, with the 0% assumption and the 300-second scale-down window.
- **Database behaviour:** connection limits, and how the database copes with connections closed by SIGKILL. None of these documents cover it.