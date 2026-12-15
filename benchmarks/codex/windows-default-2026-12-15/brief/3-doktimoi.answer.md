**Decision: revise before production approval.** The proposed settings do not guarantee five available replicas, completion of long requests, secret confidentiality, or database recovery. Recommendations below are configuration choices; documented controller behavior applies only with its stated prerequisites.

All citations refer to source paths relative to `C:\Users\miikame\AppData\Local\Temp\doktimoi-bench-3-doktimoi-UZgumN\docs`.

1. **PDB and rollout availability**

   `minAvailable: 5` cannot prevent involuntary node failures; their unavailable Pods nevertheless consume the disruption budget. During a node drain using the Eviction API, it restricts voluntary evictions to preserve five available selected Pods, potentially blocking the drain. Direct Pod deletion bypasses that protection. Deployment rolling updates are explicitly not constrained by PDBs, although their unavailable Pods count against the budget. Thus, `maxUnavailable: 2` permits rollout availability to fall to four.

   Recommend `maxUnavailable: 0`, `maxSurge: 1`, with spare scheduling capacity; `maxUnavailable: 1` is also compatible with a five-of-six rollout floor. Neither prevents simultaneous failures. Preserve a six-replica autoscaling minimum as a design choice.

   Sources: `concepts/workloads/pods/disruptions.md:92–145`; `concepts/workloads/controllers/deployment.md:1191–1211`.

2. **Zone placement and zone loss**

   Configure an API label selector, `topologyKey: topology.kubernetes.io/zone`, and `maxSkew: 1`, targeting two replicas per zone. The topology key groups nodes sharing a label value. With `DoNotSchedule`, skew limits the target domain’s matching Pod count relative to the global minimum. With `ScheduleAnyway`, reducing skew is a scheduling preference, not a hard bound.

   Choose strict spreading only after testing failure recovery. An unavailable zone can leave replacements Pending when strict skew cannot be satisfied. Domain eligibility matters: with `minDomains: 3`, fewer than three eligible domains makes the global minimum zero. Soft spreading permits imbalance but does not guarantee capacity. Losing a two-replica zone initially leaves four, not five. Removal also does not guarantee continued balance.

   Sources: `concepts/scheduling-eviction/topology-spread-constraints.md:78–132,206–211,607–623`.

3. **Probes for slow startup**

   Use a startup probe whose `failureThreshold × periodSeconds` covers measured worst-case startup. Readiness should test ability to serve requests; liveness should detect conditions requiring restart, such as deadlock. As a design choice, avoid making transient database unavailability alone a liveness failure.

   Startup success enables the other probes; their initial delays begin afterward. Repeated startup or liveness failures trigger container shutdown and restart according to restart policy. Readiness failure leaves the container running but marks it unready and removes its IP from matching Service endpoints. This controls traffic eligibility, not completion of existing requests.

   Sources: `tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md:313–347,398–429`; `concepts/workloads/pods/pod-lifecycle.md:476–498`.

4. **Termination and long requests**

   The grace-period clock starts **before** `preStop`. The hook therefore consumes shutdown time; it does not add a separate allowance. The kubelet runs the hook, then requests TERM delivery to container process 1. A still-running hook can receive a one-off two-second extension. Remaining processes receive SIGKILL when grace expires.

   Concurrently, terminating endpoints remain represented temporarily with `terminating` status and `ready: false`, excluding regular traffic; `serving` can support draining-aware consumers. Thirty seconds is a default, not a request-completion guarantee. Configure grace from measured hook duration and request-draining needs, and verify application signal handling and actual traffic routing.

   Sources: `reference/kubernetes-api/workload-resources/pod-v1.md:1005–1007`; `concepts/workloads/pods/pod-lifecycle.md:584–640`.

5. **Resource requests, limits, and CPU utilization**

   CPU requests inform scheduling and, on Linux, typically influence CPU allocation under contention. They are not usage ceilings. CPU limits enforce throttling; excessive CPU use does not itself terminate the container. Memory limits instead use reactive OOM enforcement, potentially killing a process and causing a container restart. They do not promise an immediate, clean rejection of excess allocation.

   Set measured CPU requests for every relevant container. Utilization-based HPA divides usage by requests; missing relevant requests make Pod utilization undefined and prevent action for that metric. Inspect admitted settings: absent another default, specifying only a limit causes that value to become the request.

   Sources: `concepts/configuration/manage-resources-containers.md:13–23,30–65,245–276`; `tasks/run-application/horizontal-pod-autoscale.md:89–101`.

6. **HPA’s conservative adjustments**

   The basic calculation is the ceiling of current replicas multiplied by current-to-target metric ratio. HPA sets missing metrics aside, then assumes those Pods consume 100% of target during downscale and 0% during upscale. For CPU scale-up, not-yet-ready Pods are also conservatively treated as consuming 0%, damping expansion.

   Readiness classification uses configurable defaults of 30 seconds for initial readiness delay and five minutes for CPU initialization. Recalculation can cancel scaling if direction reverses or the ratio enters tolerance, default 0.1. Downscale stabilization defaults to five minutes and selects the highest recommendation within that window. Consequently, displayed raw utilization need not imply the resulting scale action. A working metrics API is a prerequisite.

   Sources: `tasks/run-application/horizontal-pod-autoscale.md:111–116,129–218`.

7. **Least-privilege networking**

   Establish default-deny ingress and egress, then allow intended caller-to-API traffic, API-to-database traffic on required ports, and necessary DNS queries. Explicitly identify allowed namespaces and workloads.

   Ingress and egress isolation are independent. Policies combine additively: any applicable allow rule contributes to the union, so an existing allow-all policy defeats attempted restriction. A Pod-to-Pod connection requires both source egress and destination ingress permission; reply traffic is implicitly allowed. Ingress isolation also retains the documented node-traffic exception.

   Verify the installed CNI/network controller implements NetworkPolicy. Merely creating policy objects has no enforcement effect without that support.

   Sources: `concepts/services-networking/network-policies.md:45–81`; `concepts/security/multi-tenancy.md:210–234`.

8. **Secrets protection**

   Reject base64-encoded credentials in Git as a confidentiality measure. Base64 obscures data but does not make it secret. Enable and verify encryption at rest for Secrets: Kubernetes stores them unencrypted in etcd by default. Storage encryption does not protect the separate Git copy.

   Apply least-privilege RBAC and restrict Secret exposure to containers needing it. Crucially, restrict permission to create Pods or Deployments in the namespace: that permission can provide indirect access to any Secret there, even without direct Secret-read permission. Recommend rotating credentials already exposed through the repository.

   Sources: `concepts/configuration/secret.md:34–49,303–307`; `tasks/administer-cluster/encrypt-data.md:574–577`.

9. **Storage reclamation and StatefulSet retention**

   Changing the StorageClass policy does not retroactively change existing PV reclamation. The class supplies policy during provisioning; inspect and explicitly edit existing PVs. Dynamically provisioned storage defaults to `Delete` unless configured otherwise.

   On PVC deletion, `Retain` leaves the PV released with data requiring manual reclamation. Supported `Delete` implementations remove both PV and external storage asset. An actively used PVC’s removal is postponed.

   StatefulSet deletion or scale-down is a separate decision: PVC retention defaults to `Retain`. Optional `whenDeleted` and `whenScaled: Delete` delete affected template-created PVCs, after which PV reclamation applies. The conceptual documentation requires `StatefulSetAutoDeletePVC` enabled on API server and controller manager; verify that prerequisite.

   Sources: `concepts/storage/storage-classes.md:34–37,128–135`; `concepts/storage/persistent-volumes.md:129–136,187–210`; `concepts/workloads/controllers/statefulset.md:389–423`.

10. **Prioritized rollout and validation checklist**

   - **First:** remove exposed credentials, verify encryption/RBAC, and audit existing PV reclaim policies before destructive lifecycle testing.
   - **Second:** validate NetworkPolicy enforcement and DNS/database connectivity; then configure requests, probes, draining, rollout limits, and zone placement.
   - **Third:** verify metrics availability and exercise HPA during startup, missing metrics, load spikes, and downscale.
   - **Release gate:** rehearse node drain, rolling update, zone loss, and database recovery under representative long-request load.

   At least four limits require validation beyond these documents: actual startup duration; successful request draining and traffic propagation; sufficient surviving-zone and surge capacity; and database durability, recovery time, and restore correctness. Dynamic provisioning and controller settings establish none of those application outcomes.

   Checklist basis: `concepts/workloads/pods/disruptions.md:105–145`; `concepts/workloads/pods/pod-lifecycle.md:612–640`; `tasks/run-application/horizontal-pod-autoscale.md:111–116,167–218`; `concepts/storage/persistent-volumes.md:187–210`.