# Receipt comparison, Doktimoi 0.15.7 arm, Claude Code on Windows

30 November 2026, Doktimoi 0.15.7, Claude Code 2.1.332, `claude-opus-5-5` at medium
effort, Windows 11, Node 26.13.0, real-time antivirus scanning off. Three runs of the
batched Doktimoi arm (`--arm batch-doktimoi --pairs 3`), lexical retrieval, no embedding
model, no plugins or hooks. The two file-tool arms of the same task are in
[receipts-0154](../receipts-0154-2026-11-30-windows/README.md); Doktimoi's version does not
change them.

| Arm | Exact answers | Total tokens | vs ordinary | vs batched files | Cost | Agent time | Model rounds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Ordinary file tools | 2/3 | 329,440 | — | — | $0.33 | 27.1 s | 6.7 |
| Batched file tools | 2/3 | 379,516 | +15.2% | — | $0.31 | 31.9 s | 8.0 |
| **Batched Doktimoi 0.15.7** | **3/3** | **180,513** | **−45.2%** | **−52.4%** | **$0.23** | **17.7 s** | **4.0** |

Runs used 180,465, 180,469 and 180,606 tokens. Every run read the skill (with a Glob in
the same round), ran `files`, sent one v1 comparison request built from the listed field
labels and answered from it without reading sources. All nine fields and sources in all three answers match the
[answer key](../../finnish-dispatch/check.mjs); no run had a failed audit, denied call or
operation error. Indexing took 4.8 s per run and is not in agent time.

The file-tool arms ran earlier the same day. One task, one synthetic corpus, three runs.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm batch-doktimoi --pairs 3 --task benchmarks/finnish-dispatch/receipts.en.md --corpus "$DISPATCH" --output benchmarks/claude/NEW_DIR
node benchmarks/finnish-dispatch/check.mjs --receipts benchmarks/claude/NEW_DIR
```
