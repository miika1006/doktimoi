# Claude Kubernetes review on Linux (0.21.0 development branch)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 22 December 2026. The [standard task](../../task.md) on the 409 pinned files. `files` ran the agent's own file tools on an unindexed
copy, at `f343b07`; `plugin` ran Doktimoi as a plugin with its hooks at `21215e6` later the
same day, while other heavy work ran on the computer, so times are not comparable. The runner, task and corpus are the same in both. Totals count provider input and output,
cached input once.
Replaces `kube-2026-12-19-linux` (plugin at `4bc95d1`), in git history at `f97d4b3`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 976,740 | 130,491 | −86.6% |
| 2 | 1,057,256 | 205,226 | −80.6% |
| 3 | 912,457 | 174,596 | −80.9% |
| 4 | 840,057 | 135,033 | −83.9% |
| 5 | 759,392 | 233,106 | −69.3% |
| Mean | 909,180 | 175,690 | −80.7% |

Every plugin run used fewer tokens than its pair. Model rounds: 25.6 with file tools, 5.0 with the
plugin; list-price cost estimate $0.80 against $0.47 per run.

**Accuracy.** Qualifier screen (`qualifier-check.mjs`, six conditions a sound review states): 23/30
with file tools, 24/30 with the plugin. The StatefulSet feature gate is in 2 of 5 file-tools answers
and 4 of 5 plugin answers. `countdownLine1008` passes in 2 file-tools answers and no plugin answer. That item only
tests for a citation of `pod-v1.md:1008`; read by hand, every plugin answer states the fact, that a
preStop hook runs inside the grace period, from `pod-lifecycle.md`. Cited phrases
(`check-answers.mjs`): 81/100 with file tools, 78/100 with the plugin. The two phrases missing more
often than in the previous plugin arm (zone loss, the network plugin NetworkPolicy needs) are stated
in all five answers, from other passages; the others were not reviewed one by one. Not checked: whether every claim is supported by the passage it cites.

The plugin arm at `b43bb3b`, where a batch took at most 20 questions, is in git history at `80ac8c8`:
182,911 tokens per run, 5.2 rounds, 24/30 and 81/100. Every first batch here held 22 to 31 questions.

`followups.mjs`: 15 batch and 12 read calls, all reads of a suggested file, 153 of 180 status lines
`partial output_cap`.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/kube-2026-12-22-linux/files benchmarks/claude/kube-2026-12-22-linux/plugin
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/kube-2026-12-22-linux/files
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/kube-2026-12-22-linux/plugin
node benchmarks/check-answers.mjs benchmarks/claude/kube-2026-12-22-linux/files
node benchmarks/check-answers.mjs benchmarks/claude/kube-2026-12-22-linux/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/kube-2026-12-22-linux/files benchmarks/claude/kube-2026-12-22-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/kube-2026-12-22-linux/plugin
```
