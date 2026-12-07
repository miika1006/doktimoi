# Decision memo: production review of the six-replica API (Kubernetes v1.32 docs only)

**Verdict:** Do not approve the design as proposed. Five parts need to change first: the PDB/rollout combination, the networking, Secrets handling, the storage reclaim policy and the termination timing. The docs back each finding below. Labels used: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs.

## 1. Does the PDB guarantee five replicas?
No, in all three cases.
- **Node failure:** this is an involuntary disruption. A PDB cannot prevent these, although they still count against the budget **[G]** (`concepts/workloads/pods/disruptions.md:21-35`, `:130-131`).
- **Node drain:** this is voluntary. `kubectl drain` uses the Eviction API, which respects the PDB and retries rejected evictions **[G]** (`disruptions.md:107-116`). With 6 replicas and minAvailable 5, only one Pod can be evicted at a time. Drains can block if replacements can't schedule (`disruptions.md:190-224`). Deleting Pods or Deployments directly bypasses the PDB (`disruptions.md:62-65`).
- **Rolling update:** Deployments "are not limited by PDBs when doing rolling upgrades" **[G]** (`disruptions.md:133-137`). maxUnavailable 2 lets the Deployment go down to 4 available Pods (`concepts/workloads/controllers/deployment.md:1188-1200`).

**Recommendation [C]:** use `maxUnavailable: 0` with `maxSurge: 1` or `2`. Both cannot be 0 at once (`deployment.md:1194-1209`). Terminating Pods are not counted as available, so expect temporary extra resource use (`deployment.md:327-332`). Set the PDB's `unhealthyPodEvictionPolicy: AlwaysAllow` so stuck Pods don't block drains (`disruptions.md:138-141`). The PDB's "intended" count comes from `.spec.replicas` (`disruptions.md:127-129`). Inference: once the HPA changes the replica count, a fixed minAvailable of 5 behaves differently, so check it at minReplicas. Setting minAvailable equal to the replica count would make drains never finish (`tasks/run-application/configure-pdb.md:157-161`).

## 2. Zone spreading
- `topologyKey` names the node label. Each distinct value of that label is one domain **[G]** (`concepts/scheduling-eviction/topology-spread-constraints.md:115-120`).
- `maxSkew` is the largest allowed difference from the global minimum when `DoNotSchedule` is set. With `ScheduleAnyway`, skew only affects node scoring (`:82-93`).
- `DoNotSchedule` (the default) leaves Pods Pending rather than breaking the constraint. `ScheduleAnyway` still places the Pod and prefers lower skew (`:122-125`, `:292-295`).

**Recommendation [C]:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`. Choose `DoNotSchedule` for a strict 2/2/2 split, but expect Pending Pods while a zone is down. Choose `ScheduleAnyway` if you'd rather keep capacity. The built-in default for zones is only maxSkew 5 with ScheduleAnyway (`:536-548`), so you need to set your own constraint.

**[N] / limits:** the docs don't describe what happens when a zone goes down. They do say:
- the constraints aren't re-checked when Pods are removed;
- scale-down can leave the spread unbalanced;
- zones are only known from existing nodes, so a node group scaled to zero isn't counted as a domain (`:605-623`).

## 3. Probes for slow startup
- **Startup probe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`). While a startup probe is defined, all other probes are disabled until it succeeds. If it fails, the kubelet kills the container and the restart policy applies **[G]** (`concepts/workloads/pods/pod-lifecycle.md:493-498`).
- **Liveness probe:** if it fails, the container is killed and restarted (`pod-lifecycle.md:478-483`).
- **Readiness probe:** if it fails, the Pod is removed from Service endpoints, which is when traffic stops. The container is not restarted (`pod-lifecycle.md:485-491`). It runs for the container's whole life, and readiness and liveness don't wait for each other (`configure-liveness-readiness-startup-probes.md:360-367`).

Point liveness at a cheap check that doesn't call the database. That is an inference from the separate restart semantics, not a documented rule.

## 4. Termination order and the 30-second grace period
1. The Pod is marked Terminating. The grace-period countdown starts **before** preStop runs (`reference/kubernetes-api/workload-resources/pod-v1.md:1700-1701`).
2. preStop runs. If it overruns, the kubelet gives one extra 2 seconds (`pod-lifecycle.md:584-601`).
3. SIGTERM is sent to PID 1 (`:603-610`).
4. When the grace period expires, SIGKILL is sent (`:636-640`).

At the same time, the endpoint is kept but marked terminating with `ready=false`. Load balancers stop sending it new regular traffic, and `serving` still reports actual readiness (`pod-lifecycle.md:612-630`, `concepts/services-networking/endpoint-slices.md:86-117`). The default is 30 seconds (`pod-lifecycle.md:595`).

**30 seconds is not guaranteed to finish long requests [N].** Set `terminationGracePeriodSeconds` longer than preStop time plus your longest request (`pod-lifecycle.md:598-601`). Eviction also uses this setting (`disruptions.md:143-145`).

## 5. Resources
- **CPU limits** are enforced by throttling. **Memory limits** are enforced by OOM kills, reactively, under memory pressure **[G]** (`concepts/configuration/manage-resources-containers.md:43-53`).
- If you set a limit but no request, the request is copied from the limit (`:62-66`).
- CPU limits can affect autoscaling in unintended ways. A memory limit above the request can expose the whole node to OOM (`concepts/security/security-checklist.md:143-152`).
- **HPA:** utilization is measured as a percentage of the CPU **request**. If any container lacks a request, utilization is undefined and the HPA takes no action for that metric **[G]** (`tasks/run-application/horizontal-pod-autoscale.md:89-102`).

So: set CPU requests on every container, including sidecars. Set memory requests and limits.

## 6. HPA behaviour
- The formula is `desired = ceil(current × current/target)`, and no scaling happens within the 0.1 tolerance (`horizontal-pod-autoscale.md:129-148`).
- Pods being deleted are ignored, failed Pods are discarded, and Pods missing metrics are set aside (`:153-161`).
- For CPU, Pods that are not yet ready, or whose metric predates readiness, are set aside. The initial readiness delay is 30 s and the CPU initialization period is 5 min (`:163-178`).
- Missing metrics are treated as 100% of target when scaling down and 0% when scaling up. Not-yet-ready Pods count as 0% when scaling up. If the result reverses direction or falls within tolerance, nothing happens (`:183-197`).
- The scale-down stabilization window defaults to 300 s. Scale-up has no window but is limited to 4 Pods or 100% per 15 s (`:455-486`).

Slow startup means new Pods add capacity late. That is why scaling can differ from the raw ratio.

## 7. Least-privilege networking
- **[P]** Policies only work if the network plugin enforces NetworkPolicy. Otherwise they have no effect (`concepts/services-networking/network-policies.md:45-49`).
- Ingress and egress isolation are separate. A Pod becomes isolated in a direction once any policy selects it with that `policyType`. Allow rules add up (they form a union). Replies to allowed traffic are allowed. A connection needs both the source's egress and the destination's ingress to allow it (`:51-81`).
- Start with default-deny for ingress and egress (`:214-222`, `:234-263`). Then allow traffic from the ingress source to the API port, and from the API to the database port.
- Deny rules are only guaranteed for TCP, UDP and SCTP (`:265-279`). `endPort` depends on the CNI (`:300-307`).

**DNS [N]:** the NetworkPolicy page doesn't mention DNS at all (exact search for "DNS" and "53": no match). The kube-dns Service uses 53/UDP and 53/TCP (`tasks/administer-cluster/dns-debugging-resolution.md:158-171`). Inference: default-deny egress will block name resolution unless you add an explicit egress allow to DNS.

## 8. Secrets
Base64 is not protection. Secrets are stored **unencrypted in etcd by default**. Anyone with API or etcd access can read them. Anyone who can create Pods, including indirectly by creating a Deployment, can read every Secret in that namespace **[G]** (`concepts/configuration/secret.md:35-52`).

The docs list these steps:
- encryption at rest;
- least-privilege RBAC;
- limiting which containers can access each Secret;
- external secret stores.

The `identity` provider means no encryption at all, and the encryption config file must be locked down on control-plane hosts (`tasks/administer-cluster/encrypt-data.md:80-98`, `:415-422`). The `edit` role can read Secrets and run Pods as any ServiceAccount, while `view` deliberately leaves Secrets out (`reference/access-authn-authz/rbac.md:667-686`). Remove plaintext Secret manifests from Git (inference: base64 values in Git are effectively plaintext).

## 9. Storage reclaim policy
- Dynamically provisioned PVs take their reclaim policy from the StorageClass when they are created. It defaults to `Delete` (`concepts/storage/storage-classes.md:126-132`).
- Changing the class doesn't fix existing PVs: "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:201-210`). Inference: a changed StorageClass only affects new PVs. The linked task page isn't in this corpus.
- **Retain:** deleting the PVC leaves the PV "Released" with its data. Cleanup is manual, and the underlying storage survives deleting the PV (`persistent-volumes.md:185-199`).
- **Delete:** removes both the PV and the external storage (`:201-205`).
- In-use protection delays removing PVCs and PVs that are still in use (`:123-136`).
- **StatefulSets** (relevant to the database, not this Deployment): by default, PVCs are kept on StatefulSet deletion and on scale-down. `persistentVolumeClaimRetentionPolicy` changes only those two events, not node-failure replacement (`concepts/workloads/controllers/statefulset.md:387-422`). The docs say this field needs the `StatefulSetAutoDeletePVC` feature gate. Deleting a PVC still triggers the PV's own reclaim policy.

## 10. Prioritized rollout and validation checklist
1. **Secrets:** enable encryption at rest, re-encrypt existing Secrets, tighten RBAC on Secrets and Pod creation, remove plaintext from Git.
2. **Storage:** check and patch existing PVs to `Retain` where data matters, then set the StorageClass `reclaimPolicy`.
3. **Networking:** confirm the CNI enforces NetworkPolicy. Apply default-deny, then allows for ingress, the database and DNS. Test both directions.
4. **Resources:** add CPU and memory requests. Reconsider CPU limits.
5. **Probes:** add a startup probe sized to measured worst-case startup, plus readiness and liveness probes.
6. **Termination:** set the grace period above preStop time plus the longest request. Add a preStop delay.
7. **Rollout and PDB:** `maxUnavailable: 0`, `maxSurge: 1–2`, PDB minAvailable 5 (checked at HPA minReplicas), `AlwaysAllow` unhealthy-Pod eviction.
8. **Zone spread:** `maxSkew: 1` across zones, choosing DoNotSchedule or ScheduleAnyway on purpose.
9. **Game days:** a test drain, a test rollout and a simulated zone loss.

**Not guaranteed by these docs; validate against the app and cluster:**
- (a) how long requests and connection draining really take, and whether a given grace period is enough;
- (b) real worst-case startup time for the probe thresholds;
- (c) whether the CNI enforces policies (and `endPort`, SCTP);
- (d) whether there is enough spare capacity per zone to absorb a zone outage or a drain;
- (e) that Metrics Server is installed, since it's a separate add-on (`horizontal-pod-autoscale.md:113-117`);
- (f) how the database handles connection churn during scaling and failover;
- (g) whether your storage driver supports `Delete` and how its finalizers behave.