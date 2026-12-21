# Claude Kubernetes review on Windows (development branch)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, Windows 11 Pro (10.0.26200), Node
26.13.0, 21 December 2026. Doktimoi from the development branch at `96099af` (0.20.4 plus the
unreleased changes in [the implementation plan](../../../docs/implementation-plan.md)). The
[standard task](../../task.md) on the 409 pinned files. `files` ran the agent's own file tools on
an unindexed copy; `plugin` loaded Doktimoi as a Claude Code plugin with its hooks and a fresh
lexical index, with no installed Doktimoi on PATH (the runner checks). The plugin arm ran first,
then the file-tools arm. Totals count provider input and output, cached input once. Index setup
is separate (mean 8.3 s). Replaces the first runs in this folder (commit `20ef30c`), whose
plugin arm had run an installed 0.20.4 CLI. The Linux run of 19 December is the same task on
another OS; the earlier Windows Kubernetes studies (batched arms, model trial) used other arms or
instructions and stay. The definition lines added later (`e7c74cb` to `deb477f`) leave every
Kubernetes output of `offline-metric.mjs` unchanged, so this plugin arm was not rerun.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 377,067 | 223,952 | −40.6% |
| 2 | 507,275 | 151,155 | −70.2% |
| 3 | 847,739 | 231,140 | −72.7% |
| 4 | 1,132,369 | 222,455 | −80.4% |
| 5 | 674,740 | 216,115 | −68.0% |
| Mean | 707,838 | 208,963 | −70.5% |

Every plugin run used fewer tokens than its pair. Model rounds: 16.6 with file tools, 4.8 with
the plugin; list-price cost estimate $0.74 against $0.52 per run; agent time 110 s against
81 s.

**Accuracy.** Qualifier screen (`qualifier-check.mjs`, six conditions a sound review states):
file tools 23/30, plugin 24/30. The StatefulSet feature gate is in 3 of 5 file-tools answers and
4 of 5 plugin answers; the line-1008 countdown in no answer of either arm.

Cited phrases (`check-answers.mjs`, a literal reference phrase inside a cited range): file
tools 71/80 in runs 1–4 (run 5 cites bare `[130-131]` ranges the checker cannot parse), plugin
79/100. Each missing phrase, and all of file-tools run 5, was read by hand:

- `termination-clock` is missing in all ten answers; both arms describe `preStop` running inside
  the grace period with the 2-second extension, but none states that the countdown begins before
  the hook.
- Stated with a citation of another supporting range (all other plugin misses): the 300-second
  downscale window (`hpa-downscale`), additive network policies (`network-additive`),
  `secret-encoding`, `pvc-retain`, `hpa-missing`, `startup`; in the file-tools arm
  `hpa-missing`, `network-plugin`, `pvc-retain` and `startup`.
- Partly stated: `zone-loss` in file-tools run 4 and plugin run 1 says replacement Pods may stay
  Pending when a zone is lost, without the global minimum of 0.
- File-tools run 5 states every point except `termination-clock`.

By hand both arms cover the reference points except these, equally: `termination-clock` missed
in 5 answers and `zone-loss` given in part once. Not checked: whether every claim is supported
by the passage it cites.

`followups.mjs`: 20 batch and 8 read calls, 8 of them of a suggested file, 15 later batches,
165 of 191 status lines `partial output_cap`.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/kube-2026-12-21-windows/files benchmarks/claude/kube-2026-12-21-windows/plugin
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/kube-2026-12-21-windows/files
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/kube-2026-12-21-windows/plugin
node benchmarks/check-answers.mjs benchmarks/claude/kube-2026-12-21-windows/files benchmarks/claude/kube-2026-12-21-windows/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/kube-2026-12-21-windows/files benchmarks/claude/kube-2026-12-21-windows/plugin
```
