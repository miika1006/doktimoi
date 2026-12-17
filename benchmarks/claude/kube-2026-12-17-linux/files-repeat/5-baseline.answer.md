# Decision memo: production readiness of the six-replica API design (Kubernetes v1.32 docs)

**Recommendation: do not approve the design as written.** The rolling-update settings break the PDB's intent. The probes and grace period don't yet fit slow startup or long requests. Default-allow networking and base64 Secrets kept in Git are not acceptable protections. All paths below are relative to `docs/`.

Labels used: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs.

## 1. PDB minAvailable: 5

- **Node failure:** **[G]** PDBs "cannot prevent" involuntary disruptions, though those disruptions "do count against the budget" (`concepts/workloads/pods/disruptions.md:130-131`). Hardware failure and node disappearance are involuntary (`:26-34`). Losing one node can take you below five.
- **Node drain:** **[G]** `kubectl drain` uses the Eviction API, which respects PDBs and retries rejected evictions (`disruptions.md:107-116`). With 6 replicas and minAvailable 5, only one Pod can be disrupted at a time (`:118-121`). "Healthy" means `Ready=True` (`tasks/run-application/configure-pdb.md:238-240`). A slow-starting, not-yet-ready Pod therefore uses up the budget. Under the default `IfHealthyBudget`, a misbehaving Pod can block drains (`configure-pdb.md:254-264`). The docs recommend `AlwaysAllow` (`disruptions.md:138-141`). Deleting Pods or Deployments bypasses PDBs entirely (`:62-65`).
- **Rolling update:** **[G]** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability can drop to 4 of 6 (`concepts/workloads/controllers/deployment.md:1191-1199`).

**[C] Recommended rollout:** `maxUnavailable: 0`, `maxSurge: 1` (both fields are allowed together, `deployment.md:1194,1205`), a `minReadySeconds` so new Pods must stay ready before they count as available (`:1325-1328`), and `progressDeadlineSeconds` greater than startup time (`:1314-1321`). **[P]** Surge Pods need spare capacity (`:329-330`).

## 2. Zone spreading

**[C]** Use `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`. Topology keys come from node labels (`concepts/scheduling-eviction/topology-spread-constraints.md:117-120`).

- With `DoNotSchedule` (the default), maxSkew is the largest allowed difference from the global minimum, and a Pod that would break it stays unscheduled (`:86-91,124-125`).
- With `ScheduleAnyway`, the Pod is still scheduled, with preference for nodes that reduce skew (`:92-93,126`).
- `minDomains` works only with `DoNotSchedule`. When there are fewer eligible domains than `minDomains`, the global minimum is treated as 0 (`:107-115`).

**Zone loss:**
- **[G]** The scheduler only knows the zones that have existing nodes (`:614-619`).
- **[G]** After Pods are removed, nothing re-balances them (`:607-611`).
- **[N]/inference:** With `DoNotSchedule`, replacements for a failed zone may stay Pending, because the empty zone holds the global minimum at 0.

Recommendation: use `ScheduleAnyway` for the zone constraint if keeping capacity matters more than keeping the spread exact. Then validate the actual behaviour in a zone-outage drill.

## 3. Probes for slow startup

**[G]** If a startup probe exists, all other probes are disabled until it succeeds. If it fails, the container is killed (`concepts/workloads/pods/pod-lifecycle.md:492-497`). The startup budget is `failureThreshold × periodSeconds`; for example, 30×10 = 300s. After that the liveness probe takes over (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:334-347`). The docs advise keeping the liveness defaults and raising only the startup `failureThreshold` (`pod-lifecycle.md:552-557`).

- **When traffic stops:** a failing readiness probe removes the Pod from Service endpoints (`pod-lifecycle.md:485-490`). Readiness runs for the Pod's whole lifecycle (`...startup-probes.md:361`).
- **When a container restarts:** a failing liveness probe kills it (`pod-lifecycle.md:479-483`).
- **[C]** Readiness should check DB reachability; liveness should check only the process itself (`pod-lifecycle.md:524-528`).
- **[N]** The right thresholds depend on measured startup time.

## 4. Termination

**[G] Order:**
1. The Pod is marked Terminating.
2. The `preStop` hook runs. The default grace period is 30s, and there is a single 2s extension if `preStop` overruns (`pod-lifecycle.md:584-601`).
3. SIGTERM is sent (`:603-610`).
4. At the same time as the kubelet starts shutdown, the control plane handles EndpointSlices. Terminating endpoints get `ready=false` and expose a `serving` condition (`:612-631`).
5. When the grace period expires, SIGKILL is sent (`:637-639`).

**[G]** `preStop` runs inside the grace period; a longer hook requires raising `terminationGracePeriodSeconds` (`:599-600`).

**30s does not guarantee that requests finish.** Anything still running at expiry is killed. **[C]** Set the grace period to at least the `preStop` delay plus the longest request plus a margin. **[N]** How fast load balancers stop routing traffic is not specified.

## 5. Resources

- **[G]** Requests drive scheduling; limits are enforced (`concepts/configuration/manage-resources-containers.md:18-23`).
- **[G]** A CPU limit causes throttling and is a hard limit (`:43-46`).
- **[G]** A memory limit is enforced reactively through OOM kills (`:48-53`).
- **[G]** If you set a limit but no request, the request defaults to the limit (`:63-67`).
- **[G]** HPA utilization is calculated against the request. If any container lacks the request, utilization is undefined and HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:91-102`).

**[C]** Set CPU requests on every container. Set the memory limit from measured peak usage. Treat CPU limits as a deliberate choice, because they cause throttling.

## 6. HPA behaviour

- **[G]** The base formula is `ceil(current × ratio)`, with a 0.1 tolerance (`horizontal-pod-autoscale.md:135-147`).
- **[G]** Terminating Pods are ignored and failed Pods are discarded (`:156-158`).
- **[G]** Pods with missing metrics, and not-yet-ready Pods during CPU scaling, are set aside (`:160-165`). Related flags: initial-readiness delay of 30s and CPU initialization period of 5 min (`:167-178`).
- **[G]** Missing Pods are then counted conservatively: 100% of target on scale-down, 0% on scale-up. Not-yet-ready Pods count as 0% on scale-up. If this reverses direction or falls within tolerance, nothing happens (`:183-197`).
- **[G]** Downscale takes the highest recommendation within a 300s stabilization window (`:213-218,480-484`).

So scaling can differ from the raw ratio. Slow startup makes it lag further.

## 7. Network least privilege

- **[P]** You need a CNI that enforces NetworkPolicy. Without one, NetworkPolicy objects "will have no effect" (`concepts/services-networking/network-policies.md:47-49`).
- **[G]** Ingress and egress isolation are independent. Allows are additive, as a union (`:56-77`). A connection needs both the source's egress and the destination's ingress to allow it (`:79-81`).
- **[G]** Traffic to and from the Pod's own node is always allowed (`:35-36,70-71`).
- **[G]** Deny-all is guaranteed only for TCP, UDP and SCTP (`:275-279`).
- **[G]** Pods may start unprotected before the plugin has processed a new policy (`:362-366,380-381`).

**[C] Policies to add:** default-deny ingress and egress for the namespace (`:254-262`), then:
- Allow ingress to the API from the ingress source on the API port.
- Allow egress from the API to the DB on the DB port.
- Allow ingress to the DB from the API, if the DB is in-cluster.
- Allow DNS egress.

**[N]** The NetworkPolicy page never mentions DNS. The need for a DNS rule is inferred: deny-all egress blocks UDP, and kube-dns listens on 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:168`).

## 8. Secrets

**base64 is not protection.** It is "obscured but not secret" (`concepts/configuration/secret.md:306`).

- **[G]** Secrets are stored unencrypted in etcd by default (`secret.md:36-37`).
- **[G]** Anyone who can create Pods, or indirectly create Deployments, in a namespace can read every Secret there (`:38-40`). Workload creation also grants every ServiceAccount's API access (`concepts/security/rbac-good-practices.md:100-108`).
- **[G]** `list` and `watch` reveal Secret contents (`rbac-good-practices.md:93-98`).

**[C] Required steps:**
- Enable encryption at rest (`secret.md:44`). The `identity` provider gives no confidentiality (`tasks/administer-cluster/encrypt-data.md:64-66`). Existing Secrets must be rewritten to become encrypted (`:603-607`).
- Apply least-privilege RBAC (`secret.md:45-46`).
- Use separate namespaces (`:667-673`).
- Consider an external secret store instead of storing Secrets in Git (`:48`).

## 9. Storage reclaim

- **[G]** A dynamically provisioned PV takes the class's `reclaimPolicy`, which defaults to Delete. Manually created PVs keep the policy they were given (`concepts/storage/storage-classes.md:128-135`).
- **[G]** To change an existing PV's policy, you must edit or patch the PV itself (`concepts/storage/persistent-volumes.md:205-210`). So changing the class does not protect PVs that already exist.
- **Retain:** after the PVC is deleted, the PV becomes "released" and its data stays. Reclaiming it is a manual job (`persistent-volumes.md:185-199`).
- **Delete:** deleting the PVC removes both the PV and the external storage asset (`:201-205`).
- **StatefulSets:** deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). The optional `persistentVolumeClaimRetentionPolicy` (whenDeleted/whenScaled, default Retain) needs a feature gate (`:391-423`).

## 10. Prioritized checklist

1. **Security:** turn on encryption at rest and rewrite existing Secrets; get Secrets out of Git; RBAC audit covering `get`/`list`/`watch` and Pod creation.
2. **Data:** patch existing DB PVs to Retain; set the StorageClass to Retain for new PVs; test restores.
3. **Rollout:** `maxUnavailable: 0`, `maxSurge: 1`, `minReadySeconds`, `progressDeadlineSeconds`; PDB with `unhealthyPodEvictionPolicy: AlwaysAllow`.
4. **Probes:** startup budget greater than measured worst-case startup; readiness checks DB; liveness stays lightweight.
5. **Termination:** `preStop` delay plus a grace period at least as long as the longest request; test draining with real traffic.
6. **Resources/HPA:** CPU requests on all containers; check HPA status during a load test.
7. **Network:** confirm the CNI enforces policy; default-deny, then allow ingress, DB and DNS; run connectivity tests.
8. **Zones:** spread constraint plus a zone-failure drill.

**Limits the docs don't guarantee, which you must validate:**
- Whether the application finishes long requests within the grace period, and how fast load balancers converge.
- Whether the CNI enforces policy, and how quickly.
- How scheduling and capacity behave during a zone outage, including Pending replacements and the lack of re-balancing.
- Whether there is enough surge capacity in the cluster.
- Whether the metrics pipeline is available (Metrics Server is a separate add-on, `horizontal-pod-autoscale.md:113-118`).
- Whether the DB copes with failover and connection churn.