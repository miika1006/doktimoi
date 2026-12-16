I've finished reading the docs and am writing the memo now.

# Decision memo: production API design (Kubernetes v1.32)

**Decision: do not approve as proposed.** The rollout settings undercut the availability target, 30 seconds is unproven for long requests, and base64 in Git is not protection. Paths are relative to `docs/`. "Inference" marks my reasoning.

## 1. PDB

`minAvailable: 5` is not a general guarantee.

- **Node failure:** not prevented. Involuntary disruptions still count against the budget (`concepts/workloads/pods/disruptions.md:130-131`).
- **Node drain:** protected when the tool uses the Eviction API. Rejected evictions are retried until success or timeout (`concepts/workloads/pods/disruptions.md:107-121`). With six healthy replicas, one can be evicted.
- **Rolling update:** not limited by the PDB, although unavailable Pods count against it (`concepts/workloads/pods/disruptions.md:133-136`). `maxUnavailable: 2` permits four available.

**Choice:** `maxUnavailable: 0`, `maxSurge: 1`. Both default to 25%, and both cannot be zero (`concepts/workloads/controllers/deployment.md:1189-1211`). This needs spare capacity for a seventh Pod and does not offset a simultaneous node failure. Set HPA `minReplicas` to at least 6: at five replicas, the PDB permits no evictions (inference).

## 2. Zone spread

**Choice:** `maxSkew: 1`, `topologyKey: topology.kubernetes.io/zone`, and a selector matching the API Pods, targeting 2/2/2.

- `topologyKey` names the node label defining each domain. Under `DoNotSchedule`, `maxSkew` caps the difference between the target domain and the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:82-122`).
- `DoNotSchedule` (default) leaves violating Pods unscheduled. `ScheduleAnyway` only prefers lower skew (`concepts/scheduling-eviction/topology-spread-constraints.md:124-126`).

**Zone loss:** 2/2/2 leaves four Pods, below the PDB figure. Pods normally stay bound to unreachable nodes for five minutes (`concepts/scheduling-eviction/taint-and-toleration.md:274-282`). Node taints are ignored in skew calculations by default (`concepts/scheduling-eviction/topology-spread-constraints.md:180-186`), so a failed zone whose nodes remain registered may hold the minimum down and leave replacements Pending (inference). `minDomains: 3` can have the same effect if the zone disappears, because the minimum becomes zero (`concepts/scheduling-eviction/topology-spread-constraints.md:107-115`).

I recommend `ScheduleAnyway` if recovering capacity matters more than strict balance. Neither mode rebalances after Pods are removed (`concepts/scheduling-eviction/topology-spread-constraints.md:607-612`).

## 3. Probes

- **Startup:** set `failureThreshold × periodSeconds` above worst-case startup; 30 × 10 allows 300 seconds. Exhausting it kills the container, subject to `restartPolicy` (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **Other probes:** disabled until startup succeeds (`concepts/workloads/pods/pod-lifecycle.md:492-497`).
- **Readiness:** failure removes the Pod from Service endpoints; it does not restart the container. **Liveness:** failure kills the container, subject to restart policy (`concepts/workloads/pods/pod-lifecycle.md:479-490`).

Poor liveness probes can cause cascading failures under load (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:43-48`). Keep database health out of liveness (inference).

## 4. Termination

1. Deletion starts the grace period. The countdown begins **before** `preStop`, and other container management blocks until the hook completes or grace expires (`reference/kubernetes-api/workload-resources/pod-v1.md:1008`).
2. The runtime is then asked to send SIGTERM. A hook still running at expiry gets one two-second extension (`concepts/workloads/pods/pod-lifecycle.md:596-610`).
3. In parallel, endpoints are marked terminating with `ready: false`, so load balancers do not use them for regular traffic. `serving` exposes actual readiness for draining (`concepts/workloads/pods/pod-lifecycle.md:612-632`).
4. At expiry, remaining processes receive SIGKILL (`concepts/workloads/pods/pod-lifecycle.md:636-640`).

Thirty seconds is the default, **not a completion guarantee**. Size grace above `preStop` time, maximum request duration and a margin. The application must stop accepting work and drain on SIGTERM (inference).

## 5. CPU and memory

- **CPU request:** informs placement and typically sets a weighting under contention. **CPU limit:** a hard ceiling (`concepts/configuration/manage-resources-containers.md:230-256`), enforced by throttling. Runtimes do not kill containers for excessive CPU use (`concepts/configuration/manage-resources-containers.md:274-275`).
- **Memory limit:** enforced reactively through OOM kills, so an over-limit container may not die immediately (`concepts/configuration/manage-resources-containers.md:43-54`).
- **Missing CPU request:** if any container in a Pod lacks one, that Pod's CPU utilization is undefined and HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`). Include sidecars.

## 6. HPA

**Prerequisite:** the `metrics.k8s.io` API, usually supplied by the separately installed Metrics Server (`tasks/run-application/horizontal-pod-autoscale.md:113-118`).

The raw calculation is `ceil(currentReplicas × current/desired)`, skipped within a default 0.1 tolerance (`tasks/run-application/horizontal-pod-autoscale.md:129-147`). Results differ because:

- Pods missing metrics count as 100% of the desired value for scale-down and 0% for scale-up. Not-yet-ready Pods count as 0% for scale-up. If the new ratio reverses direction or falls within tolerance, no scaling occurs (`tasks/run-application/horizontal-pod-autoscale.md:183-197`).
- Readiness handling also uses a 30-second initial delay and a five-minute CPU initialization period by default (`tasks/run-application/horizontal-pod-autoscale.md:167-179`). Slow startup makes these relevant.
- Downscaling uses the highest recommendation from the previous 300 seconds. Upscaling has no default window but is rate-limited (`tasks/run-application/horizontal-pod-autoscale.md:457-486`).

Omit `.spec.replicas` from the manifest when HPA manages scaling (`concepts/workloads/controllers/deployment.md:1135-1140`).

## 7. Network policy

**Prerequisite:** a network plugin that implements NetworkPolicy; otherwise policies have no effect (`concepts/services-networking/network-policies.md:47-49`).

Pods are non-isolated by default, separately for ingress and egress. Once a policy selects a Pod for a direction, only allowed connections pass, plus implicit replies; ingress from the Pod's own node also remains allowed. Policies are additive, and both source egress and destination ingress must permit a connection (`concepts/services-networking/network-policies.md:51-81`).

**Choice:** default-deny both directions (`concepts/services-networking/network-policies.md:254-262`), then allow:

- approved clients → API port (API ingress, plus client egress if isolated);
- API → database port (API egress **and** database ingress);
- API → cluster DNS. Default-deny egress would block lookups (inference); the documented DNS Service exposes 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:160-171`).

Put `namespaceSelector` and `podSelector` in one entry when both must match; separate entries mean OR (`concepts/services-networking/network-policies.md:153-187`). Source-IP behavior through load balancers varies by implementation (`concepts/services-networking/network-policies.md:195-206`).

## 8. Secrets

**No.** The docs describe a base64 credential as "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Remove the values from Git and rotate them, because history may retain them (inference).

- **At rest:** Secrets are unencrypted in etcd by default (`concepts/configuration/secret.md:35-50`). Configure `--encryption-provider-config` with a non-`identity` provider first (`tasks/administer-cluster/encrypt-data.md:55-73`). Prefer KMS: a raw key in the configuration file only moderately improves security (`tasks/administer-cluster/encrypt-data.md:355-362`). Rewrite existing Secrets afterwards (`tasks/administer-cluster/encrypt-data.md:592-608`). This does not protect Git or authorized API reads (inference).
- **RBAC:** grant minimal, namespace-scoped permissions without wildcards (`concepts/security/rbac-good-practices.md:27-35`). `list` and `watch` reveal contents, just as `get` does (`concepts/security/rbac-good-practices.md:95-98`).
- **Pod creation:** creating Pods or Deployments implicitly grants access to the namespace's mountable Secrets and its ServiceAccounts' API access (`concepts/security/rbac-good-practices.md:100-107`). Restrict it like Secret access and separate trust levels by namespace.

## 9. Storage

A StorageClass policy is used when a PV is dynamically provisioned (`concepts/storage/storage-classes.md:34-36`). Changing the class therefore does not retroactively protect existing PVs (inference); **edit or patch each PV** (`concepts/storage/persistent-volumes.md:201-211`). I did not establish whether the field can be edited in place.

- **Delete** (dynamic default): removes the PV and external storage asset, where the plugin supports it (`concepts/storage/persistent-volumes.md:201-211`).
- **Retain:** the PV becomes "released" and needs manual reclamation (`concepts/storage/persistent-volumes.md:187-199`). It is not a backup (inference).

**PVC deletion** triggers the reclaim policy, but is postponed while a Pod uses the claim (`concepts/storage/persistent-volumes.md:125-136`). **StatefulSet deletion or scale-down** retains PVCs by default. Optional `whenDeleted` and `whenScaled` policies can delete them (`concepts/workloads/controllers/statefulset.md:389-424`); combined with PV `Delete`, that can destroy data (inference).

Consider `WaitForFirstConsumer` so provisioning follows Pod scheduling constraints; CSI driver support is required (`concepts/storage/storage-classes.md:173-197`).

## 10. Rollout and validation checklist

**P0: before production**
1. Remove and rotate Git credentials; enable encryption, rewrite Secrets, and audit Secret and workload-creation RBAC.
2. Patch critical PVs to `Retain`; test database restore.
3. Set `maxUnavailable: 0`, `maxSurge: 1`; confirm surge capacity.
4. Measure startup and request durations; set probes and grace period.

**P1: staging**

5. Set CPU requests on every container; verify Metrics Server and HPA `minReplicas: 6`.
6. Apply zone spreading; verify node labels and actual placement.
7. Confirm plugin enforcement. Add allow rules, then default-deny; test DNS, database and denied paths.

**P2: failure tests**

8. Under load, test a rollout, node drain, node loss and zone loss separately.
9. Terminate Pods during the longest requests; check for errors and SIGKILLs.
10. Load-test scale-up and the five-minute downscale delay.

**Not guaranteed by these documents:**
- Long requests finish within any chosen grace period.
- Four surviving replicas can carry peak load after zone loss.
- The installed network plugin enforces policy, or when it takes effect; the API does not reveal this (`concepts/services-networking/network-policies.md:362-381`).
- The database survives zone loss. Zonal volumes cannot attach across zones (`reference/labels-annotations-taints/_index.md:1118-1120`).
- The database can handle connections from a scaled-out API.

**Approval condition:** all P0 items complete, and P1–P2 tests passed against agreed error and capacity targets.