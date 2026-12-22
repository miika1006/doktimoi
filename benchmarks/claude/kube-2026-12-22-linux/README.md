# Claude Kubernetes review on Linux (0.21.0 development branch)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 22 December 2026. The [standard task](../../task.md) on the 409 pinned files. `files` ran the agent's own file tools on an unindexed
copy, at `f343b07`; `plugin` ran Doktimoi as a plugin with its hooks at `b7d7851` later the
same day, while other heavy work ran on the computer, so times are not comparable. The runner, task and corpus are the same in both. Totals count provider input and output,
cached input once.
Replaces `kube-2026-12-19-linux` (plugin at `4bc95d1`), in git history at `f97d4b3`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 976,740 | 169,222 | −82.7% |
| 2 | 1,057,256 | 133,759 | −87.3% |
| 3 | 912,457 | 257,755 | −71.8% |
| 4 | 840,057 | 127,235 | −84.9% |
| 5 | 759,392 | 130,428 | −82.8% |
| Mean | 909,180 | 163,680 | −82.0% |

Every plugin run used fewer tokens than its pair. Model rounds: 25.6 with file tools, 4.8 with the
plugin; list-price cost estimate $0.80 against $0.45 per run. `plugin-repeat` holds five more plugin
runs of the same code: 215,526 tokens per run (190,651, 248,157, 213,367, 241,082, 184,373), 5.6
rounds and $0.53. Those agents searched more (24 batch calls against 17); each run is still below its
files pair, and the mean of all ten is 189,603 (−79.1%).

**Accuracy.** Qualifier screen (`qualifier-check.mjs`, six conditions a sound review states): 23/30
with file tools, 23/30 with the plugin, 25/30 in the repeat. The StatefulSet feature gate is in 2 of
5 file-tools answers and 8 of 10 plugin answers. Plugin run 5 leaves out how the autoscaler treats
Pods that are not ready, as one file-tools run does; the repeat states it in 5 of 5.
`countdownLine1008` passes in 2 file-tools answers and 1 of 10 plugin answers. That item only tests
for a citation of `pod-v1.md:1008`; the plugin answers take the grace period from `pod-lifecycle.md`.
Cited phrases (`check-answers.mjs`): 81/100 with file tools, 80/100 with the plugin, 72/100 in the
repeat. The check is literal. Read by hand, the phrase missing most, the default downscale window, is
in 10 of 10 plugin answers as "300 s", and so is what `Retain` does; the other missing phrases were
not all reviewed. Not checked: whether every claim is supported by the passage it cites.

The plugin arm at `0d5bbd9`, before read hints named what an answer lacks and tables kept a row with their header, is
in git history at `da47730`: 169,117 tokens per run, 4.8 rounds, 24/30 and 80/100. This corpus did
not suggest that change.

`followups.mjs`: 17 batch and 7 read calls, all reads of a suggested file, 153 of 179 status lines
`partial output_cap`; in the repeat 24 and 10 calls, 186 of 214.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/kube-2026-12-22-linux/files benchmarks/claude/kube-2026-12-22-linux/plugin
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/kube-2026-12-22-linux/files
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/kube-2026-12-22-linux/plugin
node benchmarks/check-answers.mjs benchmarks/claude/kube-2026-12-22-linux/files
node benchmarks/check-answers.mjs benchmarks/claude/kube-2026-12-22-linux/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/kube-2026-12-22-linux/files benchmarks/claude/kube-2026-12-22-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/kube-2026-12-22-linux/plugin
```
