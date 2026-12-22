# Decision memo: API Deployment production design review (Kubernetes v1.32 docs)

**Verdict: do not approve as proposed.** Four items block approval: the PDB is set at 5 of 6 while rolling updates use maxUnavailable 2, the 30-second grace period is unproven, networking is default-allow, and Secrets are stored in Git as base64. Every claim below cites the local corpus under `docs/`. Each point is labelled as a **Guarantee** (the docs promise it), a **Config** (a choice the team makes), a **Prereq** (something that must already be in place) or **Not established** (the docs don't settle it).

## 1. PDB minAvailable: 5

- **Node failure:** this is an involuntary disruption. **Guarantee:** a PDB "cannot prevent" involuntary disruptions, though they "do count against the budget" (`concepts/workloads/pods/disruptions.md:130-131`). Five available replicas are not guaranteed.
- **Node drain:** `kubectl drain` uses the Eviction API, which respects the PDB and retries rejected evictions until they succeed or a timeout is reached (`disruptions.md:107-116`). With 6 replicas and a minimum of 5, only one pod can be evicted at a time (`disruptions.md:118-121`). **Config:** by default, a drain waits for unhealthy pods to become healthy. The docs recommend the `AlwaysAllow` unhealthy-pod eviction policy (`disruptions.md:138-141`). If the PDB allows zero evictions, the drain never completes (`tasks/run-application/configure-pdb.md:157-161`).
- **Rolling update:** Deployments "are not limited by PDBs when doing rolling upgrades". Rollout safety is set in the workload spec instead (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability can fall to 4, which is below the PDB minimum.
- **Recommendation (Config):** set `maxUnavailable: 0` or `1` with `maxSurge: 1` or `2`. maxUnavailable can't be 0 if maxSurge is also 0 (`concepts/workloads/controllers/deployment.md:1191-1199, 1203-1212`). `maxUnavailable: 0` keeps all 6 available during a rollout and matches the PDB.

## 2. Zone spreading

- `maxSkew` is required and must be greater than 0. With `DoNotSchedule`, it is the largest allowed gap between a domain's matching pods and the global minimum. With `ScheduleAnyway`, the scheduler only prefers placements that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:83-93`).
- Nodes without the `topologyKey` label are skipped. With `DoNotSchedule`, a pod that can't satisfy the constraint stays Pending (`topology-spread-constraints.md:292-295`). Conflicting constraints can also leave pods Pending (`:413-420`).
- **Recommendation (Config):** use `maxSkew: 1` and `topologyKey` set to the zone label, giving 2/2/2. Choose `DoNotSchedule` for strict spreading or `ScheduleAnyway` for capacity. Cluster defaults apply only to pods that define no constraints (`:503-507`).
- **Not established:** the retrieved text does not say whether pods rebalance when a zone fails or recovers. **Inference:** with `DoNotSchedule`, replacement pods may stay Pending, so a zone outage must be tested.

## 3. Probes

- **startupProbe:** "All other probes are disabled if a startup probe is provided, until it succeeds." If it fails, the kubelet kills the container (`concepts/workloads/pods/pod-lifecycle.md:492-497`). Set `failureThreshold × periodSeconds` to cover the worst-case startup time. The docs' example of 30 × 10 allows 300 s; after that the container is killed and the restartPolicy applies (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **readinessProbe:** when it fails, the pod's IP is removed from all matching Service endpoints. This is when traffic stops. Before the initial delay, readiness defaults to `Failure` (`pod-lifecycle.md:485-490`).
- **livenessProbe:** when it fails, the container is killed and restarted (`pod-lifecycle.md:479-483`). Use a higher failureThreshold than readiness, so a pod is marked not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`). Liveness should only signal unrecoverable failure such as a deadlock (`:37-41`).

## 4. Termination

The termination sequence is documented in `pod-lifecycle.md:565-631`:

1. The pod is marked Terminating, and the grace-period clock is recorded.
2. preStop runs within that grace period.
3. If preStop is still running when the period expires, the kubelet grants a single 2-second extension.
4. TERM is then sent to containers, in arbitrary order.
5. KILL is sent once the grace period has expired.

While the kubelet is shutting the pod down, the control plane evaluates whether to remove it from EndpointSlices. Terminating endpoints are kept but have `ready=false`, so load balancers stop sending them regular traffic. Draining logic can use the `serving` condition instead (`pod-lifecycle.md:608-631`; `concepts/services-networking/endpoint-slices.md:104-107`).

**Is 30 seconds enough? No guarantee.** 30 s is only the default. preStop time is counted inside it. If preStop needs longer, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:594-601`). Set it above the p99 request duration plus the preStop delay, and confirm by testing.

## 5. Resources

- A container may use more than its request (`concepts/configuration/manage-resources-containers.md:29-34`).
- A CPU limit is a hard limit enforced by throttling (`:43-46`).
- A memory limit is enforced reactively by OOM kills, and only under memory pressure (`:48-53`).
- **Effect on HPA:** if any container is missing a CPU request, the pod's CPU utilization is undefined and the HPA "will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-103`).
- **Config:** set CPU requests on every container, including sidecars.
- Utilization is summed per pod, so one hot container can be hidden (`:257-281`).

## 6. HPA behaviour

- **Missing metrics:** the HPA assumes 100% of target when scaling down and 0% when scaling up.
- **Not-yet-ready pods:** they are treated as 0% when scaling up.
- It then recalculates. If the new ratio reverses the scaling direction or falls within tolerance, it does nothing (`horizontal-pod-autoscale.md:183-197`).
- The status shows the original, unadjusted utilization (`:199-202`).
- **Default scale-down:** a 300 s stabilization window, with up to 100% of replicas removable per 15 s. **Default scale-up:** no window; the larger of 4 pods or 100% per 15 s (`:461-486`).
- The adjustments for missing metrics and unready pods, the tolerance and the stabilization window are why scaling can differ from the raw ratio.
- Slow startup means new pods stay not-ready for longer, which damps scale-up further.
- **Prereq:** Metrics Server must be deployed separately (`:113-118`).

## 7. Network policy

- **Isolation:** a pod becomes isolated for ingress or egress only when some policy selects it with that direction in `policyTypes`. Allowed traffic is then the union of all applicable rules, and reply traffic is implicitly allowed (`concepts/services-networking/network-policies.md:59-73`). If `policyTypes` is omitted, Ingress is always set, and Egress only if egress rules exist (`:109-113`).
- **Both ends:** a connection needs both egress permission at the source and ingress permission at the destination (`:79-81`).
- **Plan (Config):**
  1. Start with namespace-wide default-deny for ingress and egress (`:256-262`).
  2. Allow ingress to the API from its clients.
  3. Allow egress from the API to the database's pods or CIDR on its port. Note that ipBlock is intended for cluster-external IPs (`:192-194`).
  4. Make sure the database side's ingress rules also allow the API.
  5. Explicitly allow egress to DNS.
- **DNS caveat (Not established):** the retrieved docs don't describe a DNS rule. Saying that DNS breaks under egress default-deny is an inference.
- **Prereq:** policies "will have no effect" unless the network plugin supports them (`:93-95`). Only TCP, UDP and SCTP are guaranteed; ICMP and similar behaviour varies by plugin (`:266-279`).

## 8. Secrets

- **base64 is not protection.** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and so can anyone allowed to create Pods or Deployments in the namespace (`concepts/configuration/secret.md:35-40`). base64 is "obscured but not secret" (`:305-307`).
- **Required steps:** encryption at rest, least-privilege RBAC on Secrets, restricting Secret access to specific containers, and considering an external store (`secret.md:42-49`).
- **Scope of encryption at rest:** it covers API data and is in addition to etcd or filesystem encryption. Volumes need separate handling (`tasks/administer-cluster/encrypt-data.md:12-32`).
- **Why create-Pod rights matter:** permission to create workloads implicitly grants access to Secrets, ConfigMaps and PVs, and to the API rights of any ServiceAccount in the namespace (`concepts/security/rbac-good-practices.md:102-120`).
- **Decision:** remove plaintext/base64 Secrets from Git.

## 9. Storage reclaim

- **Retain:** when the PVC is deleted, the PV is kept in a "released" state with its data. Cleanup is manual (`concepts/storage/persistent-volumes.md:187-199`).
- **Delete:** removes the PV and the external storage asset. Dynamically provisioned PVs inherit the StorageClass policy, which defaults to `Delete` (`:203-210`; `concepts/storage/storage-classes.md:128-133`).
- **Changing the StorageClass policy:** the docs say the PV "must be edited or patched after it is created" (`persistent-volumes.md:206-209`). **Inference:** changing the class does not change PVs that already exist; patch each one.
- **StatefulSet deletion or scale-down:** this does not delete volumes by default (`tutorials/stateful-application/cassandra.md:241-247`; `tasks/run-application/run-replicated-stateful-application.md:457-459`). This is controlled by `persistentVolumeClaimRetentionPolicy.whenDeleted` / `whenScaled`, both defaulting to `Retain` (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:137-143`).
- **PVC deletion:** deleting the PVC itself may delete the data, depending on the reclaim policy (`cassandra.md:245-247`).
- **Recommendation:** use `Retain` for database volumes.

## 10. Prioritized checklist

1. **Secrets:** remove them from Git. Enable encryption at rest, tighten Secret and Pod-create RBAC, and enforce Pod Security.
2. **Network policy:** confirm the CNI enforces policies. Apply default-deny, then add allows for clients, the database (both ends) and DNS. Test from a pod.
3. **Rollout:** set `maxUnavailable: 0` with `maxSurge: 1`, keep the PDB at `minAvailable: 5`, set `AlwaysAllow` for unhealthy pods, and test a drain.
4. **Probes:** add a startup probe sized to the measured worst-case start, a readiness probe, and a conservative liveness probe.
5. **Termination:** add a preStop step and set the grace period above the longest request plus preStop. Load-test with pods being killed mid-request.
6. **Resources:** set CPU requests on every container. Decide on a CPU limit, since it causes throttling. Size memory to avoid OOM kills.
7. **HPA:** verify Metrics Server, and tune the scale-down window and min replicas, keeping min ≥ 6.
8. **Zones:** set zone spread with `maxSkew: 1`. Simulate losing a zone.
9. **Storage:** set the StorageClass to `Retain` and patch existing PVs. Document the PVC deletion procedure.

**Limits these docs don't guarantee, which need validation:**

- (a) Whether 30 s, or any grace period, actually completes in-flight long requests.
- (b) Whether DoNotSchedule pods can be placed, or rebalance, when a zone is down.
- (c) Whether the CNI enforces NetworkPolicy, including non-TCP/UDP protocols, and DNS reachability.
- (d) The real worst-case startup time used to size the startup probe.
- (e) Database failover and connection behaviour during rollouts.
- (f) Encryption and RBAC actually being enabled in the target cluster.