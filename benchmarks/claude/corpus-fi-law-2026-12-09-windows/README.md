# Held-out fi-law corpus, Windows: control arm

9 December 2026, Claude Code 2.1.340, `claude-opus-5-5` at medium effort, Windows 11 Pro (10.0.26200), Node 26.13.0. Clean benchmark: project settings only, allow-listed tools, no MCP servers, no plugins. This folder holds the ordinary-file-tools control (Read/Grep/Glob, no batching instruction) of three alternating pairs (`--arm both`); the Doktimoi 0.17.0 arm of these pairs was superseded and is no longer kept here. The current Doktimoi arm is in [corpus-fi-law-doktimoi-2026-12-10-windows](../corpus-fi-law-doktimoi-2026-12-10-windows/README.md), run on Doktimoi 0.17.2 on 10 December. That run did not repeat the control, so comparisons against these numbers are not same-day pairs: the control is from the day before, on the same machine. The [fi-law corpus](../../corpora/fi-law/README.md) is 72 Finnish acts and decrees (2.8 MB, in Finnish); the task is 26 questions, 21 with an answer and 5 whose answer is absent.

| Arm | Total tokens | Agent time | Cost (USD equivalent) | Model rounds |
| --- | ---: | ---: | ---: | ---: |
| Read/Grep/Glob control | 893,662 | 99.6 s | $0.892 | 13.0 |

Per run: the control used 910,666, 937,196 and 833,124 tokens (cost $0.91, $0.90, $0.87).

## Accuracy

`node benchmarks/corpora/check-answers.mjs benchmarks/corpora/fi-law <folder>` over the 63 positive answers (21 questions, three runs), plus [hand-grades.json](hand-grades.json): every answer the checker could not decide was graded by a Claude (Sonnet) session against the reference answer and expected sources, not by a person. The grading was done blind to the arm, together with the answers of the Doktimoi 0.17.0 arm that has since been removed from this folder.

| Arm | Supported by the checker | Hand-graded correct | Hand-graded partial | Wrong | Negatives stated absent | Invalid citations |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Read/Grep/Glob control | 40 | 23 | 0 | 0 | 15/15 | 0 |

So 63 of 63 positives are supported or correct. No false absence.

Reference check: fl-20 (beer tax) is key-value-missing in two control answers, and both give 36,71 c/cl from the tables at lines 193 and 331 of the statute, while the reference answer said 38,05 from the table at line 766. The hand grade accepts the 36,71 answers; the 38,05 table is the superseded 2021 one and the tables behind 36,71 are in force, so `questions.json` was corrected on 2026-12-10 as a recorded deviation (see the [corpus README](../../corpora/fi-law/README.md)); the grades and numbers here are unchanged. Run again after the correction, the checker counts those two answers as supported (42 supported and 21 for review); the table keeps the counts of 9 December.

## Audit

No failed audit. The control had three denied commands and one failed command.

## Not checked

Whether each claim is supported by the passage it cites, beyond the checker's expected-source match and the hand grades above. The hand grader is a model of the same family as the agent under test.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm both --pairs 3 --corpus benchmarks/corpora/fi-law --task benchmarks/corpora/fi-law/task.md --output benchmarks/claude/corpus-fi-law-2026-12-09-windows
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/fi-law benchmarks/claude/corpus-fi-law-2026-12-09-windows
```

The command above also ran the Doktimoi arm (since superseded); to reproduce only the control, use `--arm baseline`.
