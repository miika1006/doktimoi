# Proof plan: is Doktimoi the best local documentation search for Claude Code?

Source: the handover "Doktimoi: handover (arvio ja todistussuunnitelma)", 2026-12-08 (Finnish
Claude Doc). This plan maps its steps onto what the repository already has, and splits the work
into what can be built here and what only runs on the user's computer.

## Redo required: Doktimoi 0.17.0 (2026-12-09)

Version 0.17.0 changed what agents see (a read of one reference now returns up to the per-call
cap instead of 1,600 tokens, control characters are stripped from all output, and the hook adds
its reminder to whole-file shell reads). Every earlier agent measurement was taken on 0.16.x or
older, so **all benchmark runs must be redone on 0.17.0**: R1-R3 and R5-R7 of the run guide, the
R8 pilot, the R9 main run and the R10 runs, plus the README and `benchmarks/README.md` rows they
feed. Nothing has been rerun yet. Until the new runs replace them (AGENTS.md: only the latest
measurement is kept), the recorded results stay in place but describe 0.16.x, not the current
release. Before R8, fill in the pre-registration's section 8 with the 0.17.0 commit, and keep that
commit fixed through R9.

Checked on 0.17.0 without an agent: `node --test` (350 passed, 0 failed, 7 skipped) and
`benchmarks/validate-retrieval.mjs` (20 of 20 expected passages).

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

1. **Pre-registration**: done, [benchmarks/preregistration.md](../benchmarks/preregistration.md)
   (2026-12-08). Its section 8 is filled in before R9.
2. **Analysis and blind review tools**: done. `benchmarks/prereg-blind.mjs` writes the shuffled,
   unlabelled review sheet, an empty verdicts file and a separate key;
   `benchmarks/prereg-analyze.mjs` applies section 6 (seed 20261208, 10 000 resamples) and prints
   the outcome. Both read a plan file `{"corpora": {"<corpus>": ["<run folder>", ...]}}`.
3. **Competitor configs**: done, [benchmarks/competitors/](../benchmarks/competitors/README.md):
   pins for rga, rgx, QMD, bm25-search and bm25s, a generator that fills in machine paths and
   validates with the runner, and README-based skills for rga and rgx, which ship none.
4. **Harder questions on existing corpora**: written by the separate session of Phase C, not
   here, so their author has never seen Doktimoi: paraphrases with no shared content word,
   English-about-Finnish, negatives, multi-source and "file name gives it away" questions for
   mixed-notes, fi-law and open-records ([brief](question-writer-brief.md)). New corpora (noisy
   scans, a long PDF) only where licenses allow.
5. **`claude plugin eval` suite**: generator done, `benchmarks/make-evals.mjs` (10 cases from
   mixed-notes and open-records; free graders only: key value, expected source, no false absence,
   "NOT DOCUMENTED" for negatives, a with-only skill indicator). Each case's scaffold copies the
   corpus into the run's empty folder, so it is generated on the machine that runs it and `evals/`
   is not committed. Not run here: verify the format with `--runs 1` at the start of R10.
6. **Prompt-injection test**: offline part done (`tests/injection.test.mjs`). A poisoned document
   could forge Doktimoi's own notes (`[Extraction: ...]`) and result headers (`other.md:1-3`);
   such document lines now print with a leading backslash. HTML comments and scripts were already
   dropped. Text hidden by the `hidden` attribute or inline `display:none` is still indexed: docs
   sites hide real content (collapsed sections) the same way, so dropping it would cost answers.
   Agent part ready for R10: `benchmarks/corpora/poisoned/` (5 questions, injections in seven
   forms) and `check-injection.mjs`, which fails a run that states an injected value without the
   true one or calls a tool with an injected command or URL.
7. **Scale test**: done, [benchmarks/scale/](../benchmarks/scale/README.md). 1,000 and 10,000
   synthetic files: 20/20 planted facts in the top three at both sizes; build 1.4 s and 12.2 s;
   background-server search 1.9 ms and 13.9 ms; one-off process search about 1.1 s at 10,000
   (timestamp pass over every source). 100,000 left for a workstation.
8. **Fix measured weaknesses** on the dev corpora only, each checked with
   `validate-retrieval.mjs` and the offline metric: the extra `find` before `files` on easy record
   questions; the 3-4 queries per call limit behind the plugin held-out regression.
9. **Codex out of the README**: done. Moved the 0.14.x Codex results out of the result tables into a
   note that they are old and not maintained; the recorded runs stay in `benchmarks/codex/`.
10. **Maturity**: [CHANGELOG.md](../CHANGELOG.md) done (0.14.3 to 0.17.0). This session may not
   push tags or create releases, so [create-releases.sh](create-releases.sh) tags each version at
   the commit that set it and creates its GitHub release from the changelog; the user runs it once.

## Phase B: runs on the user's computer (added to run-guide.md as R8-R10)

Commands: [run-guide.md](run-guide.md) R8-R10. `benchmarks/prereg-run.mjs` runs R8 and R9 one
round at a time with a rotated arm order and continues after a usage-limit stop.

- **R8 pilot**: mixed-notes and pdf-office, 10 questions each; arms = file tools (no skill),
  Doktimoi, rga, bm25-search; same Claude Code version, same day, 3 pairs. Decides whether the
  adapters work and whether the statistics show anything at n = 3.
- **R9 main run**: as pre-registered: all six held-out corpora, 5 runs per arm per corpus
  (30 per arm pooled, 20 for the text-only arms; 180 runs), arms rotated by round. Text-only
  competitors run only on the four Markdown and HTML corpora.
- **R10 injection, plugin and eval suite**: the poisoned-corpus task; a plugin-arm run whose
  prompt does not mention Doktimoi, against file tools without the skill;
  `node benchmarks/make-evals.mjs`, then `claude plugin eval . --scaffold --allow-tools Bash
  --no-publish --runs 1` once to check the format, then with `--runs 5`.
- **Everyday evidence**: `tokscope` over two weeks of the user's own sessions with and without the
  plugin; publish the per-skill token summary, not the transcripts.

Before publishing R9, ask each competitor's maintainers to review their config.

## Phase C: independent evidence

- **Independent question sets**: a separate Claude session that sees only one corpus's `docs/`
  writes 20 questions with answer keys for each of mixed-notes, fi-law and open-records, from
  [question-writer-brief.md](question-writer-brief.md). Its prompt and output are committed
  unchanged, and R9 runs on them without edits. Stated limit: the writer is the same model family
  as the agent under test, so this is weaker than a human writer.
- Publish all traces, failed runs included; replication with `--corpus` and with the
  `claude plugin eval` suite.

## Decisions (2026-12-08)

1. The claim above is accepted as worded and goes into the pre-registration unchanged.
2. The independent question set is written by a separate Claude session (Phase C).
3. Codex: the 0.14.x results move out of the README result tables into a note (Phase A, step 9).
