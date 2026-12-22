# Decision memo: API Deployment hardening review (Kubernetes v1.32 docs)

**Verdict: do not approve this design as proposed.** It has three conflicts: `minAvailable: 5` with `maxUnavailable: 2`, base64 Secrets kept in Git, and default-allow networking. Some claims also depend on cluster prerequisites the documents cannot confirm, such as a NetworkPolicy-capable plugin, encryption at rest, and a metrics pipeline.

Labels used below: **[G]** documented guarantee or behavior, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs or my inference.

---

**1. Does the PDB guarantee five replicas?** No, not in any of the three cases.
- **Node failure:** this is an involuntary disruption (`concepts/workloads/pods/disruptions.md:26-34`). **[G]** PDBs cannot prevent involuntary disruptions, though those disruptions do count against the budget (`disruptions.md:127-128`).
- **Node drain:** **[G]** A PDB limits voluntary disruptions only when the tool goes through the Eviction API (`disruptions.md:100-116`). `kubectl drain` retries rejected evictions until the Pods are gone or a timeout is reached (`disruptions.md:111-116`). **[P]** Admins and providers have to use tools that respect PDBs (`disruptions.md:107-109`). Evicted Pods still terminate gracefully (`disruptions.md:143-145`). **[C]** Set the `AlwaysAllow` unhealthy-pod eviction policy so a misbehaving Pod does not block the drain (`disruptions.md:138-141`).
- **Rolling update:** **[G]** Deployments are *not limited* by PDBs during rolling upgrades. Those Pods count against the budget, but update failures are governed by the workload spec (`disruptions.md:130-133`). With 6 replicas, `maxUnavailable: 2` lets availability drop to 4. That breaks the intent of `minAvailable: 5`. `maxUnavailable` is the number of Pods that may be unavailable during an update, rounded down from percentages, with a default of 25% (`concepts/workloads/controllers/deployment.md:1191-1199`).
- **Recommendation [C]:** use `maxUnavailable: 0` with `maxSurge: 1` (or 2). Both cannot be 0 at once (`reference/kubernetes-api/workload-resources/deployment-v1.md:99-108`). Keep the PDB at `minAvailable: 5` (equivalent to `maxUnavailable: 1`). Note the documented risk: requiring zero voluntary evictions makes a drain hang forever (`tasks/run-application/configure-pdb.md:157-161`). If HPA lowers replicas to 5, the budget becomes zero-disruption. **[N]** I am inferring that from `disruptions.md:118-125`.

**2. Zone spread.** Use `topologySpreadConstraints` with `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1` and a `labelSelector` that matches the app (`concepts/scheduling-eviction/topology-spread-constraints.md:50-71`). **[G]** With `DoNotSchedule`, `maxSkew` is the maximum allowed difference from the global minimum. With `ScheduleAnyway`, the scheduler only gives higher precedence to placements that reduce skew (`topology-spread-constraints.md:82-93`). `minDomains` works only with `DoNotSchedule`. When fewer eligible domains exist than `minDomains`, the global minimum is treated as 0 (`topology-spread-constraints.md:95-110`).

**When a zone is unavailable [G]:**
- Constraints are not guaranteed to stay satisfied after Pods are removed. Rebalancing needs a tool such as Descheduler (`topology-spread-constraints.md:607-611`).
- The scheduler only knows about zones that currently have nodes. A node pool scaled to zero is not counted as a domain (`topology-spread-constraints.md:615-623`).

**[N]** I am inferring that `DoNotSchedule` can leave replacement Pods Pending while a zone is down, and that `ScheduleAnyway` keeps capacity up at the cost of balance. Choose `ScheduleAnyway` for zone-level resilience, or `DoNotSchedule` plus capacity headroom, and test both.

**3. Probes for slow startup.**
- **startupProbe [G]:** while it is defined, all other probes are disabled until it succeeds. If it fails, the kubelet kills the container (`concepts/workloads/pods/pod-lifecycle.md:476-497`). **[C]** Size `failureThreshold × periodSeconds` to cover the worst-case startup time, for example 30×10s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-340`).
- **readinessProbe:** traffic stops when it fails. **[G]** The Pod IP is removed from Service endpoints (`pod-lifecycle.md:486-490`). It runs for the container's whole lifecycle and does not restart the container (`configure-liveness-readiness-startup-probes.md:351-363`).
- **livenessProbe:** a restart happens when it fails, and the container is subject to its restart policy (`pod-lifecycle.md:479-483`). **[C]** Use a higher `failureThreshold` than readiness so the Pod goes NotReady before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`). Readiness and liveness do not depend on each other (`:365-369`).
- **[N]** Liveness should not check the database. The docs do not cover that point, so it is a design judgment.

**4. Termination order.**
- **[G]** The Pod is marked Terminating with a grace period, which defaults to 30s. If a `preStop` hook exists, the kubelet runs it. If the hook outlasts the grace period, the kubelet grants a one-off 2s extension. TERM then goes to PID 1 of each container in arbitrary order. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:580-640`). The `preStop` hook uses up the same grace period (`:597-600`).
- **[G]** In parallel, the control plane removes the Pod from EndpointSlices. Terminating endpoints stay listed with `ready=false`, and `serving` shows actual readiness so traffic can be drained (`pod-lifecycle.md:608-628`; `concepts/services-networking/endpoint-slices.md:104-108`).
- **Is 30s guaranteed to finish requests?** No. 30s is only the default ceiling, followed by SIGKILL. **[C]** Set `terminationGracePeriodSeconds` to at least preStop + longest request + margin. **[N]** How long load balancers and kube-proxy take to stop sending traffic has to be measured.

**5. Resources.**
- **CPU limit [G]:** enforced by throttling, as a hard limit (`concepts/configuration/manage-resources-containers.md:43-46`).
- **Memory limit [G]:** enforced reactively by kernel OOM kills, and only under memory pressure, so usage can go over the limit briefly (`manage-resources-containers.md:48-54`).
- **HPA [G]:** utilization is a percentage of the container's request. If any container lacks the request, utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`). Pod usage is summed across containers, which can hide one hot container (`horizontal-pod-autoscale.md:276-281`).
- **[C]** Set CPU and memory requests on every container, including sidecars. **[N]** Whether a CPU limit makes slow startup worse needs load testing.

**6. HPA behavior.**
- **[G]** The formula is `desired = ceil(current × current/target)`, and the HPA skips scaling within a 0.1 tolerance (`horizontal-pod-autoscale.md:131-149`). Pods being deleted are ignored, and failed Pods are discarded. Pods with missing metrics, and (for CPU) Pods that are not yet ready, are set aside (`:154-165`).
- Missing metrics count as 100% of target on scale-down and 0% on scale-up. Not-yet-ready Pods count as 0% on scale-up. If the recomputed ratio reverses direction or falls within tolerance, the HPA does nothing. Status still reports the original average (`:183-202`).
- Default `scaleDown` stabilization is 300s. Scale-up has no window and adds up to 100% or 4 Pods every 15s (`:461-486`).
- So actual scaling differs from the raw ratio because of tolerance, these set-aside Pods, stabilization and rate policies.
- **[P]** `metrics.k8s.io` usually requires Metrics Server (`:113-117`).

**7. Least-privilege networking.**
- **[G]** Pods are non-isolated by default. A Pod becomes isolated for ingress or egress once any policy with that `policyType` selects it. Allowed connections then combine additively, and replies are implicitly allowed (`concepts/services-networking/network-policies.md:59-73`).
- A connection needs both source egress and destination ingress to allow it (`network-policies.md:79-81`).
- If `policyTypes` is omitted, it defaults to Ingress, plus Egress when egress rules are present (`:109-113`).
- **[P]** Without a supporting network plugin, policies have no effect (`:47-49`; `concepts/security/multi-tenancy.md:231-234`).
- **[C]** Apply default-deny ingress and egress to the namespace. Then allow ingress to the API from the ingress or gateway Pods only, and egress to the database (with ingress allowed on the database side) plus egress to DNS.
- **[N]** My searches found no DNS-specific allow rule, so the DNS selectors and ports must be validated in the cluster.

**8. Secrets.** base64 is encoding, not protection. Kubernetes uses it only to represent the data (`tasks/inject-data-application/distribute-credentials-secure.md:19-29`). **[G]** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and anyone who can create a Pod or Deployment in the namespace can read any Secret there (`concepts/configuration/secret.md:35-40`). The required steps are encryption at rest, least-privilege RBAC, restricting access to specific containers, and considering external stores (`secret.md:42-48`). Permission to create workloads implicitly grants access to the namespace's Secrets and to every ServiceAccount's API access (`concepts/security/rbac-good-practices.md:102-120`). **[P]** Encryption at rest is an API server `EncryptionConfiguration`, and putting `identity` first disables it (`tasks/administer-cluster/encrypt-data.md:677-709`). **Remove plaintext/base64 Secrets from Git.** **[N]** The docs do not cover Git-side tooling.

**9. Storage reclaim.**
- **[G]** Dynamically provisioned PVs take the StorageClass `reclaimPolicy` at creation, which defaults to `Delete`. Manually created PVs keep the policy they were given (`concepts/storage/storage-classes.md:128-135`). Otherwise "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). **[N]** From this I infer that changing the StorageClass does not change existing PVs, so patch each one.
- **Delete** removes the PV and the backing asset (`persistent-volumes.md:203-206`).
- **Retain** keeps a "Released" PV after the PVC is deleted. It cannot be rebound without manual cleanup, and the asset survives deletion of the PV (`persistent-volumes.md:187-199`).
- **StatefulSets [G]:** deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). The `persistentVolumeClaimRetentionPolicy` `whenDeleted`/`whenScaled` fields need the `StatefulSetAutoDeletePVC` feature gate (`statefulset.md:389-398`) and apply only to deletion or scale-down, not to node-failure replacement (`statefulset.md:417-421`). `whenScaled` defaults to `Retain` (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:143`).
- Deleting a PVC is what triggers the PV's reclaim policy.
- **[C]** Use `Retain` for database data.

**10. Prioritized checklist.**
1. Rotate the credentials, take Secrets out of Git, enable and verify encryption at rest, and tighten RBAC, including who can create Pods (Q8).
2. Set rollout to `maxUnavailable: 0`/`maxSurge ≥1`, set the PDB to `minAvailable: 5` with `AlwaysAllow`, and confirm drain tooling uses the Eviction API (Q1).
3. Patch existing database PVs to `Retain` and set `Retain` on the StorageClass (Q9).
4. Add startup, readiness and liveness probes, then measure the worst-case startup time (Q3).
5. Set `terminationGracePeriodSeconds` above preStop + longest request, and add a preStop drain (Q4).
6. Set requests on all containers and confirm Metrics Server is working (Q5–6).
7. Add zone spread constraints and validate a zone outage (Q2).
8. Confirm the CNI enforces NetworkPolicy, then apply default-deny plus allow rules, including DNS, and test both ends of each connection (Q7).

**Limits that still need validation:**
- **(a)** Whether the longest request finishes within the grace period, and how fast endpoints actually propagate to load balancers.
- **(b)** Whether there is enough capacity for surge Pods and for replacements after losing a zone, given that the PDB does not protect against involuntary loss.
- **(c)** Whether the CNI really enforces NetworkPolicy, and which DNS endpoints must be allowed.
- **(d)** That the KMS/encryption provider is configured and existing Secrets have been rewritten.
- **(e)** Whether the HPA reacts adequately to slow-starting Pods, since not-yet-ready Pods dampen scale-up.
- **(f)** How the database behaves during failover. Nothing in these documents covers it.