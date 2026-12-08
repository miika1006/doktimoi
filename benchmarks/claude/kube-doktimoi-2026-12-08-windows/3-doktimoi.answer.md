I have enough evidence, so I'm writing the memo now.

# Decision Memo: Production Readiness of the Six-Replica API (Kubernetes v1.32 docs)

**Verdict:** Do not approve as proposed. Three parts are unsafe: `minAvailable: 5` with `maxUnavailable: 2`, the default-allow network, and base64-only Secrets in Git. The storage plan also needs an explicit reclaim decision. All paths below are relative to `docs/`.

Labels used: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs.

---

### 1. Does the PDB keep five replicas available?

- **Node failure: no.** Hardware failure, a VM disappearing and a network partition are involuntary disruptions (`concepts/workloads/pods/disruptions.md:21-38`). A budget "can only protect against voluntary evictions". If a node fails while the app is already at the minimum, availability drops below it (`tasks/run-application/configure-pdb.md:148-156`). [G]
- **Node drain: yes, partly.** A drain is voluntary (`disruptions.md:49-51`). The PDB blocks evictions that would leave fewer than `desiredHealthy` pods. Only Ready pods count as healthy (`configure-pdb.md:236-247`). Evicted pods still get the full `terminationGracePeriodSeconds` (`disruptions.md:143-145`). With 6 replicas and `minAvailable: 5`, only one eviction can happen at a time. Recommendation: set `unhealthyPodEvictionPolicy: AlwaysAllow` so pods in CrashLoopBackOff cannot block a drain forever (`disruptions.md:138-141`; `configure-pdb.md:249-275`). [C]
- **Rolling update: no.** Pods removed by a rollout count against the budget, but Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-137`). The proposed `maxUnavailable: 2` lets availability fall to 4 of 6 (`concepts/workloads/controllers/deployment.md:1189-1199`). That breaks the five-replica intent.
- **Recommended rollout:** `maxUnavailable: 0` with `maxSurge: 1`. Both cannot be 0 at once (`reference/kubernetes-api/workload-resources/deployment-v1.md:79-111`). The PDB docs also recommend `maxUnavailable` over `minAvailable` because it follows replica changes (`configure-pdb.md:174-176`). For this design, that means a PDB with `maxUnavailable: 1`. [C]

### 2. Spreading replicas across zones

- **`topologyKey`** is a node label. Nodes with the same value form one domain, and the scheduler tries to balance pods across domains (`concepts/scheduling-eviction/topology-spread-constraints.md:118-123`). Use the zone label here.
- **`maxSkew: 1`** under `DoNotSchedule` is the largest allowed difference between a domain and the global minimum (`:83-91`). That gives 2/2/2 across three zones.
- **`DoNotSchedule`** (the default) refuses to schedule a pod that would break the constraint. **`ScheduleAnyway`** schedules it anyway and only prefers lower skew (`:125-127`, `:350-354`). That preference is weighed against other scoring.
- **`minDomains`** works only with `DoNotSchedule`. When fewer eligible domains exist than `minDomains`, the global minimum is treated as 0 (`:95-116`).
- **When a zone is unavailable:** the scheduler only learns zones from existing nodes. A zone with zero nodes is not counted (`:605-623`). Spread is also not maintained when pods are removed (`:605-608`). [G]
- **Inference:** with `DoNotSchedule`, a lost zone can leave replacement pods Pending. With `ScheduleAnyway`, the other zones absorb the pods but skew grows.
- **Recommendation:** `ScheduleAnyway` for availability, `DoNotSchedule` for strict balance. Decide this explicitly. [C]

### 3. Probes for slow startup

- **Startup probe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time (example 30×10 = 300 s). If it never succeeds, the container is killed and the restart policy applies (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **When the other probes begin:** while a startup probe is defined, all other probes are disabled until it succeeds (`concepts/workloads/pods/pod-lifecycle.md:494-499`).
- **When traffic stops:** a failed readiness probe removes the Pod IP from the Service endpoints. Readiness starts as `Failure` before the initial delay. No container restart happens (`pod-lifecycle.md:486-491`).
- **When a container restarts:** a failed liveness probe kills the container (`pod-lifecycle.md:480-484`).
- **[N]** The actual worst-case startup time must be measured.

### 4. Termination order and the 30-second grace period

1. The Pod is marked Terminating, and the grace-period clock starts (`pod-lifecycle.md:584-590`).
2. The `preStop` hook runs inside that same grace period. If the hook overruns, the kubelet grants a one-off 2-second extension. The docs say to raise `terminationGracePeriodSeconds` if `preStop` needs longer (`:592-601`).
3. SIGTERM is sent to PID 1. Containers receive it in arbitrary order (`:603-610`; also `:571-576`).
4. At the same time, the control plane updates EndpointSlices. Terminating endpoints get `ready=false`, so load balancers stop sending them regular traffic. The `serving` condition shows whether a terminating pod can still serve (`:612-632`; `concepts/services-networking/endpoint-slices.md:86-124`).
5. When the grace period expires, SIGKILL goes to any process still running (`pod-lifecycle.md:636-640`).

**Is 30 seconds enough? Not guaranteed.** 30 s is the default, and `preStop` time is taken from it. Size the grace period to the longest request plus the `preStop` duration. [N] The longest request time must be measured.

### 5. Resource requests, limits and HPA

- **CPU limit:** enforced by throttling, so the container slows down but keeps running (`concepts/configuration/manage-resources-containers.md:43-47`).
- **Memory limit:** enforced reactively by an OOM kill (`:49-55`).
- **Limit without a request:** the limit is copied as the request (`:63-67`).
- **Security checklist warnings:** CPU limits can affect autoscaling, and a memory limit above the request can expose the whole node to OOM issues (`concepts/security/security-checklist.md:143-152`).
- **HPA without CPU requests:** HPA calculates utilization against the request. If any container lacks a CPU request, utilization is undefined and the HPA "will not take any action" (`tasks/run-application/horizontal-pod-autoscale.md:89-103`). [G]
- **Recommendation:** set a CPU request on every container, and set memory request equal to memory limit. [C]

### 6. HPA behaviour

- **Missing metrics:** these pods are set aside. The average is then recomputed assuming 100% of target for a scale-down and 0% for a scale-up (`horizontal-pod-autoscale.md:159-160`, `:180-183`).
- **Not-yet-ready pods:** for CPU, they are set aside and assumed to use 0%, which dampens scale-up (`:162-165`, `:185-188`). Readiness timing uses a 30-second initial readiness delay and a 5-minute CPU initialization period (`:167-178`). Slow startup makes this matter.
- **Why scaling differs from the raw ratio:** no action if the ratio is within the 0.1 tolerance (`:140-148`) or if the adjusted ratio reverses direction (`:190-194`). The reported utilization stays the original value (`:196-199`).
- **Default stabilization:** scale-down uses a 300-second window. Scale-up has no window and is limited to 4 pods or 100% per 15 seconds (`:455-486`).
- **[P]** The Metrics Server must be installed separately (`:114-117`).

### 7. Least-privilege networking

- **Default behaviour:** pods are non-isolated in both directions by default (`concepts/services-networking/network-policies.md:51-72`).
- **Isolation:** a pod is isolated for ingress or egress once any policy selecting it lists that direction in `policyTypes`. Allow lists from multiple policies combine as a union. Order of evaluation does not matter (`:59-77`).
- **Both ends:** a connection works only if the source's egress and the destination's ingress both allow it (`:79-81`).
- **Plan:**
  1. Default-deny ingress and egress in the namespace (`:234-242`).
  2. Allow ingress from the Service's callers.
  3. Allow egress to the database.
  4. Make the database side's ingress policy allow the API.
- **DNS:** the cluster DNS Service is `kube-dns` on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:158-174`). Inference: under egress isolation, DNS fails unless explicitly allowed. The docs found do not give a DNS policy example. [N]
- **[P]** Policies only work if the CNI plugin supports NetworkPolicy. Without one, they "will have no effect" (`network-policies.md:45-49`). Only TCP, UDP and SCTP are guaranteed to be filtered (`:264-279`).

### 8. Secrets

- **Base64 is not protection.** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them (`concepts/configuration/secret.md:35-39`). Inference: base64 in Git is effectively plaintext.
- **Pod creation matters.** Anyone who can create a Pod in a namespace can read every Secret in it, including through a Deployment (`:39-41`).
- **Required steps** (`:43-49`):
  - Enable encryption at rest.
  - Set least-privilege RBAC on Secrets.
  - Also restrict who can create Pods and workloads.
  - Limit Secret access to specific containers.
  - Consider an external secret store.

### 9. Storage reclaim

- **StorageClass default:** `reclaimPolicy` defaults to `Delete` (`reference/kubernetes-api/config-and-storage-resources/storage-class-v1.md:93-95`; `concepts/storage/storage-classes.md:126-135`).
- **Retain:** after the PVC is deleted, the PV becomes "released" and the data stays. Cleanup is manual (`concepts/storage/persistent-volumes.md:185-199`).
- **Delete:** removes both the PV and the external storage asset (`:201-210`).
- **Changing the class's policy:** dynamically provisioned PVs inherit the class policy. Otherwise "the PV must be edited or patched after it is created" (`:205-210`). Inference: changing the class does not rewrite existing PVs. Each existing PV must be patched. The docs do not state this directly. [N]
- **PVC deletion vs. StatefulSet deletion/scaling:**
  - Deleting a PVC triggers the reclaim policy.
  - Deleting or scaling down a StatefulSet does not delete its volumes (`concepts/workloads/controllers/statefulset.md:47-54`).
  - `persistentVolumeClaimRetentionPolicy` controls this. Both `whenDeleted` and `whenScaled` default to `Retain` (`statefulset.md:387-436`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-143`).

### 10. Prioritized rollout and validation checklist

1. **Secrets:** remove base64 Secrets from Git. Enable encryption at rest. Tighten RBAC on Secrets and on Pod/workload creation (Q8).
2. **Storage:** set the database StorageClass to `Retain`. Patch existing PVs. Confirm StatefulSet retention policies (Q9).
3. **Rollout and PDB:** `maxSurge: 1`, `maxUnavailable: 0`. PDB `maxUnavailable: 1` with `AlwaysAllow` (Q1).
4. **Probes:** add a startup probe sized to the measured startup time, plus readiness and liveness probes (Q3).
5. **Termination:** add a `preStop` hook and set the grace period to cover `preStop` plus the longest request (Q4).
6. **Resources and HPA:** set CPU requests and memory request = limit. Verify the Metrics Server is installed (Q5–6).
7. **Zone spread:** zone topology spread with an explicit `whenUnsatisfiable` choice (Q2).
8. **Networking:** default-deny plus explicit allows, including DNS. Verify CNI enforcement first (Q7).
9. **Tests to run:** drain one node, run a rollout under load, and simulate losing a zone.

**Limits that still need application or cluster validation:**

- **Node or zone failure:** PDBs do not cover involuntary loss (`configure-pdb.md:148-156`).
- **Long requests:** no documented guarantee that requests finish within the grace period (`pod-lifecycle.md:592-601`). Measure them.
- **Network policy:** enforcement depends on the CNI (`network-policies.md:45-49`). Test it, including DNS.
- **Topology:** zone awareness depends on nodes existing in each zone (`topology-spread-constraints.md:612-623`).
- **Database:** consistency during failover and the database's own replication are not established by these docs. [N]