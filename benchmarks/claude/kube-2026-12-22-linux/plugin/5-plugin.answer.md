# Decision memo: six-replica API on Kubernetes v1.32

**Verdict:** The design should not go to production as proposed. Three parts are unsafe as written: `minAvailable: 5` combined with `maxUnavailable: 2`, default-allow networking, and base64-only Secrets kept in Git. The 30-second grace period and the storage reclaim behaviour also need to be set on purpose rather than left at defaults. All paths below are relative to `docs/`.

---

### 1. Does the PDB guarantee five available replicas?

No. Each case behaves differently.

- **Node failure:** This is an involuntary disruption. A PDB cannot prevent it, although the lost Pods still count against the budget (`concepts/workloads/pods/disruptions.md:130-131`).
  - A node holding two of the six Pods would leave four available, and nothing in Kubernetes stops that.
- **Node drain:** Here the PDB does apply. `kubectl drain` uses the Eviction API and keeps retrying rejected evictions until they succeed or a timeout is reached (`disruptions.md:107-117`).
  - With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time (`disruptions.md:119-122`).
  - This only works if the drain tooling actually goes through the Eviction API rather than deleting Pods directly (`disruptions.md:107-109`).
  - Note that `minAvailable` equal to the replica count would block drains completely (`tasks/run-application/configure-pdb.md:157-161`).
  - By default, a drain waits for unhealthy Pods to become healthy. The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:138-141`).
- **Rolling update:** Deployments are not limited by PDBs during rolling upgrades. Pods removed by the update count against the budget, but the update's own `strategy` settings control it (`disruptions.md:133-136`).
  - `maxUnavailable: 2` allows four available Pods out of six (`concepts/workloads/controllers/deployment.md:1189-1199`). That directly contradicts the five-Pod intent.

**Recommendation:** Use `maxUnavailable: 0` with `maxSurge: 1` or `2`. These values are allowed as long as `maxSurge` is not also 0 (`deployment.md:1193-1194, 1203-1206`). Keep the PDB at `minAvailable: 5` (or `maxUnavailable: 1`), and set the unhealthy-Pod eviction policy to `AlwaysAllow`.

### 2. How should replicas be spread across zones?

Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`.

- **topologyKey** is a node-label key. Nodes with the same value for that key form one domain, and the scheduler tries to balance Pods across domains (`concepts/scheduling-eviction/topology-spread-constraints.md:117-123`). (The label name `topology.kubernetes.io/zone` itself comes from convention; I did not verify it in these excerpts.)
- **maxSkew** must be greater than 0.
  - With `DoNotSchedule`, it is the largest allowed difference between a domain's count and the global minimum (`topology-spread-constraints.md:83-91`).
  - With `ScheduleAnyway`, it only gives priority to placements that reduce skew (`:92-93`).
- **DoNotSchedule** (the default) leaves a Pod unscheduled if placing it would break the constraint. **ScheduleAnyway** schedules the Pod anyway and only prefers low-skew nodes (`:125-127`).
- **minDomains** works only with `DoNotSchedule`. If fewer eligible domains exist than `minDomains`, the global minimum is treated as 0 (`:104-116`). In the API reference example, this blocks scheduling entirely (`reference/kubernetes-api/workload-resources/pod-v1.md:251`).

**When a zone is unavailable:**
- The scheduler only knows about zones from nodes that currently exist. A zone scaled down to zero nodes is not considered at all (`topology-spread-constraints.md:614-623`).
- Spread is not maintained after Pods are removed (`:607-611`).

Choosing `DoNotSchedule` means replacement Pods may stay Pending during a zone outage; choosing `ScheduleAnyway` means capacity is restored but unevenly. For a 6/3 layout, prefer `DoNotSchedule` with `maxSkew: 1` and no `minDomains` (it defaults to 1). Then confirm in a test what actually happens when a zone is lost.

### 3. Which probes fit a slow-starting app?

- **Startup probe:** While a startup probe is defined, all other probes are disabled until it succeeds. If it fails, the container is killed and restarted according to its restart policy (`concepts/workloads/pods/pod-lifecycle.md:492-497`).
  - Liveness and readiness probes, and their `initialDelaySeconds`, start only after the startup probe succeeds (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35, 398-402`).
  - Size it as `failureThreshold × periodSeconds` greater than the worst-case startup time. The docs example is 30 × 10 s (`…probes.md:322-340`).
- **Readiness probe:** Failure removes the Pod's IP from the Service endpoints, so traffic stops but the container keeps running. Readiness is `Failure` before the initial delay (`pod-lifecycle.md:485-490`).
- **Liveness probe:** Failure kills the container (`pod-lifecycle.md:480-483`). The docs suggest using the same endpoint as readiness with a higher `failureThreshold`, so the Pod is marked not-ready before it is killed (`…probes.md:19-21`). Do not make liveness depend on the database.

### 4. Termination order, and is 30 seconds enough?

When a Pod is deleted:
1. The Pod is marked Terminating. If a `preStop` hook exists, the kubelet runs it.
   - The default grace period is 30 s. A hook still running after it expires gets one 2-second extension.
   - The docs say you must raise `terminationGracePeriodSeconds` if `preStop` needs longer (`pod-lifecycle.md:584-601`).
2. TERM is sent to each container, in arbitrary order (`:603-610`).
3. When the grace period expires, `SIGKILL` is sent to anything still running (`:636-640`).
4. At the same time, the control plane begins removing the Pod from EndpointSlices. Terminating endpoints report `ready=false`, while `serving` still reflects actual readiness (`:612-633`; `concepts/services-networking/endpoint-slices.md:104-107`).

So 30 seconds is not guaranteed to finish long requests. It is a deadline, after which `SIGKILL` follows. Set the grace period to the longest request plus `preStop` time plus margin, and stop accepting new work when SIGTERM arrives.

### 5. CPU and memory requests and limits

- **CPU limits** are enforced by throttling, and the container cannot use more than its limit (`concepts/configuration/manage-resources-containers.md:36-46`). By default this uses CFS quota (`concepts/policy/node-resource-managers.md:33-35`).
- **Memory limits** are enforced reactively by OOM kills, and only under memory pressure (`manage-resources-containers.md:48-53`).
- **HPA dependency:** If any container is missing a CPU request, the Pod's CPU utilization is undefined and HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`). Utilization is measured as usage divided by request (`:271-274`).

Set CPU requests on every container, including sidecars. Set a memory limit. A CPU limit is a deliberate trade-off: throttling can slow long requests.

### 6. How HPA handles missing metrics and unready Pods

- Pods being deleted are ignored, and failed Pods are discarded. Pods with missing metrics are set aside (`horizontal-pod-autoscale.md:153-161`).
- For CPU, unready Pods, or Pods whose latest sample predates becoming ready, are also set aside (`:163-165`).
- Readiness timing uses two windows, `initial-readiness-delay` (default 30 s) and `cpu-initialization-period` (default 5 min) (`:167-178`).
- Missing metrics are assumed to be 100% of the target when scaling down and 0% when scaling up, which dampens the change (`:183-186`).
- No scaling happens if the ratio is within the 0.1 tolerance (`:141-147`).
- The default downscale stabilization window is 300 s. Scale-up has no window but is capped at the larger of 4 Pods or 100% per 15 s (`:461-486`).
- The reported utilization in HPA status excludes these adjustments (`:199-202`).

For these reasons, actual scaling can differ from the raw usage ratio. Set the HPA minimum to at least 6 so the PDB math still holds.

### 7. Replacing default-allow networking with least privilege

- **Prerequisite:** A CNI plugin that implements NetworkPolicy. Without one, the policies do nothing (`concepts/services-networking/network-policies.md:45-49`).
- **Isolation:** Pods are non-isolated by default. A policy that selects a Pod with `Ingress` or `Egress` in `policyTypes` isolates it in that direction. Allow rules then add up, and reply traffic is allowed implicitly (`:59-73`).
- **Both ends:** A connection needs both the source's egress and the destination's ingress to allow it (`:79-81`).
- **Exceptions:** Traffic to and from the Pod's own node is always allowed (`:36-37`).
- **Protocols:** Only TCP, UDP and SCTP are guaranteed. ICMP behaviour is undefined (`:266-279`).

**Plan:** Apply default-deny for both directions (`:256-262`). Then add:
- ingress from the ingress or load-balancer source to the API port,
- egress from the API to the database's selector or CIDR on its port,
- a matching ingress rule on the database side.

I found no DNS-specific rule in the retrieved docs. That egress isolation will also block DNS lookups is my inference, so explicitly allow egress to cluster DNS on UDP and TCP port 53.

### 8. Is base64 enough for Secrets?

No. Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and anyone who can create a Pod in the namespace, including indirectly through a Deployment, can read any Secret there (`concepts/configuration/secret.md:34-40`; `tasks/administer-cluster/encrypt-data.md:55-56`).

The minimum steps the docs list are (`secret.md:43-49`):
- enable encryption at rest,
- apply least-privilege RBAC to Secrets,
- restrict Secret access to specific containers,
- consider an external secret store.

The encryption config itself contains key material and must be protected. The `identity` fallback still allows reading unencrypted data (`encrypt-data.md:417-446`). Verify by checking that Secrets in etcd carry the `k8s:enc:` prefix (`:574-577`).

Permission to create workloads implicitly grants access to the namespace's Secrets and service accounts (`concepts/security/rbac-good-practices.md:102-120`). Remove Secrets from Git.

### 9. StorageClass reclaim policy and existing PVs

- Dynamically provisioned PVs take their reclaim policy from the StorageClass, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`).
- The docs say a PV whose policy is wrong "must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). That changing the class does not rewrite existing PVs is my inference from that wording. Patch each existing PV.
- **Delete:** removes both the PV object and the backing storage asset (`persistent-volumes.md:203-206`).
- **Retain:** after the PVC is deleted, the PV becomes Released and needs manual cleanup. The storage asset survives even if the PV is deleted (`:187-199`).
- **StatefulSets:** The PVC retention policy has `whenDeleted` and `whenScaled` settings, both defaulting to `Retain`. They apply only when the StatefulSet is deleted or scaled down, not when a Pod is replaced after a node failure (`concepts/workloads/controllers/statefulset.md:389-421`).
  - Deleting a PVC directly triggers the PV's reclaim policy.

Use `Retain` for database volumes.

### 10. Prioritized rollout checklist

1. **Fix the availability math:** `maxUnavailable: 0`, `maxSurge: 1`, PDB `minAvailable: 5`, `AlwaysAllow` unhealthy-Pod eviction, HPA minimum ≥ 6.
2. **Secrets:** enable and verify encryption at rest; scope RBAC, including who can create Pods; remove Secrets from Git.
3. **Storage:** set Retain on the StorageClass, patch existing PVs, and back up the database.
4. **Networking:** confirm CNI support, apply default-deny, then the allow rules including DNS; test both ends of each connection.
5. **Probes and shutdown:** add the startup, readiness and liveness probes, a `preStop` hook, and a grace period sized to real requests.
6. **Resources:** set CPU requests on all containers and a memory limit; load-test HPA behaviour.
7. **Spread:** add zone spread with `maxSkew: 1`, then drill a drain and a zone loss.

**Limits these documents do not establish, which need validation in the application or cluster:**
- The application's actual worst-case request duration and startup time, which determine the grace period and the startup-probe budget.
- Whether the CNI enforces NetworkPolicy, and how it treats DNS and ICMP.
- Whether drain and upgrade tooling honours the Eviction API.
- Whether the node autoscaler is aware of zones, so that Pods do not stay Pending during a zone outage.
- Whether the storage driver supports `Delete`, and whether volume binding works across zones.
- That five replicas can actually carry peak load.
- That the database tolerates reconnect storms during rollouts.