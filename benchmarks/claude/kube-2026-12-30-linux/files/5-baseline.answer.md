# Decision memo: production API design review (Kubernetes v1.32)

**Decision: do not approve as proposed.** The rollout setting contradicts the availability target, 30 seconds is unproven for long requests, and base64 in Git is not protection.

Paths are relative to `docs/`. **[G]** documented behaviour, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs, **[I]** my inference.

## 1. PDB

No, the PDB does not guarantee five available replicas.

- **Node failure:** [G] PDBs cannot prevent involuntary disruptions, though these count against the budget (`concepts/workloads/pods/disruptions.md:130-131`). A budget "does not truly guarantee" the count (`tasks/run-application/configure-pdb.md:148-155`).
- **Drain:** [G] Evictions proceed only if five healthy Pods remain (`configure-pdb.md:131-132`). [P] Tools must use the Eviction API, because direct deletion bypasses PDBs (`disruptions.md:62-65,107-109`).
- **Rolling update:** [G] Deployments are not limited by PDBs (`disruptions.md:133-136`). `maxUnavailable: 2` therefore permits four available.

[C] Use `maxUnavailable: 0`, `maxSurge: 1`, and a nonzero `minReadySeconds` (`concepts/workloads/controllers/deployment.md:1189-1211,1323-1328`). [P] This needs spare capacity, and terminating Pods consume extra resources (`deployment.md:327-332`).

[C] Prefer PDB `maxUnavailable: 1`. It equals `minAvailable: 5` at six replicas and tracks scaling (`configure-pdb.md:174-176`). Set the HPA minimum to six; at five replicas, `minAvailable: 5` blocks drains (`configure-pdb.md:157-161`).

## 2. Zone spreading

[C] Target 2/2/2 with `maxSkew: 1`, `topologyKey: topology.kubernetes.io/zone`, and a selector matching the Pod labels. Add `matchLabelKeys: [pod-template-hash]` so each revision spreads separately.

- [G] `topologyKey` names the node label that defines domains. With `DoNotSchedule`, `maxSkew` caps the difference between the target domain and the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:82-93,117-148`).
- [G] `DoNotSchedule` leaves violating Pods pending. `ScheduleAnyway` only prefers lower skew (`topology-spread-constraints.md:124-126,292-295`).
- [P] Nodes need consistent zone labels (`topology-spread-constraints.md:256-260`).

**Zone loss:** four replicas remain. By default, Pods stay bound to failed nodes for five minutes (`concepts/scheduling-eviction/taint-and-toleration.md:274-282`). [I] If the failed zone still counts as an empty domain, the minimum is zero and `DoNotSchedule` blocks a third Pod in either healthy zone. Taints are ignored in skew calculations by default (`topology-spread-constraints.md:179-185`). `minDomains: 3` can cause the same block after the zone's nodes disappear (`topology-spread-constraints.md:109-112`).

[C] I recommend `ScheduleAnyway` if recovering capacity matters more than strict balance. Neither mode rebalances after Pods are removed (`topology-spread-constraints.md:607-611`).

## 3. Probes

- **Startup:** [C] Use the liveness endpoint, with `failureThreshold × periodSeconds` above worst-case startup. [G] Other probes wait until it succeeds; exhausting it kills the container, subject to `restartPolicy` (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **Readiness:** [G] Failure removes the Pod from Service endpoints, but the container keeps running (`concepts/workloads/pods/pod-lifecycle.md:485-490`; `configure-liveness-readiness-startup-probes.md:419-422`).
- **Liveness:** [G] Reaching the failure threshold triggers a restart (`configure-liveness-readiness-startup-probes.md:412-418`). [C] Check only unrecoverable process failure, since poor liveness probes can cause cascading failures (`configure-liveness-readiness-startup-probes.md:37-48`).

Readiness may check required back ends (`pod-lifecycle.md:524-528`). [I] A database outage could then make every replica unready at once.

## 4. Termination

1. [G] Deletion starts the grace period, and the countdown begins **before** `preStop` (`reference/kubernetes-api/workload-resources/pod-v1.md:1008`).
2. [G] `preStop` runs, then SIGTERM is sent. A hook still running at expiry gets one two-second extension (`pod-lifecycle.md:591-610`).
3. [G] Endpoint evaluation happens concurrently. Terminating endpoints report `ready: false`, while `serving` tracks actual readiness (`pod-lifecycle.md:612-632`). `publishNotReadyAddresses` is an exception (`concepts/services-networking/endpoint-slices.md:93-98`).
4. [G] At expiry, remaining processes receive SIGKILL (`pod-lifecycle.md:636-639`).

**30 seconds is not guaranteed to finish requests.** [C] Set the period above `preStop` time plus the longest supported request plus margin. [N] The docs do not establish that your application drains on SIGTERM or how quickly external load balancers react.

## 5. Resources

- **CPU request:** [G] Used for scheduling, and typically as a weight under contention (`concepts/configuration/manage-resources-containers.md:232-241,255-257`).
- **CPU limit:** [G] Enforced by throttling; runtimes do not kill containers for CPU use (`manage-resources-containers.md:43-46,275-276`).
- **Memory limit:** [G] Enforced reactively by OOM kills, so an overage may not be fatal immediately (`manage-resources-containers.md:48-53`).
- **HPA:** [G] If any container lacks the relevant request, Pod CPU utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`). If only a limit is set, Kubernetes copies it as the request (`manage-resources-containers.md:63-67`).

[C] Set CPU and memory requests on every container, including sidecars. Load-test any CPU limit, because throttling could lengthen startup and draining [I].

## 6. HPA

- [G] Pods with missing metrics are assumed to use 100% of target on scale-down and 0% on scale-up. Not-yet-ready Pods count as 0% on scale-up (`horizontal-pod-autoscale.md:160-191`).
- [G] If the recalculated ratio reverses direction or falls within tolerance (default 0.1), nothing happens (`horizontal-pod-autoscale.md:145-147,193-197`).
- [G] Downscaling uses the highest recommendation from the last **five minutes** by default (`horizontal-pod-autoscale.md:213-218`). Rate policies also constrain changes (`horizontal-pod-autoscale.md:461-486`).

**Example [I]:** six Pods, 60% target, four ready at 90%, two unready. The raw ratio suggests nine replicas; counting the unready Pods as zero averages 60%, so no scaling occurs. Slow startup can therefore delay scale-up.

[P] The metrics API must be available (`horizontal-pod-autoscale.md:352-361`). Remove `spec.replicas` from the manifest using the documented migration, since careless removal can drop the Deployment to one Pod (`horizontal-pod-autoscale.md:564-589`).

## 7. Networking

[C] Apply default-deny for ingress and egress, then allow:

- clients → API port
- API → database port, plus matching database ingress
- API → cluster DNS on UDP and TCP 53

[G] Ingress and egress isolation are independent, policies are additive, and both the source's egress and the destination's ingress must allow a connection (`concepts/services-networking/network-policies.md:51-81`). Default-deny egress blocks DNS unless it is allowed [I]; the sample DNS Service exposes 53/UDP and 53/TCP (`network-policies.md:254-262`; `tasks/administer-cluster/dns-debugging-resolution.md:165-174`).

[P] Without a supporting network plugin, policies have **no effect** (`network-policies.md:45-49`). [N] The effect on existing connections is implementation-defined (`network-policies.md:464-472`).

## 8. Secrets

No. The docs call a base64 credential "obscured but not secret" (`concepts/configuration/secret.md:305-307`). [I] Treat committed values as exposed: rotate them and remove them from Git.

- **Encryption at rest:** [G] Secrets are unencrypted in etcd by default (`secret.md:35-40`). [C] Prefer KMS v2; local keys do not protect against host compromise (`tasks/administer-cluster/encrypt-data.md:277-295,315-335`). Rewrite existing Secrets after enabling it (`encrypt-data.md:590-607`). This does not protect copies in Git [I].
- **RBAC:** [C] Use namespace-scoped, minimal roles. `list` and `watch` reveal contents just as `get` does (`concepts/security/rbac-good-practices.md:25-36,93-98`).
- **Pod creation:** [G] Anyone who can create Pods or Deployments in a namespace can read its Secrets and use its service accounts' access (`secret.md:38-40`; `rbac-good-practices.md:100-108`).

## 9. Storage

**Changing the class does not protect existing PVs.** Dynamically provisioned PVs inherit the policy at creation; otherwise the PV itself must be edited or patched (`concepts/storage/persistent-volumes.md:205-210`; `concepts/storage/storage-classes.md:128-132`). [N] These passages do not say whether a class's `reclaimPolicy` can be edited in place.

| Action | Result |
|---|---|
| Delete PVC, PV is `Retain` | PV and data remain; manual reclamation (`persistent-volumes.md:185-199`) |
| Delete PVC, PV is `Delete` | PV and backing storage removed where supported (`persistent-volumes.md:201-207`) |
| Delete or scale down StatefulSet | PVCs retained by default (`concepts/workloads/controllers/statefulset.md:52-54,413-423`) |

`whenDeleted` or `whenScaled: Delete` removes PVCs, after which the PV policy applies (`statefulset.md:397-411,438-445`). [C] Patch database PVs to `Retain`. `Retain` is not a backup [I].

## 10. Prioritized checklist

**Before launch**
1. Rotate Secrets, remove them from Git, enable encryption, and restrict Secret and workload-creation rights.
2. Patch and verify each database PV's policy; test a restore.
3. Apply the rollout, PDB, and HPA-minimum changes.
4. Set requests, probes, and a measured grace period.
5. Confirm plugin enforcement, then stage DNS and database allows with default-deny.

**Validate in staging**
1. Roll out under load; confirm availability never falls below six.
2. Drain a node, then separately fail one.
3. Remove a zone; check for pending Pods and whether four replicas carry peak load.
4. Terminate Pods during the longest requests.
5. Spike load during slow startup; observe HPA lag.
6. Test both allowed and denied connections.

**Not guaranteed by these documents**
- Long requests finishing, or clients retrying safely.
- Four replicas, or the surviving zones, having enough capacity.
- The network plugin enforcing policy, and its handling of live connections.
- Database failover, consistency, backups, and connection limits as the API scales.
- The storage driver's deletion and cross-zone behaviour.