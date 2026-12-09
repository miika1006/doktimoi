# Decision memo: API Deployment production design review (Kubernetes v1.32 docs)

**Verdict:** Not ready to approve as proposed. Four parts conflict with the docs or are unsafe:
- the PDB combined with `maxUnavailable: 2`
- a 30 s grace period for long requests
- default-allow networking
- base64 Secrets stored in Git

Storage reclaim behaviour also has to be set on purpose.

All paths below are relative to `docs/`. Each point is labelled **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, or **[N]** not established by the docs.

## 1. PDB vs. node failure, drain, rolling update

- **Node failure:** the PDB gives no protection here. **[G]** A budget "does not truly guarantee" the minimum and "can only protect against voluntary evictions" (`tasks/run-application/configure-pdb.md:148-156`). Hardware failure, VM loss, kernel panic, network partition and node-pressure eviction are involuntary disruptions (`concepts/workloads/pods/disruptions.md:22-39`). Pods on an unreachable node also stay bound for 300 s by default (`concepts/scheduling-eviction/taint-and-toleration.md:276-282`).
- **Node drain:** the PDB applies here. **[G]** `kubectl drain` uses the Eviction API, which can reject an eviction and retry until a timeout (`concepts/workloads/pods/disruptions.md:92-121`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time. If one Pod is already unready, the drain waits unless the unhealthy pod eviction policy is `AlwaysAllow` (`disruptions.md:133-141`).
- **Rolling update:** the PDB does not apply. **[G]** Rolling-update Pods count against the budget, but "Deployment and StatefulSet are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-137`). Deleting Pods or Deployments directly also bypasses PDBs (`disruptions.md:61-64`). With `maxUnavailable: 2`, availability can drop to 4 of 6 (`concepts/workloads/controllers/deployment.md:1189-1199`).

**Recommendation [C]:**
- Rollout: `maxUnavailable: 0`, `maxSurge: 1`. `maxUnavailable` can be 0 only if `maxSurge` is non-zero (`reference/kubernetes-api/workload-resources/deployment-v1.md:97-107`).
- PDB: `maxUnavailable: 1` instead of `minAvailable: 5`, because it "automatically responds to changes in the number of replicas" when HPA scales (`configure-pdb.md:174-176`).
- Set `unhealthyPodEvictionPolicy: AlwaysAllow` (`disruptions.md:139-141`).

## 2. Zone spreading

Use the following **[C]**:

```yaml
maxSkew: 1
topologyKey: topology.kubernetes.io/zone
whenUnsatisfiable: DoNotSchedule
```

Also add `matchLabelKeys: [pod-template-hash]` (pattern at `concepts/scheduling-eviction/topology-spread-constraints.md:150-160`).

- **`topologyKey`** is the node label whose values define the domains (`topology-spread-constraints.md:117-122`).
- **`maxSkew`** with `DoNotSchedule` is the maximum allowed difference from the global minimum. With 2/2/1 Pods and `maxSkew: 1`, the next Pod can only go to the zone with 1 (`topology-spread-constraints.md:82-90`; `reference/kubernetes-api/workload-resources/pod-v1.md:222`).
- **`DoNotSchedule`** leaves a Pod unscheduled rather than break the skew. **`ScheduleAnyway`** schedules it anyway and only prefers lower skew, and that preference is weighed together with other scheduler priorities (`topology-spread-constraints.md:124-126, 350-354`).

**When a zone is unavailable:**
- **[N]** The scheduler learns zones only from existing nodes. A zone with no nodes is not counted (`topology-spread-constraints.md:614-619`).
- `minDomains: 3` makes the global minimum 0 when fewer than 3 eligible domains exist (`topology-spread-constraints.md:107-114`). Pending replacement Pods are then likely under `DoNotSchedule`. That is a capacity trade-off you choose.
- **[G]** Spreading is not re-balanced when Pods are removed (`topology-spread-constraints.md:607-608`).

## 3. Probes for slow startup

Use a startup probe on the same endpoint as liveness. Set `failureThreshold × periodSeconds` to cover the worst-case startup time, for example 30 × 10 s = 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).

**[G] What happens when:**
- **Other probes begin:** liveness and readiness are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:494-497`; `configure-liveness-readiness-startup-probes.md:398-402`).
- **Traffic stops:** when readiness fails, the Pod is removed from Service endpoints and the container keeps running (`pod-lifecycle.md:486-490`; `configure-liveness-readiness-startup-probes.md:419-423`).
- **Container restarts:** after `failureThreshold` consecutive liveness or startup failures (`configure-liveness-readiness-startup-probes.md:413-418`).

Give liveness a higher `failureThreshold` than readiness, so a Pod is seen as not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:20-22`). Liveness should detect only unrecoverable states, such as a deadlock (`configure-liveness-readiness-startup-probes.md:37-41`). **[N]** It should not fail because the database is down; that is an application decision.

## 4. Termination

**[G] Sequence:**
1. The Pod is marked Terminating with a deadline. If there is a `preStop` hook, it runs, and it counts against `terminationGracePeriodSeconds` (default 30). If the hook is still running when the grace period expires, there is a one-off 2 s extension (`pod-lifecycle.md:584-601`).
2. SIGTERM goes to PID 1 of each container (`pod-lifecycle.md:603-605`).
3. When the grace period expires, remaining processes get SIGKILL (`pod-lifecycle.md:636-640`).
4. In parallel, endpoints are kept with `ready=false`, so load balancers stop sending regular traffic. `serving` shows the Pod's actual readiness while it terminates (`pod-lifecycle.md:612-631`; `concepts/services-networking/endpoint-slices.md:86-117`).

**30 s is not guaranteed** to finish long requests. The docs require you to raise the grace period when needed (`pod-lifecycle.md:598-601`). **[C]** Set the grace period above preStop time plus the longest request plus margin. **[N]** Request length and client retry behaviour are not established by the docs.

## 5. Resources

**[G] Behaviour:**
- Containers may use more than their request (`concepts/configuration/manage-resources-containers.md:27-34`).
- CPU limits are enforced by throttling. Memory limits are enforced reactively by OOM kills (`manage-resources-containers.md:43-54`).
- If a limit is set without a request, the request defaults to the limit (`manage-resources-containers.md:63-67`).
- CPU limits "can have unintended effects on auto-scaling". A memory limit above the request can expose the node to OOM (`concepts/security/security-checklist.md:142-152`).
- HPA calculates utilization as a percentage of the request. If any container has no CPU request, utilization is undefined and HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).

**[C]** Set CPU requests on every container. Set memory request equal to the memory limit. Be cautious with CPU limits.

## 6. HPA edge cases

**[G]**
- **Missing metrics:** HPA assumes 100% of target when scaling down and 0% when scaling up.
- **Not-yet-ready Pods:** on scale-up, they are treated as 0%.
- **Result:** if the recomputed ratio reverses direction or falls within tolerance, nothing happens. Status still reports the raw average (`horizontal-pod-autoscale.md:167-202`).
- **CPU-sample windows:** `initial-readiness-delay` defaults to 30 s and `cpu-initialization-period` to 5 min (`horizontal-pod-autoscale.md:167-178`). These interact with slow startup.
- **Downscale:** 300 s stabilization window. Scale-up has none and can add up to max(100%, 4 Pods) every 15 s (`horizontal-pod-autoscale.md:455-486`).
- **[P]** Metrics Server must be installed separately (`horizontal-pod-autoscale.md:113-117`).

**[C]** Set HPA `minReplicas ≥ 6` to keep the zone layout.

## 7. Network least privilege

**[G]**
- Pods accept all traffic in both directions until a policy selecting them lists that direction in `policyTypes`.
- Allow rules add up (union). Reply traffic is allowed implicitly.
- A connection needs **both** egress on the source and ingress on the destination (`concepts/services-networking/network-policies.md:51-81`).

**[P]** Without a NetworkPolicy-capable network plugin, policies "will have no effect" (`network-policies.md:45-49`).

**[C] Plan:**
- Default-deny all ingress and egress in the namespace (`network-policies.md:254-262`).
- Then allow:
  - ingress from the ingress/gateway Pods on the app port
  - egress to the database Pods and port
  - the database's own ingress from the API Pods
  - egress for DNS

DNS must be allowed explicitly, because egress isolation blocks everything not listed. The DNS Service is `kube-dns` in `kube-system` on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:158-174`). Namespaces must be selected by label (`network-policies.md:309-345`). The port protocol defaults to TCP, so UDP must be stated (`reference/kubernetes-api/policy-resources/network-policy-v1.md:206-209`). **[N]** No DNS policy example was found in the corpus.

## 8. Secrets

**Base64 is not protection.** **[G]**
- Secrets are stored unencrypted in etcd by default (`concepts/configuration/secret.md:35-52`; `tasks/administer-cluster/encrypt-data.md:53-66`).
- The `identity` provider gives no confidentiality (`encrypt-data.md:61-66`).
- A raw key in EncryptionConfig only "moderately improves" security. KMS is preferred (`encrypt-data.md:351-363`).
- `list` and `watch` reveal Secret contents just as `get` does (`concepts/security/rbac-good-practices.md:93-98`; `reference/access-authn-authz/authorization.md:93-97`).
- Anyone who can create Pods, or Deployments, in the namespace can read every Secret there and act as any ServiceAccount in it (`secret.md:37-40`; `rbac-good-practices.md:100-120`).

**[C]**
- Remove plaintext/base64 Secrets from Git.
- Enable encryption at rest.
- Grant least-privilege RBAC on Secrets and on workload creation.
- Use a separate namespace.
- Consider an external secret store (`secret.md:42-48`).

## 9. Storage reclaim

**[G]**
- Dynamically provisioned PVs take their reclaim policy from the StorageClass. The default is `Delete`.
- PVs created manually keep whatever policy they were given (`concepts/storage/storage-classes.md:126-135`).
- With `Delete`, deleting the PVC removes the PV **and** the backing storage asset. Existing PVs "must be edited or patched after" creation (`concepts/storage/persistent-volumes.md:201-210`).
- So changing the class affects only future provisioning. This is an inference; **[N]** the patch procedure itself was not in the retrieved text.
- With `Retain`, the PV becomes Released, the data stays, and cleanup is manual (`persistent-volumes.md:185-199`).

**StatefulSet** (for the database) **[G]**:
- `persistentVolumeClaimRetentionPolicy` `whenDeleted` / `whenScaled` default to `Retain`. PVCs are deleted only when those are set to `Delete`.
- The policy applies only to StatefulSet deletion or scale-down, not to node-failure replacement (`concepts/workloads/controllers/statefulset.md:387-422`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-142`).
- Deleting a PVC directly is what triggers the PV's reclaim policy.

**[C]** Use `Retain` for database data.

## 10. Prioritized rollout and validation checklist

1. **Secrets:** remove from Git, rotate them, enable encryption at rest (KMS), tighten RBAC on Secrets and Pod creation. Check that stored data carries an encryption prefix (`tasks/administer-cluster/kms-provider.md:339-368`).
2. **Storage:** confirm the PV reclaim policy is `Retain` on existing database PVs, and check the StatefulSet retention policy.
3. **Rollout:** `maxSurge: 1`, `maxUnavailable: 0`. PDB `maxUnavailable: 1` with `AlwaysAllow`. Run a test drain of one node.
4. **Probes:** startup probe sized to the measured worst-case startup; readiness and liveness as in section 3.
5. **Termination:** grace period sized to the longest request; preStop if the load balancer needs time to stop routing. Test by deleting a Pod under load.
6. **Resources and HPA:** CPU requests on all containers; memory request equal to limit; HPA `minReplicas ≥ 6`; Metrics Server present.
7. **Zone spread:** constraint and `minDomains` set. Run a zone-loss drill and watch for Pending Pods.
8. **Network:** confirm CNI support first, then apply default-deny plus the allow rules. Test DNS, the database connection and ingress.

**Limits that still need application or cluster validation (not guaranteed by these docs):**
- That 5 Pods stay available during node or zone failure. The PDB does not cover involuntary disruptions.
- Whether the chosen grace period actually drains long requests, and how clients retry.
- Whether the CNI enforces NetworkPolicy, and how it handles SNAT/ipBlock (`network-policies.md:192-203`).
- Whether a node autoscaler knows about empty zones.
- Whether the storage driver supports the reclaim policy.
- Whether HPA reacts fast enough given startup time and the CPU-initialization windows.
- Database failover behaviour.