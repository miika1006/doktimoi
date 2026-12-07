# Decision memo: production review of the six-replica API Deployment (Kubernetes v1.32 docs)

**Verdict: approve only after changes.** As proposed, the design is not safe. The rollout setting works against the PDB, CPU-based autoscaling depends on CPU requests that the proposal never mentions, the network is open by default, Secrets stored in Git are only encoded, and the storage defaults to deletion. Each answer below is labeled **Guarantee** (the docs promise it), **Config** (a choice you make), **Prereq** (something that must already be in place) or **Not established** (the docs don't say). All paths are relative to `docs/`.

---

### 1. Does `minAvailable: 5` guarantee five available replicas?

No. Taking the three cases in turn:
- **Node failure.** This is an involuntary disruption. A PDB can't prevent it, though it does count against the budget (`concepts/workloads/pods/disruptions.md:92-131`). The docs say directly that a budget "does not truly guarantee" its number, and that a node failure can push availability below it (`tasks/run-application/configure-pdb.md:146-153`).
- **Node drain.** Here the PDB works as intended. Drain goes through the Eviction API, and evictions are allowed only while 5 or more healthy Pods remain (`configure-pdb.md:128-129`). Drain keeps retrying rejected evictions until it succeeds or times out (`disruptions.md:111-116`). Evicted Pods still get their termination grace period (`disruptions.md:141-145`). There is a catch with autoscaling: if HPA scales the Deployment down to 5, then `minAvailable` equals the replica count, which allows zero evictions, and drain never finishes (`configure-pdb.md:155-159`).
- **Rolling update.** The PDB doesn't apply. Deployments "are not limited by PDBs when doing rolling upgrades", although those Pods still count against the budget (`disruptions.md:133-136`). With `maxUnavailable: 2`, the rollout can take you down to 4 available Pods (`concepts/workloads/controllers/deployment.md:1189-1199`). Terminating Pods are also left out of `availableReplicas` (`deployment.md:327-332`).

**Recommendation (Config):**
- Rollout: `maxUnavailable: 0` and `maxSurge: 1`. Both can't be 0 at the same time (`deployment.md:1189-1211`).
- PDB: replace `minAvailable: 5` with `maxUnavailable: 1`. The docs recommend it because it adjusts automatically when the replica count changes (`configure-pdb.md:172-176`).
- Set `unhealthyPodEvictionPolicy: AlwaysAllow`, which the docs recommend (`disruptions.md:138-140`).

### 2. Spreading replicas across zones

Add a constraint with `topologyKey: topology.kubernetes.io/zone` and `maxSkew: 1`. With `DoNotSchedule`, `maxSkew` caps how far any zone can get ahead of the global minimum. With `ScheduleAnyway`, the scheduler only prefers zones that reduce the skew (`concepts/scheduling-eviction/topology-spread-constraints.md:76-93`). Under `DoNotSchedule` a Pod stays Pending if the constraint can't be met (`topology-spread-constraints.md:291-295`). Under `ScheduleAnyway` the Pod always schedules, and the spread preference is weighed together with other scoring factors (`topology-spread-constraints.md:350-354`). `DoNotSchedule` is the default, and the scheduler "won't make it *more* imbalanced" (`reference/kubernetes-api/workload-resources/pod-v1.md:227-233`).

**When a zone is unavailable (limits):**
- Spread is not maintained when Pods are removed.
- Zones are only known from nodes that exist, so a zone whose node pool is scaled to zero isn't considered at all (`topology-spread-constraints.md:605-623`).
- `minDomains` works only with `DoNotSchedule` (`topology-spread-constraints.md:107-108`).
- **Inference:** if a zone's nodes still exist but can't take Pods, `DoNotSchedule` could leave replacement Pods Pending. `ScheduleAnyway` keeps capacity but gives up even spread.

**Recommendation:** use zone `ScheduleAnyway` plus hostname `DoNotSchedule`, and add `matchLabelKeys: [pod-template-hash]` (`topology-spread-constraints.md:150-160`). Then test what happens when a zone is lost.

### 3. Probes for slow startup

- **startupProbe:** use the same check as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup time. For example, 30 × 10 gives 300 s (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **When the other probes begin:** all other probes stay disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:474-500`). Their `initialDelaySeconds` timers don't start until then either (`configure-liveness-readiness-startup-probes.md:398-402`).
- **When traffic stops:** a failing readiness probe removes the Pod from Service endpoints. Readiness reads as Failure before its initial delay.
- **When a container restarts:** a failed liveness probe, or a startup probe that never succeeds, kills the container under its restart policy (`pod-lifecycle.md:474-500`, `pod-lifecycle.md:544-557`).
- **Config:** readiness should check whether the database dependency is ready to serve. Liveness should be cheap and should not check the database. This split is **inference**; the docs don't prescribe it.

### 4. Termination order, and whether 30 seconds is enough

The sequence:
1. The Pod is marked Terminating.
2. `preStop` runs. The grace-period clock started *before* the hook, and the hook's time counts against the grace period (`pod-v1.md:1700-1702`). If the hook is still running at the deadline, the kubelet grants a one-off 2-second extension (`pod-lifecycle.md:584-610`).
3. SIGTERM (TERM) goes to PID 1 in each container, in no guaranteed order.
4. When the grace period expires, KILL is sent (`pod-lifecycle.md:559-582`).

**Endpoints:** at the same time, the control plane keeps the endpoint in EndpointSlices but marks it terminating, with `ready=false`, so it gets no regular traffic. Draining logic can look at the `serving` condition (`pod-lifecycle.md:612-634`, `concepts/services-networking/endpoint-slices.md:86-117`).

**Is 30 s guaranteed? No.** 30 s is only the default (`pod-lifecycle.md:594-595`). If `preStop` needs more time, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:600-603`). Size it as preStop time + longest request + margin. That figure has to be measured from the application.

### 5. Resources, throttling versus OOM, and HPA

- **Requests** can be exceeded when the node has spare capacity.
- **CPU limits** are enforced by throttling.
- **Memory limits** are enforced reactively by the kernel's out-of-memory (OOM) killer, under memory pressure (`concepts/configuration/manage-resources-containers.md:27-55`).
- If you set a limit but no request, the request is copied from the limit (`manage-resources-containers.md:62-66`).
- CPU limits can have "unintended effects on auto-scaling". Memory limits set above requests can expose the whole node to OOM (`concepts/security/security-checklist.md:142-152`).
- **HPA:** utilization is measured as a percentage of the *request*. If any container lacks a CPU request, utilization is undefined and HPA does nothing (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **Config:** set CPU and memory requests on every container, and set memory limit = request. Whether to set a CPU limit should be decided by load testing.

### 6. HPA behavior

- **Base formula:** `ceil(current × ratio)`. No action is taken within the ±0.1 tolerance (`horizontal-pod-autoscale.md:129-148`).
- **Pods ignored or set aside:** terminating Pods are ignored and failed Pods are discarded. Pods with missing metrics are set aside. For CPU, so are not-yet-ready Pods (`horizontal-pod-autoscale.md:150-165`).
- **How set-aside Pods are counted:** missing metrics are assumed to be 100% of target when scaling down and 0% when scaling up. Not-yet-ready Pods count as 0% on scale-up. If the adjusted ratio reverses direction or falls within tolerance, nothing happens (`horizontal-pod-autoscale.md:184-202`).
- **Readiness windows:** the initial readiness delay is 30 s and the CPU initialization period is 5 min (`horizontal-pod-autoscale.md:167-179`). Both matter for an app with slow startup.
- **Stabilization:** downscale stabilization defaults to 300 s. Scale-up has no window and is capped at 100% or 4 Pods per 15 s (`horizontal-pod-autoscale.md:455-486`).
- **Prereq:** the metrics API is usually served by Metrics Server, which is deployed separately (`horizontal-pod-autoscale.md:114-118`).
- **Why scaling differs from the raw ratio:** tolerance, set-aside Pods, stabilization windows, rate policies and min/max replicas all adjust it. The status also shows the *unadjusted* utilization.

### 7. Least-privilege networking

- **Default:** Pods are non-isolated in both directions.
- **Isolation:** a policy that selects a Pod and lists Ingress or Egress in `policyTypes` isolates it in that direction. From then on, only traffic the policy rules allow gets through, plus reply traffic. Ingress from the Pod's own node is always allowed.
- **Additive:** policies are additive (a union), so you can't write a deny rule that overrides an allow.
- **Both ends:** a connection is allowed only if the source's egress and the destination's ingress both allow it (`concepts/services-networking/network-policies.md:51-81`).
- **Plan:**
  1. Default-deny ingress and egress (`network-policies.md:214-263`).
  2. Allow ingress from the client or ingress Pods only.
  3. Allow egress to the database on its port.
  4. Allow egress for DNS. The docs recommend a DNS allow rule alongside default-deny (`concepts/security/multi-tenancy.md:208-222`). The exact DNS selectors and ports are **not established** in these docs.
  5. Allow the database's ingress from the API.
- An egress-only policy must declare `policyTypes: [Egress]` explicitly (`reference/kubernetes-api/policy-resources/network-policy-v1.md:53-67`).
- **Prereq:** the CNI plugin must enforce NetworkPolicy. Without it, the policies have no effect (`network-policies.md:45-49`, `multi-tenancy.md:231-234`). Only TCP, UDP and SCTP are guaranteed to be filtered (`network-policies.md:264-279`).

### 8. Secrets

Base64 is encoding, not protection. By default Secrets are stored unencrypted in etcd. Anyone with API or etcd access can read them, and anyone who can create a Pod, or indirectly a Deployment, in the namespace can read every Secret in it (`concepts/configuration/secret.md:35-53`).

Changes:
- **Encryption at rest:** without `--encryption-provider-config`, or with `identity` listed first, there is no encryption (`tasks/administer-cluster/encrypt-data.md:53-73`). Prefer KMS v2 (`tasks/administer-cluster/kms-provider.md:1-13`).
- **RBAC:** `get`, `list` and `watch` all reveal Secret contents (`concepts/security/rbac-good-practices.md:93-98`, `reference/access-authn-authz/authorization.md:79-97`).
- **Workload creation:** permission to create workloads implicitly grants access to the namespace's Secrets and service accounts. Treat it as sensitive, and enforce Baseline or Restricted Pod Security (`rbac-good-practices.md:100-120`).
- **Git:** remove plaintext and base64 Secrets from Git. Using an external store is recommended (`secret.md:44-49`).

### 9. Storage reclaim policy

- The StorageClass's `reclaimPolicy` is used when a PV is dynamically provisioned (`concepts/storage/storage-classes.md:34-37`). If unset, it defaults to `Delete`. Manually created PVs keep the policy they were given (`storage-classes.md:126-135`).
- To change an existing PV, you must edit or patch the PV itself (`concepts/storage/persistent-volumes.md:201-210`). **Inference:** changing the StorageClass therefore doesn't change PVs that already exist. The docs never state this outright.
- **Retain:** when the PVC is deleted, the PV becomes "Released" and the data stays until an administrator reclaims it.
- **Delete:** removes both the PV and the external storage asset (`persistent-volumes.md:185-210`).
- **PVC deletion is separate from StatefulSet deletion or scale-down.** Deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:47-64`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`) defaults to Retain and needs a feature gate (`statefulset.md:387-436`). Deleting the *PVC* can delete the volume, depending on the reclaim policy (`tutorials/stateful-application/cassandra.md:239-247`).
- **Config:** use `Retain` for database data, and patch any existing PVs.

### 10. Prioritized rollout and validation checklist

1. **Secrets:** enable encryption at rest (KMS v2), purge Secrets from Git, and tighten RBAC on Secrets and on Pod creation (Q8).
2. **Storage:** set database PVs and the StorageClass to `Retain`, and verify that the StatefulSet retention policy is Retain (Q9).
3. **Resources:** set CPU and memory requests on every container and memory limit = request, then confirm HPA reports utilization (Q5, Q6).
4. **Probes:** add a startup probe sized to the worst-case startup, plus readiness and liveness probes (Q3).
5. **Rollout and PDB:** `maxUnavailable: 0` / `maxSurge: 1`; PDB `maxUnavailable: 1` with `AlwaysAllow`; HPA `minReplicas` ≥ 6 if five replicas must survive a drain (Q1).
6. **Termination:** set the grace period to measured worst-case request time + preStop time; drain using `serving` (Q4).
7. **Spread:** zone and hostname spread constraints; run a zone-loss drill (Q2).
8. **Network:** confirm the CNI enforces policies, then apply default-deny with DNS, client and database allow rules, and test both ends of each connection (Q7).

**Limits these docs don't guarantee, to validate in the application or cluster:**
- (a) Whether the longest requests finish within the grace period (Q4).
- (b) Whether five replicas survive a node or zone failure. PDBs don't cover involuntary loss (Q1), and spread isn't maintained after Pods are removed (Q2).
- (c) Whether the CNI actually enforces NetworkPolicy, and how it treats ICMP and DNS (Q7).
- (d) How the HPA responds under real load, given throttling, startup windows and stabilization (Q5, Q6).
- (e) Whether the database itself tolerates replicas restarting and reconnecting. The docs don't address this.