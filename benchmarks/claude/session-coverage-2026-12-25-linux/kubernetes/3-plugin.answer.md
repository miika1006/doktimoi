# Decision memo: hardening review of the six-replica API Deployment (Kubernetes v1.32 docs)

**Verdict:** Don't approve the design as proposed. Five of its choices don't do what the design assumes:

- the PDB doesn't stop rolling updates or losing a zone from taking the API below five replicas;
- `maxUnavailable: 2` conflicts with the availability target;
- 30 seconds is a default, not a promise that requests finish;
- base64-encoded Secrets in Git are not protected;
- dynamically provisioned volumes default to `Delete`.

Each answer separates four kinds of claim: **Guarantee** (the docs promise it), **Config** (a choice the team makes), **Prereq** (something the cluster must provide) and **Not established** (the docs don't settle it). All paths are under `docs/`.

---

### 1. Does the PDB guarantee five available replicas?

No, not in any of the three cases.

- **Node failure.** This is an involuntary disruption (`concepts/workloads/pods/disruptions.md:26-38`). Guarantee: PDBs "cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:130-131`). If a zone holding two replicas fails, you drop to four.
- **Node drain.** `kubectl drain` uses the Eviction API, and the Eviction API respects PDBs. Rejected evictions are retried until a timeout (`disruptions.md:107-116`). With 6 intended replicas and minAvailable 5, only one eviction is allowed at a time (`disruptions.md:118-121`). Deleting pods or Deployments directly bypasses the PDB (`disruptions.md:62-65`).
  - If the API is already at five replicas, drains stall. A budget that allows zero evictions means "the drain never completes" (`tasks/run-application/configure-pdb.md:157-161`).
  - The docs recommend the `AlwaysAllow` unhealthy-pod eviction policy (`disruptions.md:138-141`).
- **Rolling update.** Rollouts count against the budget, but "workload resources (such as Deployment…) are not limited by PDBs when doing rolling upgrades" (`disruptions.md:133-136`). With `maxUnavailable: 2`, the Deployment may keep only `replicas - maxUnavailable` = 4 available (`concepts/workloads/controllers/deployment.md:327-332`, `:1189-1194`).

**Recommendation (Config):** use `maxUnavailable: 0` and `maxSurge: 1`. A surge value can't be 0 when `maxUnavailable` is 0, and surge is rounded up (`deployment.md:1201-1206`). Plan for extra resources during the rollout, because terminating Pods aren't counted (`deployment.md:327-332`). Size spare capacity so evicted Pods can reschedule immediately (`tutorials/stateful-application/zookeeper.md:1150-1153`).

### 2. Zone spreading

- **`topologyKey`** names a node label. Nodes with the same value form one domain, and nodes without the label are skipped (`concepts/scheduling-eviction/topology-spread-constraints.md:116-121`, `:292-295`).
- **`maxSkew`** is the largest allowed difference between a domain's matching-pod count and the global minimum (`:83-93`).
- **`DoNotSchedule`** is the default and leaves the Pod Pending. **`ScheduleAnyway`** schedules the Pod and only prefers lower skew, weighed against other scheduling scores (`:122-126`, `:350-354`).
- **Defaults:** if the Pod specifies nothing, the built-in defaults are soft constraints: hostname with skew 3 and zone with skew 5, both `ScheduleAnyway` (`:532-547`). That doesn't give an even spread across three zones.

**Config:** set `maxSkew: 1` with `topologyKey: topology.kubernetes.io/zone` (the key shown in the docs' example, `:521-531`), plus `labelSelector`. Add `matchLabelKeys: [pod-template-hash]` so the skew is computed per ReplicaSet (`:150-165`; this field is beta).

**Zone outage:** with `DoNotSchedule`, replacement Pods may stay Pending when constraints can't be met (`:292-295`, `:413-425`). `ScheduleAnyway` would place them in the surviving zones. **Not established:** how domains with no eligible nodes count toward skew during a real outage. That needs a test (see `minDomains`, `:95-114`).

### 3. Probes for slow startup

- **Startup probe:** "All other probes are disabled… until it succeeds." If it fails, the container is killed and restarted according to the restart policy (`concepts/workloads/pods/pod-lifecycle.md:492-497`). The docs' example of `failureThreshold: 30` × `periodSeconds: 10` allows 300 seconds of startup (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:322-347`).
- **Initial delays:** liveness and readiness delays begin only after the startup probe succeeds (`…probes.md:398-402`).
- **Readiness:** before the initial delay, readiness is `Failure`. When the probe fails, the Pod's IP is removed from Service endpoints but the container keeps running (`pod-lifecycle.md:485-490`, `…probes.md:419-421`). This is when traffic stops.
- **Liveness:** after `failureThreshold` consecutive failures the container restarts (`…probes.md:413-419`). Make liveness use a higher `failureThreshold` than readiness so the Pod goes not-ready before it's killed (`…probes.md:19-21`).

**Not established:** the real startup time, which must be measured.

### 4. Termination order

These steps come from `pod-lifecycle.md:584-648`:

1. The Pod is marked Terminating and the grace period starts.
2. `preStop` runs. The default grace period is 30 seconds, and if `preStop` is still running when it expires, there's a one-time 2-second extension.
3. SIGTERM is sent to PID 1 in each container, in arbitrary order.
4. At the same time, the control plane updates EndpointSlices. Terminating endpoints get `ready=false`, so load balancers stop sending them regular traffic. `serving` still shows real readiness (`:612-633`; `concepts/services-networking/endpoint-slices.md:91-117`).
5. When the grace period expires, SIGKILL is sent (`:636-640`).

The grace period covers `preStop` as well. If it needs longer, you must raise `terminationGracePeriodSeconds` (`:596-601`).

**30 seconds is not guaranteed.** It's a default. Whether long requests finish depends on how long the requests take and how the app handles shutdown (**Not established**). Set the grace period above the longest request plus the `preStop` time. The docs also note that a liveness-triggered kill honors the probe-level `terminationGracePeriodSeconds` if one is set (`…probes.md:523-534`).

### 5. Resources

- **Requests:** a container may use more than it requests when the node has capacity (`concepts/configuration/manage-resources-containers.md:27-34`).
- **CPU limits:** enforced by throttling, as a hard limit (`:43-46`).
- **Memory limits:** enforced reactively by OOM kills, and only under memory pressure (`:48-54`).
- **Security checklist:** CPU limits "can have unintended effects on auto-scaling," and a memory limit above the request can expose the node to OOM (`concepts/security/security-checklist.md:143-152`).
- **HPA without requests:** utilization is a percentage of the request. If any container lacks the request, "CPU utilization for the Pod will not be defined and the autoscaler will not take any action" (`tasks/run-application/horizontal-pod-autoscale.md:89-103`).

**Config:** set a CPU request on every container, and set memory request equal to memory limit.

### 6. HPA behavior

- **Ignored Pods:** Pods being deleted are ignored and failed Pods are discarded. Pods with missing metrics, and CPU Pods that aren't ready yet, are set aside (`horizontal-pod-autoscale.md:153-166`).
- **"Not yet ready":** controlled by an initial-readiness delay (default 30s) and a CPU initialization period (default 5 minutes) (`:168-180`). A slow-starting app will hit these windows.
- **Missing metrics:** treated as 100% of target when scaling down and 0% when scaling up. Not-yet-ready Pods count as 0% when scaling up (`:185-191`).
- **Direction reversal:** if the recalculated ratio reverses direction or falls within tolerance, the HPA doesn't scale. Status still shows the original average (`:193-202`).
- **Scale-down:** the stabilization window defaults to 300 seconds. Scale-up has no window and adds at most 100% or 4 Pods every 15 seconds (`:461-486`).

So actual scaling can differ from the raw ratio.

**Prereq:** Metrics Server, which must be launched separately (`:112-117`).

### 7. Least-privilege networking

- **Default:** with no policies, everything is allowed (`concepts/services-networking/network-policies.md:208-212`).
- **Isolation:** a Pod becomes isolated in a direction (ingress or egress) once any policy selecting it lists that direction in `policyTypes`. Reply traffic is allowed implicitly (`:59-65`). An egress-only or deny-egress policy must list `Egress` explicitly (`reference/kubernetes-api/policy-resources/network-policy-v1.md:67`).
- **Additive:** allowed traffic is the union of all applicable policies, so a broader policy can't be overridden by a narrower one (`:75-77`).
- **Both ends:** a connection needs an egress allow on the source and an ingress allow on the destination (`:79-81`).

**Config:**

- Add default-deny for both ingress and egress (`:256-262`).
- Allow ingress from the Service's clients only.
- Allow egress to the database's pods and port, using podSelector/namespaceSelector (`:142-160`). The database namespace also needs a matching ingress policy.
- Use `ipBlock` only for IPs outside the cluster (`:192-199`).

**DNS:** these docs have no DNS-specific policy guidance. It's my inference, not a documented statement, that once egress is denied the API needs an explicit egress rule to cluster DNS. Test it.

**Prereq:** a CNI plugin that enforces NetworkPolicy. Without one, policies "will be ignored" (`concepts/security/multi-tenancy.md:231-234`; `network-policies.md:45-49`). Only TCP, UDP and SCTP behavior is guaranteed (`:275-279`).

### 8. Secrets

**base64 is not protection.** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them. Anyone who can create a Pod, or indirectly a Deployment, in the namespace can read any Secret there (`concepts/configuration/secret.md:35-40`).

Required steps (`secret.md:42-49`):

- encryption at rest;
- least-privilege RBAC;
- limiting which containers get each Secret;
- optionally, an external secret store.

**Encryption at rest:**

- **Default:** the `identity` provider gives no confidentiality (`tasks/administer-cluster/encrypt-data.md:55-56`, `:65-73`).
- **Verify:** check for a `k8s:enc:` prefix in etcd (`:574-577`).
- **Rewrite existing data:** data written before encryption stays unencrypted until it is rewritten (`:139-143`).

**RBAC:** `list` and `watch` on Secrets reveal their contents just as `get` does (`concepts/security/rbac-good-practices.md:95-98`). Boundaries within a namespace are weak (`:117-120`). Privileged containers can read every Secret on the node (`secret.md:667-674`).

**Not established:** where the base64 manifests in Git get encrypted. That process has to change.

### 9. Storage reclaim

- **Inheritance:** dynamically provisioned PVs take the StorageClass `reclaimPolicy` "when created". The default is `Delete` (`concepts/storage/storage-classes.md:126-135`).
- **Existing PVs:** the docs say existing PVs "must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:203-210`). Inference: changing the class doesn't rewrite existing PVs, so patch each one.
- **Delete:** deleting the PVC removes both the PV and the storage asset (`:203-206`).
- **Retain:** the PV becomes Released and is cleaned up by hand. The storage asset survives even after the PV is deleted (`:187-199`).
- **StatefulSets (for the database):** deleting or scaling down does *not* delete volumes by default (`concepts/workloads/controllers/statefulset.md:47-54`). `persistentVolumeClaimRetentionPolicy` `whenDeleted`/`whenScaled` can be set to `Delete`; it needs the `StatefulSetAutoDeletePVC` feature gate, and the default is `Retain` (`:391-415`).
- **Warning:** deleting a PVC may delete the data, depending on the reclaim policy (`tutorials/stateful-application/cassandra.md:239-247`).

**Config:** use `Retain` for database volumes.

### 10. Prioritized checklist

1. **Secrets:** rotate any credentials committed to Git, enable encryption at rest and verify it, and tighten RBAC on Secrets and on creating Pods or workloads (Q8).
2. **Storage:** patch existing database PVs to `Retain` and confirm the PVC retention policy (Q9).
3. **Resources:** set requests and limits, and confirm Metrics Server is running (Q5, Q6).
4. **Probes:** add startup, readiness and liveness probes using the measured startup time (Q3).
5. **Termination:** set `preStop` and a grace period longer than the longest request (Q4).
6. **Rollout:** use `maxUnavailable: 0` / `maxSurge: 1`, keep the PDB, set `AlwaysAllow`, and leave spare capacity (Q1).
7. **Zones:** add the zone spread constraint and test losing a zone (Q2).
8. **Networking:** confirm the CNI enforces policy, then apply default-deny plus explicit allows, including DNS and the database (Q7).
9. **Validation drills:** drain a node, run a rolling update under load, and scale the HPA up and down.

**Limits the docs don't guarantee (must be validated):**

- How long requests and startup actually take, and whether the app shuts down cleanly on SIGTERM.
- Whether the CNI enforces policy, and the exact DNS egress needs.
- Whether there's capacity for surge Pods and for rescheduling after a zone loss.
- What the external load balancer does with terminating endpoints (`reference/networking/virtual-ips.md:623-642`).
- How the database tolerates connection churn.
- Whether the storage driver supports `Delete`/`Retain` as expected.