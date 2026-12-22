**Decision memo: production review of the API Deployment (Kubernetes v1.32 docs only)**

**Recommendation:** Do not approve the design as proposed. Five parts need to change first: the rollout settings against the PDB, the network policy, how Secrets are handled, the termination budget and the storage reclaim policy. All paths below are relative to `docs/`. Each answer is labelled **[G]** for a documented guarantee, **[C]** for a configuration choice, **[P]** for a prerequisite, or **[N]** for something the docs do not establish.

---

**1. PDB minAvailable: 5**

- **Node failure:** **[G]** Hardware failure, a VM disappearing and node partition are *involuntary* disruptions (`concepts/workloads/pods/disruptions.md:21-38`). A PDB cannot prevent these, but they do count against the budget (`concepts/workloads/pods/disruptions.md:92-131`, last lines). With two replicas per zone, losing one node or zone can leave 4 or fewer replicas.
- **Node drain:** **[G]** A drain is voluntary. `kubectl drain` uses the Eviction API, which can reject a request and then retry it (`disruptions.md:92-131`). An eviction is allowed only if at least `minAvailable` Pods stay available afterwards (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:72`). With 6 replicas and minAvailable 5, only one Pod can be evicted at a time.
  - If a replica is already unready, the drain stalls. The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy for this case (`disruptions.md:138-141`).
  - If you set minAvailable equal to the replica count, the drain never completes (`tasks/run-application/configure-pdb.md:157-164`).
  - **[P]** All of this holds only if tools call the Eviction API rather than deleting Pods directly (`disruptions.md:107-109`).
- **Rolling update:** **[G]** Workload resources such as Deployments "are not limited by PDBs when doing rolling upgrades", although Pods made unavailable by the update still count against the budget (`disruptions.md:133-136`). With `maxUnavailable: 2`, the old ReplicaSet can drop straight to 4 available Pods (`concepts/workloads/controllers/deployment.md:1191-1199`). That breaks the intent of minAvailable 5.
- **[C] Recommended:** `maxUnavailable: 0` with `maxSurge: 1`. maxUnavailable may be 0 only when maxSurge is not 0 (`deployment.md:1191-1194`).
  - **[N]** Surge Pods need spare capacity in each zone. The docs do not guarantee that capacity exists.

**2. Spreading replicas across zones**

- **[C]** Use `topologySpreadConstraints` with `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1` and a `labelSelector` that matches the Deployment (`concepts/scheduling-eviction/topology-spread-constraints.md:53-71`).
- **How the fields work:**
  - `topologyKey` groups nodes that share a label value into one domain (`topology-spread-constraints.md:109-125`).
  - With `DoNotSchedule` (the default), `maxSkew` is the largest allowed difference from the global minimum. Pods that would break it are not scheduled (`topology-spread-constraints.md:76-93`, `109-125`).
  - `ScheduleAnyway` only prefers placements that reduce skew. That preference is weighed together with other scoring factors (`topology-spread-constraints.md:350-354`).
- **When a zone is unavailable:**
  - A hard constraint that cannot be met leaves Pods `Pending` (`topology-spread-constraints.md:413-425`).
  - The spread is not guaranteed once Pods are removed, and Pods are not rebalanced automatically.
  - Domains are discovered only from existing nodes, so a zone scaled to zero nodes is not considered (`topology-spread-constraints.md:607-623`).
  - `minDomains` only works with `DoNotSchedule` (`topology-spread-constraints.md:76-108`).
- **Decision:** Prefer `ScheduleAnyway` for zones, so replacement Pods can still run during a zone outage. Monitor skew, and add a rebalancing step afterwards.

**3. Probes for slow startup**

- **[G] Startup probe:** While a startup probe is defined, all other probes are disabled until it succeeds. If it fails, the kubelet kills the container and the restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:476-500`).
- **[G] Liveness probe:** If it fails, the container is killed and restarted under the restart policy (same lines).
- **[G] Readiness probe:** If it fails, the Pod's IP is removed from the Service endpoints, so it stops receiving traffic. Readiness counts as `Failure` before the initial delay (`pod-lifecycle.md:485-490`).
- **[G] When the other probes begin:** Liveness and readiness delays start only after the startup probe succeeds (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:398-402`).
- **[C] Settings:**
  - Point the startup probe at the same endpoint as liveness.
  - Give it a `failureThreshold × periodSeconds` longer than the worst-case startup time, for example 30×10s (`configure-liveness-readiness-startup-probes.md:322-340`; `pod-lifecycle.md:544-557`).
  - Give liveness a higher failureThreshold than readiness, so a Pod is taken out of traffic before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).

**4. Termination**

- **[G] Order of events:**
  1. The Pod is marked terminating.
  2. The `preStop` hook runs inside the grace period, which defaults to 30s. If the hook is still running when the period expires, there is a one-off 2s extension.
  3. SIGTERM is sent to PID 1, in an arbitrary order across containers.
  4. At the same time, the control plane marks the endpoints as terminating: `ready=false`, while the `serving` condition can still be read.
  5. When the grace period expires, any remaining processes get SIGKILL.

  Sources: `pod-lifecycle.md:585-640`; `concepts/services-networking/endpoint-slices.md:102-117`.
- **[G]** Evictions honor `terminationGracePeriodSeconds` (`disruptions.md:143-145`).
- **[N]** 30 seconds is **not** guaranteed to finish long requests. The preStop hook and the drain share that same clock. The docs say to increase the grace period if preStop needs longer (`pod-lifecycle.md:597-600`).
- **[C]** Set the grace period to at least preStop delay + the longest request + a margin, then measure it.

**5. Resources**

- **[G] CPU limits** are enforced by throttling. **Memory limits** are enforced reactively by OOM kills, only under memory pressure, so a container can run over its memory limit for a while before being killed (`concepts/configuration/manage-resources-containers.md:40-61`).
- **[G]** If any container in the Pod has no CPU request, CPU utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`).
- **[C]** Set CPU requests on **every** container, including sidecars, and set memory limits. Be careful with tight CPU limits: throttling can slow startup and long requests (inference).

**6. HPA behaviour**

- **[G] Base formula:** desired = ceil(current × metric/target). No scaling happens if the ratio is within the 0.1 tolerance (`horizontal-pod-autoscale.md:135-147`).
- **[G] Missing metrics:** these Pods are assumed to use 100% of the target when scaling down and 0% when scaling up.
- **[G] Not-yet-ready Pods:** these are assumed to use 0% during a scale-up.
- **[G]** If those assumptions reverse the scaling direction or bring the ratio within tolerance, nothing happens (`horizontal-pod-autoscale.md:179-198`). The status still reports the raw, unadjusted average (`horizontal-pod-autoscale.md:199-202`).
- **[G] Readiness windows:** a Pod counts as "not yet ready" within a 30s initial-readiness delay, and CPU samples are set aside during a 5-minute CPU initialization period (`horizontal-pod-autoscale.md:167-178`).
- **[G] Defaults:** scale-down has a 300s stabilization window and may remove up to 100% of replicas per 15s. Scale-up has no window and adds up to max(4 Pods, 100%) per 15s (`horizontal-pod-autoscale.md:457-486`).
- **[C]** Set HPA `minReplicas ≥ 6`, so autoscaling cannot undercut the PDB and zone layout.

**7. Network policy (least privilege)**

- **[G] Isolation:** Pods are non-isolated by default. A Pod becomes isolated for ingress or egress once any policy that selects it lists that direction in `policyTypes`. Allow rules from multiple policies add together, and reply traffic is allowed implicitly. Traffic from the Pod's own node is always allowed into an ingress-isolated Pod (`concepts/services-networking/network-policies.md:53-73`).
- **[G] Both ends:** a connection works only if the source's egress **and** the destination's ingress both allow it (`network-policies.md:79-81`).
- **[C] Policies to add:**
  - Default-deny for both directions.
  - Allow DNS egress (`concepts/security/multi-tenancy.md:210-234`).
  - Allow API ingress only from the ingress/client namespaces, using specific selectors rather than an empty `{}` namespaceSelector.
  - Allow API egress to the database port, plus database ingress from the API.
- **[P]** The CNI plugin must support NetworkPolicy. Otherwise policies are silently ignored (`multi-tenancy.md:230-233`).

**8. Secrets**

- **[G]** Base64 encoding is not protection. Secrets are stored unencrypted in etcd by default, and anyone with API or etcd access can read them (`concepts/configuration/secret.md:19-53`). Committing them to Git exposes them further (inference).
- **[C]** The minimum steps the docs list:
  - Enable encryption at rest (`secret.md:44`). New writes are encrypted only after the configuration is applied and the API server restarts, and the result can be checked with etcdctl (`tasks/administer-cluster/kms-provider.md:341-344`).
  - Lock down the encryption config file, because it holds key material (`tasks/administer-cluster/encrypt-data.md:417-422`).
  - Use least-privilege RBAC, restrict which containers get a Secret, and consider external secret stores.
- **[G]** Permission to create Pods or Deployments lets a user read any Secret in that namespace. It also grants the API access of any ServiceAccount there (`secret.md:36-40`; `concepts/security/rbac-good-practices.md:102-120`).

**9. Storage reclaim policy**

- **[G]** Dynamically provisioned PVs take the StorageClass reclaim policy, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`).
- **[G] Existing PVs:** they must be edited or patched individually (`concepts/storage/persistent-volumes.md:203-210`).
  - **[N]** The docs reviewed do not say outright that editing a StorageClass leaves existing PVs unchanged. That is inferred from "inherit at creation".
- **[G] Delete:** removes the PV and the external storage asset (`persistent-volumes.md:203-210`).
- **[G] Retain:** keeps a "Released" PV after its PVC is deleted. Reclaiming it is a manual job (`persistent-volumes.md:187-199`).
- **[G] StatefulSets:** deleting or scaling a StatefulSet does not delete its volumes by default (`tutorials/stateful-application/cassandra.md:241-242`).
  - `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default Retain) applies only to deletion or scale-down, not to replacing a Pod after node failure.
  - It needs the `StatefulSetAutoDeletePVC` feature gate (`concepts/workloads/controllers/statefulset.md:391-424`).
  - Deleting a PVC then triggers the PV's reclaim policy.
- **[C]** Use `Retain` for the database data.

**10. Prioritized rollout and validation checklist**

1. Encrypt Secrets at rest, remove them from Git, apply RBAC that limits Pod creation, and enforce Pod Security admission (Q8).
2. Check that the CNI enforces NetworkPolicy, then apply default-deny plus allows for DNS, clients and the database (Q7).
3. Set `maxUnavailable: 0` and `maxSurge: 1`, and keep minAvailable 5 with the `AlwaysAllow` unhealthy-Pod eviction policy (Q1).
4. Add zone spread constraints and HPA `minReplicas ≥ 6` (Q2, Q6).
5. Add startup, readiness and liveness probes, a preStop hook and a measured grace period (Q3, Q4).
6. Set CPU requests on all containers and memory limits, then confirm the HPA reports utilization (Q5, Q6).
7. Patch existing PVs to `Retain` and set `Retain` on the StorageClass (Q9).
8. Rehearse a drain, a rollout, killing one zone and killing a Pod, while measuring availability and dropped requests.

**What still needs application or cluster validation, because these docs do not guarantee it:**

- **(a)** Whether the longest real request finishes within the grace period, and whether clients and load balancers respect terminating endpoints.
- **(b)** Whether there is spare per-zone capacity for surge and failover. A node autoscaler that understands topology is a prerequisite (`topology-spread-constraints.md:614-623`).
- **(c)** Whether 4 replicas can carry peak load during a zone outage.
- **(d)** Whether the CNI actually enforces the policies.
- **(e)** Whether the database tolerates connection churn and failover. The docs cover none of this.
- **(f)** Whether the storage driver supports `Delete` or `Retain` as expected, and whether backups exist.