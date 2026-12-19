# Claude Finnish statutes on Linux (development branch)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, Linux, Node 22.23.5, 19 December
2026. Doktimoi from the development branch as a plugin, against the agent's own file tools,
five pairs on the pinned [fi-law corpus](../../corpora/fi-law/) (26 questions, 5 with no
documented answer). The file-tools arm ran at `4bc95d1`; the plugin arm is a rerun at
`3dfe534` (the session hint now says to send every batch of more than 20 questions at once,
and a lacking term held by one source is named), later the same day, with `--debrief`, which
runs after each measurement and does not count in it. Replaces the run of 18 December
(`fi-law-2026-12-18-linux`), which stays in the tree only as the default arm of the
[W2 variants](../w2-fi-law-2026-12-18-linux/README.md).

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 1,172,586 | 177,303 | −84.9% |
| 2 | 1,109,763 | 169,632 | −84.7% |
| 3 | 1,266,888 | 170,063 | −86.6% |
| 4 | 640,606 | 170,318 | −73.4% |
| 5 | 1,140,262 | 296,048 | −74.0% |
| Mean | 1,066,021 | 196,673 | −81.6% |

Model rounds: 23 with file tools, 4.4 with the plugin. List-price cost estimate $0.92 against
$0.57 per run. Index setup 2.6 s.

**The batch hint.** The plugin arm first ran at `4bc95d1` alongside the file-tools arm (in git
history before this README's last change): 220,818 tokens and 5.6 rounds per run, and four of
five runs sent 20 questions and held the other six for the next round. With the reworded hint
three of five sent both batches in the same round; tokens fell 10.9% and rounds by 1.2, with
the same accuracy.

**Accuracy**, by the corpus checker, equal in both arms and in both plugin runs: 70 supported
answers, 35 for review, no false absence, every absent fact stated (25/25), no answered
negative and no invalid citation. The 35 review items were not hand-graded.

**Debriefs** (`plugin/*.debrief.txt`). Other leads: mark the version in force in a
multi-version appendix, return whole HTML table rows, and point an `output_cap` read at the
whole section.

`followups.mjs`: 20 batch and 12 read calls, every read of a suggested file, 151 of 184
status lines `partial output_cap`.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/fi-law-2026-12-19-linux/files benchmarks/claude/fi-law-2026-12-19-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/fi-law benchmarks/claude/fi-law-2026-12-19-linux/files benchmarks/claude/fi-law-2026-12-19-linux/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/fi-law-2026-12-19-linux/files benchmarks/claude/fi-law-2026-12-19-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/fi-law-2026-12-19-linux/plugin
```
