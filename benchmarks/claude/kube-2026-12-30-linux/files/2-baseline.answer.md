# Decision memo: production API on Kubernetes v1.32

**Decision: do not approve as proposed.** Approve after the changes below. Paths are relative to `docs/`.

**[G]** documented behaviour or guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs, including my inferences.

## 1. Disruption budget

**No. `minAvailable: 5` limits evictions; it does not guarantee availability.**

- **Node failure [G]:** PDBs cannot prevent it, though the lost Pods count against the budget (`concepts/workloads/pods/disruptions.md:130-131`; `tasks/run-application/configure-pdb.md:148-155`).
- **Node drain [G]:** Evictions proceed only if five healthy Pods remain, so a drain may block. **[P]** Tools must use the Eviction API; direct deletion bypasses PDBs (`disruptions.md:62-65,107-116`; `configure-pdb.md:131-132`).
- **Rolling update [G]:** Deployments are not limited by PDBs (`disruptions.md:133-136`). `maxUnavailable: 2` therefore permits four available Pods.

**[C]** Use `maxUnavailable: 0`, `maxSurge: 1` and a tested `minReadySeconds` (`concepts/workloads/controllers/deployment.md:1189-1211,1323-1328`). **[P]** This needs spare capacity, including for terminating Pods (`deployment.md:327-332`).

**[C]** Prefer PDB `maxUnavailable: 1`, which follows autoscaling. If HPA scaled to five, `minAvailable: 5` would block all voluntary evictions (`configure-pdb.md:157-161,174-176`).

## 2. Zone spreading

**[C]** Target 2/2/2 with `maxSkew: 1` and `topologyKey: topology.kubernetes.io/zone`. Add a softer `kubernetes.io/hostname` constraint.

- **`maxSkew` [G]:** With `DoNotSchedule`, it caps the difference between the target zone's matching Pods and the global minimum.
- **`topologyKey` [G]:** It names the node label that defines a domain. **[P]** Nodes need consistent labels.
- **`DoNotSchedule` [G]** leaves violating Pods pending; **`ScheduleAnyway`** only prefers lower skew.

Sources: `concepts/scheduling-eviction/topology-spread-constraints.md:82-93,117-126,256-260,292-295`.

**Zone loss:** Four Pods survive. By default, Pods stay bound to failed nodes for five minutes (`concepts/scheduling-eviction/taint-and-toleration.md:274-282`). Then:

- **[N, inference]** If the failed zone's nodes still count, its minimum can fall to zero, so `DoNotSchedule` blocks a third Pod elsewhere. Taints are ignored by default; `nodeTaintsPolicy: Honor` excludes untolerated tainted nodes (`topology-spread-constraints.md:179-185`).
- If the nodes disappear, so does the domain, but `minDomains: 3` would make the minimum zero (`:107-115,614-619`).

**[C]** I recommend `ScheduleAnyway` if recovery matters more than strict balance. Use `DoNotSchedule` only after a zone-loss test. Neither rebalances Pods after removals (`:605-611`).

## 3. Probes

**[C]**

- **Startup:** Same low-cost endpoint as liveness, with `failureThreshold × periodSeconds` above worst-case startup.
- **Readiness:** Can this Pod serve? Include strictly required dependencies.
- **Liveness:** Detect only unrecoverable failure. I would exclude the database, so an outage does not restart every replica.

**[G]**

- Liveness and readiness probes begin only after startup succeeds.
- Failed readiness removes the Pod from Service endpoints but leaves the container running.
- Startup or liveness failure at the threshold kills the container, subject to restart policy.

Sources: `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-47,311-347,412-422`; `concepts/workloads/pods/pod-lifecycle.md:479-497,524-528`.

**[N]** Correct thresholds, and how quickly every client stops sending.

## 4. Termination

1. Deletion records the grace period, and **the clock starts before `preStop`** (`reference/kubernetes-api/workload-resources/pod-v1.md:1008`).
2. `preStop` runs, then TERM goes to each container's process 1. An overrunning hook gets one two-second extension.
3. Concurrently, the control plane updates EndpointSlices. Terminating endpoints may remain listed, but with `ready: false`; `serving` shows actual readiness.
4. At expiry, remaining processes receive SIGKILL.

Sources: `pod-lifecycle.md:584-645`; `concepts/services-networking/endpoint-slices.md:93-115`.

**Exceptions:** `publishNotReadyAddresses` keeps `ready` true (`endpoint-slices.md:96-98`). With traffic policy `Local`, kube-proxy may forward to terminating endpoints when all local ones are terminating (`reference/networking/virtual-ips.md:623-634`).

**No, 30 seconds does not guarantee completion.** It is the default time limit, shared with `preStop`. **[C]** Set it above `preStop` time + longest accepted request + margin, and have the application stop accepting work and drain on TERM. **[N]** Application signal handling and load-balancer drain timing.

## 5. Resources and HPA inputs

**[G]**

- **CPU request:** Informs scheduling and typically sets relative weight under contention.
- **CPU limit:** Enforced by throttling; runtimes do not kill containers for excessive CPU use.
- **Memory limit:** Enforced reactively by OOM kills, so an overrun may not be killed immediately.

Sources: `concepts/configuration/manage-resources-containers.md:43-53,232-276`.

**[P]** Utilization is a percentage of the request. If any container lacks a CPU request, the Pod's utilization is undefined and HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`). However, a limit without a request is normally copied into the request (`manage-resources-containers.md:63-67`).

**[C]** Set CPU requests on every container, including sidecars. Set memory requests and limits from measurements. Use CPU limits only if throttling is acceptable.

## 6. HPA behaviour

**[P]** The `metrics.k8s.io` API must be available, usually through Metrics Server (`horizontal-pod-autoscale.md:113-118`).

**[G]**

- **Missing metrics:** Assumed to be 100% of target when scaling down and 0% when scaling up.
- **Not-yet-ready Pods:** Set aside for CPU, then counted as 0% when scaling up.
- **Downscale:** Uses the highest recommendation from the last five minutes by default.

**Example:** Four ready Pods at 90% against a 60% target give a raw ratio of 1.5. Counting two unready Pods as 0% gives 60%, a ratio of 1.0, and no scaling.

Results also differ from the raw ratio because of the default 0.1 tolerance, rounding up, multiple metrics, rate policies and replica bounds. Status reports the original, unadjusted average.

Sources: `horizontal-pod-autoscale.md:135-218,344-348,455-486`.

**[C]** Set `minReplicas: 6`, and omit `.spec.replicas` from the Deployment manifest (`deployment.md:1135-1140`). Review the 30-second readiness and five-minute CPU initialization settings against startup time (`horizontal-pod-autoscale.md:167-178`).

## 7. Networking

**[P]** The network plugin must enforce NetworkPolicy; otherwise the objects have no effect.

**[G]** Ingress and egress isolation are independent. Policies are additive, with no ordering or explicit deny. A Pod-to-Pod connection needs permission from source egress **and** destination ingress wherever each is isolated. Replies are implicitly allowed.

Sources: `concepts/services-networking/network-policies.md:45-81,459-460`.

**[C]** Apply default-deny in both directions (`:254-262`), then allow:

- approved clients → API port;
- API → database port, plus matching database ingress;
- API → cluster DNS on UDP and TCP 53, plus DNS-side ingress if isolated (`concepts/security/multi-tenancy.md:217-220`; `tasks/administer-cluster/dns-debugging-resolution.md:166-174`).

**[N]** `ipBlock` behaviour after address rewriting, and the effect on existing connections, vary by implementation (`network-policies.md:196-206,464-472`).

## 8. Secrets

**No. Base64 is encoding, not protection:** the docs call one such value "obscured but not secret" (`concepts/configuration/secret.md:306-307`). Treat credentials already in Git as exposed: rotate them and stop committing them. That is my judgement; the cited pages do not cover Git remediation.

- **Encryption at rest [G]:** Secrets are unencrypted in etcd by default. **[C]** Configure a non-`identity` provider first, preferably KMS v2. Then rewrite existing Secrets, because encryption applies on write (`tasks/administer-cluster/encrypt-data.md:55-73,277-296,523-607`). This does not protect Git or authorized API reads.
- **RBAC [C]:** Use namespaced, minimal roles. `list` and `watch` also reveal contents (`concepts/security/rbac-good-practices.md:27-36,95-98`).
- **Pod creation [G]:** Anyone who can create Pods or Deployments in a namespace can read its Secrets, and can use its service accounts (`secret.md:38-40`; `rbac-good-practices.md:102-108`). Separate trust levels by namespace.

## 9. Storage

**Changing the class does not update existing PVs.** Dynamic PVs inherit the policy at creation, defaulting to `Delete`; afterwards the PV itself must be edited or patched (`concepts/storage/persistent-volumes.md:203-210`; `concepts/storage/storage-classes.md:126-135`). **[N]** I found nothing confirming that a class's policy can be edited in place.

After PVC deletion:

- **`Retain`:** The PV becomes "released", its data remains, and reclamation is manual.
- **`Delete`:** With plugin support, the PV and backing storage are removed.

Deletion of an in-use PVC is postponed (`persistent-volumes.md:133-136,185-210`).

**StatefulSet deletion or scale-down is different:** PVCs are retained by default. With `whenDeleted` or `whenScaled: Delete`, PVCs are removed, and the PV policy then applies. The page lists a feature-gate prerequisite (`concepts/workloads/controllers/statefulset.md:52-54,387-423,438-445`).

**[C]** Use `Retain` for database PVs. For zonal storage, consider `WaitForFirstConsumer` (`storage-classes.md:177-191`). **[N]** `Retain` is not a backup.

## 10. Prioritized rollout and validation

**P0: before production**

1. Rotate the Git credentials; enable and verify encryption; restrict Secret and workload-creation rights (Q8).
2. Patch existing database PVs to `Retain`; test a restore (Q9).
3. Confirm policy enforcement. Stage DNS, client and database allows with default-deny, and test permitted and denied paths (Q7).
4. Measure startup, request duration and resource use; set probes, grace period and requests (Q3–5).

**P1: availability**

5. Apply the rollout, PDB, HPA and spread settings (Q1, 2, 6).
6. Under load, test a rollout, a drain, a node loss and a zone loss. Check errors, pending Pods and allowed disruptions.
7. Test HPA with slow-starting Pods and missing metrics.

**P2: ongoing**

8. Alert on stalled rollouts, OOM kills, throttling and unavailable metrics. Review RBAC periodically.

**Limits needing application or cluster validation**

- Whether long requests finish within the chosen grace period.
- Whether four, or even five, Pods can carry peak load.
- Whether surviving zones have capacity, and replacements schedule there.
- Whether the database tolerates HPA-driven connection growth, failover and restore.
- Whether the network plugin, load balancer and storage driver behave as required.