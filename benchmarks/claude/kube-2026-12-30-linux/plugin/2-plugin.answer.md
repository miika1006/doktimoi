I've finished reading the documentation and checking line ranges, and the memo is below.

# Decision memo: production API design (Kubernetes v1.32 docs)

**Decision: do not approve as proposed.** Change the rollout settings, networking, Secret handling and storage policy first, and test the grace period. Paths are relative to `/tmp/document-task-LHr3vs/docs/`. "Inference" marks my reasoning, not a documented statement.

## 1. PDB and rollout

**No, `minAvailable: 5` does not guarantee five available replicas.**

- **Node failure:** PDBs cannot prevent involuntary disruptions, though these count against the budget (`concepts/workloads/pods/disruptions.md:130-131`). The docs say a budget "does not truly guarantee" the count (`tasks/run-application/configure-pdb.md:148-155`).
- **Drain:** Eviction is allowed only if five healthy Pods remain (`tasks/run-application/configure-pdb.md:131-132`). This protects only against tools using the Eviction API; direct deletion bypasses PDBs (`concepts/workloads/pods/disruptions.md:59-62,107-118`).
- **Rolling update:** Deployments are not limited by PDBs (`concepts/workloads/pods/disruptions.md:133-136`). `maxUnavailable: 2` therefore permits four available.

**Configuration:** use `maxUnavailable: 0, maxSurge: 1`, which is a valid combination (`concepts/workloads/controllers/deployment.md:1191-1211`). It needs spare capacity, and terminating Pods can push usage above `replicas + maxSurge` (`concepts/workloads/controllers/deployment.md:327-332`). Set HPA `minReplicas` to at least 6. At five replicas, this PDB permits no voluntary evictions (`tasks/run-application/configure-pdb.md:157-161`).

## 2. Zone spreading

Target 2/2/2 with `maxSkew: 1` and `topologyKey: topology.kubernetes.io/zone`.

- `topologyKey` names the node label that defines a domain. With `DoNotSchedule`, `maxSkew` is the maximum difference between the target domain and the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:82-95,117-127`).
- `DoNotSchedule` leaves violating Pods pending. `ScheduleAnyway` only prefers lower skew (`concepts/scheduling-eviction/topology-spread-constraints.md:124-127,292-295`).

**Zone loss:** 2/2/2 leaves four replicas (inference), so five is unattainable until replacements are ready. By default, Pods stay bound to unreachable nodes for five minutes (`concepts/scheduling-eviction/taint-and-toleration.md:274-283`).

Under `DoNotSchedule`, replacement depends on whether the failed zone still counts. Node taints are ignored by default when calculating skew (`concepts/scheduling-eviction/topology-spread-constraints.md:180-186`). A failed zone with Node objects but no matching Pods could therefore hold the minimum at zero and block replacements (inference). `minDomains: 3` can also block them (`concepts/scheduling-eviction/topology-spread-constraints.md:109-112`).

**Recommendation:** use `ScheduleAnyway` if recovery matters more than strict balance. Spread is not maintained after Pods are removed (`concepts/scheduling-eviction/topology-spread-constraints.md:609-614`).

## 3. Probes

- **Startup:** set `failureThreshold × periodSeconds` above worst-case startup. The docs' 30 × 10 s example allows 300 s, after which the container is killed (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **Other probes** begin only after startup succeeds (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:33-37`).
- **Readiness:** failure removes the Pod from Service endpoints; the container keeps running (`concepts/workloads/pods/pod-lifecycle.md:485-490`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:419-422`).
- **Liveness:** reaching `failureThreshold` restarts the container (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:411-418`). Use a higher threshold than readiness and detect only unrecoverable failure; poor probes can cause cascading failures (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:19-22,39-45`).

I advise against making liveness depend on the database (inference).

## 4. Termination

1. The grace clock starts **before** `preStop` runs, and the hook blocks other container management (`reference/kubernetes-api/workload-resources/pod-v1.md:1701`).
2. SIGTERM follows. A hook still running at expiry gets a one-off two-second extension (`concepts/workloads/pods/pod-lifecycle.md:591-604`).
3. In parallel, the control plane updates endpoints. Terminating endpoints are not removed immediately, but `ready` is false, while `serving` shows actual readiness (`concepts/workloads/pods/pod-lifecycle.md:612-632`). `publishNotReadyAddresses` is an exception (`concepts/services-networking/endpoint-slices.md:91-98`).
4. At expiry, remaining processes receive SIGKILL (`concepts/workloads/pods/pod-lifecycle.md:636-640`).

**Thirty seconds is a deadline, not a completion guarantee.** Set the period above `preStop` time plus the longest permitted request plus margin (inference). The application must handle SIGTERM and drain. Hard node-pressure eviction uses a zero-second grace period (`concepts/scheduling-eviction/node-pressure-eviction.md:32-36`).

## 5. Resources

- **CPU request:** the denominator for HPA utilization. If a container lacks the relevant request, Pod utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **CPU limit:** a hard limit enforced by throttling (`concepts/configuration/manage-resources-containers.md:43-46`).
- **Memory limit:** enforced reactively by OOM kills, so an over-limit container may not be killed immediately (`concepts/configuration/manage-resources-containers.md:48-53`).

Set CPU requests on every container, including sidecars. CPU limits can have unintended effects on autoscaling (`concepts/security/security-checklist.md:142-148`), so load-test them.

## 6. HPA behaviour

**Prerequisite:** the `metrics.k8s.io` API, generally provided by metrics-server (`tasks/run-application/horizontal-pod-autoscale.md:353-363`).

The raw calculation is `ceil(currentReplicas × current/desired)`, with a default tolerance of 0.1 (`tasks/run-application/horizontal-pod-autoscale.md:131-150`). Results can differ because:

- Pods missing metrics are assumed to use 100% of the target on scale-down and 0% on scale-up.
- Not-yet-ready Pods count as 0% on scale-up.
- If the recalculated ratio reverses direction or falls within tolerance, no scaling occurs (`tasks/run-application/horizontal-pod-autoscale.md:160-198`).
- The highest recommendation from the past **five minutes** applies to downscaling (`tasks/run-application/horizontal-pod-autoscale.md:213-219`).
- Rate policies also apply (`tasks/run-application/horizontal-pod-autoscale.md:461-486`).

Slow startup therefore dampens scale-up just when capacity is needed (inference). Remove `spec.replicas` from the manifest using the documented migration; removing it carelessly can drop the Deployment to one Pod (`tasks/run-application/horizontal-pod-autoscale.md:564-589`).

## 7. Networking

**Prerequisite:** a network plugin that enforces NetworkPolicy; otherwise policies have no effect (`concepts/services-networking/network-policies.md:45-49`).

- Pods are non-isolated by default. Selection by a policy isolates them for each direction it covers, and allow rules combine additively (`concepts/services-networking/network-policies.md:59-77`).
- Both source egress and destination ingress must allow a connection (`concepts/services-networking/network-policies.md:79-81`).

**Configuration:** apply default-deny for both directions (`concepts/services-networking/network-policies.md:254-262`), then allow:

- client or ingress sources to the API port;
- API egress to the database **and** database ingress from the API;
- API egress to cluster DNS. The docs show `kube-dns` on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:160-173`); needing this explicit rule is an inference from egress isolation.

Remove any allow-all policies, since additional policies cannot override them (`concepts/services-networking/network-policies.md:246-252`). The effect on existing connections is implementation-defined (`concepts/services-networking/network-policies.md:464-472`).

## 8. Secrets

**Base64 is not sufficient.** The docs call a base64 value "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Remove the values from Git and rotate them, treating them as exposed (inference). Consider an external secret store.

- **Encryption at rest:** Secrets are unencrypted in etcd by default (`concepts/configuration/secret.md:36-49`). Configure a provider other than `identity` first (`tasks/administer-cluster/encrypt-data.md:53-73`), then rewrite existing Secrets (`tasks/administer-cluster/encrypt-data.md:590-608`). This does not protect Git or authorized API reads (inference).
- **RBAC:** prefer namespace-level bindings and avoid wildcards (`concepts/security/rbac-good-practices.md:26-39`). `list` and `watch` reveal contents just as `get` does (`concepts/security/rbac-good-practices.md:93-98`).
- **Pod creation:** anyone who can create Pods or Deployments in a namespace can read any Secret there (`concepts/configuration/secret.md:36-41`) and use its service accounts' access (`concepts/security/rbac-good-practices.md:100-108`). Separate trust levels by namespace.

## 9. Storage

**Changing the class policy should not alter existing PVs.** This is an inference: dynamically provisioned PVs inherit the policy, and the docs say an unsuitable PV must itself be edited or patched after creation (`concepts/storage/persistent-volumes.md:203-210`). The supplied docs do not establish whether the class field can be edited in place.

- **Delete** (the default) removes the PV and backing asset where the plugin supports it.
- **Retain** keeps a "released" PV that needs manual reclamation (`concepts/storage/persistent-volumes.md:185-210`).

**Deletion paths:** deleting a PVC triggers the PV's reclaim policy. Deleting or scaling down a StatefulSet retains PVCs by default. `persistentVolumeClaimRetentionPolicy` can change that, and the page requires the `StatefulSetAutoDeletePVC` feature gate (`concepts/workloads/controllers/statefulset.md:387-421`).

**Configuration:** use `Retain` for the database and patch existing PVs. Use `WaitForFirstConsumer` where storage is topology-constrained and the CSI driver supports it (`concepts/storage/storage-classes.md:177-200`). `Retain` is not a backup (inference).

## 10. Prioritized checklist

**P0: before production**
1. Remove Secrets from Git, rotate them, enable encryption, rewrite stored Secrets and audit RBAC, including Pod creation.
2. Inspect each database PV; patch to `Retain` and test a restore.
3. Set `maxUnavailable: 0`, `maxSurge: 1`, and HPA `minReplicas` ≥ 6.
4. Set CPU requests and verify the metrics API.

**P1: staging**

5. Measure worst-case startup, then set the probes.
6. Roll out under long-request load; tune drain and grace period.
7. Introduce default-deny with allow rules; test permitted and forbidden paths, including DNS.
8. Apply zone spreading.

**P2: failure tests**

9. Drain a node, kill a node and simulate zone loss separately.
10. Load-test scaling with slow and unready Pods.

**Not guaranteed by these documents:**
- requests finish within any chosen grace period;
- four or five replicas can carry peak load;
- surge or replacement Pods will have capacity in the surviving zones;
- the installed CNI enforces policies as intended;
- the database fails over across zones, stays consistent or can be restored;
- external load balancers and clients drain or retry correctly.

**Approve once P0 is complete and the P1 and P2 tests meet agreed service objectives.**