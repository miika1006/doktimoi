# Claude Kubernetes review on Windows (development branch)

**Correction:** the plugin arm did not run the branch's CLI. The user-installed Doktimoi 0.20.4
plugin (installed on this machine since 3 November) had its `bin/` on the PATH of the Claude Code
session that started the runner, and the measured sessions inherited it ahead of the
`--plugin-dir` checkout, so every bare `doktimoi` command ran the released 0.20.4 CLI with the
branch's skill and hooks. The numbers below measure that combination, not `a2086b8`. The runner
now refuses plugin arms while such a copy is installed or on PATH; a rerun will replace this arm.

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, Windows 11 Pro (10.0.26200), Node
26.13.0, 21 December 2026. Doktimoi from the development branch at `a2086b8` (0.20.4 plus the
unreleased changes in [the implementation plan](../../../docs/implementation-plan.md)). The
[standard task](../../task.md) on the 409 pinned files. `files` ran the agent's own file tools on
an unindexed copy; `plugin` loaded Doktimoi as a Claude Code plugin with its hooks and a fresh
lexical index. The arms ran one after the other. Totals count provider input and output, cached
input once. Index setup is separate (mean 8.7 s). A new benchmark next to the Linux run of
19 December; the earlier Windows Kubernetes studies (batched arms, model trial) used other arms
or instructions and stay.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 545,723 | 315,553 | −42.2% |
| 2 | 727,234 | 267,387 | −63.2% |
| 3 | 711,849 | 299,402 | −57.9% |
| 4 | 855,221 | 238,152 | −72.2% |
| 5 | 514,920 | 234,303 | −54.5% |
| Mean | 670,989 | 270,959 | −59.6% |

Every plugin run used fewer tokens than its pair. Model rounds: 15.4 with file tools, 5.6 with
the plugin; list-price cost estimate $0.77 against $0.62 per run; agent time 112 s against
103 s.

**Accuracy.** Qualifier screen (`qualifier-check.mjs`, six conditions a sound review states):
file tools 21/30, plugin 24/30. The StatefulSet feature gate is in 1 of 5 file-tools answers and
4 of 5 plugin answers; the line-1008 countdown in no answer of either arm.

Cited phrases (`check-answers.mjs`, a literal reference phrase inside a cited range): file
tools 92/100, plugin 74/100; every cited range exists. Each missing phrase was read by hand:

- `termination-clock` is missing in all ten answers; both arms describe `preStop` running inside
  the grace period with the 2-second extension, but none states that the countdown begins before
  the hook.
- Stated with a citation of another supporting range (most plugin misses): the 300-second
  downscale window (`hpa-downscale`, 5 answers), Retain for StatefulSet PVCs (`pvc-retain`, 4),
  additive network policies (`network-additive`, 3 of 4), `terminating-endpoints`, `rollout-limit`,
  `pdb-failure`, `secret-encoding`, `network-plugin`, and in the file-tools arm `oom`,
  `hpa-requests` and `secret-pod-access`.
- Partly stated: `zone-loss` in plugin runs 1 and 4 says replacement Pods stay Pending when a
  zone is lost, without the global minimum of 0.
- Not stated: plugin run 4 does not say that network policies combine additively.

By hand both arms cover the reference points except these: file tools miss `termination-clock`
in 5 answers; the plugin misses it in 5, gives `zone-loss` in part twice and misses
`network-additive` once. Not checked: whether every claim is supported by the passage it cites.

One plugin call (run 2) was not auto-approved: the agent appended `--timeout 120000` to a
`batch` command, which is not a Doktimoi option, so the hook correctly left it to the
permission prompt; the agent reran it without the option.

`followups.mjs`: 31 batch and 11 read calls, 11 of them of a suggested file, 162 of 195 status
lines `partial output_cap`.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/kube-2026-12-21-windows/files benchmarks/claude/kube-2026-12-21-windows/plugin
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/kube-2026-12-21-windows/files
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/kube-2026-12-21-windows/plugin
node benchmarks/check-answers.mjs benchmarks/claude/kube-2026-12-21-windows/files benchmarks/claude/kube-2026-12-21-windows/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/kube-2026-12-21-windows/files benchmarks/claude/kube-2026-12-21-windows/plugin
```
