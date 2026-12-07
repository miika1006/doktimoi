I have enough evidence for all ten questions. Here is the memo.

---

# Decision memo: production readiness of the six-replica API design (Kubernetes v1.32 docs)

**Verdict:** Don't ship as proposed. Four parts of the design conflict with what the docs actually guarantee: `maxUnavailable: 2` against `minAvailable: 5`, a fixed 30 s grace period for long requests, Secrets that are only base64-encoded in Git, and default-allow networking. The other parts need configuration you choose plus validation in your own cluster. All paths below are relative to `docs/`.

## 1. PDB guarantees

A PDB limits how many Pods are down at once from *voluntary* disruptions, and only through the Eviction API (`concepts/workloads/pods/disruptions.md:92-131`).

- **Node failure:** not protected. Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:21-38`, `:130-131`).
- **Node drain:** protected. `kubectl drain` uses eviction and retries requests that were rejected (`disruptions.md:108-116`). With 6 replicas and `minAvailable: 5`, one Pod can be evicted at a time. A drain can stall: the default `IfHealthyBudget` policy blocks eviction when Pods fail to report Ready (`tasks/run-application/configure-pdb.md:242-278`), and the docs recommend `AlwaysAllow` (`disruptions.md:138-141`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:60-63`).
- **Rolling update:** not protected. Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With `maxUnavailable: 2` the update may drop to 4 available, below the budget.

**Recommendation:** set `maxUnavailable: 0` and `maxSurge: 1` (or 2). Both may not be 0 at the same time (`concepts/workloads/controllers/deployment.md:1183-1210`). Terminating Pods are not counted as available, so surge capacity plus the grace period consumes extra resources (`deployment.md:327-332`).

## 2. Zone spreading

Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1` (`reference/kubernetes-api/workload-resources/pod-v1.md:224-228`).

- `maxSkew` is the maximum allowed difference between a zone's count of matching Pods and the global minimum (`pod-v1.md:209-223`).
- `DoNotSchedule` (the default) refuses to place a Pod that would break the skew. `ScheduleAnyway` places it anyway and only prefers zones that reduce skew (`pod-v1.md:227-235`; `concepts/scheduling-eviction/topology-spread-constraints.md:335-354`).

**Zone loss:** the two Pods there are an involuntary disruption. Constraints are not guaranteed to stay satisfied once Pods are removed. Zones are discovered only from existing nodes, so a node group scaled to zero is invisible to the scheduler (`topology-spread-constraints.md:605-623`).

*Inference (not stated in the docs):* if the failed zone still counts as an eligible domain, `DoNotSchedule` with `maxSkew: 1` can leave replacement Pods Pending. That would make PDB headroom zero until the zone recovers. Choose `ScheduleAnyway`, or provision spare capacity, and test zone loss.

## 3. Probes

- **Startup probe:** all other probes are disabled until it succeeds. If it fails, the container is killed and its restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:474-500`). Size `failureThreshold × periodSeconds` to cover worst-case startup; the docs' example gives 30 × 10 = 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`, `pod-lifecycle.md:544-557`).
- **Liveness and readiness:** their `initialDelaySeconds` do not begin until the startup probe succeeds (`configure-liveness-readiness-startup-probes.md:398-402`).
- **When traffic stops:** a failing readiness probe removes the Pod's IP from Service endpoints.
- **When the container restarts:** a failing liveness probe kills the container (`pod-lifecycle.md:480-490`).

Keep liveness cheap and independent of the database. *Inference:* a liveness check that depends on the database could restart all six replicas during a database outage.

## 4. Termination

Order of events:

1. The Pod is marked Terminating.
2. `preStop` runs, and the grace-period clock is already running (`pod-v1.md:1698-1700`).
3. SIGTERM is sent.
4. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:584-610`, `:636-645`).

If `preStop` overruns, there is only a one-off 2 s extension. The default grace period is 30 s (`pod-lifecycle.md:591-601`).

Endpoints of terminating Pods stay in EndpointSlices with `ready=false`. The separate `serving` condition shows whether they can still drain traffic (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:86-117`).

**30 s is not guaranteed to finish long requests.** It is a hard ceiling that `preStop` time also counts against. Set `terminationGracePeriodSeconds` to at least preStop delay + longest request + margin. Drain and eviction honour this setting (`disruptions.md:143-145`).

## 5. Resources

- **CPU limits** are enforced by throttling. **Memory limits** are enforced reactively by OOM kills (`concepts/configuration/manage-resources-containers.md:27-58`).
- If you set a limit with no request, the limit is copied into the request (`manage-resources-containers.md:63-67`).
- HPA utilization is a percentage of the *request*. If any container lacks the request, "the autoscaler will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-103`).

Set explicit CPU and memory requests on every container, including sidecars.

## 6. HPA behaviour

- Pods with missing metrics are set aside. They are then assumed to use 100% of target when scaling down and 0% when scaling up.
- Pods that are not yet ready are assumed to use 0% when scaling up. With slow startup this matters, because the CPU initialization period defaults to 5 min and the readiness delay to 30 s.
- If the recomputed ratio reverses direction or falls within the 0.1 tolerance, nothing happens. Status still reports the *original* utilization (`horizontal-pod-autoscale.md:129-202`).
- Scale-down uses a 300 s stabilization window that takes the highest recommendation in that window (`horizontal-pod-autoscale.md:433-453`, `:455-486`).
- Scale-up has no stabilization window and is limited to 100% or 4 Pods per 15 s (`horizontal-pod-autoscale.md:455-486`).

So actual scaling can lag or undershoot the raw ratio. Also set HPA `minReplicas ≥ 6`. *Inference:* otherwise HPA could scale below the PDB's assumptions.

## 7. Network policy

- **Prerequisite:** NetworkPolicy needs a network plugin that implements it. Without one, policies "will have no effect" (`concepts/services-networking/network-policies.md:45-49`; `concepts/security/multi-tenancy.md:230-233`).
- Ingress and egress isolation are independent. A Pod becomes isolated in a direction once any policy selects it with that `policyType`. Allowed traffic is the additive union of the policies, and a connection needs *both* the source's egress and the destination's ingress to allow it (`network-policies.md:51-81`).
- Writing a deny-egress policy requires an explicit `policyTypes: [Egress]` (`reference/kubernetes-api/policy-resources/network-policy-v1.md:53-67`).
- Guaranteed coverage is only TCP, UDP and SCTP (`network-policies.md:264-279`).

**Plan:**

1. Apply default-deny for both directions (`network-policies.md:254-262`).
2. Allow ingress to the API from the ingress or client Pods.
3. Allow egress from the API to the database port.
4. Allow ingress at the database side too.
5. Allow egress to DNS.

The DNS service listens on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:158-171`). The policy docs I found don't spell out a DNS rule. *Inference:* under egress isolation, name lookups fail unless you allow them.

## 8. Secrets

**Base64 is not protection.** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and so can anyone who can create a Pod, or a Deployment, in the namespace (`concepts/configuration/secret.md:34-53`). Without `--encryption-provider-config`, or with `identity` as the first provider, there is no encryption at rest (`tasks/administer-cluster/encrypt-data.md:53-73`). KMS v2 is preferred (`tasks/administer-cluster/kms-provider.md:1-13`).

- `get`, `list` and `watch` all reveal Secret contents (`concepts/security/rbac-good-practices.md:93-98`; `reference/access-authn-authz/authorization.md:93-97`).
- Permission to create workloads implicitly grants access to Secrets and to any ServiceAccount in the namespace (`rbac-good-practices.md:100-120`).

**Action:** remove the plaintext-equivalent Secrets from Git; using an external store is a recommended option (`secret.md:44-48`). Enable encryption at rest. Restrict both Secret verbs and Pod-create rights.

## 9. Storage

- Dynamically provisioned PVs take the StorageClass `reclaimPolicy` at creation. The default is `Delete` (`concepts/storage/storage-classes.md:126-135`).
- The docs say that otherwise "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`). *Inference:* changing the class does not rewrite existing PVs; patch each PV. The referenced task page isn't in this corpus.
- **Retain:** after the PVC is deleted, the PV becomes Released and the data stays until an admin cleans it up manually (`persistent-volumes.md:178-199`).
- **Delete:** removes the PV and the external storage asset (`persistent-volumes.md:201-210`).
- **StatefulSet:** `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`) defaults to `Retain`. It applies only to StatefulSet deletion or scale-down, not to Pod replacement after node failure (`concepts/workloads/controllers/statefulset.md:387-463`).

**Deleting a PVC is what triggers the reclaim policy.** For the database, use `Retain` and patch existing PVs.

## 10. Prioritized checklist

1. Encrypt Secrets at rest, take Secrets out of Git, and audit RBAC for Secret verbs and Pod creation.
2. Confirm the CNI enforces NetworkPolicy. Then apply default-deny plus explicit API, database and DNS allows. Test both ends of each connection.
3. Set `maxUnavailable: 0` and `maxSurge: 1`. Add a PDB with `unhealthyPodEvictionPolicy: AlwaysAllow`, and HPA `minReplicas ≥ 6`.
4. Add startup, readiness and liveness probes sized to measured startup time.
5. Add `preStop` and set the grace period from the measured longest request.
6. Set CPU and memory requests on all containers. Verify the metrics API is available (`horizontal-pod-autoscale.md:114-118`).
7. Add a zone spread constraint and rehearse zone loss.
8. Patch database PVs to `Retain`, and check PVC retention policies.

**Limits these docs don't guarantee, which you must validate:**

- Longest request duration against the grace period, and whether the load balancer honours `serving` during drain.
- Spare capacity per zone so replacement Pods can schedule after a zone or node loss.
- Real startup time under load, and HPA response time given the 5-minute CPU initialization period.
- That your CNI supports the policy features you use, and how it treats SNAT and ipBlock (`network-policies.md:192-203`).
- That the CSI driver and storage backend honour Delete and Retain as documented.
- How the database behaves during API scale-out, for example connection limits. The docs don't cover this.