**Decision memo: production review of the six-replica API Deployment (Kubernetes v1.32 docs only)**

**Verdict:** Not ready to approve as proposed. Five parts need changes: the rollout settings, the Secrets handling, the network policy, the shutdown timing and the storage reclaim policy. Each answer below is tagged **[Guarantee]** (the docs say Kubernetes does it), **[Config]** (a setting we choose), **[Prereq]** (something the cluster must provide first) or **[Not established]** (the docs don't say). Points I worked out myself rather than read are marked *(inference)*.

---

**1. Does the PDB keep five replicas available?**
- **Node failure: no.** Losing a VM, a kernel panic or a network partition are "involuntary" disruptions (`concepts/workloads/pods/disruptions.md:30-36`). PDBs cannot prevent these; they only count them against the budget (`disruptions.md:130-131`). **[Guarantee — of no protection]**
- **Node drain: yes, partly.** A PDB limits *voluntary* disruptions, and only through the Eviction API. `kubectl drain` uses that API and keeps retrying requests that are rejected (`disruptions.md:99-116`). With 6 replicas and minAvailable 5, one eviction is allowed at a time (`disruptions.md:117-120`). Two caveats:
  - If one Pod is already unhealthy, the drain stalls (`tasks/run-application/configure-pdb.md:157-161`).
  - By default a drain waits for Pods to become healthy, so consider `AlwaysAllow` for unhealthy Pods (`disruptions.md:138-141`).
  - A tool that deletes Pods directly bypasses the PDB (`disruptions.md:107-109`).
- **Rolling update: no.** Rolling updates count against the budget, but Deployments are not limited by PDBs (`disruptions.md:133-136`). With `maxUnavailable: 2`, the Deployment may drop to 4 available Pods (`concepts/workloads/controllers/deployment.md:1190-1201`).
- **Recommendation [Config]:** `maxUnavailable: 0, maxSurge: 1`. This is allowed because `maxUnavailable` may be 0 when `maxSurge` is not 0 (`deployment.md:1193-1196, 1205-1208`).
- **HPA interaction:** the PDB's "intended" count comes from `.spec.replicas` (`disruptions.md:126-128`). An absolute minAvailable of 5 therefore protects a smaller share of Pods once the HPA scales up *(inference)*.

**2. Spreading replicas across zones**
- **Settings [Config]:** use `maxSkew: 1` with `topologyKey` set to the node label for zone. Only nodes that carry that label take part (`concepts/scheduling-eviction/topology-spread-constraints.md:290-295`).
- **What `maxSkew` means:**
  - With `DoNotSchedule`, it is the largest allowed gap between a zone's matching Pods and the global minimum (`topology-spread-constraints.md:83-92`).
  - With `ScheduleAnyway`, the scheduler only prefers zones that reduce the skew. That preference is weighed together with other scoring, so it is not guaranteed (`topology-spread-constraints.md:92-93, 350-354`).
- **`minDomains`** works only with `DoNotSchedule` (`topology-spread-constraints.md:96-108`).
- **If a zone is unavailable:** two replicas are lost, which is involuntary (Q1). Under `DoNotSchedule`, a Pod that can't satisfy the constraint stays Pending (`topology-spread-constraints.md:290-295, 413-420`).
- **[Not established]:** exactly how replacements are placed during a zone outage. Test it.
- **Recommendation:** use `ScheduleAnyway` if availability matters more than strict spread, and `DoNotSchedule` if spread matters more.

**3. Probes for slow startup**
- **Startup probe [Config]:** set `failureThreshold × periodSeconds` to cover the worst-case startup time. For example, 30×10 gives 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **When the other probes begin:** all other probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:491-496`).
- **When a container restarts:** the kubelet kills it if the startup probe fails, or if the liveness probe fails, subject to `restartPolicy` (`pod-lifecycle.md:476-483, 491-496`).
- **When traffic stops:** a failing readiness probe removes the Pod's IP from the Service endpoints. Readiness counts as `Failure` before its initial delay (`pod-lifecycle.md:484-489`).
- Use readiness and liveness probes together (`configure-liveness-readiness-startup-probes.md:383-388`).

**4. Termination order**
1. The Pod is marked Terminating with a deadline.
2. `preStop` runs. The default grace period is 30 s, and if `preStop` overruns, the kubelet adds a one-off 2 s (`pod-lifecycle.md:584-600`).
3. TERM is sent to process 1 in each container (`pod-lifecycle.md:602-608`).
4. At the same time, the control plane updates the EndpointSlices. Terminating endpoints have `ready=false`, so load balancers stop sending regular traffic, but `serving` can still be checked for draining (`pod-lifecycle.md:612-633`; `concepts/services-networking/endpoint-slices.md:102-117`).
5. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:637-640`).

The `preStop` hook counts against the same grace period. If it needs longer, `terminationGracePeriodSeconds` must be raised (`pod-lifecycle.md:597-600`). Evictions also honour this setting (`disruptions.md:143-145`).

**Is 30 s enough? [Not established].** Nothing guarantees long requests finish within 30 s. Set the grace period from the measured longest request plus `preStop` time.

**5. CPU and memory resources**
- **Requests:** a container may use more than its request if the node has spare capacity (`concepts/configuration/manage-resources-containers.md:27-34`).
- **CPU limit:** a hard limit, enforced by throttling (`manage-resources-containers.md:43-46`).
- **Memory limit:** enforced reactively by OOM kills, and only when the kernel detects memory pressure (`manage-resources-containers.md:48-53`).
- **HPA impact:** if any container lacks a CPU request, CPU utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`).
- **[Config]:** set CPU requests on every container.

**6. HPA behaviour**
- **Missing metrics:** these Pods are set aside. The average is then recomputed assuming they use 100% of the target (scale-down) or 0% (scale-up) (`horizontal-pod-autoscale.md:160-161, 184-187`).
- **Not-yet-ready Pods:** for CPU scaling they are set aside and assumed to use 0% on scale-up. The defaults are a 30 s initial readiness delay and a 5-minute CPU initialization period (`horizontal-pod-autoscale.md:163-178, 189-192`).
- **Why scaling differs from the raw ratio:** if the recomputed ratio reverses direction or falls within tolerance, nothing happens. The status still reports the original utilization (`horizontal-pod-autoscale.md:194-202`).
- **Downscale stabilization:** the default window is 300 s. Scale-up has no window and is limited to 100% or 4 Pods per 15 s, whichever is larger (`horizontal-pod-autoscale.md:457-486`).
- **Slow startup:** a 300 s startup is not covered by the 30 s initial readiness delay; set it to match measured startup time *(inference)*.

**7. Least-privilege networking**
- **Isolation:** ingress and egress isolation are independent. A Pod becomes isolated in a direction once any policy that selects it lists that direction in `policyTypes`. Allowed rules then combine additively (`concepts/services-networking/network-policies.md:53-77`).
- **Policies don't conflict:** the result is the union of what applicable policies allow, so order doesn't matter (`network-policies.md:75-77`).
- **Both ends must allow it:** a connection needs the source Pod's egress *and* the destination Pod's ingress to permit it (`network-policies.md:79-81`).
- **Recommended setup [Config]:** start with default-deny plus a rule allowing DNS (`concepts/security/multi-tenancy.md:217-222`). Then add:
  - ingress from the client or load-balancer sources;
  - egress from the API to the database port;
  - ingress on the database side.
- **DNS:** the DNS Service is on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:160-170`).
- **[Prereq]:** without a CNI plugin that supports NetworkPolicy, policies are silently ignored (`multi-tenancy.md:231-234`).
- **[Not established]:** `ipBlock` behaviour after source-IP rewriting depends on the plugin and provider (`network-policies.md:192-203`).

**8. Secrets**
- **Base64 is not protection.** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and so can anyone who can create a Pod or Deployment in the namespace (`concepts/configuration/secret.md:36-41`). The stored value is base64-*encoded*, not encrypted (`tasks/administer-cluster/encrypt-data.md:585-588`).
- **Required steps:** enable encryption at rest, apply least-privilege RBAC, limit which containers get each Secret, and consider external secret stores (`secret.md:43-50`).
- **Verify encryption:** new writes are encrypted once configured; check with `etcdctl` (`tasks/administer-cluster/kms-provider.md:341-345`).
- **Why Pod-creation rights matter:** permission to create workloads implicitly grants access to Secrets and to any ServiceAccount in the namespace, so namespace boundaries are weak (`concepts/security/rbac-good-practices.md:102-120`).
- **Secrets in Git:** these are readable by anyone with repository access, which is the same exposure in a new place *(inference)*.

**9. Storage reclaim policy**
- **Existing PVs:** a dynamically provisioned PV takes the StorageClass's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`). The docs say the StorageClass should be set correctly up front; "otherwise, the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). So changing the class does not update existing PVs; patch each one *(inference from these passages)*.
- **Retain vs Delete:**
  - **Retain:** deleting the PVC leaves the PV "Released", and an admin must clean it up by hand (`persistent-volumes.md:187-199`).
  - **Delete:** deleting the PVC removes both the PV and the external storage asset (`persistent-volumes.md:203-206`).
- **PVC deletion vs StatefulSet deletion/scaling:**
  - `persistentVolumeClaimRetentionPolicy` needs the `StatefulSetAutoDeletePVC` feature gate (`concepts/workloads/controllers/statefulset.md:391-394`).
  - Its default is `Retain` for both StatefulSet deletion and scale-down (`statefulset.md:411-423`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-141`).
  - A Pod lost to node failure keeps its PVC (`statefulset.md:417-421`).
  - Once a PVC *is* deleted, the PV's reclaim policy decides what happens to the data *(inference)*.
- **Recommendation:** use `Retain` for the database's volumes.

**10. Prioritized rollout and validation checklist**
1. **Secrets:** turn on encryption at rest and verify it; remove plaintext Secrets from Git; tighten RBAC, including who can create workloads (Q8).
2. **Storage:** set PVs to `Retain`; keep the StatefulSet's PVC retention at `Retain` (Q9).
3. **Rollout:** `maxUnavailable: 0, maxSurge: 1`; keep the PDB, but review minAvailable against HPA replica counts (Q1).
4. **Probes:** startup, readiness and liveness as in Q3.
5. **Termination:** add a `preStop` hook and size the grace period from measurements (Q4).
6. **Resources and HPA:** CPU requests everywhere; tune the readiness delay (Q5, Q6).
7. **Zone spread:** add the constraint and test a zone outage (Q2).
8. **Network:** confirm the CNI enforces policies, then apply default-deny, DNS and database rules, and test both ends (Q7).

**Limits that still need application or cluster validation:**
- **Request duration:** whether the longest requests finish within the grace period (Q4).
- **Zone capacity:** whether two surviving zones can absorb the load and the rescheduled Pods (Q2).
- **CNI:** whether the network plugin actually enforces NetworkPolicy, and how `ipBlock` behaves with address rewriting (Q7).
- **Startup time:** the worst-case startup, and HPA behaviour while Pods are starting (Q3, Q6).
- **Database:** how the database handles connections that drop during SIGKILL or a node failure. The docs do not establish this.
- **Drain tooling:** whether cluster tooling uses the Eviction API (Q1).