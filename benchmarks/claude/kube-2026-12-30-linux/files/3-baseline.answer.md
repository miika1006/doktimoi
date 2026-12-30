# Decision memo: production API design (Kubernetes v1.32)

**Decision: do not approve as proposed.** The rollout setting contradicts the availability target, 30 seconds is unproven for long requests, and the network and Secret handling are unsafe.

Paths are relative to `docs/`. Tags: **[G]** documented behavior, **[C]** our configuration choice, **[P]** prerequisite, **[N]** not established by the docs. This is a document review; nothing was tested on a cluster.

## 1. Disruption budget

No, `minAvailable: 5` does not guarantee five available replicas.

- **Node failure [G]:** PDBs cannot prevent involuntary disruptions, though these count against the budget (`concepts/workloads/pods/disruptions.md:130-131`; `tasks/run-application/configure-pdb.md:148-155`).
- **Node drain [G]:** Evictions proceed only if five healthy Pods remain (`tasks/run-application/configure-pdb.md:131-132`). **[P]** Tools must use the Eviction API; direct deletion bypasses PDBs (`concepts/workloads/pods/disruptions.md:62-65,107-109`).
- **Rolling update [G]:** Deployments are not limited by PDBs (`concepts/workloads/pods/disruptions.md:133-136`). With six replicas, `maxUnavailable: 2` permits four available (`concepts/workloads/controllers/deployment.md:327-331`).

**[C]** Use `maxUnavailable: 0`, `maxSurge: 1` and a tested `minReadySeconds` (`concepts/workloads/controllers/deployment.md:1189-1211,1323-1328`). **[P]** This needs spare capacity, including for terminating Pods.

Set HPA `minReplicas` to at least 6. At five replicas, `minAvailable: 5` blocks drains (`tasks/run-application/configure-pdb.md:157-161`).

## 2. Zone spreading

**[C]** Target 2/2/2, with `maxSkew: 1` and `topologyKey: topology.kubernetes.io/zone`.

- **`maxSkew` [G]:** Under `DoNotSchedule`, this is the maximum difference between the target zone's matching Pods and the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:82-93`).
- **`topologyKey` [G]:** Nodes sharing this label's value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`). **[P]** Nodes must be labeled consistently (`concepts/scheduling-eviction/topology-spread-constraints.md:256-260`).
- **`whenUnsatisfiable` [G]:** `DoNotSchedule` leaves violating Pods pending; `ScheduleAnyway` only prefers lower skew (`concepts/scheduling-eviction/topology-spread-constraints.md:124-126,292-295`).

**Zone loss:** 2/2/2 leaves four Pods, already below five. By default, Pods stay bound to unreachable nodes for five minutes (`concepts/scheduling-eviction/taint-and-toleration.md:274-282`).

Replacements may then stay pending. Node taints are ignored in skew calculations by default, so the failed zone can still count as an empty domain (`concepts/scheduling-eviction/topology-spread-constraints.md:179-185`). This is my inference from the rules.

**[C]** Prefer `ScheduleAnyway` if recovery matters more than strict balance. Choose `DoNotSchedule` only after a zone-loss test. To keep five available through a zone loss, run at least nine replicas (3/3/3). Constraints are not re-enforced when Pods are removed (`concepts/scheduling-eviction/topology-spread-constraints.md:605-611`).

## 3. Probes

- **Startup [G]:** Liveness and readiness probes begin only after startup succeeds. Exhausting the startup threshold kills the container, subject to `restartPolicy` (`concepts/workloads/pods/pod-lifecycle.md:492-497`). **[C]** Set `failureThreshold × periodSeconds` above worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **Readiness [G]:** Failure removes the Pod from Service endpoints, but the container keeps running (`concepts/workloads/pods/pod-lifecycle.md:485-490`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:419-422`).
- **Liveness [G]:** Reaching the failure threshold triggers a container restart (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:412-418`).

**[C]** Limit liveness to unrecoverable failures. Bad liveness probes can cause cascading failures (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:37-48`). Check a strictly required database in readiness, not liveness (`concepts/workloads/pods/pod-lifecycle.md:524-528`).

## 4. Termination

**[G]** The order is:

1. The grace-period clock starts **before** `preStop` runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1006-1008`).
2. `preStop` runs. If it is still running at expiry, it gets a one-off two-second extension (`concepts/workloads/pods/pod-lifecycle.md:591-601`).
3. SIGTERM goes to process 1 in each container (`concepts/workloads/pods/pod-lifecycle.md:603-610`).
4. At expiry, remaining processes receive SIGKILL (`concepts/workloads/pods/pod-lifecycle.md:636-639`).

Endpoint updates happen concurrently with shutdown. Terminating endpoints are not removed immediately; they report `ready: false`, while `serving` shows actual readiness (`concepts/workloads/pods/pod-lifecycle.md:612-632`). One exception: with traffic policy `Local`, kube-proxy may use terminating endpoints when all local ones are terminating (`reference/networking/virtual-ips.md:619-634`).

**No, 30 seconds does not guarantee completion.** It is a deadline shared by `preStop` and draining. **[C]** Set the period above `preStop` time, plus the longest accepted request, plus margin. **[N]** The docs cannot establish that the application drains correctly on SIGTERM.

## 5. CPU and memory

- **CPU request [G]:** Used for scheduling, and typically as a weight under contention (`concepts/configuration/manage-resources-containers.md:232-236,255-257`).
- **CPU limit [G]:** Enforced by throttling; runtimes do not kill containers for excessive CPU use (`concepts/configuration/manage-resources-containers.md:43-46,275-276`).
- **Memory limit [G]:** Enforced reactively by OOM kills, so an over-limit container may not die immediately (`concepts/configuration/manage-resources-containers.md:48-53`).

**[P]** Utilization is a percentage of the request. If any container lacks a CPU request, the Pod's utilization is undefined and HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`). However, a CPU limit without a request is copied into the request unless another default applies (`concepts/configuration/manage-resources-containers.md:63-67`).

**[C]** Set CPU requests on every container, including sidecars. Load-test any CPU limit, since throttling could lengthen startup and draining.

## 6. HPA behavior

**[P]** A resource metrics API, usually Metrics Server, must be installed (`tasks/run-application/horizontal-pod-autoscale.md:113-118`).

**[G]** The base formula is `ceil(currentReplicas × current/target)`, with a default 0.1 tolerance (`tasks/run-application/horizontal-pod-autoscale.md:131-147`). The result can differ because:

- Missing metrics count as 100% of target when scaling down and 0% when scaling up (`tasks/run-application/horizontal-pod-autoscale.md:183-186`).
- Not-yet-ready Pods are set aside, then count as 0% on scale-up (`tasks/run-application/horizontal-pod-autoscale.md:163-165,188-191`).
- If the recalculated ratio reverses direction or falls within tolerance, nothing happens (`tasks/run-application/horizontal-pod-autoscale.md:193-197`).
- Downscaling uses the highest recommendation from the last **five minutes** by default (`tasks/run-application/horizontal-pod-autoscale.md:213-218`).
- Scaling policies limit the rate of change (`tasks/run-application/horizontal-pod-autoscale.md:455-486`).

*Example (my arithmetic):* six Pods, 60% target, four at 90%, two unready. The raw ratio suggests nine replicas; the adjusted average is 60%, so no scaling occurs. Slow startup can therefore dampen scale-up.

**[C]** Omit `.spec.replicas` from the Deployment manifest (`concepts/workloads/controllers/deployment.md:1135-1140`).

## 7. Network policy

**[P]** The CNI plugin must enforce NetworkPolicy; otherwise policies have no effect (`concepts/services-networking/network-policies.md:45-49`).

**[G]** Ingress and egress isolation are independent, and policies are additive. A Pod-to-Pod connection needs both source egress and destination ingress to allow it (`concepts/services-networking/network-policies.md:53-81`).

**[C]** Apply default-deny in both directions (`concepts/services-networking/network-policies.md:254-262`), then allow:

- approved clients → API port
- API → database port, on **both** API egress and database ingress
- API → cluster DNS. The docs recommend a DNS allowance alongside default-deny (`concepts/security/multi-tenancy.md:217-220`) and show DNS on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:160-174`).

**[N]** The effect of policy changes on existing connections is implementation-defined (`concepts/services-networking/network-policies.md:464-472`). NetworkPolicy does not provide TLS (`concepts/services-networking/network-policies.md:449`).

## 8. Secrets

**No, base64 is not sufficient.** For a registry credential, the docs call it "obscured but not secret" (`concepts/configuration/secret.md:305-307`). **[C]** Remove Secrets from Git and rotate every exposed credential.

- **Encryption at rest [G]:** Secrets are unencrypted in etcd by default (`concepts/configuration/secret.md:35-40`). **[P]** Configure a non-`identity` provider, preferably KMS, then rewrite existing Secrets (`tasks/administer-cluster/encrypt-data.md:310-335,590-607`). This does not protect Git copies or authorized API reads.
- **RBAC [C]:** Use namespace-scoped, minimal permissions (`concepts/security/rbac-good-practices.md:27-36`). `list` and `watch` reveal Secret contents, as `get` does (`concepts/security/rbac-good-practices.md:93-98`).
- **Pod creation [G]:** Anyone who can create Pods or Deployments can mount the namespace's Secrets and use its ServiceAccounts (`concepts/security/rbac-good-practices.md:100-108`). Restrict workload creation as you would Secret access.

## 9. Storage

**Changing a StorageClass does not alter existing PVs.** Dynamically provisioned PVs inherit the class's policy when created, defaulting to `Delete`; afterwards the PV itself must be edited or patched (`concepts/storage/storage-classes.md:126-135`; `concepts/storage/persistent-volumes.md:203-210`). The non-retroactive effect is inferred from that text. **[N]** I found no statement on whether `reclaimPolicy` can be edited in place.

| Policy | After PVC deletion **[G]** |
|---|---|
| `Retain` | PV and data remain; manual reclamation (`concepts/storage/persistent-volumes.md:185-199`) |
| `Delete` | PV and backing storage are removed, where the plugin supports it (`concepts/storage/persistent-volumes.md:201-206`) |

**PVC deletion** triggers reclamation, after any Pod using the claim is gone (`concepts/storage/persistent-volumes.md:133-136`). **StatefulSet deletion or scale-down** keeps PVCs by default (`concepts/workloads/controllers/statefulset.md:52-54`). Setting `whenDeleted` or `whenScaled` to `Delete` changes that (`concepts/workloads/controllers/statefulset.md:391-415`).

**[C]** Patch existing database PVs to `Retain`. For zonal storage, use `WaitForFirstConsumer` if the driver supports it (`concepts/storage/storage-classes.md:177-195`). `Retain` is not a backup.

## 10. Rollout and validation checklist

**P0: before production**
1. Remove Secrets from Git, rotate them, enable encryption, and tighten RBAC.
2. Set database PVs to `Retain`; test a restore.
3. Set `maxUnavailable: 0`, `maxSurge: 1`; confirm surge capacity.
4. Set the grace period from measured request durations.
5. Add all three probes and CPU requests.

**P1: staging**

6. Confirm CNI enforcement; introduce allow rules with default-deny, testing DNS and database access.
7. Verify zone labels and Pod spread.
8. Confirm HPA metrics; load-test scale-up with slow-starting Pods.

**P2: failure tests**

9. Under load, run a rollout, a node drain, a node failure, and a zone loss.
10. Release gradually, watching availability, errors, and pending Pods.

**Limits still requiring validation [N]:**
- Whether long requests finish and clients retry safely.
- Whether surviving zones can carry the load.
- Whether the CNI enforces policy as expected, including on open connections.
- Whether the database tolerates failover and the connections added by API scaling.
- Whether the storage driver supports the required topology, deletion, and recovery behavior.