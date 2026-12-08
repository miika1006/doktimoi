Sources read; writing the memo now.

# Decision memo: Kubernetes v1.32 production review of the six-replica API Deployment

**Verdict:** The design should not ship as proposed. The PDB conflicts with `maxUnavailable: 2` in the rollout settings. A 30-second grace period is not shown to be enough for long requests. Secrets kept as base64 in Git are not protected. Networking allows all traffic by default. Each answer below separates **Guarantee** (stated by the docs), **Config** (a choice the team makes), **Prereq** (something the cluster must provide) and **Unverified** (not established by the docs). All paths are relative to `docs/`.

---

### 1. Does `minAvailable: 5` hold during failures, drains and rollouts?

- **Node failure: no.** Hardware failure, a VM that disappears and a network partition are *involuntary* disruptions (`concepts/workloads/pods/disruptions.md:21-34`). A PDB cannot prevent these, though they do count against the budget (`disruptions.md:129-131`). If a zone holding two Pods is lost, the app drops to 4 available Pods.
- **Node drain: yes, as a guarantee.** This applies only to tools that call the Eviction API. `kubectl drain` retries rejected evictions (`disruptions.md:107-117`). With 6 replicas and a minimum of 5, only one Pod can be evicted at a time (`disruptions.md:119-122`). Deleting Pods or Deployments directly bypasses PDBs (`disruptions.md:61-65`). If the budget allows zero evictions, the drain never completes (`tasks/run-application/configure-pdb.md:157-161`). The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:138-141`).
- **Rolling update: no.** A Deployment "is not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability can fall to 4 of 6 (`concepts/workloads/controllers/deployment.md:1189-1199`).
- **Recommendation (Config):** set `maxUnavailable: 0` and `maxSurge: 1`. `maxUnavailable` may be 0 only when `maxSurge` is not 0 (`deployment.md:1189-1212`). This needs spare cluster capacity for one extra Pod. Also set `minReadySeconds` and `progressDeadlineSeconds`. A stalled rollout is only reported as a status condition; Kubernetes does not roll it back automatically (`deployment.md:916-965, 1312-1321`).

### 2. How should replicas be spread across zones?

- **Config:** use `topologyKey: topology.kubernetes.io/zone` and `maxSkew: 1`, which gives 2/2/2 across three zones. Each value of the label is one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`).
- **`DoNotSchedule`** limits the difference from the global minimum to `maxSkew`. The scheduler will not make an imbalance *worse*, but it will not fix one either (`topology-spread-constraints.md:76-93`; `reference/kubernetes-api/workload-resources/pod-v1.md:227-233`).
- **`ScheduleAnyway`** only prefers less-loaded zones, and that preference is weighed together with other scoring (`topology-spread-constraints.md:350-354`).
- **When a zone is unavailable:** with `DoNotSchedule`, replacement Pods may stay Pending. Use `ScheduleAnyway` if keeping capacity matters more than balance (this is inference). By default, node taints are ignored when calculating skew (`topology-spread-constraints.md:167-194`).
- **Unverified:** the docs do not guarantee that the constraint stays satisfied after Pods are removed. The scheduler also knows only zones that currently have nodes (`topology-spread-constraints.md:605-623`). Constraints combine with logical AND (`topology-spread-constraints.md:192-194`).

### 3. Which probes fit slow startup?

- **Guarantee:** while a startup probe is defined, all other probes are disabled until it succeeds. If the startup probe fails, the container is killed. If the liveness probe fails, the container is restarted under the restart policy. If the readiness probe fails, the Pod is removed from Service endpoints, which stops traffic without restarting the container (`concepts/workloads/pods/pod-lifecycle.md:474-500`).
- **Config:** a startup probe with `failureThreshold × periodSeconds` covering the worst-case startup time (for example 30 × 10 s = 300 s). Then a fast liveness probe. Then a separate readiness probe that gates traffic (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **Unverified:** the actual worst-case startup time must be measured.

### 4. What is the termination order, and is 30 seconds enough?

1. The grace-period clock starts **before** `preStop` runs (`pod-v1.md:1688-1700`).
2. `preStop` runs (`pod-lifecycle.md:591-595`).
3. SIGTERM is sent to PID 1, or the image's STOPSIGNAL. The order across containers is arbitrary (`pod-lifecycle.md:572, 603-610`).
4. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:573-576, 636-639`).

If `preStop` overruns, the kubelet grants a one-off 2-second extension; otherwise the team must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:597-601`).

**Endpoints:** at the same time, the endpoint is marked terminating with `ready=false`, while `serving` shows the Pod's actual readiness (`pod-lifecycle.md:612-631`; `concepts/services-networking/endpoint-slices.md:91-117`).

**Is 30 seconds guaranteed? No.** It is only the default (`pod-lifecycle.md:595`). Measure the longest request duration plus the drain time, and size the grace period to cover it. Evictions honor this setting (`disruptions.md:143-145`).

### 5. How do CPU and memory settings interact with HPA?

- **Guarantee:** a CPU limit is enforced by throttling. A memory limit is enforced reactively by an OOM kill. If a limit is set without a request, the request defaults to the limit (`concepts/configuration/manage-resources-containers.md:27-67`).
- CPU limits can have unintended effects on autoscaling. Setting the memory limit above the request exposes the node to OOM (`concepts/security/security-checklist.md:142-152`).
- **HPA:** utilization is calculated as a percentage of the request. If any container lacks a CPU request, utilization is undefined and **HPA takes no action** on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-103`).
- **Config:** set CPU requests on every container, including sidecars.

### 6. How does HPA handle missing metrics and Pods that are not yet ready?

- **Missing metrics:** when scaling down, those Pods are assumed to use 100% of the target. When scaling up, they are assumed to use 0%. **Not-yet-ready Pods** are assumed to use 0% during a scale-up (`horizontal-pod-autoscale.md:167-202`).
- **Readiness timing:** the initial readiness delay defaults to 30 s and the CPU initialization period to 5 minutes (same lines).
- **Why scaling differs from the raw ratio:** if the recalculated ratio reverses direction or falls within the tolerance, the HPA does nothing. The status still reports the raw average.
- **Downscale:** the stabilization window is 300 s. Scale-up has no window and is limited to 4 Pods or 100% per 15 s (`horizontal-pod-autoscale.md:455-486`).
- **Prereq:** the `metrics.k8s.io` API, usually Metrics Server (`horizontal-pod-autoscale.md:112-117`).
- Slow startup makes the readiness settings matter (inference).

### 7. How should default-allow networking become least privilege?

- **Prereq:** a CNI plugin that supports NetworkPolicy. Without one, policies have no effect (`concepts/services-networking/network-policies.md:45-49`; `concepts/security/multi-tenancy.md:231-234`).
- **Guarantee:** ingress and egress isolation are independent. A Pod becomes isolated in a direction when any policy that selects it lists that direction. Allowed traffic is the union of all applicable policies. A connection needs **both** egress from the source and ingress at the destination. Reply traffic is allowed implicitly (`network-policies.md:51-81`).
- **Config:**
  - Default-deny for ingress and for egress (`network-policies.md:234-242`).
  - Allow ingress to the API only from the ingress or load-balancer sources.
  - Allow egress only to the database port, and allow the database's ingress from the API.
  - Allow DNS. The docs recommend a default deny plus a rule that lets Pods query DNS (`multi-tenancy.md:208-222`). DNS is served on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:158-170`).
- **Unverified:** the CNI in use and its specific behavior.

### 8. Is base64 enough to protect Secrets?

**No.** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. Anyone who can create a Pod in the namespace, including indirectly by creating a Deployment, can read any Secret in that namespace (`concepts/configuration/secret.md:35-42`).

**Required:**
- Enable encryption at rest.
- Grant least-privilege RBAC for Secrets.
- Restrict Secret access to specific containers.
- Consider an external Secret store (`secret.md:44-50`).

Reading Secrets can lead to privilege escalation through ServiceAccount credentials (`reference/access-authn-authz/rbac.md:680-683`). Remove plaintext-equivalent Secrets from Git.

**Unverified:** what Git or CI tooling should replace them. The docs do not cover this.

### 9. What happens to existing PVs when the StorageClass reclaim policy changes?

- **Guarantee:** a dynamically provisioned PV takes the class's `reclaimPolicy` (default `Delete`) when it is created. To change an existing PV, edit or patch the PV itself (`concepts/storage/storage-classes.md:126-135`; `concepts/storage/persistent-volumes.md:201-210`).
- **Inference:** changing the class therefore does not rewrite existing PVs.
- **Retain vs Delete:**
  - **Retain:** after the PVC is deleted, the PV is Released and its data stays. Cleanup is manual (`persistent-volumes.md:185-199`).
  - **Delete:** deletes both the PV and the external storage asset (`persistent-volumes.md:201-206`).
- **PVC deletion vs StatefulSet deletion or scaling:** for a StatefulSet, the default `Retain` policy keeps PVCs when the StatefulSet is deleted or scaled. `whenDeleted` and `whenScaled` can be set to delete them. These policies apply only to deletion and scale-down, not to replacing a Pod after a node failure (`concepts/workloads/controllers/statefulset.md:387-420`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:132`).
- **Config:** use `Retain` for the database's PVs.

### 10. Prioritized rollout and validation checklist

1. **Secrets:** remove them from Git, enable encryption at rest, and scope RBAC, including who can create Pods (Q8).
2. **Rollout:** set `maxUnavailable: 0`, `maxSurge: 1`, `minReadySeconds` and `progressDeadlineSeconds`, and confirm there is surge capacity (Q1).
3. **PDB:** keep `minAvailable: 5` with `AlwaysAllow`, and test a node drain (Q1).
4. **Probes:** startup, readiness and liveness probes sized from the measured startup time (Q3).
5. **Termination:** a grace period of at least the longest request plus `preStop`, and a test that drains under load (Q4).
6. **Resources:** CPU requests on every container, and decide on CPU limits deliberately; then test that the HPA scales (Q5–6).
7. **Zone spread** with `maxSkew: 1`, and a zone-loss drill (Q2).
8. **NetworkPolicies** after confirming CNI support; test DNS and database paths in both directions (Q7).
9. **Storage:** `Retain` on the database PVs, and patch the existing PVs (Q9).

**Limits that still need validation (the docs do not establish these):**
- Whether 30 s, or any grace period, covers real request durations (`pod-lifecycle.md:595-601`).
- The worst-case startup time used to size the probes (`configure-liveness-readiness-startup-probes.md:311-318`).
- Whether the cluster's CNI actually enforces NetworkPolicy (`network-policies.md:45-49`).
- Whether the cluster has spare capacity in each zone after a zone loss, and whether its node autoscaler is aware of zones (`topology-spread-constraints.md:613-623`).
- The database's tolerance to failover and reconnects; these documents do not cover it.