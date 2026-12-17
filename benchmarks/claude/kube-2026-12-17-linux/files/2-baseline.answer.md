# Decision memo: six-replica API Deployment on Kubernetes v1.32

**Verdict: do not approve as proposed.** Four parts of the design work against each other or are unsafe:
- The PDB says five replicas must stay available, but the rollout allows two to be down at once.
- A 30-second grace period is assumed to be enough for long requests.
- Networking is open by default.
- Secrets are only base64-encoded, and they are stored in Git.

All paths below are relative to `docs/`. Each point is tagged:
- **[G]** documented guarantee or behaviour
- **[C]** configuration choice
- **[P]** prerequisite
- **[N]** not established by these docs

## 1. PDB `minAvailable: 5` across the three cases

With 6 replicas and `minAvailable: 5`, the Eviction API allows only one voluntary eviction at a time. The PDB counts a Pod as healthy only when its `Ready` condition is true (`tasks/run-application/configure-pdb.md:131-132, 236-239`).

- **Node failure:** not protected. Involuntary disruptions "cannot be prevented by PDBs" but still count against the budget [G] (`concepts/workloads/pods/disruptions.md:130-131`). A PDB "does not truly guarantee" the number of available Pods (`configure-pdb.md:148-155`).
- **Node drain:** protected only when the tool uses the Eviction API [G] (`disruptions.md:107-121`). Deleting Pods or Deployments directly bypasses PDBs (`disruptions.md:62-65`). A drain is blocked once five Pods are not Ready, for example during a zone outage (`disruptions.md:195-214`). Set `unhealthyPodEvictionPolicy: AlwaysAllow` so Pods stuck in CrashLoopBackOff can't block drains (`disruptions.md:138-141`; `configure-pdb.md:242-274`).
- **Rolling update:** not protected. Workload resources "are not limited by PDBs when doing rolling upgrades" [G] (`disruptions.md:133-136`). `maxUnavailable: 2` allows only 4 Pods to be available (`concepts/workloads/controllers/deployment.md:1191-1199`). That directly contradicts the PDB.

**Recommendation [C]:**
- Set `maxUnavailable: 0` and `maxSurge: 1`. `maxUnavailable` may be 0 only when `maxSurge` is non-zero (`deployment.md:1194, 1203-1206`).
- Set `minReadySeconds` (`deployment.md:1323-1328`).
- Set `progressDeadlineSeconds` greater than `minReadySeconds` (`deployment.md:1312-1321`).
- Consider replacing the PDB with `maxUnavailable: 1`. The PDB's "intended" count follows `.spec.replicas`, and HPA changes that number (`disruptions.md:126-128`).

## 2. Zone spreading

Configure [C]:
- `topologyKey: topology.kubernetes.io/zone`
- `maxSkew: 1`
- `whenUnsatisfiable: DoNotSchedule`
- `matchLabelKeys: [pod-template-hash]`, so old and new revisions are spread separately during a rollout (`concepts/scheduling-eviction/topology-spread-constraints.md:134-160`)

Optionally add a second constraint on the hostname key with `ScheduleAnyway` (example at `:541-546`).

How the fields behave:
- **`maxSkew`:** with `DoNotSchedule`, this is the largest allowed difference between a domain's Pod count and the global minimum (`:82-91`).
- **`topologyKey`:** names a node label; nodes with the same label value form one domain (`:117-120`).
- **`DoNotSchedule` vs `ScheduleAnyway`:** `DoNotSchedule` refuses to place a Pod that would break the constraint. `ScheduleAnyway` places it anyway but prefers nodes that reduce skew (`:124-126`).

**When a zone is unavailable [N]:** the docs do not describe zone failure directly.
- `nodeTaintsPolicy` defaults to Ignore, so tainted nodes still count as eligible domains (`:179-185`). With `DoNotSchedule`, replacement Pods could stay Pending because of skew (pending example at `:292-300`; mitigations at `:345-350`).
- Domains are discovered only from existing nodes (`:614-619`).
- Removing Pods does not rebalance the spread (`:607-611`).

The team must test whether it prefers balance (`DoNotSchedule`) or capacity (`ScheduleAnyway`) during a zone outage.

## 3. Probes for slow startup

**startupProbe:**
- Use the same endpoint as the liveness probe, with `failureThreshold × periodSeconds` covering the worst-case startup time [C] (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`; `concepts/workloads/pods/pod-lifecycle.md:544-557`).
- All other probes are disabled until it succeeds once [G] (`pod-lifecycle.md:492-497`).
- Liveness and readiness delays start only after it succeeds (`probes.md:398-402`).
- If it never succeeds, the container is killed (`probes.md:346-347`).

**readinessProbe (when traffic stops):**
- A failure removes the Pod's IP from Service endpoints [G] (`pod-lifecycle.md:485-490`).
- The container is not restarted (`probes.md:419-422`).
- A readiness check may also include required back-end dependencies (`pod-lifecycle.md:524-528`).

**livenessProbe (when a container restarts):**
- After `failureThreshold` consecutive failures, the kubelet restarts the container (`probes.md:412-418`; `pod-lifecycle.md:479-483`).
- Do not include the database in this check. A database outage would then restart every replica (inferred from `pod-lifecycle.md:524-528`).

## 4. Termination, and whether 30 seconds is enough

Order of events [G] (`pod-lifecycle.md:579-645`):
1. The Pod is marked Terminating and the grace period starts. The default is 30 seconds (`:584-594`).
2. `preStop` runs within that period. If it overruns, the kubelet adds a one-off 2-second extension (`:591-601`).
3. SIGTERM is sent, or the image's `STOPSIGNAL` if it differs (`:572, 603-610`).
4. At the same time, the control plane starts removing the Pod from EndpointSlices. Terminating endpoints show `ready: false`, and `serving` shows the Pod's actual readiness (`:612-632`).
5. When the grace period expires, SIGKILL is sent (`:636-640`).

**30 seconds is not guaranteed to finish requests [N].** Long requests that outlast the grace period are killed (`:573-575`). Set `terminationGracePeriodSeconds` to at least preStop time plus the longest request time [C] (`:599-600`). The time it takes the load balancer or kube-proxy to stop sending traffic is not specified, so it must be measured.

## 5. Resources

- **CPU limit:** enforced by throttling; the container is not killed [G] (`concepts/configuration/manage-resources-containers.md:43-46, 275-276`).
- **Memory limit:** enforced reactively by OOM kills (`:48-53, 261-265`).
- **CPU request:** sets the scheduling weight. Exceeding the memory request under node pressure makes eviction likely (`:255-257, 271-273`).
- **Limit without a request:** the limit is copied as the request (`:63-67`).
- **HPA:** utilization is measured as a percentage of the request. If any container lacks a CPU request, utilization is undefined and **HPA takes no action** for that metric [G] (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).

Set CPU and memory requests on every container, including sidecars [C].

## 6. HPA behaviour

- **Formula:** `desired = ceil(current × currentMetric / targetMetric)`. Changes within the 0.1 tolerance are skipped (`horizontal-pod-autoscale.md:131-147`).
- **Pods set aside:** Pods with missing metrics, and not-yet-ready Pods, are set aside. These use the 30-second initial-readiness delay and the 5-minute CPU initialization period (`:153-178`).
- **Missing metrics:** treated as 100% of target on scale-down and 0% on scale-up (`:183-186`).
- **Not-yet-ready Pods:** treated as 0% on scale-up (`:188-191`).
- **No action:** if the adjusted ratio reverses direction or falls within tolerance, nothing happens (`:193-197`).
- **Downscale stabilization:** the default window is 5 minutes (300 seconds), and the highest recommendation in that window wins (`:213-218, 480-481`).

So actual scaling differs from the raw ratio by design.

Prerequisite [P]: the Metrics Server add-on (`:113-118`). Slow startup combined with these dampening rules means scale-up lags behind demand [N]; this needs load testing.

## 7. Least-privilege networking

**[P] Requires a CNI plugin that enforces NetworkPolicy.** Without one, policies have no effect (`concepts/services-networking/network-policies.md:45-49`).

How isolation works [G]:
- A Pod becomes isolated for a direction only when some policy selects it and lists that direction in `policyTypes`.
- Policies are additive; the result is the union of what they allow (`:51-77`).
- A connection needs both egress allowed at the source and ingress allowed at the destination (`:79-81`).

Plan [C]:
1. Default-deny ingress and egress (`:254-262`).
2. Allow ingress to the API from the load balancer or ingress Pods.
3. Allow egress from the API to the database.
4. Allow ingress at the database from the API.
5. Allow egress to DNS.

DNS needs explicit egress under default-deny. The corpus has no DNS-specific example, so that is an inference [N]. Only TCP, UDP and SCTP behaviour is defined (`:275-279`). Policies apply eventually, so Pods may start without protection or connectivity (`:362-385`).

## 8. Secrets

**Base64 is not protection.** It is "obscured but not secret" (`concepts/configuration/secret.md:306`). Secrets are stored unencrypted in etcd by default (`secret.md:36-37`). Committing them to Git exposes them outside the cluster entirely.

Required steps (`secret.md:41-47`):
- **Encryption at rest:** the first provider in the config must not be `identity` [P] (`tasks/administer-cluster/encrypt-data.md:60-73`). Existing Secrets must be rewritten to become encrypted (`:595-603`).
- **Least-privilege RBAC:** `get`, `list` and `watch` all reveal Secret contents (`concepts/security/rbac-good-practices.md:93-98`).
- **Pod creation matters:** anyone who can create Pods or Deployments in a namespace can read its Secrets and use any ServiceAccount there (`secret.md:38-39`; `rbac-good-practices.md:100-115`). Enforce the Baseline or Restricted Pod Security Standard (`:111-115`).
- **Privileged containers:** they can read every Secret used on their node (`secret.md:671-674`).

## 9. Storage reclaim

**Changing a StorageClass does not change existing PVs.** Dynamically provisioned PVs take the class's `reclaimPolicy` at creation, and the default is Delete (`concepts/storage/storage-classes.md:126-135`). Existing PVs must be patched individually (`concepts/storage/persistent-volumes.md:203-209`).

**Retain vs Delete:**
- **Retain:** when the PVC is deleted, the PV becomes Released and the data stays. Cleanup is manual (`:185-199`).
- **Delete:** removes both the PV and the backing storage asset (`:201-207`).

**PVC deletion vs StatefulSet deletion or scaling:**
- Deleting a PVC triggers the PV's reclaim policy.
- Deleting or scaling down a StatefulSet does *not* delete volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`).
- `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`) changes that, and its default is Retain (`:391-427`).

Use `WaitForFirstConsumer` for zonal storage (`storage-classes.md:176-186`).

## 10. Prioritized rollout checklist

1. Remove Secrets from Git and rotate them. Enable encryption at rest, rewrite existing Secrets, tighten RBAC, and enforce Pod Security.
2. Set the rollout to `maxUnavailable: 0` and `maxSurge: 1` with `minReadySeconds`. Set the PDB to `maxUnavailable: 1` with `AlwaysAllow`.
3. Add startup, readiness and liveness probes, with dependency checks in readiness only.
4. Set CPU and memory requests on every container and confirm Metrics Server is running.
5. Raise the grace period and add a preStop hook. Load-test a drain while long requests are in flight.
6. Confirm the CNI enforces NetworkPolicy. Apply default-deny plus allow rules, including DNS, and test reachability.
7. Add zone spread constraints and run a zone-loss game day.
8. Set the reclaim policy to Retain where the data matters, patch existing PVs, and test restores.

**Limits these docs do not guarantee, which need application or cluster testing:**
- How long endpoint removal takes to propagate to load balancers, and how long requests really run (§4).
- When NetworkPolicy is actually enforced, and how the CNI handles non-TCP/UDP traffic (§7).
- HPA reaction time given slow startup and the metrics pipeline (§6).
- Whether spare zone capacity exists and scheduling succeeds during a zone outage (§2).
- How the database client handles failover (outside these docs).
- Whether the cluster's tooling and autoscalers use the Eviction API (§1).