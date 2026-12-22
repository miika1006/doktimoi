I have what I need and am writing the memo now.

# Decision Memo: Production Review of the Six-Replica API Deployment (Kubernetes v1.32 docs)

**Verdict:** Do not approve the design as proposed. The PDB and rollout settings contradict each other. Networking and Secrets handling are below the documented minimum. The storage and grace-period choices rest on defaults that need deliberate review. Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs.

### 1. Does the PDB guarantee five available replicas?

No. It holds in only one of the three cases.
- **Node failure:** **[G]** "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:130-131`). Hardware failure, a node disappearing and kernel panic are all listed as involuntary (`disruptions.md:26-34`).
- **Node drain:** **[G]** `kubectl drain` uses the Eviction API, which respects PDBs. Rejected evictions are retried until a timeout (`disruptions.md:107-116`). With 6 replicas and minAvailable 5, only one Pod can be evicted at a time (by analogy with `disruptions.md:118-121`). **[C]** If one Pod is already unhealthy, the drain stalls. The docs recommend the `AlwaysAllow` unhealthy-pod eviction policy (`disruptions.md:138-141`). Note also that deleting Pods or Deployments directly bypasses PDBs (`disruptions.md:62-65`).
- **Rolling update:** **[G]** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With maxUnavailable 2, availability can drop to 4 (`concepts/workloads/controllers/deployment.md:1191-1200`).
- **Recommendation [C]:** Set `maxUnavailable: 0, maxSurge: 1`. The two cannot both be 0 (`deployment.md:1194, 1206`). This keeps 6 desired Pods available during rollout, at the cost of surge capacity (`deployment.md:1202-1211`).

### 2. How should replicas be spread across zones?

Use `topologyKey` set to the zone label, `maxSkew: 1`, and `labelSelector` set to the app labels (`concepts/scheduling-eviction/topology-spread-constraints.md:50-71`).
- **maxSkew** is the allowed difference between the matching-Pod count in a domain and the global minimum. It must be greater than 0 (`topology-spread-constraints.md:82-91`).
- **DoNotSchedule** enforces that limit as a hard rule. **ScheduleAnyway** only gives "higher precedence" to placements that reduce skew (`:86-93`).
- **minDomains** works only with DoNotSchedule. If fewer domains than minDomains are eligible, the global minimum is treated as 0 (`:107-112`).
- **When a zone is unavailable [N/G]:** Domains are discovered from existing nodes, so a zone with zero nodes is not considered at all (`:614-619`). Removing Pods can leave the spread unbalanced, and nothing guarantees the constraint stays satisfied (`:607-611`).
- **Inference:** Under DoNotSchedule, losing a zone could leave replacement Pods Pending. ScheduleAnyway favors availability over balance. Choose deliberately and test it.

### 3. Which probes fit slow startup?

**[C]** Add a startup probe with `failureThreshold × periodSeconds` covering the worst-case startup time. The documented example is 30 × 10 = 300 s.
- **When the other probes begin:** liveness and readiness are disabled until the startup probe succeeds once (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`; `concepts/workloads/pods/pod-lifecycle.md:493-498`).
- **When a container restarts:** a failed startup probe or liveness probe makes the kubelet kill the container, subject to restartPolicy (`pod-lifecycle.md:480-484, 493-498`).
- **When traffic stops:** a failed readiness probe removes the Pod IP from Service endpoints. Readiness defaults to `Failure` before the initial delay (`pod-lifecycle.md:485-491`).
- **Liveness threshold:** give liveness a higher failureThreshold than readiness, so the Pod is marked not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).
- **Database checks [N]:** Whether readiness should check database connectivity is an application decision the docs don't make.

### 4. Termination order and the 30-second grace period

**[G]** Order of events:
1. The Pod is marked Terminating and the grace-period clock starts.
2. `preStop` runs if defined. If it is still running when the grace period expires, the kubelet grants a one-off 2 s extension.
3. TERM is sent to process 1 in each container, in arbitrary order. A runtime may send the image's STOPSIGNAL instead.
4. When the grace period expires, KILL (SIGKILL) is sent (`pod-lifecycle.md:572-605, 636-645`).

The preStop hook runs inside the same grace period, so if preStop needs more time you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:597-600`).

**Service endpoints:** At the same time as shutdown starts, the control plane evaluates removing the Pod from EndpointSlices. Terminating endpoints remain listed with `ready=false`, and `serving` shows actual readiness (`pod-lifecycle.md:612-632`; `concepts/services-networking/endpoint-slices.md:104-108`).

**Is 30 s enough? [N]** No. 30 s is only the default (`pod-lifecycle.md:594`). Nothing in the docs guarantees long requests finish within it. Measure the longest request and set the grace period to cover preStop plus draining. Evictions honor this setting too (`disruptions.md:143-145`).

### 5. CPU requests, CPU limits, memory limits and HPA

- **[G]** A container may use more than its request if the node has spare capacity (`concepts/configuration/manage-resources-containers.md:29-34`).
- **CPU limits** are hard limits enforced by throttling (`:43-46`).
- **Memory limits** are enforced reactively: the container may exceed the limit, and the kernel may OOM-kill it under memory pressure (`:48-54`).
- So too little CPU slows the app (throttling), while too little memory kills it (OOM).
- **HPA utilization** is current usage ÷ requested resources, so requests "should be specified" (`tasks/run-application/horizontal-pod-autoscale.md:255-274`).
- **[N]** The retrieved passages don't state exactly what the HPA does when CPU requests are missing. **Inference:** with no request, utilization has no denominator, so utilization-based scaling cannot work properly. Set CPU requests on every container.
- Pod usage is summed across containers, which can hide one hot container (`:276-281`).

### 6. Missing metrics, not-ready Pods and stabilization

**[G]** How the HPA adjusts the raw ratio:
- Pods that are being deleted are ignored, and failed Pods are discarded.
- Pods with missing metrics are set aside. So are Pods that are not yet ready, or whose last CPU sample predates readiness.
- "Not yet ready" is judged using the initial-readiness delay (default 30 s) and the CPU initialization period (default 5 min).
- Missing-metric Pods are then assumed to use 100% of the target when scaling down, and 0% when scaling up. Not-yet-ready Pods are assumed to use 0% when scaling up (`horizontal-pod-autoscale.md:155-192`).
- If the recomputed ratio reverses direction or falls within the 0.1 tolerance, nothing happens. The HPA status still reports the original, unadjusted average (`:146-149, 193-202`).
- **Stabilization:** scale-down uses a 300 s window, and one policy can remove 100% of Pods down to the minimum. Scale-up has no window, adding at most 4 Pods or 100% every 15 s (`:480-486`). The control loop runs every 15 s by default (`:76-80`).
- **Interaction with slow startup:** slow-starting Pods sit "not ready" for a long time, which dampens scale-up. **[C]** Set `minReplicas ≥ 6` and choose `behavior` deliberately (`:385-393`).

### 7. Replacing default-allow networking

**[G]** Isolation rules:
- With no policies, all traffic is allowed (`concepts/services-networking/network-policies.md:210-212`).
- A Pod becomes isolated for egress once any policy that selects it lists Egress. Ingress works the same way. Reply traffic is implicitly allowed (`:59-65`).
- Policies are additive: the result is the union of what they allow, and order doesn't matter (`:75-77`).
- A connection needs both the source Pod's egress **and** the destination Pod's ingress to allow it (`:79-81`).

**[C] Plan:**
- Default-deny ingress and egress (`:214-260`).
- Allow ingress to the API from the Service clients or ingress controller.
- Allow API egress to the database, and allow the database's ingress from the API.
- Prefer pod/namespace selectors; use ipBlock only for cluster-external IPs (`:144-151, 192-194`).

**DNS [N]:** The passages I retrieved don't spell out a DNS rule. **Inference:** default-deny egress also blocks DNS lookups, so add explicit egress to the cluster DNS Pods on port 53.

**CNI [P]:** The network plugin must support NetworkPolicy. Without it, policies "will have no effect" (`:47-49`).

### 8. Is base64 enough for Secrets?

No.
- Base64 is "obscured but not secret" (`concepts/configuration/secret.md:305-307`).
- Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them (`secret.md:35-37`).
- **Pod-creation risk:** anyone allowed to create a Pod in the namespace can read any Secret there, including indirectly by creating a Deployment (`secret.md:37-40`).
- **RBAC:** list and watch reveal Secret contents just as get does (`concepts/security/rbac-good-practices.md:95-98`).
- **[C/P] Minimum steps:** enable encryption at rest with an EncryptionConfiguration (`tasks/administer-cluster/encrypt-data.md:426-443`); grant least-privilege RBAC on Secrets *and* on Pod/workload creation; restrict which containers get each Secret; consider an external secret store (`secret.md:42-48`).
- Remove plaintext-equivalent Secrets from Git. **[N]** The docs don't describe Git workflows.

### 9. StorageClass reclaim policy and existing PVs

**[G]** A dynamically provisioned PV takes its reclaim policy from the StorageClass, which defaults to `Delete`. Manually created PVs keep whatever policy they were given (`concepts/storage/storage-classes.md:128-135`).
- **Delete:** removes the PV and the external storage asset (`concepts/storage/persistent-volumes.md:203-207`).
- **Retain:** after the PVC is deleted, the PV becomes "released" and keeps its data. Reclaiming it is manual (`persistent-volumes.md:187-199`).
- **Changing the class [inference]:** the docs say an existing PV "must be edited or patched after it is created" (`persistent-volumes.md:207-210`). That implies changing the class does not change existing PVs. Patch each PV's `persistentVolumeReclaimPolicy` (`reference/kubernetes-api/config-and-storage-resources/persistent-volume-v1.md:118-120`).
- **PVC deletion vs StatefulSet deletion/scaling:**
  - Deleting a PVC triggers the reclaim policy.
  - StatefulSet PVCs are kept by default (`Retain`) when the StatefulSet is deleted or scaled down.
  - `whenDeleted` and `whenScaled` with `Delete` remove the PVCs after their Pods are deleted.
  - These policies apply only to StatefulSet deletion or scale-down, not to node failure (`concepts/workloads/controllers/statefulset.md:391-426`).
  - **[P]** This requires the `StatefulSetAutoDeletePVC` feature gate (`statefulset.md:392-395`).

### 10. Prioritized rollout and validation checklist

1. **Secrets:** enable encryption at rest, restrict RBAC on Secrets and on Pod/workload creation, and purge Secrets from Git (Q8).
2. **Storage:** set `Retain` on the database class and patch existing PVs before any cleanup (Q9).
3. **Network:** confirm the CNI enforces NetworkPolicy, then apply default-deny plus explicit allows, including DNS (Q7).
4. **Rollout:** `maxUnavailable: 0, maxSurge: 1`, PDB minAvailable 5 with `AlwaysAllow` (Q1).
5. **Probes:** startup probe sized to the measured worst-case startup; readiness controls traffic (Q3).
6. **Termination:** grace period of at least preStop plus the longest request; verify drain behavior using `serving` (Q4).
7. **Resources and HPA:** CPU requests on every container, memory limits, `minReplicas ≥ 6`, reviewed scaling behavior (Q5–6).
8. **Zones:** spread constraint, plus a zone-loss drill (Q2).

**Limits the docs do not guarantee — these need application or cluster validation:**
- **Request drain time:** whether in-flight requests finish within the grace period depends on the application (Q4).
- **Capacity after a zone or node loss:** whether 5 Pods stay available depends on node capacity and the autoscaler. PDBs can't prevent involuntary loss (Q1–2).
- **NetworkPolicy enforcement:** depends on the CNI (Q7).
- **Delete/Retain behavior:** depends on the storage provisioner's actual behavior (Q9).
- **Database resilience:** behavior of the stateful database under failover and reconnects is not covered by these docs.