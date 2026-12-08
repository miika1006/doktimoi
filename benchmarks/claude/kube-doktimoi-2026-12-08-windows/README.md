# Kubernetes production review, batched Doktimoi arm, Windows

8 December 2026, Doktimoi 0.16.0 with the node:sqlite `bigint` fix to `Index.sql()` committed
alongside this folder, Claude Code 2.1.337, `claude-opus-5-5` at medium effort, Windows 11 Pro
(10.0.26200, AMD Ryzen 9 PRO 8945HS), Node 26.13.0. Clean benchmark: project settings only,
allow-listed tools, no MCP servers, no plugins. Real-time antivirus scanning was not turned
off. Lexical retrieval, three runs of [the task](../../task.md) (`--arm batch-doktimoi`).
SKILL.md is the committed 0.16.0 text (`902506e0…`); the recorded `skillSha256` (`77407f53…`)
differs only because `core.autocrlf` checks it out with CRLF line endings.

| Arm | Total tokens | Cost | Agent time | Model rounds | Screened qualifications |
| --- | ---: | ---: | ---: | ---: | ---: |
| Batched Doktimoi 0.16.0 | 361,115 | $0.71 | 81.8 s | 6.0 | 13/18 |

Per run: 375,847, 360,553 and 346,946 tokens. Run 1 cost $0.90 because it wrote 83,600
tokens to the prompt cache; runs 2 and 3 cost $0.63 and $0.59.

Accuracy: all three answers have ten sections and only existing citation ranges
(`check-answers.mjs`); all three exceed the requested word range (1,612–1,852 words).
Qualifiers 13/18 (`qualifier-check.mjs`): runs 1 and 3 drop the StatefulSet gate and every
run misses the line-1008 countdown. No failed commands, denied calls, operation errors or
empty searches. Not checked: claim-by-claim support.

The file-tool controls on Windows are the 23 November runs in
[batch-2026-11-23-windows](../batch-2026-11-23-windows/README.md) (Claude Code 2.1.326); they
were not rerun. The 0.15.7 run of this arm (342,817 tokens, 14/18) is in git history at
`f80c8cc`.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm batch-doktimoi --pairs 3 --output benchmarks/claude/kube-doktimoi-2026-12-08-windows
```
