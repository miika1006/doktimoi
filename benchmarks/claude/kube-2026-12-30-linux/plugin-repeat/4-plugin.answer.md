I've finished reading the docs, and this is the memo.

# Decision memo: production API design (Kubernetes v1.32)

**Decision: do not approve as proposed.** Four items block launch: the rollout setting, open networking, Secrets in Git, and unverified storage reclaim behaviour. Paths are relative to `docs/`. **[G]** = documented behaviour, **[C]** = configuration choice, **[P]** = prerequisite, **[N]** = not established by the docs. Uncited conclusions are my inference.

## 1. Disruption budget

`minAvailable: 5` does not guarantee five available replicas.

- **Node failure:** no. PDBs cannot prevent involuntary disruptions, though these count against the budget [G] (`concepts/workloads/pods/disruptions.md:130-131`; `tasks/run-application/configure-pdb.md:148-155`).
- **Node drain:** protected only when the tool uses the Eviction API. Direct deletion bypasses the PDB [G] (`concepts/workloads/pods/disruptions.md:62-65,107-116`).
- **Rolling update:** no. Deployments are not limited by PDBs during rollouts [G] (`concepts/workloads/pods/disruptions.md:133-136`). With six replicas, `maxUnavailable: 2` permits four available.

**Recommend [C]:**
- **Rollout:** `maxUnavailable: 0, maxSurge: 1`; both cannot be zero (`concepts/workloads/controllers/deployment.md:1192-1211`). This needs spare capacity [P].
- **PDB:** `maxUnavailable: 1`, which follows replica-count changes (`tasks/run-application/configure-pdb.md:174-176`).
- **HPA:** `minReplicas: 6`. If the HPA reached five replicas, `minAvailable: 5` would allow no evictions, and drains would never complete (`tasks/run-application/configure-pdb.md:157-161`).

## 2. Zone spreading

Target 2/2/2 with `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1` and a selector matching the API Pods [C].

- **`topologyKey`** names the node label that defines a domain. With `DoNotSchedule`, **`maxSkew`** caps the difference between a domain's matching Pods and the global minimum.
- **`DoNotSchedule`** leaves violating Pods pending. **`ScheduleAnyway`** only prefers lower skew [G] (`concepts/scheduling-eviction/topology-spread-constraints.md:81-93,117-128`).
- Nodes need zone labels [P]. They are populated automatically only with a cloud provider (`reference/labels-annotations-taints/_index.md:1071-1074`).

**Zone loss:** 2/2/2 falls to about four Pods. Pods stay bound to failed nodes for five minutes by default (`concepts/scheduling-eviction/taint-and-toleration.md:274-282`). Tainted nodes still count in skew by default (`concepts/scheduling-eviction/topology-spread-constraints.md:180-186`), so a dead zone can hold the minimum down and leave strict replacements pending.

I recommend `ScheduleAnyway` if recovery matters more than balance. Otherwise, use `DoNotSchedule` with `nodeTaintsPolicy: Honor`, and test it. Balance is not maintained after Pods are removed (`concepts/scheduling-eviction/topology-spread-constraints.md:608-613`).

## 3. Probes

- **Startup:** set `failureThreshold × periodSeconds` above worst-case startup. Liveness and readiness begin only after it succeeds. If it never succeeds, the container is killed, subject to `restartPolicy` [G] (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:32-35,311-347`).
- **Readiness:** failure removes the Pod from Service endpoints; the container keeps running [G] (`concepts/workloads/pods/pod-lifecycle.md:485-490`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:415-418`).
- **Liveness:** reaching the failure threshold restarts the container [G] (same task file, `:409-414`). Use it only for unrecoverable failures such as deadlock (`:37-41`). I would keep database reachability out of it, so a database outage does not restart every replica.

The correct thresholds are [N]; measure startup time.

## 4. Termination

1. Deletion records the grace period, and the countdown starts **before** `preStop` runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1008`).
2. `preStop` runs, then SIGTERM is sent. A hook that overruns gets one 2-second extension (`concepts/workloads/pods/pod-lifecycle.md:587-604`).
3. In parallel, the endpoint is marked terminating. `ready` becomes false, while `serving` still shows actual readiness (`concepts/workloads/pods/pod-lifecycle.md:612-632`; `concepts/services-networking/endpoint-slices.md:91-108`).
4. When grace expires, remaining processes receive SIGKILL (`concepts/workloads/pods/pod-lifecycle.md:638-642`).

**Thirty seconds does not guarantee that requests finish.** It is a shared budget for the hook and the drain. Set it above `preStop` + longest request + margin [C]. The application must stop accepting work and drain on SIGTERM [P]. Node-pressure eviction can ignore this setting entirely (`concepts/scheduling-eviction/node-pressure-eviction.md:32-36`).

## 5. Resources

- **CPU request:** typically a weighting under contention. **CPU limit:** a hard ceiling enforced by throttling; containers are not terminated for excess CPU (`concepts/configuration/manage-resources-containers.md:43-46,252-257,275-276`).
- **Memory limit:** enforced reactively by OOM kills, so a container over its limit *may* be killed, not necessarily at once (`concepts/configuration/manage-resources-containers.md:48-53`).
- **Missing CPU request:** if some of a Pod's containers lack one, its utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:100-103`).

Set CPU requests on every container, including sidecars [C]. CPU limits can have unintended effects on autoscaling (`concepts/security/security-checklist.md:142-148`), so load-test before adding them.

## 6. HPA behaviour

The base formula is `ceil(currentReplicas × current/desired)`, skipped within a default 0.1 tolerance (`tasks/run-application/horizontal-pod-autoscale.md:131-147`). Actual scaling can differ because:

- **Missing metrics** are assumed to be 100% of target on scale-down and 0% on scale-up.
- **Not-yet-ready Pods** are set aside for CPU, then counted as 0% on scale-up.
- If the recalculated ratio reverses direction or falls within tolerance, nothing happens (`tasks/run-application/horizontal-pod-autoscale.md:160-197`).
- **Downscale stabilization** defaults to 300 seconds and uses the highest recommendation in the window (`:211-216,480-483`).
- Default scale-up policies also cap the rate of increase (`:484-486`).

Slow startup therefore dampens scale-up; keep headroom. The resource metrics API, usually Metrics Server, is a separate installation [P] (`:113-118`). Remove `spec.replicas` from the manifest, or each apply can reset the count (`:564-570`).

## 7. Network policy

Pods are non-isolated by default in both directions. Ingress and egress isolation are declared independently, and policies are additive. A connection needs permission from both the source's egress and the destination's ingress [G] (`concepts/services-networking/network-policies.md:51-81`).

**Replace with [C]:**
- Default-deny for ingress and egress (`:254-262`).
- API ingress only from its real callers, on the serving port.
- API egress to the database port, with matching database ingress from the API.
- DNS egress. Default-deny blocks it, so allow UDP and TCP 53 to the cluster DNS Pods. The documented Service uses both protocols and the Pods carry `k8s-app: kube-dns` (`tasks/administer-cluster/dns-debugging-resolution.md:122-124,160-172`).

Remove any allow-all policy, because other policies cannot override it (`concepts/services-networking/network-policies.md:224-232`). Without a supporting network plugin, policies have **no effect** [P] (`:45-49`). The API does not show when a policy has taken effect (`:369-370`).

## 8. Secrets

**Base64 is not sufficient.** The docs call one base64-encoded credential "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Treat credentials already in Git as exposed: rotate them and move them out. The corpus lacks the linked Secrets good-practices page, so its Git guidance is [N].

- **Encryption at rest:** Secrets are unencrypted in etcd by default (`concepts/configuration/secret.md:35-40`). Configure a non-`identity` provider, preferably KMS v2 (`tasks/administer-cluster/encrypt-data.md:58-66,355-367`; `tasks/administer-cluster/kms-provider.md:12-13`). Then rewrite existing Secrets, since encryption applies on write (`tasks/administer-cluster/encrypt-data.md:592-608`). This does not protect against authorized API reads.
- **RBAC:** use namespaced, minimal roles. `list` and `watch` expose contents just as `get` does (`concepts/security/rbac-good-practices.md:28-36,95-98`).
- **Pod creation:** anyone who can create Pods or Deployments in a namespace can read its Secrets and use any of its service accounts (`:100-108`). Restrict it like Secret access.

## 9. Storage

Dynamically provisioned PVs inherit the class's reclaim policy, which defaults to `Delete`. If that is wrong, the docs say to edit or patch **the PV** (`concepts/storage/persistent-volumes.md:203-210`). So do not expect a StorageClass change to alter existing PVs. The corpus has no explicit statement on this, or on whether the field can be edited in place [N].

| Event | Result |
|---|---|
| PVC deleted, `Retain` | PV is released, data remains, cleanup is manual (`concepts/storage/persistent-volumes.md:187-199`) |
| PVC deleted, `Delete` | PV and backing storage are removed, where the plugin supports it (`:203-205`) |
| StatefulSet deleted or scaled down | PVCs are kept by default; `whenDeleted` / `whenScaled: Delete` removes them (`concepts/workloads/controllers/statefulset.md:396-415`) |

With `Delete` at both levels, scaling down can destroy data. For the database, use `Retain` on PVs and keep both StatefulSet defaults [C]. Consider `WaitForFirstConsumer`, so volumes are provisioned where Pods can run; the CSI driver must support it [P] (`concepts/storage/storage-classes.md:173-200`). `Retain` is not a backup.

## 10. Prioritized checklist

**Before launch**
1. Rotate and remove Git credentials, enable encryption, rewrite Secrets, and verify in etcd.
2. Audit who can read Secrets or create workloads.
3. Check every database PV's *actual* reclaim policy and patch to `Retain`; test a restore.
4. Confirm the CNI enforces policy. Stage the allow rules, then default-deny; test permitted, denied and DNS traffic.
5. Apply the rollout and PDB settings from section 1.
6. Set requests on all containers, tune probes, and extend the grace period.
7. Confirm zone labels and metrics availability.

**Validation tests**
8. Roll out under load with long requests; count dropped requests and available replicas.
9. Drain a node, then simulate losing a zone.
10. Load-test HPA scale-up, including cold-start delay, and scale-down.

**Not guaranteed by these documents**
- Four surviving replicas can carry peak load, or spare capacity exists for replacements.
- The application drains correctly, and clients and load balancers tolerate termination.
- The database can absorb connections at maximum replicas plus surge. Terminating Pods can temporarily push the total higher (`concepts/workloads/controllers/deployment.md:327-332`).
- Database replication, failover, backup and cross-zone volume recovery work.
- Your CNI and CSI drivers implement the required behaviour.

**Approve once items 1–7 are complete and tests 8–10 pass.**