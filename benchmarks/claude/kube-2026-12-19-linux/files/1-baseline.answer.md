# Decision memo: production readiness review of the six-replica API Deployment

**Verdict:** Do not approve as proposed. Four parts conflict with the docs: the PDB plus rollout settings, the 30-second grace period, plaintext-equivalent Secrets in Git, and default-allow networking. The storage reclaim default (`Delete`) also needs an explicit decision. All paths are under `docs/`. Labels used below: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by these docs.

## 1. Does the PDB keep five replicas available?

No, not in all three cases.

- **Node failure:** A node failure is an involuntary disruption. A PDB cannot prevent it, but the lost Pods count against the budget **[G]** (`concepts/workloads/pods/disruptions.md:26-34, 130-131`). The docs say plainly that a budget "does not truly guarantee" the number of Pods that stay up (`tasks/run-application/configure-pdb.md:148-155`). A node with two replicas, or a whole zone, takes you to 4.
- **Node drain:** `kubectl drain` uses the Eviction API, which respects the PDB. It retries rejected evictions until a timeout **[G]** (`disruptions.md:107-121`). With 6 replicas and `minAvailable: 5`, only one healthy Pod can be evicted at a time (`configure-pdb.md:131-132`). Because startup is slow, each drain step waits for the replacement to become healthy (`disruptions.md:195-197`). If HPA scales down to 5, the budget allows zero evictions and drains never complete (`configure-pdb.md:157-160`).
- **Rolling update:** Rollout Pods count against the budget, but Deployments "are not limited by PDBs when doing rolling upgrades" **[G]** (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability can drop to 4 of 6 (`concepts/workloads/controllers/deployment.md:1191-1199`).

**Recommendation [C]:**
- Rollout: `maxUnavailable: 0`, `maxSurge: 1` (or 2), and `minReadySeconds` covering post-start stability (`deployment.md:1194, 1203-1206, 1325-1328`). Set `progressDeadlineSeconds` above the worst-case startup (`deployment.md:1314-1321`).
- PDB: set `unhealthyPodEvictionPolicy: AlwaysAllow` so crash-looping Pods don't block drains (`disruptions.md:138-141`; `configure-pdb.md:244-275`).
- HPA: set `minReplicas` to at least 6.

## 2. Zone spreading

Use `topologyKey: topology.kubernetes.io/zone` with `maxSkew: 1`, which gives a 2/2/2 layout.
- `maxSkew` is the largest allowed difference between a domain's matching Pods and the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:82-93`).
- `topologyKey` names the node label whose values define the domains (`:117-122`).
- With `DoNotSchedule` (the default), a Pod that would break the constraint stays Pending. With `ScheduleAnyway`, the Pod is placed and skew is only a preference **[G]** (`:124-126, 292-295, 350-352`).
- Add `matchLabelKeys: [pod-template-hash]` so old and new revisions are spread separately during rollouts (`:134-160`).

**When a zone is lost:** Domains are learned from existing nodes (`:614-619`). `nodeTaintsPolicy` defaults to Ignore, so tainted nodes still count as domains (`:179-185`). My inference **[N]**: under `DoNotSchedule`, replacements could stay Pending because the lost zone holds zero Pods. `ScheduleAnyway` keeps capacity at the cost of balance. Once Pods are removed, the spread is no longer guaranteed (`:607-608`).

**Recommendation:** Zone constraint with `ScheduleAnyway`, plus a hostname constraint. Test a real zone-loss scenario.

## 3. Probes for slow startup

- **startupProbe:** Set `failureThreshold × periodSeconds` to cover the worst-case startup. Liveness and readiness probes don't start until it succeeds. If it never succeeds, the container is killed and restarted per the restart policy (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-35, 311-347, 398-402`).
- **readinessProbe:** It runs for the container's whole life. When it fails, `Ready` becomes false and the Pod is removed from Service endpoints. Traffic stops, but the container is not restarted (`:23-29, 356-362, 419-422`).
- **livenessProbe:** Restart happens after `failureThreshold` consecutive failures. The container gets its termination grace period (`:412-418`).
- Use a cheap endpoint with a higher liveness threshold than readiness (`:19-21`). Don't make liveness depend on the database, because badly designed liveness checks cause cascading restarts (`:37-47`). That last point is an inference from the caution **[N]**.

## 4. Termination order

1. The grace-period countdown starts **before** preStop runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1008`).
2. preStop runs. If it overruns, the kubelet grants a one-off 2-second extension (`concepts/workloads/pods/pod-lifecycle.md:591-601`).
3. SIGTERM (or the image's STOPSIGNAL) is sent (`:572, 603-610`).
4. At the same time, endpoints are marked terminating with `ready: false`, so they stop getting new traffic. `serving` shows whether the Pod can still drain (`:612-632`).
5. When the grace period expires, SIGKILL is sent (`:636-639`).

**Is 30 seconds enough?** No guarantee. The field means the time you expect cleanup to take (`pod-v1.md:276-278`). preStop time comes out of the same budget. Size `terminationGracePeriodSeconds` to at least preStop delay plus the longest request **[C/N]**.

## 5. Resources

- **CPU limits** are enforced by throttling **[G]** (`concepts/configuration/manage-resources-containers.md:43-46`).
- **Memory limits** are enforced reactively by OOM kills (`:48-53`).
- **Requests** drive scheduling (`:503`). A limit set without a request is copied into the request (`:64-66`).
- **HPA:** Utilization is calculated against requests. If any container lacks the relevant request, utilization is undefined and HPA takes no action **[G]** (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).

Set CPU requests on every container, including sidecars. Choose CPU limits carefully, because throttling stretches long requests.

## 6. HPA behaviour

**Basic formula:** `ceil(current × ratio)`, skipped when within a 0.1 tolerance (`horizontal-pod-autoscale.md:131-147`).
- Terminating Pods are ignored and failed Pods are discarded (`:153-158`).
- Pods with missing metrics and not-yet-ready Pods are set aside (`:160-165`). Readiness timing uses a 30-second initial-readiness delay and a 5-minute CPU initialization period (`:167-178`).
- Missing metrics are then assumed to be 100% of target on scale-down and 0% on scale-up. Not-yet-ready Pods are treated as 0% on scale-up. If the adjusted ratio reverses direction or falls within tolerance, nothing happens (`:183-197`). The status still reports the raw average (`:199-202`).

**Why scaling differs from the raw ratio:** scale-down takes the highest recommendation within a 300-second window (`:213-218, 478-486`). Scaling is also dampened during slow startup.

## 7. Least-privilege networking

**[P]:** NetworkPolicy needs a CNI that enforces it. Without one, policies have no effect (`concepts/services-networking/network-policies.md:16, 45-49`).

- **Isolation:** Pods are non-isolated by default. A policy that selects a Pod with Ingress or Egress in `policyTypes` isolates that direction (`:51-73`).
- **Additive rules:** Policies are additive and order doesn't matter (`:75-77`).
- **Both ends:** The source's egress and the destination's ingress must both allow a connection (`:79-81`).

**Plan:**
- Apply namespace default-deny for ingress and egress (`:254-262`).
- Allow ingress to the API from its callers only.
- Allow egress from the API to the database. The database side also needs a matching ingress rule.
- **DNS:** these docs don't establish DNS egress rules **[N]**. Under default-deny egress, an explicit allow is needed, and it must be tested.
- Enforcement may lag after a policy is created, and Pods must tolerate that (`:362-386`).

## 8. Secrets

No, base64 is not protection. It is "obscured but not secret" (`concepts/configuration/secret.md:306`).
- Secrets are unencrypted in etcd by default. Anyone who can create Pods, or a Deployment, can read every Secret in the namespace (`:35-40`).
- Required steps are encryption at rest, least-privilege RBAC, per-container access, and possibly an external secret store (`:42-48`).
- Encryption is off unless `--encryption-provider-config` is set with a non-`identity` first provider. Existing data may still need migration (`tasks/administer-cluster/encrypt-data.md:60-72`).
- In RBAC, `list` and `watch` expose Secret contents (`concepts/security/rbac-good-practices.md:93-98`). Workload creation implicitly grants Secrets and ServiceAccount access (`:100-108`).

**Recommendation:** Remove the Secrets from Git and rotate them.

## 9. Reclaim policy

- A dynamically provisioned PV takes its StorageClass `reclaimPolicy` at creation. The default is `Delete` (`concepts/storage/storage-classes.md:127-135`). These docs don't say that changing the class updates existing PVs; in practice, existing PVs must be patched (`concepts/storage/persistent-volumes.md:205-210`).
- **Retain:** after the PVC is deleted, the PV is "released" and must be reclaimed manually (`:185-199`).
- **Delete:** deleting the PVC removes both the PV and the backing storage asset (`:201-204`).
- **StatefulSets:** deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default `Retain`) applies only to StatefulSet deletion or scale-down, not node failure (`:389-423`).

**Recommendation:** Use `Retain` for the database.

## 10. Prioritized rollout and validation checklist

1. Rotate the Secrets, remove them from Git, enable and verify encryption at rest, and tighten RBAC (get/list/watch, workload creation).
2. Rollout `maxUnavailable: 0, maxSurge ≥1`, `minReadySeconds`, `progressDeadlineSeconds`. PDB with `AlwaysAllow`. HPA `minReplicas ≥6`.
3. startupProbe, readinessProbe and livenessProbe as in §3. Grace period plus preStop sized to the longest request.
4. CPU and memory requests on every container, then validate HPA.
5. Zone and hostname spread, then a zone-loss drill.
6. Confirm the CNI enforces policy. Default-deny, then explicit allows for callers, the database, and DNS.
7. Database storage on `Retain`. Patch existing PVs and verify them.
8. Drain test: drain one node and watch PDB status and drain time.

**Limits that still need validation (not guaranteed by these docs):**
- **Request duration vs. grace period:** whether the longest request finishes within the grace period, and whether clients and load balancers honour terminating endpoints.
- **Zone loss:** whether four replicas can carry peak load, and whether Pods reschedule correctly under the chosen `whenUnsatisfiable` (the PDB cannot help here).
- **CNI and DNS:** whether the CNI actually enforces policy, how fast, and whether DNS works under default-deny egress.
- **Startup timing:** whether the real worst-case startup fits the startupProbe budget, `progressDeadlineSeconds`, and HPA's 5-minute CPU initialization window.
- **Database:** whether database connection limits and failover tolerate surge, HPA scale-out and restarts. The docs say nothing on this.