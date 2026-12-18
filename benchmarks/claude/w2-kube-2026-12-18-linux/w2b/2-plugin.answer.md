# Decision memo: six-replica API on Kubernetes v1.32

**Verdict:** Don't approve the design as proposed. Three parts work against the goal. The rollout setting (`maxUnavailable: 2`) conflicts with the PDB intent (`minAvailable: 5`). Secrets are only base64-encoded and kept in Git. Networking is default-allow. A 30-second grace period and the default storage reclaim behavior are also unproven for this workload. All paths below are relative to `docs/`.

## 1. Does the PDB keep five replicas available?

**No in all three cases.** The PDB does not promise that 5 Pods are always up.
- **Guarantee:** An eviction is allowed only if `minAvailable` Pods stay available afterward (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:70-72`). The docs also say directly that a budget "does not truly guarantee" that number. It protects only against voluntary evictions (`tasks/run-application/configure-pdb.md:148-155`).
- **Node failure:** This is an involuntary disruption (`concepts/workloads/pods/disruptions.md:26-34`). A PDB cannot prevent it, although it still counts against the budget (`disruptions.md:130-131`). With 6 replicas and one zone down, you can drop to 4 or fewer.
- **Node drain:** A drain uses the eviction API, so the PDB applies. With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time. Evicted Pods still get their termination grace period (`disruptions.md:133-145`). The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy so a stuck Pod doesn't block the drain (same lines). If `minAvailable` equals the replica count, the drain never finishes (`configure-pdb.md:157-161`). That would happen if the HPA scales down to 5 replicas.
- **Rolling update:** Deployments "are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With `maxUnavailable: 2`, the rollout can go down to 4 available Pods (`concepts/workloads/controllers/deployment.md:1191-1199`).
- **Recommendation (a configuration choice):** Use `maxUnavailable: 0` and `maxSurge: 1`. `maxUnavailable` may be 0 only when `maxSurge` is not 0 (same lines). Expect extra Pods and extra resource use while old Pods are terminating (`deployment.md:327-332`). Also set the HPA `minReplicas` above 5, or express the PDB as a percentage. That is inference from the drain behavior above.

## 2. How should replicas be spread across zones?

- **maxSkew** is required and must be greater than 0.
  - With `DoNotSchedule`, it is the largest allowed gap between a zone's Pod count and the global minimum.
  - With `ScheduleAnyway`, the scheduler only gives higher priority to placements that reduce skew (`concepts/scheduling-eviction/topology-spread-constraints.md:78-93`).
- **topologyKey:** Only nodes that carry that label count. Nodes without it are skipped (`topology-spread-constraints.md:290-295`).
- **DoNotSchedule vs ScheduleAnyway:** `DoNotSchedule` leaves a Pod Pending if the constraint can't be met (`:290-295`). `ScheduleAnyway` always schedules the Pod, and its preference is weighed together with other scoring (`:350-354`).
- **Recommendation:** Use `maxSkew: 1` with `topologyKey` set to the zone label.
- **When a zone is unavailable:**
  - With `DoNotSchedule`, replacement Pods may stay Pending.
  - Spread is not re-checked when Pods are removed, so the docs point to a Descheduler for rebalancing (`:607-623`).
  - The scheduler only knows about zones that currently have nodes. A node pool scaled to zero is invisible to it (same lines).
  - Which mode to pick during a zone outage is something to test, not something the docs settle.

## 3. Which probes fit a slow startup?

- **Startup probe:** Set `failureThreshold × periodSeconds` to cover the worst-case startup time. For example, 30 × 10 gives 300 s. If the probe never succeeds, the container is killed and handled by `restartPolicy` (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313-347`).
- **When the other probes begin:** All other probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:476-500`). Their `initialDelaySeconds` count starts only after that (`configure-liveness-readiness-startup-probes.md:398-402`).
- **When traffic stops:** A failing readiness probe removes the Pod's IP from the Service endpoints. Readiness defaults to `Failure` before the initial delay (`pod-lifecycle.md:476-500`).
- **When a container restarts:** A failing liveness probe makes the kubelet kill the container (same lines).
- **Recommendation:** Use the same endpoint for liveness and readiness, with a higher `failureThreshold` for liveness. The Pod is then marked not-ready for a while before it is killed (`configure-liveness-readiness-startup-probes.md:19-21`).

## 4. Termination order

The documented sequence (`pod-lifecycle.md:566-640`):
1. The Pod is marked Terminating and the grace-period clock starts. The default is 30 s.
2. `preStop` runs. If it is still running when the grace period ends, the kubelet grants a one-off 2 s extension.
3. SIGTERM (or the image's STOPSIGNAL) is sent. Containers receive it in arbitrary order.
4. In parallel, the control plane evaluates removing the Pod from EndpointSlices.
   - Terminating endpoints stay listed with `ready: false`, so load balancers stop sending regular traffic.
   - The `serving` condition shows the Pod's actual readiness, for connection draining (`concepts/services-networking/endpoint-slices.md:102-117`).
5. When the grace period expires, SIGKILL is sent.

`preStop` time counts against the grace period. If it needs longer, you must raise `terminationGracePeriodSeconds`.

**30 seconds is not guaranteed to finish requests.** The docs only define the deadline. Whether long requests finish within it has to be measured.

## 5. CPU, memory, and HPA

- A container may use more than its request if the node has spare capacity (`concepts/configuration/manage-resources-containers.md:29-61`).
- **CPU limits** are enforced by throttling and are a hard ceiling.
- **Memory limits** are enforced reactively by the OOM killer, only when the kernel detects memory pressure (same lines).
- **Missing CPU requests:** If any container lacks a CPU request, CPU utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:99-102`). Utilization targets are a percentage of requested CPU (`reference/kubernetes-api/workload-resources/horizontal-pod-autoscaler-v1.md:92`).
- **Requirement:** Every container needs a CPU request.

## 6. HPA behavior

- **Basic formula:** The HPA computes `desired = ceil(current × ratio)` and skips scaling within a 0.1 tolerance. Pods that are being deleted are ignored, and failed Pods are discarded (`horizontal-pod-autoscale.md:129-160`).
- **Missing metrics and not-ready Pods:** Pods with missing metrics are set aside. For CPU, not-yet-ready Pods are also set aside (`:160-165`). Readiness is judged using a 30 s initial-readiness delay and a 5-minute CPU initialization period (`:167-178`).
- **Dampened scale-up:** On scale-up, not-ready Pods are assumed to use 0%. The ratio is then recomputed, and no action is taken if the direction reverses or the result is within tolerance. The HPA status still reports the *original* average (`:188-202`). This is why actual scaling can differ from the raw ratio.
- **Defaults:** Scale-down uses a 300 s stabilization window. Scale-up has no window and adds at most 100% or 4 Pods every 15 s (`:457-486`).
- **Inference:** A slow-starting app will look under-utilized while new Pods warm up.

## 7. Least-privilege networking

- **Isolation:** A Pod becomes isolated for ingress or egress only when some policy selects it with that `policyTypes` entry. Allowed rules from different policies combine additively, and reply traffic is implicitly allowed (`concepts/services-networking/network-policies.md:59-73`).
- **Both ends:** A connection needs both the source Pod's egress rules and the destination Pod's ingress rules to allow it (`:79-81`).
- **Default deny:** Start with a deny-all policy for ingress and egress (`:256-262`). Then add:
  - ingress from the client/ingress tier to the API port;
  - egress from the API to the database;
  - ingress on the database side.
- **DNS:** Cluster DNS is the `kube-dns` Service in `kube-system` on 53/UDP and 53/TCP (`tutorials/services/connect-applications-service.md:223-232`). Egress to it must be allowed explicitly. The docs I retrieved give no NetworkPolicy example for DNS, so this is inference.
- **Prerequisite:** You need a network plugin that implements NetworkPolicy. Without one, policies have no effect (`network-policies.md:47-49`).

## 8. Secrets

**Base64 is not enough.** Base64 values are "obscured but not secret" (`concepts/configuration/secret.md:305-307`). Secrets are stored unencrypted in etcd by default. Anyone authorized to create a Pod, or indirectly a Deployment, in the namespace can read any Secret there (`secret.md:35-48`).

Required steps (same lines):
- Turn on encryption at rest (`tasks/administer-cluster/encrypt-data.md:12-19`). This also protects etcd backups (`tasks/administer-cluster/securing-a-cluster.md:253-265`).
- Use least-privilege RBAC.
- Restrict Pod-creation rights, not just read access to Secrets.
- Consider an external secret store.

Plain Secret manifests in Git are equally exposed. This is inference.

## 9. Storage reclaim policy

- **Where the policy comes from:** Dynamically provisioned PVs inherit the StorageClass `reclaimPolicy`, which defaults to `Delete` (`concepts/storage/storage-classes.md:128-135`).
- **Changing it on existing PVs:** For PVs that already exist, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). Inference: changing the StorageClass later does not update PVs that already exist. The docs here don't state that outright.
- **Delete vs Retain:**
  - `Delete` removes both the PV object and the backing storage asset (`:203-210`).
  - `Retain` leaves the PV in a "released" state, and an administrator must clean it up by hand (`:187-199`).
- **PVC deletion vs StatefulSet deletion/scaling:**
  - Deleting a PVC triggers the reclaim policy.
  - Deleting or scaling down a StatefulSet does *not* delete its volumes (`concepts/workloads/controllers/statefulset.md:47-64`). The optional `persistentVolumeClaimRetentionPolicy` changes this (`:391-398`, `reference/kubernetes-api/workload-resources/stateful-set-v1.md:143-145`). That page says the field requires the `StatefulSetAutoDeletePVC` feature gate. I did not check whether that requirement still applies in v1.32.
  - A replacement Pod after a node failure keeps its existing PVC (`statefulset.md:417-421`).
- **Recommendation:** Use `Retain` for the database data.

## 10. Prioritized rollout and validation checklist

1. **Secrets:** Turn on encryption at rest. Tighten RBAC, including who can create Pods. Remove plain Secrets from Git.
2. **Storage:** Set `Retain` on the database PVs, patching existing PVs individually. Confirm what the StatefulSet's PVC retention does.
3. **Rollout:** Use `maxUnavailable: 0` and `maxSurge: 1`. Set HPA `minReplicas` above the PDB minimum. Use the `AlwaysAllow` unhealthy-Pod eviction policy.
4. **Probes:** Add a startup probe sized to the measured worst-case startup, plus readiness and liveness probes.
5. **Termination:** Add a `preStop` drain and set `terminationGracePeriodSeconds` to at least the longest request plus the drain time.
6. **Resources:** Set CPU and memory requests on every container, and set memory limits.
7. **Zone spread:** Use topology spread constraints with `maxSkew: 1`.
8. **Networking:** Apply default-deny, then allow the specific flows, after confirming the CNI enforces policy.
9. **Test in staging:** drain a node, run a rollout, kill a zone, and run a load spike.

**Limits these documents do not guarantee (they need application or cluster validation):**
- Whether long requests finish within the grace period. The docs only define the deadline.
- Whether the CNI actually enforces NetworkPolicy, and whether DNS egress works.
- Whether there is enough capacity to reschedule a lost zone's Pods under the chosen spread mode. Node autoscaler awareness of all zones is also a separate requirement.
- Whether the storage driver supports `Delete`/`Retain` as expected and whether volumes can follow Pods across zones.
- Whether startup time stays within the startup probe budget.
- Whether the database itself tolerates connections dropping during failover.