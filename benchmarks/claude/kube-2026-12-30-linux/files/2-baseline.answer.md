I've finished reading the docs and am now writing up the memo.

# Decision memo: production API design (Kubernetes v1.32)

**Decision: do not approve as proposed.** The rollout setting conflicts with the availability target. Networking and Secret handling are unsafe, and 30 seconds is unproven for long requests. Paths are relative to `docs/`. **[G]** = documented behaviour, **[C]** = our configuration choice, **[P]** = prerequisite, **[N]** = not established by the docs, **[I]** = my inference.

## 1. PDB and rollout

The PDB does not guarantee five available replicas in all three cases.

- **Node failure:** no. PDBs cannot prevent involuntary disruptions, though these count against the budget [G] (`concepts/workloads/pods/disruptions.md:130-131`; `tasks/run-application/configure-pdb.md:148-155`).
- **Node drain:** yes, for evictions only. An eviction must leave five healthy Pods [G] (`configure-pdb.md:131-132`). The tooling must use the Eviction API [P], because direct deletion bypasses PDBs (`disruptions.md:62-65,107-116`).
- **Rolling update:** no. Deployments are not limited by PDBs, although Pods made unavailable by the rollout consume budget [G] (`disruptions.md:133-136`). `maxUnavailable: 2` permits four available Pods (`concepts/workloads/controllers/deployment.md:328-331`).

**Recommendation [C]:**
- Set rollout `maxUnavailable: 0`, `maxSurge: 1` and a nonzero `minReadySeconds` (`deployment.md:1191-1211,1325-1328`). Surge needs spare capacity, and terminating Pods can add more (`deployment.md:328-331`).
- Use PDB `maxUnavailable: 1`, which follows replica changes (`configure-pdb.md:174-176`). A fixed `minAvailable: 5` blocks drains if the HPA settles at five (`configure-pdb.md:157-161`).
- Set HPA `minReplicas: 6`, and omit Deployment `.spec.replicas` (`deployment.md:1135-1140`).
- Consider `unhealthyPodEvictionPolicy: AlwaysAllow` (`disruptions.md:138-141`).

## 2. Zone spreading

Target 2/2/2, using `topologyKey: topology.kubernetes.io/zone` and `maxSkew: 1` [C].

- **`topologyKey`** names the node label that defines a domain. Consistent labels are required [P] (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122,256-260`).
- **`maxSkew`** with `DoNotSchedule` caps the difference between the target domain and the global minimum (`:82-93`).
- **`DoNotSchedule`** leaves violating Pods Pending. **`ScheduleAnyway`** only prefers lower skew (`:124-126,294-295`).

**When a zone is lost,** a 2/2/2 layout drops to four Pods [I]. By default, eviction from unreachable nodes starts after five minutes (`concepts/architecture/nodes.md:221-225`). Replacements may then stay Pending: taints are ignored by default, so the failed zone can still count as an empty domain [I] (`topology-spread-constraints.md:179-185`). `minDomains: 3` can also block them, by treating the minimum as zero (`:109-112`).

I recommend `nodeTaintsPolicy: Honor`, no `minDomains`, and `matchLabelKeys: [pod-template-hash]` (`:142-148`), all tested in a zone-loss drill. If recovery matters more than balance, use `ScheduleAnyway`. Spread is not maintained when Pods are removed (`:607-611`).

## 3. Probes

- **Startup:** use the liveness endpoint, with `failureThreshold × periodSeconds` above worst-case startup. Other probes begin only after it succeeds; exhausting it kills the container, subject to `restartPolicy` [G] (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35,313-347`).
- **Readiness:** failure stops Service traffic but does not restart the container (`:356-358,419-422`). It may check strictly required backends (`concepts/workloads/pods/pod-lifecycle.md:524-528`). A shared database failure could then unready every replica [I].
- **Liveness:** detect only unrecoverable local failure, not database health. Reaching `failureThreshold` triggers a restart (`configure-liveness-readiness-startup-probes.md:37-48,412-418`).

Thresholds must come from measured startup times [N].

## 4. Termination

1. Deletion records the grace period. **The countdown begins before `preStop` runs** (`reference/kubernetes-api/workload-resources/pod-v1.md:1008`).
2. `preStop` runs, then the runtime sends SIGTERM (or the image's `STOPSIGNAL`). An overrunning hook gets one two-second extension (`concepts/workloads/pods/pod-lifecycle.md:572,591-604`).
3. In parallel, the control plane updates EndpointSlices. Terminating endpoints are not removed immediately, but `ready` becomes false; `serving` reports actual readiness (`pod-lifecycle.md:612-632`). The exception is `publishNotReadyAddresses` (`concepts/services-networking/endpoint-slices.md:93-98`).
4. At expiry, remaining processes receive SIGKILL (`pod-lifecycle.md:637-639`).

**Thirty seconds is a limit, not a completion guarantee.** Set the period above `preStop` + endpoint/load-balancer propagation + longest permitted request + margin [C]. The application must stop accepting work and drain on SIGTERM. Propagation time and client behaviour are [N].

## 5. CPU and memory

- **CPU request:** used for scheduling, and typically a weighting under contention (`concepts/configuration/manage-resources-containers.md:232-241,255-257`).
- **CPU limit:** enforced by throttling, not killing (`:43-46,275-276`). Throttling can affect autoscaling (`concepts/security/security-checklist.md:146-148`).
- **Memory limit:** enforced reactively by OOM kill, so a container may briefly exceed it (`manage-resources-containers.md:48-53,261-265`).
- **Missing CPU request:** if any container lacks one, the Pod's utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`). However, a CPU limit without a request is copied as the request, absent an admission default (`manage-resources-containers.md:63-67`).

Set CPU and memory requests on every container, including sidecars, plus a tested memory limit. Add a CPU limit only after latency testing [C].

## 6. HPA behaviour

The resource metrics API must be available, usually through Metrics Server [P] (`tasks/run-application/horizontal-pod-autoscale.md:113-118,352-361`).

- **Missing metrics:** those Pods are assumed to use 100% of target for scale-down and 0% for scale-up (`:183-186`).
- **Not-yet-ready Pods:** set aside for CPU, then counted as 0% when scaling up (`:163-165,188-191`). Defaults are a 30-second initial readiness delay and a five-minute CPU initialization period (`:167-178`).
- **Downscale stabilization:** 300 seconds by default, using the highest recommendation in the window (`:213-218,480-483`).

The result can differ from `ceil(current × metric/target)` because of the 0.1 default tolerance, these adjustments, skipped direction reversals, stabilization and rate policies (`:145-147,193-202,484-486`). Status reports the original average, not the adjusted one. Slow startup therefore delays useful capacity, so keep headroom [I].

## 7. Networking

Enforcement requires a network plugin that supports NetworkPolicy; otherwise the objects have **no effect** [P] (`concepts/services-networking/network-policies.md:47-49`).

Ingress and egress isolation are independent, and Pods start non-isolated (`:53-73`). Policies are additive, and a Pod-to-Pod connection needs both source egress and destination ingress to allow it (`:75-81`).

**Apply [C]:**
- Default-deny ingress and egress in each namespace (`:254-262`).
- API ingress only from approved clients, on the API port.
- API egress to the database port, **and** matching database ingress from API Pods.
- API egress to cluster DNS. Default-deny egress blocks it unless allowed [I]. The docs' example DNS Service uses 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:165-168`); verify actual Pod labels and ports.

Traffic from a Pod's own node cannot be blocked (`network-policies.md:461-462`). Whether `ipBlock` sees original addresses, and whether existing connections are cut, depends on the implementation (`:196-206,466-472`). NetworkPolicy does not provide TLS (`:449`).

## 8. Secrets

**No: base64 is not sufficient protection.** The docs call a base64 credential "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Treat every credential committed to Git as exposed: rotate it and remove it from Git [C].

- **At rest:** Secrets are unencrypted in etcd by default (`secret.md:35-40`). Encryption needs a non-`identity` first provider (`tasks/administer-cluster/encrypt-data.md:58-73`). Prefer KMS v2, since local keys do not protect against control-plane host compromise (`:278-292,315-320`). Rewrite existing Secrets afterwards (`:590-607`). This does not protect Git or authorized API reads [I].
- **RBAC:** use namespaced, minimal roles. `list` and `watch` reveal contents as `get` does (`concepts/security/rbac-good-practices.md:27-36,93-98`).
- **Pod creation:** anyone who can create Pods or Deployments can read any Secret in that namespace, and can use its ServiceAccounts' access (`secret.md:38-40`; `rbac-good-practices.md:100-108`). Restrict workload creation and separate trust levels by namespace.

## 9. Storage

**Changing a StorageClass's policy should not alter existing PVs [I].** Dynamically provisioned PVs inherit the policy, which defaults to `Delete`; otherwise the PV itself must be edited or patched after creation (`concepts/storage/persistent-volumes.md:205-210`; `concepts/storage/storage-classes.md:126-135`). The docs supplied do not explicitly state the non-retroactive effect, or whether the field can be edited in place [N].

| After PVC deletion | PV and data |
|---|---|
| `Retain` | PV becomes "released"; data remains for manual reclamation (`persistent-volumes.md:185-199`) |
| `Delete` | PV and backing storage are removed, where the plugin supports it (`:201-205`) |

Deletion of an in-use PVC is postponed (`:133-135`). Deleting or scaling down a **StatefulSet** retains PVCs by default, so PV reclaim is not triggered. `whenDeleted: Delete` or `whenScaled: Delete` changes that (`concepts/workloads/controllers/statefulset.md:52-54,391-423`).

Patch existing database PVs to `Retain`, and use a `Retain` class for new ones. Consider `WaitForFirstConsumer` for zonal storage (`storage-classes.md:177-191`). `Retain` is not a backup [I].

## 10. Prioritized checklist

**P0: before production**
1. Rotate the exposed credentials, enable and verify encryption, rewrite Secrets, and audit RBAC (Q8).
2. Patch PVs to `Retain`, then prove a database restore (Q9).
3. Correct the rollout, PDB and HPA minimum (Q1).
4. Confirm CNI enforcement. Stage the allow rules, then default-deny, testing allowed and denied paths including DNS (Q7).

**P1: before full traffic**

5. Set requests and probes from load-test and cold-start data (Q3, Q5).
6. Run a rollout under long requests, then tune the grace period (Q4).
7. Check node labels and 2/2/2 placement (Q2).

**P2: failure drills**

8. Drain a node, kill a node, and simulate zone loss, separately and during a rollout.
9. Load-test HPA scale-up, missing metrics and scale-down (Q6).

**Limits these documents do not guarantee:**
- Requests finish within any chosen grace period.
- Four surviving Pods can carry peak load, or remaining zones have room for replacements.
- The CNI and load balancer enforce policy and drain as expected.
- The database survives zone loss, connection growth from HPA and surge, or restoration from backup.
- Probe endpoints reflect real application health.

**Approve once the P0 and P1 items pass and the zone-loss drill meets an agreed capacity target.**