# Decision memo: production review of the six-replica API

**Scope.** This review uses only the supplied Kubernetes v1.32 docs. Paths are relative to `docs/`. Each point is labelled as one of four kinds: **Guarantee** (the docs say Kubernetes does this), **Config** (a setting the team chooses), **Prereq** (something that must already be true in the cluster) or **Not established** (the docs don't settle it).

**Verdict:** The design should not ship as proposed. Two problems are serious. The rolling-update setting conflicts with the PDB. Secrets stored base64-encoded in Git are effectively plaintext. The changes are listed below.

---

### 1. Does the PDB guarantee five available replicas?

**No, not in any of the three cases.**

- **Node failure.** This is an involuntary disruption (`concepts/workloads/pods/disruptions.md:26-34`). PDBs cannot prevent these; they only count against the budget (`disruptions.md:130-131`).
- **Node drain.** This is the one case the PDB covers, and only when the drain uses the Eviction API (`disruptions.md:99-109`). The `kubectl drain` docs say it falls back to a plain DELETE if the API server doesn't support eviction (`reference/kubectl/generated/kubectl_drain/_index.md:27`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:62-65`). With `minAvailable: 5` and six replicas, only one eviction is allowed at a time. By default, unhealthy Pods can block the drain; the docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy (`disruptions.md:138-141`; `tasks/run-application/configure-pdb.md:259-264`). Setting `minAvailable` equal to the replica count would block drains completely (`configure-pdb.md:157-161`).
- **Rolling update.** Deployments are not limited by PDBs during rolling upgrades. Availability during an update is set in the workload's own spec (`disruptions.md:133-136`). So `maxUnavailable: 2` permits 6 − 2 = 4 available replicas. The Deployment doesn't count terminating Pods as available (`concepts/workloads/controllers/deployment.md:327-332`).

**Recommendation (Config):** `maxUnavailable: 0, maxSurge: 1`. Both values can't be 0 at the same time (`deployment.md:1191-1194, 1203-1206`). This keeps six replicas available plus one surge Pod, which needs spare capacity. Keep the HPA's `minReplicas` at 6 or more, or `minAvailable: 5` will block every drain (that point is my inference).

### 2. Spreading replicas across zones

**Config:** use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`.

- **maxSkew.** With `DoNotSchedule`, maxSkew is the largest allowed difference between a zone's matching Pod count and the global minimum. With `ScheduleAnyway`, it only gives preference to zones that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:86-93`; `reference/kubernetes-api/workload-resources/pod-v1.md:222`).
- **topologyKey.** Nodes that don't carry the key are skipped, and Pods are never placed on them (`topology-spread-constraints.md:480-490`). The label selector must match the Pod template's labels (`:492-499`).
- **DoNotSchedule** is the default. A Pod that can't satisfy the constraint stays Pending (`topology-spread-constraints.md:292-295`; `pod-v1.md:230-233`).
- **ScheduleAnyway** always schedules the Pod. The spread preference is weighed together with other scoring, such as resource usage (`topology-spread-constraints.md:345-354`).
- **minDomains** works only with `DoNotSchedule`. When fewer eligible zones exist than minDomains, the global minimum is treated as 0 (`:95-115`).

**Not established:** The docs don't describe a zone outage end to end. With `DoNotSchedule`, replacement Pods may stay Pending rather than pile into the two surviving zones. The docs also don't establish that Pods are rebalanced after the zone recovers. Test both behaviours.

### 3. Probes for slow startup

**Config:** add a startupProbe on the same endpoint as the liveness probe. Set its `failureThreshold × periodSeconds` above the worst-case startup time, for example 30 × 10s. Leave the liveness defaults alone (`concepts/workloads/pods/pod-lifecycle.md:551-557`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:334-340`).

**Guarantees:**
- **Other probes begin** only after the startup probe succeeds; until then they are disabled. Their delays don't start counting until that point either (`pod-lifecycle.md:492-497`; `configure-liveness-readiness-startup-probes.md:398-402`).
- **A container restarts** when the startup or liveness probe fails `failureThreshold` times in a row (default 3). The restart honours `terminationGracePeriodSeconds` (`configure-liveness-readiness-startup-probes.md:413-420`).
- **Traffic stops** when the readiness probe fails. The Pod's IP is removed from Service endpoints, but the container is not restarted (`pod-lifecycle.md:486-491`; `configure-liveness-readiness-startup-probes.md:421-425`).

### 4. Termination order

**Guarantees:**
1. The Pod is marked Terminating.
2. The preStop hook runs. The grace-period clock is already running before preStop starts (`reference/kubernetes-api/workload-resources/pod-v1.md:1701`).
3. After preStop, SIGTERM is sent to PID 1 in each container (`pod-lifecycle.md:584-609`).
4. When the grace period expires, any remaining processes get SIGKILL. A preStop hook that is still running gets one extra 2 seconds (`pod-lifecycle.md:596-601, 636-645`).

**Endpoints:** in parallel with the shutdown above, the control plane evaluates removing the Pod from EndpointSlices. A terminating endpoint has `ready=false`, but `serving` can still show whether it is actually ready (`pod-lifecycle.md:611-632`; `concepts/services-networking/endpoint-slices.md:93-106`).

**Is 30 seconds enough?** No. 30 seconds is only the default (`pod-lifecycle.md:594`). If preStop needs longer, you must raise the grace period (`:599-601`). Raise `terminationGracePeriodSeconds` above the longest request time plus the preStop time. **Not established:** whether in-flight long requests actually finish. That depends on the app and the load balancer.

### 5. Resources

**Guarantees:**
- **CPU limits** are a hard ceiling, enforced by throttling. A container is never killed for using too much CPU (`concepts/configuration/manage-resources-containers.md:43-46, 252-258, 275-276`).
- **CPU requests** act as a weighting when the node's CPU is contended (`manage-resources-containers.md:256-258`).
- **Memory limits** are enforced by OOM kills, reactively, under memory pressure (`manage-resources-containers.md:48-53, 262-266`).
- **HPA and missing CPU requests:** if any container lacks a CPU request, the Pod's CPU utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102, 257-274`).

**Config:** set CPU requests on every container. Set memory requests and limits equal; a memory limit above the request can expose the whole node to OOM problems (`concepts/security/security-checklist.md:150-152`). Use CPU limits sparingly, because throttling can interfere with autoscaling (`security-checklist.md:142-148`).

### 6. HPA behaviour

**Guarantees:**
- Pods that are terminating or failed are ignored.
- Pods with missing metrics are set aside. If metrics are missing, the HPA assumes those Pods use 100% of the target on a scale-down and 0% on a scale-up.
- Not-yet-ready Pods are assumed to use 0% when the HPA is scaling up. "Not yet ready" is judged by the `--horizontal-pod-autoscaler-initial-readiness-delay` (30s) and `--horizontal-pod-autoscaler-cpu-initialization-period` (5 min) controller flags.
- If the adjusted ratio reverses the scaling direction or falls within tolerance, the HPA does nothing (`horizontal-pod-autoscale.md:150-202`).
- **Downscale stabilization** defaults to 300 seconds: the HPA uses the highest recommendation from that window (`:213-218, 461-486`; `reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v2.md:131`).

Scaling can therefore differ from the raw usage ratio. Slow startup makes this worse, because the not-yet-ready dampening holds back scale-ups while new Pods start (that point is my inference).

### 7. Least-privilege networking

**Guarantees:**
- By default, Pods are non-isolated: all ingress and egress is allowed. A Pod becomes isolated in a direction once any policy that selects it lists that direction in `policyTypes`. Policies are additive (their rules form a union), and reply traffic is allowed implicitly (`concepts/services-networking/network-policies.md:59-78`).
- A connection is allowed only if both the source's egress rules and the destination's ingress rules allow it (`network-policies.md:79-81`).
- An egress-only policy must state `policyTypes: [Egress]` explicitly (`reference/kubernetes-api/policy-resources/network-policy-v1.md:66-67`).
- Deny rules are guaranteed only for TCP, UDP and SCTP (`network-policies.md:275-279`).

**Prereq:** the cluster's CNI plugin must enforce NetworkPolicy. Without it, the policies have no effect (`network-policies.md:47-49`).

**Config:**
1. Default-deny ingress and egress in the namespace (`network-policies.md:256-262`).
2. Allow ingress only from the Service's clients.
3. Allow egress to the database port, and allow the database's ingress from the API.
4. Allow egress to DNS. `kube-dns` listens on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:162-170`).

**Not established:** the network-policy page found by this search doesn't spell out a DNS egress rule. The need for one is my inference from the default-deny egress behaviour.

### 8. Secrets

**base64 is not protection.** The docs call a base64 value "obscured but not secret" (`concepts/configuration/secret.md:306`). Secrets are stored unencrypted in etcd by default (`secret.md:35-40`).

**Config:**
- Turn on encryption at rest, then confirm that every existing Secret is actually encrypted (`tasks/administer-cluster/encrypt-data.md:12-17, 627-631`; `secret.md:44-48`).
- Grant namespace-scoped RBAC with no wildcards (`concepts/security/rbac-good-practices.md:23-45`). Remember that `list` and `watch` reveal Secret contents just like `get` (`rbac-good-practices.md:95-98`; `reference/access-authn-authz/authorization.md:93-97`).

**Why Pod-creation rights matter:** anyone who can create Pods, or workloads such as Deployments, in a namespace can mount any Secret there and act as any ServiceAccount there (`secret.md:37-40`; `rbac-good-practices.md:102-108`). Take Secrets out of Git, for example by using an external secret store (`secret.md:48`).

### 9. Storage reclaim policy

**Guarantees:**
- A dynamically provisioned PV takes its reclaim policy from the StorageClass. The default is `Delete` (`concepts/storage/storage-classes.md:128-132`).
- Changing the StorageClass afterwards doesn't fix existing PVs. The docs say each existing PV "must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). That changing the class leaves existing PVs untouched is my inference from this wording.
- **Retain:** after the PVC is deleted, the PV stays as Released and its data and storage asset remain until an admin cleans them up by hand (`persistent-volumes.md:187-199`).
- **Delete:** removes both the PV and the external storage asset (`:201-205`).
- **PVC deletion** triggers the reclaim policy (`:180-183`). Deletion is postponed while a Pod is still using the PVC (`:133-137`).
- **StatefulSet deletion or scale-down** doesn't delete volumes by default (`concepts/workloads/controllers/statefulset.md:53-55`). The `whenDeleted` and `whenScaled` retention fields both default to `Retain` (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:139, 143`).

The database's PVs should be set to Retain.

### 10. Prioritized rollout and validation checklist

1. Move Secrets out of Git, turn on encryption at rest and verify it, and tighten RBAC, including who can create Pods (§8).
2. Confirm the CNI enforces NetworkPolicy. Apply default-deny, then the allow rules for clients, the database and DNS. Test both directions (§7).
3. Set `maxUnavailable: 0, maxSurge: 1`, make sure there is capacity for the surge Pod, keep the HPA minimum at 6 or more, and set PDB `minAvailable: 5` with `AlwaysAllow` (§1).
4. Add zone spread constraints and check that nodes carry the zone label (§2).
5. Add the startup, readiness and liveness probes, and a preStop hook. Set the grace period above the longest request plus preStop time (§3–4).
6. Set CPU and memory requests, and memory limits; then check that the HPA reports utilization (§5–6).
7. Patch the existing database PVs to Retain and set up backups (§9).
8. Drill a node drain, a rolling update, a node kill, and a zone loss while the system is under load.

**Limits that still need application or cluster validation:**
- Whether long requests finish within the grace period (§4).
- Scheduling behaviour and capacity during a zone outage (§2).
- Whether the drain tooling actually uses the Eviction API (§1).
- Whether the CNI enforces policies, including protocols beyond TCP/UDP/SCTP (§7).
- How the HPA behaves when slow startup holds back scale-up (§6).
- The database's own durability guarantees, which these docs don't cover.