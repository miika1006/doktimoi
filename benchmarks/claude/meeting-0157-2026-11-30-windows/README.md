# Meeting question, Doktimoi 0.15.7, Claude Code on Windows

30 November 2026, Doktimoi 0.15.7, Claude Code 2.1.332, `claude-opus-5-5` at medium
effort, Windows 11, Node 26.13.0, real-time antivirus scanning off. Three alternating
pairs (`--arm both`) on the Finnish [meeting question](../../meeting-question.fi.md): six
replicas, a PodDisruptionBudget with `minAvailable: 5` and `maxUnavailable: 2`, during a
rolling update, a node drain and a node failure. Lexical retrieval, no batching
instruction in either arm.

| Arm | Total tokens | Agent time | Cost | Model rounds | Tool calls |
| --- | ---: | ---: | ---: | ---: | ---: |
| Read/Grep/Glob control | 290,713 | 50.4 s | $0.36 | 6.0 | 11.0 |
| Doktimoi 0.15.7 | **193,349 (−33.5%)** | **47.0 s** | **$0.30** | 4.3 | 3.3 |

Per run, the control used 285,571, 293,414 and 293,154 tokens and Doktimoi 172,119,
178,407 and 229,522. Indexing took 9.7 s per run and is not in agent time.

A keyword screen found all six answers covering the rolling update, the drain and the
node failure, and stating that the rolling update can leave four available replicas.
The answers were not reviewed claim by claim, and the ten-section checker does not
apply to this question. No run had a failed audit, denied call or operation error.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm both --pairs 3 --task benchmarks/meeting-question.fi.md --output benchmarks/claude/NEW_DIR
```
