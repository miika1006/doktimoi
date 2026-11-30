# Production review, Doktimoi 0.15.7 arm, Claude Code on Windows

30 November 2026, Doktimoi 0.15.7, Claude Code 2.1.332, `claude-opus-5-5` at medium
effort, Windows 11, Node 26.13.0, real-time antivirus scanning off. Three runs of the
batched Doktimoi arm (`--arm batch-doktimoi --pairs 3`) on the ten-question
[production review](../../task.md) of the pinned 409-file Kubernetes corpus, lexical
retrieval. The file-tool arms are in [batch-2026-11-23](../batch-2026-11-23-windows/README.md)
(Claude Code 2.1.326).

| Arm | Total tokens | vs ordinary | vs batched files | Cost | Agent time | Model rounds | Screened qualifications |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Ordinary file tools | 1,408,986 | — | — | $0.98 | 131.5 s | 23.3 | 12/18 |
| Batched file tools | 953,057 | −32.4% | — | $0.89 | 128.7 s | 14.7 | 13/18 |
| **Batched Doktimoi 0.15.7** | **342,817** | **−75.7%** | **−64.0%** | **$0.57** | **79.5 s** | **6.0** | 14/18 |

Runs used 335,088, 352,160 and 341,204 tokens. All three answers have ten sections and
only existing citation ranges, and all ran over the requested word range;
[qualifier-check.mjs](../qualifier-check.mjs) found 4, 5 and 5 of its six conditions. No
run had a failed audit, denied call or operation error. Indexing took 9 s per run.

The controls ran a week earlier on an older Claude Code. Rerunning the unchanged 0.14.8
Doktimoi arm on 2.1.332 the same day used 415,674 tokens on average against 376,985 on
2.1.326, so the newer Claude Code alone moved this task by about 10%, and run-to-run
spread was 94,000 tokens. Development runs on this day used 445,537 tokens with 0.15.6
and 456,109 with an earlier 0.15.7 build; they are not kept.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm batch-doktimoi --pairs 3 --output benchmarks/claude/NEW_DIR
node benchmarks/check-answers.mjs benchmarks/claude/NEW_DIR
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/NEW_DIR
```
