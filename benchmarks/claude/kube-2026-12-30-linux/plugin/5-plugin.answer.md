# Decision memo: production API design (Kubernetes v1.32 docs)

**Decision: do not approve as proposed.** The blockers are the rollout settings, secret handling, open networking, unproven request draining, and unverified storage reclaim policy.

Paths are relative to `docs/`. **[G]** = documented behaviour, **[C]** = configuration choice, **[P]** = prerequisite, **[N]** = not established by the docs, **[I]** = my inference.

### 1. PodDisruptionBudget (PDB)

No, it guarantees five only against some disruptions.

- **Node failure [G]:** A PDB cannot prevent involuntary disruptions, though they count against the budget (`concepts/workloads/pods/disruptions.md:130-131`). Availability can fall below the minimum (`tasks/run-application/configure-pdb.md:148-155`).
- **Drain [G]:** Evictions proceed only if five healthy Pods remain (`tasks/run-application/configure-pdb.md:131-132`). `kubectl drain` retries rejected evictions; direct deletion does not use the Eviction API (`concepts/workloads/pods/disruptions.md:107-117`).
- **Rolling update [G]:** Deployments are not limited by PDBs, but unavailable Pods consume the budget (`concepts/workloads/pods/disruptions.md:133-136`). `maxUnavailable: 2` therefore permits four available.

**[C]** Use `maxUnavailable: 0`, `maxSurge: 1` (semantics: `concepts/workloads/controllers/deployment.md:1189-1211`). **[P]** This needs spare capacity, because terminating Pods can push usage above replicas plus surge (`concepts/workloads/controllers/deployment.md:327-332`).

**[I]** Keep the HPA minimum at six or more: at five replicas, `minAvailable: 5` blocks drains (`tasks/run-application/configure-pdb.md:157-161`).

### 2. Zone spreading

**[C]** Target 2/2/2 with `maxSkew: 1` and `topologyKey: topology.kubernetes.io/zone`.

- **`topologyKey`** names the node label that defines a domain.
- **`maxSkew`**, under `DoNotSchedule`, is the maximum permitted difference between a domain's matching Pods and the global minimum.
- **`DoNotSchedule`** leaves violating Pods pending. **`ScheduleAnyway`** only prefers lower skew.

Sources: `concepts/scheduling-eviction/topology-spread-constraints.md:82-93,115-128,292-295`.

**Zone loss:** 2/2/2 leaves four Pods, below the PDB minimum **[I]**. Pods normally stay bound to unreachable nodes for five minutes (`concepts/scheduling-eviction/taint-and-toleration.md:274-282`). By default, `nodeTaintsPolicy` ignores taints, so failed nodes still count as a domain (`concepts/scheduling-eviction/topology-spread-constraints.md:179-185`). Strict replacements may then stay pending **[I]**.

**[C]** Prefer `ScheduleAnyway` if recovery matters more than balance. Otherwise use `DoNotSchedule` with `nodeTaintsPolicy: Honor`, and avoid `minDomains: 3`, which sets the global minimum to zero when only two domains are eligible (`concepts/scheduling-eviction/topology-spread-constraints.md:106-113`). Constraints are not maintained after Pods are removed (`concepts/scheduling-eviction/topology-spread-constraints.md:602-607`).

### 3. Probes

- **Startup [C]:** Set `failureThreshold × periodSeconds` above worst-case startup; 30 × 10 allows 300 seconds. If it never succeeds, the container is killed and follows `restartPolicy` (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-348`).
- **Other probes [G]:** Liveness and readiness begin only after startup succeeds (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35`).
- **Readiness [G]:** Failure removes the Pod from Service endpoints without restarting it (`concepts/workloads/pods/pod-lifecycle.md:486-491`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:419-422`).
- **Liveness [G]:** Reaching the failure threshold restarts the container (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:415-418`).

**[C]** Check required back ends in readiness, not liveness (`concepts/workloads/pods/pod-lifecycle.md:524-528`). Poor liveness probes can cause cascading failures (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:43-48`).

### 4. Termination

1. The grace clock starts **before** `preStop` runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1008`).
2. `preStop` runs, then TERM is sent. A hook still running at expiry gets one two-second extension (`concepts/workloads/pods/pod-lifecycle.md:590-604`).
3. Concurrently, the control plane updates endpoints. Terminating endpoints may remain listed, but with `ready: false`; `serving` shows actual readiness (`concepts/workloads/pods/pod-lifecycle.md:612-632`).
4. At expiry, remaining processes receive SIGKILL (`concepts/workloads/pods/pod-lifecycle.md:636-640`).

**No, 30 seconds guarantees no request completion.** It is the default deadline, and hook time consumes it. **[C]** Set the grace period above hook time plus the longest supported request plus margin, and have the application stop accepting work and drain on SIGTERM. **[N]** Client and load-balancer drain timing is not established.

### 5. CPU and memory

- **CPU request [G]:** The denominator for HPA utilization. If any container lacks the relevant request, Pod utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:91-102`).
- **CPU limit [G]:** Enforced by throttling.
- **Memory limit [G]:** Enforced reactively by OOM kills, so a container may exceed it temporarily (`concepts/configuration/manage-resources-containers.md:43-53`).
- **Exception [G]:** If only a limit is set and admission supplies no default, Kubernetes copies the limit as the request (`concepts/configuration/manage-resources-containers.md:63-67`).

**[C]** Set CPU requests on every container, including sidecars. Load-test CPU limits, since throttling can affect autoscaling (`concepts/security/security-checklist.md:142-148`).

### 6. HPA behaviour

**[P]** Resource metrics usually come from the separately launched Metrics Server (`tasks/run-application/horizontal-pod-autoscale.md:113-117`).

The raw formula is `ceil(currentReplicas × current/desired)`. Results differ because:

- Changes within the default 0.1 tolerance are skipped (`tasks/run-application/horizontal-pod-autoscale.md:135-147`).
- Pods missing metrics are assumed to use 100% of target for scale-down and 0% for scale-up.
- Not-yet-ready Pods are set aside for CPU, then counted as 0% when scaling up.
- If the recalculated ratio reverses direction or falls within tolerance, nothing happens (`tasks/run-application/horizontal-pod-autoscale.md:153-197`).

The default downscale window is 300 seconds; the controller uses the **highest** recommendation within it (`tasks/run-application/horizontal-pod-autoscale.md:213-218,480-486`). Slow startup therefore dampens scale-up **[I]**.

**[C]** Remove `spec.replicas` from the applied manifest, using the documented migration to avoid a temporary drop to one Pod (`tasks/run-application/horizontal-pod-autoscale.md:564-590`).

### 7. Network policy

**[P]** The network plugin must enforce NetworkPolicy; otherwise policies have no effect (`concepts/services-networking/network-policies.md:47-49`).

**[G]** Ingress and egress isolation are independent. Policies are additive, so order is irrelevant. Both source egress and destination ingress must allow a connection, and replies are implicitly allowed (`concepts/services-networking/network-policies.md:53-81`).

**[C]** Apply default-deny for both directions (`concepts/services-networking/network-policies.md:254-262`), then allow:

- approved clients → API port;
- API egress → database port, **and** database ingress from the API;
- API → cluster DNS. The docs recommend a DNS rule alongside default-deny (`concepts/security/multi-tenancy.md:218-222`).

Remove any allow-all policy, because other policies cannot override it (`concepts/services-networking/network-policies.md:231-232`). New Pods may briefly lack expected connectivity (`concepts/services-networking/network-policies.md:374-388`).

### 8. Secrets

**No.** Base64 is obscured, "not secret" (`concepts/configuration/secret.md:305-307`). Remove the values from Git and rotate them, since repository readers can decode them **[I]**.

- **Encryption at rest:** Secrets are unencrypted in etcd by default (`concepts/configuration/secret.md:36-41`). **[C]** Configure a non-`identity` provider first, preferably KMS (`tasks/administer-cluster/encrypt-data.md:65-73,359-361`). Existing Secrets must be rewritten (`tasks/administer-cluster/encrypt-data.md:592-606`). This does not protect against authorized API reads **[I]**.
- **RBAC:** Use namespace-scoped, minimal, non-wildcard permissions (`concepts/security/rbac-good-practices.md:27-36`). `get`, `list` and `watch` can all reveal contents (`concepts/security/rbac-good-practices.md:95-98`).
- **Pod creation:** Anyone who can create Pods or Deployments can read any Secret in that namespace (`concepts/configuration/secret.md:38-41`) and gain its service accounts' API access (`concepts/security/rbac-good-practices.md:102-108`). Restrict workload creation and separate trust levels by namespace.

### 9. Storage

Dynamically provisioned PVs inherit the class's policy, defaulting to `Delete`; otherwise the PV itself must be edited or patched (`concepts/storage/persistent-volumes.md:203-210`). So changing the class policy does not retroactively protect existing PVs **[I]**. Patch each PV.

| After PVC deletion | Result |
|---|---|
| `Retain` | PV becomes "released"; data remains; reclamation is manual (`concepts/storage/persistent-volumes.md:187-199`) |
| `Delete` | PV and backing asset are removed, where the plugin supports it (`concepts/storage/persistent-volumes.md:203-205`) |

Deleting or scaling down a StatefulSet retains its PVCs by default. `whenDeleted` or `whenScaled: Delete` removes them, which then triggers the PV's reclaim policy **[I]** (`concepts/workloads/controllers/statefulset.md:391-415`). **[C]** Use `Retain` for the database.

**[P]** For zonal storage, consider `WaitForFirstConsumer`; `Immediate` can leave Pods unschedulable (`concepts/storage/storage-classes.md:173-184`). **[N]** `Retain` is not a backup.

### 10. Prioritized rollout and validation

This sequence is my recommendation, drawn from the evidence above.

**P0: before production**
1. Remove and rotate Git secrets; enable encryption, rewrite Secrets, verify in etcd; audit RBAC and Pod creators.
2. Patch database PVs to `Retain`; complete a backup restore.
3. Confirm CNI enforcement; stage DNS and both-end database rules, then default-deny; test allowed and denied paths.
4. Set `maxUnavailable: 0`, `maxSurge: 1`; confirm surge capacity.

**P1: before full traffic**

5. Measure worst-case startup; configure all three probes.
6. Implement SIGTERM draining; size the grace period from measured request durations.
7. Set requests on every container; verify metrics; set HPA minimum to at least six.
8. Apply zone spreading.

**P2: failure tests under load**

9. Separately test rollout, drain, node loss, zone loss and HPA scale-up/down. Record available replicas, failed requests and pending Pods.

**Not guaranteed by these documents:**
- Long requests finishing, or clients retrying safely.
- Four surviving replicas carrying peak load, or replacement capacity existing after zone loss.
- Database failover, consistency, backups, or connection capacity during surge and scale-out.
- The installed CNI and CSI drivers behaving as required.
- CPU being a good proxy for load from long requests.

**Evidence gap:** the linked "Good practices for Kubernetes Secrets" page is not in the supplied `concepts/security` folder, so I did not rely on it.