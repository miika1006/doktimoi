# Decision memo: production API design (Kubernetes v1.32 docs)

**Decision: do not approve as proposed.** The rollout setting undercuts the five-replica target, Secrets in Git are exposed, and 30 seconds does not guarantee that long requests finish. Paths are relative to `docs/`. "Inference" marks my reasoning, not a documented statement.

## 1. Disruption budget

**No, the PDB does not guarantee five available replicas.**

- **Node failure:** not guaranteed. PDBs cannot prevent involuntary disruptions, though these count against the budget (`concepts/workloads/pods/disruptions.md:130-131`). A failure at the minimum can drop below it (`tasks/run-application/configure-pdb.md:148-155`).
- **Node drain:** protected only through the Eviction API. `kubectl drain` retries rejected evictions (`concepts/workloads/pods/disruptions.md:108-117`). Directly deleting Pods bypasses PDBs.
- **Rolling update:** not limited by the PDB (`concepts/workloads/pods/disruptions.md:133-136`). `maxUnavailable: 2` permits four available out of six (`concepts/workloads/controllers/deployment.md:1189-1199`).

**Configuration choice:** use `maxUnavailable: 0`, `maxSurge: 1`. This needs spare capacity, and terminating Pods can push usage above `replicas + maxSurge` (`concepts/workloads/controllers/deployment.md:327-332`).

A fixed `minAvailable: 5` also interacts badly with HPA: at five replicas, it permits no voluntary evictions and drains cannot complete (inference from `tasks/run-application/configure-pdb.md:157-161`). Prefer PDB `maxUnavailable: 1`, which follows replica changes (`tasks/run-application/configure-pdb.md:174-176`), with HPA `minReplicas: 6`.

## 2. Zone spreading

Target 2/2/2 using `topologyKey: topology.kubernetes.io/zone` and `maxSkew: 1`.

- `topologyKey` groups nodes sharing a label value into a domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`). **Prerequisite:** nodes carry that label.
- With `DoNotSchedule`, `maxSkew` caps the difference between a zone's matching Pods and the global minimum. With `ScheduleAnyway`, it only influences preference (`concepts/scheduling-eviction/topology-spread-constraints.md:82-93`).
- `DoNotSchedule`, the default, leaves violating Pods pending; `ScheduleAnyway` still places them (`concepts/scheduling-eviction/topology-spread-constraints.md:124-126`, `:292-295`).

**Zone loss:** four replicas remain, below the target (inference). By default, Pods stay bound to unreachable nodes for five minutes (`concepts/scheduling-eviction/taint-and-toleration.md:274-282`). Replacement then depends on domain accounting (inference):

- If the failed zone's nodes still count, its minimum can become zero. A third Pod elsewhere would give skew 3, so `DoNotSchedule` blocks it.
- If the nodes are gone, the remaining zones can reach 3/3, unless `minDomains: 3` forces the minimum to zero (`concepts/scheduling-eviction/topology-spread-constraints.md:106-114`).

**Recommendation:** use `ScheduleAnyway` for zones, because recovery matters more than strict balance, and alert on skew. Spread across hostnames too. Constraints are not maintained after Pods are removed (`concepts/scheduling-eviction/topology-spread-constraints.md:607-608`).

## 3. Probes

- **Startup:** use the liveness endpoint, with `failureThreshold × periodSeconds` covering worst-case startup. The documented 30 × 10 s example allows 300 s, then kills the container (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:327-347`).
- **Other probes** are disabled until startup succeeds (`concepts/workloads/pods/pod-lifecycle.md:492-497`); their initial delays also begin only then (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:398-402`).
- **Readiness:** failure removes the Pod from Service endpoints (`concepts/workloads/pods/pod-lifecycle.md:485-490`) but does not restart the container.
- **Liveness:** reaching the failure threshold triggers a restart. Keep this check internal to the process: poor liveness probes can cause cascading failures (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:43-48`).

Readiness may check required backends, but a shared database outage could then remove every replica (inference). The docs do not establish your startup time; measure it.

## 4. Termination

1. Deletion records the grace deadline. The countdown starts **before** `preStop`, and other container management waits for the hook (`reference/kubernetes-api/workload-resources/pod-v1.md:1008`).
2. `preStop` runs, then TERM is sent. A hook still running at expiry gets one two-second extension (`concepts/workloads/pods/pod-lifecycle.md:591-604`).
3. Concurrently, the control plane updates endpoints. Terminating endpoints are not immediately removed, but report `ready: false`; `serving` exposes actual readiness (`concepts/workloads/pods/pod-lifecycle.md:612-633`). `publishNotReadyAddresses` Services are an exception (`concepts/services-networking/endpoint-slices.md:93-98`).
4. At expiry, remaining processes receive SIGKILL (`concepts/workloads/pods/pod-lifecycle.md:637-639`).

**Thirty seconds is the default, not a completion guarantee.** Set grace above `preStop` time + maximum request duration + margin, and make the application stop accepting work and drain on TERM. The docs do not establish how quickly your load balancer reacts or whether clients retry safely.

## 5. Resources

- **CPU request:** the denominator for HPA utilization (`tasks/run-application/horizontal-pod-autoscale.md:90-97`).
- **CPU limit:** a hard limit enforced by throttling. **Memory limit:** enforced reactively by OOM kills, so excess use may not be killed immediately (`concepts/configuration/manage-resources-containers.md:43-54`).
- **Missing CPU request:** if any relevant container lacks one, the Pod's CPU utilization is undefined and HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`). However, a CPU limit without a request is copied as the request, absent an admission default (`concepts/configuration/manage-resources-containers.md:63-67`).

Set CPU and memory requests on every container, including sidecars. Set limits from load tests, since throttling can lengthen requests and startup (inference).

## 6. HPA behaviour

**Prerequisite:** a resource metrics API, usually provided by the separately installed Metrics Server (`tasks/run-application/horizontal-pod-autoscale.md:113-118`).

- **Raw calculation:** `ceil(currentReplicas × current/desired)`, skipped within the default 0.1 tolerance (`tasks/run-application/horizontal-pod-autoscale.md:135-147`).
- **Missing metrics:** assumed to be 100% of target for scale-down and 0% for scale-up (`tasks/run-application/horizontal-pod-autoscale.md:183-186`).
- **Not-yet-ready Pods:** initially set aside for CPU (`:163-165`, same file), then counted as 0% on scale-up. A reversed or within-tolerance result means no action (`:188-197`).

Example (inference): four Pods at 90% against a 60% target suggest nine replicas. With two unready Pods counted as zero, the mean is 60%, so nothing happens. Slow startup therefore delays scaling.

**Downscale stabilization** defaults to 300 seconds and uses the highest recommendation in the window (`tasks/run-application/horizontal-pod-autoscale.md:213-218`, `:481-483`). Remove `spec.replicas` from the manifest, or each apply can reset HPA's scale (`:564-570`).

## 7. Networking

**Prerequisite:** a network plugin that enforces NetworkPolicy; otherwise policies have no effect (`concepts/services-networking/network-policies.md:47-49`).

Start with a namespace default-deny for both directions (`concepts/services-networking/network-policies.md:254-262`), then allow:

- client or ingress → API port;
- API egress → database port, **and** database ingress from the API;
- API egress → cluster DNS on UDP and TCP 53 (ports shown in `tasks/administer-cluster/dns-debugging-resolution.md:160-176`). The need for this rule is an inference from egress isolation.

Ingress and egress isolation are independent. Policies are additive, so order is irrelevant, and both the source's egress and the destination's ingress must allow a connection (`concepts/services-networking/network-policies.md:59-81`). A leftover allow-all policy therefore defeats narrower ones. Policies cannot target Services by name (`:452-453`), and their effect on existing connections is implementation-defined (`:464-472`).

## 8. Secrets

**No. Base64 is encoding: "obscured but not secret"** (`concepts/configuration/secret.md:305-307`, describing registry credentials). Remove the values from Git and rotate them, since anyone with repository access can decode them (inference).

- **Encryption at rest:** off by default; a first-listed `identity` provider also means no encryption (`tasks/administer-cluster/encrypt-data.md:55-67`). Configure a real provider identically on all control-plane nodes (`:505-521`), then rewrite existing Secrets (`:592-606`). This does not protect Git or authorized API reads (inference).
- **RBAC:** use namespace-scoped, non-wildcard roles (`concepts/security/rbac-good-practices.md:31-34`). `list` and `watch` reveal contents just as `get` does (`:95-98`).
- **Pod creation:** this implicitly grants access to the namespace's Secrets and service accounts (`concepts/security/rbac-good-practices.md:102-107`), including indirectly through Deployments (`concepts/configuration/secret.md:35-40`). Restrict deployers and separate trust levels by namespace.

## 9. Storage

**Changing the class should not be relied on to alter existing PVs.** Dynamically provisioned PVs inherit the class policy, default `Delete`; otherwise the PV itself must be edited or patched (`concepts/storage/persistent-volumes.md:203-210`). That existing PVs remain unchanged is an inference from this creation-time inheritance; the dedicated change-policy page is not in the corpus.

| Event | Result |
|---|---|
| PVC deleted, PV `Retain` | PV and data remain, "released"; manual reclamation required (`concepts/storage/persistent-volumes.md:187-199`) |
| PVC deleted, PV `Delete` | PV and backing asset are removed where the plugin supports it (`:203-205`) |
| PVC deleted while in use | Removal is postponed (`:133-135`) |
| StatefulSet deleted or scaled down | PVCs are retained by default; `whenDeleted`/`whenScaled: Delete` changes this (`concepts/workloads/controllers/statefulset.md:391-424`) |

With a StatefulSet `Delete` policy, the PVC is deleted first; the PV's reclaim policy then decides the data's fate. Patch production database PVs to `Retain`. For zonal storage, use `WaitForFirstConsumer` if the driver supports it (`concepts/storage/storage-classes.md:173-195`). `Retain` is not a backup (inference).

## 10. Prioritized rollout and validation

**P0: before production**
1. Purge and rotate Git Secrets; enable encryption, rewrite existing Secrets, and audit Secret and workload-creation RBAC.
2. Patch database PVs to `Retain`; verify each PV and test a restore.
3. Set rollout 0/1, PDB `maxUnavailable: 1`, and HPA minimum 6.
4. Configure probes, graceful shutdown, and the calculated grace period.

**P1: in staging**

5. Set requests on all containers; confirm HPA receives metrics.
6. Confirm CNI enforcement, then add allow rules before default-deny. Test DNS, database, and blocked paths.
7. Apply spreading; verify 2/2/2 and surge capacity.

**P2: failure tests, then canary**

8. Under long-request load, separately test a rollout, drain, node loss, and zone loss. Require at least five available during the rollout and the drain; record the shortfall and recovery time for node and zone loss.
9. Load-test scale-up with slow starts and scale-down after 300 seconds.

**Not guaranteed by these documents; validate directly:**
- requests finishing within the grace period, and client retry safety;
- load-balancer and proxy drain timing;
- spare capacity and recovery time after zone loss;
- CNI enforcement and treatment of existing connections;
- database failover, consistency, connection capacity at maximum HPA scale, and backup recovery;
- storage-driver topology and deletion behaviour.

**Approval condition:** all P0 items complete and test 8 passed.