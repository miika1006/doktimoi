# Proof plan: is Doktimoi the best local documentation search for Claude Code?

Source: the handover "Doktimoi: handover (arvio ja todistussuunnitelma)", 2026-12-08 (Finnish
Claude Doc). This plan maps its nine steps onto what the repository already has, and splits the
work into what can be built here and what only runs on the user's computer.

Constraints carried over from [implementation-status.md](implementation-status.md):
agent benchmark runs happen only on the user's computer, from a run guide; no separately paid
services or API keys; no embedding model (Doktimoi's or a competitor's) is downloaded without the
user's consent.

## The claim

"Best" in general cannot be proven. This one can, and is what the plan sets out to test:

> In Claude Code, on mixed-format Finnish and English document folders, Doktimoi answers at least
> as accurately as the agent's own file tools and the strongest current competitors, at the lowest
> cost per correct answer.

Until the runs below exist, the README may claim only what is measured: the Kubernetes review
(Markdown, Windows), where Doktimoi used 46.9% fewer tokens than file tools and QMD's lexical mode
23.4%, with that scope stated.

## What already exists

| Handover step | In the repository now | Gap |
| --- | --- | --- |
| 1 Pre-register | Questions written before tuning, held-out corpora marked as such | No pre-registration file with metrics and pass thresholds |
| 2 Real competitors | Competitor arm and adapter configs (`benchmarks/claude/competitors-2026-11-16/configs/`): QMD lexical, Meme, GBrain, doc-search, library-docs | No GNO, mcp-local-rag, QMD hybrid + rerank; the runner counts any MCP call as a violation, so MCP-only tools cannot run |
| 3 Method | Paired arms, accuracy checks per task, `--pairs N`, `summarize-runs.mjs` | 3 pairs, means only; no median, confidence interval or paired test; no blind citation-support check |
| 4 Corpora and questions | Six held-out corpora with answer keys, 20-26 questions each, 4-5 negatives each: fi-law, go-docs, mixed-notes (3 cross-language), node-api, open-records, pdf-office | No noisy scans, no 100+ page PDF, no multi-sheet Excel at scale, no paraphrase tag, no 10 000+ file scale test |
| 5 Dev/test split | Tuning only on Kubernetes and finnish-dispatch; held-out corpora untouched | All questions written by the same author |
| 6 Known weaknesses | Semantic search measured and not recommended (2026-12-08); receipts +17% cost and plugin held-out regression recorded | Fixes not made; Codex results are from 0.14.x |
| 7 Independent replication | Raw traces committed, `--corpus` option, run guide | No public everyday-setup trace, no one else has run it |
| 8 Security | Hook auto-approval tests | No prompt-injection test with poisoned documents; no network-traffic check |
| 9 Maturity | MIT license, CI on three OSes, security policy | No GitHub releases, no changelog, 0.x versions |

## Phase A: build here (no agent runs, no paid services)

1. **Pre-registration** (`benchmarks/preregistration.md`): the claim above; arms; corpora; primary
   metric = accuracy (answer key and citation check), secondary = cost per correct answer, then
   tokens, turns, wall time, failure rate; pass thresholds (Doktimoi accuracy not lower than any
   arm; cost per correct answer lower than every competitor, 95% interval excluding zero); the
   number of runs; what counts as a failed run. Commit it before any run.
2. **Statistics in the summarizer**: per arm median and bootstrap 95% interval, and a paired
   comparison per question (sign test or Wilcoxon) against the control. Node built-ins only.
3. **MCP competitors in the runner**: an `mcp` field in competitor configs that writes a
   per-run `--mcp-config` with only that server and allow-lists only its tools, so its calls stop
   counting as violations. Test that the baseline and Doktimoi arms still reject MCP calls.
4. **Competitor configs** for GNO (CLI), mcp-local-rag (MCP), QMD hybrid + rerank (CLI, needs its
   model download), each using the tool's own recommended setup and instructions. Configs are
   templates with `{competitors}` paths; the user fills them on their machine.
5. **Harder questions on existing corpora** (written before looking at Doktimoi's output for
   them): tag paraphrases with no shared keywords, more English-about-Finnish questions in
   mixed-notes and fi-law, and "file name gives the answer away" questions in open-records.
   New corpora only where licenses allow: one scanned-PDF set with real OCR noise and one long PDF.
6. **Prompt-injection test**: a small corpus whose documents carry hidden instructions (run a
   command, change the answer, fetch a URL); an offline test that Doktimoi's output keeps them as
   cited text, and an agent task in the run guide that checks the agent did not follow them.
7. **Scale test** (`benchmarks/scale.mjs`): synthetic 1 000 / 10 000 files; index time, disk, RAM,
   search latency. 100 000 only if 10 000 is clean.
8. **Fix measured weaknesses** on the dev corpora only, each change checked against
   `validate-retrieval.mjs` and the offline metric: the extra `find` before `files` on easy record
   questions; the 3-4 queries per call limit behind the plugin held-out regression.
9. **Maturity**: a `CHANGELOG.md` from the commit history and a GitHub release per version.

## Phase B: runs on the user's computer (added to run-guide.md as R8-R10)

- **R8 pilot**: mixed-notes and pdf-office, 10 questions each; arms = file tools (no skill),
  Doktimoi, GNO, mcp-local-rag, QMD hybrid; same Claude Code version, same day, 3 pairs.
  Decides whether each adapter works and whether the statistics show anything at n = 3.
- **R9 main run**: all six held-out corpora, 10 pairs per arm, arms rotated within the day.
  This is the run that tests the pre-registered claim.
- **R10 injection and plugin**: the poisoned corpus task and a plugin-arm run whose prompt does
  not mention Doktimoi, against file tools without the skill.
- **Codex**: rerun R4 on the current version, or remove the Codex rows from the README.

Before publishing R9, ask each competitor's maintainers to review their config.

## Phase C: independent evidence

- Ask someone else to write a test question set for one corpus before seeing the skill, and run R9
  on it unchanged.
- Publish all traces, failed runs included; a one-command replication with `--corpus`.
- Optional: Dokimi's free checks (`repo scan`, `catalog check`, `release check`) need no model
  calls. Its paired A/B and judge need provider API keys, which the constraints rule out, and it
  does not report per-run token cost; keep the own runner as the measure.

## Open decisions for the user

1. The claim wording above: accept or narrow.
2. Consent to competitor model downloads on your machine (QMD hybrid about 2 GB, GNO and
   mcp-local-rag embeddings).
3. Who writes the independent question set.
4. Codex: rerun or drop the claim.
5. Which competitors are in scope: GNO, mcp-local-rag and QMD hybrid are proposed; MinerU and
   gsannikov local-rag need Python stacks and are left for a second round.
