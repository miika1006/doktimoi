# Receipt comparison of Finnish sources, Claude Code on Windows

30 November 2026, Doktimoi 0.15.3 (`a6fd166`), Claude Code 2.1.332, `claude-opus-5-5` at
medium effort, Windows 11, Node 26.13.0, real-time antivirus scanning off. Three pairs,
arm order rotated per pair (`--arm batch-study --pairs 3`). Lexical retrieval; no
embedding model.

The [task](../../finnish-dispatch/receipts.en.md) asks in English about the frozen Finnish
archive (441 files): find the photographed receiving slip with the most packages, follow
its seal into the dispatch logs, and apply the circular and price list in force on the
dispatch date. Nine fields, each with sources, checked against the exact
[answer key](../../finnish-dispatch/check.mjs) (`--receipts`).

| Arm | Exact answers | Total tokens | vs ordinary | vs batched files | Cost | Agent time | Model rounds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Ordinary file tools (Read/Grep/Glob, single `python` commands) | 2/3 | 371,855 | — | — | $0.37 | 30.3 s | 7.3 |
| Batched file tools | 3/3 | 305,544 | −17.8% | — | $0.33 | 26.3 s | 6.3 |
| **Batched Doktimoi 0.15.3** | **3/3** | **315,782** | **−15.1%** | **+3.3%** | **$0.33** | **28.3 s** | **6.3** |

Means of three runs; total tokens are provider input plus output with cached input
counted once. Indexing the archive took 5.4 s per run on average and is not in agent time.

| Run | Ordinary | Batched | Doktimoi |
| --- | ---: | ---: | ---: |
| 1 | 298,872 / 6 rounds | 323,840 / 7 | 355,244 / 7 |
| 2 | 298,975 / 6 | 314,595 / 6 | 290,737 / 6 |
| 3 | 517,717 / 10 | 278,196 / 6 | 301,366 / 6 |

**Doktimoi did not save tokens against batched file tools on this task.** It matched
their accuracy and round count, and stayed below ordinary file tools.

## Accuracy

[scores.jsonl](scores.jsonl) holds the checker output. Every value and source in all
nine answers matches the key. Run 2 of the ordinary arm wrote its findings in prose
before the JSON; the task asks for only the JSON object, so it fails the output contract
and counts as not exact. Answers wrapped in one Markdown fence are reported (`fenced`)
and still graded.

## What the Doktimoi runs did

Each read the skill, listed the sources with `files`, read the retrieval reference and
then read the receipts, circulars or price sheets to learn their field labels. Runs 1
and 3 then sent one v1 comparison request and followed up with a read or an exact search.
Run 2 never sent a v1 request; it searched and read step by step. Every run also ran one
Glob in its first round, before reading the skill, which returned 100 index paths
(about 4,700 tokens) carried through the later rounds.

The previous run of this benchmark (0.15.2, `3f823f0`) showed Doktimoi 32.5% below
batched files with every run in 5 rounds. Its v1 example used this archive's own paths
and field labels, so agents copied the request without a discovery read. With a generic
example that advantage is gone: the discovery read costs about the round that v1 saves.
That run also had antivirus scanning on; it is in git history.

## Limits

- One task, one synthetic corpus, three pairs. The ordinary arm varied by 219,000 tokens
  between runs, the batched arm by 46,000 and Doktimoi by 65,000.
- The file-tool arms could run single `python` commands to read Office XML, as the task
  allows; the Doktimoi arm could not read the corpus with file tools.
- Runs use no plugin hooks, so the session-start hint to list sources with `files`
  (instead of Glob) is not part of this measurement.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm batch-study --pairs 3 --task benchmarks/finnish-dispatch/receipts.en.md --corpus "$DISPATCH" --output benchmarks/claude/NEW_DIR
node benchmarks/finnish-dispatch/check.mjs --receipts benchmarks/claude/NEW_DIR
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/NEW_DIR
```
