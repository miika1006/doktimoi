I've finished reading the docs and checking line ranges; the memo follows.

# Decision memo: production API design, Kubernetes v1.32

**Decision: do not approve as proposed.** The rollout setting permits fewer than five available Pods, the PDB does not cover node failure, 30 seconds may cut off long requests, and the network and Secret choices are unsafe. Approve after the priority 1–3 changes in section 10.

Paths are relative to `docs/`. **[G]** = documented behaviour, **[C]** = configuration choice, **[P]** = prerequisite, **[N]** = not established by the docs. Recommended values are my judgment unless cited.

## 1. PDB and rollout

No, `minAvailable: 5` is not a general guarantee.

- **Node failure: no.** [G] PDBs cannot prevent involuntary disruptions, though these count against the budget (`concepts/workloads/pods/disruptions.md:130-131`). A budget protects only against voluntary evictions (`tasks/run-application/configure-pdb.md:148-155`).
- **Node drain: conditionally.** [G] Evictions are allowed only if five healthy Pods remain (`tasks/run-application/configure-pdb.md:131-132`), so six healthy replicas permit one at a time. [P] The tool must use the Eviction API; direct deletion bypasses PDBs (`concepts/workloads/pods/disruptions.md:62-65,107-116`).
- **Rolling update: no.** [G] Deployments are not limited by PDBs during rollouts (`concepts/workloads/pods/disruptions.md:133-136`). `maxUnavailable: 2` therefore permits four available Pods.

**Recommendation [C]:** `maxUnavailable: 0`, `maxSurge: 1`; this combination is valid (`concepts/workloads/controllers/deployment.md:1191-1206`). Add `minReadySeconds`, which defaults to 0 (`concepts/workloads/controllers/deployment.md:1325-1327`). [P] Reserve spare capacity: terminating Pods can push usage beyond `replicas + maxSurge` (`concepts/workloads/controllers/deployment.md:327-332`).

Keep HPA `minReplicas` at 6 or more; at five replicas, this PDB blocks every drain. Consider PDB `maxUnavailable: 1`, since that form tracks replica changes (`tasks/run-application/configure-pdb.md:157-161,174-176`).

## 2. Zone spreading

[C] Target 2/2/2 using `topologyKey: topology.kubernetes.io/zone` and `maxSkew: 1`, with a softer hostname constraint.

- **`topologyKey`** [G] names the node label whose values define domains. [P] Nodes lacking it are bypassed (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122,480-490`).
- **`maxSkew`** [G], under `DoNotSchedule`, is the maximum difference between the target domain's matching Pods and the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:82-93`).
- **`DoNotSchedule`** leaves violating Pods pending. **`ScheduleAnyway`** still schedules them, preferring lower skew (`concepts/scheduling-eviction/topology-spread-constraints.md:124-126,292-295`).

**Zone loss:** 2/2/2 leaves four Pods, below five, until replacements become ready. By default, the node controller waits five minutes before the first eviction request for an unreachable node (`concepts/architecture/nodes.md:221-225`).

Replacement under `DoNotSchedule` depends on how the failed zone is counted. These outcomes are inferred from the documented rules:

- Failed nodes still registered, default `nodeTaintsPolicy: Ignore`: the zone can count as a domain with zero Pods, leaving replacements pending.
- `nodeTaintsPolicy: Honor`: untolerated tainted nodes are excluded, so 3/3 is possible.
- `minDomains: 3` with only two eligible zones: the minimum becomes zero, again blocking replacements.

(`concepts/scheduling-eviction/topology-spread-constraints.md:107-115,179-185`)

Choose `ScheduleAnyway` if recovery matters more than strict balance; otherwise use `DoNotSchedule` with `Honor` and no `minDomains: 3`. [G] Balance is not maintained after Pods are removed (`concepts/scheduling-eviction/topology-spread-constraints.md:607-611`). To survive a zone loss with five Pods still available, run at least nine, spread 3/3/3.

## 3. Probes

[C] Use all three:

- **Startup:** [G] liveness and readiness are disabled until it succeeds. Set `failureThreshold × periodSeconds` above worst-case startup; exhausting it kills the container, subject to `restartPolicy` (`concepts/workloads/pods/pod-lifecycle.md:492-497`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **Readiness:** [G] failure removes the Pod from Service endpoints, but the container keeps running (`concepts/workloads/pods/pod-lifecycle.md:485-490`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:419-422`).
- **Liveness:** [G] reaching `failureThreshold` triggers a restart (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:412-418`).

Keep database checks out of liveness. The docs suggest readiness may check required back ends (`concepts/workloads/pods/pod-lifecycle.md:524-528`), but a shared database outage could then make every replica unready.

## 4. Termination

1. [G] Deletion records a deadline, and the grace-period clock starts **before** `preStop` (`reference/kubernetes-api/workload-resources/pod-v1.md:1008`).
2. `preStop` runs, then SIGTERM is sent. A hook still running at expiry gets a one-off two-second extension (`concepts/workloads/pods/pod-lifecycle.md:591-610`).
3. Concurrently, the control plane updates endpoints. Terminating endpoints may remain in EndpointSlices with `ready: false`; `serving` shows actual readiness (`concepts/workloads/pods/pod-lifecycle.md:612-632`). Exception: `publishNotReadyAddresses: true` keeps `ready` true (`concepts/services-networking/endpoint-slices.md:93-98`).
4. At expiry, remaining processes receive SIGKILL (`concepts/workloads/pods/pod-lifecycle.md:636-639`).

**Thirty seconds is not guaranteed to finish requests.** [C] Set the period above `preStop` time + longest supported request + margin. [P] The application must handle SIGTERM by refusing new work and draining. [N] Endpoint propagation time and client or load-balancer behaviour are not bounded here.

## 5. Resources

- **CPU request:** used in scheduling, and typically a weight under contention. **CPU limit:** a hard ceiling enforced by throttling (`concepts/configuration/manage-resources-containers.md:43-46,252-257`). Excess CPU use does not terminate containers (`concepts/configuration/manage-resources-containers.md:275-276`).
- **Memory limit:** enforced reactively by OOM kills, so an overage may not be killed immediately (`concepts/configuration/manage-resources-containers.md:48-53`).
- **HPA:** [G] utilization is a percentage of the request. If any container in the Pod lacks a CPU request, utilization is undefined and HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-102`). Exception: a CPU limit without a request is copied as the request, absent an admission default (`concepts/configuration/manage-resources-containers.md:63-67`).

[C] Set CPU requests on every container, including sidecars. Load-test before adding CPU limits, because throttling may lengthen startup and requests.

## 6. HPA behaviour

[P] A resource metrics API is required, usually from the separately launched Metrics Server (`tasks/run-application/horizontal-pod-autoscale.md:113-118`).

- **Missing metrics:** [G] assumed to be 100% of target for scale-down and 0% for scale-up.
- **Not-yet-ready Pods:** set aside for CPU, then assumed to use 0% when scaling up.

(`tasks/run-application/horizontal-pod-autoscale.md:160-191`)

**Downscale stabilization:** defaults to 300 seconds, using the highest recommendation in the window (`tasks/run-application/horizontal-pod-autoscale.md:213-218,448-450`).

Results differ from the raw ratio because of rounding up, the 0.1 default tolerance, these adjustments, stabilization and rate policies. Scaling is skipped if the recalculated ratio reverses direction (`tasks/run-application/horizontal-pod-autoscale.md:135-147,193-202,461-486`). Reported utilization is the *original* value, so status can look inconsistent.

Remove `spec.replicas` from the manifest using the documented migration procedure; careless removal can drop the Deployment to one Pod (`tasks/run-application/horizontal-pod-autoscale.md:564-589`).

## 7. Network policy

[G] Pods are non-isolated by default. Ingress and egress isolation are independent, and allow rules combine as a union. A Pod-to-Pod connection needs permission from source egress **and** destination ingress (`concepts/services-networking/network-policies.md:53-81`).

[C] Apply default-deny for both directions (`concepts/services-networking/network-policies.md:254-262`), then allow:

- approved callers → API port;
- API → database port, plus matching database ingress if it runs in Pods;
- API → cluster DNS on UDP and TCP 53. Default-deny egress otherwise blocks it. Verify the labels and ports locally; the docs show `k8s-app: kube-dns` and 53/UDP,TCP (`tasks/administer-cluster/dns-debugging-resolution.md:127-129,165-170`).

Remove broad allow policies, since additive rules cannot override them. [P] Without a supporting network plugin, policies have **no effect** (`concepts/services-networking/network-policies.md:47-49`). [N] Effects on existing connections are implementation-defined (`concepts/services-networking/network-policies.md:466-472`).

## 8. Secrets

**No.** The docs call a base64 value "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Remove Secrets from Git and rotate every committed credential, treating them as exposed.

- **Encryption at rest:** [G] etcd storage is unencrypted by default (`concepts/configuration/secret.md:36-40`). [C] Prefer KMS: local keys do not protect against host compromise (`tasks/administer-cluster/encrypt-data.md:317-335`). Existing Secrets must be rewritten to become encrypted (`tasks/administer-cluster/encrypt-data.md:592-607`). This does not protect Git or authorized API reads.
- **RBAC:** use namespace-scoped, minimal grants without wildcards. `list` and `watch` also reveal contents (`concepts/security/rbac-good-practices.md:27-36,95-98`).
- **Pod creation:** [G] this implicitly grants access to the namespace's mountable Secrets and any of its ServiceAccounts' API permissions (`concepts/security/rbac-good-practices.md:102-108`). Restrict Deployment creation too.

## 9. Storage

Dynamically provisioned PVs inherit the class's policy, defaulting to `Delete`; afterwards the PV itself must be edited or patched (`concepts/storage/persistent-volumes.md:203-210`). **Changing a StorageClass therefore should not be expected to alter existing PVs.** [N] The reviewed pages do not say whether the field can be edited in place.

| Policy | After PVC deletion |
|---|---|
| `Retain` | PV is "released"; data remains, reclamation is manual |
| `Delete` | PV and backing asset are removed, where the plugin supports it |

(`concepts/storage/persistent-volumes.md:185-206`)

PVC deletion triggers reclamation, postponed while a Pod uses the claim (`concepts/storage/persistent-volumes.md:133-136`). StatefulSet deletion or scale-down retains PVCs by default. `whenDeleted` or `whenScaled: Delete` changes that, and the PV's policy then applies (`concepts/workloads/controllers/statefulset.md:391-423,438-445`).

[C] Use `Retain` for the database, and `WaitForFirstConsumer` for zone-constrained storage (`concepts/storage/storage-classes.md:177-185`). `Retain` is not a backup.

## 10. Prioritized rollout and validation

1. **Protect data and credentials:** rotate secrets, enable encryption, rewrite and verify in etcd, and tighten RBAC. Patch existing PVs to `Retain` and test a restore.
2. **Fix availability:** set 0/1 rollout, PDB, HPA minimum and zone spread. Confirm labels and surge capacity.
3. **Fix lifecycle:** measure startup and request durations, then set probes, drain handling and grace period.
4. **Fix scaling:** set requests, confirm metrics, then load-test scale-up and scale-down.
5. **Segment the network:** confirm plugin enforcement, stage allow rules before default-deny, and test permitted *and* denied paths.
6. **Rehearse under load:** rollout, node drain, abrupt node loss and zone loss. Gate production on error rate and recovery time.

**Still requiring validation:**

- whether requests drain within the chosen grace period;
- whether surviving zones have capacity, and how long recovery takes;
- whether the network plugin enforces policies correctly;
- whether the database tolerates HPA-driven connection growth and fails over safely;
- whether the storage driver supports the required reclaim and topology behaviour, and backups restore.