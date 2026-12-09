# Production review with semantic search, Doktimoi 0.15.7, Claude Code on Windows

30 November 2026, Doktimoi 0.15.7, Claude Code 2.1.332, `claude-opus-5-5` at medium
effort, Windows 11, Node 26.13.0, real-time antivirus scanning off. Three runs of the
batched Doktimoi arm with a prepared semantic index (`--arm batch-doktimoi --retrieval
hybrid --prepared DIR`) on the ten-question [production review](../../task.md). The
embedding model (embeddinggemma-300M Q8) was cached earlier with the user's consent;
embedding the 409 files took 5.1 minutes and is not in agent time. The file-tool arms
are in [batch-2026-11-23](https://github.com/miika1006/doktimoi/tree/c3278430ce9dbb1acdb72afde62ea12ee3af1b7e/benchmarks/claude/batch-2026-11-23-windows).

| Arm | Total tokens | vs ordinary | vs batched files | Cost | Agent time | Model rounds | Screened qualifications |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Ordinary file tools | 1,408,986 | — | — | $0.98 | 131.5 s | 23.3 | 12/18 |
| Batched file tools | 953,057 | −32.4% | — | $0.89 | 128.7 s | 14.7 | 13/18 |
| Batched Doktimoi 0.15.7, lexical (git `f80c8cc`) | 342,817 | −75.7% | −64.0% | $0.57 | 79.5 s | 6.0 | 14/18 |
| **Batched Doktimoi 0.15.7, semantic index** | **454,440** | **−67.7%** | **−52.3%** | **$0.69** | **100.7 s** | **7.3** | 12/18 |

Runs used 534,813, 393,346 and 435,161 tokens. Searches used `--mode hybrid`, some
`--mode auto` (which the skill recommends when a semantic index exists) and some exact
listings; all 25 semantic searches succeeded. All three
answers have ten sections and only existing citation ranges; each met four of the six
screened conditions. One run asked to read a linked page that the pinned corpus leaves
out and got `Not an indexed source`, then continued; no run had a failed audit or
denied call.

On this English keyword-friendly task the semantic index used more tokens and met fewer
conditions than lexical search. Passage checks are in
[retrieval-0157](../retrieval-0157-2026-11-30-windows/README.md).

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm batch-doktimoi --pairs 3 --retrieval hybrid --prepared "$KUBE_COPY" --output benchmarks/claude/NEW_DIR
```
