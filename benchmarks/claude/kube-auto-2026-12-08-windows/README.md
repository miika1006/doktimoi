# Kubernetes production review with a semantic index, Windows

8 December 2026, same setup as [kube-doktimoi-2026-12-08-windows](https://github.com/miika1006/doktimoi/tree/c3278430ce9dbb1acdb72afde62ea12ee3af1b7e/benchmarks/claude/kube-doktimoi-2026-12-08-windows)
(Doktimoi 0.16.0, Claude Code 2.1.337, `claude-opus-5-5` at medium effort, Windows 11 Pro,
Node 26.13.0), run right after it. Three runs of the batched Doktimoi arm with a prepared
semantic index (`--retrieval auto --prepared DIR`): the prompt says a semantic index with
user-approved embeddings exists but names no mode, so whether agents use `--mode auto` is
part of the result. Excluded from the offline replay.

**No run used semantic search.** All 17 searches ran in the default lexical mode (two with
`--mode exact`); `autoCommands` is 0 in every run. The CLI and skill suggest `--mode auto`
only when lexical hits lack a full match, and no search here came back empty or partial.
This folder therefore measures lexical search in a folder that also has vectors, not semantic
retrieval.

| Arm | Total tokens | Cost | Agent time | Model rounds | Screened qualifications |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Batched Doktimoi 0.16.0, lexical](https://github.com/miika1006/doktimoi/tree/c3278430ce9dbb1acdb72afde62ea12ee3af1b7e/benchmarks/claude/kube-doktimoi-2026-12-08-windows) | 361,115 | $0.71 | 81.8 s | 6.0 | 13/18 |
| Same, semantic index present | 460,514 | $0.69 | 83.0 s | 7.0 | 12/18 |

Per run: 343,569, 505,812 and 532,162 tokens. Since the searches were the same kind as in the
lexical arm, the difference is run-to-run spread, not an effect of the index. Run 2 asked to
read a linked page the pinned corpus leaves out and got `Not an indexed source`, then continued.

Accuracy: all three answers have ten sections and only existing citation ranges; all exceed
the requested word range (1,576–1,709 words). Qualifiers 12/18: every run drops the
StatefulSet gate and misses the line-1008 countdown. Not checked: claim-by-claim support.

**Embedding.** node-llama-cpp 3.22.3 with its prebuilt Vulkan backend on the integrated
AMD Radeon 780M (`QMD_LLAMA_GPU=vulkan`); `embed` took 774 s for 7,868 chunks of the 409 files,
not in agent time. The full test suite ran on the same machine at the same time, so read it as
an upper bound. The model (embeddinggemma-300M Q8, pinned in
[embedding-model.json](../../embedding-model.json)) was cached from an earlier consented download.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm batch-doktimoi --pairs 3 --retrieval auto --prepared "$SEM_COPY" --offline-replay exclude --output benchmarks/claude/kube-auto-2026-12-08-windows
```
