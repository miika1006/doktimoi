# Decision memo: Kubernetes v1.32 API design

**Decision: do not approve as proposed.** The main blockers are the rollout settings, the unverified 30-second drain, open networking and Secrets in Git. Paths are relative to `docs/`. **[G]** is documented behaviour, **[C]** a configuration choice, **[P]** a prerequisite, and **[N]** an inference or something the docs do not establish.

## 1. Disruption budget

**No, not in all three cases.**

- **Node failure [G]:** a PDB cannot prevent involuntary disruptions, though they count against the budget. (`concepts/workloads/pods/disruptions.md:130-136`; `tasks/run-application/configure-pdb.md:148-155`)
- **Drain [G]:** evictions are allowed only if at least five healthy Pods remain. Direct deletion is not protected. (`tasks/run-application/configure-pdb.md:131-132`; `concepts/workloads/pods/disruptions.md:107-116`)
- **Rolling update [G]:** Deployments are not limited by PDBs. `maxUnavailable: 2` permits four available Pods out of six. (`concepts/workloads/pods/disruptions.md:133-136`; `concepts/workloads/controllers/deployment.md:1189-1199`)

**Recommendation [C]:**

- **Rollout:** use `maxUnavailable: 0, maxSurge: 1`. This needs spare capacity, because terminating Pods can push usage beyond the surge limit. (`concepts/workloads/controllers/deployment.md:327-332,1201-1206`)
- **PDB:** prefer `maxUnavailable: 1`, which adapts as the HPA changes the replica count. If `minAvailable: 5` stays, keep the HPA minimum at six or more; at five replicas, no voluntary eviction is possible. (`tasks/run-application/configure-pdb.md:157-176`)

## 2. Zone spreading

**Target 2/2/2 [C]:** use `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1` and a selector matching the API Pods.

- **`topologyKey` [G]:** nodes sharing a value for this label form one domain.
- **`maxSkew` [G]:** under `DoNotSchedule`, this is the maximum difference between the target domain and the global minimum.
- **`DoNotSchedule` [G]:** leaves a violating Pod unscheduled. `ScheduleAnyway` still schedules it, preferring lower skew.

(`concepts/scheduling-eviction/topology-spread-constraints.md:81-126`)

**Zone loss [N, inferred from the rules]:** 2/2/2 drops to four Pods. Replacements then depend on how the lost zone is counted:

- **Nodes remain but are tainted:** the zone still counts by default, so its low Pod count can block replacements. `nodeTaintsPolicy: Honor` excludes untolerated nodes. (`concepts/scheduling-eviction/topology-spread-constraints.md:179-185`)
- **Nodes are gone:** the scheduler no longer knows the zone, so 3/3 is possible. With `minDomains: 3`, the global minimum becomes zero and replacements block. (`concepts/scheduling-eviction/topology-spread-constraints.md:95-115,607-623`)

Choose `DoNotSchedule` for strict balance or `ScheduleAnyway` for recovery; I favour the latter here. Constraints are not re-enforced after Pods are removed. Keeping five Pods immediately after a zone loss needs at least eight, spread 3/3/2.

## 3. Probes

- **Startup [G]:** other probes are disabled until it succeeds. If it exhausts its threshold, the container is killed and follows its restart policy. Set `failureThreshold × periodSeconds` above the worst-case startup time; 30 × 10 gives 300 seconds. (`concepts/workloads/pods/pod-lifecycle.md:492-497`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`)
- **Readiness [G]:** failure removes the Pod from Service endpoints; it does not restart the container. (`concepts/workloads/pods/pod-lifecycle.md:485-490`)
- **Liveness [G]:** failure kills the container, subject to restart policy. Poor liveness probes can cause cascading failures under load. (`concepts/workloads/pods/pod-lifecycle.md:479-483`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:43-48`)

**[C]** Use all three, with liveness more tolerant than readiness. **[N]** Thresholds need measured startup times.

## 4. Termination

1. The grace-period clock starts **before** `preStop` runs. (`reference/kubernetes-api/workload-resources/pod-v1.md:1008`)
2. `preStop` runs, then TERM is sent. A hook still running at expiry gets one two-second extension. (`concepts/workloads/pods/pod-lifecycle.md:584-610`)
3. In parallel, the control plane updates endpoints. Terminating endpoints are not removed immediately, but `ready` becomes false; `serving` exposes actual readiness. (`concepts/workloads/pods/pod-lifecycle.md:612-632`; `concepts/services-networking/endpoint-slices.md:90-117`)
4. At expiry, remaining processes receive SIGKILL. (`concepts/workloads/pods/pod-lifecycle.md:565-577`)

**Thirty seconds is not guaranteed to finish requests.** It is a budget shared by the hook and the application. **[C]** Set it above hook time + longest supported request + margin, and have the application drain on SIGTERM. Node-pressure eviction can ignore the configured period entirely. (`concepts/scheduling-eviction/node-pressure-eviction.md:32-36`)

## 5. Resources

- **CPU request [G]:** typically a weighting under contention, and the denominator for HPA utilization. (`concepts/configuration/manage-resources-containers.md:255-257`; `tasks/run-application/horizontal-pod-autoscale.md:257-274`)
- **CPU limit [G]:** a hard ceiling enforced by throttling, not killing. (`concepts/configuration/manage-resources-containers.md:43-46,275-276`)
- **Memory limit [G]:** enforced reactively. An over-limit container may be OOM-killed, but not necessarily at once. (`concepts/configuration/manage-resources-containers.md:48-53`)
- **Missing CPU request [G]:** if any container in the Pod lacks one, the Pod's utilization is undefined and the HPA takes no action for that metric. (`tasks/run-application/horizontal-pod-autoscale.md:89-103`)

**[C]** Set CPU requests on every container, including sidecars. Load-test any CPU limit, since throttling can affect autoscaling. (`concepts/security/security-checklist.md:142-148`)

## 6. HPA behaviour

The raw calculation is `ceil(current replicas × current metric / target)`, with no action inside the default 0.1 tolerance. (`tasks/run-application/horizontal-pod-autoscale.md:129-147`) The result can differ because **[G]**:

- **Missing metrics** count as 100% of target for scale-down and 0% for scale-up.
- **Not-yet-ready Pods** are set aside, then count as 0% when scaling up. If the recalculated ratio reverses direction or falls within tolerance, nothing happens. (`tasks/run-application/horizontal-pod-autoscale.md:154-202`)
- **Downscaling** uses the highest recommendation from the last 300 seconds by default.
- **Upscaling** has no stabilization window, but adds at most the greater of four Pods or 100% every 15 seconds. (`tasks/run-application/horizontal-pod-autoscale.md:213-218,461-486`)

**[P]** Resource metrics usually need the separately launched Metrics Server. (`tasks/run-application/horizontal-pod-autoscale.md:112-119`) **[C]** Remove `spec.replicas` from the applied manifest, following the documented migration, so that applies do not reset scaling. (`tasks/run-application/horizontal-pod-autoscale.md:564-592`)

## 7. Networking

- **Isolation [G]:** Pods are non-isolated by default. Ingress and egress isolation are independent, and each begins when a policy selects the Pod for that direction.
- **Additive [G]:** allowed traffic is the union of all applicable policies. A narrow policy therefore cannot override a broad allow.
- **Both ends [G]:** source egress **and** destination ingress must permit a Pod-to-Pod connection. Reply traffic is implicit.
- **CNI [P]:** without a supporting network plugin, policies have no effect.

(`concepts/services-networking/network-policies.md:45-81`)

**[C]** Apply default-deny for both directions (`concepts/services-networking/network-policies.md:254-262`), then allow:

- approved clients → API port
- API egress → database port, with matching database ingress
- API egress → cluster DNS on UDP and TCP 53

**[N]** The DNS rule is my inference: default-deny egress includes DNS. The docs show the DNS Service on both protocols, and an omitted policy protocol defaults to TCP. (`tasks/administer-cluster/dns-debugging-resolution.md:160-171`; `reference/kubernetes-api/policy-resources/network-policy-v1.md:207-209`)

## 8. Secrets

**Base64 is not sufficient.** The docs call a base64 credential "obscured but not secret". Secrets are also unencrypted in etcd by default. (`concepts/configuration/secret.md:305-307,36-48`)

- **Git [C]:** remove the Secrets, rotate every committed credential, and consider an external store.
- **Encryption at rest [C]:** the first listed provider encrypts writes, so `identity` first means plaintext. Existing Secrets must be rewritten. A raw key in the configuration only moderately improves security; KMS keeps keys outside the cluster. (`tasks/administer-cluster/encrypt-data.md:88-96,149-154,355-361,590-609`) This does not protect copies in Git **[N]**.
- **RBAC [G]:** `get`, `list` and `watch` all expose contents. Prefer narrow, namespaced bindings.
- **Pod creation [G]:** anyone who can create Pods or Deployments can read that namespace's Secrets and use its ServiceAccounts' access. Treat it as Secret access.

(`concepts/security/rbac-good-practices.md:26-35,93-108`)

## 9. Storage

**Changing the class does not update existing PVs [N, inferred].** Dynamically provisioned PVs take the class's policy at creation; otherwise "the PV must be edited or patched". (`concepts/storage/storage-classes.md:126-135`; `concepts/storage/persistent-volumes.md:201-210`) The docs I found do not say whether `reclaimPolicy` can be edited in place on a class.

| Event | Result [G] |
|---|---|
| PVC deleted, `Retain` | PV and data remain, "released"; manual reclamation needed |
| PVC deleted, `Delete` (class default) | PV and backing storage removed, where the plugin supports it |
| StatefulSet deleted or scaled down | PVCs retained by default |
| Same, with retention policy `Delete` | Affected PVCs deleted, then the PV's reclaim policy applies |

(`concepts/storage/persistent-volumes.md:185-210`; `concepts/workloads/controllers/statefulset.md:49-57,387-436`)

**[C]** Patch existing database PVs to `Retain`. For zonal storage, use `WaitForFirstConsumer` where the driver supports it. (`concepts/storage/storage-classes.md:171-198`)

## 10. Prioritized checklist

**Before production**
1. Remove and rotate Git Secrets; enable encryption, rewrite existing Secrets and verify in etcd.
2. Audit RBAC for Secret reads and workload creation.
3. Confirm each database PV's actual reclaim policy; test a restore.
4. Set requests on all containers; confirm metrics arrive.
5. Add the three probes; set the grace period from measured request durations.

**Staging**

6. Confirm CNI enforcement, then test allowed and denied paths, including DNS.
7. Roll out under load with 0/1 settings; require five available Pods and no dropped requests.
8. Drain a node, then simulate node and zone loss separately.
9. Load-test scale-up with slow-starting Pods, and scale-down past 300 seconds.

**Production**

10. Roll out gradually, watching availability, throttling, OOM kills, Pending Pods and HPA conditions.

**Not guaranteed by these documents**
- Long requests finishing within any chosen grace period.
- Spare capacity for surge or zone-loss replacements.
- Enforcement by your specific CNI and storage drivers.
- Database failover, consistency, backups, or connection capacity as the API scales.
- Clients and load balancers draining or retrying correctly.

**Source gap:** the linked pages on Secret good practices, container lifecycle hooks and changing a PV's reclaim policy are not in the supplied index, so I relied on the pages cited above.