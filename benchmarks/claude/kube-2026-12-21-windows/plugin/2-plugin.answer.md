# Decision memo: API Deployment production design (Kubernetes v1.32 docs)

**Verdict:** Do not approve the design as proposed. Five settings need to change: the PDB/rollout pairing, the 30-second grace period (until it is measured), default-allow networking, Secrets committed to Git, and the default `Delete` reclaim policy for the database volume. All paths are under `docs/`.

## 1. Does the PDB guarantee five replicas?

No, not in any of the three cases.

- **Node failure (involuntary).** PDBs "cannot be prevented by PDBs; however they do count against the budget" (`concepts/workloads/pods/disruptions.md:130-131`). Hardware failure, kernel panic and network partition are listed as involuntary (`disruptions.md:26-34`). A node with two of your Pods failing leaves four.
- **Node drain (voluntary).** The PDB only applies when tools call the Eviction API (`disruptions.md:107-109`). With `minAvailable: 5` of 6, only one eviction is allowed at a time. Setting `minAvailable` equal to the replica count would block a drain forever (`tasks/run-application/configure-pdb.md:157-161`). By default, a drain waits for unhealthy Pods to become healthy. The docs recommend `AlwaysAllow` as the unhealthy-Pod eviction policy (`disruptions.md:138-141`).
- **Rolling update.** Deployments "are not limited by PDBs when doing rolling upgrades"; failures during updates are handled by the workload's own spec (`disruptions.md:133-136`). With `maxUnavailable: 2`, availability can drop to 4, which contradicts the PDB's intent.

**Recommendation (configuration choice):** use `maxUnavailable: 0` and `maxSurge: 1` (or 25%). `maxUnavailable` can be 0 only when `maxSurge` is not 0. The defaults are 25% for both; percentages round down for `maxUnavailable` and up for `maxSurge` (`concepts/workloads/controllers/deployment.md:1189-1212`). Keep `minAvailable: 5` and add `unhealthyPodEvictionPolicy: AlwaysAllow`.

## 2. Spreading replicas across zones

- **topologyKey:** the node label that defines a domain. Nodes with the same value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:116-121`). Use `topology.kubernetes.io/zone`.
- **maxSkew:** with `DoNotSchedule`, the maximum allowed difference from the global minimum (`topology-spread-constraints.md:83-93`). Use `maxSkew: 1` to get 2/2/2.
- **DoNotSchedule vs. ScheduleAnyway:**
  - `DoNotSchedule` is the default and refuses to place a Pod that would break the constraint.
  - `ScheduleAnyway` still places the Pod, just preferring lower skew (`topology-spread-constraints.md:123-126`). That preference is "jointly normalized" with other scheduling priorities (`topology-spread-constraints.md:350-354`).
- **minDomains:** works only with `DoNotSchedule`. If fewer eligible domains exist than `minDomains`, the global minimum is treated as 0 (`topology-spread-constraints.md:95-115`).
- **When a zone is unavailable:** this is inference, not a documented statement. With `DoNotSchedule` and `minDomains: 3`, replacement Pods can stay Pending rather than pile into the two surviving zones. With `ScheduleAnyway`, they land in the surviving zones. Choose explicitly: strict balance or capacity during the outage. Also apply the constraint to the surge Pods.

## 3. Probes for slow startup

- **Startup probe:** "All other probes are disabled if a startup probe is provided, until it succeeds." If it fails, the kubelet kills the container and the restart policy applies (`concepts/workloads/pods/pod-lifecycle.md:492-498`). Size `failureThreshold × periodSeconds` to the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-318`). The documented example is 30 × 10 s, which allows 300 s (`configure-liveness-readiness-startup-probes.md:322-340`).
- **Readiness probe (when traffic stops):** a failure removes the Pod's IP from Service endpoints. Readiness defaults to `Failure` before the initial delay (`pod-lifecycle.md:485-490`). It does not restart the container.
- **Liveness probe (when the container restarts):** a failure kills the container (`pod-lifecycle.md:479-483`).
- **Recommendation:** point readiness at a check that knows whether the database connection works. Point liveness at a cheap check of the process itself, so a database outage does not trigger a restart storm. That split is a design inference, not a documented rule.

## 4. Termination order

The documented sequence:

1. The Pod is marked Terminating with its grace period (`pod-lifecycle.md:584-590`).
2. `preStop` runs inside the container. The default grace period is 30 s. If the hook is still running when the grace period ends, the kubelet grants one 2-second extension. If the hook needs longer, you must raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:592-602`).
3. TERM is sent to PID 1, at different times and in arbitrary order across containers (`pod-lifecycle.md:604-611`).
4. At the same time, the control plane evaluates removing the Pod from EndpointSlices. Terminating endpoints are kept, but with `ready=false`, so load balancers stop using them for regular traffic. The `serving` condition shows actual readiness during termination (`pod-lifecycle.md:613-636`; `concepts/services-networking/endpoint-slices.md:88-89,104-106`).
5. When the grace period expires, `SIGKILL` goes to any remaining process (`pod-lifecycle.md:640-643`).

Evictions honor the grace period (`disruptions.md:143-145`).

**Is 30 seconds enough?** It is not guaranteed. The clock covers `preStop` and the drain together, and nothing waits for requests to finish. Set the grace period above the longest request time plus any `preStop` delay, and measure it.

## 5. Resources

- **CPU limit:** enforced by throttling and is a hard cap (`concepts/configuration/manage-resources-containers.md:43-46`).
- **Memory limit:** enforced reactively by OOM kills, only when the kernel detects memory pressure. A container can exceed its limit briefly (`manage-resources-containers.md:48-53`). In short: going over the CPU limit slows the app; going over the memory limit can kill it.
- **HPA impact:** if any container lacks a CPU request, CPU utilization "will not be defined and the autoscaler will not take any action" (`tasks/run-application/horizontal-pod-autoscale.md:99-102`). CPU requests on every container, sidecars included, are a prerequisite for this design.

## 6. HPA behaviour

- **Missing metrics:** Pods without metrics are set aside and used later to adjust the final scaling amount (`horizontal-pod-autoscale.md:160-161`).
- **Not-ready Pods:** when scaling on CPU, Pods that are not yet ready, or whose metric predates readiness, are also set aside (`horizontal-pod-autoscale.md:163-165`). On scale-up, not-ready Pods are assumed to use 0%, which dampens the scale-up.
- **Why scaling differs from the raw ratio:** the ratio is recalculated with these adjustments. If it reverses direction or falls within tolerance, nothing happens. The status still reports the original, unadjusted utilization (`horizontal-pod-autoscale.md:188-202`).
- **Defaults:** scale-down stabilization is 300 s. Scale-up has no stabilization window and is capped at the larger of 100% or 4 Pods per 15 s (`horizontal-pod-autoscale.md:461-486`).
- **Consequence for this API:** slow startup means new Pods stay not-ready for a long time, so scale-ups are damped.

## 7. Least-privilege networking

- **Isolation:** a Pod becomes isolated for ingress or egress only when some policy selects it with that type in `policyTypes`. After that, only connections the policies allow get through, plus reply traffic. Rules from multiple policies add together (`concepts/services-networking/network-policies.md:59-73`).
- **Both ends:** a connection needs the source Pod's egress *and* the destination Pod's ingress to allow it (`network-policies.md:79-81`).
- **Plan:**
  - Default-deny ingress and egress in the namespace.
  - Allow ingress from the ingress or gateway Pods.
  - Allow egress to the database Pods on their port, and a matching ingress policy on the database.
  - Allow egress to cluster DNS (an egress rule matching both `to` and `ports`, `network-policies.md:120-122`). The DNS port and selector are not in the retrieved passages, so verify them in your cluster.
- **Prerequisite:** without a network plugin that implements NetworkPolicy, the policies "will have no effect" (`network-policies.md:47-49`).

## 8. Secrets

base64 is encoding, not protection. That is an inference; the docs do not phrase it this way, but nothing in them treats base64 as a security control.

- **Encryption at rest:** Secrets are stored unencrypted in etcd by default (`concepts/configuration/secret.md:35-37`; `tasks/administer-cluster/encrypt-data.md:55-56`). Enable an `EncryptionConfiguration`, and restrict who can read its key file (`encrypt-data.md:417-446`).
- **RBAC and Pod creation:** use least-privilege RBAC. Anyone who can create a Pod, or indirectly a Deployment, in a namespace can read every Secret there (`secret.md:37-47`). Limit create rights on Pods and workloads as tightly as `get` on Secrets.
- **Git:** remove the Secret manifests from Git. The docs do not cover secret-management tooling for Git.

## 9. Storage reclaim policy

- **Existing PVs:** dynamically provisioned PVs get their reclaim policy from the StorageClass when they are created, and the default is `Delete`. Manually created PVs keep the policy they were given (`concepts/storage/storage-classes.md:126-135`). To change an existing PV, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). It follows, but is not stated outright, that changing the class does not change existing PVs. Patch them individually.
- **Retain vs. Delete:**
  - `Retain`: deleting the PVC leaves the PV "released". The data stays, and an admin must clean up and delete the asset manually (`persistent-volumes.md:187-199`).
  - `Delete`: removes both the PV and the external storage asset (`persistent-volumes.md:203-206`).
- **PVC deletion vs. StatefulSet deletion/scaling:** deleting or scaling down a StatefulSet does *not* delete its volumes (`concepts/workloads/controllers/statefulset.md:52-54`). Only the optional `persistentVolumeClaimRetentionPolicy` changes that. It has `whenDeleted` and `whenScaled` settings, defaults to `Retain`, and needs the `StatefulSetAutoDeletePVC` feature gate. It does not apply when a Pod is replaced after a node failure (`statefulset.md:387-420`). Once a PVC is deleted, the PV's reclaim policy decides what happens to the data.
- **Recommendation:** use `Retain` for the database data.

## 10. Prioritized checklist

1. Confirm the network plugin enforces NetworkPolicy. Apply default-deny, then the allow rules for ingress, the database and DNS. Test connectivity both ways.
2. Enable Secret encryption at rest, remove Secrets from Git, and tighten RBAC on Secrets and on Pod/workload creation.
3. Patch the database PVs to `Retain` and set `Retain` on the StorageClass.
4. Set CPU requests on every container, a memory limit, and decide deliberately on a CPU limit, since it throttles.
5. Add the startup probe sized to the worst case, a readiness probe that checks the database, and a separate liveness probe.
6. Set rollout to `maxUnavailable: 0` / `maxSurge: 1`, keep the PDB at `minAvailable: 5`, and add `AlwaysAllow`.
7. Add a zone spread constraint (`maxSkew: 1`) and choose whenUnsatisfiable/minDomains explicitly.
8. Set `preStop` and a grace period larger than the longest request.
9. Rehearse a node drain, a rollout, a node kill and a zone loss. Watch Service endpoints and HPA status.

**Limits these documents do not guarantee; validate them in the app or cluster:**

- Whether the longest requests finish inside the grace period. The docs only promise SIGKILL at expiry.
- Actual worst-case startup time, and so whether the probe thresholds are big enough.
- Spare capacity in the remaining zones during a zone outage, and whether Pending Pods are acceptable.
- How quickly load balancers or kube-proxy stop routing to terminating endpoints.
- How the database handles 6–7 concurrent clients during a surge and reconnects after failover.
- That DNS selectors and ports are correct for your cluster.

The PDB cannot protect against involuntary loss, so capacity planning should assume two Pods can be lost when a node fails.