# Decision memo: API Deployment production review (Kubernetes v1.32 docs)

**Verdict: do not approve as proposed.** Four parts of the design conflict with what the docs say. The rollout settings undercut the PDB. 30 s may be too short for long requests. Secrets stored as base64 in Git are not protected. The storage defaults to `Delete`. Each answer below is labelled **Guarantee** (documented behaviour), **Config** (a choice the team makes), **Prereq** (something that must already be in place) or **Not established** (the docs don't say). All paths are relative to `docs/`.

## 1. PDB `minAvailable: 5`
- **Node failure.** **Guarantee:** a PDB cannot prevent involuntary disruptions, though they count against the budget (`concepts/workloads/pods/disruptions.md:130-131`). Losing a node can drop the app below 5, and the PDB does nothing about it.
- **Node drain.** **Guarantee:** drains go through the Eviction API, and evictions that would break the budget are refused and retried (`disruptions.md:107-121`, `:195-197`). So a drain evicts at most one of the six Pods at a time. Only Pods with `Ready=True` count as healthy (`tasks/run-application/configure-pdb.md:238-240`). With the default `IfHealthyBudget`, drains can get stuck behind Pods that never become Ready (`configure-pdb.md:254-264`). The docs recommend `AlwaysAllow` (`disruptions.md:138-141`). Deleting Pods or Deployments directly skips the PDB entirely (`disruptions.md:62-65`).
- **Rolling update.** **Guarantee:** Deployments are not limited by PDBs during rolling updates. Pods taken down by the rollout still count against the budget (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability can fall to 4 of 6 (`concepts/workloads/controllers/deployment.md:1191-1199`). That breaks the intent of the PDB, and a drain happening at the same time would then be blocked.
- **Recommendation (Config):** use `maxUnavailable: 0` with `maxSurge: 1` (or 2). Both fields cannot be 0 together (`deployment.md:1194`, `:1203-1206`). Set `unhealthyPodEvictionPolicy: AlwaysAllow`. Also decide what minimum the PDB should enforce if HPA scales the Deployment, because the "intended" count comes from `.spec.replicas` (`disruptions.md:126-128`).

## 2. Zone spreading
- **`topologyKey`** names a node label. Nodes that share the label's value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-122`). For zones, use the zone label.
- **`maxSkew`** is the largest allowed difference between a domain's count of matching Pods and the global minimum (`:82-91`).
- **`whenUnsatisfiable`:** `DoNotSchedule` is the default and refuses placements that would exceed the skew. `ScheduleAnyway` still places the Pod but prefers nodes that reduce skew (`:124-126`, `:92-93`).
- **Recommendation (Config):** `maxSkew: 1`, the zone label as `topologyKey`, and `matchLabelKeys: [pod-template-hash]` so each Deployment revision is spread on its own (`:134-160`).
- **If a zone is unavailable (Not established).** The docs don't walk through this case, so the following is inference. Under `DoNotSchedule`, replacement Pods may stay Pending because putting them in the surviving zones would break the skew. `ScheduleAnyway` keeps capacity up at the cost of balance.
- **Documented limits:** spread is not kept when Pods are removed, and no automatic rebalancing happens (`:607-611`). A zone with no nodes is invisible to the scheduler (`:614-623`).
- **Action:** test a zone loss before choosing. If keeping capacity matters more than balance, consider `ScheduleAnyway`.

## 3. Probes for slow startup
- **Startup probe (Config):** point it at the liveness endpoint, with `failureThreshold × periodSeconds` covering the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-318`). For example, 30 × 10 s gives 300 s (`:342-343`).
- **When the other probes begin (Guarantee):** liveness and readiness are disabled until the startup probe succeeds once (`concepts/workloads/pods/pod-lifecycle.md:492-497`). If the startup probe never succeeds, the container is killed and falls under `restartPolicy` (`probes.md:346-347`).
- **When traffic stops (Guarantee):** when readiness fails, the Pod's IP is removed from Service endpoints. The container is not restarted (`pod-lifecycle.md:485-490`, `probes.md:351-358`).
- **When a container restarts (Guarantee):** when liveness fails, the kubelet kills the container (`pod-lifecycle.md:479-483`).
- **Recommendation (Config):** keep liveness on the app's own health. A readiness check of dependencies such as the database is allowed (`pod-lifecycle.md:524-528`), but it is a trade-off: if the database fails, every replica could go unready at once.

## 4. Termination
- **Order (Guarantee):**
  1. The Pod is marked Terminating and the grace-period clock starts.
  2. `preStop` runs inside that same period. If it overruns, the only extension is a one-off 2 s (`pod-lifecycle.md:584-601`).
  3. SIGTERM (or the image's STOPSIGNAL) is sent, with no guaranteed order across containers (`:572`, `:603-610`).
  4. When the period expires, remaining processes get SIGKILL (`:573-575`, `:636-639`).
- **Endpoints (Guarantee):** while this happens, terminating endpoints stay in EndpointSlices with `ready=false`, plus a `serving` condition for draining (`:612-632`). Eviction honours `terminationGracePeriodSeconds` (`disruptions.md:143-145`).
- **Is 30 s enough? Not established.** 30 s is only the default (`pod-lifecycle.md:594`). If `preStop` plus request draining takes longer, you must raise the grace period (`:598-601`). Measure the longest requests (p99 and maximum) and set the grace period above that.

## 5. Resources
- **CPU and memory limits (Guarantee):** a CPU limit is enforced by throttling and is a hard cap. A memory limit is enforced reactively by OOM kills under memory pressure (`concepts/configuration/manage-resources-containers.md:43-53`).
- **Limit without a request:** if you set a limit but no request, the limit is copied into the request (`:63-67`).
- **Effect on HPA (Guarantee):** HPA computes utilization as a percentage of the request. If any container lacks a CPU request, utilization is undefined and HPA takes no action on that metric (`tasks/run-application/horizontal-pod-autoscale.md:90-101`).
- **Action:** set CPU and memory requests on every container, sidecars included. Set a memory limit. Only set a CPU limit once you have measured throttling on slow startup and long requests.

## 6. HPA behaviour
- **Pods HPA sets aside (Guarantee):**
  - Pods that are being deleted or have failed are dropped.
  - Pods with missing metrics, and not-yet-ready Pods when scaling on CPU, are set aside (`horizontal-pod-autoscale.md:153-165`).
  - Readiness windows: 30 s initial-readiness delay and a 5-minute CPU initialization period (`:167-178`).
- **Conservative recompute (Guarantee):** missing Pods are assumed to use 100% of target on scale-down and 0% on scale-up. Not-yet-ready Pods are treated as 0% on scale-up. If the recompute flips the direction or lands within tolerance, nothing happens (`:183-197`).
- **Why results differ from the raw ratio:** the 0.1 tolerance (`:145-147`), the recompute above, and the highest-of-multiple-metrics rule (`:204-211`) all change the outcome.
- **Downscale (Guarantee):** a 5-minute stabilization window applies, using the highest recommendation seen in that window (`:213-218`).
- **Status field:** the reported status shows the original, unadjusted utilization (`:199-202`).
- **Prereq:** Metrics Server or another metrics API must be running (`:113-118`).

## 7. Network least privilege
- **Default (Guarantee):** Pods accept all ingress and egress until a policy selects them for that direction (`concepts/services-networking/network-policies.md:59-73`).
- **Additive:** policies are unions and never conflict (`:75-77`).
- **Both ends:** a connection needs the source's egress and the destination's ingress to allow it (`:79-81`).
- **Exceptions:** traffic to and from the Pod's own node is always allowed (`:35-36`). Only TCP, UDP and SCTP are guaranteed to be filtered (`:275-279`).
- **Prereq:** the CNI plugin must support NetworkPolicy. Without it, policies have no effect (`:47-49`).
- **Plan (Config):**
  1. Default-deny ingress and egress (`:254-262`).
  2. Allow ingress from the client or ingress tier to the API port.
  3. Allow API egress to the database port, plus a matching ingress rule on the database side.
  4. Allow DNS egress.
- **DNS (Not established):** the pages I searched have no DNS-specific rule. Default-deny egress would logically block DNS, so test resolution explicitly.

## 8. Secrets
- **base64 is not protection.** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read or change them (`concepts/configuration/secret.md:35-37`, `tasks/administer-cluster/encrypt-data.md:55-56`). Keeping base64 manifests in Git exposes them the same way. The docs don't discuss Git, so this is inference.
- **Create-Pod permission matters (Guarantee):** anyone who can create Pods, or indirectly create Deployments, in a namespace can read every Secret in it (`secret.md:38-40`).
- **Required steps:**
  - Enable encryption at rest (`secret.md:44`). The `identity` provider gives no confidentiality (`encrypt-data.md:61-66`). Turning encryption on does not prove older Secrets were migrated (`:68-73`).
  - Least-privilege RBAC, limiting Secrets to the containers that need them, and an external secret store (`secret.md:45-48`).
- **Scope:** this covers API data only. Volume encryption needs a storage integration or the application itself (`encrypt-data.md:21-32`).

## 9. Storage reclaim policy
- **Existing PVs:** dynamically provisioned PVs take the class's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`). PVs that already exist must be edited or patched one by one (`concepts/storage/persistent-volumes.md:206-210`). Changing the class itself is documented only for new PVs.
- **`Retain` vs `Delete` (Guarantee):** with `Retain`, the PV stays after its PVC is deleted, as "released". An admin reclaims it by hand, and deleting the PV leaves the underlying storage asset in place (`:185-199`). With `Delete`, both the PV and the storage asset are removed (`:203-205`).
- **StatefulSet vs PVC deletion (Guarantee):** deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). `persistentVolumeClaimRetentionPolicy` has `whenDeleted` and `whenScaled` settings, both defaulting to `Retain`. They only act on deletion or scale-down, not on node-failure replacement (`:406-423`). Once a PVC is deleted, the PV's reclaim policy decides what happens to the data (`:441-443`).
- **Recommendation:** use `Retain` for the database data. Backups are not covered by these docs.

## 10. Prioritized rollout and validation checklist
1. Encrypt Secrets at rest and verify that existing Secrets were rewritten. Rotate any credentials already in Git. Tighten RBAC on Secrets, Pod creation and Deployment creation. (§8)
2. Patch existing database PVs to `Retain` and set `Retain` on the StorageClass. Review the StatefulSet retention policy. (§9)
3. Set requests on every container and a memory limit. Confirm HPA reports utilization. (§5, §6)
4. Add a startup probe sized to the measured worst-case startup, plus separate readiness and liveness probes. (§3)
5. Use `maxUnavailable: 0` and `maxSurge: 1`. Add `unhealthyPodEvictionPolicy: AlwaysAllow` to the PDB. (§1)
6. Set a `preStop` hook and a grace period longer than measured drain time, and keep Service routing on readiness. (§4)
7. Add zone spread with `maxSkew: 1`. Choose `DoNotSchedule` or `ScheduleAnyway` after a zone-loss drill. (§2)
8. Confirm the CNI enforces NetworkPolicy, then roll out default-deny plus allow rules (client, database both ends, DNS). (§7)
9. Test a drain, a rolling update under load, and a node kill. Watch available replicas and HPA events.

**Limits these docs don't settle, which need application or cluster testing:**
- Whether 30 s, or any grace period, finishes real long requests (`pod-lifecycle.md:598-601`).
- Actual startup time, and therefore the startup-probe budget (`probes.md:317-318`).
- How scheduling behaves when a zone goes down (`topology-spread-constraints.md:607-623`).
- Whether the CNI enforces NetworkPolicy and handles non-TCP/UDP/SCTP traffic (`network-policies.md:47-49`, `:275-279`).
- The rate of voluntary disruptions from the provider or node autoscaler (`disruptions.md:81-89`).
- Database failover and backup behaviour: nothing in the searched corpus establishes these.