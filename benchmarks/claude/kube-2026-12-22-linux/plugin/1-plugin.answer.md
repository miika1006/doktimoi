# Decision memo: production review of the API Deployment (Kubernetes v1.32 docs)

**Verdict:** Do not approve the design as proposed. Five parts conflict with the documentation: `maxUnavailable: 2` against `minAvailable: 5`, the fixed 30-second grace period, default-allow networking, base64 Secrets in Git, and the default `Delete` reclaim policy. The fixes below are configuration choices. They are not guarantees.

Each point is labelled **[G]** (the docs guarantee it), **[C]** (a configuration choice), **[P]** (a prerequisite) or **[N]** (the docs do not establish it). Paths are relative to `docs/`.

---

### 1. PDB `minAvailable: 5` with 6 replicas
- **Node failure:** this is an involuntary disruption (`concepts/workloads/pods/disruptions.md:23-35`). **[G]** A PDB cannot prevent it, although it does count against the budget (`disruptions.md:130-131`). Five replicas are not guaranteed.
- **Node drain:** `kubectl drain` uses the Eviction API, and that API respects PDBs. It retries rejected evictions until it succeeds or times out (`disruptions.md:107-116`). With 6 intended replicas and at least 5 required, one Pod can be evicted at a time (`disruptions.md:118-121`). **[G, but only for tools that use the Eviction API.]** If a Pod is already unhealthy, the drain can stall, because the default waits for Pods to become healthy. The docs recommend `AlwaysAllow` for the unhealthy Pod eviction policy (`disruptions.md:138-141`). Setting `minAvailable` equal to the replica count would block drains completely (`tasks/run-application/configure-pdb.md:157-161`).
- **Rolling update:** Deployments "are not limited by PDBs when doing rolling upgrades". Pods taken down by the update still count against the budget (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability can fall to 4 (`concepts/workloads/controllers/deployment.md:1191-1199`). **This conflicts with the PDB.**
- **Recommendation [C]:** use `maxUnavailable: 0` and `maxSurge: 1`. A value of 0 is allowed when maxSurge is not 0 (`deployment.md:1191-1195`). **[N] Inference, not stated in the docs:** losing a whole zone that holds 2 Pods leaves 4. The budget cannot cover a zone outage.

### 2. Spreading replicas across zones
Use `topologySpreadConstraints` with `topologyKey: topology.kubernetes.io/zone` and `maxSkew: 1` (`concepts/scheduling-eviction/topology-spread-constraints.md:50-71`).
- With `DoNotSchedule`, maxSkew is the largest allowed difference from the global minimum (`:86-91`). An unschedulable Pod "stay[s] pending" (`:292-295`). **[G]**
- With `ScheduleAnyway`, the scheduler only prefers placements that reduce skew (`:92-93`). `DoNotSchedule` is the default. The scheduler will not make an imbalance worse, but it can leave an existing one in place (`reference/kubernetes-api/workload-resources/pod-v1.md:230-233`).
- Nodes without the zone label are skipped (`topology-spread-constraints.md:292-294`).
- **Zone unavailable:** under `DoNotSchedule`, replacement Pods can stay pending if placing them would break the skew rule (`:292-295`, `pod-v1.md:233`). `ScheduleAnyway` puts them elsewhere. **[N]** The docs reviewed do not show exactly how a zone with no capacity changes the global minimum. Test this.

### 3. Probes for slow startup
- **Startup probe:** set `failureThreshold × periodSeconds` above the worst-case startup time. The example is 30 × 10 s = 300 s. If the probe never succeeds, the container is killed and its restart policy applies (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:322-347`).
- **When the other probes begin:** liveness and readiness probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:492-497`; `configure-liveness-readiness-startup-probes.md:31-35`). Their initial delays also start counting only after that (`:398-402`).
- **When traffic stops:** when the readiness probe fails, the Pod's IP is removed from the endpoints of matching Services (`pod-lifecycle.md:486-490`).
- **When a container restarts:** when the liveness probe fails, the kubelet kills the container (`pod-lifecycle.md:479-483`). The docs suggest a higher liveness `failureThreshold`, so a Pod shows as not-ready for a while before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`). Readiness and liveness do not depend on each other (`:364-367`).

### 4. Termination order
1. The Pod is marked Terminating and the grace-period clock starts.
2. `preStop` runs inside the grace period. Default grace period is 30 s; if the hook overruns, there is one 2-second extension (`pod-lifecycle.md:584-603`).
3. SIGTERM goes to PID 1 in each container, in arbitrary order (`:605-612`).
4. In parallel, the endpoint is marked terminating with `ready=false`, so load balancers stop sending it regular traffic. The `serving` condition shows whether it is actually ready (`:614-637`; `concepts/services-networking/endpoint-slices.md:104-106`).
5. When the grace period ends, SIGKILL is sent (`pod-lifecycle.md:641-645`).

Eviction honors `terminationGracePeriodSeconds` (`disruptions.md:143-145`). **30 s is not guaranteed to finish long requests.** If they take longer, raise the value (`pod-lifecycle.md:599-602`). **[N]** The longest request duration has to be measured.

### 5. Resources
- A container can use more than its request when the node has spare capacity (`concepts/configuration/manage-resources-containers.md:27-34`).
- CPU limits are enforced by throttling and are a hard ceiling (`:43-46`).
- Memory limits are enforced reactively by OOM kills, and only under memory pressure (`:48-53`).
- **[G]** If any container in the Pod has no CPU request, CPU utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **[C]** Set CPU requests on every container, including sidecars.

### 6. HPA behavior
- **Missing metrics:** these Pods are assumed to use 100% of the target on scale-down and 0% on scale-up, which dampens scaling (`horizontal-pod-autoscale.md:183-186`).
- **Not-yet-ready Pods:** the `initial-readiness-delay` (default 30 s) and `cpu-initialization-period` (default 5 min) settings decide which Pods count as not yet ready (`:167-178`).
- **Multiple metrics:** if one metric fails and the others suggest a scale-down, scaling is skipped (`:204-211`).
- **Downscale stabilization:** the window defaults to 300 s, and the HPA uses the highest recommendation within it (`:213-218`, `:461-486`).
- Results therefore differ from the raw ratio. **[P]** `metrics.k8s.io`, usually from Metrics Server, must be installed separately (`:111-116`).

### 7. Network least privilege
- **[P]** The CNI plugin must support NetworkPolicy. Otherwise policies have no effect (`concepts/services-networking/network-policies.md:47-49`).
- **Isolation:** Pods accept all traffic until a policy that lists Ingress in `policyTypes` selects them (`:67-73`).
- **Additive policies:** policies are added together and never conflict (`:75-77`).
- **Both ends:** the source's egress and the destination's ingress must both allow a connection (`:79-81`).
- **Default deny:** apply default-deny for ingress and egress (`:236-262`). Egress-only policies must list Egress explicitly (`reference/kubernetes-api/policy-resources/network-policy-v1.md:65-67`).
- **Allow rules:** permit Service → API ingress, API → database egress, and DNS egress.
- **[N]** I found no worked DNS-allow example. Verify the DNS rule.
- **[N]** When policy changes take effect is not visible through the API, and how they affect existing connections is implementation-defined (`network-policies.md:380-381`, `:466-472`).

### 8. Secrets
- **Base64 is not protection.** It is "obscured but not secret" (`concepts/configuration/secret.md:305-307`).
- By default, Secrets are stored unencrypted in etcd (`secret.md:36-38`).
- **[C]** Enable encryption at rest, preferably with KMS (`tasks/administer-cluster/encrypt-data.md:12-17`, `:355-363`), and use least-privilege RBAC (`secret.md:44-47`).
- **Pod creation matters too:** anyone who can create a Pod or Deployment in a namespace can read every Secret there (`secret.md:39-41`). Workload-creation rights also grant those service accounts' API access (`concepts/security/rbac-good-practices.md:102-108`).
- Remove plaintext Secret manifests from Git.

### 9. Storage reclaim
- Dynamically provisioned PVs take the StorageClass policy, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-133`).
- **`Delete`** removes the PV and the backing storage asset (`concepts/storage/persistent-volumes.md:203-206`).
- **`Retain`** keeps the volume in "Released" state for manual cleanup (`:187-199`).
- **Changing the class does not fix existing PVs.** The docs say that otherwise each PV "must be edited or patched after it is created" (`:207-210`). **[N]** I did not find an explicit statement about changing an existing class retroactively.
- **StatefulSets:** PVC retention (`whenDeleted`/`whenScaled`) applies only when the StatefulSet is deleted or scaled down. It needs the `StatefulSetAutoDeletePVC` feature gate (`concepts/workloads/controllers/statefulset.md:391-411`). After a node failure, the PVC is kept (`:417-421`).
- Deleting a PVC triggers the PV reclaim policy. This design uses a Deployment, so the StatefulSet rules apply only to the database if it runs as one.

### 10. Prioritized checklist
1. Install a NetworkPolicy-capable CNI. Apply default-deny plus explicit allow rules, including DNS. Test both ends of every connection.
2. Enable KMS encryption at rest. Take Secrets out of Git. Restrict get/list on Secrets and create on Pods/Deployments.
3. Patch the database PVs to `Retain`, and set the StorageClass `reclaimPolicy: Retain`.
4. Change the Deployment to `maxUnavailable: 0`, `maxSurge: 1`. Keep the PDB and set `unhealthyPodEvictionPolicy: AlwaysAllow`.
5. Add a zone spread constraint with `maxSkew: 1`. Choose `DoNotSchedule` or `ScheduleAnyway` after a zone-failure drill.
6. Add startup, readiness and liveness probes, with the startup budget above the measured worst case.
7. Set CPU requests on all containers and confirm Metrics Server is running.
8. Add a preStop delay and set the grace period above the longest request plus the preStop time.

**Limits these documents do not guarantee (validate them in the app or cluster):**
- Worst-case startup time and longest request duration.
- That surge capacity exists in every zone.
- That DNS works under the network policies.
- When the CNI enforces policy changes, and how they affect existing connections.
- That 5 replicas can survive a zone outage.
- That the database tolerates client reconnects during SIGTERM or SIGKILL.