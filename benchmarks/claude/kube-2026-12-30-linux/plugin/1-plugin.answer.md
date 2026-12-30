# Decision memo: Kubernetes v1.32 production design

**Decision: do not approve as proposed.** Approve after rollout, zone placement, draining, network, Secret and storage changes are made and tested.

Paths are relative to `docs/`. **[D]** = documented behaviour, **[C]** = our configuration choice, **[P]** = prerequisite, **[N]** = not established by these documents, or my inference.

## 1. Disruption budget and rollout

No, `minAvailable: 5` does not guarantee five available replicas.

- **Node failure [D]:** PDBs cannot prevent involuntary disruptions, though these count against the budget. The docs say a PDB does not truly guarantee the specified number. `concepts/workloads/pods/disruptions.md:26-34,130-131`; `tasks/run-application/configure-pdb.md:148-155`
- **Node drain [D]:** `kubectl drain` uses evictions, which may be rejected and retried. With six healthy replicas, one eviction fits. Directly deleting Pods bypasses the PDB. `concepts/workloads/pods/disruptions.md:62-65,107-121`
- **Rolling update [D]:** Unavailable Pods consume budget, but the PDB does not limit the Deployment. `maxUnavailable: 2` therefore permits four available. `concepts/workloads/pods/disruptions.md:133-136`; `concepts/workloads/controllers/deployment.md:1191-1199`

**Recommendation [C]:** use `maxUnavailable: 0`, `maxSurge: 1`. This is valid because only one of the two may be zero. **[P]** It needs spare capacity, and terminating Pods can push resource use above the surge figure. `concepts/workloads/controllers/deployment.md:327-332,1191-1206`

Prefer a PDB with `maxUnavailable: 1`, which follows HPA replica changes. `tasks/run-application/configure-pdb.md:173-176`

## 2. Zone spreading

**[C]** Target 2/2/2 using `maxSkew: 1` and `topologyKey: topology.kubernetes.io/zone`.

- **[D]** `topologyKey` names the node label that defines a domain. **[P]** Nodes must be labelled consistently. `concepts/scheduling-eviction/topology-spread-constraints.md:118-122,196-211`
- **[D]** With `DoNotSchedule`, `maxSkew` caps the difference between the target zone and the global minimum; a violating Pod stays pending. `ScheduleAnyway` only prefers lower skew. `concepts/scheduling-eviction/topology-spread-constraints.md:82-93,124-126,292-295`

**Zone loss:** 2/2/2 immediately leaves about four replicas, below five. Pods normally stay bound to not-ready or unreachable nodes for five minutes. `concepts/scheduling-eviction/taint-and-toleration.md:275-283`

Replacement then depends on whether the failed zone still counts **[N, inferred from the skew rules]**:

- If its nodes remain registered, they count by default because taints are ignored. A zero count there can block replacements under `DoNotSchedule`.
- If its nodes disappear, 3/3 is allowed, unless `minDomains: 3` forces the minimum to zero.

`concepts/scheduling-eviction/topology-spread-constraints.md:95-116,179-185`

**[C]** I recommend `ScheduleAnyway` if recovery capacity matters more than strict balance. Choose `DoNotSchedule` only if pending Pods are acceptable. **[D]** Scale-down can also unbalance Pods. `concepts/scheduling-eviction/topology-spread-constraints.md:607-608`

## 3. Probes

- **Startup [D]:** Liveness and readiness probes wait until startup succeeds. Set `failureThreshold × periodSeconds` above worst-case startup; 30 × 10 allows 300 seconds. Exhausting it kills the container, subject to `restartPolicy`. `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35,313-318,342-347`
- **Readiness [D]:** Failure marks the Pod unready and removes it from Service endpoints, but the container keeps running. `concepts/workloads/pods/pod-lifecycle.md:485-490`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:412-422`
- **Liveness [D]:** Reaching the failure threshold restarts the container. It should indicate unrecoverable failure, since poor probes can cause cascading failures. `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:37-48,415-418`

**[C]** Do not make liveness depend on the database, or a database outage could restart every API replica. **[N]** The passages reviewed do not say what happens to connections already open when readiness fails.

## 4. Termination

1. **[D]** The grace-period clock starts before `preStop` runs, so the hook consumes part of the 30 seconds. `reference/kubernetes-api/workload-resources/pod-v1.md:1701`
2. **[D]** The kubelet runs `preStop`, then has TERM sent to process 1 in each container. A hook still running at expiry gets a one-off two-second extension. `concepts/workloads/pods/pod-lifecycle.md:591-604`
3. **[D]** At the same time, the control plane updates endpoints. Terminating endpoints remain in EndpointSlices with `ready: false`; `serving` exposes their actual readiness. `concepts/workloads/pods/pod-lifecycle.md:612-632`. The exception is `publishNotReadyAddresses: true`. `concepts/services-networking/endpoint-slices.md:91-98`
4. **[D]** At expiry, remaining processes receive SIGKILL. `concepts/workloads/pods/pod-lifecycle.md:636-640`

**Thirty seconds does not guarantee that requests finish.** **[C]** Set the grace period above `preStop` time + longest permitted request + shutdown margin. **[N]** SIGTERM handling and load-balancer drain timing need testing.

## 5. CPU and memory

- **CPU request [D]:** Typically a weighting under contention. `concepts/configuration/manage-resources-containers.md:255-257`
- **CPU limit [D]:** A hard ceiling enforced by throttling; runtimes do not terminate containers for excessive CPU use. `concepts/configuration/manage-resources-containers.md:43-46,252-254,275-276`
- **Memory limit [D]:** Enforced reactively by OOM kills, so an over-limit container may not die immediately. `concepts/configuration/manage-resources-containers.md:48-53,261-265`
- **HPA [D]:** Utilization is a percentage of the request. If any container in a Pod lacks a CPU request, that Pod's utilization is undefined and the HPA takes no action for that metric. `tasks/run-application/horizontal-pod-autoscale.md:89-102`. If only a limit is set, Kubernetes copies it as the request, absent an admission-time default. `concepts/configuration/manage-resources-containers.md:63-67`

**[C]** Set CPU requests on every container, including sidecars. **[N]** Throttling could prolong startup and draining, so load-test any CPU limit.

## 6. HPA behaviour

The raw formula is `ceil(currentReplicas × currentMetric / desiredMetric)`. **[D]** Actual scaling can differ because:

- Ratios within the default 0.1 tolerance are skipped. `tasks/run-application/horizontal-pod-autoscale.md:135-147`
- Pods with missing metrics are assumed to use 100% of the target for scale-down and 0% for scale-up.
- Not-yet-ready Pods are set aside for CPU, then counted as 0% when scaling up.
- If the recalculated ratio reverses direction or falls within tolerance, nothing happens. `tasks/run-application/horizontal-pod-autoscale.md:159-196`
- Downscale uses the highest recommendation from the past **300 seconds** by default. Default scale-up has no stabilization window but is rate-limited. `tasks/run-application/horizontal-pod-autoscale.md:212-218,480-486`

**[P]** A metrics API provider, usually Metrics Server, is launched separately. `tasks/run-application/horizontal-pod-autoscale.md:112-118`

**[C]** Set `minReplicas` to at least six. Remove `spec.replicas` from the manifest using the documented migration, because careless removal can temporarily drop the Deployment to one Pod. `tasks/run-application/horizontal-pod-autoscale.md:564-592`

## 7. Network policy

**[P]** The network plugin must support NetworkPolicy; otherwise the objects have no effect. `concepts/services-networking/network-policies.md:47-49`

**[D]** Pods are non-isolated by default. Ingress and egress isolation are independent, applicable policies combine as a union, and reply traffic is allowed implicitly. A Pod-to-Pod connection needs both source egress and destination ingress to allow it. `concepts/services-networking/network-policies.md:53-81`

**[C]** Apply default-deny in both directions (`concepts/services-networking/network-policies.md:254-262`), then allow:

- approved clients → API port;
- API egress → database port, **and** database ingress ← API;
- API egress → cluster DNS on UDP and TCP 53, plus DNS-side ingress if those Pods are isolated;
- required database replication, backup and monitoring flows.

The DNS rule is inferred from deny-all semantics and the example DNS Service ports. State UDP explicitly, since the protocol defaults to TCP. `tasks/administer-cluster/dns-debugging-resolution.md:160-177`; `reference/kubernetes-api/policy-resources/network-policy-v1.md:207-209`

## 8. Secrets

**No, base64 is not sufficient.** The docs call one base64-encoded credential "obscured but not secret". `concepts/configuration/secret.md:305-307`. **[N]** By inference, anyone able to read the Git repository can recover the values. **[C]** Remove them, rotate them, and consider an external secret store.

- **Encryption at rest [D]:** Secrets are stored unencrypted in etcd by default. `concepts/configuration/secret.md:35-48`. **[P]** Configure a provider other than `identity` first in the list, then rewrite existing Secrets. `tasks/administer-cluster/encrypt-data.md:58-73,590-615`. This does not protect Git copies or stop authorised API reads.
- **RBAC [D]:** Grant minimal, namespace-scoped rights. `list` and `watch` reveal Secret contents, as `get` does. `concepts/security/rbac-good-practices.md:24-34,95-98`
- **Pod creation [D]:** Anyone able to create Pods, or workloads such as Deployments, can read any Secret in that namespace and use its service accounts' access. `concepts/configuration/secret.md:35-41`; `concepts/security/rbac-good-practices.md:102-109`

## 9. Storage

Changing the StorageClass policy should not be relied on to change existing PVs. **[D]** Dynamic PVs inherit the class policy, defaulting to `Delete`; otherwise the PV itself must be edited or patched after creation. `concepts/storage/storage-classes.md:128-135`; `concepts/storage/persistent-volumes.md:203-210`. **[N]** The non-retroactive effect is inferred from this wording.

- **`Delete` [D]:** Deleting the PVC removes the PV and external storage asset, where the plugin supports it. `concepts/storage/persistent-volumes.md:203-210`
- **`Retain` [D]:** The PV becomes "released", and data remains for manual reclamation. `concepts/storage/persistent-volumes.md:187-199`
- **StatefulSet deletion or scale-down [D]:** PVCs are retained by default. `whenDeleted` or `whenScaled: Delete` changes this **[P: feature gate enabled]**, after which the PV policy decides the data's fate. `concepts/workloads/controllers/statefulset.md:391-424,436-445`

**[C]** Patch production database PVs to `Retain`, and keep both StatefulSet policies at `Retain`. Consider `WaitForFirstConsumer` for zonal storage, subject to CSI driver support. `concepts/storage/storage-classes.md:177-197`. **[N]** `Retain` is neither backup nor replication.

## 10. Prioritised checklist

**P0: before production**
1. Rotate Git-exposed credentials, enable encryption, rewrite Secrets, and restrict Secret and workload-creation rights (Q8).
2. Verify each PV's actual reclaim policy, then complete a database restore test (Q9).
3. Set the rollout to 0 unavailable/1 surge and replace the PDB (Q1).
4. Add tuned probes and a measured grace period (Q3–4).
5. Set resource requests and confirm HPA metrics are present (Q5–6).

**P1: in staging**
1. Apply zone spreading and confirm 2/2/2 (Q2).
2. Introduce allow rules alongside default-deny; test permitted and forbidden flows (Q7).
3. Under long-request load, run a rollout, node drain, abrupt node loss and zone loss. Record availability, errors and pending Pods.
4. Test HPA scale-up during slow startup, and scale-down after 300 seconds.

**P2: production**
1. Roll out gradually, with alerts on availability, throttling, OOM kills, restarts and database connections.

**Still requiring validation [N]:**
- whether long requests finish and clients retry safely;
- whether four replicas can carry peak load after zone loss;
- whether the database tolerates connections from surge, terminating and autoscaled Pods;
- whether the CNI enforces policy, and how the load balancer drains;
- database failover, backup consistency and cross-zone volume recovery.