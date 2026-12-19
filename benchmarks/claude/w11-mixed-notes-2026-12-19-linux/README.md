# Claude mixed-notes on Linux (development branch, W11)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, Linux, Node 22.23.5, 19 December
2026. Doktimoi from the development branch at `d7fb962` (0.20.4 plus the unreleased changes
in [the implementation plan](../../../docs/implementation-plan.md), W11 included) as a
plugin, against the agent's own file tools, five pairs on the pinned
[mixed-notes corpus](../../corpora/mixed-notes/) (24 questions, 4 with no documented answer).
The two arms ran at the same time. Replaces the 0.20.3 run of 17 December
(`mixed-notes-2026-12-17-linux`, three pairs, in git history before this commit).

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 749,947 | 124,577 | −83.4% |
| 2 | 724,578 | 166,464 | −77.0% |
| 3 | 999,240 | 166,380 | −83.3% |
| 4 | 818,352 | 156,610 | −80.9% |
| 5 | 579,002 | 163,036 | −71.8% |
| Mean | 774,224 | 155,413 | −79.9% |

Every plugin run used fewer tokens than its pair. Model rounds: 19.2 with file tools, 3.8
with the plugin.

**Accuracy** (`benchmarks/corpora/check-answers.mjs`): supported positives 87 with file tools
and 85 with the plugin of 100, review 10 and 9, no false absence in either arm. Absent facts
stated: 19/20 with file tools (run 4 answered mn-21), 20/20 with the plugin.

Read by hand, every item the checker marks missing in the plugin arm is a checker false
negative: mn-01, mn-02 and mn-19 ("uncited") give the right value and cite the Finnish or
English twin of the expected page, which holds the same fact (checked in the cited lines);
mn-08 writes "klo 5.00" for 5:00; mn-06, missing in two plugin and three file-tools answers,
writes "29 December 2017" for 29.12.2017. Counting those as found: file tools 90, plugin 91
of 100. The review items were not hand-graded.
