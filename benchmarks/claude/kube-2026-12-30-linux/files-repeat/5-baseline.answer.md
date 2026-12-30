# Decision memo: API production design (Kubernetes v1.32)

**Decision: do not approve as proposed.** The rollout can drop below five replicas, Secrets are readable in Git, networking is open, and 30 seconds is unproven for long requests.

Labels: **[G]** documented behavior, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs. "Derived" marks my inference. Paths are relative to `docs/`; a bare `:lines` or filename refers to a path already given in that section.

## 1. Disruption budget

No. The PDB covers only one of the three cases.

- **Node failure [G]:** not protected; involuntary disruptions still count against the budget (`concepts/workloads/pods/disruptions.md:130-131`).
- **Node drain [G]:** protected if the tool uses the Eviction API, unless a failure coincides. With six healthy Pods, one eviction is allowed and the next waits. Direct deletion bypasses the PDB (`:62-65,107-121`).
- **Rolling update [G]:** not limited by the PDB (`:133-136`). `maxUnavailable: 2` permits four available (derived from `concepts/workloads/controllers/deployment.md:1189-1199`).

**Recommend [C]:** `maxUnavailable: 0`, `maxSurge: 1`. This needs spare capacity **[P]**, and terminating Pods consume extra (`deployment.md:327-332,1201-1206`).

If the HPA scales to five, `minAvailable: 5` blocks every drain. Set the HPA minimum to at least six, or use PDB `maxUnavailable: 1`, which follows replica count (`tasks/run-application/configure-pdb.md:157-161,174-176`).

## 2. Zone spreading

Use `maxSkew: 1` with `topologyKey: topology.kubernetes.io/zone`, giving 2/2/2 **[C]**.

- `topologyKey` names the node label defining each domain; consistent labels are required **[P]**.
- `DoNotSchedule`: `maxSkew` caps the difference between the target zone and the global minimum; violating Pods stay Pending **[G]**.
- `ScheduleAnyway`: skew is only a preference **[G]**.

Source: `concepts/scheduling-eviction/topology-spread-constraints.md:82-93,117-126,256-260,292-295`.

**Zone loss** leaves four replicas (derived), already below five. Eviction from unreachable nodes starts after five minutes by default (`concepts/architecture/nodes.md:221-225`). Under `DoNotSchedule`, replacements may then stay Pending, because tainted nodes still count by default. `nodeTaintsPolicy: Honor` excludes nodes with untolerated taints (`topology-spread-constraints.md:179-185`).

I recommend `DoNotSchedule` with `Honor`, plus `matchLabelKeys: [pod-template-hash]` for rollouts (`:142-148`). Choose `ScheduleAnyway` if recovery matters more than balance. Keeping five through a zone loss needs at least eight replicas, spread 3/3/2 (derived). Balance is not maintained when Pods are removed (`:607-608`).

## 3. Probes

- **Startup:** check the liveness endpoint, with `failureThreshold × periodSeconds` covering worst-case startup. The other probes begin only after it succeeds. Exhausting it kills the container, subject to `restartPolicy` **[G]**.
- **Readiness:** failure stops Service traffic to the Pod; the container keeps running **[G]**.
- **Liveness:** repeated failure restarts the container **[G]**. Test only unrecoverable faults such as deadlock, not database availability **[C]**.

Sources: `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:31-41,313-358,412-422`; `concepts/workloads/pods/pod-lifecycle.md:479-497`.

A readiness database check is optional, but a shared outage could unready every replica (derived). Your startup time, and the effect of readiness failure on open connections, are **[N]**.

## 4. Termination

1. Deletion starts the grace clock **before** `preStop` runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1008`).
2. `preStop` runs, then SIGTERM is sent. A hook still running at expiry gets one two-second extension.
3. In parallel, EndpointSlices are updated. Terminating endpoints report `ready: false`; `serving` shows actual readiness for draining.
4. At expiry, remaining processes receive SIGKILL.

Steps 2–4 **[G]**: `concepts/workloads/pods/pod-lifecycle.md:584-645`.

**Thirty seconds is not guaranteed to finish requests.** `preStop` shares it: a 10-second hook leaves about 20. Set it above hook time plus the longest permitted request plus margin **[C]**. The application must handle SIGTERM and drain **[P]**. Load balancer propagation timing is **[N]**.

## 5. Resources

- **CPU request:** used for scheduling and, typically, CPU weighting under contention.
- **CPU limit:** a hard ceiling enforced by throttling, not by killing.
- **Memory limit:** enforced reactively by OOM kills, so usage may temporarily exceed it.

Source **[G]**: `concepts/configuration/manage-resources-containers.md:43-53,232-236,252-276`.

HPA utilization is a percentage of the request. If any container in a Pod lacks a CPU request, utilization is undefined and the HPA takes no action for that metric **[G]** (`tasks/run-application/horizontal-pod-autoscale.md:89-102`). A CPU limit without a request is copied into the request unless admission sets a default (`manage-resources-containers.md:63-67`). Set requests explicitly on every container, including sidecars **[C]**.

## 6. HPA behavior

From `tasks/run-application/horizontal-pod-autoscale.md` **[G]**:

- **Missing metrics:** assumed to be 100% of target for scale-down, 0% for scale-up (`:183-186`).
- **Not-yet-ready Pods:** set aside for CPU, then counted as 0% when scaling up (`:163-178,188-191`).
- **Downscale stabilization:** five minutes by default, using the window's highest recommendation (`:213-218`).

Example (derived): six Pods at 90% against a 60% target gives nine. If one lacks metrics, the average becomes 75%, giving eight.

Rounding up, the 10% tolerance, direction-reversal checks and rate policies also alter the raw ratio (`:135-147,193-197,455-486`). A metrics API is required **[P]** (`:352-361`). Omit `.spec.replicas` from the Deployment manifest (`concepts/workloads/controllers/deployment.md:1135-1140`).

## 7. Network policy

Pods are non-isolated by default. A policy selecting a Pod isolates it for the directions in `policyTypes`; allowed traffic is the **union** of applicable policies. Source egress and destination ingress must both allow a connection **[G]** (`concepts/services-networking/network-policies.md:53-81`).

Apply **[C]**:

1. Default-deny ingress and egress (`:254-262`).
2. API ingress only from approved clients.
3. API egress to the database port **and** matching database ingress from API Pods.
4. API egress to cluster DNS; the sample DNS Service uses UDP and TCP 53 (`tasks/administer-cluster/dns-debugging-resolution.md:168`).
5. Required database replication and backup flows.

Remove allow-all policies; other policies cannot override them (`network-policies.md:231-232,251-252`). A network plugin that enforces NetworkPolicy is required **[P]**; otherwise policies have no effect (`:45-49`). Source-IP handling and effects on existing connections vary by implementation **[N]** (`:196-206,464-472`).

## 8. Secrets

No. The docs call a base64 value "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Remove these Secrets from Git and rotate them (my recommendation; I found no Git guidance in the corpus).

- **Encryption at rest:** etcd storage is unencrypted by default. Put a non-`identity` provider first, then rewrite existing Secrets (`tasks/administer-cluster/encrypt-data.md:55-73,590-607`). This protects neither the copies in Git nor against authorized API reads (derived).
- **RBAC:** grant minimal, namespace-scoped access. `list` and `watch` also reveal contents (`concepts/security/rbac-good-practices.md:27-36,93-98`).
- **Pod creation:** anyone who can create Pods or Deployments can read that namespace's Secrets and use its ServiceAccounts (`:100-108`; `secret.md:38-40`). Restrict it.

## 9. Storage

Changing the class policy should not alter existing PVs. Dynamic PVs get their policy from the class at provisioning; afterward the PV itself must be edited or patched (`concepts/storage/persistent-volumes.md:203-210`; `concepts/storage/storage-classes.md:128-132`). This is inferred from that wording, not stated outright.

| Event | Result |
|---|---|
| PVC deleted, PV `Retain` | PV and data remain for manual reclamation |
| PVC deleted, PV `Delete` | PV and backing asset removed, if the plugin supports it |
| StatefulSet deleted or scaled down | PVCs retained by default |
| Same, with `whenDeleted`/`whenScaled: Delete` | Affected PVCs deleted; PV policy then applies |

Sources **[G]**: `persistent-volumes.md:185-210`; `concepts/workloads/controllers/statefulset.md:52-54,391-423,438-445`. The StatefulSet retention field requires its feature gate **[P]**.

The class default is `Delete`, so patch existing database PVs to `Retain` **[C]**. `Retain` is not a backup. For zonal storage, consider `WaitForFirstConsumer`, if the driver supports it (`storage-classes.md:177-195`).

## 10. Prioritized checklist

**Before production**

1. Rotate credentials, remove them from Git, encrypt and rewrite Secrets, and audit RBAC.
2. Patch and verify PV reclaim policies; test a database restore.
3. Apply the rollout, spread and HPA-minimum settings; confirm surge capacity.
4. Set probes, requests and a measured grace period.

**In staging**

5. Test permitted and forbidden network paths, including DNS.
6. Roll out under load with long requests; check availability and errors.
7. Drain a node, then simulate node and zone loss separately.
8. Test the HPA with slow starts and missing metrics.

**Production:** release gradually, watching available replicas, Pending Pods, throttling, OOM kills and PDB allowed disruptions.

**Limits still needing validation [N]:**

- Request completion within the grace period, including load balancer behavior.
- Capacity and scheduling after zone loss.
- Database failover, consistency, and connection limits as the API scales.
- CNI enforcement and storage driver capabilities.
- Whether CPU tracks load for long, database-bound requests.