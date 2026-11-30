# Receipt comparison of Finnish sources, Claude Code on Windows

30 November 2026, Doktimoi 0.15.4 (`20a1abb`), Claude Code 2.1.332, `claude-opus-5-5` at
medium effort, Windows 11, Node 26.13.0, real-time antivirus scanning off. Three pairs,
arm order rotated per pair (`--arm batch-study --pairs 3`). Lexical retrieval; no
embedding model. Runs load no plugins or hooks.

The [task](../../finnish-dispatch/receipts.en.md) asks in English about the frozen Finnish
archive (441 files): find the photographed receiving slip with the most packages, follow
its seal into the dispatch logs, and apply the circular and price list in force on the
dispatch date. Nine fields, each with sources, checked against the exact
[answer key](../../finnish-dispatch/check.mjs) (`--receipts`).

| Arm | Exact answers | Total tokens | vs ordinary | vs batched files | Cost | Agent time | Model rounds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Ordinary file tools (Read/Grep/Glob, single `python` commands) | 2/3 | 329,440 | — | — | $0.33 | 27.1 s | 6.7 |
| Batched file tools | 2/3 | 379,516 | +15.2% | — | $0.31 | 31.9 s | 8.0 |
| **Batched Doktimoi 0.15.4** | **3/3** | **228,734** | **−30.6%** | **−39.7%** | **$0.26** | **24.2 s** | **5.0** |

Means of three runs; total tokens are provider input plus output with cached input
counted once. Indexing the archive took 5.2 s per run on average and is not in agent time.

| Run | Ordinary | Batched | Doktimoi |
| --- | ---: | ---: | ---: |
| 1 | 286,419 / 6 rounds | 317,847 / 7 | 237,762 / 5 |
| 2 | 342,262 / 7 | 403,393 / 8 | 184,511 / 4 |
| 3 | 359,639 / 7 | 417,308 / 9 | 263,928 / 6 |

## Accuracy

[scores.jsonl](scores.jsonl) holds the checker output. Every value and source in all
nine answers matches the key. Run 1 of the ordinary arm and run 3 of the batched arm
wrote a sentence before their JSON; the task asks for only the JSON object, so both fail
the output contract and count as not exact. Answers wrapped in one Markdown fence are
reported (`fenced`) and still graded.

## What changed and what the Doktimoi runs did

In 0.15.3 the generic v1 example made agents read receipts, circulars and price sheets
to learn their field labels before writing a v1 request, and Doktimoi used 3.3% more
tokens than batched files. 0.15.4 prints each folder's record field labels in `files`
(for example `kuitit/ fields: Sinetti, Purkupaikka, Kolleja, Kosteuskortti`), and the
skill says to use them directly.

All three runs read the skill, ran `files`, read the v1 section and sent one v1
comparison request without a discovery read. Run 2 answered from it directly (4
rounds); runs 1 and 3 added one read or two exact searches. Two runs also ran a Glob or
an `ls` in their first round, before reading the skill, which returned index paths.

## Limits

- One task, one synthetic corpus, three pairs. The batched arm varied by 99,000 tokens
  between runs, the ordinary arm by 73,000 and Doktimoi by 79,000.
- The benchmark tells the Doktimoi arm to use the skill. In a real Claude Code session
  with the plugin installed and the same task, the agent answered with its own file
  tools and did not load the skill (365,335 tokens, 9/9 exact); a saving needs the
  agent to choose the skill.
- The file-tool arms could run single `python` commands to read Office XML, as the task
  allows; the Doktimoi arm could not read the corpus with file tools.

The previous runs of this benchmark (0.15.2 at `3f823f0`, 0.15.3 at `de23723`) are in git
history.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm batch-study --pairs 3 --task benchmarks/finnish-dispatch/receipts.en.md --corpus "$DISPATCH" --output benchmarks/claude/NEW_DIR
node benchmarks/finnish-dispatch/check.mjs --receipts benchmarks/claude/NEW_DIR
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/NEW_DIR
```
