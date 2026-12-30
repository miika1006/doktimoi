# Decision memo: production API design, Kubernetes v1.32

**Decision: do not approve as proposed.** The rollout settings contradict the five-replica goal, one zone loss breaks it, and Git-stored Secrets and open networking are unsafe.

Paths are relative to `/tmp/document-task-sVRBiM/docs/`. **[G]** = documented behavior, **[C]** = configuration choice, **[P]** = prerequisite, **[N]** = not established by the docs, **[I]** = my inference.

## 1. PodDisruptionBudget (PDB)

No, it does not guarantee five in all three cases.

- **Node failure:** [G] PDBs cannot prevent involuntary disruptions, though these count against the budget (`concepts/workloads/pods/disruptions.md:130-131`; `tasks/run-application/configure-pdb.md:148-155`). By default, Pods stay bound to a failed node for five minutes after detection (`concepts/scheduling-eviction/taint-and-toleration.md:274-282`).
- **Drain:** [G] The Eviction API permits an eviction only if five healthy Pods remain. Drain retries rejected requests (`tasks/run-application/configure-pdb.md:131-132`; `concepts/workloads/pods/disruptions.md:107-116`). Direct deletion bypasses this protection.
- **Rolling update:** [G] PDBs do not limit Deployment rollouts (`concepts/workloads/pods/disruptions.md:133-136`). `maxUnavailable: 2` therefore permits four available.

**Recommend [C]:** `maxUnavailable: 0`, `maxSurge: 1`. This needs spare capacity [P], and terminating Pods can push usage above the surge total (`concepts/workloads/controllers/deployment.md:1185-1206`, `327-332`). `maxUnavailable: 1` keeps five, but leaves no eviction headroom mid-rollout [I].

Keep `minAvailable: 5` only if HPA `minReplicas` is at least 6. When the budget equals the replica count, drains never complete (`tasks/run-application/configure-pdb.md:157-161`).

## 2. Zone spreading

[G] `topologyKey` names the node label defining domains. With `DoNotSchedule`, `maxSkew` caps the difference between the target domain and the global minimum, and violating Pods stay pending. `ScheduleAnyway` only prefers lower skew (`concepts/scheduling-eviction/topology-spread-constraints.md:82-93`, `118-127`, `292-295`).

**Recommend [C]:**
- Zone: `topology.kubernetes.io/zone`, `maxSkew: 1`, `DoNotSchedule`, `nodeTaintsPolicy: Honor`.
- Node: `kubernetes.io/hostname`, `ScheduleAnyway`.

[P] Nodes lacking a topology key are bypassed (same file, `480-490`).

**Zone outage [I]:**
- A 2/2/2 layout drops to four. Surviving a zone loss with five requires at least eight replicas (3/3/2).
- If failed nodes still count as a domain with zero matching Pods, `DoNotSchedule` can block replacements. Taints are ignored by default, hence `Honor` (same file, `181-195`).
- If the zone's nodes disappear, survivors can balance 3/3. Setting `minDomains: 3` would instead treat the minimum as zero and can block them (same file, `95-116`).

[G] Spread is not maintained when Pods are removed (same file, `603-623`).

## 3. Probes

- **Startup:** [G] Disables other probes until it succeeds. Make `failureThreshold × periodSeconds` cover worst-case startup (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-319`). For example, 30 × 10s allows about 300s; measure first [C].
- **Readiness:** [G] Failure removes the Pod from Service endpoints but does not restart it. It runs throughout the container's life (same file, `351-369`, `419-422`).
- **Liveness:** [G] Reaching the failure threshold restarts the container, as does startup failure (same file, `413-418`; `concepts/workloads/pods/pod-lifecycle.md:479-497`). Bad liveness probes can cause cascading failures (probe task, `37-48`).

**Recommend [C]:** Liveness should test only the process. Readiness may check strict dependencies (`concepts/workloads/pods/pod-lifecycle.md:525-529`), but a shared database outage could then make every replica unready [I].

## 4. Termination

[G] Order:
1. The grace-period clock starts **before** `preStop` (`reference/kubernetes-api/workload-resources/pod-v1.md:1008`).
2. `preStop` runs. If it is still running at expiry, it gets one 2-second extension.
3. SIGTERM goes to process 1 in each container (`concepts/workloads/pods/pod-lifecycle.md:584-610`).
4. Concurrently, the control plane updates endpoints. Terminating endpoints are not removed immediately: `ready` is false, while `serving` reports actual readiness (same file, `612-632`).
5. At expiry, remaining processes get SIGKILL (same file, `636-645`).

**No, 30 seconds does not guarantee completion.** It is the default and includes `preStop`. Set it above `preStop` time + longest accepted request + margin [C], and have the application stop accepting work and drain on SIGTERM. Node-pressure eviction can ignore the Pod's grace period (`concepts/scheduling-eviction/node-pressure-eviction.md:32-36`). Load-balancer propagation and client retry behavior are [N].

## 5. Resources

- **CPU request:** [G] The denominator for HPA utilization (`tasks/run-application/horizontal-pod-autoscale.md:89-103`).
- **CPU limit:** [G] Enforced by throttling.
- **Memory limit:** [G] Enforced reactively by OOM kills, so an overrun may not be killed immediately (`concepts/configuration/manage-resources-containers.md:43-53`).
- **Missing CPU request:** [G] If any container lacks one, that Pod's utilization is undefined and HPA takes no action for the metric. If only a limit is set, Kubernetes copies it to the request, absent an admission-time default (same file, `63-67`).

Set CPU and memory requests on every container, including sidecars [C]. Correct values are [N].

## 6. HPA

[P] Resource metrics require a metrics API, usually Metrics Server, launched separately (`tasks/run-application/horizontal-pod-autoscale.md:112-122`).

[G] Behavior (same file, `129-202`):
- **Missing metrics:** assumed to be 100% of the target when scaling down and 0% when scaling up.
- **Not-yet-ready Pods:** set aside for CPU, then counted as 0% on scale-up.
- No action follows if the recalculated ratio reverses direction or falls within tolerance (default 0.1).
- **Downscale:** uses the highest recommendation from the last 300 seconds by default (same file, `212-218`, `480-486`).

The result can therefore differ from `ceil(current × ratio)`. Status still shows the original, unadjusted utilization. Replica bounds and scaling policies also constrain it. Slow startup delays useful capacity [I].

Remove `spec.replicas` from the manifest using the documented migration; careless removal can drop the Deployment to one Pod (same file, `564-587`).

## 7. Networking

[P] The network plugin must implement NetworkPolicy, otherwise policies have no effect (`concepts/services-networking/network-policies.md:45-49`).

[G] Pods are non-isolated until a policy selects them for a direction. Ingress and egress are independent, and policies are additive. Source egress **and** destination ingress must both allow a connection (same file, `51-81`).

**Recommend [C]:**
1. Default-deny ingress and egress (same file, `254-262`).
2. API ingress from the actual callers only.
3. API egress to the database port, with matching database ingress if it runs in-cluster.
4. Egress to cluster DNS on UDP and TCP 53, the ports shown for `kube-dns` (`tasks/administer-cluster/dns-debugging-resolution.md:158-174`). Specify UDP explicitly, because protocol defaults to TCP (`reference/kubernetes-api/policy-resources/network-policy-v1.md:207-209`).

An allow policy cannot be overridden by a deny policy, so remove broad allows. Enforcement timing is not visible through the API (`concepts/services-networking/network-policies.md:362-385`).

## 8. Secrets

**No.** The docs describe a base64-encoded credential as "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Remove Secrets from Git and rotate every exposed credential [I]; etcd encryption does not protect Git copies [I].

- **Encryption at rest:** [G] Secrets are unencrypted in etcd by default (same file, `36-40`). [P] Configure an API-server encryption provider with a non-`identity` provider first (`tasks/administer-cluster/encrypt-data.md:58-73`). Then rewrite existing Secrets, since only new writes are encrypted (same file, `590-608`). KMS keeps keys outside the cluster (same file, `359-361`).
- **RBAC:** [C] Use namespace-scoped, minimal, non-wildcard roles. `list` and `watch` reveal contents just as `get` does (`concepts/security/rbac-good-practices.md:28-37`, `93-98`).
- **Pod creation:** [G] Anyone who can create Pods or Deployments in a namespace can read its Secrets and use its service accounts (same file, `100-120`; `concepts/configuration/secret.md:38-40`). Restrict it like Secret access.

## 9. Storage

[G] Dynamically provisioned PVs inherit their class's policy, defaulting to `Delete`; otherwise the PV itself must be edited or patched (`concepts/storage/persistent-volumes.md:203-210`). Changing the class therefore does **not** update existing PVs [I]; patch each one. Whether the class field can be edited in place is [N] in the passages I reviewed.

| Event | Result [G] |
|---|---|
| PVC deleted, `Retain` | PV is released, data remains, manual reclamation needed (same file, `187-199`) |
| PVC deleted, `Delete` | PV and backing storage are removed, where the plugin supports it (same file, `203-205`) |
| StatefulSet deleted or scaled down | PVCs are retained by default; `whenDeleted`/`whenScaled: Delete` changes this (`concepts/workloads/controllers/statefulset.md:387-421`) |

Use `Retain` for database PVs [C]. It is not a backup [I]. For zonal storage, consider `WaitForFirstConsumer`, subject to CSI driver support [P] (`concepts/storage/storage-classes.md:178-199`).

## 10. Prioritized checklist

**P0: before production**
- [ ] Purge Git Secrets and rotate them; enable and verify encryption; restrict RBAC and workload creation (Q8).
- [ ] Patch database PVs to `Retain`; complete a restore test (Q9).
- [ ] Set `maxUnavailable: 0`, `maxSurge: 1`; confirm surge capacity (Q1).
- [ ] Set `minReplicas` to at least 6, or at least 8 if five must survive a zone loss (Q1–2).

**P1: before full traffic**
- [ ] Add requests, probes, a measured grace period and spread constraints (Q2–5).
- [ ] Confirm CNI enforcement; stage allow rules, then default-deny; test DNS and both allowed and denied paths (Q7).
- [ ] Verify metrics and HPA under load (Q6).

**P2: prove it under load**
- [ ] Roll out, drain a node, kill a node and simulate a zone loss. Track available replicas, errors and pending Pods.
- [ ] Terminate Pods during the longest requests.

**Not guaranteed by these documents:**
1. Requests finish within any chosen grace period.
2. Surviving zones have capacity for replacements.
3. The database tolerates maximum HPA replicas plus surge connections, or its own failover.
4. The installed CNI, CSI driver and load balancer behave as required.
5. Probe endpoints reflect real health.
6. Backups restore successfully.

**Approve after P0 and P1 are complete and the P2 tests pass.**