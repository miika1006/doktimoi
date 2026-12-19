# Claude Kubernetes review on Linux (development branch)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, Linux, Node 22.23.5, 19 December
2026. Doktimoi from the development branch at `4bc95d1` (0.20.4 plus the unreleased changes in
[the implementation plan](../../../docs/implementation-plan.md)). The [standard task](../../task.md)
on the 409 pinned files. `files` ran the agent's own file tools on an unindexed copy; `plugin`
loaded Doktimoi as a Claude Code plugin with its hooks and a fresh lexical index. The arms ran
at the same time. Totals count provider input and output, cached input once. Index setup is
separate (6.4–7.1 s). Replaces the ten pairs of 0.20.1 (`kube-2026-12-17-linux`, 17 December)
and the plugin-only W11 run (`w11-kube-2026-12-19-linux`), both in git history before this
commit.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 1,278,762 | 175,513 | −86.3% |
| 2 | 719,603 | 162,081 | −77.5% |
| 3 | 909,836 | 179,669 | −80.3% |
| 4 | 889,823 | 205,666 | −76.9% |
| 5 | 601,911 | 219,866 | −63.5% |
| Mean | 879,987 | 188,559 | −78.6% |
Every plugin run used fewer tokens than its pair. Model rounds: 24.4 with file tools, 5.2 with
the plugin; list-price cost estimate $0.74 against $0.48 per run. Against the 0.20.1 run the
plugin arm used 4.0% more tokens (181,263 over ten pairs; the W11 run 174,529).

**Accuracy.** Qualifier screen (`qualifier-check.mjs`, six conditions a sound review states):
file tools 23/30, plugin 25/30. The StatefulSet feature gate is in 2 of 5 file-tools answers
and 5 of 5 plugin answers; the line-1008 countdown in 1 file-tools answer and no plugin answer.
Cited phrases (`check-answers.mjs`, a literal phrase in the cited range): file tools 74/80 over
the four answers it parses (run 5 used `Lx–y` ranges under `###` headings, which it does not
read), plugin 75/100. As in the 0.20.1 run, part of the plugin's lower phrase count is the
check, not the answer; the missing phrases were not reviewed one by one. All cited ranges that
the check parses exist. Not checked: whether every claim is supported by the passage it cites.

`followups.mjs`: 24 batch and 10 read calls, 9 of them of a suggested file, 160 of 197 status
lines `partial output_cap`.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/kube-2026-12-19-linux/files benchmarks/claude/kube-2026-12-19-linux/plugin
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/kube-2026-12-19-linux/files
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/kube-2026-12-19-linux/plugin
node benchmarks/check-answers.mjs benchmarks/claude/kube-2026-12-19-linux/plugin
```
