# Decision memo: six-replica API on Kubernetes v1.32

**Verdict: not ready for production as proposed.** Four parts conflict with the docs or are unsafe: the PDB together with `maxUnavailable: 2`, the unproven 30 s grace period, default-allow networking, and plaintext-equivalent Secrets in Git. All paths below are relative to `docs/`.

Labels used: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs.

## 1. PDB `minAvailable: 5`

- **Node failure:** not protected. Involuntary disruptions "cannot be prevented by PDBs", although they count against the budget (`concepts/workloads/pods/disruptions.md:130-131`) [G]. After one node fails you may have fewer than 5 Pods.
- **Node drain:** protected only for Eviction-API callers. `kubectl drain` retries rejected evictions (`disruptions.md:107-116`). With `minAvailable: 5`, evictions are allowed only while 5 or more healthy Pods remain (`tasks/run-application/configure-pdb.md:131-132`), so the budget allows one eviction at a time. Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:62-65`).
- **Rolling update:** not limited at all. Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`) [G]. With `maxUnavailable: 2`, availability may fall to 4 of 6 (`concepts/workloads/controllers/deployment.md:1191-1199`).

**Recommendation [C]:** use `maxUnavailable: 0` and `maxSurge: 1`. `maxUnavailable` may be 0 only if `maxSurge` is above 0 (`deployment.md:1194, 1203-1206`). Set `minReadySeconds` (`deployment.md:1325`). Add `unhealthyPodEvictionPolicy: AlwaysAllow` so a misbehaving Pod does not block a drain (`disruptions.md:138-141`).

## 2. Zone spread

- `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`. Under `DoNotSchedule`, `maxSkew` is the largest allowed difference from the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:82-91, 117-120`).
- `DoNotSchedule` (the default) refuses to schedule a Pod that would break the constraint. `ScheduleAnyway` schedules it but prefers nodes that reduce skew (`:124-126`).
- `minDomains` works only with `DoNotSchedule`. If fewer eligible domains exist, the global minimum is treated as 0 (`:107-115`).
- **Zone outage:** domains come only from existing nodes (`:614-619`). Removing Pods can leave the spread unbalanced (`:607-608`). With `DoNotSchedule`, replacement Pods can stay Pending (`:292-299`). The remedies are a larger `maxSkew` or `ScheduleAnyway` (`:345-350, 422-423`).

**Recommendation [C]:** zone constraint with `ScheduleAnyway`, or `DoNotSchedule` only after a zone-loss test. Add a hostname constraint. The docs give a combined example (`:541-546`).

## 3. Probes for slow startup

- **startupProbe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-318`). All other probes stay disabled until it succeeds. If it fails, the container is killed (`concepts/workloads/pods/pod-lifecycle.md:494-497`). Example: 30 × 10 s = 300 s, after which the container is killed and `restartPolicy` applies (`probes.md:342-347`).
- **readinessProbe:** a failure removes the Pod's IP from endpoints, so traffic stops but the container is not restarted (`pod-lifecycle.md:487-490`; `probes.md:351-358`). It runs for the whole container lifetime (`probes.md:360-362`).
- **livenessProbe:** a failure kills and restarts the container (`pod-lifecycle.md:481-483`). Liveness and readiness do not wait for each other; use `initialDelaySeconds` or a startup probe (`probes.md:364-368`).

**[N]:** the right thresholds depend on the application's measured startup time.

## 4. Termination

The default grace period is 30 s, and the deletion records a deadline. `preStop` runs first, with only a one-off 2 s extension if it overruns (`pod-lifecycle.md:584-601`). The `preStop` hook and SIGTERM both run inside the same grace period. Then SIGTERM goes to PID 1 of each container, in arbitrary order (`:603-610`).

In parallel, the control plane evaluates endpoint removal. Terminating endpoints get `ready=false` but can still report `serving` (`:612-631`). When the grace period ends, remaining processes get SIGKILL (`:636-639`). Evictions honour `terminationGracePeriodSeconds` (`disruptions.md:143-145`).

**30 s is not guaranteed [N].** The docs say to raise the value if `preStop` needs longer (`pod-lifecycle.md:599-600`). Set it from the longest measured request time plus drain time.

## 5. Resources

- **CPU limit:** enforced by throttling; it is a hard ceiling (`concepts/configuration/manage-resources-containers.md:43-46`).
- **Memory limit:** enforced reactively by OOM kills, only under memory pressure (`:48-53`). An OOM kill shows as `OOMKilled` (`:922`).
- **No CPU request:** utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:90-101, 258`).

**[C]:** set CPU and memory requests on every container. Choose any CPU limit carefully, because throttling slows long requests.

## 6. HPA behaviour

- **Missing metrics:** those Pods are set aside. Their usage is assumed to be 100 % on scale-down and 0 % on scale-up (`hpa.md:160-161, 183-186`).
- **Not-yet-ready Pods:** on CPU metrics they are set aside and assumed to use 0 % on scale-up. The initial readiness delay is 30 s and the CPU initialization period is 5 min (`:163-178, 188-191`).
- **Why scaling differs from the raw ratio:**
  - No action within the 0.1 tolerance (`:145-147`).
  - No action if the recalculated ratio reverses direction (`:193-197`).
  - Status still shows the uncorrected utilization (`:199-202`).
  - Downscale stabilization picks the highest recommendation of the last 5 minutes (`:213-218, 480-484`); scale-up has no window.

**[C]:** set HPA `minReplicas` to 6 or more so the PDB stays satisfiable.

## 7. Network least privilege

- **[P]** NetworkPolicy needs a network plugin that enforces it (`concepts/services-networking/network-policies.md:16, 47`).
- **Isolation:** Pods are non-isolated by default. A policy that selects a Pod and lists Ingress or Egress in `policyTypes` isolates that direction (`:55-73, 109-112`).
- **Additive policies:** policies form a union, so order does not matter (`:75-77`).
- **Both ends:** the source's egress and the destination's ingress must both allow a connection (`:79-81`).

**Plan [C]:**
1. Default-deny ingress and egress (`:214-260`).
2. Allow ingress from the ingress controller to the API.
3. Allow egress from the API to the database port; the database's ingress must allow it too.
4. Allow DNS egress. DNS is not discussed in this document **[N]**, but a default-deny egress policy blocks every destination you have not allowed.

Policies apply eventually, so a new Pod may start without them or without connectivity (`:362-384`).

## 8. Secrets

Base64 is not protection. The values are "obscured but not secret" (`concepts/configuration/secret.md:306`). Secrets are stored unencrypted in etcd by default. Anyone who can create a Pod, or even a Deployment, in a namespace can read every Secret in it (`secret.md:35-40`).

**Required [P/C]:**
- Encryption at rest with a provider other than `identity` listed first (`tasks/administer-cluster/encrypt-data.md:64-70`).
- Rewrite existing Secrets after enabling it (`encrypt-data.md:603, 670-671`).
- Least-privilege RBAC on Secrets and on Pod and workload creation (`secret.md:44-47`).
- Namespace isolation (`secret.md:667-673`).
- An external secret store (`secret.md:48`); keep plaintext-equivalent values out of Git.

## 9. Storage reclaim policy

Dynamically provisioned PVs get the StorageClass `reclaimPolicy` when they are created; it defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`). Existing PVs must be "edited or patched" to change (`concepts/storage/persistent-volumes.md:205-210`). The docs do not say that changing the StorageClass updates existing PVs **[N]**; plan to patch each PV.

- **Retain:** after the PVC is deleted, the PV is "released" and the storage asset stays until an admin cleans it up manually (`persistent-volumes.md:185-199`).
- **Delete:** the PV and the external storage asset are both removed (`:201-205`).

StatefulSet `persistentVolumeClaimRetentionPolicy` (`whenDeleted`, `whenScaled`; default `Retain`) controls PVC deletion. It needs the `StatefulSetAutoDeletePVC` feature gate. It applies only when the StatefulSet is deleted or scaled down, not to node-failure replacements (`concepts/workloads/controllers/statefulset.md:389-423`). Deleting a PVC then triggers the PV's own reclaim policy. Use `Retain` for database volumes.

## 10. Prioritized checklist

1. Encryption at rest, rewritten Secrets, RBAC; remove Secrets from Git (Q8).
2. Confirm the CNI enforces NetworkPolicy. Then default-deny, plus explicit ingress, database egress and DNS rules; test both ends (Q7).
3. Patch database PVs to `Retain` and verify that backups restore (Q9).
4. Startup, readiness and liveness probes sized from measured startup time (Q3).
5. Rollout with `maxSurge: 1`, `maxUnavailable: 0` and `minReadySeconds`; keep the PDB; set `AlwaysAllow` (Q1).
6. Grace period and `preStop` covering the longest request plus drain time (Q4).
7. CPU and memory requests; HPA `minReplicas` of 6 or more; review stabilization (Q5–6).
8. Zone spread plus hostname spread; run a zone-loss drill (Q2).
9. Rehearse a drain while traffic is running.

**Limits these documents do not guarantee; validate them in the app or cluster:**
- Actual request duration compared with the grace period (Q4).
- Worst-case startup time and probe thresholds (Q3).
- NetworkPolicy enforcement and propagation delay in your CNI (Q7).
- Zone capacity to absorb one lost zone, and autoscaler awareness of topology (Q2).
- Metrics Server availability (`hpa.md:115-116`).
- Retain and restore behaviour of the database storage driver (Q9).
- Voluntary disruptions from the provider or node autoscaler (`disruptions.md:81-87`).