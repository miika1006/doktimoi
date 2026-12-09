# Held-out mixed-notes corpus, Windows

9 December 2026, Doktimoi 0.17.0 (`d638f53`), Claude Code 2.1.340, `claude-opus-5-5` at medium effort, Windows 11 Pro (10.0.26200), Node 26.13.0. Clean benchmark: project settings only, allow-listed tools, no MCP servers, no plugins; the Doktimoi arm gets the skill path in its prompt. Lexical retrieval. Three alternating pairs (`--arm both`) of ordinary file tools (Read/Grep/Glob) and Doktimoi, neither with a batching instruction. The [mixed-notes corpus](../../corpora/mixed-notes/README.md) is 358 Markdown files in Finnish and English; the task is 24 questions, 20 with an answer (three of them across languages) and 4 whose answer is absent.

| Arm | Total tokens | Agent time | Cost (USD equivalent) | Model rounds | Index build |
| --- | ---: | ---: | ---: | ---: | ---: |
| Read/Grep/Glob control | 664,546 | 66.3 s | $0.675 | 10.3 | n/a |
| Doktimoi 0.17.0 | 308,914 (−53.5%) | 49.4 s (−25.4%) | $0.550 (−18.5%) | 5.0 | 1.4 s |

Per run: the control used 629,540, 639,515 and 724,582 tokens (cost $0.67, $0.63, $0.73) and Doktimoi 387,617, 228,342 and 310,784 (cost $0.59, $0.51, $0.55). Indexing is not in agent time. The [plugin arm](../plugin-mixed-notes-2026-12-09-windows/README.md) ran after this on the same corpus and uses these runs as its control.

## Accuracy

`node benchmarks/corpora/check-answers.mjs benchmarks/corpora/mixed-notes <folder>` over the 60 positive answers per arm (20 questions, three runs), plus [hand-grades.json](hand-grades.json): every answer the checker could not decide was graded blind to the arm by a Claude (Sonnet) session against the reference answer and expected sources, not by a person.

| Arm | Supported by the checker | Hand-graded correct | Partial or wrong | Negatives stated absent | Invalid citations or ranges |
| --- | ---: | ---: | ---: | ---: | ---: |
| Read/Grep/Glob control | 52 | 8 | 0 | 12/12 | 1 range |
| Doktimoi 0.17.0 | 53 | 7 | 0 | 12/12 | 0 |

Both arms are 60 of 60: every answer is supported or hand-graded correct. mn-19 and mn-24 are marked for review in every answer of both arms and were all graded correct. The control's other open items are two key values the screen did not match (mn-06 in run 2, mn-08 in run 3, which gives the time as "about 05:00"); Doktimoi's is mn-04 in run 2, which cites the English version of the expected Finnish page.

## Audit

No failed audit, no denied or failed command in either arm. One Doktimoi search came back empty.

## Not checked

Whether each claim is supported by the passage it cites, beyond the checker's expected-source match and the hand grades above. The hand grader is a model of the same family as the agent under test. No semantic search: the 0.16.1 runs with a semantic index are in [corpus-mixed-notes-auto-2026-12-08-windows](../corpus-mixed-notes-auto-2026-12-08-windows/README.md).

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm both --pairs 3 --corpus benchmarks/corpora/mixed-notes --task benchmarks/corpora/mixed-notes/task.md --output benchmarks/claude/corpus-mixed-notes-2026-12-09-windows
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/mixed-notes benchmarks/claude/corpus-mixed-notes-2026-12-09-windows
```
