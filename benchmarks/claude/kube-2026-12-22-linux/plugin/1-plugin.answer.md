# Decision memo: Kubernetes v1.32 production design review

**Verdict:** The design should not go to production as proposed. Three parts give weaker protection than the team assumes:
- **The PDB (PodDisruptionBudget) does not cover every case.** `minAvailable: 5` does not hold during rolling updates or involuntary failures.
- **Base64 Secrets in Git give no secrecy.** Base64 is an encoding, not encryption.
- **Default-allow networking leaves no isolation at all.**

Two more need specific settings: `maxUnavailable: 2`, which conflicts with the PDB's intent, and the default `Delete` reclaim policy.

Labels used below: **[G]** a guarantee the docs state; **[C]** a configuration choice; **[P]** a prerequisite; **[N]** something the docs do not establish. Claims marked **Inference** were reasoned out, not read in the docs.

---

### 1. Does the PDB keep five replicas available?

No. The PDB only limits evictions, so it behaves differently in each case.

- **Node drain:** Yes, within limits. [G] A PDB "limits the number of Pods … down simultaneously from voluntary disruptions." `kubectl drain` uses the Eviction API, which can reject a request and retry it later (`concepts/workloads/pods/disruptions.md:99-121`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time.
  - [N] Deleting Pods or Deployments directly skips the PDB entirely (`disruptions.md:61-65`). The PDB also only helps if tools actually call the Eviction API.
  - By default, a drain waits until Pods are healthy. The docs recommend `unhealthyPodEvictionPolicy: AlwaysAllow` (`disruptions.md:138-141`).
- **Node failure:** No. [G] "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:130-131`). Hardware failure, a kernel panic and network partitions are listed as involuntary (`disruptions.md:21-35`).
- **Rolling update:** No. [G] Deployments "are not limited by PDBs when doing rolling upgrades." The workload's own rollout settings control this instead (`disruptions.md:133-136`).
  - `maxUnavailable` has no floor of its own; the floor of available Pods is desired Pods minus `maxUnavailable` (`concepts/workloads/controllers/deployment.md:1189-1199`). Here `maxUnavailable: 2` allows 4 of 6 available, which breaks the five-Pod intent.
  - **Recommendation [C]:** set `maxUnavailable: 0` and `maxSurge: 1`. Both cannot be 0 at the same time (`deployment.md:1189-1206`).
  - Warning: zero voluntary evictions, for example `minAvailable` equal to the replica count, makes drains never complete (`tasks/run-application/configure-pdb.md:157-161`). Keep 5 of 6, not 6 of 6.

### 2. Spreading replicas across zones

- **How the settings work [C]:**
  - `topologyKey` picks the domain to spread over. For zones that is a zone label (Inference: the standard zone node label).
  - `maxSkew` is required and must be greater than 0. With `DoNotSchedule`, it is the largest allowed difference between a zone's matching Pod count and the global minimum (`concepts/scheduling-eviction/topology-spread-constraints.md:76-93`).
  - `ScheduleAnyway` only favours zones that reduce skew, and that preference is weighed against other scoring factors (`topology-spread-constraints.md:92-93, 350-354`).
- **Recommendation:** `maxSkew: 1` with `DoNotSchedule` on the zone key, giving 2 Pods per zone. Optionally add a `ScheduleAnyway` constraint on the node hostname (`topology-spread-constraints.md:380-383`).
- **When a zone is unavailable:**
  - [N] With `DoNotSchedule`, replacement Pods may stay Pending because placing them elsewhere would exceed the skew (Inference from the definition).
  - [N] Spread is not guaranteed to hold after Pods are removed.
  - The scheduler only knows about zones that currently have nodes. A node pool scaled to zero is invisible to it (`topology-spread-constraints.md:607-623`).
  - Decide explicitly whether you prefer Pending Pods or a skewed spread.

### 3. Probes for slow startup

- **Startup probe:** "All other probes are disabled if a startup probe is provided, until it succeeds." If it fails, the kubelet kills the container (`concepts/workloads/pods/pod-lifecycle.md:476-500`).
  - Example: `failureThreshold: 30` with `periodSeconds: 10` allows 300 seconds to start (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:322-340`).
- **Readiness probe (when traffic stops):** on failure, the endpoints controller removes the Pod's IP from all matching Services. Readiness is `Failure` before the initial delay (`pod-lifecycle.md:486-491`).
- **Liveness probe (when the container restarts):** on failure, the container is killed and its restart policy applies (`pod-lifecycle.md:480-484`).
- **Recommendation [C]:** use the same cheap endpoint for liveness and readiness, but give liveness a higher `failureThreshold`. The Pod is then marked not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).
- [N] The right threshold values depend on measured startup time.

### 4. Termination order, and whether 30 seconds is enough

- **Order [G]:**
  1. The Pod is marked Terminating and the kubelet runs any `preStop` hook. The default grace period is 30 seconds.
  2. If `preStop` is still running when the grace period ends, the kubelet adds a one-off 2-second extension.
  3. Then SIGTERM is sent, or the image's `STOPSIGNAL`. Containers receive it in arbitrary order.
  4. When the grace period expires, SIGKILL is sent (`pod-lifecycle.md:559-604, 636-640`).
- **The `preStop` hook uses the same clock:** "If the preStop hook needs longer … you must modify `terminationGracePeriodSeconds`" (`pod-lifecycle.md:599-602`).
- **Service endpoints:** at the same time, the control plane starts removing the Pod from EndpointSlices. Terminating endpoints always have `ready=false`, so they get no regular traffic. `serving` shows whether the Pod can still serve while draining (`pod-lifecycle.md:606-630`; `concepts/services-networking/endpoint-slices.md:102-117`).
- **Is 30 seconds enough?** No; nothing guarantees long requests will finish. [N] The value must cover `preStop` plus the longest request you need to complete.
- **Evictions:** an evicted Pod also gets its full `terminationGracePeriodSeconds` (`disruptions.md:143-145`).

### 5. CPU and memory requests and limits

- **CPU limit [G]:** enforced by throttling, as a hard limit (`concepts/configuration/manage-resources-containers.md:43-46`).
- **Memory limit [G]:** enforced reactively by OOM kill, and only under memory pressure. A container may briefly exceed it (`manage-resources-containers.md:48-54`).
- **HPA and CPU requests:** if any container lacks a CPU request, CPU utilization "will not be defined and the autoscaler will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:99-102`).
  - Utilization is usage divided by request. It is summed across containers, so one hot container can be hidden (`horizontal-pod-autoscale.md:257-281`).
  - **Required [P]:** every container needs a CPU request.

### 6. HPA behaviour with missing metrics and not-ready Pods

- **Ignored and set-aside Pods:**
  - Pods being deleted are ignored and failed Pods are discarded.
  - Pods with missing metrics are set aside.
  - For CPU, Pods that are not yet ready, or whose latest metric predates readiness, are also set aside (`horizontal-pod-autoscale.md:155-170`).
- **Recalculation:** missing Pods are assumed to use 100% of the target when scaling down and 0% when scaling up. Not-ready Pods count as 0% for scale-up.
  - If the result reverses direction or falls within the tolerance (default 0.1), no scaling happens (`horizontal-pod-autoscale.md:131-197`).
  - The CPU initialization period is 5 minutes and the initial readiness delay is 30 seconds (`horizontal-pod-autoscale.md:172-185`). Both matter for slow startup.
- **Default scaling behaviour:**
  - Scale-down stabilization is 300 seconds; scale-down may remove up to 100% of Pods per 15 seconds.
  - Scale-up has no stabilization window and is limited to 4 Pods or 100% per 15 seconds, whichever is more (`horizontal-pod-autoscale.md:457-486`).
  - So scaling can differ from the raw ratio. The status still reports the original average (`horizontal-pod-autoscale.md:199-202`).

### 7. Replacing default-allow networking

- **Isolation rules [G]:**
  - A Pod is isolated for ingress or egress only when a policy that selects it lists that direction in `policyTypes`.
  - An isolated Pod only allows what the union of its policies allows; policies are additive.
  - Ingress isolation still allows traffic from the Pod's own node (`concepts/services-networking/network-policies.md:59-77`).
- **Both ends must allow a connection:** "both the egress policy on the source pod and the ingress policy on the destination pod" (`network-policies.md:79-81`).
- **Recommendation [C]:**
  - Add a default-deny policy for ingress and egress in the namespace (`network-policies.md:236-262`).
  - Allow ingress only from known clients on the API port.
  - Allow egress only to the database.
  - **DNS (Inference, not explicit in the docs I found):** egress isolation blocks DNS unless it is allowed explicitly, so allow DNS to the cluster DNS Pods.
- **Address rewriting:** `ipBlock` behaviour under address rewriting depends on the implementation (`network-policies.md:190-203`).
- **CNI support [P]:** "Creating a NetworkPolicy resource without a controller that implements it will have no effect" (`network-policies.md:47-49`). `endPort` also needs plugin support (`network-policies.md:301-307`).

### 8. Is base64 enough for Secrets?

No.
- [G] Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them (`concepts/configuration/secret.md:35-41`). The `data` values are just base64-encoded strings (`secret.md:322-324`).
- **Encryption at rest [P]:** enable it through `EncryptionConfiguration` (`tasks/administer-cluster/encrypt-data.md:426-446`), then confirm the `k8s:enc:` prefix in etcd (`encrypt-data.md:574-579`). It only applies to Secrets written after it is enabled (`tasks/administer-cluster/kms-provider.md:341-344`). Note that an `identity` provider listed first disables encryption (`encrypt-data.md:677-709`).
- **Least-privilege RBAC** for Secrets (`secret.md:43-48`).
- **Pod creation is Secret access:** anyone who can create Pods, or a Deployment, in a namespace can read every Secret there and act as any service account in it (`secret.md:38-40`; `concepts/security/rbac-good-practices.md:102-120`).
- **Git:** remove raw Secrets from Git. Consider an external secret store provider (`secret.md:48`).

### 9. Storage reclaim policy

- **What reclaim policy a PV gets [G]:** dynamically provisioned PVs take the StorageClass `reclaimPolicy` when they are created. The default is `Delete`. Manually created PVs keep the policy they were given (`concepts/storage/storage-classes.md:128-135`).
- **Changing the StorageClass:** the docs say existing PVs "must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). Inference: editing the class does not change PVs that already exist.
- **Delete:** deleting the PVC removes both the PV and the underlying storage asset (`persistent-volumes.md:203-206`).
- **Retain:** the PV becomes Released and the data stays. Cleanup is manual (`persistent-volumes.md:187-199`).
- **StatefulSet deletion and scale-down:** these are separate from PVC deletion. `persistentVolumeClaimRetentionPolicy` has `whenDeleted` and `whenScaled`, both defaulting to `Retain`, so the PVCs remain. Only a deleted PVC triggers the PV's reclaim policy (`reference/kubernetes-api/workload-resources/stateful-set-v1.md:132-145`).
- **Recommendation [C]:** use `Retain` for database volumes.

### 10. Prioritized rollout and validation checklist

1. **Secrets:** remove Secrets from Git, enable and verify encryption at rest, and restrict Secret access and Pod creation through RBAC (Q8).
2. **Networking:** confirm the CNI plugin enforces NetworkPolicy, then apply default-deny plus allow rules for clients, the database and DNS. Test both ends of each connection (Q7).
3. **Storage:** set `Retain` on the StorageClass and patch existing PVs (Q9).
4. **Resources:** set CPU requests on every container, plus memory limits. Decide whether to set CPU limits, given throttling (Q5).
5. **Probes:** add a startup probe sized to measured startup time, plus readiness and liveness probes (Q3).
6. **Termination:** add a `preStop` hook and set the grace period to `preStop` time plus the longest request (Q4).
7. **Rollout:** `maxUnavailable: 0` and `maxSurge: 1`; keep `minAvailable: 5` with `AlwaysAllow` (Q1).
8. **Zone spread:** spread with `maxSkew: 1` (Q2).
9. **HPA:** set `minReplicas` of 6 or more so the PDB arithmetic still holds (Inference). Tune scaling behaviour (Q6).
10. **Test:** run a drain, a rollout and a zone-loss game day.

**Limits these documents do not guarantee, which need validation:**
- Whether long requests finish within the grace period (`pod-lifecycle.md:599-602`).
- Capacity when a zone is lost: with `DoNotSchedule`, Pods may stay Pending, and a PDB cannot prevent involuntary loss (`disruptions.md:130-131`).
- Whether the CNI plugin actually enforces policies (`network-policies.md:47-49`).
- Whether eviction tooling honours the PDB (`disruptions.md:61-65`).
- HPA reaction time given the 5-minute CPU initialization period.
- Database connection limits when replicas surge. The documents cover none of this.