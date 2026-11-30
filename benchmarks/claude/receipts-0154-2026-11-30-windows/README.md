# Receipt comparison of Finnish sources, file-tool arms, Claude Code on Windows

30 November 2026, Claude Code 2.1.332, `claude-opus-5-5` at medium effort, Windows 11,
Node 26.13.0, real-time antivirus scanning off. Three pairs, arm order rotated per pair
(`--arm batch-study --pairs 3`), run with Doktimoi 0.15.4 (`20a1abb`). Runs load no
plugins or hooks. The Doktimoi arm of this study was superseded by
[Doktimoi 0.15.7](../receipts-doktimoi-0157-2026-11-30-windows/README.md); its 0.15.4 runs
are in git history (`a5c18ca`). Doktimoi's version does not change the file-tool arms.

The [task](../../finnish-dispatch/receipts.en.md) asks in English about the frozen Finnish
archive (441 files): find the photographed receiving slip with the most packages, follow
its seal into the dispatch logs, and apply the circular and price list in force on the
dispatch date. Nine fields, each with sources, checked against the exact
[answer key](../../finnish-dispatch/check.mjs) (`--receipts`).

| Arm | Exact answers | Total tokens | Cost | Agent time | Model rounds |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ordinary file tools (Read/Grep/Glob, single `python` commands) | 2/3 | 329,440 | $0.33 | 27.1 s | 6.7 |
| Batched file tools | 2/3 | 379,516 | $0.31 | 31.9 s | 8.0 |

Means of three runs; total tokens are provider input plus output with cached input
counted once.

| Run | Ordinary | Batched |
| --- | ---: | ---: |
| 1 | 286,419 / 6 rounds | 317,847 / 7 |
| 2 | 342,262 / 7 | 403,393 / 8 |
| 3 | 359,639 / 7 | 417,308 / 9 |

## Accuracy

[scores.jsonl](scores.jsonl) holds the checker output. Every value and source in all six
answers matches the key. Run 1 of the ordinary arm and run 3 of the batched arm wrote a
sentence before their JSON; the task asks for only the JSON object, so both fail the
output contract and count as not exact.

## Limits

- One task, one synthetic corpus, three pairs. The batched arm varied by 99,000 tokens
  between runs and the ordinary arm by 73,000.
- The file-tool arms could run single `python` commands to read Office XML, as the task
  allows.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm batch-study --pairs 3 --task benchmarks/finnish-dispatch/receipts.en.md --corpus "$DISPATCH" --output benchmarks/claude/NEW_DIR
node benchmarks/finnish-dispatch/check.mjs --receipts benchmarks/claude/NEW_DIR
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/NEW_DIR
```
