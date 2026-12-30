# Decision memo: production API design on Kubernetes v1.32

**Decision: do not approve as written.** The main blockers are:
- the rollout setting contradicts the five-replica goal
- open networking
- Secrets in Git
- unproven shutdown and storage-deletion behaviour

Paths are relative to `docs/`. **[G]** marks documented behaviour, **[C]** a configuration choice, **[P]** a prerequisite, **[N]** not established by the docs, and **[I]** my inference.

## 1. Disruption budget

- **Node failure: no.** [G] PDBs cannot prevent involuntary disruptions, though these count against the budget. The docs say a PDB "does not truly guarantee" the number. (`concepts/workloads/pods/disruptions.md:130-131`, `tasks/run-application/configure-pdb.md:148-155`)
- **Node drain: only for evictions.** [G] `kubectl drain` uses the Eviction API, which can reject and retry requests. Directly deleting Pods or Deployments bypasses PDBs. (`concepts/workloads/pods/disruptions.md:62-65`, `concepts/workloads/pods/disruptions.md:107-121`)
- **Rolling update: no.** [G] Deployments are not limited by PDBs during rollouts. (`concepts/workloads/pods/disruptions.md:133-136`) With six replicas, `maxUnavailable: 2` permits four available. [I]

[C] Use `maxUnavailable: 0, maxSurge: 1`. `maxUnavailable: 1` is the loosest setting compatible with five. Surge needs spare capacity. (`concepts/workloads/controllers/deployment.md:1189-1211`)

[C] Set `unhealthyPodEvictionPolicy: AlwaysAllow`, as recommended, so broken Pods do not block drains. (`concepts/workloads/pods/disruptions.md:138-141`) Keep HPA `minReplicas` above five: a budget equal to the replica count means drains never complete. (`tasks/run-application/configure-pdb.md:157-161`)

## 2. Zone spreading

[C] Use `topologyKey: topology.kubernetes.io/zone` and `maxSkew: 1`, with a selector matching the API Pods. [P] Nodes need that label. (`concepts/scheduling-eviction/topology-spread-constraints.md:196-215`)

- **`topologyKey`** names the node label whose values define the domains.
- **`maxSkew`**, under `DoNotSchedule`, caps the difference between the target zone and the global minimum.
- **`DoNotSchedule`** leaves violating Pods pending. **`ScheduleAnyway`** only prefers lower skew.

(`concepts/scheduling-eviction/topology-spread-constraints.md:79-126`, `concepts/scheduling-eviction/topology-spread-constraints.md:290-295`)

**Zone loss.** From 2/2/2, four replicas remain. Keeping five needs at least eight balanced replicas (3/3/2). [I]

Automatically added tolerations keep Pods bound to failed nodes for five minutes. (`concepts/scheduling-eviction/taint-and-toleration.md:273-282`) After that, if the failed zone still counts as an empty domain, `DoNotSchedule` with skew 1 blocks a third Pod in each healthy zone. [I] Node taints are ignored in skew calculations by default, so tainted nodes still count. (`concepts/scheduling-eviction/topology-spread-constraints.md:180-187`)

[C] I recommend `ScheduleAnyway` if recovery matters more than strict balance. Choose `DoNotSchedule` only after testing zone loss. Neither rebalances after scale-down. (`concepts/scheduling-eviction/topology-spread-constraints.md:607-611`)

## 3. Probes

- **Startup:** [G] all other probes are disabled until it succeeds. If it fails, the container is killed and follows its restart policy.
- **Readiness:** [G] failure removes the Pod from Service endpoints; the container keeps running.
- **Liveness:** [G] failure kills the container, subject to restart policy.

(`concepts/workloads/pods/pod-lifecycle.md:479-497`, `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:412-422`)

[C] Set startup `failureThreshold × periodSeconds` above worst-case startup; the documented example, 30 × 10, allows 300 seconds. Readiness and liveness initial delays begin only after startup succeeds. (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-340`, `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:398-402`)

Keep database checks out of liveness, or a database outage could restart every API Pod. [I]

## 4. Termination

1. The Pod is marked terminating with a deadline. The grace clock starts **before** `preStop` runs.
2. `preStop` runs. If it is still running at expiry, the kubelet requests a one-off two-second extension.
3. The runtime sends TERM to process 1 in each container.
4. When grace expires, SIGKILL goes to any remaining processes.

(`concepts/workloads/pods/pod-lifecycle.md:582-610`, `concepts/workloads/pods/pod-lifecycle.md:636-640`, `reference/kubernetes-api/workload-resources/pod-v1.md:1008`)

Endpoint handling happens in parallel. Terminating endpoints are not removed immediately, but `ready` is false so load balancers avoid them for regular traffic; `serving` shows actual readiness. (`concepts/workloads/pods/pod-lifecycle.md:612-632`)

**Thirty seconds is not a completion guarantee.** It is a deadline shared by `preStop` and draining. [C] Set grace above `preStop` time + longest permitted request + margin, and make the application drain on SIGTERM. [N] Endpoint propagation time and client behaviour are not established. Node-pressure eviction may ignore the Pod's grace period altogether. (`concepts/scheduling-eviction/node-pressure-eviction.md:32-36`)

## 5. Resources

- **CPU request:** informs scheduling and typically weights CPU time under contention. (`concepts/configuration/manage-resources-containers.md:18-23`, `concepts/configuration/manage-resources-containers.md:255-257`)
- **CPU limit:** a hard ceiling enforced by throttling, not killing.
- **Memory limit:** enforced reactively by OOM kills, so an over-limit container may not die immediately.

(`concepts/configuration/manage-resources-containers.md:43-53`)

[G] HPA utilization is a percentage of the request. If any container in a Pod lacks the CPU request, that Pod's utilization is undefined and HPA takes no action for that metric. (`tasks/run-application/horizontal-pod-autoscale.md:89-102`) If only a limit is set and no default request applies, Kubernetes copies the limit as the request. (`concepts/configuration/manage-resources-containers.md:63-67`)

[C] Set CPU requests on every container, including sidecars. Load-test any CPU limit, since throttling can affect autoscaling. (`concepts/security/security-checklist.md:142-148`)

## 6. HPA behaviour

[P] A resource metrics API is required, generally provided by metrics-server. (`tasks/run-application/horizontal-pod-autoscale.md:359-361`)

The raw formula is `ceil(currentReplicas × current/desired)`. Results differ from it because:

- **Tolerance:** ratios within 0.1 of 1.0 are skipped by default. (`tasks/run-application/horizontal-pod-autoscale.md:131-147`)
- **Missing metrics:** assumed to be 100% of target for scale-down and 0% for scale-up.
- **Not-yet-ready Pods:** set aside for CPU, then counted as 0% when scaling up. If the recalculated ratio reverses direction or falls within tolerance, nothing happens. (`tasks/run-application/horizontal-pod-autoscale.md:160-202`)
- **Stabilization:** scale-down uses the highest recommendation from the past 300 seconds by default. Scale-up has no window but is rate-limited. (`tasks/run-application/horizontal-pod-autoscale.md:213-218`, `tasks/run-application/horizontal-pod-autoscale.md:457-486`)

Slow startup therefore dampens scale-up; the default CPU initialization period is five minutes. (`tasks/run-application/horizontal-pod-autoscale.md:167-178`) [C] Remove `spec.replicas` from the manifest using the documented migration, so applies do not fight HPA. (`tasks/run-application/horizontal-pod-autoscale.md:564-592`)

## 7. Networking

[P] The network plugin must support NetworkPolicy; otherwise policies have no effect. (`concepts/services-networking/network-policies.md:47-49`)

[G] Pods are non-isolated by default. Ingress and egress isolation are independent, and applicable policies combine as a union. A connection needs permission from **both** source egress and destination ingress. Reply traffic is implicitly allowed. (`concepts/services-networking/network-policies.md:53-81`)

[C] Apply default-deny for both directions (`concepts/services-networking/network-policies.md:254-262`), then allow:

- callers → API port
- API egress → database port, **and** database ingress ← API
- API → cluster DNS on UDP and TCP 53; omitted `protocol` defaults to TCP

(`concepts/security/multi-tenancy.md:218-222`, `tasks/administer-cluster/dns-debugging-resolution.md:160-171`, `reference/kubernetes-api/policy-resources/network-policy-v1.md:207-209`)

Remove any allow-all policy, because additional policies cannot override it. (`concepts/services-networking/network-policies.md:246-252`) [N] Effects on existing connections are implementation-defined. (`concepts/services-networking/network-policies.md:466-472`)

## 8. Secrets

**Base64 is not protection.** It is reversible with a standard decode command. (`tasks/configure-pod-container/pull-image-private-registry.md:170-174`) Anyone who can read the repository can therefore recover the values. [I] Remove them from Git and its history, and rotate them. The supplied corpus lacks the linked "Good practices for Kubernetes Secrets" page, so this Git advice is my inference.

- **Encryption at rest:** [G] etcd storage is plaintext by default, and `identity` as first provider means no encryption. After enabling encryption, rewrite existing Secrets. (`tasks/administer-cluster/encrypt-data.md:55-73`, `tasks/administer-cluster/encrypt-data.md:592-608`) Local keys do not protect against host compromise; KMS keeps the key encryption key outside Kubernetes. (`tasks/administer-cluster/encrypt-data.md:314-339`) Neither protects Git copies. [I]
- **RBAC:** [C] use namespaced, minimal, non-wildcard roles. `list` and `watch` reveal contents just as `get` does. (`concepts/security/rbac-good-practices.md:27-40`, `concepts/security/rbac-good-practices.md:93-98`)
- **Pod creation:** [G] anyone who can create Pods, even indirectly through a Deployment, can read any Secret in that namespace. (`concepts/configuration/secret.md:36-40`, `concepts/security/rbac-good-practices.md:102-108`)

## 9. Storage

Dynamically provisioned PVs inherit the class's policy, which defaults to `Delete`; otherwise the PV itself must be edited or patched. (`concepts/storage/persistent-volumes.md:203-210`) So changing the class does not protect existing PVs: patch each one. [I]

- **Retain:** after PVC deletion, the PV and data remain as "released", needing manual reclamation. (`concepts/storage/persistent-volumes.md:187-199`)
- **Delete:** removes the PV and backing asset, where the plugin supports it. (`concepts/storage/persistent-volumes.md:203-205`)

**PVC deletion** triggers the reclaim policy, but is postponed while a Pod uses the claim. (`concepts/storage/persistent-volumes.md:124-137`) **StatefulSet deletion or scale-down** retains PVCs by default. Setting `whenDeleted` or `whenScaled` to `Delete` removes PVCs, after which the PV policy applies. (`concepts/workloads/controllers/statefulset.md:389-419`)

[C] Use `Retain` for database PVs, and `WaitForFirstConsumer` for zonal storage where the driver supports it. (`concepts/storage/storage-classes.md:177-197`) Retain is not a backup. [I]

## 10. Prioritized checklist

**P0: before production**
1. Rotate Secrets, remove them from Git, enable and verify encryption, and restrict RBAC and Pod creation.
2. Patch database PVs to `Retain`; test backup and restore.
3. Set `maxUnavailable: 0, maxSurge: 1`; confirm surge capacity.
4. Add all three probes, using measured startup times.
5. Set the grace period from measured request durations; implement SIGTERM draining.

**P1: before enabling autoscaling or enforcement**

6. Set CPU requests on all containers; verify metrics; set `minReplicas` to 8 if five must survive zone loss.
7. Add zone spreading.
8. Confirm CNI enforcement, then stage DNS and database allows before default-deny.

**P2: prove it in staging**

9. Under load, run a rollout, a drain, a node failure and a zone failure. Record available replicas and failed requests.
10. Test denied and allowed network paths, and HPA scale-up during slow startup.

**Not guaranteed by these documents:**
- Long requests complete within any chosen grace period.
- Surviving zones have the capacity to carry full load.
- The database tolerates failover, or the added connections as HPA scales.
- The installed CNI and CSI drivers support the required behaviour.
- Five Ready replicas are enough to meet the service's latency target.