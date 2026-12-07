I have enough evidence for all ten questions. Here is the memo.

---

# Decision Memo: Production Readiness Review of the API Deployment (Kubernetes v1.32 docs)

**Verdict:** Don't approve the design as proposed. Several of its assumptions don't hold according to the docs. The PDB doesn't protect rolling updates or node failures. `maxUnavailable: 2` contradicts the five-replica goal. Base64 is not protection. A 30-second grace period guarantees nothing about how long requests take. Each answer below is labelled **Guarantee**, **Config** (configuration choice), **Prereq** (prerequisite) or **Not established**. All paths are relative to `docs/`.

## 1. PDB `minAvailable: 5`

- **Node drain (Guarantee, conditional).** A PDB limits voluntary disruptions that go through the Eviction API. `kubectl drain` evicts Pods and retries requests that are rejected (`concepts/workloads/pods/disruptions.md:92-131`). With 6 replicas and `minAvailable: 5`, only one Pod can be evicted at a time. A drain can stall until the replacement Pod is healthy, and slow startup makes that wait longer. The docs recommend the `AlwaysAllow` unhealthy-Pod eviction policy so misbehaving Pods don't block drains (`disruptions.md:133-145`).
- **Node failure (No guarantee).** Hardware failure and loss of a VM are involuntary disruptions. They "cannot be prevented by PDBs; however they do count against the budget" (`disruptions.md:21-65`, `:130-131`). Deleting Pods or Deployments directly also bypasses PDBs (`disruptions.md:61-64`).
- **Rolling update (No guarantee).** Deployments "are not limited by PDBs when doing rolling upgrades." Their own strategy controls how many Pods can be down (`disruptions.md:133-137`).
- **Recommendation (Config).** `maxUnavailable` sets the minimum available count during an update (`concepts/workloads/controllers/deployment.md:1189-1210`). With `maxUnavailable: 2`, availability can drop to 4. Use `maxUnavailable: 0` with `maxSurge: 1` (or 2). The two fields can't both be 0, and surge rounds up. Plan for extra capacity: terminating Pods keep using resources until their grace period ends (`deployment.md:327-332`).

## 2. Zone spreading

- **Config.** Set `topologyKey` to the zone node label. Nodes with the same key and value form one domain (`concepts/scheduling-eviction/topology-spread-constraints.md:60-130`). Use `maxSkew: 1`. Under `DoNotSchedule`, maxSkew is the largest allowed difference from the global minimum, so six replicas land 2/2/2. A Pod that would break the constraint stays unscheduled. `ScheduleAnyway` always schedules the Pod and only prefers domains with lower skew. That preference is weighed together with other scoring (`topology-spread-constraints.md:335-354`; `reference/kubernetes-api/workload-resources/pod-v1.md:209-263`).
- **Zone unavailable.** Under `DoNotSchedule`, replacement Pods may stay Pending if placing them would break the skew limit. The scheduler only knows about zones that currently have nodes. A zone with zero nodes isn't counted until a node appears. Nodes that lack the key are skipped. The constraint isn't re-checked when Pods are removed (`topology-spread-constraints.md:474-499`, `:605-623`). `minDomains` (which requires `DoNotSchedule`) treats the global minimum as 0 when fewer domains are eligible (`pod-v1.md:209-263`). **Not established:** whether 4 Pods in 2 zones can carry the load.

## 3. Probes for slow startup

- **Guarantee.** A `startupProbe` disables the liveness and readiness probes until it succeeds. If it fails, the container is killed (`concepts/workloads/pods/pod-lifecycle.md:474-500`). Set `failureThreshold × periodSeconds` to cover the worst-case startup time, for example 30×10 = 300 s. After that, liveness takes over (`tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:311-347`; `pod-lifecycle.md:544-557`).
- **Traffic stops** when readiness fails: the Pod's IP is removed from Service endpoints and the container keeps running.
- **Restart** happens after `failureThreshold` consecutive failures of the liveness or startup probe. Liveness and readiness delays only start counting once the startup probe has succeeded (`configure-liveness-readiness-startup-probes.md:398-429`).
- **Config.** The liveness probe should check only whether the process is alive. **Inference:** don't make liveness depend on the database, or a database outage would restart every replica.

## 4. Termination

- **Order (Guarantee).** The Pod is marked Terminating. The `preStop` hook runs, and it runs *inside* the `terminationGracePeriodSeconds` window (default 30 s). If the hook overruns, the kubelet adds a one-off 2-second extension. Then TERM is sent to PID 1, with containers signalled in arbitrary order (`pod-lifecycle.md:584-610`). When the grace period ends, the runtime sends SIGKILL to any processes still running (`pod-lifecycle.md:634-647`).
- **Endpoints.** At the same time, the control plane marks the endpoint as terminating with `ready=false`. Load balancers stop sending it regular traffic, and `serving` still reports readiness so connections can drain (`pod-lifecycle.md:612-634`; `concepts/services-networking/endpoint-slices.md:86-117`).
- **Is 30 s enough? No guarantee.** If `preStop` plus draining takes longer, "you must modify `terminationGracePeriodSeconds`" (`pod-lifecycle.md:599-602`). Measure the longest request time and set the grace period above it.

## 5. Resources

- **Guarantee.** A container can use more than its request. A CPU limit is enforced by throttling. A memory limit is enforced reactively by OOM kills, and only under memory pressure. If only a limit is set, the request defaults to the limit (`concepts/configuration/manage-resources-containers.md:27-67`).
- **HPA effect.** Utilization is calculated as a percentage of the request. If any container is missing the request, utilization is undefined and the HPA "will not take any action for that metric" (`tasks/run-application/horizontal-pod-autoscale.md:89-105`). **Config:** set a CPU request on every container, including sidecars. Set a memory limit based on measured usage.

## 6. HPA behaviour

- Pods with missing metrics are set aside. When the average is recomputed, they count as 100% usage for a scale-down and 0% for a scale-up. Not-yet-ready Pods count as 0% on a scale-up. If the adjusted ratio reverses direction or falls within the tolerance (0.1), nothing happens (`horizontal-pod-autoscale.md:130-202`).
- CPU readiness windows: `initial-readiness-delay` defaults to 30 s and `cpu-initialization-period` to 5 minutes (`:167-178`). Slow startup therefore dampens scale-up.
- The default downscale stabilization window is 300 s. Scale-up has none: up to max(100%, 4 Pods) can be added every 15 s (`horizontal-pod-autoscale.md:455-486`).
- The status shows the *original* utilization, not the adjusted value, so the reported number can differ from the scaling decision (`:198-202`).

## 7. Network least privilege

- **Prereq.** The network plugin must implement NetworkPolicy. Otherwise policies "will have no effect" (`concepts/services-networking/network-policies.md:45-49`; `concepts/security/multi-tenancy.md:230-234`).
- **Guarantee.** Ingress and egress isolation are separate. A Pod becomes isolated in a direction when any policy that selects it lists that `policyType`. Policies add up as a union and never conflict. A connection needs egress allowed at the source *and* ingress allowed at the destination (`network-policies.md:51-81`).
- **Config.** Start with default-deny for ingress and egress (`network-policies.md:208-262`). Then allow: ingress to the API from the ingress or client Pods; egress from the API to the database; ingress to the database from the API; and DNS for all Pods (`multi-tenancy.md:208-224`). The network-policies page itself contains no "DNS" text.
- **Limits.** A Pod can't block traffic from its own node (`network-policies.md:68-71`, `:438-462`). Policies are applied eventually, and new Pods may start with no connectivity (`:355-394`). Whether changes affect existing connections is implementation-defined (`:464-472`).

## 8. Secrets

**Base64 is not enough.** Secrets are stored unencrypted in etcd by default. Anyone with API or etcd access can read them, and so can anyone allowed to create Pods or Deployments in the namespace (`concepts/configuration/secret.md:35-51`). By default there is no at-rest encryption, and the `identity` provider gives no confidentiality (`tasks/administer-cluster/encrypt-data.md:53-73`).

Required steps:
- Enable encryption at rest (`tasks/administer-cluster/securing-a-cluster.md:251-265`).
- Give least-privilege RBAC on Secrets.
- Restrict which containers can access each Secret, and consider external secret stores.

Workload creation implicitly grants access to Secrets and to any ServiceAccount in the namespace. Namespace boundaries are weak (`concepts/security/rbac-good-practices.md:100-120`). **Not established by the docs:** how to handle secrets in Git. Base64 values in Git are effectively plaintext.

## 9. Storage reclaim policy

- **Guarantee.** Dynamically provisioned PVs take the StorageClass `reclaimPolicy` *at creation*. The default is `Delete`. Manually created PVs keep the policy they were given at creation (`concepts/storage/storage-classes.md:126-135`). To change an existing PV, "the PV must be edited or patched after it is created" (`concepts/storage/persistent-volumes.md:202-210`). **Inference:** changing the class therefore doesn't change existing PVs. The linked task page isn't in the corpus.
- **Retain vs Delete.** With `Retain`, deleting the PVC leaves the PV in a Released state and the storage asset intact, so cleanup is manual. With `Delete`, both the PV and the external storage asset are removed (`persistent-volumes.md:185-210`).
- **StatefulSet.** Deleting or scaling down a StatefulSet doesn't delete its volumes (`concepts/workloads/controllers/statefulset.md:47-64`). The optional `persistentVolumeClaimRetentionPolicy` controls this. `whenDeleted`/`whenScaled` default to `Retain` and only apply to deletion or scale-down, not to replacement after a node failure (`statefulset.md:387-436`). Deleting a PVC directly is what triggers the PV reclaim policy.
- **Config.** Use `Retain` for database volumes.

## 10. Prioritized rollout checklist

1. Confirm the CNI enforces NetworkPolicy. Apply default-deny plus allows for DNS, API→DB and ingress→API. Test that blocked paths actually fail (Q7).
2. Enable encryption at rest and verify that Secrets are stored encrypted. Remove base64 Secrets from Git. Tighten RBAC, including who can create workloads (Q8).
3. Set `reclaimPolicy: Retain` for the database StorageClass, and patch existing PVs separately (Q9).
4. Set CPU requests on all containers and a memory limit. Confirm the HPA reports utilization (Q5).
5. Add a startup probe sized to measured worst-case startup, plus readiness and liveness probes (Q3).
6. Change the strategy to `maxUnavailable: 0` with `maxSurge: 1`. Keep the PDB but add `AlwaysAllow`. Test a drain (Q1).
7. Add a zone spread with `maxSkew: 1`, and decide between `DoNotSchedule` and `ScheduleAnyway` for zone outages (Q2).
8. Set `preStop` and the grace period from the measured longest request, then load-test a rollout (Q4).
9. Watch HPA behaviour during startup and the 300-second scale-down window (Q6).

**Limits these docs don't guarantee, which you still need to validate:**
- Real startup time and longest request time; 30 s is only a default.
- Whether two zones can handle the full load during a zone outage.
- Whether the CNI enforces policies and what it does to existing connections.
- The database's own failover behaviour. The docs say nothing about the database itself.
- The node autoscaler's awareness of zones.
- Whether Metrics Server is installed (it is a separate add-on: `horizontal-pod-autoscale.md:113-118`).