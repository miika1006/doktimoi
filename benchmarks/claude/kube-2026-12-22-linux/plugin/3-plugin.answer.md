I have all the evidence I need, so I'm writing the memo now.

# Decision memo: production readiness of the six-replica API design (Kubernetes v1.32 docs)

**Recommendation: do not approve as proposed.** Three parts of the design conflict with the docs or are not protected by them: the PDB and rollout combination, the plaintext Secrets, and default-allow networking. The 30-second grace period and the storage reclaim settings are unvalidated assumptions. Paths below are relative to `docs/`.

## 1. PDB minAvailable: 5

**Documented guarantee:** A PDB limits how many replicas are down at once from *voluntary* disruptions, and only when the tool goes through the Eviction API (`concepts/workloads/pods/disruptions.md:99-116`).

**The three cases:**
- **Node failure** is an involuntary disruption (`disruptions.md:26-38`). "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:130-131`). So a single node failure can take you below 5.
- **Node drain:** `kubectl drain` uses eviction and retries rejected requests until a timeout (`disruptions.md:111-116`). With 6 replicas and minAvailable 5, only one Pod can be evicted at a time (`disruptions.md:118-121`). If minAvailable equals the replica count, the drain never completes (`tasks/run-application/configure-pdb.md:157-161`). By default, a drain waits for unhealthy Pods to become healthy. `AlwaysAllow` is recommended so that misbehaving Pods can still be evicted (`disruptions.md:138-141`).
- **Rolling update:** Deployments "are not limited by PDBs when doing rolling upgrades", although those Pods still count against the budget (`disruptions.md:133-136`).

**The conflict:** maxUnavailable: 2 allows only 4 of 6 Pods to be available during an update (`concepts/workloads/controllers/deployment.md:1191-1199`). That breaks the minAvailable: 5 intent.

**Recommended configuration:** `maxUnavailable: 0` with `maxSurge: 1` (or 2). The two fields cannot both be 0 (`reference/kubernetes-api/workload-resources/deployment-v1.md:79-111`). Also set `unhealthyPodEvictionPolicy: AlwaysAllow`.

## 2. Zone spreading

**How the fields work:**
- `maxSkew` is required and must be greater than 0 (`concepts/scheduling-eviction/topology-spread-constraints.md:82-93`).
- With **DoNotSchedule**, `maxSkew` is a hard cap on the difference between a zone's matching Pods and the global minimum.
- With **ScheduleAnyway**, the scheduler only gives higher priority to placements that reduce skew (`:86-93`).
- `topologyKey` applies only to nodes that carry that label. With DoNotSchedule, a Pod stays **Pending** if the constraint cannot be satisfied (`:292-295`).
- `minDomains` works only with DoNotSchedule (`:107-110`).

**Recommendation:** use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1` (2 Pods per zone). Choose DoNotSchedule if strict spreading matters more than having capacity. Choose ScheduleAnyway if, during a zone outage, you would rather run all six Pods unevenly than leave some Pending.

**Not guaranteed:**
- Balance is not kept after Pods are removed, for example on scale-down (`:607-611`).
- The scheduler only knows about zones that currently have nodes. A node pool scaled to zero is invisible to it (`:614-623`).

## 3. Probes for slow startup

- **startupProbe:** all other probes are disabled until it succeeds. If it fails, the container is killed and restarted under its restart policy (`concepts/workloads/pods/pod-lifecycle.md:485-497`; `reference/kubernetes-api/workload-resources/pod-v1.md:1028`).
  - Size it as `failureThreshold × periodSeconds` above the worst-case startup time. The documented example uses 30 × 10 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **readinessProbe:** when it fails, the Pod's IP is removed from all matching Service endpoints. Traffic stops, but the container is **not** restarted. Readiness is `Failure` before the initial delay (`pod-lifecycle.md:485-490`).
- **livenessProbe:** controls restarts once the startup probe has passed (`pod-lifecycle.md:474-500`).
- **Recommendation:** point liveness at a cheap check that does not depend on the database. *Inference:* otherwise a database outage would restart every replica.

## 4. Termination

The documented order (`pod-lifecycle.md:559-634`, `:636-645`):
1. The Pod is marked Terminating.
2. The kubelet runs `preStop`, which counts against `terminationGracePeriodSeconds` (default 30 s).
   - If `preStop` is still running when the grace period ends, the kubelet adds one extra 2 seconds.
   - If `preStop` needs longer, you must raise the grace period yourself (`:591-601`).
3. SIGTERM (or the image's STOPSIGNAL) is sent to each container. Order across containers is arbitrary.
4. **At the same time** as step 2, the control plane starts removing the Pod from EndpointSlices.
   - Terminating endpoints get `ready=false`, and `serving` shows actual readiness (`concepts/services-networking/endpoint-slices.md:104-108`).
5. When the grace period expires, SIGKILL is sent and the Pod object is force-removed (`:636-645`).

**Is 30 s enough?** Not guaranteed. Nothing in the docs ties the grace period to how long your requests take. Set it to at least (preStop delay + longest request + margin) and measure it.

## 5. Resources

- CPU above the limit is **throttled**; the CPU limit is a hard limit (`concepts/configuration/manage-resources-containers.md:36-46`).
- Memory above the limit can be **OOM-killed**. This happens reactively, only under memory pressure (`:48-57`).
- A container may use more than its request if the node has spare capacity (`:29-34`).
- **HPA impact:** CPU utilization is calculated as a percentage of the request. If any container is missing a CPU request, utilization is undefined and the HPA "will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **Configuration choice:** set CPU requests on every container, including sidecars.

## 6. HPA behaviour

**Basic rule:** desired replicas = ceil(current replicas × current/desired metric). Changes within a tolerance of 0.1 are skipped (`horizontal-pod-autoscale.md:131-148`).

**Why scaling can differ from the raw ratio:**
- Pods that are being deleted are ignored, and failed Pods are discarded (`:153-158`).
- Pods with missing metrics are set aside (`:160-161`). They are then counted as 100% of target on scale-down and 0% on scale-up (`:183-186`).
- For CPU, Pods that are not yet ready, or whose last metric predates readiness, are also set aside (`:163-165`).
  - Readiness timing uses `--horizontal-pod-autoscaler-initial-readiness-delay` (default 30 s) and `--horizontal-pod-autoscaler-cpu-initialization-period` (default 5 min) (`:167-178`).
  - On scale-up, those Pods are counted as 0% (`:188-191`).
- If the recalculated ratio reverses direction or falls within tolerance, no scaling happens (`:193-197`).
- HPA status shows the *original* utilization, before these adjustments (`:199-202`).

**Defaults:** scale-down has a 300-second stabilization window. Scale-up happens immediately, adding at most 4 Pods or 100% every 15 s (`:480-486`).

**Interaction with slow startup:** slow-starting Pods slow down scale-up.

## 7. Least-privilege networking

**How isolation works:**
- Ingress and egress isolation are separate. A Pod becomes isolated in a direction once any policy selecting it lists that direction in `policyTypes` (`concepts/services-networking/network-policies.md:53-73`).
- Policies are additive: the result is the union of everything they allow (`:75-77`).
- A connection needs **both** the source Pod's egress and the destination Pod's ingress to allow it (`:79-81`).

**Plan:**
- Start with default-deny for both ingress and egress (`:256-262`).
- Allow ingress to the API only from the ingress or client Pods.
- Allow egress from the API only to the database.
- Use `ipBlock` for an external database, but note that source/destination IP rewriting behaviour varies by plugin (`:192-203`).

**DNS:** the cluster DNS Service listens on 53/UDP and 53/TCP in `kube-system` (`tasks/administer-cluster/dns-debugging-resolution.md:160-181`). *Inference:* under default-deny egress, you need to explicitly allow egress to it. The retrieved docs do not show a DNS policy example.

**Prerequisite:** NetworkPolicy only works if the CNI supports it. Without a controller that implements it, the policy "will have no effect" (`:47-49`).

## 8. Secrets

- **Base64 is not protection.** The docs say a base64 value is "obscured but not secret" (`concepts/configuration/secret.md:305-307`).
- Secrets are stored unencrypted in etcd by default (`secret.md:35-40`).
- Required steps: encryption at rest, least-privilege RBAC, restricting access to specific containers, and considering external secret stores (`secret.md:42-53`).
  - Encryption is configured with an `EncryptionConfiguration`, for example `aescbc` (`tasks/administer-cluster/encrypt-data.md:426-443`).
- **RBAC:** `get`, `list` and `watch` all reveal Secret contents (`concepts/security/rbac-good-practices.md:95-98`).
- **Why Pod creation matters:** permission to create Pods or Deployments in a namespace implicitly grants read access to that namespace's Secrets and its service accounts' permissions (`rbac-good-practices.md:102-115`; `secret.md:38-40`).
- **Decision:** remove Secret manifests from Git.

## 9. Storage reclaim policy

- Dynamically provisioned PVs take the StorageClass `reclaimPolicy`, which defaults to **Delete** (`concepts/storage/storage-classes.md:128-135`).
- **Changing the class does not affect existing PVs.** The policy is inherited at creation. Existing PVs "must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`).
- **Delete:** removes both the PV and the external storage asset (`:203-206`).
- **Retain:** after the PVC is deleted, the PV stays as "Released" and must be cleaned up manually (`:187-199`).
- **StatefulSet deletion or scale-down:** this does not delete volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`).
  - The optional `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`) needs the `StatefulSetAutoDeletePVC` feature gate (`:391-398`).
  - It only applies when the StatefulSet is deleted or scaled down, not when a Pod is replaced after node failure (`:417-421`).
- **Recommendation:** use Retain for database volumes and patch any existing PVs.

## 10. Prioritized checklist

1. **Secrets:** remove them from Git, enable and verify encryption at rest, and audit RBAC for get/list/watch and for Pod-creation rights.
2. **Rollout:** set `maxUnavailable: 0` and `maxSurge: 1`, and keep minAvailable 5 with `AlwaysAllow`. Test a node drain.
3. **Networking:** confirm the CNI enforces NetworkPolicy, apply default-deny, allow client→API, API→database and DNS, and test both directions.
4. **Probes:** add the startup, readiness and liveness probes from §3.
5. **Termination:** add a `preStop` delay and raise `terminationGracePeriodSeconds` based on the measured longest request.
6. **Resources and HPA:** set CPU requests everywhere and a memory limit. Check HPA status during load tests.
7. **Zones:** add the topology spread constraint and decide between DoNotSchedule and ScheduleAnyway.
8. **Storage:** patch existing PVs to Retain and run a restore test.

**Limits the docs do not guarantee — you still need to validate these:**
- Availability during node or zone failure: the PDB does not prevent it.
- Whether in-flight requests finish within the grace period and how fast endpoints are actually removed (load balancer behaviour).
- That the CNI enforces policy, including how it handles `ipBlock` and NAT.
- Spare capacity in the surviving zones and whether the node autoscaler is aware of zones.
- Whether the storage driver supports Delete, and database consistency on failover.