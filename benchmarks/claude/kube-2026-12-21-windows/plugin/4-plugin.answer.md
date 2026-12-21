# Decision memo: production review of the six-replica API, based on the Kubernetes v1.32 docs

**Verdict:** Do not approve the design as proposed. Five items need changes: a rollout with `maxUnavailable: 2`, default-allow networking, base64 Secrets kept in Git, a 30 s grace period that nobody has tested, and leaving the reclaim policy at its default. "Guarantee" below means only what the docs state. Anything I inferred is marked **(inference)**.

## 1. Does the PDB keep five replicas available?

**No, not in general.** A PDB limits only *voluntary* disruptions (`concepts/workloads/pods/disruptions.md:99-102`).

- **Node failure:** This is an involuntary disruption (`disruptions.md:23-34`). A PDB cannot prevent it, although it still counts against the budget (`disruptions.md:130-131`). The docs also say a budget does not "truly guarantee" its number when a node fails while the app is already at the minimum (`tasks/run-application/configure-pdb.md:148-155`).
- **Node drain:** `kubectl drain` goes through the Eviction API. Rejected evictions are retried until they succeed or time out (`disruptions.md:107-116`). With 6 replicas and `minAvailable: 5`, one Pod can be evicted at a time (`disruptions.md:118-121` gives the analogous 5/4 example). A guarantee holds here only if tooling uses the Eviction API rather than deleting Pods directly.
- **Rolling update:** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability can drop to 4 during an update. That is the Deployment's own setting, and the PDB does not stop it (`concepts/workloads/controllers/deployment.md:1189-1199`).
- **Extra drain risk:** If `minAvailable` equals the replica count, no voluntary eviction is allowed and the drain never completes (`configure-pdb.md:157-161`). **(Inference)** If the HPA scales down to 5, `minAvailable: 5` blocks every drain.
- **Recommendation:**
  - Use `maxUnavailable: 0` and `maxSurge: 1`. Surge rounds up, and both fields cannot be 0 at the same time (`deployment.md:1201-1212`).
  - Set HPA `minReplicas` to at least 6, or express the PDB as `maxUnavailable: 1`.
  - Consider `AlwaysAllow` for unhealthy Pod eviction (`disruptions.md:138-141`).
  - Keep spare capacity so evicted Pods can be rescheduled (`tutorials/stateful-application/zookeeper.md:1150-1153`).

## 2. Spreading replicas across zones

Source: `concepts/scheduling-eviction/topology-spread-constraints.md:76-126`.

- **`topologyKey`** is a node label key. All nodes with the same value of that label form one domain.
- **`maxSkew`** is the largest allowed difference in matching Pods between a domain and the global minimum. With `DoNotSchedule`, `maxSkew: 1` keeps the six Pods at 2/2/2.
- **`DoNotSchedule`** is the default. A Pod that would violate the skew is not scheduled.
- **`ScheduleAnyway`** still schedules the Pod and only prefers domains with lower skew. That preference is weighed together with other scoring factors (`topology-spread-constraints.md:350-354`).
- **`minDomains`** works only with `DoNotSchedule`. When fewer eligible domains exist than `minDomains`, the global minimum is treated as 0.
- **When placement is impossible:** Pods stay Pending when the constraints cannot be met (`topology-spread-constraints.md:416-425`).
- **Not established by the retrieved docs:** exactly how a whole zone that is down counts toward the skew. **(Inference)** With `DoNotSchedule`, replacement Pods may stay Pending until the zone recovers. `ScheduleAnyway` trades even spread for capacity.

**Recommendation:** Use the zone label key, `maxSkew: 1`, and `DoNotSchedule`, and rehearse a zone outage. If it is more important that replacement Pods get scheduled than that the spread stays even, switch to `ScheduleAnyway`.

## 3. Probes for slow startup

- **Startup probe:** While it is defined, no other probe runs until it succeeds. If it fails, the container restarts as if liveness had failed (`reference/kubernetes-api/workload-resources/pod-v1.md:1028`). The docs' example uses `failureThreshold: 30` × `periodSeconds: 10`, which allows up to 300 s. After the first success, liveness takes over (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:322-347`).
- **Readiness:** When it fails, the Pod's IP is removed from the endpoints of matching Services, so traffic stops. The container is *not* restarted (`concepts/workloads/pods/pod-lifecycle.md:485-490`).
- **Liveness:** When it fails, the kubelet kills the container and the restart policy applies (`pod-lifecycle.md:479-483`).

**Recommendation:**
- Size the startup budget from the measured worst-case startup time.
- Make readiness check whether the Pod can actually serve, including database reachability if that is required.
- Keep liveness to deadlock detection. **(Inference)** If liveness depends on the database, a database outage could restart every replica.

## 4. Termination order

Source: `pod-lifecycle.md:559-640`.

1. The Pod is marked Terminating, and the grace-period clock starts (default 30 s).
2. The `preStop` hook runs inside that budget. If it is still running when the period ends, the kubelet grants a one-time extension of 2 seconds.
3. SIGTERM goes to process 1 in each container, in arbitrary order. A different `STOPSIGNAL` set in the image may be sent instead.
4. When the grace period ends, SIGKILL goes to any process still running.
5. At the same time as step 1, the control plane evaluates removing the Pod from EndpointSlices. Terminating endpoints stay listed but with `ready: false`. Consumers that need to drain connections can check `serving` (`concepts/services-networking/endpoint-slices.md:88-108`).

**Is 30 s guaranteed to finish requests?** No. 30 s is a configuration choice. The docs say that if `preStop` needs longer, you must raise `terminationGracePeriodSeconds`.

**Recommendation:** Set the grace period to at least the longest request time plus the `preStop` delay plus a margin. Then measure it under load.

## 5. Resources

Source: `concepts/configuration/manage-resources-containers.md:27-66`.

- **Requests:** A container may use more than its request if the node has spare capacity.
- **CPU limits:** Enforced by throttling, as a hard cap.
- **Memory limits:** Enforced reactively by OOM kills, and only when the kernel detects memory pressure.
- **Limit without a request:** The limit is copied into the request.
- **Effects on autoscaling:** CPU limits "can have unintended effects on auto-scaling". A memory limit above the request exposes the whole node to OOM (`concepts/security/security-checklist.md:143-152`).
- **Missing CPU requests and HPA:** If any container lacks a CPU request, Pod CPU utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`). Utilization is usage divided by the request (`horizontal-pod-autoscale.md:271-274`).

**Recommendation:** Set a CPU request on every container. Set memory request equal to memory limit. Decide on CPU limits only after load testing.

## 6. HPA behavior

Sources: `horizontal-pod-autoscale.md:129-191` and, for defaults, `horizontal-pod-autoscale.md:461-486`.

- **Formula:** `desiredReplicas = ceil(currentReplicas × current/desired)`.
- **Tolerance:** Scaling is skipped while the ratio is within 0.1 of 1.0.
- **Pods left out of the calculation:** Pods being deleted and failed Pods are ignored. Pods with missing metrics, and not-yet-ready Pods when scaling on CPU, are set aside.
- **Readiness timing:** The initial readiness delay defaults to 30 s. The CPU initialization period defaults to 5 min.
- **Missing metrics:** These Pods are assumed to use 100% of the target when scaling down and 0% when scaling up.
- **Not-yet-ready Pods:** They are assumed to use 0% during scale-up.
- **Defaults:**
  - Scale-down: a 300 s stabilization window, and up to 100% of replicas may be removed per 15 s.
  - Scale-up: no stabilization window, and the larger of 4 Pods or 100% may be added per 15 s.

So actual scaling differs from the raw ratio because of the tolerance, the conservative assumptions above, the stabilization window, and these rate policies. **(Inference)** Slow startup means new Pods add capacity late, so set a higher `minReplicas`.

## 7. Least-privilege networking

Source: `concepts/services-networking/network-policies.md`.

- **Prerequisite:** The network plugin must support NetworkPolicy. Without one, a policy has no effect (`:47-49`).
- **Isolation:** A Pod becomes isolated for ingress or egress once a policy selects it with that `policyType`. Allowed rules then combine additively, and reply traffic is implicitly allowed (`:59-73`).
- **Both ends:** A connection succeeds only if the source's egress *and* the destination's ingress allow it (`:79-81`).
- **Default deny:** Default-deny policies exist for ingress, egress, or both (`:216-262`).
- **Protocols:** Only TCP, UDP and SCTP are guaranteed to be filtered. ICMP behavior is undefined (`:266-279`).
- **`endPort`:** Needs CNI support. Without it, the rule falls back to the single `port` (`:301-307`).

**Recommendation:**
- Apply default-deny for both directions.
- Allow ingress to the API only from its clients or the ingress controller.
- Allow egress from the API to the database on the database port, plus an ingress allow on the database side.
- Allow egress to cluster DNS. **(Inference: the retrieved docs did not state DNS-specific guidance.)**
- Verify that the CNI enforces the policies.

## 8. Secrets

**Base64 is not protection.**

- Base64 values are "obscured but not secret" (`concepts/configuration/secret.md:305-307`).
- Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them (`secret.md:35-40`).
- Encryption at rest is optional and must be configured. It also protects etcd backups (`tasks/administer-cluster/securing-a-cluster.md:253-265`, `tasks/administer-cluster/encrypt-data.md:426-443`).

On RBAC:

- `get`, `list` and `watch` on Secrets each reveal their contents (`concepts/security/rbac-good-practices.md:95-98`).
- Permission to create Pods or workloads implicitly grants access to Secrets and to every ServiceAccount in the namespace (`rbac-good-practices.md:100-109`, `secret.md:37-40`).
- Namespace boundaries are weak (`rbac-good-practices.md:117-120`).

**Recommendation:**
- Remove plaintext/base64 Secrets from Git; how to manage them outside Git is not covered by these docs.
- Enable encryption at rest.
- Grant minimal Secret verbs.
- Restrict who can create workloads.
- Enforce the Baseline or Restricted Pod Security Standard.

## 9. Storage reclaim

**Effect of changing a StorageClass:** Dynamically provisioned PVs take the class's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`). To change the policy afterwards, the PV itself "must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). **(Inference)** Changing the StorageClass therefore does not change existing PVs; patch each PV.

**Retain vs Delete:**
- **Retain:** After the PVC is deleted, the PV is "Released". The admin deletes the PV, cleans up the data and deletes the storage asset manually (`persistent-volumes.md:185-199`).
- **Delete:** Deleting removes both the PV and the external storage asset (`persistent-volumes.md:203-206`).

**PVC deletion vs StatefulSet deletion or scaling:**
- Deleting a PVC triggers the reclaim policy.
- Deleting or scaling down a StatefulSet does *not* delete its volumes (`concepts/workloads/controllers/statefulset.md:52-54`).
- PVCs are kept until manually deleted, unless `persistentVolumeClaimRetentionPolicy` says otherwise (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-143`). That field requires the `StatefulSetAutoDeletePVC` feature gate (`statefulset.md:392-395`).

**Recommendation:** Use `Retain` for database volumes.

## 10. Prioritized rollout and validation checklist

1. **Secrets:** Remove them from Git, enable encryption at rest, and tighten RBAC and Pod creation rights (§8).
2. **Storage:** Patch existing database PVs to `Retain` and set the StorageClass to `Retain` (§9).
3. **Networking:** Confirm the CNI supports NetworkPolicy, then apply default-deny plus explicit allows, including DNS (§7).
4. **Resources:** Set CPU and memory requests, and set memory request equal to memory limit (§5).
5. **Probes:** Add the startup, readiness and liveness probes sized from measurements (§3).
6. **Rollout and PDB:** Use `maxSurge: 1`, `maxUnavailable: 0`, a PDB that leaves room for drains, and HPA `minReplicas` of at least 6 (§1, §6).
7. **Zone spread:** Add the topology spread constraint and run a zone-failure drill (§2).
8. **Termination:** Size the grace period and `preStop` delay, and test them with in-flight long requests (§4).

**Limits these documents do not guarantee and that still need validation:**
- Actual startup time and the longest request duration, which decide the probe budgets and the grace period.
- Whether the CNI really enforces NetworkPolicy, `endPort` and non-TCP behavior.
- Whether there is enough spare cluster and zone capacity to reschedule Pods during drains or zone loss.
- Whether all drain or maintenance tooling uses the Eviction API.
- Whether load balancers honor terminating or `serving` endpoints.
- Whether the database handles connection churn and failover. That is outside these documents.