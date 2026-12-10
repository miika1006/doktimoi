# Held-out fi-law corpus, Windows

9 December 2026, Doktimoi 0.17.0 (`d638f53`), Claude Code 2.1.340, `claude-opus-5-5` at medium effort, Windows 11 Pro (10.0.26200), Node 26.13.0. Clean benchmark: project settings only, allow-listed tools, no MCP servers, no plugins; the Doktimoi arm gets the skill path in its prompt. Lexical retrieval. Three alternating pairs (`--arm both`) of ordinary file tools (Read/Grep/Glob) and Doktimoi, neither with a batching instruction. The [fi-law corpus](../../corpora/fi-law/README.md) is 72 Finnish acts and decrees (2.8 MB, in Finnish); the task is 26 questions, 21 with an answer and 5 whose answer is absent.

| Arm | Total tokens | Agent time | Cost (USD equivalent) | Model rounds | Index build |
| --- | ---: | ---: | ---: | ---: | ---: |
| Read/Grep/Glob control | 893,662 | 99.6 s | $0.892 | 13.0 | n/a |
| Doktimoi 0.17.0 | 333,354 (−62.7%) | 70.4 s (−29.4%) | $0.669 (−25.0%) | 5.0 | 2.5 s |

Per run: the control used 910,666, 937,196 and 833,124 tokens (cost $0.91, $0.90, $0.87) and Doktimoi 427,129, 324,573 and 248,361 (cost $0.71, $0.66, $0.65). Indexing is not in agent time.

## Accuracy

`node benchmarks/corpora/check-answers.mjs benchmarks/corpora/fi-law <folder>` over the 63 positive answers per arm (21 questions, three runs), plus [hand-grades.json](hand-grades.json): every answer the checker could not decide was graded blind to the arm by a Claude (Sonnet) session against the reference answer and expected sources, not by a person.

| Arm | Supported by the checker | Hand-graded correct | Hand-graded partial | Wrong | Negatives stated absent | Invalid citations |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Read/Grep/Glob control | 40 | 23 | 0 | 0 | 15/15 | 0 |
| Doktimoi 0.17.0 | 39 | 23 | 1 | 0 | 15/15 | 0 |

So 63 of 63 positives are supported or correct for the control and 62 of 63 for Doktimoi: Doktimoi was one item below the control. The item is fl-22 in run 3, where the answer opens with "Generally yes" and then says that an earlier valid refusal bars treatment, a misleading lead for the scenario. With three runs per arm one item is within the spread between runs, but this is not "at least as accurate". No false absence in either arm.

Reference check: fl-20 (beer tax) is key-value-missing in two control and three Doktimoi answers, and all six give 36,71 c/cl from the tables at lines 193 and 331 of the statute, while the reference answer says 38,05 from the table at line 766. The hand grade accepts the 36,71 answers; the 38,05 table is the superseded 2021 one and the tables behind 36,71 are in force, so `questions.json` was corrected on 2026-12-10 as a recorded deviation (see the [corpus README](../../corpora/fi-law/README.md)); the grades and numbers here are unchanged.

## Audit

No failed audit, no operation error in the Doktimoi arm and no denied call. The control had three denied commands and one failed command. Seven Doktimoi searches came back empty.

## Not checked

Whether each claim is supported by the passage it cites, beyond the checker's expected-source match and the hand grades above. The hand grader is a model of the same family as the agent under test.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm both --pairs 3 --corpus benchmarks/corpora/fi-law --task benchmarks/corpora/fi-law/task.md --output benchmarks/claude/corpus-fi-law-2026-12-09-windows
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/fi-law benchmarks/claude/corpus-fi-law-2026-12-09-windows
```
