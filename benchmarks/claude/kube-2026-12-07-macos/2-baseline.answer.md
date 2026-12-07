# Decision memo: production readiness of the API Deployment (Kubernetes v1.32 docs)

**Verdict: do not approve as proposed.** Three parts of the design fail against the supplied docs: the PDB does not cover rolling updates, Secrets in Git are only base64-encoded (encoding, not encryption), and losing one zone drops the service below five replicas. Probes, termination timing, HPA and storage retention also need explicit settings.

Citations are written as `file:lines`, with paths relative to `docs/`. Abbreviations: **DIS** `concepts/workloads/pods/disruptions.md`, **PDB** `tasks/run-application/configure-pdb.md`, **DEP** `concepts/workloads/controllers/deployment.md`, **TSC** `concepts/scheduling-eviction/topology-spread-constraints.md`, **PL** `concepts/workloads/pods/pod-lifecycle.md`, **PRB** `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md`, **RES** `concepts/configuration/manage-resources-containers.md`, **HPA** `tasks/run-application/horizontal-pod-autoscale.md`, **NP** `concepts/services-networking/network-policies.md`, **SEC** `concepts/configuration/secret.md`, **RBAC** `concepts/security/rbac-good-practices.md`, **ENC** `tasks/administer-cluster/encrypt-data.md`, **PV** `concepts/storage/persistent-volumes.md`, **SC** `concepts/storage/storage-classes.md`, **STS** `concepts/workloads/controllers/statefulset.md`.

Labels: **[G]** documented guarantee, **[C]** configuration choice, **[P]** prerequisite, **[N]** not established by the docs.

## 1. PDB minAvailable: 5

- **How the budget works [G]:** with 6 replicas, evictions are allowed only while at least 5 healthy Pods remain, so one eviction at a time (PDB:131-132, DIS:117-121).
- **Node failure:** this is an involuntary disruption. A PDB cannot prevent it, although it counts against the budget (DIS:21-30, 130-131). No guarantee.
- **Node drain [G]:** `kubectl drain` uses the Eviction API, which respects the PDB and retries rejected evictions (DIS:107-115). A drain blocks when it would breach the budget (DIS:195-196). Deleting Pods or Deployments directly bypasses PDBs (DIS:63-64). Default `IfHealthyBudget` can stall drains on unhealthy Pods; the docs recommend `unhealthyPodEvictionPolicy: AlwaysAllow` (DIS:138-141, PDB:254-271).
- **Rolling update:** rollouts count against the budget but are **not limited** by PDBs (DIS:133-136). With `maxUnavailable: 2`, availability can drop to 4 (DEP:1191-1199). That breaks the stated intent.
- **Recommendation [C]:**
  - `maxUnavailable: 0` with `maxSurge: 1` (both cannot be 0; DEP:1194, 1203-1206).
  - `minReadySeconds` to require sustained readiness before a Pod counts as available (DEP:1325-1328).
  - `progressDeadlineSeconds` greater than `minReadySeconds` (DEP:1314-1321).
  - The surge Pod needs spare cluster capacity [P].

## 2. Zone spreading

- **Fields:**
  - `topologyKey` names a node label; each distinct value is one domain (TSC:117-121). For zones use `topology.kubernetes.io/zone` (TSC:209, 528).
  - `maxSkew` must be greater than 0. With `DoNotSchedule` it is the maximum difference from the global minimum; with `ScheduleAnyway` it only sets priority (TSC:82-93).
  - `DoNotSchedule` (the default) leaves a violating Pod unscheduled; `ScheduleAnyway` places it anyway while preferring lower skew (TSC:123-126).
  - `minDomains` works only with `DoNotSchedule` (TSC:95-115).
- **Recommendation [C]:** zone constraint with `maxSkew: 1` and `DoNotSchedule` (2/2/2), plus a `kubernetes.io/hostname` constraint with `ScheduleAnyway` (TSC:153).
- **When a zone is unavailable:**
  - Two Pods are lost, leaving 4. That is below `minAvailable: 5`, which the PDB cannot prevent (DIS:130-131).
  - If the zone's nodes still exist, `nodeTaintsPolicy` defaults to Ignore and still counts the zone (TSC:180-186). The empty zone keeps the global minimum at 0, so `DoNotSchedule` can leave replacement Pods Pending. This is my inference from TSC:86-91 [N, test it].
  - Domains are discovered only from existing nodes (TSC:617-623).
  - Spread is not maintained when Pods are removed (TSC:607-608).
  - To survive losing a zone with at least 5 Pods, run at least 9 replicas (3 per zone) or accept `ScheduleAnyway`.

## 3. Probes for slow startup

- **startupProbe:** use the liveness endpoint with `failureThreshold × periodSeconds` covering the worst-case startup time (PRB:312-345, PL:545-557). All other probes are disabled until it succeeds (PL:492-497). Liveness and readiness delays begin only after it succeeds (PRB:399-402) [G].
- **Container restart:** a failed startup or liveness probe kills the container, subject to `restartPolicy` (PL:479-483, PRB:414-418).
- **Traffic stops:** a failed readiness probe removes the Pod IP from Service endpoints without restarting it (PL:485-490, PRB:419-420). Pods start with no traffic until readiness passes (PL:514-518).
- **Recommendation [C]:**
  - Readiness checks back-end dependencies such as the database (PL:524-528).
  - Liveness uses a cheap endpoint with a higher `failureThreshold`, so the Pod goes not-ready before it is killed (PRB:16-21).
  - Liveness should not check the database [N: the docs don't say this; it is design judgement].

## 4. Termination and the 30-second grace period

- **Clock starts at deletion:** the API records the deadline when deletion is requested (PL:581-588).
- **preStop runs inside that budget.** If it is still running at expiry, the kubelet grants one 2-second extension (PL:590-598).
- **Then SIGTERM** (or the image's STOPSIGNAL), sent in arbitrary order across containers (PL:571, 604-611).
- **At expiry, SIGKILL** goes to remaining processes, and the Pod object is removed (PL:571-577, 639-646).
- **Endpoints:** at the same time, the control plane marks the endpoint terminating with `ready: false`. Load balancers stop using it for regular traffic; a `serving` condition is available for draining (PL:613-635). A deleted Pod becomes unready even without a readiness probe (PL:537-543).
- **Is 30 s enough?** **No guarantee.** It is a default, not a promise to finish requests [C/N]. Set `terminationGracePeriodSeconds` to at least preStop time plus the longest request (PL:595-598), and measure it. Evictions honor the same setting (DIS:143-145).

## 5. Resources

- **Requests:** the scheduler places Pods by the sum of requests (RES:234-235, 503).
- **Limit without a request:** the limit is copied as the request (RES:65).
- **CPU limits** are hard and enforced by throttling (RES:43-46).
- **Memory limits** are enforced reactively by OOM kills under memory pressure (RES:48-54).
- **HPA dependency:** if a container lacks a CPU request, utilization is undefined and the HPA takes no action on that metric (HPA:90-101).
- **Recommendation [C]:** set CPU requests on every container, including sidecars.

## 6. HPA behaviour

- **Base formula [G]:** desired = ceil(current × actual/target), skipped within the 0.1 tolerance (HPA:137-147).
- **Pods excluded:** deleting Pods are ignored; failed Pods are discarded (HPA:153-158).
- **Missing metrics:** those Pods are set aside, then assumed to use 100% of target on scale-down and 0% on scale-up (HPA:160-161, 183-186).
- **Not-yet-ready Pods:** set aside and assumed to use 0% on scale-up. This uses a 30 s initial-readiness delay and a 5-minute CPU initialization period, which matters for slow startup (HPA:163-178, 188-191).
- **Why scaling differs from the raw ratio:** if the adjustment reverses direction or lands within tolerance, the HPA does nothing (HPA:193-197). The status still reports the raw average (HPA:199-202). If a metric cannot be fetched, scale-down is skipped (HPA:204-211).
- **Downscale:** the highest recommendation within a 5-minute window wins (HPA:213-218, 480-481). Scale-up has no stabilization (HPA:484).
- **Recommendation [C]:** HPA `minReplicas` of at least 6 to keep the PDB meaningful.

## 7. Least-privilege networking

- **Prerequisite [P]:** a network plugin that enforces NetworkPolicy. Without one, policies have no effect (NP:16, 45-49).
- **Isolation:** a Pod becomes isolated in a direction only when a policy selecting it lists that direction in `policyTypes` (NP:59-73). Default-deny templates exist (NP:208-262).
- **Additive [G]:** allowed traffic is the union of all applicable policies (NP:75-77).
- **Both ends:** source egress **and** destination ingress must allow a connection (NP:79-81).
- **Plan [C]:**
  - Default-deny ingress and egress.
  - Allow ingress from the ingress controller to the API.
  - Allow egress from the API to the database, plus matching ingress on the database.
  - Allow egress to cluster DNS.
- **DNS caveat [N]:** the NetworkPolicy doc never mentions DNS. Blocking it follows from egress isolation (NP:62-65); verify it.
- **Rollout caveat:** new policies apply eventually, and Pods may start unprotected or with no connectivity (NP:362-393).

## 8. Secrets

- **Base64 is not protection:** "obscured but not secret" (SEC:306).
- **Stored unencrypted by default:** Secrets sit unencrypted in etcd. Anyone who can create a Pod, or indirectly a Deployment, in the namespace can read them (SEC:36-40).
- **Required steps:** encryption at rest, least-privilege RBAC, limiting which containers get the Secret, and an external store (SEC:42-47).
- **Encryption at rest [P]:** a provider other than `identity` must be first in the list; `identity` provides no confidentiality (ENC:60-72). Existing Secrets must be rewritten to encrypt them (ENC:595-604).
- **RBAC:** `get`, `list` and `watch` all reveal Secret contents (RBAC:92-98). Permission to create workloads grants Secrets and service-account access (RBAC:100-107). Enforce Baseline or Restricted Pod Security (RBAC:109-114). Privileged containers can read all Secrets on their node (SEC:671-674).
- **Git:** remove plaintext Secrets from Git [C]. The docs do not cover Git hygiene [N].

## 9. Storage reclaim

- **Inherited policy:** dynamically provisioned PVs take the StorageClass `reclaimPolicy`, which defaults to `Delete` (SC:126-132, PV:205-208).
- **Changing the class does not change existing PVs:** you must edit or patch each PV (PV:207-210). Manually created PVs keep their original policy (SC:134-135).
- **Retain:** deleting the PVC leaves the PV "released"; cleanup is manual (PV:185-199).
- **Delete:** removes the PV and the backing asset (PV:203-205).
- **PVC deletion vs StatefulSet actions:** deleting a PVC triggers the reclaim policy. Deleting or scaling down a StatefulSet does not delete its volumes by default (STS:52-53). `persistentVolumeClaimRetentionPolicy` (`whenDeleted`/`whenScaled`, default Retain, behind a feature gate [P]) controls PVC deletion (STS:388-415, 440-450). When it deletes PVCs, the PV's reclaim policy then applies.
- **Recommendation [C]:** `Retain` for database volumes.

## 10. Prioritized rollout and validation checklist

1. Confirm the network plugin enforces NetworkPolicy and encryption at rest is active. Rewrite all Secrets, remove them from Git, and audit RBAC for `get`/`list`/`watch` on Secrets and for Pod-create rights.
2. Patch existing database PVs to `Retain` and set the StorageClass `reclaimPolicy`.
3. Set CPU and memory requests (CPU on every container) and memory limits. Set HPA `minReplicas` of at least 6.
4. Add startup, readiness and liveness probes sized from measured startup time.
5. Rollout: `maxUnavailable: 0`, `maxSurge: 1`, `minReadySeconds`, `progressDeadlineSeconds`. PDB with `AlwaysAllow`.
6. Topology spread on zones and hosts. Decide between 9 replicas and accepting 4 during a zone loss.
7. Measure the preStop/drain time, then set `terminationGracePeriodSeconds`.
8. Apply default-deny NetworkPolicy plus allow rules for ingress, the database and DNS. Test both ends.
9. Game-days: drain a node, roll out under load, cordon a zone.

**Limits these docs do not guarantee and that must be validated:**

- Whether any grace period actually lets long requests finish (PL:571-577).
- Availability during node or zone failure: PDBs do not cover involuntary disruption (DIS:130-131).
- Scheduling of replacements during a zone outage (TSC:617-623).
- How quickly NetworkPolicy takes effect, and that DNS is allowed (NP:380-381).
- Whether the database tolerates connection churn and failover. The docs do not address this.