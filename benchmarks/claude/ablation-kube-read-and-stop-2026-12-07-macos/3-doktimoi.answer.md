# Decision memo: production review of the API Deployment (Kubernetes v1.32 docs)

**Verdict:** Don't approve the design as proposed. The PDB, the rollout settings, the networking and the handling of Secrets each have a documented gap. Spread, probes, termination and autoscaling depend on choices and limits these docs don't settle. Paths below are relative to the docs folder. A claim marked **[Inference]** is my reasoning, not text from the docs.

---

**1. PDB `minAvailable: 5`**

- **Node failure:** not protected. Involuntary disruptions "cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:129-130`). Hardware failure, a VM disappearing and a network partition are all involuntary (`disruptions.md:21-34`).
- **Node drain:** protected, as long as the drain goes through the Eviction API. `kubectl drain` evicts Pods, and an eviction can be refused and retried (`disruptions.md:107-116`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:61-64`). A healthy Pod is one whose Ready condition is True (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:81-93`). With the default `IfHealthyBudget` policy, Pods in CrashLoopBackOff can block a drain. The docs recommend `AlwaysAllow` (`disruptions.md:138-141`; `tasks/run-application/configure-pdb.md:242-278`).
- **Rolling update:** not protected. Deployments "are not limited by PDBs when doing rolling upgrades"; the workload's own spec controls this (`disruptions.md:132-136`). With `maxUnavailable: 2`, availability can fall to 6−2 = 4 (`concepts/workloads/controllers/deployment.md:1191-1201`).
- **Recommendation:** set `maxUnavailable: 0` and `maxSurge: 1` (or 2). The two cannot both be 0 (`deployment.md:1194-1209`). Surge Pods use extra capacity, and terminating Pods are not counted as available (`deployment.md:327-332`).
- **[Inference]** With 6 replicas, `minAvailable: 5` allows one voluntary eviction at a time. If the HPA scales down to 5, it allows none, so drains stall. Consider `maxUnavailable: 1` on the PDB instead.

**2. Spreading across zones**

- **Fields:** set `topologyKey: topology.kubernetes.io/zone`. Nodes with the same value of that label form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:117-121`).
  - `maxSkew` is the largest allowed difference from the global minimum (`:82-93`).
  - `DoNotSchedule` (the default) leaves the Pod Pending if the constraint can't be met (`:123-125`, `:292-295`).
  - `ScheduleAnyway` only prefers lower skew, and that preference is weighed against other scoring (`:350-354`).
- **Recommendation:** `maxSkew: 1`, zone key, a `labelSelector`, and `matchLabelKeys: [pod-template-hash]` so the spread is computed per rollout revision (`:150-160`).
- **Zone outage:** the 2 Pods in that zone are lost, which is an involuntary disruption, so 4 remain. `minAvailable: 5` is broken and the PDB can't prevent it.
- **Limits the docs state:**
  - Replacement Pods can stay Pending under `DoNotSchedule`.
  - The scheduler only knows zones that currently have nodes (`:614-619`).
  - Constraints are not re-checked when Pods are removed, so a scale-down can leave the spread uneven (`:607-608`).
- **[Inference]** `minDomains: 3` makes the global minimum 0 when fewer than 3 zones are eligible (`:107-113`). That blocks Pods from piling into the surviving zones, but it also leaves them Pending.

**3. Probes for slow startup**

- **Startup probe:** use the same check as liveness, with `failureThreshold × periodSeconds` covering the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-318`). Example: 30 × 10 s = 300 s. If it never succeeds, the container is killed and its `restartPolicy` applies (`:342-347`).
- **When the other probes start:** "all other probes are disabled if a startup probe is provided, until it succeeds" (`concepts/workloads/pods/pod-lifecycle.md:494-498`).
- **When traffic stops:** when readiness fails, the Pod's IP is removed from the Service endpoints (`pod-lifecycle.md:487-492`).
- **When the container restarts:** when liveness fails, the kubelet kills the container (`:482-485`).
- **Liveness settings:** give liveness a higher `failureThreshold` than readiness, so the Pod is marked not-ready before it is killed (`configure-liveness-readiness-startup-probes.md:22-24`). Liveness should only detect failures the app can't recover from (`:37-41`).

**4. Termination**

- **Order:**
  1. The Pod is marked Terminating.
  2. The `preStop` hook runs, inside a grace period that defaults to 30 s.
  3. If `preStop` overruns, the kubelet grants one extra 2 s.
  4. TERM is sent to PID 1 in each container (`pod-lifecycle.md:584-605`).
  5. When the grace period expires, SIGKILL is sent (`:636-640`).
- **The `preStop` hook uses up the grace period.** If it needs longer, you must raise `terminationGracePeriodSeconds` (`:599-602`).
- **Service endpoints:** at the same time, the endpoint stays in the EndpointSlice but is marked terminating, with `ready=false` and `serving` showing actual readiness (`:612-632`; `concepts/services-networking/endpoint-slices.md:86-117`).
- **Is 30 s guaranteed to finish requests?** No. Nothing in the docs guarantees that long requests finish. Measure the longest request duration plus drain time, and set the grace period above that. Eviction respects `terminationGracePeriodSeconds` (`disruptions.md:143-145`).

**5. Resources**

- **CPU limit:** enforced by throttling; it is a hard limit (`concepts/configuration/manage-resources-containers.md:43-46`).
- **Memory limit:** enforced reactively by OOM kills, and only when the kernel detects memory pressure (`:48-53`).
- **Limit without a request:** the limit is copied as the request (`:63-67`).
- **Security guidance:** CPU limits "can have unintended effects on auto-scaling" (`concepts/security/security-checklist.md:142-148`). A memory limit above the request "can expose the whole node to OOM issues" (`:150-152`).
- **HPA:** utilization is measured against the request. If any container lacks a request, "CPU utilization for the Pod will not be defined and the autoscaler will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).
- **Recommendation:** set CPU requests on every container, and set memory request equal to memory limit. Adding a CPU limit is a choice to validate under load.

**6. HPA behavior**

- **Basic formula:** desired = ceil(current × ratio). No action is taken within the 0.1 tolerance (`horizontal-pod-autoscale.md:133-148`).
- **Pods excluded:** Pods being deleted and failed Pods are ignored. Pods missing metrics, and Pods not yet ready (when scaling on CPU), are set aside (`:154-165`).
- **"Not yet ready" timing:** controlled by `--horizontal-pod-autoscaler-initial-readiness-delay` (default 30 s) and `--horizontal-pod-autoscaler-cpu-initialization-period` (default 5 min) (`:167-178`).
- **Missing metrics:** assumed to be 100% of target on a scale-down and 0% on a scale-up. Not-yet-ready Pods count as 0% on a scale-up. If that reverses the scale direction or lands within tolerance, nothing happens. Status still reports the raw average (`:183-202`).
- **Downscale stabilization:** the default window is 300 s. The HPA uses the highest desired state from that window (`:433-453`, `:455-486`).
- **Scale-up limits:** at most 100% or 4 Pods per 15 s.
- **Metrics prerequisite:** Metrics Server must be installed separately (`:114-118`).

**7. Least-privilege networking**

- **Prerequisite:** NetworkPolicy needs a network plugin that implements it. Otherwise the policies "will have no effect" (`concepts/services-networking/network-policies.md:45-49`; `concepts/security/multi-tenancy.md:232-234`).
- **How isolation works:** Pods are non-isolated by default. Ingress and egress isolation are declared separately. Policies are additive, as a union (`network-policies.md:51-76`). A connection needs both the source's egress and the destination's ingress to allow it (`:78-80`).
- **Plan:**
  1. Default-deny ingress and egress (`:255-262`).
  2. Allow DNS (`multi-tenancy.md:216-221`).
  3. Allow ingress to the API only from the ingress or client Pods.
  4. Allow egress from the API only to the database's Pods or `ipBlock`.
  5. Allow ingress to the database from the API.
- **Caveat:** whether source IPs are rewritten before policy is evaluated depends on the implementation (`network-policies.md:192-203`).

**8. Secrets**

- **Base64 is not protection.** Secrets are "stored unencrypted" in etcd by default. Anyone with API or etcd access can read them. Anyone who can create Pods or Deployments in the namespace can read any Secret there (`concepts/configuration/secret.md:35-52`).
- **Required steps:**
  - Enable encryption at rest (`tasks/administer-cluster/encrypt-data.md:11-17`). Prefer KMS: a raw key in the config "only moderately improves" security (`:356-367`).
  - Apply least-privilege RBAC.
  - Remember that workload creation implicitly grants access to Secrets and to every ServiceAccount in the namespace (`concepts/security/rbac-good-practices.md:100-120`).
- **Git:** remove the base64 Secrets from Git.

**9. Storage reclaim policy**

- **Retain:** the PV survives deletion of the PVC and is "released". Cleanup and deleting the storage asset are manual (`concepts/storage/persistent-volumes.md:178-197`).
- **Delete:** removes both the PV and the external storage asset (`:201-210`).
- **Defaults:** dynamically provisioned PVs inherit the class's `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:126-135`). Existing PVs "must be edited or patched after it is created" (`persistent-volumes.md:207-210`).
- **[Inference]** Changing the StorageClass therefore doesn't change PVs that already exist. Patch each database PV to `Retain`.
- **StatefulSets:** deleting or scaling down a StatefulSet does not delete its volumes by default (`concepts/workloads/controllers/statefulset.md:52-54`). `persistentVolumeClaimRetentionPolicy` applies only when the StatefulSet is deleted or scaled down, not on node failure, and both settings default to Retain (`:387-422`).
- **PVCs:** deleting a PVC can delete the volume, depending on the reclaim policy (`tutorials/stateful-application/cassandra.md:241-246`). A PVC still in use is kept until no Pod uses it (`persistent-volumes.md:132-136`).

**10. Prioritized checklist**

1. Move Secrets out of Git, enable KMS encryption at rest, and audit RBAC and who can create Pods (Q8).
2. Patch the database PVs to `Retain` and confirm the StorageClass default (Q9).
3. Confirm the network plugin enforces NetworkPolicy, then apply default-deny, DNS, API and database rules, and test both ends of each connection (Q7).
4. Rollout: `maxUnavailable: 0`, `maxSurge: 1`. PDB: `maxUnavailable: 1` with `AlwaysAllow` (Q1).
5. Add a zone spread constraint and test a zone drain (Q2).
6. Add a startup probe sized from measured startup time; readiness and liveness thresholds (Q3).
7. Set the grace period and `preStop` from measured request durations; check `serving` endpoints (Q4).
8. Set CPU requests on all containers, memory request equal to limit, and decide on a CPU limit (Q5).
9. Install Metrics Server and set HPA `minReplicas` at or above the PDB floor plus one (Q6).

**Limits that still need validation (not guaranteed by these docs):**

- The longest request time against the grace period, and whether the load balancer or client honors `serving` endpoints.
- Capacity to survive losing a zone (4 of 6 Pods), and enough spare capacity for surge Pods.
- Whether the network plugin supports and enforces NetworkPolicy, and whether IPs are rewritten before policy.
- Whether the storage driver supports Delete or Retain as expected, and database failover behavior. The docs here say nothing about the database itself.
- That every automated drain or scale-down tool uses the Eviction API.