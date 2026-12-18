**Decision memo: production review of the six-replica API Deployment (Kubernetes v1.32 docs only)**

**Recommendation:** Do not approve the design as proposed. Three parts conflict with what the docs say: `maxUnavailable: 2` works against the PDB's goal of five available replicas, default-allow networking leaves every Pod unrestricted, and base64 Secrets stored in Git are not protected. The PDB, the probes, the 30-second grace period and the storage settings are all things the team configures. None of them is a guarantee.

Labels used below: **G** = documented guarantee or behaviour, **C** = configuration choice, **P** = prerequisite, **U** = not established by these docs.

---

**1. Does the PDB keep five replicas available?**
- **Node failure: no (G).** A PDB "can only protect against voluntary evictions" (`tasks/run-application/configure-pdb.md:148-156`). Hardware failure and a node disappearing are involuntary disruptions (`concepts/workloads/pods/disruptions.md:23-36`). These "cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:130-131`). Losing a zone (two Pods) drops you to four.
- **Node drain: yes, for one Pod at a time (G, with a prerequisite).** `kubectl drain` goes through the Eviction API and retries rejected evictions (`disruptions.md:108-116`). With 6 replicas and minAvailable 5, one eviction is allowed at a time (`disruptions.md:118-121`). **P:** this only holds if the tool uses the Eviction API. Deleting Pods or Deployments directly bypasses PDBs (`disruptions.md:61-64`). Consider the `AlwaysAllow` unhealthy-Pod eviction policy so a drain can still evict Pods that are misbehaving (`disruptions.md:138-141`).
- **Rolling update: no (G).** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability can fall to `replicas - maxUnavailable` = 4 (`concepts/workloads/controllers/deployment.md:327-332`).
- **Recommended rollout (C):** `maxUnavailable: 0` (or at most 1) with `maxSurge: 1–2` (`deployment.md:1185-1187`). Also consider expressing the PDB as `maxUnavailable: 1`, which the docs recommend because it follows replica changes (`configure-pdb.md:172-176`). This matters because the HPA will change the replica count.

**2. Spreading across zones**
- **topologyKey:** a node-label key, such as `topology.kubernetes.io/zone`. Each label value is one domain. Nodes without the label are skipped (`concepts/scheduling-eviction/topology-spread-constraints.md:113-118, 292-295`; `reference/kubernetes-api/workload-resources/pod-v1.md:226`).
- **maxSkew:** required and greater than 0. With `DoNotSchedule`, it is the maximum allowed difference from the global minimum. With `ScheduleAnyway`, it is only a preference for domains that reduce skew (`topology-spread-constraints.md:78-93`).
- **DoNotSchedule** is the default. It leaves the Pod Pending if the constraint can't be met. **ScheduleAnyway** keeps the Pod schedulable, and the preference is weighed together with other scheduling priorities (`topology-spread-constraints.md:120-126, 292-295, 350-354`). `minDomains` only works with `DoNotSchedule` (`topology-spread-constraints.md:95-112`).
- **Recommendation (C):** zone key, `maxSkew: 1`, 2-2-2 placement. If a zone is down, `DoNotSchedule` can leave replacement Pods Pending, while `ScheduleAnyway` lets them crowd into the remaining zones. Choose based on whether running at capacity or keeping strict zone balance matters more. **U:** the docs don't describe a full zone-outage scenario. Test this.

**3. Probes for slow startup**
- **startupProbe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time (for example 30×10 = 300 s). If it never succeeds, the container is killed and its restart policy applies (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **When the other probes begin (G):** "All other probes are disabled if a startup probe is provided, until it succeeds" (`concepts/workloads/pods/pod-lifecycle.md:494-499`).
- **When traffic stops (G):** a failed readiness probe removes the Pod's IP from Service endpoints. Readiness is `Failure` until the initial delay has passed (`pod-lifecycle.md:486-491`; `configure-liveness-readiness-startup-probes.md:23-29`).
- **When a container restarts (G):** a failed liveness probe kills the container (`pod-lifecycle.md:480-484`).
- **Recommendation (C):** give liveness a higher `failureThreshold` than readiness, so a Pod is marked not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).

**4. Termination order**
- The grace-period clock starts **before** preStop runs (`pod-pod-v1.md` reference: `reference/kubernetes-api/workload-resources/pod-v1.md:1701`).
- preStop runs first. If it is still running when the grace period ends, the kubelet grants a one-off 2-second extension (`pod-lifecycle.md:591-601`).
- Next, SIGTERM goes to PID 1 in each container, in arbitrary order (`pod-lifecycle.md:603-610`).
- When the grace period expires, SIGKILL goes to anything still running (`pod-lifecycle.md:636-640`).
- At the same time, endpoints are marked terminating with `ready=false`, so load balancers stop sending regular traffic. `serving` can still report readiness for draining (`pod-lifecycle.md:612-631`; `concepts/services-networking/endpoint-slices.md:93-117`).
- **Is 30 seconds enough?** It is only a default (`pod-lifecycle.md:594`). Nothing guarantees long requests finish within it. If preStop needs more time, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:599-601`). **U:** your actual request durations.

**5. Resources**
- **CPU limit:** enforced by throttling, a hard limit (`concepts/configuration/manage-resources-containers.md:43-46`).
- **Memory limit:** enforced reactively by OOM kill, and only under memory pressure (`manage-resources-containers.md:48-54`).
- **Limit without a request:** the limit is copied as the request (`manage-resources-containers.md:63-67`).
- **HPA impact:** if any container lacks a CPU request, the Pod's utilization "will not be defined and the autoscaler will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **Recommendation (C):** set CPU requests on every container, including sidecars.

**6. HPA behaviour**
- The basic formula is `ceil(current × ratio)`, with a 0.1 tolerance (`horizontal-pod-autoscale.md:133-150`).
- Pods being deleted and failed Pods are ignored. Pods with missing metrics, and not-ready Pods when scaling on CPU, are set aside (`horizontal-pod-autoscale.md:155-166`).
- Not-ready timing uses a 30 s readiness delay and a 5 min CPU initialization period (`horizontal-pod-autoscale.md:167-179`).
- Missing metrics are assumed to be 100% of target when scaling down and 0% when scaling up. Not-ready Pods are assumed to be 0% when scaling up. If the result reverses direction or falls within tolerance, nothing happens. The status still reports the original, unadjusted average (`horizontal-pod-autoscale.md:181-202`).
- Default scale-down stabilization is 300 s. Scale-up has no window and is capped at 4 Pods or 100% per 15 s (`horizontal-pod-autoscale.md:457-486`).
- Slow startup combined with these rules means scale-up will lag the raw ratio.
- **P:** the metrics API is usually served by Metrics Server, which has to be deployed separately (`horizontal-pod-autoscale.md:114-118`).

**7. Least-privilege networking**
- **P:** the CNI plugin must implement NetworkPolicy. Otherwise policies "will have no effect" (`concepts/services-networking/network-policies.md:47-49`).
- **Isolation:** a Pod becomes isolated in a direction only when some policy selects it with that `policyType`. Policies are additive (a union), and replies are allowed implicitly (`network-policies.md:53-77`).
- **Both ends:** a connection needs both the source Pod's egress policy and the destination Pod's ingress policy to allow it (`network-policies.md:79-81`).
- **Plan (C):** a default-deny-all policy per namespace (`network-policies.md:256-262`; `concepts/security/security-checklist.md:54-58`). Then allow ingress to the API only from the clients that need it, egress from the API only to the database port, and ingress on the database only from the API.
- **DNS:** the DNS service listens on port 53 UDP/TCP in `kube-system` (`tasks/administer-cluster/dns-debugging-resolution.md:160-171`). That an egress allow for DNS is needed is my inference: the docs I retrieved don't give an explicit DNS policy rule (**U**).

**8. Secrets**
- **Base64 is not protection (G).** Base64 is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default. Anyone who can create a Pod, or a Deployment, in a namespace can read every Secret there (`secret.md:35-41`).
- **Required steps:** encryption at rest, least-privilege RBAC, restricting which containers can access Secrets, and external stores (`secret.md:42-48`; `tasks/administer-cluster/securing-a-cluster.md:253-265`).
- **RBAC note:** `edit`-style roles can run Pods as any ServiceAccount, while `view` deliberately excludes Secrets (`reference/access-authn-authz/rbac.md:667-686`).
- **Git:** keeping base64 Secrets in Git is just as exposed. The docs give no protection for that (**U** for any Git-side control).

**9. Storage reclaim policy**
- Dynamically provisioned PVs take their reclaim policy from the StorageClass. The default is `Delete`. If the class wasn't configured, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`; `concepts/storage/storage-classes.md:128-135`).
- **Changing the StorageClass later:** my inference is that this does not change existing PVs, and each PV must be patched. The docs don't say this explicitly (**U**).
- **Retain:** the PV becomes Released, and the admin cleans up and deletes the storage asset manually (`persistent-volumes.md:187-199`).
- **Delete:** removes both the PV and the external storage asset (`persistent-volumes.md:203-206`).
- **PVC deletion vs StatefulSet deletion:** deleting a PVC triggers the reclaim policy (`persistent-volumes.md:180-183`). Deleting or scaling down a StatefulSet does **not** delete its volumes by default (`concepts/workloads/controllers/statefulset.md:53-55`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) needs the `StatefulSetAutoDeletePVC` feature gate. It only applies to deletion or scale-down, not node failure (`statefulset.md:389-421, 438-453`). Once a PVC is deleted, the PV's reclaim policy decides what happens to the data.

**10. Prioritized checklist**
1. Secrets: enable encryption at rest, tighten RBAC including Pod-create rights, and remove plaintext or base64 Secrets from Git (Q8).
2. Confirm the CNI supports NetworkPolicy, then apply default-deny plus explicit allows, including DNS (Q7).
3. Set the database PVs to `Retain` by patching existing PVs, and set the StorageClass for new ones (Q9).
4. Rollout: `maxUnavailable` 0–1 with `maxSurge`. PDB as `maxUnavailable: 1`, and consider `AlwaysAllow` (Q1).
5. Set CPU requests on all containers and confirm Metrics Server is running (Q5–6).
6. Add a startup probe sized to the measured worst-case startup, plus readiness and liveness (Q3).
7. Add a preStop hook and a grace period sized to real request durations (Q4).
8. Add zone spread constraints with an explicit choice between DoNotSchedule and ScheduleAnyway (Q2).

**Limits that still need validation (not guaranteed by these docs):**
- **Long-request duration:** whether in-flight requests finish within the chosen grace period.
- **Zone loss:** whether the cluster has spare capacity, and how the spread constraints behave, when one zone is lost (two Pods lost involuntarily).
- **Startup time:** the real worst case, which the startup probe must cover.
- **HPA response:** how fast it reacts given the 5-minute CPU initialization and 300-second scale-down window.
- **Cluster prerequisites:** NetworkPolicy enforcement and correct DNS egress on this CNI, and whether encryption at rest and the StatefulSet feature gate are actually enabled.
- **Database:** consistency during failover. Kubernetes objects don't cover this.