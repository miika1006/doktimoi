# Decision memo: production API design (Kubernetes v1.32)

**Decision: do not approve as proposed.** The rollout setting contradicts the availability target. Secrets in Git, default-allow networking and an unproven 30-second drain are also blockers. Paths are relative to `docs/`. *Inference* marks my reasoning; numeric recommendations are configuration choices, not documented guarantees.

## 1. Does the PDB guarantee five replicas?

**No.**

- **Node failure:** PDBs cannot prevent involuntary disruptions, though these count against the budget. The docs say a budget "does not truly guarantee" the count. [concepts/workloads/pods/disruptions.md:130-131; tasks/run-application/configure-pdb.md:148-155]
- **Node drain:** `kubectl drain` uses the Eviction API, which enforces the budget and retries refused evictions. Direct deletion is not the recommended path. "Healthy" means `Ready=True`. [concepts/workloads/pods/disruptions.md:107-116; tasks/run-application/configure-pdb.md:238-240]
- **Rolling update:** Deployments are not limited by PDBs, so `maxUnavailable: 2` permits four available Pods. [concepts/workloads/pods/disruptions.md:133-136; concepts/workloads/controllers/deployment.md:1191-1201]

**Recommend** `maxUnavailable: 0`, `maxSurge: 1` and a non-zero `minReadySeconds`. This needs spare capacity, and terminating Pods can push usage beyond the surge figure. [concepts/workloads/controllers/deployment.md:1203-1211, 1325-1330, 327-332]

Prefer PDB `maxUnavailable: 1`, which follows replica changes. A fixed `minAvailable: 5` permits no evictions if HPA reaches five replicas. Set HPA `minReplicas` to at least 6. [tasks/run-application/configure-pdb.md:157-161, 174-176]

## 2. Zone spreading

- **`topologyKey`** names the node label defining a domain; use `topology.kubernetes.io/zone`.
- **`maxSkew`**, under `DoNotSchedule`, caps the difference between the target domain's matching Pods and the global minimum. A value of 1 targets 2/2/2.
- **`DoNotSchedule`** leaves violating Pods Pending. **`ScheduleAnyway`** only prefers lower skew.

[concepts/scheduling-eviction/topology-spread-constraints.md:83-125, 207-211, 292-295]

**Zone loss** (*inference* from 2/2/2): four Pods remain, below the target of five. By default, Pods stay bound to unreachable nodes for five minutes. [concepts/scheduling-eviction/taint-and-toleration.md:275-283]

With `DoNotSchedule`, the result then depends on whether the lost zone still counts:

- **Still counted, with zero Pods:** replacements would exceed the skew and stay Pending.
- **Nodes gone:** the zone drops out and 3/3 is possible, unless `minDomains: 3` forces the minimum to zero.

Domains come from existing nodes, and node taints are ignored by default. Balance is not maintained after Pods are removed. [concepts/scheduling-eviction/topology-spread-constraints.md:109-112, 179-185, 605-623]

**Recommend** `maxSkew: 1` with `ScheduleAnyway`, plus skew alerts, because recovery matters more here than strict balance. Keeping five Pods through a zone loss requires about eight, placed 3/3/2 (*inference*).

## 3. Probes

- **Startup:** set `failureThreshold × periodSeconds` above worst-case startup. Liveness and readiness begin only after it succeeds. Exhausting it kills the container, subject to `restartPolicy`.
- **Readiness:** failure removes the Pod from Service endpoints, but the container keeps running.
- **Liveness:** reaching `failureThreshold` restarts the container. Limit it to unrecoverable faults such as deadlock.

[concepts/workloads/pods/pod-lifecycle.md:482-500; tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-48, 313-347, 398-422]

Example: `periodSeconds: 10` and `failureThreshold: 30` allow 300 seconds; replace these with measured values. Do not make liveness depend on the database: a database outage could restart every replica (*inference*). A readiness check on required back ends is documented, but could remove every endpoint at once (*inference*). [concepts/workloads/pods/pod-lifecycle.md:524-529]

## 4. Termination

1. Deletion records the grace deadline, and the clock starts **before** `preStop`.
2. `preStop` runs. SIGTERM follows its completion, so hook time consumes the budget. A hook still running at expiry gets a one-off two-second extension.
3. In parallel, the control plane updates EndpointSlices. Terminating endpoints are not removed immediately. They report `ready=false`, while `serving` tracks actual readiness.
4. At expiry, remaining processes receive SIGKILL.

[concepts/workloads/pods/pod-lifecycle.md:559-645; reference/kubernetes-api/workload-resources/pod-v1.md:1008; concepts/services-networking/endpoint-slices.md:91-122]

`publishNotReadyAddresses` is an exception to `ready=false`. kube-proxy may also send traffic to terminating endpoints when the policy is `Local` and all local endpoints are terminating. [concepts/services-networking/endpoint-slices.md:91-98; reference/networking/virtual-ips.md:619-634]

**Thirty seconds is the default limit, not a completion guarantee.** Size the grace period above `preStop` plus the longest accepted request plus margin. The application must handle SIGTERM and drain.

## 5. Resources

- **CPU request:** the denominator for HPA utilization. A container may exceed it when the node has spare CPU.
- **CPU limit:** a hard ceiling enforced by throttling.
- **Memory limit:** enforced reactively by OOM kill, so a container may exceed it briefly and may then be killed.

[concepts/configuration/manage-resources-containers.md:29-53]

If any container in a Pod lacks the relevant CPU request, that Pod's utilization is undefined and HPA takes no action for that metric. Check sidecars too. However, a limit without a request is copied as the request, absent an admission default. [tasks/run-application/horizontal-pod-autoscale.md:87-102; concepts/configuration/manage-resources-containers.md:62-67]

**Recommend** explicit CPU and memory requests on every container, a memory limit, and a CPU limit only after load testing. The docs warn that throttling can affect autoscaling. [concepts/security/security-checklist.md:142-148]

## 6. HPA behaviour

The base calculation is `ceil(currentReplicas × current/desired)`. The result may differ for these reasons:

- **Tolerance:** no action when the ratio is within 0.1 of 1.0 by default.
- **Missing metrics:** those Pods are assumed at 100% of target for scale-down and 0% for scale-up.
- **Not-yet-ready Pods:** set aside for CPU, then counted as 0% on scale-up.
- **Recalculation:** no scaling if the adjusted ratio reverses direction or falls within tolerance. Status still shows the original average.
- **Stabilization:** scale-down uses the highest recommendation from the past **300 seconds**. Scale-up has no window by default, but is limited to the greater of four Pods or 100% per 15 seconds.

[tasks/run-application/horizontal-pod-autoscale.md:129-218, 434-486]

**Prerequisite:** a resource metrics API, usually Metrics Server, which is deployed separately. Remove `spec.replicas` from the manifest using the documented migration; careless removal can drop the Deployment to one Pod. [tasks/run-application/horizontal-pod-autoscale.md:112-118, 564-599]

## 7. Least-privilege networking

Pods are non-isolated in each direction until a policy selects them for that direction. Policies are additive, and allowed traffic is their union. A Pod-to-Pod connection needs **both** source egress and destination ingress to allow it. Reply traffic is implicit. [concepts/services-networking/network-policies.md:51-81]

**Recommend** default-deny ingress and egress in each namespace, then allow:

- approved clients → API port;
- API egress → database port, **and** database ingress ← API;
- API egress → cluster DNS on UDP **and** TCP 53. Default-deny egress otherwise blocks DNS (*inference*), and an omitted protocol means TCP only.

[concepts/services-networking/network-policies.md:208-262; tasks/administer-cluster/dns-debugging-resolution.md:160-171; reference/kubernetes-api/policy-resources/network-policy-v1.md:207-209]

**Prerequisite:** a network plugin that implements NetworkPolicy; otherwise policies have no effect. Policies cannot target Services by name, provide TLS, or block access from the Pod's own node. The effect on existing connections is implementation-defined. [concepts/services-networking/network-policies.md:45-49, 430-473]

## 8. Secrets

**Base64 is not sufficient.** The docs call a base64 credential "obscured but not secret". Secrets are also stored unencrypted in etcd by default. [concepts/configuration/secret.md:305-307, 36-48]

- **Git:** remove the values and rotate every exposed credential. Encrypting etcd does not protect Git copies (*inference*).
- **At rest:** configure `EncryptionConfiguration` with a non-`identity` provider **first**, preferably KMS v2. Rewrite existing Secrets, because only new writes are encrypted automatically, then verify in etcd. [tasks/administer-cluster/encrypt-data.md:149-154, 523-577, 590-607; tasks/administer-cluster/kms-provider.md:10-13]
- **RBAC:** use namespace-scoped grants without wildcards. `list` and `watch` reveal contents just as `get` does. [concepts/security/rbac-good-practices.md:23-35, 93-98]
- **Pod creation:** anyone who can create Pods or Deployments can mount the namespace's Secrets and use any of its ServiceAccounts. Restrict workload creation, separate trust levels by namespace, and enforce Pod Security Standards. [concepts/security/rbac-good-practices.md:100-120]

## 9. Storage

Dynamically provisioned PVs **inherit** the class policy, which defaults to `Delete`. The docs say an unsuitable PV must otherwise be edited or patched after creation. Therefore, changing the class policy does not alter existing PVs (*inference*); patch each one. The supplied docs do not establish whether the class field can be edited in place. [concepts/storage/persistent-volumes.md:201-210; concepts/storage/storage-classes.md:126-135]

- **`Retain`:** after PVC deletion, the PV becomes "released", with its data intact. It needs manual reclamation.
- **`Delete`:** removes the PV and the external storage asset, where the plugin supports it.

[concepts/storage/persistent-volumes.md:185-210]

**PVC deletion** triggers the reclaim policy, but is postponed while a Pod uses the claim. **StatefulSet deletion or scale-down** retains PVCs by default. `persistentVolumeClaimRetentionPolicy` can set `whenDeleted` or `whenScaled` to `Delete`, and the PV policy then applies. [concepts/storage/persistent-volumes.md:123-137; concepts/workloads/controllers/statefulset.md:387-423]

**Recommend** `Retain` for database PVs and `Retain` for both StatefulSet settings. `Retain` is not a backup.

## 10. Prioritized rollout and validation

**P0: before production**
1. Remove Secrets from Git, rotate them, encrypt at rest, and audit RBAC and workload creators.
2. Patch database PVs to `Retain`, then test backup and restore.
3. Set `maxUnavailable: 0`, `maxSurge: 1`, and the revised PDB.
4. Set requests on all containers and confirm metrics are available.

**P1: in staging**

5. Tune probes from measured cold starts.
6. Set the grace period from request-duration data, then terminate Pods under load.
7. Confirm plugin support, then introduce allow rules and default-deny together. Test DNS, the database and denied paths.
8. Apply zone spreading and `minReplicas`.

**P2: failure rehearsal**

9. Drain a node, kill a node, and simulate zone loss.
10. Roll out during peak load and HPA activity, and rehearse rollback.

**Not guaranteed by these documents:**
- Long requests finishing within any chosen grace period, or clients and load balancers draining correctly.
- Enough capacity in the surviving zones for replacements and surge.
- Four or five Pods being enough for peak load.
- The network plugin's enforcement, timing and handling of existing connections.
- Database failover, connection limits as HPA scales, data consistency, and restorable backups.
- Volumes being attachable from another zone. `WaitForFirstConsumer` helps initial placement only (*inference*). [concepts/storage/storage-classes.md:177-189]

**Approve once all P0 items are complete and steps 5–9 pass.**