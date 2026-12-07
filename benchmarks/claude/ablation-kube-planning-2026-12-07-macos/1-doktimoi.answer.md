**Decision memo: production review of the API Deployment (Kubernetes v1.32 docs only)**

**Verdict:** Do not approve the design as proposed. Four parts conflict with the documentation: the PDB/rollout pairing, the 30-second grace period, default-allow networking, and plaintext-equivalent Secrets in Git. Citations are `path:lines` under the docs folder. "Inference" marks a conclusion I drew rather than read.

---

**1. PDB guarantees**

- **Node failure: no guarantee.** This is an involuntary disruption. A PDB cannot prevent it, although it does count against the budget (`concepts/workloads/pods/disruptions.md:92-145`). The docs say directly that a budget "does not truly guarantee" the minimum. If a node fails while you are at the minimum, availability drops below it (`tasks/run-application/configure-pdb.md:148-156`).
- **Node drain: yes, within limits.** `kubectl drain` uses the Eviction API, which respects the PDB. Rejected evictions are retried until success or timeout. With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time (`disruptions.md:92-145`). A drain can stall if a replacement cannot be scheduled (`disruptions.md:190-232`). The default unhealthy-pod policy waits for Pods to become healthy, and the docs recommend `AlwaysAllow` (`disruptions.md:138-141`).
- **Rolling update: no guarantee.** Rollout deletions count against the budget, but "Deployment and StatefulSet are not limited by PDBs when doing rolling upgrades" (`disruptions.md:92-145`). With `maxUnavailable: 2`, availability can fall to 4 of 6 (`concepts/workloads/controllers/deployment.md:1189-1199`).
- **Recommendation:** use `maxUnavailable: 0` and `maxSurge: 1` (or 2). `maxUnavailable` may be 0 as long as `maxSurge` is not 0 (`deployment.md:1189-1199`, `1201-1206`). Express the PDB as `maxUnavailable: 1`, which the docs recommend because it follows replica changes (`configure-pdb.md:157-176`). Do not set the PDB to 100%, because then a drain never completes (`configure-pdb.md:157-161`). Inference: surge needs spare capacity, so budget for it.

**2. Zone spreading**

- **What the fields mean:**
  - `topologyKey` is a node label. Each distinct value is one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:76-150`).
  - Under `DoNotSchedule` (the default), `maxSkew` is the largest allowed gap between a domain and the global minimum. Under `ScheduleAnyway`, the scheduler only prefers placements that reduce skew (`:76-150`).
  - With `DoNotSchedule`, a Pod that cannot satisfy the constraint stays Pending (`:262-333`).
- **Recommendation:** `topologyKey: topology.kubernetes.io/zone`, `maxSkew: 1`, plus `labelSelector` and `matchLabelKeys: [pod-template-hash]` so each rollout revision is counted on its own (`:76-160`). Use `DoNotSchedule` for zones and add a hostname constraint with `ScheduleAnyway`.
- **If a zone is unavailable:** with `DoNotSchedule`, replacements for a lost zone's Pods may stay Pending. Inference: you trade capacity for balance.
- **Limits the docs state:**
  - Domains are discovered only from nodes that exist. A node group scaled to zero is not counted (`:605-623`).
  - Scale-down can leave Pods unbalanced (`:605-623`).
  - The built-in default zone constraint is a soft `maxSkew: 5` with `ScheduleAnyway`, which is too loose for six replicas (`:532-578`).

**3. Probes for slow startup**

- **Startup probe:** set `failureThreshold × periodSeconds` to cover the worst-case startup time. The docs' example is 30 × 10 s = 300 s. If it never succeeds, the container is killed and its restart policy applies (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`).
- **When the other probes begin:** all other probes are disabled until the startup probe succeeds (`concepts/workloads/pods/pod-lifecycle.md:474-500`; task page `:1-41`).
- **When traffic stops:** when readiness fails, the Pod's IP is removed from Service endpoints. The container is not restarted.
- **When a container restarts:** when liveness fails, the kubelet kills the container (`pod-lifecycle.md:474-500`).
- **Tuning:** give liveness a higher `failureThreshold` than readiness, so a Pod is marked not-ready before it is killed. Limit liveness to truly unrecoverable states such as deadlock (`probes task :1-41`). The default `failureThreshold` is 3 and `periodSeconds` is 10 (`reference/kubernetes-api/workload-resources/pod-v1.md:2142-2178`).

**4. Termination**

- **Order of events:**
  1. The Pod is marked Terminating with its grace period, and the kubelet runs `preStop`. The default grace period is 30 s. If `preStop` is still running when it expires, the kubelet adds a one-time 2 s extension (`pod-lifecycle.md:584-610`).
  2. The grace-period countdown starts *before* `preStop` runs (`pod-v1.md:1688-1713`).
  3. TERM is sent to PID 1 in each container (`pod-lifecycle.md:584-610`).
  4. Any process still running when the period expires gets SIGKILL (`:636-645`).
- **Service endpoints:** removal starts at the same time as shutdown. Terminating endpoints stay listed with `ready=false`, so load balancers stop sending regular traffic. `serving` shows whether a terminating Pod could still handle requests during draining (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:86-117`).
- **Is 30 s enough?** No. `preStop` time and request draining share the same 30 s. If your longest request (plus `preStop`) can exceed it, raise `terminationGracePeriodSeconds` (`pod-lifecycle.md:584-610`). Not established by the docs: how quickly every proxy and load balancer stops sending traffic.

**5. Resources**

- **CPU limit:** enforced by throttling.
- **Memory limit:** enforced reactively by OOM kills when the kernel detects pressure (`concepts/configuration/manage-resources-containers.md:27-67`).
- **Limit without a request:** the limit is copied into the request (`:27-67`).
- **Side effects:** CPU limits "can have unintended effects on auto-scaling," and a memory limit above the request can expose the node to OOM (`concepts/security/security-checklist.md:138-152`).
- **HPA dependency:** utilization is measured as a percentage of the request. If any container lacks a CPU request, utilization is undefined and the HPA takes no action for that metric (`tasks/run-application/horizontal-pod-autoscale.md:89-121`).
- **Recommendation:** set CPU requests on every container, including sidecars. Set memory requests equal to limits. Validate CPU limits with load tests.

**6. HPA behaviour**

- **Raw ratio:** desired replicas = ceil(current × current/desired). No action is taken when the ratio is within the 0.1 tolerance (`horizontal-pod-autoscale.md:123-165`).
- **What is excluded:** Pods being deleted and failed Pods are ignored. Pods with missing metrics are set aside, and so are not-yet-ready Pods when scaling on CPU (`:123-165`).
- **How the ratio is dampened:**
  - Missing metrics are assumed to be 100% of target on scale-down and 0% on scale-up.
  - Not-yet-ready Pods are assumed to be 0% on scale-up.
  - If the result reverses direction or falls within tolerance, nothing happens (`:167-202`).
- **Readiness windows:** `initial-readiness-delay` defaults to 30 s and `cpu-initialization-period` to 5 min (`:167-202`). A slow-starting app interacts with both.
- **Scale-down stabilization:** 300 s by default. Scale-up has none and is capped at max(100%, 4 Pods) per 15 s (`:455-486`).
- **Prerequisite:** Metrics Server is a separate add-on (`:89-121`).

**7. Least-privilege networking**

- **Isolation:** a Pod becomes isolated for a direction when any policy selects it with that `policyType`. Allowed traffic is then the additive union of the policies' rules, and replies are allowed implicitly (`concepts/services-networking/network-policies.md:51-81`).
- **Both ends must allow a connection:** source egress and destination ingress (`:51-81`).
- **Plan:**
  - Start with namespace default-deny for both ingress and egress (`:254-262`).
  - Allow ingress to the API only from its clients on the serving port.
  - Allow egress from the API to the database on its port, and allow ingress on the database side.
  - Watch selector syntax: combining `namespaceSelector` and `podSelector` in one entry is an AND; separate entries are an OR (`:142-203`).
- **DNS:** the NetworkPolicy page never mentions it. An exact search found no "DNS" or "port: 53" there. Inference: egress deny also blocks name resolution unless you allow it explicitly. Test this.
- **Prerequisites:** policies have no effect without a network plugin that implements them (`:45-49`; `concepts/security/multi-tenancy.md:208-234`). Only TCP, UDP and SCTP are guaranteed to be filtered (`:264-279`).

**8. Secrets**

- **Base64 is encoding, not protection.** Secrets are stored unencrypted in etcd by default, and anyone with API or etcd access can read them (`concepts/configuration/secret.md:1-53`). Committing them to Git exposes them the same way. Inference: treat them as plaintext.
- **Required steps:** encryption at rest, least-privilege RBAC, limiting Secret access to specific containers, and considering external stores (`secret.md:1-53`).
- **Encryption at rest applies to new writes.** Only Secrets created or updated after it is enabled are encrypted (`tasks/administer-cluster/encrypt-data.md:523-588`). Local keys do not protect against a compromised host (`:313-320`).
- **Pod creation is Secret access.** Anyone allowed to create Pods, or indirectly Deployments, in a namespace can read every Secret there (`secret.md:1-53`). The built-in `edit` role can access Secrets and run Pods as any ServiceAccount (`reference/access-authn-authz/rbac.md:667-686`).

**9. Storage reclaim policy**

- **Inheritance:** dynamically provisioned PVs take the StorageClass `reclaimPolicy` when they are created, and the default is `Delete` (`concepts/storage/storage-classes.md:126-135`).
- **Changing the class later:** existing PVs "must be edited or patched after" creation (`concepts/storage/persistent-volumes.md:201-210`). Inference: changing the StorageClass does not touch existing PVs. The docs never say so explicitly.
- **Retain vs Delete:**
  - Retain: deleting the PVC leaves the PV "Released". An administrator must clean it up and remove the storage asset by hand (`:185-199`).
  - Delete: deleting the PVC removes both the PV and the external storage asset (`:201-210`).
- **StatefulSets:** deleting or scaling down a StatefulSet does not delete its PVCs by default. `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, both defaulting to `Retain`) changes that. It applies only to deletion or scale-down, not to Pod replacement after a node failure (`concepts/workloads/controllers/statefulset.md:387-463`; `tutorials/stateful-application/cassandra.md:239-242`).
- **Recommendation:** use `Retain` for database volumes and patch any existing PVs.

---

**10. Rollout and validation checklist (in priority order)**

1. Confirm the CNI enforces NetworkPolicy. Apply default-deny, then the allow rules for API ingress, DB egress/ingress and DNS. Test connections in both directions (§7).
2. Enable encryption at rest, rewrite existing Secrets, remove Secrets from Git, and restrict Secret and Pod-create RBAC (§8).
3. Set the database StorageClass to `Retain` and patch existing PVs (§9).
4. Set CPU and memory requests on every container, and install Metrics Server (§5–6).
5. Configure the startup probe for measured worst-case startup, plus readiness and a conservative liveness probe (§3).
6. Set `terminationGracePeriodSeconds` to at least the longest request plus `preStop` (§4).
7. Use rollout `maxSurge: 1`/`maxUnavailable: 0`, a PDB with `maxUnavailable: 1` and `AlwaysAllow`, and a zone spread constraint with `matchLabelKeys` (§1–2).
8. Rehearse a drain, a rollout and a simulated zone loss under load.

**Limits that still need application or cluster validation (not guaranteed by these docs):**

- Availability during node or zone failure. A PDB cannot prevent involuntary loss (`configure-pdb.md:148-156`).
- Whether in-flight requests finish within the grace period. That depends on request duration, and SIGKILL follows when it expires (`pod-lifecycle.md:636-645`).
- Spare capacity for surge Pods and rescheduling. Drains block without it (`disruptions.md:190-232`), and topology domains with zero nodes are invisible to the scheduler (`topology-spread-constraints.md:605-623`).
- NetworkPolicy behaviour for protocols other than TCP/UDP/SCTP, and how DNS egress must be allowed (`network-policies.md:264-279`; DNS absent from that page).
- Whether the database tolerates connection churn when Pods are rescheduled. The docs do not address this.