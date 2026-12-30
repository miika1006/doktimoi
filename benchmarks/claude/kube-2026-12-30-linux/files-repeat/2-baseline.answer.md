# Decision memo: production API design (Kubernetes v1.32)

**Decision: do not approve as proposed.** The rollout setting undercuts the availability target, 30 seconds may cut off long requests, and the network and Secret choices are unsafe. Approve after the changes below pass validation.

Paths are relative to `docs/`. "Inference" marks my reasoning from the cited text.

## 1. PDB and rollout

**No, not in all three cases.**

- **Node failure:** not protected. PDBs cannot prevent involuntary disruptions, though these count against the budget (`concepts/workloads/pods/disruptions.md:130-131`; `tasks/run-application/configure-pdb.md:149-154`).
- **Node drain:** protected only when the tool uses the Eviction API. Evictions must leave five healthy pods; direct deletion bypasses the PDB (`configure-pdb.md:131-132`; `disruptions.md:62-65,107-116`).
- **Rolling update:** not limited by the PDB (`disruptions.md:133-136`). With `maxUnavailable: 2`, the floor is four of six (inference from `concepts/workloads/controllers/deployment.md:1191-1199`).

**Choose:** `maxUnavailable: 0`, `maxSurge: 1`, and a `minReadySeconds` value based on testing (`deployment.md:1191-1211,1323-1327`).

**Prerequisite:** spare capacity for the surge pod plus terminating pods, which are not counted as available (`deployment.md:327-332`).

Set HPA `minReplicas` to at least 6. At five replicas, `minAvailable: 5` permits no evictions and drains never complete (`configure-pdb.md:157-161`). A PDB with `maxUnavailable: 1` is equivalent at six replicas and adapts to scaling (`configure-pdb.md:174-176`).

## 2. Zone spreading

**Choose:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, and a selector matching the pod labels, targeting 2/2/2. Add `matchLabelKeys: [pod-template-hash]` so each revision spreads separately.

- `topologyKey` names the node label that defines domains. With `DoNotSchedule`, `maxSkew` caps the difference between the target domain and the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:82-93,117-122,142-148`).
- `DoNotSchedule` leaves violating pods Pending. `ScheduleAnyway` only prefers lower skew (`:124-126,294-295`).

**Zone loss:** 2/2/2 drops to four pods, below five (inference). By default, pods stay bound to failed nodes for five minutes (`concepts/scheduling-eviction/taint-and-toleration.md:274-282`).

Replacements may then stay Pending under `DoNotSchedule`. Node taints are ignored by default, so the failed zone can still count as a domain with zero pods (inference from `topology-spread-constraints.md:179-185`). `nodeTaintsPolicy: Honor` should exclude its tainted nodes; `minDomains: 3` would restore the zero minimum (`:109-112`).

I recommend `ScheduleAnyway` if recovery matters more than strict balance. To keep five pods through a zone loss, run at least nine at 3/3/3 (arithmetic).

**Not guaranteed:** balance after pods are removed (`:607-611`).

## 3. Probes

**Choose all three:**

- **Startup:** use the liveness endpoint, with `failureThreshold × periodSeconds` above worst-case startup. Liveness and readiness begin only after it succeeds; exhausting it kills the container, subject to restart policy (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35,311-347`).
- **Readiness:** after `failureThreshold` consecutive failures, the pod becomes unready and leaves Service load balancing, but the container keeps running (`:23-29,412-422`).
- **Liveness:** the same threshold triggers a restart. Test only unrecoverable failure, because poor probes can cause cascading failures (`:37-48,415-418`).

Keep database checks out of liveness. Readiness may check strict dependencies (`concepts/workloads/pods/pod-lifecycle.md:524-528`), but a shared database outage could then make every replica unready (inference).

## 4. Termination

1. Deletion records the grace period. The countdown starts **before** `preStop` runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1006-1008`).
2. `preStop` runs, then TERM goes to process 1 in each container. A hook still running at expiry gets one 2-second extension (`pod-lifecycle.md:591-610`).
3. In parallel, the control plane updates EndpointSlices. Terminating endpoints remain listed, but `ready` is false, so load balancers do not use them for regular traffic; `serving` shows actual readiness (`:612-632`).
4. At expiry, remaining processes receive SIGKILL (`:636-639`).

Two exceptions apply: `publishNotReadyAddresses` keeps `ready` true (`concepts/services-networking/endpoint-slices.md:93-98`), and kube-proxy may use terminating endpoints under the `Local` traffic policy (`reference/networking/virtual-ips.md:623-634`).

**No, 30 seconds does not guarantee completion.** Set the grace period above `preStop` time plus the longest permitted request plus margin. The application must handle TERM by refusing new work and draining. Simultaneous endpoint updates and shutdown do not establish that every client stops sending before TERM (inference).

## 5. CPU, memory and HPA

- **CPU request:** used for scheduling and typically as a weight under contention.
- **CPU limit:** a hard ceiling enforced by throttling; runtimes do not kill containers for excessive CPU use.
- **Memory limit:** enforced reactively by OOM kills, so a container may exceed it briefly.

Sources: `concepts/configuration/manage-resources-containers.md:43-53,232-236,252-265,275-276`.

HPA utilization is a percentage of the **request**. If any container lacks the relevant request, pod CPU utilization is undefined and HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`). If a limit is set without a request, Kubernetes copies the limit unless admission supplied a default (`manage-resources-containers.md:63-67`).

**Choose:** CPU and memory requests on every container, including sidecars, and a memory limit. Load-test any CPU limit, since throttling could slow startup and requests (inference).

## 6. HPA behavior

**Prerequisite:** a Metrics API provider such as metrics-server (`horizontal-pod-autoscale.md:352-361`).

- **Missing metrics:** pods are assumed to use 100% of target for scale-down and 0% for scale-up (`:183-186`).
- **Not-yet-ready pods:** set aside for CPU, then counted as 0% on scale-up. The defaults are a 30-second initial readiness delay and a 5-minute CPU initialization period (`:163-178,188-191`). Slow startup may therefore dampen scaling (inference).
- **Downscale:** the default window is 300 seconds, using the highest recommendation within it (`:213-218,448-453`).

The result can also differ from `ceil(current × ratio)` because of the 10% tolerance, a recalculated ratio that reverses direction, multiple metrics, replica bounds and rate policies (`:145-147,193-211,344-348,480-486`). Status shows the original average, not the adjusted one (`:199-202`).

Omit `.spec.replicas` from the Deployment manifest when HPA manages it (`deployment.md:1135-1140`).

## 7. Networking

**Prerequisite:** a network plugin that enforces NetworkPolicy. Without one, policies have no effect (`concepts/services-networking/network-policies.md:47-49`).

Pods are non-isolated by default. Ingress and egress isolation are independent, and allow rules are additive, so a new policy cannot override an existing broad allow. Both source egress and destination ingress must permit a connection; replies are implicitly allowed (`:53-81`).

**Choose:**

1. Default-deny both directions in the API and database namespaces (`:254-262`).
2. API ingress only from the approved client or gateway, on the API port.
3. API egress to the database port, with matching database ingress from API pods.
4. API egress to cluster DNS on UDP and TCP 53. The docs show those Service ports (`tutorials/services/connect-applications-service.md:223-232`); verify your DNS labels and any node-local cache.

**Limits:** policies cannot target Services by name, provide TLS, or block traffic from the pod's own node (`network-policies.md:449-462`). Effects on existing connections are implementation-defined (`:464-472`).

## 8. Secrets

**No.** The docs describe a base64 credential as "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Remove Secrets from Git and rotate any already committed; this is my recommendation, as the reviewed passages do not address Git.

- **Encryption at rest:** Secrets are stored unencrypted in etcd by default (`secret.md:35-51`). Configure a non-`identity` provider first, then rewrite existing Secrets (`tasks/administer-cluster/encrypt-data.md:55-72,590-607`). Local keys do not protect against control-plane host compromise; KMS keeps the key encryption key outside Kubernetes (`:315-335`). Neither protects Git copies or authorized API reads (inference).
- **RBAC:** use namespaced, minimal, non-wildcard grants. `list` and `watch` reveal contents just as `get` does (`concepts/security/rbac-good-practices.md:27-36,93-98`).
- **Pod creation:** anyone who can create Pods or Deployments can mount the namespace's Secrets and use its service accounts (`:100-120`). Restrict CI identities too, and separate trust levels by namespace.

## 9. Storage

**Changing the class should not alter existing PVs.** Dynamic PVs inherit the policy when created; otherwise the PV itself must be edited or patched (inference from `concepts/storage/storage-classes.md:128-135`; `concepts/storage/persistent-volumes.md:205-210`).

| Policy | After PVC deletion |
|---|---|
| `Retain` | PV becomes "released"; data remains and needs manual reclamation (`persistent-volumes.md:185-199`) |
| `Delete` (default) | PV and backing asset are removed, where the plugin supports it (`:201-207`) |

- **PVC deletion** triggers the PV's reclaim policy, but is postponed while a pod uses the claim (`:133-136,180-183`).
- **StatefulSet deletion or scale-down** keeps PVCs by default. `whenDeleted` or `whenScaled: Delete` changes that, after which the PV policy applies (`concepts/workloads/controllers/statefulset.md:52-54,391-423,438-445`).

**Choose:** `Retain` on database PVs and both StatefulSet policies. Use `WaitForFirstConsumer` for zonal storage, if the driver supports it (`storage-classes.md:177-195`). `Retain` is not a backup.

## 10. Prioritized checklist

**Before launch**

1. Remove and rotate Git-stored Secrets; enable encryption, rewrite Secrets, and audit RBAC and workload creators.
2. Patch existing database PVs to `Retain`; test backup and restore.
3. Set `maxUnavailable: 0`, `maxSurge: 1` and `minReplicas: 6` or higher; confirm capacity.
4. Add probes, requests and limits; size the grace period from measured request durations.
5. Apply zone spreading and verify node labels.
6. Confirm CNI enforcement, then stage allow rules before default-deny.

**Validate in staging**

7. Roll out under load with long requests; check for errors and at least five available pods.
8. Drain a node, kill a node, and simulate zone loss separately.
9. Load-test HPA, including missing metrics and slow-starting pods.
10. Test allowed and denied network paths, including DNS.

**Not guaranteed by these documents**

- That requests finish, or that the application handles TERM correctly.
- That five replicas, or the survivors of a zone loss, can carry peak load.
- That your CNI, load balancer and CSI driver behave as required.
- That the database fails over, stays consistent, or accepts the connections created by scaling and surge.
- That spare capacity exists in the surviving zones.