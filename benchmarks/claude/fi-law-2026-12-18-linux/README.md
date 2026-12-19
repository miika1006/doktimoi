# Claude Finnish statutes on Linux (development branch, W1)

Superseded as the fi-law result by [fi-law-2026-12-19-linux](../fi-law-2026-12-19-linux/README.md).
Kept only as the default arm of the [W2 variants](../w2-fi-law-2026-12-18-linux/README.md).

Claude Code 2.1.352, `claude-opus-5-5` at medium effort, Linux, Node 22.23.5, 18 December
2026. Doktimoi from the development branch at `886b650` (0.20.4 plus the unreleased changes in
[the implementation plan](../../../docs/implementation-plan.md), including W1, the Finnish
`-si` noun keys) as a plugin, against the agent's own file tools, five pairs on the pinned
[fi-law corpus](../../corpora/fi-law/) (26 questions, 5 with no documented answer). The two
arms ran at the same time. Replaces the 0.20.1 run of 17 December (`fi-law-2026-12-17-linux`,
in git history before this commit).

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 1,131,784 | 172,826 | −84.7% |
| 2 | 985,488 | 178,853 | −81.9% |
| 3 | 950,713 | 249,091 | −73.8% |
| 4 | 1,125,201 | 241,203 | −78.6% |
| 5 | 1,090,781 | 318,240 | −70.8% |
| Mean | 1,056,793 | 232,043 | −78.0% |

Model rounds: 22.6 with file tools, 5.8 with the plugin. List-price cost estimate $0.92
against $0.57 per run. Index setup 2.5 s. Against the 0.20.1 run the plugin arm used 1.9%
more tokens (227,822) in the same 5.8 rounds; the file-tools arm used 38% more (763,685), so
the change in the saving comes from the control, not from Doktimoi.

**Accuracy**, by the corpus checker, equal in both arms and equal to the 0.20.1 run: 70
supported answers, 35 for review, no false absence, every absent fact stated (25/25), no
answered negative and no invalid citation. The 35 review items were not hand-graded.

**W1 check by hand:** question fl-01 (holiday earned per month in the first year) answers
"two weekdays per full month" in all ten answers and cites vuosilomalaki §5 (lines 54–57)
in every one.

Five plugin calls (one per run) sent more than 20 `--ask` values and were told to split
them, as in the 0.20.1 run (3). `followups.mjs`: 28 batch and 10 read calls, every read of a
suggested file, 124 of 172 status lines `partial output_cap` (0.20.1: 22, 11, 127 of 175).

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/fi-law-2026-12-18-linux/files benchmarks/claude/fi-law-2026-12-18-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/fi-law benchmarks/claude/fi-law-2026-12-18-linux/files benchmarks/claude/fi-law-2026-12-18-linux/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/fi-law-2026-12-18-linux/files benchmarks/claude/fi-law-2026-12-18-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/fi-law-2026-12-18-linux/plugin
```
