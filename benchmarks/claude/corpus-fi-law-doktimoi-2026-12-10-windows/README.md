# Held-out fi-law corpus, Doktimoi arm rerun, Windows

10 December 2026, Doktimoi 0.17.2 (working tree after commit `a869de4`), Claude Code 2.1.340, `claude-opus-5-5` at medium effort, Windows 11 Pro (10.0.26200), Node 26.13.0. Clean benchmark: project settings only, allow-listed tools, no MCP servers, no plugins; the Doktimoi arm gets the skill path in its prompt. Lexical retrieval. Three runs of Doktimoi (`--arm doktimoi --pairs 3`), without a batching instruction. The [fi-law corpus](../../corpora/fi-law/README.md) is 72 Finnish acts and decrees (2.8 MB, in Finnish); the task is 26 questions, 21 with an answer and 5 whose answer is absent.

This version adds a ranking fix: the table tags of raw HTML lines are left out of the search text.

This folder holds only the Doktimoi arm. The control (Read/Grep/Glob) was not rerun: its numbers are those of the three control runs of 9 December in [corpus-fi-law-2026-12-09-windows](../corpus-fi-law-2026-12-09-windows/README.md), which were measured the day before on the same machine. The comparison below is therefore **not a same-day pair**.

| Arm | Total tokens | Agent time | Cost (USD equivalent) | Model rounds | Index build |
| --- | ---: | ---: | ---: | ---: | ---: |
| Read/Grep/Glob control (9 December) | 893,662 | 99.6 s | $0.892 | 13.0 | n/a |
| Doktimoi 0.17.2 (10 December) | 406,155 (−54.6%) | 77.9 s (−21.8%) | $0.745 (−16.5%) | 5.7 (−56.4%) | 3.7 s |

Per run: Doktimoi used 258,024, 515,702 and 444,739 tokens (cost $0.689, $0.771, $0.776), 4, 7 and 6 model rounds, 71.5, 87.0 and 75.3 s of agent time, and 3.0, 3.2 and 4.9 s to build the index. The control's per-run numbers are in its own folder. Indexing is not in agent time.

The mean of 406,155 tokens is higher than the 333,354 of the three 0.17.0 runs, but with three runs ranging from 258,024 to 515,702 tokens this is within the spread seen between runs. It is not evidence that 0.17.2 is better or worse than 0.17.0 in tokens. The savings against the control are smaller than the 62.7% (tokens) and 25.0% (cost) recorded for 0.17.0, and they come from runs on a different day.

## Accuracy

`node benchmarks/corpora/check-answers.mjs benchmarks/corpora/fi-law benchmarks/claude/corpus-fi-law-doktimoi-2026-12-10-windows` over the 63 positive answers (21 questions, three runs), plus [hand-grades.json](hand-grades.json): the 21 answers the checker could not decide (fl-07, fl-09, fl-12, fl-13, fl-15, fl-17 and fl-22 in each run) were graded by a Claude (Sonnet) session against the reference answer, expected sources and the cited corpus lines, not by a person. There is only one arm in this folder, so the grading was not "blind to arm"; the grader was given the items in a shuffled order without run numbers.

| Arm | Supported by the checker | Hand-graded correct | Hand-graded partial | Wrong | Negatives stated absent | Invalid citations |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Doktimoi 0.17.2 | 42 | 21 | 0 | 0 | 15/15 | 0 |

So 63 of 63 positives are supported or correct, the same as the control's 63 of 63 on 9 December (0.17.0 had 62 of 63). No false absence, no value missing and no uncited answer. The 0.17.0 partial grade (fl-22 in run 3, an answer opening with "Generally yes") did not recur: all three answers to fl-22 now open with "No".

fl-20 (beer tax): all three runs give 36,71 c/cl, the amount of the tables in force. In the stopped competitor comparison's fi-law run on 0.17.1 ([prereg-2026-12-10-windows/fi-law-doktimoi](../prereg-2026-12-10-windows/fi-law-doktimoi)) the Doktimoi answer was 38,05, the amount of the superseded table, and this is what the 0.17.2 ranking fix addresses. In the three 0.17.0 runs the answer was right, so before the fix one answer in four was wrong. The reference answer in `questions.json` was corrected to 36,71 on 10 December (see the [corpus README](../../corpora/fi-law/README.md)), so the checker now counts all three fl-20 answers as supported. Three runs after the fix cannot show that the problem is gone; they show that it did not recur.

## Audit

No failed audit, no failed command, no operation error and no denied call. Nine Doktimoi searches came back empty (none, six and three in runs 1 to 3).

## Not checked

Whether each claim is supported by the passage it cites, beyond the checker's expected-source match and the hand grades above. The hand grader is a model of the same family as the agent under test. Claims in the answers beyond the question (for example the earlier beer tax amounts that two fl-20 answers mention) were not checked. The control was not rerun on 10 December, so token, time and cost differences against it include any day-to-day difference.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm doktimoi --pairs 3 --corpus benchmarks/corpora/fi-law --task benchmarks/corpora/fi-law/task.md --output benchmarks/claude/corpus-fi-law-doktimoi-2026-12-10-windows
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/fi-law benchmarks/claude/corpus-fi-law-doktimoi-2026-12-10-windows
```
