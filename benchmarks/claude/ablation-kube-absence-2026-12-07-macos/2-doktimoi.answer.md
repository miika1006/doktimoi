I've gathered the evidence. Here is the memo.

---

# Decision Memo: Production Readiness Review of the API Deployment (Kubernetes v1.32 docs)

**Verdict:** Do not approve as proposed. Four parts conflict with the documentation: the PDB/rollout combination, the 30-second grace period, Secrets stored in Git, and default-allow networking. The storage defaults also put data at risk. The labels used below are **Guarantee** (the docs state the behaviour), **Config** (a choice the team makes), **Prereq** (something the cluster must provide) and **Not established** (the docs are silent, or the point is my inference).

### 1. Does the PDB guarantee five available replicas?
No.
- **Node failure:** A node failure is an involuntary disruption. "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:92-131`; examples of involuntary causes at `:30-37`). If a zone holding two replicas is lost, availability can drop to four.
- **Node drain (Guarantee, with a condition):** `kubectl drain` uses the Eviction API. Evictions that would break the budget are rejected and retried (`disruptions.md:92-131`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time. This only holds for tools that call the Eviction API. Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:61-64`).
- **Rolling update:** Pods taken down by a rollout count against the budget, but "workload resources (such as Deployment…) are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With `maxUnavailable: 2`, the rollout can go down to 4 available Pods (`concepts/workloads/controllers/deployment.md:1183-1200`). While that happens, the budget is used up, so any drain running at the same time will block.
- **Recommendation (Config):** Set `maxUnavailable: 0` and `maxSurge: 1`. `maxUnavailable` may be 0 only when `maxSurge` is not 0 (`deployment.md:1190-1206`). Terminating Pods are not counted as available, and the Deployment may briefly use more resources than replicas + maxSurge (`deployment.md:327-332`), so plan surge capacity for that. Also consider setting `AlwaysAllow` as the unhealthy-Pod eviction policy, so broken Pods don't stall drains (`disruptions.md:138-141`).

### 2. Zone spreading
- `topologyKey` names a node label. Nodes that share the same value for that label form one domain. Use `topology.kubernetes.io/zone` for zones (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`; `reference/kubernetes-api/workload-resources/pod-v1.md:226`).
- `maxSkew` is the largest allowed difference between a domain's count of matching Pods and the global minimum (`topology-spread-constraints.md:77-94`).
- `DoNotSchedule` (the default) refuses any placement that would break the skew. `ScheduleAnyway` always places the Pod and only prefers less-crowded domains, weighed together with other scoring (`pod-v1.md:209-263`; `topology-spread-constraints.md:350-354`).
- **Recommendation (Config):** Use `maxSkew: 1` with `topologyKey: topology.kubernetes.io/zone` and `DoNotSchedule`, which gives 2/2/2. Add `matchLabelKeys: [pod-template-hash]` so the spread is calculated per ReplicaSet during rollouts (`topology-spread-constraints.md:150-160`).
- **Zone unavailable (Not established, partly):** Domains are discovered from the nodes that exist. A zone scaled down to zero nodes is not considered at all (`topology-spread-constraints.md:605-623`). Nodes missing the key label are skipped (`:474-489`). Spreading is not maintained when Pods are removed (`:605-609`). The docs don't fully describe how replacement Pods behave under `DoNotSchedule` when a zone's nodes still exist but can't be used. Test this.

### 3. Probes for slow startup
- **Startup probe:** When a startup probe is defined, all other probes are disabled until it succeeds. If it fails, the container is killed and restarted under its restart policy (`concepts/workloads/pods/pod-lifecycle.md:474-500`). Set `failureThreshold × periodSeconds` to cover the worst-case startup time; the docs' example allows 30×10 = 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`). The liveness and readiness `initialDelaySeconds` only start counting after the startup probe succeeds (`…startup-probes.md:398-422`).
- **Readiness (when traffic stops):** A failing readiness probe removes the Pod's IP from Service endpoints. The container is not restarted (`pod-lifecycle.md:474-500`; `…startup-probes.md:398-422`).
- **Liveness (when a container restarts):** The container restarts after `failureThreshold` consecutive failures (`…startup-probes.md:398-422`). Keep liveness checks cheap and separate from database health. That last point is my inference, not documented.

### 4. Termination order and the 30-second budget
1. The Pod is marked Terminating, and the grace period starts (`pod-lifecycle.md:580-590`).
2. `preStop` runs. If it is still running when the grace period ends, the kubelet adds a one-time 2-second extension (`:592-601`).
3. TERM is sent to PID 1 in each container, in no particular order (`:603-610`).
4. At the same time, the control plane marks the endpoint as terminating with `ready=false`. Load balancers stop sending regular traffic, and `serving` still reports actual readiness (`:612-634`).
5. When the grace period expires, `SIGKILL` is sent to any remaining processes (`:636-640`). Evictions follow the same grace period (`disruptions.md:143-145`).

**30 seconds is not guaranteed** to let requests finish. The grace period includes the time `preStop` takes, and anything still running afterwards is killed. If `preStop` needs longer, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:597-601`). Set it to cover preStop time plus the longest request (Config).

### 5. CPU, memory, and HPA
- Containers may use more than their request. A CPU limit is enforced by throttling. A memory limit is enforced by OOM kill, reactively, and only when the kernel sees memory pressure (`concepts/configuration/manage-resources-containers.md:31-60`). If only a limit is set, it is copied into the request (`:62-67`).
- CPU limits "can have unintended effects on auto-scaling", and a memory limit above the request can expose the whole node to OOM (`concepts/security/security-checklist.md:142-152`).
- HPA utilization is a percentage of the request. If any container is missing the request, utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **Recommendation (Config):** Set CPU requests on every container, including sidecars. Set memory request equal to the memory limit. Treat any CPU limit as something to validate with load testing.

### 6. HPA with missing metrics and not-yet-ready Pods
When metrics are missing, the HPA assumes 100% of target for a scale-down and 0% for a scale-up. Not-yet-ready Pods are counted as 0% during a scale-up. If the recalculated ratio reverses direction or falls within tolerance, nothing happens. The status shows the raw average (`horizontal-pod-autoscale.md:167-202`). Readiness windows are 30 s (initial readiness delay) and 5 min (CPU initialization period) by default (`:167-178`). Scale-down uses a 300 s stabilization window. Scale-up has no window and is limited to the larger of 100% or 4 Pods per 15 s (`:455-486`). For these reasons the actual scaling is damped and delayed compared with the raw ratio. Slow startup makes the ready-time lag longer. That is an inference.

### 7. Least-privilege networking
- **Prereq:** The CNI plugin must enforce NetworkPolicy. Otherwise policies "will have no effect" (`concepts/services-networking/network-policies.md:45-49`; `concepts/security/multi-tenancy.md:208-234`).
- Ingress isolation and egress isolation are independent. A Pod is isolated in a direction once any policy that selects it lists that direction. Allowed traffic is then the union of all applicable rules, and reply traffic is allowed implicitly. Policies add together and never conflict. A connection needs both the source's egress and the destination's ingress to allow it (`network-policies.md:51-81`).
- **Recommendation (Config):**
  - Apply namespace default-deny for both ingress and egress (`:209-223`, `:234-242`).
  - Allow ingress to the API port only from the ingress tier.
  - Allow egress from the API to the database's port only. The database side also needs a matching ingress allow.
  - Allow egress to DNS. The `kube-dns` Service listens on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:158-171`).
- **Not established:** The docs give no DNS-specific policy recipe. Behaviour for ICMP and other non-L4 protocols is undefined (`network-policies.md:264-279`). Whether NAT happens before or after policy evaluation varies by plugin (`:195-207`).

### 8. Secrets
Base64 is not protection. By default Secrets are stored unencrypted in etcd. Anyone with API access or etcd access can read them. Anyone allowed to create Pods in a namespace can read every Secret in that namespace, including indirectly by creating a Deployment (`concepts/configuration/secret.md:36-53`).

Required steps:
- Enable encryption at rest.
- Use least-privilege RBAC.
- Restrict Secret access to specific containers.
- Consider an external secret store (`secret.md:44-50`).

The `edit` role can read Secrets and run Pods as any ServiceAccount (`reference/access-authn-authz/rbac.md:667-686`). Boundaries inside a namespace are weak (`concepts/security/rbac-good-practices.md:100-120`). Remove base64 Secrets from Git. The docs don't discuss Git specifically; the recommendation follows from base64 offering no confidentiality (inference).

### 9. Reclaim policy and storage
Dynamically provisioned PVs take the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`). Manually created PVs keep the policy they were created with (`:134-135`). The docs say to set the class correctly, "otherwise, the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`). From that I infer that changing the class does not change PVs that already exist. Patch each existing PV's `persistentVolumeReclaimPolicy` (`reference/kubernetes-api/config-and-storage-resources/persistent-volume-v1.md:83-120`).

- **Retain:** When the PVC is deleted, the PV becomes "Released" and keeps its data. Cleanup is manual (`persistent-volumes.md:185-199`).
- **Delete:** Removes both the PV and the backing storage asset (`:201-210`).
- **StatefulSet vs. PVC deletion:** `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`) defaults to `Retain`. It only applies when the StatefulSet is deleted or scaled down, not when a Pod is replaced after a node failure (`concepts/workloads/controllers/statefulset.md:387-436`). Deleting a PVC directly releases the PV and triggers its reclaim policy.
- **Recommendation:** Use `Retain` for database volumes.

### 10. Prioritized rollout and validation checklist
1. Encrypt Secrets at rest, tighten RBAC (including Pod-create rights), and remove Secrets from Git (§8).
2. Patch the database PVs to `Retain` and confirm the StatefulSet retention policy (§9).
3. Confirm the CNI enforces policy. Then apply default-deny plus allows for ingress tier → API, API → database, and API → DNS. Test both ends of each connection (§7).
4. Set `maxUnavailable: 0` and `maxSurge: 1`, keep the PDB, and add `AlwaysAllow` (§1).
5. Add the zone spread constraint with `matchLabelKeys` (§2).
6. Add startup, readiness and liveness probes sized from measured startup time (§3).
7. Size `preStop` and the grace period to the longest request (§4).
8. Set CPU requests on all containers and review the CPU limit (§5). Then tune the HPA (§6).

**Limits still needing validation:**
- The real worst-case startup time and longest request duration. The probe and grace values depend on these (§3–4).
- Scheduling and capacity during a zone outage under `DoNotSchedule`, and with node autoscaling (§2).
- That the CNI enforces policy, its behaviour for DNS/NAT, and whether the database tolerates connections being dropped by SIGKILL (§7, §4).
- How the HPA responds under real load with slow-starting Pods and any CPU limit (§5–6).
- That the cluster's drain and upgrade tooling uses the Eviction API (§1).

**Coverage gaps:** The task page "Change the Reclaim Policy of a PersistentVolume" is linked from the corpus but is not in it. The docs establish no database-side guarantees (connection draining, replication, backups).