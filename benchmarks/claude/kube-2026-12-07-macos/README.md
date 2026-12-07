# Kubernetes production review, batched study, macOS

7 December 2026, development branch `claude/nifty-knuth-l0fz2b` at `5a3dc55` (0.16.0), Claude Code 2.1.332, `claude-opus-5-5` at medium effort, macOS 26.6.2 (Apple silicon), Node 26.13.0. Clean benchmark: project settings only, allow-listed tools, subscription login (`apiKeySource: none`), no MCP servers, no plugins; the Doktimoi arm gets the skill path in its prompt. Lexical retrieval, three runs per arm, order rotated. [The task](../../task.md) (`--arm batch-study`): ordinary file tools, the same tools with a one-sentence batching instruction, and Doktimoi with that instruction. The Doktimoi arm was rerun the same day with the SKILL.md shortened after R3 (`63d3ea7`), in [kube-doktimoi-2026-12-07-macos](../kube-doktimoi-2026-12-07-macos/); its runs with the earlier SKILL.md (recorded in `7e853b4`) were removed, see `summary.json` `removedRuns`.

| Arm | Total tokens | vs ordinary | vs batched files | Cost | Agent time | Model rounds | Screened qualifications |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Ordinary file tools | 1,244,215 | — | — | $0.88 | 135.7 s | 23.7 | 15/18 |
| Batched file tools | 751,428 | −39.6% | — | $0.72 | 126.0 s | 13.3 | 15/18 |
| Batched Doktimoi 0.16.0 | **429,161** | **−65.5%** | **−42.9%** | **$0.64** | **78.5 s** | **7.3** | 14/18 |

Per run: ordinary 1,041,136, 1,395,090 and 1,296,420 tokens; batched 1,007,328, 545,997 and 700,960; Doktimoi 527,761, 354,845 and 404,878.

Accuracy: all nine answers have ten sections and only existing citation ranges (`check-answers.mjs`); `2-baseline` abbreviates some paths. Qualifiers (`qualifier-check.mjs`): ordinary 15/18, batched 15/18, Doktimoi 14/18. **Negative result:** Doktimoi is one qualifier below both controls (`2-doktimoi` drops the StatefulSet gate); it equals 0.15.7's 14/18 on Windows. Every arm misses the line-1008 countdown except `1-baseline`, which instead misses the StatefulSet gate. Not checked: claim-by-claim support, qualifiers beyond the six.

No Doktimoi run listed the folder.
