# Decision memo: production API design

**Decision: do not approve as proposed.** The rollout setting conflicts with the availability target, and the network and Secret designs are unsafe. The grace period and storage lifecycle are unproven.

Paths are relative to `docs/`. "Inference" marks my reasoning from the cited text.

## 1. PDB and rollout

No, the PDB guarantees five replicas in none of these cases by itself.

- **Node failure:** PDBs cannot prevent involuntary disruptions, though these count against the budget (`concepts/workloads/pods/disruptions.md:130-131`). The docs say a PDB does not truly guarantee the specified count (`tasks/run-application/configure-pdb.md:148-155`).
- **Drain:** Evictions are allowed only if five healthy Pods remain (`tasks/run-application/configure-pdb.md:131-132`). With six healthy, one may go. This requires tools that use the Eviction API; direct deletion bypasses PDBs (`concepts/workloads/pods/disruptions.md:62-65,107-109`).
- **Rolling update:** Deployments are not limited by PDBs (`concepts/workloads/pods/disruptions.md:133-136`). `maxUnavailable: 2` permits four available Pods (`concepts/workloads/controllers/deployment.md:328-329`).

**Configure:**
- Set `maxUnavailable: 0`, `maxSurge: 1` and a tested `minReadySeconds` (`concepts/workloads/controllers/deployment.md:1189-1206,1325-1327`).
- Reserve spare capacity, because terminating Pods can push usage above the surge limit (`concepts/workloads/controllers/deployment.md:327-332`).
- Keep HPA `minReplicas` at 6 or more. At five replicas, `minAvailable: 5` blocks drains (`tasks/run-application/configure-pdb.md:157-161`).
- Consider PDB `maxUnavailable: 1`, which follows replica changes (`tasks/run-application/configure-pdb.md:174-176`).

## 2. Zone spreading

`topologyKey` names the node label that defines a domain; use `topology.kubernetes.io/zone`. With `DoNotSchedule`, `maxSkew` caps the difference between the target domain's matching Pods and the global minimum. `ScheduleAnyway` only prefers lower skew (`concepts/scheduling-eviction/topology-spread-constraints.md:82-93,117-126,206-211`).

**Configure:** `maxSkew: 1` with `DoNotSchedule` across zones, targeting 2/2/2. Add a softer hostname constraint. Consistent node labels are a prerequisite (`concepts/scheduling-eviction/topology-spread-constraints.md:256-260`).

**Zone loss (inference):**
- A 2/2/2 layout drops to four Pods, so six replicas cannot keep five through a zone failure. Eight, spread 3/3/2, can.
- Failed-node Pods stay bound for five minutes by default (`concepts/scheduling-eviction/taint-and-toleration.md:274-282`).
- Tainted nodes count as eligible by default (`concepts/scheduling-eviction/topology-spread-constraints.md:179-185`). A dead zone with zero Pods can therefore hold the minimum at zero and leave replacements Pending.
- `nodeTaintsPolicy: Honor` can exclude that zone. `minDomains: 3` would reintroduce the block if fewer than three domains are eligible (`concepts/scheduling-eviction/topology-spread-constraints.md:109-112`).

Spread is not maintained after Pods are removed (`concepts/scheduling-eviction/topology-spread-constraints.md:607-611`).

## 3. Probes

- **Startup:** Set `failureThreshold × periodSeconds` above the worst-case startup time. Liveness and readiness do not begin until it succeeds; exhausting it kills the container, subject to `restartPolicy` (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35,313-347`).
- **Readiness:** Failure removes the Pod from Service endpoints but leaves the container running (`concepts/workloads/pods/pod-lifecycle.md:485-490`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:419-422`). It may check strictly required backends (`concepts/workloads/pods/pod-lifecycle.md:524-528`).
- **Liveness:** Reaching the failure threshold restarts the container (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:412-418`). Check only unrecoverable faults, because poor liveness probes can cause cascading failures (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:37-48`). I would exclude the database.

## 4. Termination

1. Deletion records the grace period, and its countdown begins **before** `preStop` runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1008`).
2. `preStop` runs, followed by SIGTERM. If the hook overruns, the kubelet requests a one-off two-second extension (`concepts/workloads/pods/pod-lifecycle.md:591-604`).
3. In parallel, the control plane updates endpoints. Terminating endpoints are not removed immediately, but report `ready: false`; `serving` exposes their actual readiness (`concepts/workloads/pods/pod-lifecycle.md:612-632`).
4. At expiry, remaining processes receive SIGKILL (`concepts/workloads/pods/pod-lifecycle.md:636-639`).

**Thirty seconds is a default, not a completion guarantee.** Set the grace period above `preStop` time plus the longest permitted request plus margin. The application must handle SIGTERM and drain.

One exception affects draining: with traffic policy `Local`, kube-proxy may forward to terminating endpoints when all local endpoints are terminating (`reference/networking/virtual-ips.md:623-634`).

## 5. CPU and memory

- **CPU request:** Used for scheduling, and typically as a weight under contention (`concepts/configuration/manage-resources-containers.md:232-241,255-257`).
- **CPU limit:** Enforced by throttling; runtimes do not kill containers for excessive CPU use (`concepts/configuration/manage-resources-containers.md:43-46,275-276`).
- **Memory limit:** Enforced reactively by OOM kills, so an over-limit container may not die immediately (`concepts/configuration/manage-resources-containers.md:48-53`).
- **HPA:** Utilization is a percentage of the request. If any container lacks the relevant request, the Pod's CPU utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`). If only a limit is set, Kubernetes copies it to the request (`concepts/configuration/manage-resources-containers.md:63-67`).

**Configure:** CPU requests on every container, including sidecars. Throttling could lengthen startup and draining (inference), so load-test any CPU limit.

## 6. HPA behavior

The raw formula is `ceil(currentReplicas × currentMetric / desiredMetric)`, with a default tolerance of 0.1 (`tasks/run-application/horizontal-pod-autoscale.md:131-147`). Results can differ because:

- **Missing metrics** are assumed to be 100% of target for scale-down and 0% for scale-up (`tasks/run-application/horizontal-pod-autoscale.md:183-186`).
- **Not-yet-ready Pods** are set aside for CPU, then counted as 0% when scaling up (`tasks/run-application/horizontal-pod-autoscale.md:163-165,188-191`).
- **Recalculation** that reverses direction or falls within tolerance causes no action. HPA status still shows the original average (`tasks/run-application/horizontal-pod-autoscale.md:193-202`).
- **Downscale stabilization** uses the highest recommendation from the past five minutes by default (`tasks/run-application/horizontal-pod-autoscale.md:213-218`).
- **Rate policies** and replica bounds also apply (`tasks/run-application/horizontal-pod-autoscale.md:480-486`).

**Prerequisite:** a resource metrics API, usually Metrics Server, which is launched separately (`tasks/run-application/horizontal-pod-autoscale.md:113-116`). Omit `.spec.replicas` from the Deployment manifest (`concepts/workloads/controllers/deployment.md:1135-1140`).

## 7. Least-privilege networking

Pods are non-isolated in each direction until a policy selects them for that direction. Policies are additive, and both the source's egress and the destination's ingress must allow a connection (`concepts/services-networking/network-policies.md:59-81`).

**Configure:**
1. Default-deny ingress and egress (`concepts/services-networking/network-policies.md:254-262`).
2. API ingress only from approved clients, on the API port.
3. API egress to the database, plus matching database ingress.
4. DNS egress. Default deny plus a DNS allowance is the recommended multi-tenant pattern (`concepts/security/multi-tenancy.md:217-220`). The example DNS Service uses UDP and TCP 53 (`tasks/administer-cluster/dns-debugging-resolution.md:166-168`).

Without a supporting network plugin, policies have no effect (`concepts/services-networking/network-policies.md:47-49`). Changes may or may not affect existing connections (`concepts/services-networking/network-policies.md:466-472`). NetworkPolicy provides no TLS (`concepts/services-networking/network-policies.md:449`).

## 8. Secrets

**Base64 is insufficient.** The docs describe a base64 value as "obscured but not secret" (`concepts/configuration/secret.md:306`). Remove these Secrets from Git and rotate them; that is my recommendation, as I found no Git-specific guidance in this corpus.

- **Encryption at rest:** Secrets are unencrypted in etcd by default (`concepts/configuration/secret.md:36-37`). Put a non-`identity` provider first (`tasks/administer-cluster/encrypt-data.md:58-73`). Local keys do not protect against control-plane host compromise; KMS v2 is an alternative (`tasks/administer-cluster/encrypt-data.md:278-295,315-320`). Rewrite existing Secrets, since encryption happens on write (`tasks/administer-cluster/encrypt-data.md:525-527,592-607`). None of this protects copies in Git (inference).
- **RBAC:** Use namespace-scoped, non-wildcard permissions. `list` and `watch` reveal contents as `get` does (`concepts/security/rbac-good-practices.md:27-36,95-98`).
- **Pod creation:** Anyone who can create Pods, or Deployments, can read any Secret in that namespace (`concepts/configuration/secret.md:38-40`). They can also gain its ServiceAccounts' API access (`concepts/security/rbac-good-practices.md:102-108`).

## 9. Storage

Dynamically provisioned PVs inherit the class's policy, which defaults to `Delete`; otherwise the PV itself must be edited or patched (`concepts/storage/persistent-volumes.md:205-210`; `concepts/storage/storage-classes.md:128-132`). **Changing the class therefore does not update existing PVs (inference).** Inspect and patch each one.

| Policy | After PVC deletion |
|---|---|
| `Retain` | PV and data remain, "released"; reuse needs manual work (`concepts/storage/persistent-volumes.md:187-199`) |
| `Delete` | PV and backing asset are removed, where the plugin supports it (`concepts/storage/persistent-volumes.md:203-205`) |

PVC deletion triggers reclamation, but waits while a Pod uses the claim (`concepts/storage/persistent-volumes.md:133-136`). Deleting or scaling down a StatefulSet does **not** delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). `persistentVolumeClaimRetentionPolicy: Delete` changes that, after which the PV's reclaim policy applies (`concepts/workloads/controllers/statefulset.md:397-415,438-445`).

**Configure:** `Retain` for database PVs, and `WaitForFirstConsumer` for zonal storage if the CSI driver supports it (`concepts/storage/storage-classes.md:177-195`). `Retain` is not a backup.

## 10. Prioritized checklist

**P0: before production**
1. Remove Secrets from Git, rotate them, encrypt etcd data and verify it. Restrict Secret access and workload creation.
2. Patch database PVs to `Retain`; test backup and restore.
3. Set rollout to 0 unavailable/1 surge, and HPA minimum to at least 6, or 8 if five must survive zone loss.
4. Set CPU requests and confirm metrics are available.
5. Tune probes and the grace period from measured times.

**P1: staged rollout**
1. Confirm CNI enforcement, then apply allow rules and default deny together. Test DNS, permitted paths and denied paths.
2. Apply zone spreading and verify actual placement.
3. Under load, test a rollout, a drain, and both concurrently.
4. Simulate node and zone loss; check for Pending Pods.

**P2: ongoing**
1. Alert on PDB allowed disruptions, HPA conditions, OOM kills, throttling and skew.
2. Review RBAC periodically.

**Not established by these documents**
- That long requests finish within any chosen grace period, or that clients retry safely.
- That five replicas, or the survivors of a zone loss, can carry peak load.
- That spare capacity exists for surge and failover.
- That your CNI, load balancer and CSI driver behave as required.
- That the database has adequate replication, failover, connection capacity and recoverable backups.