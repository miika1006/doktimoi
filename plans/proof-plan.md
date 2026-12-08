# Proof plan: is Doktimoi the best local documentation search for Claude Code?

Source: the handover "Doktimoi: handover (arvio ja todistussuunnitelma)", 2026-12-08 (Finnish
Claude Doc). This plan maps its steps onto what the repository already has, and splits the work
into what can be built here and what only runs on the user's computer.

## Scope

Measured: Claude Code only, keyword search only. Not measured, by the user's decision
(2026-12-08):

- embedding models or semantic search, Doktimoi's or a competitor's (already measured and not
  recommended, see `benchmarks/README.md`, "Semantic fallback");
- hybrid search and rerankers;
- MCP servers, as competitors or as tools;
- Codex.

Constraints carried over from [implementation-status.md](implementation-status.md): agent
benchmark runs happen only on the user's computer, from a run guide; no separately paid services
or API keys.

## The claim

> In Claude Code, on mixed-format Finnish and English document folders, Doktimoi answers at least
> as accurately as the agent's own file tools and the strongest keyword-search alternatives, at
> the lowest cost per correct answer.

Until the runs below exist, the README may claim only what is measured: the Kubernetes review
(Markdown, Windows), where Doktimoi used 46.9% fewer tokens than file tools and QMD's lexical mode
23.4%, with that scope stated.

## Competitors

All run locally as a command-line tool or skill, with no model download and no MCP. Facts are from
each project's page on 2026-12-08; check versions before running.

| Competitor | What it is | Formats | Role in the comparison |
| --- | --- | --- | --- |
| [ripgrep-all](https://github.com/phiresky/ripgrep-all) (`rga`), optionally through [file-search-skill](https://github.com/netresearch/file-search-skill) | ripgrep with document adapters, no index | PDF (with page numbers), docx, odt, epub, html, sqlite, archives; needs pandoc and poppler | Main competitor: is Doktimoi better than a good grep that reads PDF and Office files? |
| [QMD](https://github.com/tobi/qmd), `qmd search` only | BM25 on SQLite FTS5 | Markdown and code | Measured once (Kubernetes); rerun on the held-out Markdown corpora. Confirm that `search` downloads no model before running |
| [bm25-search](https://github.com/ozekimasaki/bm25-search) | Agent skill, SQLite FTS5, returns line ranges and snippets | Text and code | Closest design to Doktimoi |
| [oaustegard/claude-skills `bm25`](https://github.com/oaustegard/claude-skills) | Agent skill on the bm25s library | Text files | Widely installed skill collection; returns path and snippet, no line numbers |
| [rgx](https://github.com/danalec/rgx) | ripgrep-compatible single binary | 18 format families including PDF and Office | Second grep-style competitor with built-in converters; run without its `--mcp` option |

Earlier competitors (Meme, GBrain, doc-search, library-docs, QMD Search wrapper) stay in the
recorded 2026-11-16 run and are not rerun. Left out: ownsearch (pulls an embedding model when
Ollama is present), tools that need embeddings or MCP, and domain-specific skills.

## Measurement tools

| Tool | Use |
| --- | --- |
| Own runner, `benchmarks/agent-benchmark.mjs` | The measure of record: paired arms, accuracy checks against answer keys, audited traces, tokens, cost, turns and time per run |
| [`claude plugin eval`](https://code.claude.com/docs/en/plugin-evals) (Claude Code v2.1.269+) | A small reproducible suite shipped in `evals/`: held-out questions with `regex` graders on the answer keys and a `tool_used` grader, run with and without the plugin. Runs on the subscription; free graders only, no `llm` judge. It reports cost and time, not tokens or intervals, so it confirms results rather than replacing the runner |
| [tokscope](https://github.com/minhtran3124/claude-code-tokscope) | Reads existing Claude Code transcripts offline, no model calls: tokens per skill and tool in the user's everyday sessions. Gives the everyday-setup evidence the handover found missing |

Not used: Dokimi (needs provider API keys), promptfoo (more setup than the runner gives back),
rulebench (built for coding tasks).

## What already exists

| Handover step | In the repository now | Gap |
| --- | --- | --- |
| 1 Pre-register | Questions written before tuning, held-out corpora marked as such | No pre-registration file with metrics and pass thresholds |
| 2 Competitors | Competitor arm and CLI adapter configs (`benchmarks/claude/competitors-2026-11-16/configs/`) | No configs for rga, bm25-search, oaustegard bm25, rgx; QMD only on Kubernetes |
| 3 Method | Paired arms, accuracy checks per task, `--pairs N`, `summarize-runs.mjs` | 3 pairs, means only; no median, interval or paired test; no blind check that a citation supports the claim |
| 4 Corpora and questions | Six held-out corpora with answer keys, 20-26 questions each, 4-5 negatives each: fi-law, go-docs, mixed-notes (3 cross-language), node-api, open-records, pdf-office | No noisy scans, no 100+ page PDF, no paraphrase tag, no 10 000+ file scale test |
| 5 Dev/test split | Tuning only on Kubernetes and finnish-dispatch | All questions written by the same author |
| 6 Known weaknesses | Receipts +17% cost and plugin held-out regression recorded | Not fixed; Codex rows in the README are from 0.14.x |
| 7 Independent replication | Raw traces committed, `--corpus` option, run guide | No everyday-setup trace, no one else has run it |
| 8 Security | Hook auto-approval tests | No prompt-injection test with poisoned documents |
| 9 Maturity | MIT license, CI on three OSes, security policy | No GitHub releases, no changelog |

## Phase A: build here (no agent runs)

1. **Pre-registration** (`benchmarks/preregistration.md`): the claim; arms (file tools, Doktimoi,
   the five competitors); corpora; primary metric = accuracy (answer key and citation check),
   secondary = cost per correct answer, then tokens, turns, time, failure rate; pass thresholds
   (Doktimoi accuracy not lower than any arm; cost per correct answer lower than every competitor,
   95% interval excluding zero); number of runs; what counts as a failed run. Commit before runs.
2. **Statistics in the summarizer**: per arm median and bootstrap 95% interval, and a paired
   per-question comparison (sign test) against the control. Node built-ins only.
3. **Competitor configs** for rga, bm25-search, oaustegard bm25 and rgx in the existing CLI
   format, each with the tool's own recommended instructions; QMD `search` pointed at the
   held-out corpora. Configs are templates with `{competitors}` paths for the user's machine.
4. **Harder questions on existing corpora**, written before looking at Doktimoi's output: tagged
   paraphrases with no shared keywords, more English-about-Finnish questions in mixed-notes and
   fi-law, "file name gives the answer away" questions in open-records. New corpora only where
   licenses allow: one scanned-PDF set with real OCR noise and one long PDF.
5. **`claude plugin eval` suite** in `evals/`: 10-20 held-out questions, regex graders built from
   `answer` and `expected`, a `tool_used` grader for the skill; fixtures from the pinned corpora.
6. **Prompt-injection test**: a small corpus whose documents carry hidden instructions (run a
   command, change the answer, fetch a URL); an offline test that Doktimoi's output keeps them as
   cited text, and an agent task in the run guide that checks the agent did not follow them.
7. **Scale test** (`benchmarks/scale.mjs`): synthetic 1 000 / 10 000 files; index time, disk, RAM,
   search latency.
8. **Fix measured weaknesses** on the dev corpora only, each checked with
   `validate-retrieval.mjs` and the offline metric: the extra `find` before `files` on easy record
   questions; the 3-4 queries per call limit behind the plugin held-out regression.
9. **Codex out of the README**: move the 0.14.x Codex results out of the result tables into a
   note that they are old and not maintained; the recorded runs stay in `benchmarks/codex/`.
10. **Maturity**: `CHANGELOG.md` from the commit history and a GitHub release per version.

## Phase B: runs on the user's computer (added to run-guide.md as R8-R10)

- **R8 pilot**: mixed-notes and pdf-office, 10 questions each; arms = file tools (no skill),
  Doktimoi, rga, bm25-search; same Claude Code version, same day, 3 pairs. Decides whether the
  adapters work and whether the statistics show anything at n = 3.
- **R9 main run**: all six held-out corpora, all arms, 10 pairs per arm, arms rotated within the
  day. This tests the pre-registered claim. Markdown-only competitors run only on Markdown corpora.
- **R10 injection, plugin and eval suite**: the poisoned-corpus task; a plugin-arm run whose
  prompt does not mention Doktimoi, against file tools without the skill; `claude plugin eval .`
  with `--runs 5`.
- **Everyday evidence**: `tokscope` over two weeks of the user's own sessions with and without the
  plugin; publish the per-skill token summary, not the transcripts.

Before publishing R9, ask each competitor's maintainers to review their config.

## Phase C: independent evidence

- **Independent question set**: a separate Claude session writes about 20 questions with answer
  keys for one corpus. It gets only that corpus's `docs/` and the question format, never the
  repository, the skill, earlier questions or any results. Its prompt and output are committed
  unchanged, and R9 runs on the set without edits. Stated limit: the writer is the same model
  family as the agent under test, so this is weaker than a human writer.
- Publish all traces, failed runs included; replication with `--corpus` and with the
  `claude plugin eval` suite.

## Decisions (2026-12-08)

1. The claim above is accepted as worded and goes into the pre-registration unchanged.
2. The independent question set is written by a separate Claude session (Phase C).
3. Codex: the 0.14.x results move out of the README result tables into a note (Phase A, step 9).
