# Claude Finnish statutes on Linux (development branch)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, Linux, Node 22.23.5, 19 December
2026. Doktimoi from the development branch at `4bc95d1` (0.20.4 plus the unreleased changes in
[the implementation plan](../../../docs/implementation-plan.md): W1, W11, the record and sheet
changes, `read` range snapping and the session-hint notes) as a plugin, against the agent's own
file tools, five pairs on the pinned [fi-law corpus](../../corpora/fi-law/) (26 questions, 5
with no documented answer). The two arms ran at the same time; the plugin arm with `--debrief`,
which runs after each measurement and does not count in it. Replaces the run of 18 December
(`fi-law-2026-12-18-linux`), which stays in the tree only as the default arm of the
[W2 variants](../w2-fi-law-2026-12-18-linux/README.md).

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 1,172,586 | 287,559 | −75.5% |
| 2 | 1,109,763 | 186,392 | −83.2% |
| 3 | 1,266,888 | 193,767 | −84.7% |
| 4 | 640,606 | 197,365 | −69.2% |
| 5 | 1,140,262 | 239,009 | −79.0% |
| Mean | 1,066,021 | 220,818 | −79.3% |

Model rounds: 23 with file tools, 5.6 with the plugin. List-price cost estimate $0.92 against
$0.54 per run. Index setup 2.6 s. Against the 18 December run the plugin arm used 4.8% fewer
tokens (232,043) in 0.2 fewer rounds.

**Accuracy**, by the corpus checker, equal in both arms and equal to the 18 December run: 70
supported answers, 35 for review, no false absence, every absent fact stated (25/25), no
answered negative and no invalid citation. The 35 review items were not hand-graded. Two
debriefs (runs 1 and 5) say their fl-04 answer left out the second evening-work exception
(until 24:00) that the checker counts as found; the file-tools answers were not read for it.

**Debriefs** (`plugin/*.debrief.txt`). Four of five runs sent 20 asks and held the other six
for the next round, although the session hint said to send them in the same turn: the hint
was reworded after this run. Three re-searched topics the first batch had reported "In no
source as typed"; that check is kept, as the absence is literal. Other leads: mark the
version in force in a multi-version appendix, and point an `output_cap` read at the whole
section.

`followups.mjs`: 19 batch and 12 read calls, every read of a suggested file, 149 of 193
status lines `partial output_cap`.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/fi-law-2026-12-19-linux/files benchmarks/claude/fi-law-2026-12-19-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/fi-law benchmarks/claude/fi-law-2026-12-19-linux/files benchmarks/claude/fi-law-2026-12-19-linux/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/fi-law-2026-12-19-linux/files benchmarks/claude/fi-law-2026-12-19-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/fi-law-2026-12-19-linux/plugin
```
