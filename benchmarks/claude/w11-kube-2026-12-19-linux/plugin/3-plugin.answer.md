# Decision memo: production review of the API Deployment (Kubernetes v1.32 docs)

**Verdict:** Don't approve the design as proposed. The PDB and the rollout settings contradict each other. Committing Secrets to Git as base64 is not protection. The storage and networking choices rest on defaults that need changing. Citations are `path:lines` under `docs/`. Each claim is labelled as a **Guarantee** (the docs say it always holds), **Config** (our choice), **Prereq** (needs something from the cluster), **Not established** (the docs don't settle it) or **Inference** (my reasoning, not stated in the docs).

## 1. Does the PDB keep five replicas available?

No, not in all three cases.

- **Node failure:** **Guarantee:** a PDB cannot prevent involuntary disruptions, although they count against the budget (`concepts/workloads/pods/disruptions.md:130-131`). Hardware failure, a VM vanishing and node-pressure eviction are all involuntary (`disruptions.md:26-34`). If a node holding two replicas fails, availability drops to four.
- **Node drain:** **Guarantee:** a PDB limits voluntary disruptions, and `kubectl drain` evicts through the Eviction API, which can reject requests and retry them (`disruptions.md:96-121`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time. **Inference:** with slow startup, every eviction waits for a replacement to become Ready, so drains will be slow. Requiring zero evictions makes a drain never finish (`tasks/run-application/configure-pdb.md:157-161`). The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:138-140`).
- **Rolling update:** **Guarantee:** a Deployment is *not* limited by the PDB during a rolling update, but those Pods still count against the budget (`disruptions.md:133-136`). `maxUnavailable: 2` explicitly lets availability fall to 6−2=4 (`concepts/workloads/controllers/deployment.md:1191-1199`).

**Recommended Config:** `maxUnavailable: 0` with `maxSurge: 1` (or 25%, which rounds up to 2). Both fields can't be 0 at once (`reference/kubernetes-api/workload-resources/deployment-v1.md:79-111`). With these settings, new Pods must become ready before old ones are removed.

## 2. Spreading replicas across zones

- **`topologyKey: topology.kubernetes.io/zone`:** nodes that share a label value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:76-135`).
- **`maxSkew: 1`:** with `DoNotSchedule`, `maxSkew` caps the difference between any domain's matching-Pod count and the global minimum (`:86-91`).
- **`DoNotSchedule` vs `ScheduleAnyway`:** `DoNotSchedule` (the default) leaves Pods Pending when the constraint can't be met. `ScheduleAnyway` only prefers placements that reduce skew (`:76-135`, `:292-295`).
- **Defaults:** if nothing is configured, the built-in default is only `ScheduleAnyway` with `maxSkew: 5` for zones (`:534-548`).
- **Zone unavailable:** **Inference:** with `DoNotSchedule`, replacements can sit Pending rather than pile into the surviving zones. With `ScheduleAnyway`, they land unevenly.
- **Not established / known limits:**
  - Nothing rebalances Pods after removals or scale-down.
  - Zones are discovered only from existing nodes, so a node pool scaled to zero isn't considered (`:607-623`).
- **Recommendation:** use `DoNotSchedule` with `minDomains: 3`, and validate how it behaves when a zone is lost.

## 3. Probes for slow startup

- **startupProbe:** add one using the same check as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup time (e.g. 30×10s) (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-340`).
- **When the other probes begin:** **Guarantee:** all other probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:476-500`).
- **When a container restarts:** if the startup or liveness probe fails, the kubelet kills the container (`pod-lifecycle.md:476-500`).
- **When traffic stops:** if the readiness probe fails, the Pod's IP is removed from Service endpoints, with no restart. Readiness is `Failure` before the initial delay (`pod-lifecycle.md:476-500`).
- **Config:** liveness should detect deadlock only and must not depend on the database. Readiness can reflect dependencies.

## 4. Termination order — is 30 seconds enough?

The sequence when a Pod is deleted (`pod-lifecycle.md:559-640`):

1. The Pod is marked Terminating.
2. The `preStop` hook runs, inside the grace period. If it overruns, the kubelet grants a one-off 2-second extension.
3. SIGTERM (or the image's STOPSIGNAL) is sent to the containers, in no guaranteed order.
4. At the same time, endpoints stay in the EndpointSlice with `ready=false` and `serving` showing actual readiness, so load balancers stop sending new regular traffic (`concepts/services-networking/endpoint-slices.md:102-117`).
5. When the grace period expires, SIGKILL is sent.

**Not guaranteed:** the 30-second default is only a default. The docs say to raise `terminationGracePeriodSeconds` if `preStop` needs longer (`pod-lifecycle.md:596-601`). **Config:** set the grace period above the longest request plus the `preStop` delay. Validate this against real request durations.

## 5. Resources and HPA

- **CPU limits:** enforced by throttling, a hard limit (`concepts/configuration/manage-resources-containers.md:43-61`).
- **Memory limits:** enforced reactively by OOM kills. A container can briefly exceed the limit, then be killed (`:43-61`).
- **CPU requests and HPA:** utilization is a percentage of the request. If any container lacks a CPU request, utilization is undefined and **the HPA takes no action** for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-121`).
- **Config:** set CPU requests on every container, including sidecars, and a memory limit. **Inference:** a tight CPU limit will throttle slow startup and long requests.

## 6. HPA behaviour

Per `horizontal-pod-autoscale.md:167-202`:

- **Missing metrics:** those Pods are assumed to be at 100% of target on scale-down and 0% on scale-up.
- **Not-yet-ready Pods:** treated as 0% on scale-up. The defaults are a 30-second initial-readiness delay and a 5-minute CPU-initialization period.
- **Recalculation:** if the recalculated ratio reverses direction or falls within tolerance, the HPA does nothing. Status still reports the raw utilization.
- **Downscale window:** 300 seconds by default. Scale-up has no window and adds at most 100% or 4 Pods per 15 seconds (`:457-486`).

So actual scaling can differ from the raw ratio. **Inference:** slow startup makes scale-up lag, so set `minReplicas ≥ 6`.

## 7. Least-privilege networking

- **Isolation:** a Pod becomes isolated for ingress or egress only when some policy selecting it lists that direction in `policyTypes`. Allowed traffic is the additive union of the applicable policies, and replies are implicit (`concepts/services-networking/network-policies.md:51-81`).
- **Both ends:** a connection needs both the source's egress and the destination's ingress to allow it (`:75-81`).
- **Plan:**
  1. Default-deny ingress and egress in the namespace.
  2. Explicitly allow DNS egress (`concepts/security/multi-tenancy.md:210-234`).
  3. Allow ingress from the gateway, egress from the API to the database, and ingress on the database side.
- **Prereq:** the CNI plugin must support NetworkPolicy. Otherwise policies are silently ignored (`multi-tenancy.md:210-234`).
- **Not established:** how `ipBlock` interacts with IP rewriting varies by plugin (`network-policies.md:190-199`).

## 8. Secrets

- **Base64 is insufficient:** base64 is "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default, and anyone with API or etcd access can read them (`secret.md:35-47`).
- **Required steps:** enable encryption at rest, use least-privilege RBAC, and restrict which containers get access (`secret.md:35-47`).
- **Encryption config:** the config file holds keys and must be restricted on control-plane hosts. An `identity` provider fallback allows plaintext reads (`tasks/administer-cluster/encrypt-data.md:417-446`). Verify with `etcdctl` (`tasks/administer-cluster/kms-provider.md:341-344`).
- **Pod creation matters:** anyone who can create Pods or Deployments in a namespace can read its Secrets and act as its ServiceAccounts (`secret.md:35-47`; `concepts/security/rbac-good-practices.md:102-120`).
- **Recommendation:** remove Secrets from Git. The docs don't cover external secret tooling.

## 9. Reclaim policy and storage

- **Defaults:** dynamically provisioned PVs inherit the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`).
- **Changing the StorageClass:** the docs say that otherwise "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). **Inference:** changing the StorageClass doesn't touch existing PVs, so patch each PV.
- **Delete:** removes both the PV and the external storage asset (`persistent-volumes.md:203-210`).
- **Retain:** after the PVC is deleted, the PV becomes "released" and must be cleaned up manually (`persistent-volumes.md:187-199`).
- **StatefulSet:** deleting or scaling a StatefulSet doesn't delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). The optional `persistentVolumeClaimRetentionPolicy` applies only to deletion and scale-down, not to Pod replacement (`statefulset.md:391-394,417-421,447-453`).
- **Recommendation:** use `Retain` for database volumes.

## 10. Prioritized checklist

1. Encrypt Secrets at rest, purge them from Git, and audit RBAC, including who can create Pods.
2. Set `maxUnavailable: 0` and `maxSurge: 1`, keep `minAvailable: 5`, and set the unhealthy-Pod eviction policy to `AlwaysAllow`.
3. Add startup, readiness and liveness probes, set CPU requests on every container, and set memory limits.
4. Add `preStop` and a grace period sized to real requests, then test a drain under load.
5. Add zone spread constraints and run a zone-loss drill.
6. Confirm the CNI enforces NetworkPolicy, apply default-deny, and test DNS and database connectivity.
7. Set `Retain` on database PVs, patch existing PVs, and test a restore.

**Limits that still need validation** (the docs don't guarantee them):
- Actual request duration compared with the grace period.
- Worst-case startup time compared with the probe thresholds.
- CNI enforcement of NetworkPolicy.
- Spare zone capacity during a zone outage.
- Metrics Server availability (`horizontal-pod-autoscale.md:89-121`).
- Database failover behaviour and connection limits when the HPA scales up.