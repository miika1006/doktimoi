# Decision memo: production API design (Kubernetes v1.32)

**Decision: do not approve as proposed.** The rollout settings undercut the availability target, 30 seconds is an untested assumption, and the network and Secret defaults are unsafe.

Paths are relative to `/tmp/document-task-tj0CrQ/docs/`. Labels: **[G]** documented guarantee or behavior, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs.

## 1. Disruption budget

No, `minAvailable: 5` does not guarantee five available replicas.

- **Node failure:** [G] PDBs cannot prevent involuntary disruptions, though these count against the budget. By default, eviction from an unreachable node waits five minutes.
- **Drain:** [G] The Eviction API refuses evictions that would leave fewer than five healthy Pods. [P] Tools must use that API; direct deletion bypasses PDBs.
- **Rolling update:** [G] Deployments are not limited by PDBs. With six replicas, `maxUnavailable: 2` permits four available.

[C] Use `maxUnavailable: 0`, `maxSurge: 1`, and a tested `minReadySeconds`. [P] Surge needs spare capacity, and terminating Pods can push usage higher.

[C] Prefer PDB `maxUnavailable: 1`, which follows replica changes. With a fixed `minAvailable: 5`, scaling to five replicas blocks drains, so set HPA `minReplicas` to at least 6.

Sources: `concepts/workloads/pods/disruptions.md:62-65,107-116,130-136`; `tasks/run-application/configure-pdb.md:131-132,148-161,174-176`; `concepts/architecture/nodes.md:221-225`; `concepts/workloads/controllers/deployment.md:327-332,1189-1211,1323-1328`

## 2. Zone spreading

[C] Target 2/2/2, using `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, and a selector matching the Pod labels.

- **`topologyKey`** names the node label that defines a domain. [P] Nodes must be labelled consistently.
- **`maxSkew`** with `DoNotSchedule` caps the difference between a zone's matching Pods and the global minimum.
- **`DoNotSchedule`** leaves violating Pods Pending. **`ScheduleAnyway`** only prefers lower skew.

**Zone loss:** four Pods remain at best until replacements are ready. If the failed zone's nodes still count as eligible and its matching count falls to zero, `DoNotSchedule` blocks a third Pod in either healthy zone (3 − 0 > 1). This is an inference from the skew rule and the default `nodeTaintsPolicy: Ignore`. If the nodes disappear and `minDomains` is unset, 3/3 is allowed.

[C] I recommend `ScheduleAnyway` with skew alerts, favoring recovery over strict placement. [G] Constraints are not maintained when Pods are removed. [N] Surviving capacity is not established.

Sources: `concepts/scheduling-eviction/topology-spread-constraints.md:82-126,179-185,206-215,256-260,292-300,607-623`

## 3. Probes

[C] Configure all three:

- **Startup:** set `failureThreshold × periodSeconds` above the worst-case startup time. [G] Readiness and liveness begin only after it succeeds; exhausting it kills the container, subject to `restartPolicy`.
- **Readiness:** [G] Failure removes the Pod from Service endpoints but leaves the container running. It runs throughout the container's life.
- **Liveness:** [G] Reaching `failureThreshold` restarts the container. Check only for unrecoverable faults, because poor probes can cause cascading failures under load.

[C] Database checks belong in readiness, if anywhere, not liveness. A shared database outage could then make every replica unready.

Sources: `concepts/workloads/pods/pod-lifecycle.md:479-497,524-528`; `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-48,313-347,360-368,398-422`

## 4. Termination

1. [G] Deletion records the grace period, and the countdown starts **before** `preStop` runs.
2. `preStop` runs, then the runtime sends TERM to each container's process 1. If the hook outlasts the grace period, it gets a one-off two-second extension.
3. In parallel, the control plane updates EndpointSlices. Terminating endpoints remain visible with `ready: false`; `serving` shows actual readiness. The exception is `publishNotReadyAddresses`.
4. At expiry, remaining processes receive SIGKILL.

**Thirty seconds is not guaranteed to finish requests.** It is the default limit, shared by the hook and application shutdown. [C] Set it above `preStop` time + longest supported request + margin. [P] The application must handle TERM and drain connections. [N] Load-balancer propagation time and client retry safety are not established.

Sources: `concepts/workloads/pods/pod-lifecycle.md:572-577,581-645`; `reference/kubernetes-api/workload-resources/pod-v1.md:1006-1008`; `concepts/services-networking/endpoint-slices.md:93-124`

## 5. Resources

- **CPU request:** [G] informs scheduling and typically sets relative CPU weight under contention.
- **CPU limit:** [G] enforced by throttling; runtimes do not kill containers for excess CPU use.
- **Memory limit:** [G] enforced reactively by OOM kills, so a container may briefly exceed it.

[G] Utilization is usage divided by request. If any container lacks the relevant request, the Pod's CPU utilization is undefined and the HPA takes no action on that metric. However, a limit without a request is copied to the request, unless admission supplies a default.

[C] Set CPU and memory requests on every container, including sidecars. [N] Correct values require load tests.

Sources: `concepts/configuration/manage-resources-containers.md:43-67,232-276`; `tasks/run-application/horizontal-pod-autoscale.md:89-102,271-281`

## 6. HPA behavior

[P] The resource metrics API, usually Metrics Server, must be available.

- **Missing metrics:** [G] those Pods are assumed to use 100% of target for scale-down and 0% for scale-up.
- **Not-yet-ready Pods:** [G] set aside for CPU scaling, then counted as 0% when scaling up. Relevant defaults are a 30-second initial readiness delay and a five-minute CPU initialization period, which matter for slow startup.
- **Downscale:** [G] the highest recommendation from the previous 300 seconds wins by default.

The result can differ from `ceil(currentReplicas × current/target)` because of the default 0.1 tolerance, these adjustments, stabilization, rate policies, replica bounds and multiple metrics. If the adjusted ratio reverses direction, no scaling occurs. HPA status still reports the original average.

[C] Remove `spec.replicas` from the manifest using the documented procedure; careless removal can briefly reduce the Deployment to one Pod.

Sources: `tasks/run-application/horizontal-pod-autoscale.md:113-118,146-217,346-348,455-486,564-589`

## 7. Network policy

[P] The CNI plugin must enforce NetworkPolicy; otherwise policies have no effect.

[C] Apply default-deny ingress and egress, then allow:

- approved clients → API port;
- API → database port, in **both** API egress and database ingress;
- API → cluster DNS (typically UDP and TCP 53; verify locally).

[G] Ingress and egress isolation are independent, and applicable policies combine as a union. An allow rule therefore cannot be overridden by a deny. Both ends must permit a Pod-to-Pod connection. Replies are implicitly allowed.

[G] Traffic from a Pod's own node remains allowed. [N] Existing-connection behavior on policy change is implementation-defined, and `ipBlock` matching may vary where addresses are rewritten.

Sources: `concepts/services-networking/network-policies.md:45-81,196-206,254-262,464-472`; `concepts/security/multi-tenancy.md:217-234`; `tasks/administer-cluster/dns-debugging-resolution.md:168`

## 8. Secrets

**No.** Base64 is encoding; the docs call one such value "obscured but not secret." Treat credentials already in Git as exposed: remove and rotate them (my recommendation, not a documented procedure). The docs suggest considering external Secret stores.

- **Encryption at rest:** [G] Secrets are unencrypted in etcd by default. [C] Prefer KMS v2; a local key does not protect against control-plane host compromise. [P] Use identical configuration on every API server, then rewrite existing Secrets. This does not protect Git or authorized API reads.
- **RBAC:** [C] Use namespaced, minimal bindings. `list` and `watch` reveal Secret contents, just as `get` does.
- **Pod creation:** [G] Anyone who can create Pods, or Deployments, in a namespace can read its Secrets and use its ServiceAccounts. Restrict this permission and separate trust levels by namespace.

Sources: `concepts/configuration/secret.md:35-48,306-307,667-674`; `tasks/administer-cluster/encrypt-data.md:55-73,277-295,315-335,503-521,590-607`; `concepts/security/rbac-good-practices.md:25-36,93-120`

## 9. Storage

**Changing the class does not change existing PVs.** This is inferred: dynamic PVs inherit the policy when created, and the docs say a PV must otherwise be edited or patched. [N] The supplied docs do not establish whether the class field can be edited in place.

- **Delete** (dynamic default): after PVC deletion, removes the PV and backing asset where the plugin supports it.
- **Retain:** keeps the PV as "released," with its data; reuse requires manual work.

**PVC deletion** triggers the PV's reclaim policy, but waits until no Pod uses the claim. **StatefulSet deletion or scale-down** retains PVCs by default. An optional PVC retention policy can delete them, after which the PV policy applies. The guide says this requires a feature gate, so verify it.

[C] Patch existing database PVs to `Retain`, and consider `WaitForFirstConsumer` for zonal storage. [N] `Retain` is not a backup.

Sources: `concepts/storage/persistent-volumes.md:133-136,180-210`; `concepts/storage/storage-classes.md:126-135,177-191`; `concepts/workloads/controllers/statefulset.md:52-54,387-423`

## 10. Prioritized rollout and validation

**Before production**
1. Rotate the credentials in Git; enable and verify encryption; audit RBAC and Pod creation.
2. Verify PV reclaim policies; complete a database restore test.
3. Set requests, probes, and the measured grace period.
4. Apply the rollout, PDB, HPA and spreading changes.
5. Confirm CNI enforcement in staging, then introduce DNS and allow rules together with default-deny.

**Prove in staging**

6. Roll out under load: at least six Pods stay available, barring unrelated failures.
7. Drain a node: evictions pause at the budget.
8. Terminate Pods during the longest requests: count failures.
9. Remove a zone: check Pending Pods, recovery time and four-Pod capacity.
10. Test HPA with slow startup and missing metrics.
11. Test allowed and denied network paths.

**Then** canary, monitor and expand.

**Not guaranteed by these documents**
- Requests finish within any chosen grace period.
- Four Pods can carry peak load, or spare zone capacity exists.
- The CNI plugin and load balancer behave as required.
- CPU tracks demand for long, possibly database-bound, requests.
- The database survives failover, has usable backups, or can accept connections from surge and HPA growth.

Sources: sections 1–9; `concepts/workloads/pods/disruptions.md:225-232`