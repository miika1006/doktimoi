# Decision memo: production API design on Kubernetes v1.32

**Decision: do not approve as proposed.** The PDB, rollout, networking and Secret settings do not deliver what the design implies. Approve after the P0 items in section 10.

Citations are relative to `docs/`. **Inference** marks my reasoning, and numeric settings are starting points unless cited.

## 1. Availability and the PDB

No, `minAvailable: 5` does not guarantee five available replicas.

- **Node failure:** PDBs cannot prevent involuntary disruptions, though these count against the budget. The docs say a budget "does not truly guarantee" the number. [`concepts/workloads/pods/disruptions.md:92-145`, `tasks/run-application/configure-pdb.md:106-165`]
- **Node drain:** Evictions are allowed only if five healthy Pods remain, so six healthy replicas permit one at a time. This protects only against tools that use the Eviction API, not direct deletion. [same ranges]
- **Rolling update:** Deployments are not limited by PDBs. `maxUnavailable: 2` therefore permits four available. [`concepts/workloads/pods/disruptions.md:133-136`, `concepts/workloads/controllers/deployment.md:1191-1199`]

**Recommendation:** Set `maxUnavailable: 0`, `maxSurge: 1` and a nonzero `minReadySeconds`, which otherwise defaults to 0. Provide spare capacity, because terminating Pods can push usage above `replicas + maxSurge`. [`concepts/workloads/controllers/deployment.md:327-332`, `:1201-1206`, `:1325-1328`]

Keep HPA `minReplicas` at six or more. At five replicas, this PDB allows no evictions and drains cannot complete. [`tasks/run-application/configure-pdb.md:157-161`]

## 2. Zone spreading

- **`topologyKey`** names the node label that defines a domain. Use `topology.kubernetes.io/zone`; consistent node labels are a prerequisite. [`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`, `:196-211`]
- **`maxSkew`**, under `DoNotSchedule`, is the maximum difference between a domain's matching Pods and the global minimum. [`:81-93`]
- **`DoNotSchedule`** leaves violating Pods pending. **`ScheduleAnyway`** only prefers lower skew. [`:124-126`, `:290-295`]

**Recommendation:** Use zone `maxSkew: 1` with `DoNotSchedule`, targeting 2/2/2, plus a `kubernetes.io/hostname` constraint with `ScheduleAnyway`. Add `matchLabelKeys: [pod-template-hash]` so each revision spreads independently. [`:128-165`]

**Zone loss (inference):** 2/2/2 drops to four replicas, below the PDB floor.

- By default, Pods stay bound to unreachable nodes for five minutes. [`concepts/scheduling-eviction/taint-and-toleration.md:281-290`]
- `nodeTaintsPolicy` defaults to `Ignore`, so failed nodes still count as a domain. Once that zone's count reaches zero, replacements may stay pending. `Honor` excludes nodes with untolerated taints. [`concepts/scheduling-eviction/topology-spread-constraints.md:180-190`]
- `minDomains: 3` would also force the minimum to zero if only two domains remain. [`:107-115`]

Choose explicitly between strict balance and recovery; I would use `Honor` and omit `minDomains`. Spread is not maintained after Pods are removed. [`:607-623`]

## 3. Probes

- **Startup:** Use the liveness endpoint, with `failureThreshold × periodSeconds` covering worst-case startup. The documented 30 × 10 example allows 300 seconds. Liveness and readiness do not begin until it succeeds. [`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:30-34`, `:311-347`]
- **Readiness:** Failure removes the Pod from Service endpoints; the container keeps running. [`concepts/workloads/pods/pod-lifecycle.md:485-490`, `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:420-423`]
- **Liveness:** Reaching the failure threshold triggers a container restart, as does startup-probe failure. Poorly designed probes can cause cascading failures under load. [`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:43-48`, `:413-419`]

**Recommendation:** Keep liveness local and cheap, with a higher failure threshold than readiness. Do not make it depend on the database (inference from the cascading-failure warning). The docs do not establish what happens to in-flight requests when readiness fails.

## 4. Termination

1. Deletion records the grace period, and the countdown starts **before** `preStop` runs. [`reference/kubernetes-api/workload-resources/pod-v1.md:1008`]
2. The kubelet runs `preStop`, then has the runtime send SIGTERM. If the hook outlives the grace period, there is a one-off two-second extension. [`concepts/workloads/pods/pod-lifecycle.md:591-610`]
3. At the same time, the control plane updates the EndpointSlices. Terminating endpoints are not immediately removed; they show `ready: false`, while `serving` tracks actual readiness. [`concepts/workloads/pods/pod-lifecycle.md:612-631`, `concepts/services-networking/endpoint-slices.md:91-121`]
4. At expiry, remaining processes receive SIGKILL. [`concepts/workloads/pods/pod-lifecycle.md:559-650`]

**Thirty seconds is the default, not a completion guarantee.** Set the grace period above `preStop` time + longest permitted request + margin. The application must stop accepting work and drain on SIGTERM. Kubelet node-pressure eviction can ignore both the PDB and the Pod's grace period. [`concepts/scheduling-eviction/node-pressure-eviction.md:32-36`]

## 5. Resources

- **CPU request:** Used for scheduling, and typically as a relative weight under contention. [`concepts/configuration/manage-resources-containers.md:18-23`, `:252-257`]
- **CPU limit:** A hard ceiling enforced by throttling. [`:43-46`]
- **Memory limit:** Enforced reactively by OOM kills. A container may exceed it temporarily and may then be killed. [`:48-53`]
- **HPA dependency:** Utilization is usage divided by request. If some containers lack the relevant request, Pod CPU utilization is undefined and the HPA takes no action for that metric. [`tasks/run-application/horizontal-pod-autoscale.md:96-102`, `:271-274`]

**Recommendation:** Set CPU requests on every container, including sidecars, from load tests. Set memory requests and limits. Use CPU limits cautiously, since throttling can have unintended autoscaling effects. [`concepts/security/security-checklist.md:142-148`]

## 6. HPA behaviour

The raw calculation is `ceil(current replicas × current metric / target)`, skipped within a default 0.1 tolerance. [`tasks/run-application/horizontal-pod-autoscale.md:129-147`] The result can differ because:

- **Missing metrics** are assumed to be 100% of target when scaling down and 0% when scaling up. [`:180-186`]
- **Not-yet-ready Pods** are set aside for CPU, then counted as 0% when scaling up. The defaults are a 30-second initial-readiness delay and a five-minute CPU initialization period. [`:163-191`]
- A recalculated ratio that reverses direction or falls within tolerance causes no action. Status still reports the original utilization. [`:193-202`]
- **Downscale stabilization** defaults to 300 seconds and uses the highest recommendation in that window. Scale-up has no window but is rate-limited. [`:213-218`, `:480-486`]

**Prerequisite:** A resource metrics provider such as Metrics Server. [`tasks/run-application/horizontal-pod-autoscale-walkthrough.md:42-48`] Remove `spec.replicas` from the manifest using the documented migration, because naive removal can temporarily reset the count to one. [`tasks/run-application/horizontal-pod-autoscale.md:562-592`, `reference/using-api/server-side-apply.md:426-433`]

## 7. Networking

Pods are non-isolated by default in each direction. Once a policy selects a Pod for a direction, only allowed traffic passes, plus replies and, for ingress, traffic from the Pod's own node. Policies are additive. A Pod-to-Pod connection needs both source egress **and** destination ingress to allow it. [`concepts/services-networking/network-policies.md:51-81`]

**Recommendation:**

1. Apply default-deny for ingress and egress. [`:254-262`]
2. Allow the expected clients to reach the API port.
3. Allow API egress to the database port, and matching database ingress from the API.
4. Allow DNS egress. The docs recommend this alongside default deny, and the example DNS Service exposes port 53 on UDP and TCP. [`concepts/security/multi-tenancy.md:215-222`, `tasks/administer-cluster/dns-debugging-resolution.md:160-175`]

**Prerequisite:** The CNI plugin must implement NetworkPolicy; otherwise policies have no effect. [`concepts/services-networking/network-policies.md:45-49`] Whether changes affect existing connections is implementation-defined. [`:464-472`]

## 8. Secrets

No, base64 is not sufficient. The docs describe a base64 credential as "obscured but not secret". [`concepts/configuration/secret.md:305-307`] Secrets are also stored unencrypted in etcd by default. [`:35-51`]

- **Git:** Remove the values and rotate them. Encryption at rest cannot protect a Git copy (inference). The docs suggest considering external secret stores. [`:42-48`]
- **Encryption at rest:** Configure a real provider first, since `identity` stores plaintext. Restart the API servers, verify in etcd, then rewrite existing Secrets. Prefer KMS: a locally stored raw key only moderately improves security. [`tasks/administer-cluster/encrypt-data.md:92-98`, `:355-366`, `:523-532`, `:590-615`]
- **RBAC:** Use namespaced, minimal roles. `list` and `watch` reveal contents just as `get` does. [`concepts/security/rbac-good-practices.md:27-40`, `:93-98`]
- **Pod creation:** Anyone who can create Pods or Deployments in a namespace can read its Secrets and use its service accounts. Restrict this permission and separate trust levels by namespace. [`:100-120`]

## 9. Storage

Dynamically provisioned PVs inherit the class's policy, which defaults to `Delete`. Otherwise "the PV must be edited or patched after it is created". [`concepts/storage/persistent-volumes.md:201-210`] **Inference:** changing the class does not update existing PVs, so patch each one. The passages I reviewed do not say this outright, or whether the field can be edited in place.

| Event | Result |
|---|---|
| PVC deleted, `Retain` | PV and data remain; manual reclamation is needed |
| PVC deleted, `Delete` | PV and external storage are removed, where the plugin supports it |
| StatefulSet deleted or scaled down | PVCs are retained by default |
| Same, with retention policy `Delete` | Affected PVCs are deleted; the PV policy then applies |

[`concepts/storage/persistent-volumes.md:178-210`, `concepts/workloads/controllers/statefulset.md:387-421`]

**Recommendation:** Use `Retain` for database PVs and keep both StatefulSet retention settings at `Retain`. For zonal storage, use `WaitForFirstConsumer`; `Immediate` can make Pods unschedulable. [`concepts/storage/storage-classes.md:168-189`] `Retain` is not a backup (inference).

## 10. Rollout and validation checklist

**P0: before production**
1. Remove Secrets from Git, rotate them, enable encryption, and restrict Secret and Pod-creation RBAC.
2. Patch existing database PVs to `Retain`, then test backup and restore.
3. Set `maxUnavailable: 0` and `maxSurge: 1`.
4. Add the three probes, SIGTERM draining and a measured grace period.
5. Set CPU requests on all containers and confirm that metrics are available.

**P1: in staging, then production**

6. Confirm CNI enforcement, add the allow rules (including DNS), then apply default deny. Test both allowed and denied paths.
7. Apply spread constraints and verify placement.
8. Set HPA bounds, with a minimum of at least six.

**P2: failure tests under load**

9. Test a rollout, a drain, a node loss and a zone loss separately, tracking errors and available replicas.

**Not guaranteed by these documents:**
- Long requests finishing within any chosen grace period.
- Four surviving replicas carrying peak load, or spare capacity for replacements.
- External load balancer and client behaviour during draining.
- Database failover, consistency, or connection capacity at HPA maximum.
- CNI enforcement and CSI topology or deletion behaviour in this cluster.
- Startup duration and probe thresholds under real load.