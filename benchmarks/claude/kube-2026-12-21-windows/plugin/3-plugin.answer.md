I've finished searching the docs and am writing the memo now. One search hint pointed at a 3,000-line metrics reference (`reference/instrumentation/metrics.md:412-3395`) that only held unrelated metric names, so I didn't read it.

# Decision memo: production API on Kubernetes v1.32

**Overall recommendation:** Do not approve the design as proposed. The PDB and rollout settings conflict, the Secrets and networking plans are unsafe, and the storage default can delete data. All paths below are relative to `docs/`. Labels: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs.

## 1. PDB `minAvailable: 5`
With six replicas, the PDB lets the Eviction API remove only one Pod at a time **[G]** (`concepts/workloads/pods/disruptions.md:99-105`, `:118-121`).

- **Node failure:** This is an involuntary disruption. PDBs cannot prevent it, although the lost Pods count against the budget **[G]** (`disruptions.md:26-34`, `:130-131`). Availability can fall below five.
- **Node drain:** `kubectl drain` uses the Eviction API and retries rejected evictions, so the PDB is honoured **[G]** (`disruptions.md:107-116`). A drain only respects the PDB if the tooling uses eviction rather than direct deletion **[P]**. The docs recommend `AlwaysAllow` for the unhealthy Pod eviction policy; without it, a drain waits for Pods to become healthy **[C]** (`disruptions.md:138-141`).
- **Rolling update:** Deployments are not limited by PDBs during rolling upgrades **[G]** (`disruptions.md:133-136`). With `maxUnavailable: 2`, only four Pods are guaranteed available. That is ~67% of desired Pods, matching the 70%-of-desired example (`concepts/workloads/controllers/deployment.md:1189-1199`).
- **Recommendation:** Set `maxUnavailable: 0` and `maxSurge: 1` (maxSurge cannot be 0 when maxUnavailable is 0, `deployment.md:1201-1211`). This keeps at least six available Pods during the rollout, but it needs spare capacity for a seventh Pod. Even so, a node failure during a rollout can still drop availability below five **[N]**.

## 2. Zone spreading
- **`topologyKey`** names a node label. Nodes with the same label value form one domain, and `topology.kubernetes.io/zone` makes each zone a domain (`reference/kubernetes-api/workload-resources/pod-v1.md:224-226`).
- **`maxSkew`** with `DoNotSchedule` is the maximum allowed difference between a domain's matching Pods and the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:82-92`).
- **`ScheduleAnyway`** only prefers less-loaded domains, weighed against other scoring (`topology-spread-constraints.md:93-94`, `:350-354`). It does not guarantee spreading.
- **Use:** `maxSkew: 1`, zone key, `DoNotSchedule`, plus `minDomains: 3` and `matchLabelKeys: [pod-template-hash]` so that each revision is spread on its own **[C]** (`:109-114`, `:134-162`).
- **Zone outage:** Constraints are not re-enforced when Pods are removed (`:607-611`). The scheduler only knows zones that currently have nodes (`:615-619`). An unsatisfiable `DoNotSchedule` constraint leaves Pods `Pending` (`:420-425`).
- **Trade-off:** Strict spreading during an outage may block replacement Pods. That trade-off, and how this cluster behaves, needs testing **[N]**.

## 3. Probes for slow startup
- **Startup probe:** Set `failureThreshold × periodSeconds` above the worst-case startup time. The docs' example (30 × 10 s) allows 300 s **[C]** (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-345`).
- **Probe order:** All other probes are disabled until the startup probe succeeds. A failed startup probe kills the container **[G]** (`concepts/workloads/pods/pod-lifecycle.md:492-497`).
- **When traffic stops:** When the readiness probe fails, the Pod's IP is removed from Service endpoints. Readiness is `Failure` before the initial delay **[G]** (`pod-lifecycle.md:486-490`).
- **When a container restarts:** When the liveness probe fails, the kubelet kills the container according to its restart policy **[G]** (`pod-lifecycle.md:480-484`).
- **Advice:** Keep liveness checks to the process's own health. A dependency like the database belongs in readiness, not liveness. This is an inference from those semantics and is not stated in the docs **[N]**.

## 4. Termination
Sequence (`pod-lifecycle.md:579-645`):
1. The Pod is marked terminating, and `preStop` runs. The grace clock already covers the hook; if the hook overruns, there is a one-off 2 s extension (`:591-600`).
2. SIGTERM goes to process 1 in each container (`:603-609`).
3. At the same time, the endpoint is marked terminating with `ready=false`, so load balancers stop sending it regular traffic. `serving` can still signal that it can drain connections (`:611-631`; `concepts/services-networking/endpoint-slices.md:104-106`).
4. When the grace period ends, SIGKILL goes to any process still running (`:636-639`).

Eviction honours `terminationGracePeriodSeconds` (`disruptions.md:143-145`). **Thirty seconds is a default, not a guarantee that requests will finish** **[N]**. The grace period must be longer than `preStop` plus the longest request plus drain time, measured on the application.

## 5. Resources
- **CPU limits** are enforced by throttling. It is a hard cap, and the container is not killed **[G]** (`concepts/configuration/manage-resources-containers.md:42-46`).
- **Memory limits** are enforced reactively by OOM kills under memory pressure **[G]** (`:48-53`).
- **Requests:** Containers may use more than they request (`:29-34`). If only a limit is set, it is copied as the request (`:63-66`).
- **HPA and requests:** HPA utilization is a percentage of the request. If any container lacks the request, CPU utilization is undefined and HPA takes no action for that metric **[G]** (`tasks/run-application/horizontal-pod-autoscale.md:89-103`).
- **Action:** Set CPU requests on every container. Throttling from a tight CPU limit may also lengthen slow startup **[N]**.

## 6. HPA behaviour
- **Formula:** `ceil(current × ratio)`, skipped within a 0.1 tolerance (`horizontal-pod-autoscale.md:131-148`).
- **Ignored Pods:** Pods being deleted are ignored, and failed Pods are discarded. Pods with missing metrics and not-yet-ready Pods (for CPU) are set aside (`:154-167`).
- **Conservative recompute:** Missing metrics are assumed to be 100% on scale-down and 0% on scale-up. Not-yet-ready Pods are assumed to be 0% on scale-up. If the result reverses direction or falls within tolerance, nothing happens (`:181-197`). Status reports the original average (`:199-202`).
- **Slow startup:** Readiness timing uses a 30 s initial-readiness delay and a 5 min CPU initialization period by default (`:169-180`). This app's startup may exceed that window **[N]**.
- **Defaults:** Scale-down has a 300 s stabilization window. Scale-up is immediate, adding at most 4 Pods or 100% per 15 s (`:461-486`).
- **Metrics source:** Resource metrics need the `metrics.k8s.io` API, usually from the separately installed Metrics Server **[P]** (`:113-118`).

## 7. Network least privilege
- **Isolation:** Ingress and egress isolation are separate. A Pod becomes isolated in a direction when any policy that selects it lists that `policyType`. Allowed traffic is the additive union of the rules, and replies are implicitly allowed **[G]** (`concepts/services-networking/network-policies.md:53-73`).
- **Both ends:** A connection needs both the source's egress and the destination's ingress to allow it (`:79-81`).
- **Plan:** Apply namespace default-deny for ingress and egress (`:236-242`, `:256-262`). Then allow ingress to the API only from the ingress/proxy Pods, and egress only to the database port **[C]**.
- **DNS:** The docs I retrieved do not describe a DNS egress rule **[N]**. By inference, a default-deny egress policy blocks DNS lookups unless they are explicitly allowed, so test name resolution.
- **CNI:** Policies have no effect without a network plugin that supports them **[P]** (`:47-49`, `:90-95`). There is no API signal for when a policy is enforced (`:380-381`). Effects on existing connections are implementation-defined (`:466-472`).

## 8. Secrets
**Base64 is not protection.** The docs call it "obscured but not secret" (`concepts/configuration/secret.md:305-306`). By default, Secrets are stored unencrypted in etcd, and anyone with API or etcd access can read them (`secret.md:35-41`). **Committing them to Git publishes them.**

- **Encryption at rest:** Required **[P]** (`secret.md:44`). Data written before encryption was enabled stays unencrypted until it is rewritten (`tasks/administer-cluster/encrypt-data.md:139-143`). The encryption config file holds keys and must be restricted (`:417-421`).
- **RBAC:** Permission to create Pods, or Deployments, implicitly grants read access to the namespace's Secrets and to any ServiceAccount's permissions. Namespace boundaries are weak (`concepts/security/rbac-good-practices.md:102-120`; `secret.md:37-40`).
- **Action:** Grant least-privilege RBAC, enforce Baseline or Restricted Pod Security, and use a separate namespace. External secret stores are an option (`secret.md:48`).

## 9. Storage reclaim
- **Defaults:** Dynamically provisioned PVs take their reclaim policy from the StorageClass, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`).
- **Delete:** Removes the PV and the backing storage asset (`concepts/storage/persistent-volumes.md:203-210`).
- **Retain:** After the PVC is deleted, the PV becomes "released" and must be reclaimed manually (`persistent-volumes.md:187-199`).
- **Changing the class:** The docs say a PV must otherwise be "edited or patched after it is created" (`:207-210`). This implies that changing the StorageClass does not retroactively change existing PVs. That is an inference; no retrieved passage states it outright **[N]**. Patch existing database PVs to `Retain`.
- **StatefulSets:** By default, deleting or scaling down a StatefulSet does not delete its volumes (`concepts/workloads/controllers/statefulset.md:52-54`). `persistentVolumeClaimRetentionPolicy` `whenDeleted`/`whenScaled: Delete` changes that (`:391-411`; `reference/kubernetes-api/workload-resources/stateful-set-v1.md:139-145`). The concept page says the `StatefulSetAutoDeletePVC` feature gate must be enabled **[P]**.
- **Pod replacement:** A Pod replaced after node failure keeps its existing PVC (`statefulset.md:417-421`).
- **PVC deletion is separate:** Deleting a PVC triggers the PV's reclaim policy. That is a different lifecycle from deleting or scaling the StatefulSet.

## 10. Prioritized rollout and validation checklist
1. Remove Secrets from Git and rotate the exposed credentials. Enable encryption at rest and rewrite existing Secrets. Restrict RBAC, including Pod-creation rights.
2. Patch the database PVs to `Retain` and set the StorageClass to `Retain`. Review the StatefulSet PVC retention policy and test restores.
3. Set CPU and memory requests on every container, size limits, and confirm the Metrics Server is installed.
4. Add startup, readiness, and liveness probes sized to the measured worst-case startup time.
5. Set rolling updates to `maxUnavailable: 0` and `maxSurge: 1`. Keep `minAvailable: 5` with `AlwaysAllow` for unhealthy Pod eviction, and confirm drain tooling uses eviction.
6. Add a `preStop` hook and a grace period longer than the measured drain time, then load-test termination.
7. Add zone spread constraints and rehearse a zone outage.
8. Confirm the CNI enforces NetworkPolicy, apply default-deny, and verify DNS, database, and ingress paths.
9. Test HPA scale-up and scale-down during slow starts.

**Limits that still need application or cluster validation:**
- The time needed to finish requests within the grace period (`pod-lifecycle.md:597-600`).
- NetworkPolicy enforcement and DNS behaviour on this CNI (`network-policies.md:47-49`).
- Behaviour during a zone outage, and whether autoscaler capacity is available for surge or replacement Pods (`topology-spread-constraints.md:607-623`).
- How the storage driver supports `Delete` and topology (`persistent-volumes.md:203-204`).
- HPA accuracy during startup (`horizontal-pod-autoscale.md:169-180`).
- Database consistency during failover. The docs don't cover this.