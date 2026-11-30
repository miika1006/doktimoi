# Receipt comparison of Finnish sources, Claude Code on Windows

30 November 2026, Doktimoi 0.15.2 (`bdc85b2`), Claude Code 2.1.332, `claude-opus-5-5` at
medium effort, Windows 11, Node 26.13.0. Three pairs, arm order rotated per pair
(`--arm batch-study --pairs 3`). Lexical retrieval; no embedding model.

The [task](../../finnish-dispatch/receipts.en.md) asks in English about the frozen Finnish
archive (441 files): find the photographed receiving slip with the most packages, follow
its seal into the dispatch logs, and apply the circular and price list in force on the
dispatch date. Nine fields, each with sources, checked against the exact
[answer key](../../finnish-dispatch/check.mjs) (`--receipts`).

| Arm | Exact answers | Total tokens | vs ordinary | vs batched files | Cost | Agent time | Model rounds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Ordinary file tools (Read/Grep/Glob, single `python` commands) | 2/3 | 342,706 | — | — | $0.40 | 31.7 s | 7.0 |
| Batched file tools | 3/3 | 347,461 | +1.4% | — | $0.31 | 28.9 s | 7.3 |
| **Batched Doktimoi 0.15.2** | **3/3** | **234,409** | **−31.6%** | **−32.5%** | **$0.27** | **24.1 s** | **5.0** |

Means of three runs; total tokens are provider input plus output with cached input
counted once. Indexing the archive took 10.9 s per run on average and is not in agent time.

| Run | Ordinary | Batched | Doktimoi |
| --- | ---: | ---: | ---: |
| 1 | 349,714 / 7 rounds | 405,602 / 8 | 234,642 / 5 |
| 2 | 289,197 / 6 | 318,689 / 7 | 234,935 / 5 |
| 3 | 389,206 / 8 | 318,093 / 7 | 233,649 / 5 |

## Accuracy

[scores.jsonl](scores.jsonl) holds the checker output. Every value and source in all
nine answers matches the key. Run 2 of the ordinary arm wrote a sentence before its JSON;
the task asks for only the JSON object, so it fails the output contract and counts as
not exact. Seven answers wrapped the object in one Markdown fence, which the checker
reports (`fenced`) and still grades.

## What the Doktimoi runs did

All three followed the same path: read the skill, list the sources with `files`, read
the v1 section of the retrieval reference, then send one v1 request (`compare` with
`join`, `asOf` and `editions`). Its answer line reported `OCR operands confidence 92`
without `inspect`, so no run opened the receipt images. Each made one or two further
lookups (an exact search for the seal, a read of the circular or price sheet). Every run
also ran one Glob in its first round before reading the skill's advice to use `files`.

## Limits

- One task, one corpus, three pairs. The control arms varied by up to 116,000 tokens
  between runs; the Doktimoi runs by 1,300.
- The v1 example in the retrieval reference uses this archive's field labels (`Kolleja`,
  `Sinetti`, `Voimaan`, `Enintään EUR / sinetti`), so an agent that reads it is shown most
  of the request. A corpus with different labels would need a discovery call first.
- The archive is synthetic: small Office files, legible scans and a searchable seal.
- The file-tool arms could run single `python` commands to read Office XML, as the task
  allows; the Doktimoi arm could not read the corpus with file tools.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm batch-study --pairs 3 --task benchmarks/finnish-dispatch/receipts.en.md --corpus "$DISPATCH" --output benchmarks/claude/NEW_DIR
node benchmarks/finnish-dispatch/check.mjs --receipts benchmarks/claude/NEW_DIR
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/NEW_DIR
```
