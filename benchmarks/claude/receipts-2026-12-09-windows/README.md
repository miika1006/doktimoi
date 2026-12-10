# Receipt comparison, three-arm study, Windows

9 December 2026, Doktimoi 0.17.0 (`d638f53`), Claude Code 2.1.340, `claude-opus-5-5` at medium effort, Windows 11 Pro (10.0.26200), Node 26.13.0. Clean benchmark: project settings only, allow-listed tools, no MCP servers, no plugins; the Doktimoi arm gets the skill path in its prompt. Lexical retrieval, three rotated runs per arm (`--arm batch-study`) of the English [receipt comparison](../../finnish-dispatch/receipts.en.md) on the 441-file Finnish dispatch archive, which has an exact nine-field answer key. All three arms ran in this folder in one session.

Arms: ordinary file tools (`baseline`), the same tools with a one-sentence instruction to group independent calls (`batched`), and Doktimoi with that same instruction (`doktimoi`).

| Arm | Exact answers | Total tokens | vs ordinary | vs batched files | Cost (USD equivalent) | Agent time | Model rounds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Ordinary file tools | 2/3 | 324,323 | — | — | $0.32 | 29.4 s | 6.7 |
| Batched file tools | 3/3 | 314,605 | −3.0% | — | $0.29 | 26.9 s | 6.7 |
| Batched Doktimoi 0.17.0 | 3/3 | 197,974 | −39.0% | −37.1% | $0.20 | 25.8 s | 4.7 |

Cost against ordinary file tools is −36.6% and against batched file tools −29.7%. Doktimoi's index build took 6.9 s per run (8.5, 6.4 and 5.9 s) and is not in agent time; it is kept separate.

Per run: ordinary 286,316, 399,293 and 287,359 tokens; batched 351,661, 318,026 and 274,129; Doktimoi 166,066, 165,820 and 262,037.

## Accuracy

Graded with `finnish-dispatch/check.mjs --receipts`: every value and source is correct in all nine answers. Ordinary run 3 put a sentence before the JSON object, so it fails the output contract (`keysMatch: false`) although its values are right. Seven of the other answers are JSON in a Markdown fence, which the checker reports and still grades; Doktimoi run 2 is bare JSON.

Doktimoi runs: all three read SKILL.md, listed the folder with Glob, ran `files` and sent one v1 comparison request. Runs 1 and 2 answered from it in 4 model rounds. Run 3 (262,037 tokens, 6 rounds) also read one receipt image and ran an exact search before answering.

Audit: ordinary runs 2 and 3 had three failed commands in total, batched run 2 had one denied call (a chained listing command), and no Doktimoi run had a failed or denied call.

## Not checked

Whether each cited source alone supports its value; the checker compares values and source paths with the key. One synthetic corpus and one task, three runs per arm: the one failed control answer is a format failure, not a retrieval failure.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm batch-study --pairs 3 --task benchmarks/finnish-dispatch/receipts.en.md --corpus "$DISPATCH" --output benchmarks/claude/receipts-2026-12-09-windows
node benchmarks/finnish-dispatch/check.mjs --receipts benchmarks/claude/receipts-2026-12-09-windows
```
