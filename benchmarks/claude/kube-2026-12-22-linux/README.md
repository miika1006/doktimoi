# Claude Kubernetes review on Linux (0.21.0 development branch)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 22 December 2026. The [standard task](../../task.md) on the 409 pinned files. `files` ran the agent's own file tools on an unindexed
copy, at `f343b07`; `plugin` ran Doktimoi as a plugin with its hooks at `fea0c95` later the
same day, while other heavy work ran on the computer, so times are not comparable. The runner, task and corpus are the same in both. Totals count provider input and output,
cached input once.
Replaces `kube-2026-12-19-linux` (plugin at `4bc95d1`), in git history at `f97d4b3`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 976,740 | 179,748 | −81.6% |
| 2 | 1,057,256 | 134,183 | −87.3% |
| 3 | 912,457 | 217,418 | −76.2% |
| 4 | 840,057 | 174,226 | −79.3% |
| 5 | 759,392 | 219,034 | −71.2% |
| Mean | 909,180 | 184,922 | −79.7% |

Every plugin run used fewer tokens than its pair. Model rounds: 25.6 with file tools, 5.2 with the
plugin; list-price cost estimate $0.80 against $0.48 per run.

**Accuracy.** Qualifier screen (`qualifier-check.mjs`, six conditions a sound review states): 23/30
with both. The StatefulSet feature gate is in 2 of 5 file-tools answers and 3 of 5 plugin answers.
`countdownLine1008` passes in 2 file-tools answers and no plugin answer. That item only tests for a
citation of `pod-v1.md:1008`. Every other condition is in 5 of 5 plugin answers.
Cited phrases (`check-answers.mjs`): 81/100 with file tools, 83/100 with the plugin. The check is
literal and the missing phrases were not reviewed by hand. Not checked: whether every claim is
supported by the passage it cites.

The plugin arm at `b7d7851`, before the skill told agents to ask in the question's own words and long HTML blocks were indexed in parts,
is in git history at `38eb23a`: 189,603 tokens per run over ten runs, 48/60 and 152/200. This corpus
did not suggest the change.

`followups.mjs`: 16 batch and 12 read calls, all reads of a suggested file, 162 of 186 status lines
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
