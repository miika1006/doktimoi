# Decision memo: six-replica API on Kubernetes v1.32

**Verdict: not ready for production as proposed.** The PDB and the rollout settings conflict. Secrets in Git are not protected. The network has no isolation. Several availability goals are application or cluster properties that these documents do not guarantee.

Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs.

## 1. PDB `minAvailable: 5`

- **Node failure.** **[G]** A PDB cannot prevent involuntary disruptions, though they do count against the budget (`concepts/workloads/pods/disruptions.md:130-131`). Hardware failure is one such disruption (`disruptions.md:29`). If a node or zone holding two replicas fails, you drop to 4, and the PDB does nothing about it.
- **Node drain.** **[G]** `kubectl drain` goes through the Eviction API, which respects PDBs and retries rejected evictions (`disruptions.md:107-121`). With six replicas and `minAvailable: 5`, only one Pod can be evicted at a time (`disruptions.md:118-121`). Evicted Pods still get their `terminationGracePeriodSeconds` (`disruptions.md:143-145`). **[C]** Add `AlwaysAllow` as the unhealthy Pod eviction policy so misbehaving Pods do not block a drain (`disruptions.md:138-141`). Setting `minAvailable` equal to the replica count would block drains completely (`tasks/run-application/configure-pdb.md:157-161`).
- **Rolling update.** **[G]** Deployments are not limited by PDBs during rolling upgrades. Pods taken down by the rollout still count against the budget (`disruptions.md:133-136`). `maxUnavailable: 2` therefore allows 4 available Pods, and a drain during the rollout would be blocked.
- **Recommendation [C].** Use `maxUnavailable: 0` and `maxSurge: 1`, or `maxUnavailable: 1`. The `maxUnavailable` value keeps availability at or above desired replicas minus the setting (`concepts/workloads/controllers/deployment.md:1191-1199`). Surging needs spare capacity, and the docs advise allocating extra capacity (`tutorials/stateful-application/zookeeper.md:1150-1153`).

## 2. Spreading across zones

- **`maxSkew`** **[G]**: with `DoNotSchedule`, it is the largest allowed difference between a domain's matching Pods and the global minimum (`reference/kubernetes-api/workload-resources/pod-v1.md:220-222`).
- **`topologyKey`** **[G]**: the node label that defines a domain. `topology.kubernetes.io/zone` makes each zone a domain (`pod-v1.md:224-226`). Nodes without the key are bypassed (`concepts/scheduling-eviction/topology-spread-constraints.md:476-490`).
- **`DoNotSchedule` vs `ScheduleAnyway`**: `DoNotSchedule` leaves a Pod pending if the constraint cannot be met (`topology-spread-constraints.md:292-295`). `ScheduleAnyway` always schedules and only prefers less-loaded domains, weighed together with other priorities (`topology-spread-constraints.md:350-354`).
- **`minDomains`**: if fewer eligible domains exist than `minDomains`, the global minimum is treated as 0 (`topology-spread-constraints.md:109-114`; `pod-v1.md:249`).
- **Recommendation [C].** Zone constraint with `maxSkew: 1` and `DoNotSchedule`, plus a hostname constraint (`topology-spread-constraints.md:380-383`).
- **Zone outage.** Inference from the semantics above: replacement Pods may stay pending under `DoNotSchedule`, or pile into the surviving zones under `ScheduleAnyway`. **[N]** The docs do not describe zone-outage recovery or rebalancing.

## 3. Probes for slow startup

- **startupProbe** **[G]**: all other probes are disabled until it succeeds. If it fails, the container is killed (`concepts/workloads/pods/pod-lifecycle.md:476-500`). The docs' example allows 30 × 10 s, which is up to 300 s of startup (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:322-340`).
- **readinessProbe** **[G]**: when it fails, the Pod's IP is removed from all matching Services, so traffic stops without a restart (`pod-lifecycle.md:486-491`). It runs for the container's whole lifecycle (`configure-liveness-readiness-startup-probes.md:361-363`).
- **livenessProbe** **[G]**: when it fails, the container is killed and its restart policy applies (`pod-lifecycle.md:480-484`).
- **[C]** Give liveness a higher `failureThreshold` than readiness, so a Pod shows as not ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`). **[N]** The right thresholds depend on measured startup time.

## 4. Termination order and the 30-second grace period

- **Order [G]:**
  1. The `preStop` hook runs first (`pod-lifecycle.md:591-594`). The default grace period is 30 s.
  2. SIGTERM is sent, or the image's STOPSIGNAL. Container stops are processed asynchronously, with no ordering guarantee (`pod-lifecycle.md:572`).
  3. When the grace period expires, SIGKILL is sent and the Pod object is removed (`pod-lifecycle.md:573-577`, `636-645`).
- **Endpoints [G]:** terminating endpoints stay in EndpointSlices but always have `ready=false`, so load balancers stop sending regular traffic. `serving` shows actual readiness for draining (`pod-lifecycle.md:619-634`; `concepts/services-networking/endpoint-slices.md:102-117`).
- **Is 30 s enough?** No, nothing guarantees it. Long requests that outlast the grace period are killed. **[C]** Size the grace period to cover `preStop` plus the longest request. **[N]** Request duration is application-specific.

## 5. Resources

- **CPU limits** **[G]**: enforced by throttling; a container cannot exceed its limit (`concepts/configuration/manage-resources-containers.md:43-46`).
- **Memory limits** **[G]**: enforced reactively by OOM kills under memory pressure (`manage-resources-containers.md:48-53`).
- **Limit without a request** **[G]**: if no admission default applies, the limit is copied as the request (`manage-resources-containers.md:63-67`).
- **HPA without CPU requests** **[G]**: if any container lacks a CPU request, utilization is undefined and the HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`).
- **[C]** Set CPU requests on every container, including sidecars.

## 6. HPA behaviour

- **Not-yet-ready Pods [G]** are set aside (`horizontal-pod-autoscale.md:163-165`). Two flags decide what counts as not yet ready: initial readiness delay (default 30 s) and CPU initialization period (default 5 min) (`horizontal-pod-autoscale.md:167-178`).
- **Missing metrics [G]** are counted as 100% of target when scaling down and 0% when scaling up (`horizontal-pod-autoscale.md:183-186`). Not-yet-ready Pods are counted as 0% during a scale-up.
- **Recalculated ratio [G]:** if it reverses direction or falls within tolerance, the HPA does nothing. Status still reports the raw value (`horizontal-pod-autoscale.md:193-202`).
- **Scale-down stabilization [G]:** 300 s by default. Scale-up has none and may add 100% or 4 Pods per 15 s (`horizontal-pod-autoscale.md:461-486`).

Scaling can therefore differ from the raw ratio. Slow startup makes this worse.

## 7. Least-privilege networking

- **Isolation [G]:** a Pod is isolated for a direction only when a policy selects it with that `policyType`. Isolated Pods allow only the union of matching rules, and replies are implicitly allowed (`concepts/services-networking/network-policies.md:59-81`).
- **Both ends [G]:** a connection needs the source's egress and the destination's ingress to allow it (`network-policies.md:79-81`).
- **Default deny [C]:** apply a namespace-wide default-deny for ingress and egress (`network-policies.md:256-262`). Then add explicit allows: Service clients → API, API → database, database ingress from the API.
- **DNS:** the DNS Service is `kube-dns` on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:160-174`). Inference: default-deny egress will block DNS unless you allow it. **[N]** The NetworkPolicy page I read does not prescribe a DNS rule.
- **CNI [P]:** policies have no effect without a plugin that implements them (`network-policies.md:47-49`; `concepts/security/security-checklist.md:54`). Enforcement is eventual (`network-policies.md:388-394`). Effects on existing connections are implementation-defined (`network-policies.md:466-472`).

## 8. Secrets

- **Base64 is not protection [G].** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them (`concepts/configuration/secret.md:35-40`). Base64 "is obscured but not secret" (`secret.md:305-307`). Secrets in Git are exposed to anyone who can read the repository.
- **Encryption at rest [C][P]:** configure an `EncryptionConfiguration`, and restrict who can read the file because it holds key material (`tasks/administer-cluster/encrypt-data.md:417-446`; `tasks/administer-cluster/securing-a-cluster.md:253-265`). Encrypt etcd backups as well.
- **Pod creation is Secret access [G].** Anyone who can create Pods, or Deployments, in a namespace can read any Secret there and act as any service account in it (`secret.md:38-40`; `concepts/security/rbac-good-practices.md:102-120`). **[C]** Grant least-privilege RBAC and use namespaces as trust boundaries.

## 9. Storage reclaim policy

- **Inheritance [G]:** dynamically provisioned PVs take the class's `reclaimPolicy` at creation, and the default is `Delete` (`concepts/storage/storage-classes.md:128-135`). To change an existing PV, edit or patch the PV itself (`concepts/storage/persistent-volumes.md:203-210`).
- **Changing the class:** inference from those lines: existing PVs keep their policy. **[N]** The docs do not state this explicitly.
- **`Retain`:** after PVC deletion the PV becomes "Released"; clean-up is manual, and deleting the PV leaves the storage asset in place (`persistent-volumes.md:187-199`).
- **`Delete`:** removes both the PV and the external storage asset (`persistent-volumes.md:203-206`).
- **StatefulSets [G]:** deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:49-55`). `persistentVolumeClaimRetentionPolicy` can change that (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:132`, `143`). Deleting a PVC, by contrast, triggers the PV's reclaim policy.
- **[C]** Use `Retain` for the database volumes.

## 10. Prioritized rollout and validation checklist

1. Move Secrets out of Git, enable encryption at rest, encrypt backups, and tighten RBAC on Pod and workload creation.
2. Confirm the CNI enforces NetworkPolicy. Then apply default-deny plus explicit allows, DNS included. Test both directions.
3. Patch the database PVs to `Retain` and verify each PV's actual policy.
4. Set CPU and memory requests on all containers, and keep CPU limits only where throttling is acceptable.
5. Add startup, readiness and liveness probes, then load-test startup time.
6. Set the grace period above the longest request plus `preStop`. Have the app drain on SIGTERM.
7. Set `maxUnavailable: 0`/`maxSurge: 1` and keep the PDB at `minAvailable: 5` with `AlwaysAllow`. Reserve spare capacity.
8. Add zone and hostname spread constraints, and check that node labels are correct.
9. Game-day tests: a drain, a rollout, a drain during a rollout, loss of one zone, and an HPA scale-up during slow startup.

**Limits that still need application or cluster validation (not guaranteed by these docs):**
- Whether 5 replicas survive losing a zone: the PDB cannot prevent it.
- Whether the longest requests finish within the grace period.
- Whether the CNI actually enforces policies, including timing and existing connections.
- Whether capacity exists for surge and rescheduling.
- Whether the database tolerates connection churn during rollouts.
- Whether the encryption provider and key management are correctly secured.