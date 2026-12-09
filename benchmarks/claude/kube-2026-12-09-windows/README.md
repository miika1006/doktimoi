# Kubernetes production review, three-arm study, Windows

9 December 2026, Doktimoi 0.17.0 (`d638f53`), Claude Code 2.1.340, `claude-opus-5-5` at medium effort, Windows 11 Pro (10.0.26200), Node 26.13.0. Clean benchmark: project settings only, allow-listed tools, no MCP servers, no plugins; the Doktimoi arm gets the skill path in its prompt. Lexical retrieval. Three rotated runs per arm (`--arm batch-study`) of [the task](../../task.md) on the pinned 409-file Kubernetes corpus. All three arms ran in this folder in one session, so the file-tool controls and Doktimoi share the Claude Code version and the day.

Arms: ordinary file tools (Read/Grep/Glob, `baseline`), the same tools with a one-sentence instruction to group independent calls (`batched`), and Doktimoi with that same instruction (`doktimoi`).

| Arm | Total tokens | vs ordinary | vs batched files | Cost (USD equivalent) | Agent time | Model rounds | Screened qualifications |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Ordinary file tools | 884,252 | — | — | $0.91 | 132.5 s | 14.3 | 13/18 |
| Batched file tools | 861,577 | −2.6% | — | $0.93 | 129.8 s | 12.7 | 14/18 |
| Batched Doktimoi 0.17.0 | 326,401 | −63.1% | −62.1% | $0.64 | 73.5 s | 5.7 | 13/18 |

Cost against ordinary file tools is −29.6% and against batched file tools −31.1%. Doktimoi's index build took 6.8 s per run (6.7, 7.5 and 6.2 s) and is not in agent time.

Per run: ordinary 804,801, 811,970 and 1,035,986 tokens; batched 916,843, 887,672 and 780,216; Doktimoi 283,146, 345,602 and 350,455. Cost varies with cache writes: Doktimoi run 1 cost $0.76 against $0.58 and $0.59 for runs 2 and 3, although it used the fewest tokens.

## Accuracy

All nine answers have ten sections and only existing citation ranges (`check-answers.mjs`), and all nine exceed the requested 900–1400 words (1,526–1,803 words). Qualifiers ([qualifier-check.mjs](../qualifier-check.mjs), six conditions per answer, 18 per arm): ordinary 13, batched 14, Doktimoi 13. Every answer in every arm misses the line-1008 countdown. The StatefulSet feature gate is missing from two ordinary, one batched and two Doktimoi answers. The Doktimoi arm is one condition below the batched control; with three runs per arm that is within the spread between runs.

Audit: no denied calls or empty searches in any arm. One batched run had one failed command, and two Doktimoi runs (2 and 3) asked to read `tasks/administer-cluster/change-pv-reclaim-policy.md`, a linked page the pinned corpus leaves out, and recovered from the `Not an indexed source` error.

## Not checked

Whether each claim is supported by the passage it cites, and whether the memos are right claim by claim. The screen checks six named conditions only.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm batch-study --pairs 3 --output benchmarks/claude/kube-2026-12-09-windows
node benchmarks/check-answers.mjs benchmarks/claude/kube-2026-12-09-windows
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/kube-2026-12-09-windows
```
