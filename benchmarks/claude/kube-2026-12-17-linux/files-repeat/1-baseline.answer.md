# Decision memo: six-replica API Deployment, reviewed against the Kubernetes v1.32 docs

**Verdict: don't approve the design as written.** Four parts of it contradict the docs: a PDB of `minAvailable: 5` combined with `maxUnavailable: 2`; a 30-second grace period assumed to cover long requests; default-allow networking; and base64-only Secrets kept in Git. All paths below are relative to `docs/`.

## 1. PDB guarantees
- **Node failure (not guaranteed):** this is an involuntary disruption (`concepts/workloads/pods/disruptions.md:26-34`). A PDB can't prevent it, but the lost Pods still count against the budget (`:130-131`). The docs say plainly that a budget "does not truly guarantee" its minimum (`tasks/run-application/configure-pdb.md:150-156`).
- **Node drain (guaranteed only for Eviction API calls):** `kubectl drain` uses the Eviction API, which only allows evictions that leave 5 or more healthy (Ready) Pods (`configure-pdb.md:131-132`, `:236-240`; `disruptions.md:107-121`). Deleting Pods or Deployments directly skips the PDB (`disruptions.md:63-64`). With six replicas, only one Pod can be evicted at a time. If HPA scales the Deployment down to 5, `minAvailable: 5` allows zero evictions and the drain never finishes (`configure-pdb.md:157-160`).
- **Rolling update (not limited by the PDB):** Pods taken down by a rollout count against the budget, but the Deployment isn't held back by it (`disruptions.md:133-136`). With `maxUnavailable: 2`, only 4 of 6 replicas are guaranteed available (`concepts/workloads/controllers/deployment.md:1191-1199`).
- **Recommendation:** use `maxUnavailable: 0, maxSurge: 1` (allowed when surge is non-zero, `deployment.md:1194,1203-1206`). Set `minReadySeconds` so a Pod only counts as available after staying Ready for a while (`:1325-1328`), and set `progressDeadlineSeconds` (`:1314-1321`). For the PDB, prefer `maxUnavailable: 1` so it stays drainable after HPA scaling. Also set `unhealthyPodEvictionPolicy: AlwaysAllow`, which the docs recommend (`disruptions.md:138-141`; `configure-pdb.md:242-273`).

## 2. Zone spreading
Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`. Each distinct label value is one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-120`).
- **`DoNotSchedule`:** maxSkew is a hard cap on the difference from the global minimum (`:86-91`). It is the default, and an unsatisfiable Pod stays unscheduled (`:124-126`).
- **`ScheduleAnyway`:** the scheduler only prefers placements that reduce skew (`:92-93`).
- **A zone with no nodes** isn't known to the scheduler at all (`:614-619`). Setting `minDomains: 3` (only valid with `DoNotSchedule`) makes the global minimum 0 when fewer domains exist, so replacement Pods stay Pending instead of piling into the remaining zones (`:107-115`). That keeps the zone balance but costs capacity. `ScheduleAnyway` does the opposite.
- **Not guaranteed:** the docs say constraints may stop holding when Pods are removed, for example on scale-down (`:607-608`). Add a second, soft constraint per hostname.

## 3. Probes
- **startupProbe:** add one with `failureThreshold × periodSeconds` covering worst-case startup (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:314-347`). The liveness and readiness probes are disabled until it succeeds (`concepts/workloads/pods/pod-lifecycle.md:492-497`).
- **Container restarts** happen when startup or liveness fails; the kubelet kills the container and the restart policy applies (`pod-lifecycle.md:480-483,494-496`).
- **Traffic stops** when readiness fails: the Pod's IP is removed from the Service endpoints (`:485-490`). Readiness runs for the Pod's whole life and is independent of liveness (`probes.md:353-367,386-388`).
- **Configuration choice:** keep liveness cheap and don't make it depend on the database, so a database outage doesn't restart all six Pods. The docs don't state this rule; it follows from liveness causing restarts.

## 4. Termination
When the Pod is marked terminating, the grace-period clock starts and `preStop` runs (`pod-lifecycle.md:583-593`). If `preStop` is still running when the grace period ends, it gets a single 2-second extension (`:595-600`). TERM is sent after that, in arbitrary order across containers (`:603-609`).

At the same time, endpoints are marked terminating with `ready=false`. Load balancers stop sending new traffic, and `serving` can be used for draining (`:610-631`). When the grace period expires, remaining processes get SIGKILL (`:636-639`). The default is 30 seconds (`:592`).

**30 seconds is not guaranteed to finish long requests.** The time `preStop` takes comes out of the same budget, and the docs say to raise `terminationGracePeriodSeconds` if `preStop` needs longer (`:598-600`). Eviction honors the same setting (`disruptions.md:143-145`). Set it to the longest request time plus the drain delay.

## 5. Resources
- **CPU limits** are enforced by throttling; they are a hard ceiling (`concepts/configuration/manage-resources-containers.md:43-46`).
- **Memory limits** are enforced by OOM kills, and only reactively under memory pressure (`:48-53`).
- **A limit with no request** gets the limit copied in as the request (`:64-66`).
- **Missing CPU requests break HPA:** if any container lacks a CPU request, utilization is undefined and HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:90-101`). Set CPU requests on every container, including sidecars.

## 6. HPA behavior
- **Pods excluded from the calculation:** Pods being deleted are ignored, failed Pods are discarded, Pods with missing metrics are set aside, and not-yet-ready Pods are set aside for CPU (`horizontal-pod-autoscale.md:153-165`). The readiness timing uses a 30-second initial-readiness delay and a 5-minute CPU initialization period (`:167-178`).
- **Conservative recalculation:** missing metrics are assumed to be 100% on scale-down and 0% on scale-up; not-yet-ready Pods are assumed to be 0% (`:183-191`).
- **When nothing happens:** HPA doesn't scale if the result reverses direction or falls within the 0.1 tolerance (`:144-147,193-197`). The status still shows the raw average (`:199-202`).
- **Scale-down stabilization:** the controller takes the highest recommendation from the last 5 minutes (300 s) (`:212-218,478-482`). There is no stabilization window for scale-up (`:484`).
- **Spec ownership:** remove `spec.replicas` from the manifest (`:564-586`).
- **Interaction with slow startup:** slow startup means new Pods are dampened in the calculation for a long time, so scaling lags the raw ratio.

## 7. Networking
- **Prerequisite:** the network plugin (CNI) must enforce NetworkPolicy, or policies have no effect (`concepts/services-networking/network-policies.md:16,47-49`).
- **Isolation:** a Pod is isolated in a direction (ingress or egress) only once some policy selects it for that direction (`:59-73`). Policies are additive, so the result is the union of what they allow (`:75-77`).
- **Both ends must allow a connection:** the source's egress policy and the destination's ingress policy (`:79-81`).
- **Plan:** apply default-deny for ingress and egress (`:254-262`). Then allow ingress from the frontend or ingress controller to the API port, and egress from the API to the database port. Also allow DNS egress, which the docs recommend alongside default-deny (`concepts/security/multi-tenancy.md:217-220`). The database namespace needs a matching ingress allow.
- **Limits:** only TCP, UDP and SCTP behavior is guaranteed (`network-policies.md:265-279`). New policies are applied eventually, with no API signal for when, so Pods may start unprotected or without connectivity (`:362-385`).

## 8. Secrets
Base64 is not protection. The docs describe a base64 value as "obscured but not secret" (`concepts/configuration/secret.md:306`). Secrets are stored unencrypted in etcd by default (`:36-37`). Kubernetes encrypts Secrets in etcd only if encryption at rest is set up (`tasks/administer-cluster/encrypt-data.md:13-24`).

Required steps: encryption at rest, least-privilege RBAC, and limiting which containers get the Secret (`secret.md:41-47`). In RBAC, `list` and `watch` reveal Secret contents just as `get` does (`concepts/security/rbac-good-practices.md:93-98`).

**Pod-create permission matters:** anyone who can create Pods, or even Deployments, in the namespace can read every Secret there (`secret.md:37-39`). They also get the API access of any service account in that namespace (`rbac-good-practices.md:100-108`).

Remove plaintext Secrets from Git. Note that the docs here don't cover any particular Git encryption tool; they point to external secret store providers (`secret.md:47`).

## 9. Storage
- **Changing a StorageClass reclaim policy:** dynamically provisioned PVs get the class's reclaim policy when they are created, and it defaults to `Delete` (`concepts/storage/storage-classes.md:126-132`). For existing PVs, the docs say to edit or patch the PV itself (`concepts/storage/persistent-volumes.md:203-210`). **Not established:** the docs never say that changing the class rewrites existing PVs, so verify the setting on each PV.
- **Retain vs Delete:** with `Retain`, deleting the PVC leaves the PV "Released" with its data, and cleanup is manual (`persistent-volumes.md:185-198`). With `Delete`, deleting the PVC removes both the PV and the backing storage asset (`:201-205`).
- **StatefulSet deletion or scale-down** doesn't delete PVCs by default (`concepts/workloads/controllers/statefulset.md:52,243`). The optional `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`) can delete them, and it requires a feature gate (`:391-422`). Deleting a PVC is what triggers the PV reclaim policy.
- **Recommendation:** use `Retain` for database volumes.

## 10. Prioritized checklist
1. Encrypt Secrets at rest, move them out of Git, and audit RBAC for `get`/`list`/`watch` on Secrets and for Pod/workload creation (Q8).
2. Confirm the CNI enforces NetworkPolicy. Then apply default-deny with DNS, API and database allows, and test both directions (Q7).
3. Set requests on every container and a memory limit. Decide on CPU limits only after testing for throttling (Q5).
4. Add startup, readiness and liveness probes, and size the startup budget from measured startup times (Q3).
5. Set `maxSurge: 1`, `maxUnavailable: 0`, `minReadySeconds` and a progress deadline. Change the PDB to `maxUnavailable: 1` with `AlwaysAllow`. Run a test drain (Q1).
6. Add zone spread constraints with `minDomains`, and simulate losing a zone (Q2).
7. Set the grace period and `preStop` from the 99th-percentile request duration, and verify no requests fail during a rollout (Q4).
8. Remove `spec.replicas`, check the HPA's minimum replicas against the PDB, and load-test scaling (Q6).
9. Set the PV reclaim policy to `Retain` on each existing PV, and test restore (Q9).

**Limits these docs don't guarantee, which need application or cluster validation:**
- Actual startup and request durations, which must be measured to size the probe and grace-period budgets.
- How quickly the load balancer or kube-proxy stops sending to terminating endpoints.
- When the CNI actually applies NetworkPolicy, and how it handles non-TCP/UDP traffic.
- Whether the node autoscaler is aware of topology and can bring a zone back up.
- Whether the storage provider supports `Delete` or `Retain` and backups.
- How the database behaves when the API reconnects during failover.