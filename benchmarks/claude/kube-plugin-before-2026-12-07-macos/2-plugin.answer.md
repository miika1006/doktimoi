# Decision memo: production review of the API Deployment (Kubernetes v1.32 docs)

**Verdict:** Don't approve the design as proposed. Three parts conflict with what the docs say: `minAvailable: 5` combined with `maxUnavailable: 2`, the default-allow networking, and treating base64 Secrets in Git as protected. The termination window, HPA inputs and storage reclaim policy also need explicit settings. Each answer below is labelled **Guarantee** (the docs say it always happens), **Config** (a choice we make), **Prereq** (something the cluster must provide) or **Not established** (the docs don't settle it). All paths are under `docs/`.

## 1. Does the PDB keep five replicas available?

- **Node failure: no.** Hardware or VM loss is an *involuntary* disruption (`concepts/workloads/pods/disruptions.md:21-35`). A PDB can't prevent these, though they do count against the budget (`disruptions.md:130-131`). The docs say a budget "does not truly guarantee" the count (`tasks/run-application/configure-pdb.md:146-153`).
- **Node drain: yes, within limits (Guarantee).** `kubectl drain` goes through the Eviction API, which honours the PDB and retries rejected requests until a timeout (`disruptions.md:107-122`). With `minAvailable: 5`, evictions are allowed only while 5 or more healthy Pods remain (`configure-pdb.md:131-132`). With 6 replicas that means one Pod at a time.
  - If the HPA scales down to 5, the budget allows zero evictions and the drain never completes (`configure-pdb.md:155-159`).
  - Deleting Pods or the Deployment directly bypasses the PDB (`disruptions.md:62-65`).
- **Rolling update: no.** Deployments are not limited by PDBs during rolling updates (`disruptions.md:133-136`). `maxUnavailable: 2` means only 4 of the desired Pods are guaranteed available (`concepts/workloads/controllers/deployment.md:1189-1199`). That directly contradicts the five-replica intent.

**Recommendation (Config):**
- Rollout: `maxUnavailable: 0` with `maxSurge: 1` or `2`. Both values can't be 0 at once (`reference/kubernetes-api/workload-resources/deployment-v1.md:79-111`).
- Add `minReadySeconds` so a Pod counts as available only after it has stayed ready for a while (`deployment.md:1323-1328`).
- Add `progressDeadlineSeconds`. Kubernetes only *reports* a stalled rollout and takes no action itself (`deployment.md:916-965`).
- Change the PDB to `maxUnavailable: 1`. The docs recommend `maxUnavailable` because it follows the replica count (`configure-pdb.md:171-176`).
- Consider the `AlwaysAllow` unhealthy-pod eviction policy, so an unhealthy Pod doesn't block a drain (`disruptions.md:138-141`).

## 2. How should replicas spread across zones?

- **topologyKey:** the node label that defines a domain. Nodes with the same label value form one domain, and the scheduler balances Pods across domains (`concepts/scheduling-eviction/topology-spread-constraints.md:116-123`). Use the zone label.
- **maxSkew:** how unevenly Pods may be spread.
  - With `DoNotSchedule`, it is the maximum difference between any domain and the global minimum (`topology-spread-constraints.md:76-93`).
  - With `ScheduleAnyway`, it only raises the priority of placements that reduce skew.
- **DoNotSchedule vs ScheduleAnyway:** `DoNotSchedule` is the default and refuses to place a Pod that would break the constraint. `ScheduleAnyway` places it anyway (`topology-spread-constraints.md:124-126`). That preference is weighed together with other scoring factors (`topology-spread-constraints.md:335-354`).
- **Recommendation (Config):** `maxSkew: 1`, zone key, `DoNotSchedule`, plus `matchLabelKeys: [pod-template-hash]` so each rollout revision is balanced on its own (`topology-spread-constraints.md:150-160`). `minDomains` works only with `DoNotSchedule` (`topology-spread-constraints.md:107-115`).
- **When a zone is unavailable (Not established, partly):**
  - The docs don't guarantee the spread is kept when Pods are removed (`topology-spread-constraints.md:605-609`).
  - The scheduler learns about domains only from existing nodes, so a zone with zero nodes isn't counted (`topology-spread-constraints.md:611-623`).
  - *Inference:* with `DoNotSchedule`, replacement Pods may stay Pending instead of piling into the healthy zones. Test this behaviour in a zone-loss drill.

## 3. Which probes fit slow startup?

- **Startup probe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time. For example, 30 × 10s gives 300s. If the probe never succeeds, the container is killed and restarted according to its restart policy (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **When the other probes begin (Guarantee):** liveness and readiness probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:474-500`; `configure-liveness-readiness-startup-probes.md:1-41`).
- **When traffic stops:** when the readiness probe fails, the Pod's IP is removed from Service endpoints. The container is not restarted.
- **When a container restarts:** when the liveness or startup probe fails (`pod-lifecycle.md:474-500`).
- **Recommendation:** use a cheap readiness endpoint, and give liveness a higher `failureThreshold` so a Pod shows as not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:21-23`). Liveness should detect only unrecoverable states such as deadlock (`configure-liveness-readiness-startup-probes.md:37-41`).

## 4. Termination order, and whether 30 seconds is enough

The order is:

1. The Pod is marked Terminating and the grace period starts.
2. The `preStop` hook runs. The grace-period countdown *starts before* `preStop` runs, so the hook and shutdown share the same budget (`reference/kubernetes-api/workload-resources/pod-v1.md:1688-1713`).
3. If `preStop` is still running when the period ends, the kubelet grants one extra 2 seconds.
4. SIGTERM is sent to process 1 in each container, in arbitrary order (`pod-lifecycle.md:584-610`).
5. When the grace period expires, SIGKILL is sent to any remaining processes (`pod-lifecycle.md:559-582`).

At the same time, endpoints for the terminating Pod are marked `ready=false`, so load balancers stop sending it regular traffic. The `serving` condition can still show readiness while it drains (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:100-117`).

**30 seconds is not guaranteed to finish long requests.** It is just the default, and the docs say to raise it if `preStop` needs longer (`pod-lifecycle.md:594-602`). Evictions use the same setting (`disruptions.md:143-145`). Set `terminationGracePeriodSeconds` above (preStop delay + longest request + margin).

## 5. CPU and memory resources

- **CPU limits** are enforced by throttling and are a hard ceiling (`concepts/configuration/manage-resources-containers.md:27-67`). Long requests may slow down rather than fail.
- **Memory limits** are enforced reactively by OOM kills: the container may be killed once it exceeds the limit (same lines).
- **Missing requests:** if only a limit is set, the request defaults to the limit (same lines).
- **HPA impact:** HPA measures utilization as a percentage of the *request*. If any container lacks a CPU request, utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **Prereq:** HPA needs Metrics Server, which is installed separately (`horizontal-pod-autoscale.md:114-119`).

## 6. HPA behaviour

- **Raw ratio:** desired = ceil(current × currentMetric ÷ target). Changes within a 0.1 tolerance are skipped (`horizontal-pod-autoscale.md:129-151`).
- **Not-yet-ready Pods and missing metrics:** these Pods are set aside (`horizontal-pod-autoscale.md:153-165`). Then:
  - Missing metrics are assumed to be 100% of target when scaling down and 0% when scaling up.
  - Not-yet-ready Pods are assumed to be at 0% when scaling up.
  - If the recalculated ratio reverses direction or falls within tolerance, nothing happens.
  - The reported utilization is the original, unadjusted value (`horizontal-pod-autoscale.md:167-202`).
- **Why slow startup matters:** a Pod's readiness transition is treated as "first" within the CPU initialization period (default 5 minutes) and the initial readiness delay (default 30s) (`horizontal-pod-autoscale.md:167-178`). Slow startup therefore dampens scale-up.
- **Default stabilization:** scale-down uses a 300-second window. Scale-up has no window and can add up to 4 Pods or 100% every 15 seconds (`horizontal-pod-autoscale.md:455-486`).
- **Recommendation:** set HPA `minReplicas` ≥ 6 so the zone spread and the PDB stay meaningful.

## 7. Replacing default-allow networking

- **Prereq:** a CNI plugin that implements NetworkPolicy. Without one, policies have no effect (`concepts/services-networking/network-policies.md:45-49`; `concepts/security/multi-tenancy.md:230-234`).
- **Ingress and egress isolation:** each is set independently. A Pod becomes isolated in a direction once any policy selecting it lists that direction in `policyTypes` (`network-policies.md:51-73`).
- **Additive policies:** policies never conflict. What's allowed is the union of all applicable policies (`network-policies.md:75-77`).
- **Both ends of a connection:** the source's egress *and* the destination's ingress must both allow it (`network-policies.md:79-81`).
- **Plan:**
  1. Apply default-deny for all traffic (`network-policies.md:254-262`).
  2. Allow ingress to the API only from the ingress or caller Pods.
  3. Allow egress from the API to the database port, and ingress on the database side.
  4. Allow DNS. The docs recommend a rule letting Pods query the DNS server (`multi-tenancy.md:216-221`). The exact DNS selectors and ports are **not established** in these docs.

## 8. Is base64 enough protection for Secrets?

**No.** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and anyone who can create a Pod or a Deployment in the namespace can read every Secret there (`concepts/configuration/secret.md:35-53`). Base64 is an encoding, not encryption. Committing Secrets to Git exposes them to everyone who can read the repository (*inference*).

Required steps:
- **Encryption at rest (Prereq, cluster admin).** A KMS provider is preferred over a raw key held in the config (`tasks/administer-cluster/encrypt-data.md:1-32`, `347-367`).
- **Least-privilege RBAC** on Secrets, and limit Secret access to the containers that need it (`secret.md:45-49`).
- **Restrict who can create workloads.** Permission to create Pods implicitly grants access to the namespace's Secrets and service accounts (`concepts/security/rbac-good-practices.md:100-120`).

## 9. Storage reclaim policy

- **Changing the StorageClass doesn't touch existing PVs.** A dynamically provisioned PV takes the class's reclaim policy *when it is created*. The default is `Delete`, and existing PVs must be patched one by one (`concepts/storage/storage-classes.md:126-135`; `concepts/storage/persistent-volumes.md:201-210`). That changes only future PVs: this is inferred from the "when created" wording.
- **Retain:** after the PVC is deleted, the PV is "Released". The data stays, and cleanup is manual (`persistent-volumes.md:185-199`).
- **Delete:** removes both the PV and the backing storage asset (`persistent-volumes.md:201-210`).
- **StatefulSet deletion or scale-down is a different thing:** it doesn't delete the volumes by default (`concepts/workloads/controllers/statefulset.md:47-54`). `persistentVolumeClaimRetentionPolicy` defaults to `Retain` for both `whenDeleted` and `whenScaled` (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:130-145`).
- **Decision (Config):** use a `Retain` class for database data, and patch any existing database PVs.

## 10. Prioritized rollout and validation checklist

1. Encrypt Secrets at rest, remove plaintext Secrets from Git, and tighten RBAC, including who can create Pods (Q8).
2. Set `maxUnavailable: 0`, `maxSurge: 1`, `minReadySeconds`, `progressDeadlineSeconds`; PDB `maxUnavailable: 1`; HPA `minReplicas ≥ 6` (Q1, Q6).
3. Add startup, readiness and liveness probes sized to measured startup time (Q3).
4. Set `preStop`, a longer grace period, and drain on endpoint `serving` (Q4).
5. Set CPU and memory requests, decide whether CPU limits are wanted, and confirm Metrics Server is running (Q5).
6. Add zone spread with `DoNotSchedule` and `matchLabelKeys` (Q2).
7. Confirm the CNI enforces policies, then apply default-deny plus DNS, caller and database allows (Q7).
8. Use a `Retain` StorageClass and patch existing PVs (Q9).

**Limits these docs don't guarantee, so they need application or cluster testing:**
- **Longest request vs grace period:** whether the longest request finishes within the grace period. Measure p99/p100 request time and test SIGTERM handling.
- **Zone loss:** scheduling and capacity during a zone outage, and whether node autoscaling understands zone domains (`topology-spread-constraints.md:611-623`). Run a zone-failure drill.
- **CNI enforcement:** whether the CNI actually enforces the policies, and which DNS endpoints must be allowed.
- **Database behaviour:** how the database handles connection churn during rollouts and drains, and how long reconnects take. The docs don't cover this at all.
- **Involuntary outages:** a node failure during a drain can still drop availability below five (`configure-pdb.md:146-153`).