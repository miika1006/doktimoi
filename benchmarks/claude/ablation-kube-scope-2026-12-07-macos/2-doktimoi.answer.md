# Decision memo: API on Kubernetes v1.32, review of the proposed production design

**Verdict:** Do not approve the design as written. Several parts assume protection that the docs do not give. The rollout settings conflict with the PodDisruptionBudget (PDB). The Secrets approach is not adequate. Networking and storage need explicit configuration. Each point below is labelled **Guarantee** (the docs promise it), **Config** (a choice we make), **Prereq** (something that must be in place first) or **Not established** (the docs don't say). Paths are relative to `docs/`.

---

### 1. PDB `minAvailable: 5`
- **Node failure: not protected.** Hardware loss, a VM disappearing, a network partition and node-pressure eviction are *involuntary* disruptions (`concepts/workloads/pods/disruptions.md:21-38`). PDBs "cannot prevent" these, though they still "count against the budget" (`disruptions.md:130-131`). With two replicas per zone, losing a zone leaves 4 Pods.
- **Node drain: protected, with conditions.** A drain is voluntary (`disruptions.md:49-51`). It is limited only when the tooling uses the Eviction API, and `kubectl drain` retries requests that are rejected (`disruptions.md:107-116`). With 6 replicas and a minimum of 5, only one eviction is allowed at a time (`disruptions.md:118-121`). By default a drain waits for unhealthy Pods to become healthy. The docs recommend `AlwaysAllow` as the unhealthy-Pod eviction policy (`disruptions.md:138-141`).
- **Rolling update: not limited by the PDB.** Pods removed by a rollout count against the budget, but Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With `maxUnavailable: 2`, the floor during a rollout is 4 available Pods (`concepts/workloads/controllers/deployment.md:1189-1199`).
- **Recommendation (Config):** set `maxUnavailable: 0` and `maxSurge: 1`. Both cannot be 0 at the same time (`deployment.md:1191-1205`). This keeps 6 available during a rollout as long as the extra surge Pod can be scheduled. Also make sure the cluster has room for one extra Pod.

### 2. Spreading replicas across zones
- **Config:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, plus a `labelSelector` for the app, with `matchLabelKeys: [pod-template-hash]` (`concepts/scheduling-eviction/topology-spread-constraints.md:48-74, 150-160`).
- With `DoNotSchedule`, `maxSkew` is the largest allowed difference between a zone's Pod count and the global minimum (`topology-spread-constraints.md:76-93`). The scheduler won't place a Pod that would make the imbalance worse (`reference/kubernetes-api/workload-resources/pod-v1.md:209-263`). `ScheduleAnyway` always schedules the Pod and only prefers zones that reduce skew. That preference is weighed together with other scheduling priorities (`topology-spread-constraints.md:350-354`).
- **Not established / limits:** The constraint is not maintained when Pods are removed, so scale-down can leave zones unbalanced. The scheduler only knows zones that currently have nodes (`topology-spread-constraints.md:605-623`). If a zone goes down, replacement Pods are not guaranteed to be placed under `DoNotSchedule`; this is an inference from lines 76-93 and 605-623. If capacity is more important than strict balance, choose `ScheduleAnyway`, and test what happens in a zone outage.

### 3. Probes for slow startup
- **Guarantee:** While a startup probe is configured and has not yet succeeded, all other probes are disabled. If the startup probe fails, the container is killed and restarted according to its restart policy. If readiness fails, the Pod's IP is removed from the Service endpoints. If liveness fails, the container is killed (`concepts/workloads/pods/pod-lifecycle.md:474-500`).
- **Config:** use a startup probe with the same check as liveness, and set `failureThreshold × periodSeconds` to cover the worst-case startup time. For example, 30 × 10 gives 300 s. After the startup probe succeeds once, liveness takes over (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`). Add a separate readiness probe so traffic stops when the Pod is overloaded or its dependencies are down, without restarting it.
- **When things happen:** traffic stops when readiness fails. The container restarts when startup or liveness fails. Readiness and liveness begin only after the startup probe succeeds.

### 4. Termination order
- **Sequence:** the Pod is marked terminating, and the grace-period clock starts. The `preStop` hook runs if one is defined; the default grace period is 30 s. If the hook is still running when time runs out, the kubelet adds a one-time 2 s extension. Then SIGTERM is sent to PID 1 in each container, in no guaranteed order. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:570-611, 636-645`).
- **Endpoints:** at the same time, the control plane marks the Pod's endpoints as terminating. A terminating endpoint has `ready=false`, so load balancers stop sending it regular traffic. Its `serving` condition can be used for connection draining (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:119-124`).
- **Not guaranteed:** 30 s does not guarantee that requests finish. The time `preStop` takes counts against the grace period. The docs say to raise `terminationGracePeriodSeconds` if the hook needs longer (`pod-lifecycle.md:594-601`). Evictions also use this setting (`disruptions.md:143-145`). Set the grace period above the longest request time plus the `preStop` delay.

### 5. Resources
- **CPU limits** are enforced by throttling. **Memory limits** are enforced reactively by OOM kills (`concepts/configuration/manage-resources-containers.md:27-60`). Containers are not killed for using too much CPU (`manage-resources-containers.md:243-276`). When a container is OOM-killed, the kubelet restarts it (`tasks/configure-pod-container/assign-memory-resource.md:130-197`).
- If you set a limit with no request, the limit is copied as the request (`manage-resources-containers.md:62-66`).
- CPU limits "can have unintended effects on auto-scaling". A memory limit higher than the request can expose the whole node to OOM issues (`concepts/security/security-checklist.md:142-152`).
- **HPA dependency:** CPU utilization is calculated as a percentage of the CPU request. If any container in a Pod has no request, utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-103`). **Config:** set CPU requests on every container. Set the memory request equal to the memory limit; this follows from the security-checklist caution and is a recommendation, not a documented rule.

### 6. HPA behaviour
- **Not-yet-ready Pods:** a Pod counts as "not yet ready" within an initial readiness delay (default 30 s), and CPU samples are handled specially for 5 minutes after a Pod starts.
- **Missing metrics:** the HPA assumes 100% of target for scale-down and 0% for scale-up. When scaling up, not-yet-ready Pods are assumed to use 0%. If the result reverses direction or falls within tolerance, the HPA does nothing (`horizontal-pod-autoscale.md:167-202`).
- **Default stabilization:** scale-down uses a 300 s window; scale-up has none (`horizontal-pod-autoscale.md:455-486`).
- The status reports the raw average, not the adjusted ratio (`horizontal-pod-autoscale.md:198-202`). A slow-starting app will therefore scale up more slowly than the raw ratio suggests. **Prereq:** the `metrics.k8s.io` API (Metrics Server) must be running (`horizontal-pod-autoscale.md:113-117`). **Config:** set `minReplicas` to at least 6 so the HPA can't scale below the PDB's assumptions.

### 7. Least-privilege networking
- **Ingress and egress isolation are independent.** A Pod becomes isolated in a direction once any policy that selects it lists that `policyType`. Policies only add allowed traffic; there is no deny rule. A connection needs both the source Pod's egress and the destination Pod's ingress to allow it (`concepts/services-networking/network-policies.md:51-81`).
- **Config:**
  - Start with a default-deny policy for ingress and egress (`network-policies.md:254-262`).
  - Allow ingress from the clients and ingress layer on the API port only.
  - Allow egress to the database's IPs and port. If the database runs in-cluster, also allow its ingress from the API Pods.
  - Allow DNS, as the docs recommend (`concepts/security/multi-tenancy.md:208-222`). kube-dns serves on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:158-171`).
- **Prereq:** the network plugin must support NetworkPolicy. Without it, policies "have no effect" (`network-policies.md:45-49`). Only TCP, UDP and SCTP behaviour is guaranteed; ICMP handling varies (`network-policies.md:264-279`).

### 8. Secrets
Base64 is not protection. By default Secrets are stored unencrypted in etcd. Anyone with API or etcd access can read them. Anyone who can create a Pod, or indirectly a Deployment, in the namespace can read any Secret there (`concepts/configuration/secret.md:35-53`).

- **Required:**
  - Turn on encryption at rest with an `EncryptionConfiguration`, and lock down the config file that holds the keys (`tasks/administer-cluster/encrypt-data.md:415-446`).
  - Use least-privilege RBAC.
  - Treat permission to create workloads as access to Secrets and service accounts (`concepts/security/rbac-good-practices.md:100-120`).
  - Remove plain Secret manifests from Git.

  The docs do not cover a specific way to manage Secrets in Git; `secret.md:48` points to external secret-store providers.

### 9. Storage reclaim policy
- **Retain vs Delete:** dynamically provisioned PVs take the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`). With `Retain`, deleting the PVC leaves the PV "Released" and the storage asset in place, and cleanup is manual. With `Delete`, both the PV and the external asset are removed (`concepts/storage/persistent-volumes.md:178-210`).
- **Existing PVs:** the docs say the PV gets its policy when it is created, and that otherwise "the PV must be edited or patched after it is created" (`persistent-volumes.md:203-210`). The docs do not state directly what changing the class does to existing PVs. Our inference is that it does not change them, so existing PVs must be patched one by one. The linked task page did not appear in this corpus.
- **StatefulSet:** deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:47-53`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) applies only to deletion or scale-down, not to replacing a Pod after a node failure (`statefulset.md:387-436`). Deleting a PVC, by contrast, can delete the data under `Delete`. A PVC still in use by a Pod is protected until that use ends (`persistent-volumes.md:123-137`). **Config:** use `Retain` for database volumes.

### 10. Prioritized checklist
1. **Secrets:** enable encryption at rest, scope RBAC, and remove Secrets from Git (Q8).
2. **Network:** confirm the CNI enforces NetworkPolicy, then apply default-deny plus allows for the API port, database and DNS. Test both directions (Q7).
3. **Resources:** set CPU and memory requests on every container, and set memory request equal to limit. Then confirm the HPA shows a utilization value (Q5).
4. **Probes:** add a startup probe sized to the measured worst-case startup, plus separate readiness and liveness probes (Q3).
5. **Termination:** add a `preStop` delay and set the grace period above the longest request plus `preStop`. Verify with load tests during deletion (Q4).
6. **Rollout and PDB:** `maxUnavailable: 0`, `maxSurge: 1`, PDB `minAvailable: 5` with `AlwaysAllow`, HPA `minReplicas ≥ 6`. Run a drain test (Q1, Q6).
7. **Topology:** zone spread with `maxSkew: 1`. Run a zone-loss drill (Q2).
8. **Storage:** `Retain` on database PVs, patch existing PVs, and set the StatefulSet retention policy explicitly (Q9).

**Limits these docs do not guarantee, which need validation:**
- (a) Capacity to survive a zone outage, and whether surge and replacement Pods can be scheduled (`topology-spread-constraints.md:605-623`).
- (b) That the application really finishes long requests within the grace period, and handles SIGTERM correctly (`pod-lifecycle.md:570-601`).
- (c) That the CNI enforces policies, including any protocols beyond TCP, UDP and SCTP (`network-policies.md:45-49, 264-279`).
- (d) Metrics Server availability and how the HPA reacts to slow startup (`horizontal-pod-autoscale.md:113-117, 167-202`).
- (e) That the database tolerates connection churn and failover. The docs say nothing about this.
- (f) Which voluntary disruption sources the provider has turned on (`disruptions.md:56-60`).