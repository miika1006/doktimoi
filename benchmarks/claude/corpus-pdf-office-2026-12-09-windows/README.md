# Held-out pdf-office corpus, Windows

9 December 2026, Doktimoi 0.17.0 (`d638f53`), Claude Code 2.1.340, `claude-opus-5-5` at medium effort, Windows 11 Pro (10.0.26200), Node 26.13.0. Clean benchmark: project settings only, allow-listed tools, no MCP servers, no plugins; the Doktimoi arm gets the skill path in its prompt. Lexical retrieval. Three alternating pairs (`--arm both`) of ordinary file tools (Read/Grep/Glob) and Doktimoi, neither with a batching instruction. The [pdf-office corpus](../../corpora/pdf-office/README.md) is 16 US federal documents (12 PDF, 2 Word, 2 Excel, 5.6 MB, some scans needing OCR); the task is 24 questions, 19 with an answer and 5 whose answer is absent.

| Arm | Total tokens | Agent time | Cost (USD equivalent) | Model rounds | Index build |
| --- | ---: | ---: | ---: | ---: | ---: |
| Read/Grep/Glob control | 1,386,703 | 98.8 s | $1.440 | 15.7 | n/a |
| Doktimoi 0.17.0 | 333,516 (−75.9%) | 52.0 s (−47.4%) | $0.564 (−60.9%) | 5.3 | 94.1 s |

Per run: the control used 1,965,593, 1,396,962 and 797,554 tokens (cost $1.84, $1.65, $0.83) and Doktimoi 476,193, 296,458 and 227,896 (cost $0.65, $0.52, $0.52). The index build, including OCR of the scanned pages, took 93.8–94.2 s per run and is not in agent time; the saving is therefore per question, after a one-time build.

## Accuracy

`node benchmarks/corpora/check-answers.mjs benchmarks/corpora/pdf-office <folder>` over the 57 positive answers per arm (19 questions, three runs), plus [hand-grades.json](hand-grades.json): every answer the checker could not decide was graded blind to the arm by a Claude (Sonnet) session against the reference answer and expected sources, not by a person.

| Arm | Supported by the checker | Hand-graded correct | Partial or wrong | Negatives stated absent | Invalid citations |
| --- | ---: | ---: | ---: | ---: | ---: |
| Read/Grep/Glob control | 39 | 18 | 0 | 13/15 | 6 |
| Doktimoi 0.17.0 | 39 | 18 | 0 | 14/15 | 0 |

The positives are level: 57 of 57 for both arms. The negatives favour Doktimoi slightly. The checker marks a negative as "answered" when the answer lacks its "not documented" wording; this happened for po-24 (how much a reporter is paid) twice for the control and once for Doktimoi, and the hand check found all three correct (each says that no payment is offered). The six invalid citations all come from one control answer (run 1, po-20) that lists bare file names such as `bod-16-01.pdf` without the `cisa/` folder, which do not resolve; every Doktimoi answer cites resolvable paths.

## Audit

No failed audit and no tool outside the arm. The control tried 12 Bash commands that its isolation denies (listing with `find`, converting PDFs with `pdftotext`, Python scripts) and had 9 failed commands over the three runs. Doktimoi had no denied command. In each Doktimoi run a `read` of a whole page or a range inside a chunk got "Unknown or obsolete chunk" with the valid references listed (a known gap, see [the fix list](../../../plans/todo-after-0.17.0-benchmarks.md)); two searches came back empty.

## Not checked

Whether each claim is supported by the passage it cites, beyond the checker's expected-source match and the hand grades above. The hand grader is a model of the same family as the agent under test. How much of the control's cost comes from converting PDFs by hand is not separated out.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm both --pairs 3 --corpus benchmarks/corpora/pdf-office --task benchmarks/corpora/pdf-office/task.md --output benchmarks/claude/corpus-pdf-office-2026-12-09-windows
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/pdf-office benchmarks/claude/corpus-pdf-office-2026-12-09-windows
```
