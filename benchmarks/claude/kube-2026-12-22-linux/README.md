# Claude Kubernetes review on Linux (0.21.0 development branch)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 22 December 2026. The [standard task](../../task.md) on the 409 pinned files. `files` ran the agent's own file tools on an unindexed
copy, at `f343b07`; `plugin` ran Doktimoi as a plugin with its hooks at `d55cd03` later the
same day, while other heavy work ran on the computer, so times are not comparable. The runner, task and corpus are the same in both. Totals count provider input and output,
cached input once. `plugin-repeat` holds five more plugin runs of the same code.
Replaces `kube-2026-12-19-linux` (plugin at `4bc95d1`), in git history at `f97d4b3`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 976,740 | 174,421 | −82.1% |
| 2 | 1,057,256 | 163,448 | −84.5% |
| 3 | 912,457 | 213,871 | −76.6% |
| 4 | 840,057 | 133,554 | −84.1% |
| 5 | 759,392 | 134,902 | −82.2% |
| Mean | 909,180 | 164,039 | −82.0% |

Every plugin run used fewer tokens than its pair. Model rounds: 25.6 with file tools, 4.8 with the
plugin; list-price cost estimate $0.80 against $0.45 per run. The repeat used 197,775 tokens per run
(223,266, 211,343, 125,157, 203,361, 225,750), 5.6 rounds and $0.48; each run is below its files pair.

**Accuracy.** Qualifier screen (`qualifier-check.mjs`, six conditions a sound review states), file tools → plugin → repeat:
23 → 24 → 23 of 30. The StatefulSet feature gate is in 2 of 5 file-tools answers and 8 of 10
plugin answers. `countdownLine1008` passes in 2 file-tools answers and no plugin answer. That item only
tests for a citation of `pod-v1.md:1008`. Repeat run 5 states the not-ready rule as "Not-ready Pods", a
spelling the screen misses. Every other condition is in every plugin answer.

Cited phrases (`check-answers.mjs`): 81 → 68 → 79 of 100, against 83 at `fea0c95`. The low first
series led to the repeat and to reading by hand. The check needs a file name in each citation: plugin run 1,
8 of 20, shortens most to `(79-81)`, and all twelve phrases it "misses" are stated there. In the other
runs, the missing phrases are mostly stated in other words, such as "300 s" for "5 minutes". One point is
often really absent: that `minDomains` counts the global minimum as 0, which 4 of 5 answers at `fea0c95`
left out too. The new code did not cause the drop: replaying 30 recorded batches gives the same
output, byte for byte, with both versions. Not checked: whether every claim is supported by the
passage it cites.

The plugin arm at `fea0c95`, before an answer showed the value of a setting the question asks for,
is in git history at `21b9118`: 184,922 tokens per run over five runs, against 180,907 over ten here.

`followups.mjs`: 14 batch and 9 read calls, all reads of a suggested file, 158 of 174 status lines
`partial output_cap`.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/kube-2026-12-22-linux/files benchmarks/claude/kube-2026-12-22-linux/plugin
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/kube-2026-12-22-linux/files
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/kube-2026-12-22-linux/plugin
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/kube-2026-12-22-linux/plugin-repeat
node benchmarks/check-answers.mjs benchmarks/claude/kube-2026-12-22-linux/files
node benchmarks/check-answers.mjs benchmarks/claude/kube-2026-12-22-linux/plugin benchmarks/claude/kube-2026-12-22-linux/plugin-repeat
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/kube-2026-12-22-linux/files benchmarks/claude/kube-2026-12-22-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/kube-2026-12-22-linux/plugin
```
