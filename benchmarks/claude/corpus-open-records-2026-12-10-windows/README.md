# Held-out open-records corpus, Windows

10 December 2026, Doktimoi 0.17.1 (the working tree on top of `fba687b`, not yet committed when the runs started; the SHA-256 of every skill script is in [implementation.json](implementation.json)), Claude Code 2.1.340, `claude-opus-5-5` at medium effort, Windows 11 Pro (10.0.26200), Node 26.13.0. Clean benchmark: project settings only, allow-listed tools, no MCP servers, no plugins; the Doktimoi arm gets the skill path in its prompt. Lexical retrieval. Three alternating pairs (`--arm both`) of ordinary file tools (Read/Grep/Glob) and Doktimoi, neither with a batching instruction. The [open-records corpus](../../corpora/open-records/README.md) is 6 tabular files (1.2 MB: World Bank population and GDP, S&P 500 constituents, an Excel workbook); the task is 20 questions, 16 with an answer (several need arithmetic across two tables) and 4 whose answer is absent. This run replaces a partial one of 9 December on 0.17.0, which the audit stopped after three runs.

| Arm | Total tokens | Agent time | Cost (USD equivalent) | Model rounds | Index build |
| --- | ---: | ---: | ---: | ---: | ---: |
| Read/Grep/Glob control | 688,597 | 65.9 s | $0.510 | 13.0 | n/a |
| Doktimoi 0.17.1 | 486,444 (−29.4%) | 55.8 s (−15.5%) | $0.575 (**+12.8%**) | 9.0 | 1.4 s |

Per run: the control used 708,569, 723,013 and 634,208 tokens (cost $0.51, $0.56, $0.46) and Doktimoi 533,278, 360,880 and 565,174 (cost $0.59, $0.47, $0.67). Indexing is not in agent time.

**Negative result: Doktimoi cost 13% more.** It used 29% fewer tokens and 4 fewer model rounds, but cost $0.575 against $0.510: it wrote 47,000 tokens per run to the prompt cache against 29,000 for the control, and read 90% of its input from the cache (431,000 of 481,000 tokens per run) against 95% (650,000 of 681,000). Two of the three Doktimoi runs cost more than any control run. The saving in tokens does not become a saving in money on this corpus.

## Accuracy

`node benchmarks/corpora/check-answers.mjs benchmarks/corpora/open-records <folder>` over the 48 positive answers per arm (16 questions, three runs), plus [hand-grades.json](hand-grades.json): every positive answer the checker could not decide, and its three false absences, was read against the answer text, the reference answer and the expected sources by a Claude (Sonnet) session, not by a person. The answers were read by file name, so the arm was visible to the grader.

| Arm | Supported by the checker | Hand-graded correct | Wrong | False absences (checker) | Negatives stated absent | Invalid citations |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Read/Grep/Glob control | 32 | 7 | 9 | 3 | 12/12 | 1 |
| Doktimoi 0.17.1 | 42 | 6 | 0 | 0 | 12/12 | 0 |

So 48 of 48 positives are supported or correct for Doktimoi and 39 of 48 for the control. All nine control failures are or-11, or-12 and or-13 (date of death, profession and age, politician), which are in `people/deaths.xlsx`: in every control run the agent could not open the workbook, because the Read tool does not open binary files and the arm's tool isolation denied every command it tried to unpack it (see the audit), and said so instead of answering. In runs 1 and 2 it wrote "not answered" or "not verified"; in run 3 it wrote "NOT DOCUMENTED (unverified)", which the checker counts as a false absence. The control did not claim the data was missing in any other answer, and it did not invent values. This is a limit of the control arm's tools on this corpus, not a wrong reading of a file; it is also what makes the gap in accuracy.

The remaining checker items are GDP per capita (or-03, or-04, or-05), computed by the agent from two tables, so the key value of the reference answer (the GDP alone) is absent by design; all were hand-graded correct. Differences below one dollar come from rounding: control run 2 gives 53,155 where the reference is 53,156 (53,155.5, truncated instead of rounded) and 89,890 for Norway where the reference is 89,889 (the ranking is right).

The one invalid citation is the bare name `deaths.xlsx` in the closing note of control run 3, not a citation.

## Audit

No failed audit in either arm. The audit recorded no calculator command in any run, so the agents did the arithmetic themselves. The control had 21 denied commands (attempts to unpack the workbook and to list or count files with `find` and `wc`) and 10 failed commands over three runs. Doktimoi had one denied command (`wc -l` on the CSV files, run 3), no failed command, and 22 searches that came back empty (13, 3 and 6 per run).

## Not checked

Whether each claim is supported by the passage it cites, beyond the checker's expected-source match and the hand grades above. The hand grader is a model of the same family as the agent under test. Whether the control would answer or-11 to or-13 with a way to open the workbook.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm both --pairs 3 --corpus benchmarks/corpora/open-records --task benchmarks/corpora/open-records/task.md --output benchmarks/claude/corpus-open-records-2026-12-10-windows
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/open-records benchmarks/claude/corpus-open-records-2026-12-10-windows
```
