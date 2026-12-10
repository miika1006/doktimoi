# Follow-up calls in recorded Claude runs

This covers plan item 5.5 (follow-up tracking) in phase 0. It analyses the recorded runs under
`benchmarks/claude/` and does not change them.

## Scope

The analysis covers all 15 recorded Doktimoi-arm Claude runs, three in each folder:

| Folder | Task | Retrieval | Follow-ups per run |
| --- | --- | --- | --- |
| `batch-doktimoi-0157-2026-11-30-windows` (git `f80c8cc`) | Kubernetes design memo (`benchmarks/task.md`) | lexical | 4, 6, 5 |
| [`heldout-0157-2026-11-30-windows`](https://github.com/miika1006/doktimoi/tree/c3278430ce9dbb1acdb72afde62ea12ee3af1b7e/benchmarks/claude/heldout-0157-2026-11-30-windows) | Batch-platform memo (`benchmarks/heldout-task.md`) | lexical | 9, 13, 5 |
| `hybrid-0157-2026-11-30-windows` | Kubernetes design memo | hybrid | 9, 7, 6 |
| [`meeting-0157-2026-11-30-windows`](https://github.com/miika1006/doktimoi/tree/c3278430ce9dbb1acdb72afde62ea12ee3af1b7e/benchmarks/claude/meeting-0157-2026-11-30-windows) | Finnish PDB question (`benchmarks/meeting-question.fi.md`) | lexical | 1, 1, 2 |
| [`receipts-doktimoi-0157-2026-11-30-windows`](https://github.com/miika1006/doktimoi/tree/c3278430ce9dbb1acdb72afde62ea12ee3af1b7e/benchmarks/claude/receipts-doktimoi-0157-2026-11-30-windows) | Receipts records task | lexical | 0, 0, 0 |

The other folders hold ordinary-file controls (`baseline`, `batched`) or competitor tools.

## Method

- **First retrieval round:** the first model round with a doktimoi `search`, `batch` or `read`
  call. Reading SKILL.md and `files` listings come before it. The offline metric replays this
  round (`firstRetrievalRound` in `benchmarks/offline-metric.mjs`). In every run here, round 1
  reads SKILL.md.
- **Follow-up:** every doktimoi call (`search`, `batch`, `read`, `files`) in a later round. There
  are 68.
- **Causes:** each request in a call (a batch question, a search or a read range) gets the first
  cause in this table that applies:

| Code | Cause | Applies when |
| --- | --- | --- |
| E | Syntax or tool error | The call retries a call that failed |
| V | Verification habit | It asks again for evidence that was already shown in full |
| A | Absent from the corpus | The pinned corpus lacks the page or statement it seeks (checked by searching the corpus files) |
| T | Truncated evidence | An earlier passage held the evidence but was cut (`…` excerpt, output cap, `[Continue: …]`, `--brief`, exact-mode line listing), and this request expands it |
| W | Wrong chunk | The same point was asked before, but the passages shown lacked the evidence. This request finds it in another chunk, often the neighbouring one |
| Q | Missing qualifier | It asks a sub-point (exception, condition, number) of a task question that was not asked before |
| S | Skill loading | It rereads the skill instead of searching |
| O | Other | Here only: the first search for task questions that the first round left out (staged retrieval) |

- **Call cause:** the majority cause of the call's requests. A tie goes to the request that newly
  showed the most lines cited by the final answer, then to the cause listed earlier in the table.
- **Evidence:** the recorded tool results (`*.events.jsonl`), the line citations in the final
  answer and the pinned corpus. A cited line counts as shown when its normalized text appears in
  a passage from the same source, as in the offline metric.

## Counts

Calls per task and cause:

| Task | Follow-ups | T truncated | Q qualifier | W wrong chunk | A absent | E error | V verification | S skill | O other |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| batch-doktimoi | 15 | 0 | 1 | 11 | 3 | 0 | 0 | 0 | 0 |
| heldout | 27 | 8 | 2 | 11 | 4 | 0 | 0 | 0 | 2 |
| hybrid | 22 | 2 | 1 | 17 | 2 | 0 | 0 | 0 | 0 |
| meeting | 4 | 0 | 3 | 1 | 0 | 0 | 0 | 0 | 0 |
| receipts-doktimoi | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| **Total** | **68** | **10** | **7** | **40** | **9** | **0** | **0** | **0** | **2** |

## Findings

1. **Wrong chunks cause most follow-ups (40 of 68).** The agent asked the right question, but the
   one or two passages per query (`--limit 2`, sometimes 1) missed the chunk that held the
   evidence.
   - Often that chunk was a neighbour of one already shown. Three first rounds showed
     `deployment.md:1183-1187` and `1201-1310`, but maxUnavailable is defined in the chunk
     between them, `1189-1199`. Reads of `pod-lifecycle.md:580-611` and of the label sections
     next to `labels-annotations-taints/_index.md:2453-2468` follow the same pattern.
   - Otherwise the evidence was in another chunk of the same file
     (`topology-spread-constraints.md:76-126` after `335-354`) or in another file (`secret.md`,
     `encrypt-data.md`, `multi-tenancy.md`).
   - This supports T3 (query-focused selection) and offering the neighbouring chunk before a
     second search.
2. **Truncated evidence (10).** Eight of these calls come from the heldout task. Seven of the
   eight expand the Restricted table in `pod-security-standards.md`, which excerpts, `--brief`
   and `[Continue: …]` had cut. In three cases, exact-mode line listings were followed by reads
   of the lines around them (eJoBvA, zDn5K4, CBwLwa).
3. **Absent information (9 calls, plus requests inside many more).** These come from pages that
   other corpus pages link to but that the pinned corpus lacks.
   - All six Kubernetes-memo runs (lexical and hybrid) looked for the content of
     `tasks/administer-cluster/change-pv-reclaim-policy.md`, which `persistent-volumes.md:210`
     links to.
   - All three heldout runs looked for the enforce/audit/warn text of
     `concepts/security/pod-security-admission.md`. In heldout run 2, five calls did.
   - A clear absence signal (T4) would end these searches.
4. **Missing qualifiers (7).** These are new sub-points: `unhealthyPodEvictionPolicy`, drain
   `--disable-eviction`, PriorityClass `globalDefault`, readiness during termination. Three of
   the four meeting follow-ups are of this kind.
5. **No error, verification or skill-loading follow-ups.**
   - One call failed: heldout run 1, 7PKLpf, `Unknown question key "in"`. The agent did not
     retry it, so its purpose decides its cause (A).
   - The prompt tells this arm to read SKILL.md, and every run did so with Read before its first
     search, so this arm cannot show skill-loading rounds. The plugin arm measures them.
6. **Hybrid retrieval did not reduce follow-ups.** On the same task, the hybrid runs made 22
   follow-up calls and the lexical runs made 15, mostly wrong chunks in both. Each figure comes
   from one recorded set of three runs.
7. **The records task needed no follow-up.** Each receipts run listed `files`, then answered from
   one v1 batch.

The offline replay agrees (see `benchmarks/offline/README.md`). The first round showed this share
of the lines the final answers cite: batch 53 %, heldout 50 %, meeting 57 %, and hybrid 43 % as
recorded.

## What was not checked

- One annotator applied the rules. For a request that is close to an earlier one, the W/Q split
  is a judgement.
- Absence was checked by searching the pinned corpus for the page and the literal statement, not
  by reading every page.
- "Newly shown cited lines" counts only evidence that the final answer cites.
- All runs come from one Windows machine on one date. The hybrid runs are recorded only, not
  replayed.

## Evidence per call

Each call is identified by the last six characters of its recorded `tool_use` id. Rounds are
model rounds of the run. Paths are relative to the corpus root.

### batch-doktimoi (Kubernetes memo, lexical)

| Run | Call | Round | Cause | Evidence |
| --- | --- | --: | --- | --- |
| 1 | eyA516 | 3 | W | The first round asked about PDB versus rolling updates, `whenUnsatisfiable` and stabilization. Its passages lacked the cited lines, which came from `disruptions.md:133-145`, `topology-spread-constraints.md:76-126` and `horizontal-pod-autoscale.md:455-486` |
| 1 | B5iLbK | 3 | W | Re-asked reclaim policy, StatefulSet PVC retention, Delete and encryption at rest. Found `storage-classes.md:126-135`, `statefulset.md:387-436`, `persistent-volumes.md:201-210` and `encrypt-data.md:523-532` |
| 1 | 8H5jyt | 4 | W | Found maxUnavailable at `deployment.md:1189-1199`, between two chunks shown before, along with topology limitations, base64 and DNS (`multi-tenancy.md:208-234`). The reclaim-policy request found nothing new |
| 1 | 4JqkVy | 5 | A | Two of three requests sought content the corpus lacks: Secrets in Git, and the change-pv-reclaim-policy page. The third found `horizontal-pod-autoscale.md:89-121` |
| 2 | 4vh2EK | 3 | W | Re-asked `whenUnsatisfiable`, topology limitations, maxUnavailable and missing CPU requests. Found `topology-spread-constraints.md:95-126` and `605-623`, `deployment.md:1189-1310` and `horizontal-pod-autoscale.md:89-121` |
| 2 | 4g2vyT | 3 | W | Re-asked Secrets, reclaim policy and StatefulSet retention after the first round showed `ephemeral-volumes.md` and `persistent-volumes.md:710-718`. Found `secret.md:240-307`, `persistent-volumes.md:185-210` and `statefulset.md:387-436` |
| 2 | g6C8mM | 3 | Q | New sub-points: DNS egress, readiness during termination, and probe initial delays (`configure-liveness-readiness-startup-probes.md:349-429`) |
| 2 | kFNtkb | 4 | W | Re-asked Secrets (`secret.md:1-53`), StorageClass reclaim policy (`storage-classes.md:126-135`), drain (`disruptions.md:92-131`) and DNS (nothing found) |
| 2 | haYBBF | 4 | W | Read the chunks next to shown passages: `pod-lifecycle.md:634-660` and `topology-spread-constraints.md:66-94` |
| 2 | 9o5Vkv | 5 | A | Exact search for "DNS" in `network-policies.md` (no match), and a `--path` to the change-pv-reclaim-policy page, which is not in the corpus |
| 3 | PcZgvp | 3 | W | Re-asked involuntary disruptions, maxUnavailable, `whenUnsatisfiable`, SIGKILL and HPA without requests. Found `disruptions.md:21-65`, `deployment.md:1189-1199`, `topology-spread-constraints.md:76-126`, `pod-lifecycle.md:636-645` and `horizontal-pod-autoscale.md:89-165` |
| 3 | nyB3Bk | 3 | W | Re-asked Secrets (`secret.md:1-53`), reclaim inheritance (`persistent-volumes.md:201-210`), default deny and RBAC (`authorization.md:79-106`) |
| 3 | tnDqMR | 4 | W | Re-asked reclaim policy, Retain, topology limitations and base64. Found `storage-classes.md:126-135`, `persistent-volumes.md:185-199`, `topology-spread-constraints.md:605-623` and `encrypt-data.md:347-404` |
| 3 | KNdDNS | 4 | W | Read `pod-lifecycle.md:580-611`, the chunk between termination passages shown before |
| 3 | EMjxsH | 5 | A | Two of three requests sought statements the corpus lacks: "StorageClass objects cannot be updated once created", and the change-pv-reclaim-policy page. The third found `pod-v1.md:992-1012` |

### heldout (batch-platform memo, lexical)

| Run | Call | Round | Cause | Evidence |
| --- | --- | --: | --- | --- |
| 1 | FXt3vW | 3 | W | Re-asked quota on existing objects (nothing new), immutable ConfigMaps (`configmap.md:299-328`) and restricted fields (`cluster-level-pss.md:97-153`). One request sought the absent PSA mode text, and one asked a new sub-point (PriorityClass) |
| 1 | EJ8eGc | 3 | T | Read `node-pressure-eviction.md:315-345` around a passage that was cut in the first round (`325-331`), plus `taint-and-toleration.md:120-140` next to a shown chunk |
| 1 | jcKNMS | 4 | T | A brief batch returned the Restricted section (`pod-security-standards.md:313-456`, first shown cut at `429-434`) cut again. It also asked about quota and the absent PSA sentence |
| 1 | 585QtW | 5 | W | Searched for the namespace label syntax. Got `migrate-from-psp.md:247-272` again, nothing new |
| 1 | FRpAuc | 5 | T | Read the two passages cut in round 4 (`resource-quotas.md:48-77`, `pod-security-standards.md:313-456`). The output ended with `[Continue: …]` |
| 1 | 7PKLpf | 6 | A | A v1 batch for the enforce/audit/warn mode text, scoped to `pod-security-admission.md`, which is not in the corpus. It failed with `Unknown question key "in"` and was not retried |
| 1 | HH91yf | 6 | T | Followed `[Continue: …]` to `pod-security-standards.md:353-456` |
| 1 | cdy5HJ | 7 | W | The first round asked about PSA namespace labels. Found `migrate-from-psp.md:79-89` and `_index.md:2369-2383` |
| 1 | Q5fPgh | 8 | W | Re-asked warnings for workload resources and the warn label. Found `_index.md:2453-2468` |
| 2 | PpNa33 | 3 | O | First search for the quota and ConfigMap questions, which the first round did not cover |
| 2 | NvcKDK | 3 | O | First search for the eviction, Pod Security and ServiceAccount questions |
| 2 | ubWa7C | 4 | W | Re-asked NoExecute versus NoSchedule, node affinity and eviction order. Found `taint-and-toleration.md:101-150`, `pod-v1.md:1850-1876` and `node-pressure-eviction.md:318-362` |
| 2 | juf8xR | 5 | T | Got restricted-profile fields from another cut excerpt of `pod-security-standards.md`. The other requests sought the absent PSA sentence and TTL caveats (nothing new) |
| 2 | FUHvQB | 6 | A | Exact search for "user-facing warning": no match. The PSA page is not in the corpus |
| 2 | iRTiJg | 6 | T | Exact listing of the `runAsNonRoot` lines inside the cut Restricted section |
| 2 | ooMfMf | 7 | W | A brief search for PSA labels returned `migrate-from-psp.md:247-272` again, nothing new |
| 2 | CBwLwa | 7 | T | Read `pod-security-standards.md:330-440`, the range behind the cut excerpts and the exact listing |
| 2 | cat54H | 8 | A | Exact search for "Policy violations will": no match. The sentence is on the absent PSA page |
| 2 | e3PVgh | 9 | A | Ran `files` to look for a Pod Security admission page. There is none |
| 2 | W78AWK | 10 | W | Re-asked PSA labels and TTL caveats. Found `_index.md:2453-2468` and `job.md:737-793` |
| 2 | QEahVb | 11 | W | Read `_index.md:2385-2452`, the label sections before the warn-version passage |
| 2 | m7PbUR | 12 | W | Read `_index.md:2366-2384`, the enforce label section |
| 3 | jPx6s7 | 3 | W | Re-asked time zone and quota rules (`cron-jobs.md:176-188`, `resource-quotas.md:1-77`) and found the eviction order |
| 3 | Am6ckN | 3 | W | Re-asked taints, ConfigMap updates and PSA modes. Found `taint-and-toleration.md:101-191`, `updating-configuration-via-a-configmap.md:548-605` and `migrate-from-psp.md:247-272` |
| 3 | qXWPAf | 3 | Q | New sub-points: Pod backoff and restartPolicy, and PriorityClass `globalDefault` |
| 3 | yH8LkX | 4 | Q | Newly asked about warnings for workload resources (`_index.md:2453-2468`). The PSA sentence request found nothing |
| 3 | QeVVNp | 5 | T | Read `pod-security-standards.md:320-345` behind cut excerpts. The other range named `pod-security-admission.md`, which is not indexed |

### hybrid (Kubernetes memo, hybrid retrieval)

| Run | Call | Round | Cause | Evidence |
| --- | --- | --: | --- | --- |
| 1 | cktwiF | 3 | W | Re-asked the maxSkew definition and terminating endpoints. Found `topology-spread-constraints.md:76-93` and `167-194`, and `pod-lifecycle.md:612-634` |
| 1 | Gguy7T | 3 | W | Re-asked HPA without requests and stabilization. Found `horizontal-pod-autoscale.md:255-281` and `455-497` |
| 1 | sx5cdd | 3 | W | Re-asked Secrets, reclaim policy and StatefulSet deletion. Found `secret.md:1-53`, `persistent-volumes.md:185-199` and `710-718`, and `statefulset.md:47-64` |
| 1 | JNvdbH | 4 | W | Re-asked reclaim policy and the HPA ratio. Found `persistent-volumes.md:201-210` and `horizontal-pod-autoscale.md:129-165` |
| 1 | 1h7MCH | 4 | W | Re-asked topology limitations, unavailable domains, default deny and forced termination. Found `topology-spread-constraints.md:605-623`, `nodes.md:231-267`, `network-policies.md:234-262` and `pod-lifecycle.md:648-678` |
| 1 | CZYDJj | 5 | A | Exact searches for content the corpus lacks: "DNS" in `network-policies.md`, and the change-pv-reclaim-policy page. An HPA phrase did not match either |
| 1 | WUZa4a | 5 | W | Read the chunks next to shown passages: `pod-lifecycle.md:634-647` and `topology-spread-constraints.md:94-130` |
| 1 | xngQed | 6 | W | Exact searches in `horizontal-pod-autoscale.md` found lines asked about before. "cannot be updated once" and "port: 53" are absent |
| 1 | eJoBvA | 7 | T | Read `horizontal-pod-autoscale.md:88-102` around exact-mode line hits |
| 2 | NZotyx | 3 | W | Re-asked Secrets, preStop and HPA. Found `secret.md:1-53` and `pod-v1.md:992-1012` |
| 2 | fMED5c | 3 | W | Re-asked network plugin support, StatefulSet retention and readiness. Found `network-policies.md:45-49`, `stateful-set-v1.md:130-157` and `pod-lifecycle.md:474-500` |
| 2 | dKQ48D | 3 | Q | New sub-points: the eviction delay after node failure (`taint-and-toleration.md:261-290`) and PDB rounding (`configure-pdb.md:148-176`) |
| 2 | j5b8pZ | 4 | W | Exact searches for HPA and maxUnavailable lines asked about before. The reclaim-policy path does not exist |
| 2 | Cm7LHB | 4 | W | Exact searches for `DoNotSchedule`, `SIGTERM` and `Delete` in files shown before. "port: 53" is absent |
| 2 | zDn5K4 | 5 | T | Read six ranges around exact-mode line hits, such as `deployment.md:1189-1215` and `topology-spread-constraints.md:104-130` |
| 2 | Kmi6Kt | 6 | W | Re-asked DNS, StatefulSet deletion and topology limitations. Found `statefulset.md:47-64` and `topology-spread-constraints.md:605-623` |
| 3 | WoKe9Z | 3 | W | Re-asked HPA, Secrets, network plugins and reclaim policy. Found `horizontal-pod-autoscale.md:89-121`, `secret.md:1-53`, `network-policies.md:45-49` and `264-279`, and `persistent-volumes.md:185-199` |
| 3 | 4fXHFC | 3 | W | Re-asked OOM and throttling, involuntary disruptions, SIGKILL and maxUnavailable. Found `manage-resources-containers.md:871-926`, `disruptions.md:21-65`, `pod-lifecycle.md:559-582` and `deployment.md:1189-1199` |
| 3 | CqUkFx | 4 | W | Re-asked the HPA algorithm, probes, topology limitations and throttling. Found `horizontal-pod-autoscale.md:129-202`, `pod-lifecycle.md:474-500`, `topology-spread-constraints.md:605-623` and `manage-resources-containers.md:27-67` |
| 3 | FskPTR | 4 | W | Re-asked shutdown endpoints (`pod-lifecycle.md:612-645`) and encryption at rest (`encrypt-data.md:145-175`). The reclaim-policy request sought the absent task page, and `unhealthyPodEvictionPolicy` was new |
| 3 | 6WyRmS | 5 | A | Four requests, nothing new. Two sought absent statements (StorageClass immutability, the change-pv-reclaim-policy page) and two re-asked DNS and `DoNotSchedule`. The tie at 0 new lines goes to A |
| 3 | EXjG4B | 6 | W | Read four ranges: neighbours of shown passages (`topology-spread-constraints.md:93-135`, `network-policies.md:224-243`), a cut `pod-v1.md` passage, and the missing `change-pv-reclaim-policy.md` |

### meeting (Finnish PDB question, lexical)

| Run | Call | Round | Cause | Evidence |
| --- | --- | --: | --- | --- |
| 1 | 76s81s | 3 | Q | Newly asked about `unhealthyPodEvictionPolicy` (`configure-pdb.md:242-278`) and re-asked maxUnavailable (`deployment.md:1189-1199`). The eviction status 429 is not in the corpus |
| 2 | vE8utq | 3 | W | Re-asked maxUnavailable and drain. Found `deployment.md:1189-1199`, between two chunks shown in the first round, and `disruptions.md:92-131` |
| 3 | QRCgfw | 3 | Q | Newly asked about `unhealthyPodEvictionPolicy` and drain bypass (`kubectl_drain/_index.md:49-119`), and re-asked maxUnavailable |
| 3 | Neb45m | 4 | Q | Newly asked about spreading replicas (`disruptions.md:67-89`). The request for the 429 status found nothing because it is not in the corpus |
