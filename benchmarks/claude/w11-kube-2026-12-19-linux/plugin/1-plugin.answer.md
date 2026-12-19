# Decision memo: production readiness of the six-replica API design (Kubernetes v1.32 docs)

**Recommendation:** Do not approve the design as proposed. Four parts conflict with the documentation: the PDB (`minAvailable: 5`) combined with `maxUnavailable: 2`, the default-allow network, base64 Secrets in Git, and relying on the default reclaim policy for dynamically provisioned volumes. Other parts are fine but depend on configuration or prerequisites the team must check. In this memo, **Guarantee** means the docs promise the behaviour, **Config** means it is a choice the team makes, **Prereq** means something must be in place first, and **Not established** means the docs don't settle it.

---

### 1. PDB `minAvailable: 5`
- **Node failure:** not protected. "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:94-131`; examples of involuntary disruptions are at `:26-34`).
- **Node drain:** protected (Guarantee), but only through the Eviction API. A PDB "limits the number of Pods … down simultaneously from voluntary disruptions", and `kubectl drain` retries evictions that are rejected (`disruptions.md:94-131`). With six replicas and `minAvailable: 5`, only one eviction is allowed at a time. If one Pod is already unhealthy, the drain stalls. A budget that allows zero evictions means "the drain never completes" (`tasks/run-application/configure-pdb.md:157-161`). The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy for this case (`disruptions.md:133-145`).
- **Rolling update:** not protected. Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-145`). With `maxUnavailable: 2`, the Deployment can drop to 4 available Pods, below the PDB's 5 (`concepts/workloads/controllers/deployment.md:1189-1201`).
- **Recommendation (Config):** set `maxUnavailable: 0` and `maxSurge: 1` (or 2). `maxUnavailable` can't be 0 if `maxSurge` is 0 (`deployment.md:1189-1209`). This keeps 6 Pods available during rollouts. Keep `minAvailable: 5` for drains, or use 4 if drains need to move faster.

### 2. Zone spread
- **`topologyKey`:** a node-label key. Nodes with the same value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:116-121`). Use the zone label. Nodes without that label are skipped (`:290-295`).
- **`maxSkew`:** with `DoNotSchedule`, this is the maximum difference from the global minimum. With `ScheduleAnyway`, it is only a preference (`:78-93`).
- **`DoNotSchedule` vs `ScheduleAnyway`:** `DoNotSchedule` is the default and leaves the Pod pending if the constraint can't be met (`:123-125`, `:290-295`). `ScheduleAnyway` always lets the Pod schedule, weighted alongside other scoring factors (`:350-354`).
- **Recommendation (Config):** `maxSkew: 1`, zone key, `DoNotSchedule`, and `minDomains: 3`. When fewer eligible domains exist than `minDomains`, the global minimum is treated as 0 (`:95-114`).
- **If a zone is unavailable:** the docs don't establish that Pods rebalance afterwards. Spread is not maintained when Pods are removed. Domains are only known from nodes that currently exist, so a zone scaled to zero nodes isn't counted (`:607-623`). Under `DoNotSchedule`, replacement Pods can stay pending. *(Inference: a lost zone takes 2 of the 6 Pods, leaving 4, which is below the PDB's 5.)*

### 3. Probes for slow startup
- **Startup probe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time. In the docs' example, 30 × 10 gives 300 s. If the probe never succeeds, the container is killed and its `restartPolicy` applies (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **When the other probes begin:** all other probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:476-500`).
- **When traffic stops:** a failed readiness probe removes the Pod's IP from Service endpoints. Readiness starts as `Failure` until the initial delay passes (`pod-lifecycle.md:476-500`).
- **When a container restarts:** a failed liveness probe kills the container (same lines).
- Readiness and liveness don't depend on each other (`configure-liveness-readiness-startup-probes.md:364-368`).
- **Config:** use a cheap liveness check and a readiness check that reflects whether the API can actually serve, for example whether the database is reachable. *(Inference: tying liveness to the database would restart every replica during a database outage.)*

### 4. Termination
- **Order:** the Pod is marked Terminating. The preStop hook runs, then TERM goes to PID 1. When the grace period ends, remaining processes get `SIGKILL` (`pod-lifecycle.md:575-640`).
- **Grace-period clock:** it starts before preStop. The container terminates within the grace period whatever the hook does (`reference/kubernetes-api/workload-resources/pod-v1.md:1701`). If preStop is still running when the period ends, there is only a one-off 2 s extension (`pod-lifecycle.md:575-640`).
- **Endpoints:** removal from the Service happens at the same time as shutdown starts. Terminating endpoints have `ready=false` but may report `serving` (`pod-lifecycle.md:575-640`; `concepts/services-networking/endpoint-slices.md:102-117`).
- **Is 30 s enough?** No guarantee. 30 s is just the default (`pod-lifecycle.md:591-594`). The team must measure the longest request plus preStop time and set `terminationGracePeriodSeconds` to cover it (Config). Evictions during drains honour this setting too (`disruptions.md:133-145`).

### 5. Resources
- **CPU limits:** enforced by throttling, a hard limit (`concepts/configuration/manage-resources-containers.md:32-61`).
- **Memory limits:** enforced by OOM kills, reactively and only under memory pressure (same lines).
- **Requests:** a container can use more than its request (`:32-34`).
- **Effect on HPA:** if any container lacks a CPU request, the Pod's CPU utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-105`).
- **Config:** set CPU requests on every container, including sidecars. Set memory limits. Validate CPU limits under load, because throttling stretches request latency.

### 6. HPA behaviour
- **Not-yet-ready Pods and Pods without metrics:** both are set aside, and Pods with a deletion timestamp are ignored (`horizontal-pod-autoscale.md:131-165`).
- **Missing metrics:** these Pods are assumed to use 100% of the target on scale-down and 0% on scale-up. Not-yet-ready Pods are assumed to use 0% when scaling up (`:183-191`).
- **Why scaling differs from the raw ratio:**
  - a 0.1 tolerance band means no action when the ratio is close to 1 (`:131-165`);
  - with several metrics the controller takes the highest result, and skips scale-down if any metric fails (`:204-218`);
  - the default 300 s downscale stabilization window uses the highest recommendation in that window;
  - scale-up policies allow at most 4 Pods or 100% per 15 s (`:457-486`; `:204-218`).
- **Implication:** slow startup combined with the startup-phase handling above dampens scale-up. Set `minReplicas` to 6 or more so autoscaling never drops below what the PDB needs.

### 7. Least-privilege networking
- **Ingress and egress isolation:** a Pod becomes isolated for a direction once some policy selecting it lists that type. Allow lists then combine additively (`concepts/services-networking/network-policies.md:59-65`).
- **Both ends:** a connection needs the source Pod's egress *and* the destination Pod's ingress to allow it (`:79-81`).
- **Starting point:** the docs provide default-deny policies to start from (`:236-242`). Adding a later "allow all" policy cancels the isolation (`:246-252`).
- **Rules (Config):**
  - ingress only from the ingress layer or clients;
  - egress to the database port, as in the `role=db` example (`:120-140`);
  - egress to DNS: the `kube-dns` Service on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:160-181`). *(Inference: default-deny egress breaks name resolution without this rule.)*
- **Prereq:** policies only work with a network plugin that supports them. Otherwise they "have no effect" (`network-policies.md:47-49`). `ipBlock` behaviour under NAT depends on the plugin (`:190-203`).

### 8. Secrets
- **base64 is not protection:** it is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Committing it to Git exposes the values.
- **Default storage:** Secrets are stored unencrypted in etcd. Anyone with API or etcd access can read them. Anyone who can create a Pod (or a Deployment) in a namespace can read every Secret in it (`secret.md:19-53`).
- **Required steps:** encryption at rest, least-privilege RBAC, restricting Secret access to specific containers, and considering an external Secret store (`secret.md:19-53`). Encryption at rest is optional and has to be enabled (Prereq) (`tasks/administer-cluster/securing-a-cluster.md:253-265`). Existing Secrets can be re-encrypted with storage version migration (`tasks/manage-kubernetes-objects/storage-version-migration.md:89-90`).

### 9. Storage reclaim policy
- **New PVs:** dynamically provisioned PVs inherit the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`; `reference/kubernetes-api/config-and-storage-resources/storage-class-v1.md:83-99`).
- **Existing PVs:** the docs say that if the class doesn't match expectations, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). *(Inference: changing the StorageClass doesn't change existing PVs. Each PV needs patching.)*
- **Delete:** removes the PV and the backing storage asset (`persistent-volumes.md:203-210`).
- **Retain:** when the PVC is deleted, the PV becomes "Released" and isn't reused automatically. Cleanup is manual (`:187-199`).
- **PVC deletion vs StatefulSet deletion or scaling:** deleting a PVC triggers the reclaim policy. Deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`) can change that; it needs the `StatefulSetAutoDeletePVC` feature gate (`statefulset.md:391-402`). The policy doesn't apply when a Pod is replaced after a node failure (`:413-421`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-157`).
- **Recommendation:** use `Retain` for database volumes.

### 10. Prioritized rollout and validation checklist
1. **Secrets:** remove them from Git and rotate them. Enable and verify encryption at rest. Restrict RBAC on `secrets` and on Pod/workload creation (Q8).
2. **Storage:** set `Retain` on the database StorageClass and patch existing PVs. Confirm the StatefulSet retention policy (Q9).
3. **Rollout strategy:** `maxUnavailable: 0`, `maxSurge: 1`. Set the PDB with `AlwaysAllow`. Test a drain under load (Q1).
4. **Probes:** a startup probe sized to the measured worst-case startup. Separate readiness and liveness checks (Q3).
5. **Termination:** add preStop and set the grace period to at least the longest request plus drain time. Verify that no requests fail during a rollout (Q4).
6. **Resources and HPA:** requests on all containers, `minReplicas ≥ 6`, and an observed scaling test (Q5–6).
7. **Topology spread:** zone key, `minDomains: 3`. Simulate losing a zone (Q2).
8. **Network policies:** default-deny, then explicit allows including DNS. Confirm the CNI enforces policies (Q7).

**Limits these docs don't guarantee, which still need application or cluster validation:**
- the real worst-case startup time and longest request duration, which determine the probe thresholds and the grace period;
- that the CNI enforces NetworkPolicy, and how `ipBlock` behaves with NAT;
- capacity to reschedule Pods during a zone outage, and node-autoscaler awareness of topology;
- metrics-server availability and the effect of CPU throttling on latency;
- that the database tolerates connection churn and failover.

The docs also don't establish that 5 replicas stay available during involuntary or zone-level failures.