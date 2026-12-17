I've reviewed the design against the supplied docs. All paths below are relative to `/tmp/doktimoi-bench-5-baseline-Sr7nno/docs/`.

# Decision memo: six-replica API production design (Kubernetes v1.32 docs)

**Recommendation: not approved as proposed.** Four issues block approval: the PDB and rollout settings work against each other, the 30-second grace period is not shown to be long enough, there is no network isolation, and Secrets are stored in Git without real protection. Dynamic storage also needs its reclaim policy set on purpose.

Labels used below: **[G]** = documented guarantee, **[C]** = configuration choice, **[P]** = prerequisite, **[N]** = not established by the docs.

## 1. Does the PDB guarantee five available replicas?
No, in all three cases.
- **Node failure:** [G] Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:130-131`). A node can fail while the app is already at its minimum, which takes it below `minAvailable` (`tasks/run-application/configure-pdb.md:150-154`).
- **Node drain:** [G] The PDB is enforced here, but only through the Eviction API. Drain retries rejected evictions until a timeout (`disruptions.md:107-116`). With 6 replicas and `minAvailable: 5`, one eviction is allowed at a time (`disruptions.md:118-121`). The "intended" count comes from the workload's `.spec.replicas` (`disruptions.md:126-128`). That means if HPA scales to 5, zero evictions are allowed and drains never complete (`configure-pdb.md:157-161`). [C] Set `unhealthyPodEvictionPolicy: AlwaysAllow` so that Pods that never become ready don't block drains (`disruptions.md:138-141`; `configure-pdb.md:254-273`).
- **Rolling update:** [G] Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). `maxUnavailable: 2` allows availability to drop to 4 (`concepts/workloads/controllers/deployment.md:1191-1199`).
- **Recommended rollout:** `maxUnavailable: 0`, `maxSurge: 1` (or 2). Both may not be 0 together (`deployment.md:1194, 1203-1206`). Add a `minReadySeconds` so new Pods must stay ready for a while before they count as available (`deployment.md:1325-1328`). Set `progressDeadlineSeconds` above that value and above the worst-case startup time (`deployment.md:1314-1321`). Use a PDB of `maxUnavailable: 1` rather than a fixed `minAvailable: 5` that HPA scaling can't follow.

## 2. Spreading across zones
- `topologyKey: topology.kubernetes.io/zone`. Each label value is one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`).
- `maxSkew: 1` limits the difference from the global minimum (`:82-93`).
- `DoNotSchedule` (the default) is a hard rule. `ScheduleAnyway` only prefers lower skew (`:124-126`).
- `minDomains` works only with `DoNotSchedule`. When fewer eligible domains exist than `minDomains`, the global minimum is treated as 0 (`:95-115`).
- Also add a hostname constraint so replicas don't pile onto one node (`:541-546`).
- **When a zone goes down:**
  - [G] Spread is not maintained after Pods are removed (`:607-608`).
  - The scheduler only knows about zones that currently have nodes (`:614-619`).
  - With `DoNotSchedule` and `maxSkew: 1`, replacement Pods can stay Pending. `ScheduleAnyway` keeps capacity but loses the balance.
- [C] My choice: `DoNotSchedule` with `minDomains: 3` if keeping three zones matters more than keeping capacity. Otherwise use `ScheduleAnyway` for the zone and `DoNotSchedule` for the hostname.

## 3. Probes for slow startup
- **startupProbe:** set `failureThreshold × periodSeconds` to cover the worst-case startup. If it never succeeds, the container is killed and restarted (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **When the other probes begin:** liveness and readiness probes start only after the startup probe has succeeded (`:398-402`, `:365-367`).
- **When traffic stops:** after readiness fails `failureThreshold` times in a row, Ready becomes false and the Pod is removed from Service backends. The container is not restarted (`:23-29`, `:412-422`). Readiness keeps running for the container's whole life (`:360-362`).
- **When a container restarts:** after liveness fails `failureThreshold` times, honoring the grace period (`:415-418`).
- [C] Point liveness at a cheap endpoint with a higher threshold than readiness (`:19-21`). Don't make liveness depend on the database, or a DB outage will restart every replica. That last point is design reasoning, not a doc guarantee.

## 4. Termination order; is 30 seconds enough?
- **Order:**
  1. The deletion records the grace period; the Pod shows Terminating (`concepts/workloads/pods/pod-lifecycle.md:581-589`).
  2. `preStop` runs first, inside the grace period. If it overruns, there is only a one-off 2-second extension (`:591-601`).
  3. SIGTERM (or the image's STOPSIGNAL) is sent next (`:572, 603-610`).
  4. When the grace period ends, SIGKILL (`:636-639`).
- **Endpoints:** at the same time, the control plane evaluates removing the Pod from EndpointSlices. Terminating endpoints get `ready: false` but can stay `serving` (`:612-631`). Removal from load balancers is asynchronous: [N] the docs give no bound on how long it takes.
- **Is 30 seconds enough?** No guarantee. 30 s is just the default (`:594`). Long requests need `terminationGracePeriodSeconds` ≥ preStop delay + longest request + margin, and the app must stop taking new work on SIGTERM.

## 5. CPU and memory resources
- **Requests:** a container may use more than its request (`concepts/configuration/manage-resources-containers.md:29-34`).
- **CPU limits:** enforced by throttling, a hard cap (`:43-46`).
- **Memory limits:** enforced by OOM kill, reactively (`:48-53`).
- **Limit without a request:** the request is copied from the limit (`:63-67`).
- **Effect on HPA:** if any container lacks a CPU request, utilization is undefined and HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:90-102`; requests guidance at `:258`).
- [C] Set CPU and memory requests on every container, including sidecars. Set a memory limit. Treat a CPU limit with care because throttling slows long requests. Tune values by measuring under load.

## 6. HPA behaviour
- **Basic formula:** `ceil(current × metric/target)`, skipped when within the 0.1 tolerance (`horizontal-pod-autoscale.md:131-147`).
- **Pods set aside:** terminating and failed Pods are ignored (`:153-158`). Pods missing metrics, and CPU-scaled Pods not yet ready, are set aside (`:160-178`). The readiness-delay default is 30 s and the CPU-initialization period is 5 minutes.
- **Conservative recompute:** missing metrics count as 100% on scale-down and 0% on scale-up (`:183-186`). Not-yet-ready Pods count as 0% (`:188-191`). If the result reverses direction or falls inside tolerance, nothing happens (`:193-197`).
- **Reported status:** shows the original utilization, not the adjusted one (`:199-202`).
- **Downscale stabilization:** default 300 s; the highest recommendation in the window wins (`:213-218`, `:480-484`). There is no window for scale-up (`:484`).
- **Why scaling differs from the raw ratio:** tolerance, set-aside Pods, the stabilization window, and slow startup (new Pods only add capacity after they become ready).
- [P] Metrics Server must be installed separately (`:113-118`).

## 7. Least-privilege networking
- [P] Enforcement needs a NetworkPolicy-capable plugin. Without one, policies "will have no effect" (`concepts/services-networking/network-policies.md:16, 47-49`).
- **Isolation:** Pods are non-isolated by default. Any policy that selects a Pod with Ingress or Egress in `policyTypes` isolates it in that direction (`:51-73`).
- **Additive:** policies combine as a union; order doesn't matter (`:75-77`).
- **Both ends:** a connection needs the source's egress **and** the destination's ingress to allow it (`:79-81`).
- **Plan:**
  1. Apply default-deny for ingress and egress (`:254-262`).
  2. Allow ingress from the ingress/load-balancer source.
  3. Allow egress to the database port, and allow the DB's ingress from the API.
  4. Allow egress to cluster DNS.
- **DNS caveat:** [N] the policy docs never mention DNS. Pods use the cluster nameserver under `ClusterFirst` (`concepts/services-networking/dns-pod-service.md:247-251, 269`), so egress to it must be allowed explicitly. Its exact labels and ports must be checked in the cluster.
- **Other caveats:** only TCP/UDP/SCTP are guaranteed; ICMP is undefined (`:266-279`). Policies apply eventually, so new Pods may start unprotected or with no connectivity (`:362-384`).

## 8. Are base64 Secrets protected?
No.
- Base64 is "obscured but not secret" (`concepts/configuration/secret.md:305-306`).
- By default, Secrets are stored unencrypted in etcd (`:35-37`).
- Anyone who can create Pods, or Deployments, in the namespace can read its Secrets (`:38-40`).
- The docs list the required steps: encryption at rest, least-privilege RBAC, restricting access per container, and external stores (`:42-48`).
- **Encryption at rest:**
  - [P] It needs `--encryption-provider-config` with a non-`identity` first provider (`tasks/administer-cluster/encrypt-data.md:60-73`).
  - The `identity` provider is plaintext (`:234-235`).
  - Existing data must be re-encrypted and checked (`:71-73`).
- **RBAC:** `list` and `watch` reveal Secret contents (`concepts/security/rbac-good-practices.md:93-98`). Workload-creation rights expose Secrets, PVs, and service-account permissions (`:100-108`). Enforce Baseline or Restricted Pod Security (`:110-115`). Privileged containers can read every Secret on their node (`secret.md:671-674`).
- **Git:** remove plaintext Secrets and rotate them. The docs don't cover Git tooling [N].

## 9. Reclaim policy and storage
- **Changing the class:** a StorageClass `reclaimPolicy` is copied onto PVs when they are dynamically created; the default is `Delete` (`concepts/storage/storage-classes.md:126-135`). [N] The docs don't say that existing PVs are re-read from a changed class. They say PVs "must be edited or patched after" creation (`concepts/storage/persistent-volumes.md:205-210`). So patch existing PVs one by one.
- **Retain:** after PVC deletion the PV becomes Released; the data stays and must be reclaimed manually (`:185-199`).
- **Delete:** removes the PV and the external storage asset (`:201-205`).
- **PVC deletion vs StatefulSet deletion/scaling:**
  - Deleting or scaling down a StatefulSet does *not* delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-53`).
  - `persistentVolumeClaimRetentionPolicy` (`whenDeleted` / `whenScaled`, default `Retain`) controls PVC deletion. The policy is behind a feature gate (`:389-413`).
  - Deleting a PVC is what triggers the PV's reclaim policy.
- [C] Use `Retain` for database volumes.

## 10. Prioritized rollout and validation checklist
1. Encrypt Secrets at rest, verify existing data, purge Secrets from Git and rotate them, tighten RBAC and Pod Security (Q8).
2. Set CPU and memory requests; confirm Metrics Server is running (Q5, Q6).
3. Add a startup probe sized to the measured worst-case startup, plus separate readiness and liveness probes (Q3).
4. Set `terminationGracePeriodSeconds` and the `preStop` delay from the measured longest request (Q4).
5. Use `maxSurge: 1`, `maxUnavailable: 0`, `minReadySeconds`, and `progressDeadlineSeconds`. Use a PDB of `maxUnavailable: 1` with `AlwaysAllow` (Q1).
6. Add zone and hostname topology spread (Q2).
7. Verify the CNI supports NetworkPolicy, then apply default-deny plus allow rules including DNS. Test both ends of each connection (Q7).
8. Set the StorageClass to `Retain` and patch existing PVs (Q9).
9. Validate with a drain test, a rollout under load, a simulated zone loss, and an HPA load test.

**Limits that still need application or cluster validation** (the docs don't establish them):
- That the 30-second (or tuned) grace period actually covers in-flight requests, and how long endpoint removal takes (Q4).
- That the CNI enforces policies and how quickly they apply (`network-policies.md:380-381`).
- That replacement capacity exists when a zone is lost, and whether the node autoscaler handles topology spread (`topology-spread-constraints.md:614-622`).
- How the database behaves during failover. The docs only cover storage objects.
- That the Eviction API is what platform tooling uses during maintenance (`disruptions.md:59-63, 107-109`).