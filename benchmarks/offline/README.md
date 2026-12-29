# Offline retrieval metric: baseline

6 December 2026. Doktimoi 0.15.15 with the node:sqlite index (skill folder at commit `30dbf89`),
measured by [`offline-metric.mjs`](../offline-metric.mjs) at commit `06af71f`
on Linux x64 with Node 22.23.5. The [full report](baseline.json) describes
that snapshot. The current metric checks cited lines against their source
locations. Use the same metric for both checkouts when comparing them.

[`baseline-pre-sqlite.json`](baseline-pre-sqlite.json) is the same measurement of the QMD-based
index just before the rewrite (commit `4b551dc`, skill folder `edbb30b`). Both have the same
results hash: every output, build count and replay is identical. Only the runtime differs.

The metric runs the doktimoi CLI the way an agent does, on a fresh copy of each corpus that is
verified against its `sources.json`. For every question it runs up to four paths at default
budgets: `search` with one `--query` per phrasing, a legacy `batch` array, a v1 `batch`
question, and `search --mode exact` when the question has a literal. It records:

- **Visibility:** whether each expected phrase is visible in a passage of the expected source,
  with whitespace and case normalized. A question is covered when all its phrases are visible,
  and partial when only some are.
- **Tokens:** the output's o200k tokens, counted as Claude Code shows the output (without the
  final newline).
- **Absence claims** ("No matching evidence.", v1 `no_evidence`): correct on negative questions,
  false on positive ones.
- **Build summary:** the index build's counts (files, chunks, OCR calls) and warning kinds.

It then replays the first retrieval round of every recorded Claude Doktimoi-arm run against a
local index of the same corpus. That round is the first model round with a doktimoi `search`,
`batch` or `read`. The metric reports how much of the final answer's cited lines that round
already showed (cited files, for JSON answers).

## Results

Dev corpora, which changes are tuned on:

| Corpus | Path | Covered | Partial | Phrases | Tokens | Tokens per phrase | False absence |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| kubernetes | search | 17/20 | 0 | 17/20 | 15,922 | 937 | 0 |
| | legacy batch | 17/20 | 0 | 17/20 | 15,982 | 940 | 0 |
| | v1 batch | 20/20 | 0 | 20/20 | 14,110 | 706 | 0 |
| | exact | 20/20 | 0 | 20/20 | 2,375 | 119 | 0 |
| finnish-dispatch | search | 4/8 | 0 | 4/8 | 2,384 | 596 | 2 |
| | legacy batch | 4/8 | 0 | 4/8 | 2,408 | 602 | 2 |
| | v1 batch | 2/8 | 0 | 2/8 | 4,520 | 2,260 | 2 |
| | exact | 0/2 | 0 | 0/2 | 236 | - | 0 |

Held-out corpora (`benchmarks/corpora/`), whose questions were written before any tuning. None
of their questions has an exact literal:

| Corpus | Path | Covered | Partial | Phrases | Tokens | Tokens per phrase | False absence |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| fi-law | search | 17/21 | 1 | 21/26 | 23,208 | 814 | 0 |
| | legacy batch | 17/21 | 1 | 21/26 | 23,286 | 817 | 0 |
| | v1 batch | 13/21 | 2 | 17/26 | 26,408 | 1,116 | 0 |
| go-docs | search | 14/19 | 1 | 24/30 | 27,770 | 961 | 0 |
| | legacy batch | 14/19 | 1 | 24/30 | 27,842 | 963 | 0 |
| | v1 batch | 13/19 | 3 | 23/30 | 34,601 | 1,198 | 0 |
| mixed-notes | search | 17/20 | 2 | 25/29 | 12,248 | 407 | 0 |
| | legacy batch | 17/20 | 2 | 25/29 | 12,320 | 409 | 0 |
| | v1 batch | 13/20 | 4 | 21/29 | 14,475 | 523 | 0 |
| node-api | search | 17/20 | 1 | 26/30 | 26,480 | 839 | 0 |
| | legacy batch | 17/20 | 1 | 26/30 | 26,555 | 841 | 0 |
| | v1 batch | 12/20 | 4 | 21/30 | 32,308 | 1,260 | 0 |
| open-records | search | 9/16 | 3 | 16/27 | 25,679 | 1,261 | 0 |
| | legacy batch | 9/16 | 3 | 16/27 | 25,739 | 1,264 | 0 |
| | v1 batch | 7/16 | 4 | 14/27 | 22,755 | 1,346 | 0 |
| pdf-office | search | 15/19 | 3 | 29/34 | 24,344 | 620 | 0 |
| | legacy batch | 15/19 | 3 | 29/34 | 24,416 | 621 | 0 |
| | v1 batch | 10/19 | 3 | 21/34 | 26,389 | 943 | 0 |

- **Tokens** sum over all questions of the path. **Tokens per phrase** divides the positive
  questions' tokens by the visible phrases.
- **Held-out totals:** search covers 89 of 115 positive questions (141/176 phrases) with
  139,729 tokens, and v1 covers 68 (117/176) with 156,936 tokens.
- **Negatives:** none of the 28 negative held-out questions got an absence claim on any path,
  since every output showed passages. For 17 of them no passage had every term, and search
  said so (`No passage has every term of a query; these match some terms.`). v1 printed
  evidence for all 28 without that note. Rejecting a false premise is left to the agent.

Held-out coverage by question tag (a question can have several):

| Tag | qualifier | table | multi-source | records | pdf | office | code | cross-language |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| search | 35/47 | 22/31 | 4/16 | 9/16 | 11/14 | 7/9 | 4/5 | 6/6 |
| v1 batch | 26/47 | 16/31 | 4/16 | 7/16 | 6/14 | 7/9 | 2/5 | 3/6 |

First-round sufficiency, three runs per task. The Kubernetes runs used the pinned corpus, and
receipts used finnish-dispatch. The `batch-doktimoi-0157` folder was superseded on 8 December and
is in git at `f80c8cc`; later offline results replay its successor.

| Recorded runs | First-round calls | Tokens, replayed (recorded) | Cited ranges fully visible | Cited lines visible, replayed (recorded) | Visible in all recorded calls |
| --- | ---: | ---: | ---: | ---: | ---: |
| `batch-doktimoi-0157` (git `f80c8cc`) | 10 | 7,660 (7,731) | 70/139 | 53% (53%) | 100% |
| [heldout](https://github.com/miika1006/doktimoi/tree/c3278430ce9dbb1acdb72afde62ea12ee3af1b7e/benchmarks/claude/heldout-0157-2026-11-30-windows) | 11 | 8,797 (8,850) | 71/131 | 50% (50%) | 98% |
| [meeting](https://github.com/miika1006/doktimoi/tree/c3278430ce9dbb1acdb72afde62ea12ee3af1b7e/benchmarks/claude/meeting-0157-2026-11-30-windows) | 3 | 3,294 (3,344) | 43/62 | 57% (57%) | 100% |
| [hybrid](../claude/hybrid-0157-2026-11-30-windows/) | 11 | not replayed (7,878) | 53/118 recorded | recorded 43% | 100% |
| [receipts-doktimoi](https://github.com/miika1006/doktimoi/tree/c3278430ce9dbb1acdb72afde62ea12ee3af1b7e/benchmarks/claude/receipts-doktimoi-0157-2026-11-30-windows) | 3 | 872 (959) | JSON answer | files 18/18 (18/18) | 18/18 |

Tokens are the mean first-round output per run. The hybrid runs need the semantic index, which
the metric never builds, so only their recorded outputs are scored. The calls after the first
round are classified in `plans/followup-classification.md` (the removed `plans/` folder, in the git history).

## Absence signals (plan T4)

[`t4.json`](t4.json) is the same measurement at commit `13e2e2c` (T4 signals, merged with T6),
same machine and Node. Coverage, phrases and replays are unchanged on every corpus and path;
only the signals were added.

- **False absence claims: 0 on every corpus and path** (baseline: 2 on finnish-dispatch per
  ranked path). `fd-03` and `fd-07` share no word with `K-09.docx` ("luovutusluvan" against
  "luvalla"; English against Finnish). The output now says which words are in no source as
  typed instead of "No matching evidence.", so it no longer claims the fact is absent. The
  answer is still not retrieved.
- **Term negatives (15 held-out):** 15/15 get a correct absence signal on search, legacy batch
  and v1 (baseline 0). **Fact negatives (13):** 4 get a correct term signal (a word of the
  question is in no source), 3 more only a weak-match signal (no passage has every term, or the
  first result lacks a term), 6 nothing: all their words occur somewhere.
- **Cost:** the signal sentences take 1,890 o200k tokens over all 171 search outputs (1,297 on
  positives, 1.0 % of their 129,892 tokens; 593 on negatives), in 62 outputs. finnish-dispatch
  pays most (450), since its queries are whole questions whose every word is listed.
- **How claims are judged:** the metric checks every claimed term or phrase against the raw text
  sources and the converted text of every indexed source (Office, PDF and OCR text included), as
  a case-insensitive substring. `absenceSignal` counts a term negative only when a claim covers
  one of its `absentTerms` (a word of a multi-word term counts).
- **Not checked:** whether an agent reads the signals correctly or stops searching (that needs
  the agent benchmark and the SKILL.md stop rule); "Rare" counts; OCR misreads that drop a word
  (absence claims name such sources: "OCR or partial text in N sources").

## Inflection-robust search (plan T7)

[`t7.json`](t7.json) is the same measurement with the stem-key index (converter version 30),
same machine and Node. Chunks in Finnish, Estonian, Swedish, German, French or Spanish get
stem keys from Doktimoi's own light suffix strippers (`scripts/stem.mjs`); Finnish and Estonian
keys also fold consonant gradation. A phrasing no passage matches as typed searches the keys;
when some phrasings still match nothing, the partial-term fallback runs beside the key matches
and RRF fuses both. Tuned on finnish-dispatch, fi-law, kubernetes and node-api, and on
mixed-notes after its first blind run showed a loss (mn-18); go-docs, open-records and
pdf-office stayed blind.

| Corpus | Path | Covered | Phrases | Tokens |
| --- | --- | ---: | ---: | ---: |
| finnish-dispatch | search, legacy batch | 4 → 5 of 8 | 4 → 5 | 2,803 → 4,221 |
| | v1 batch | 2 of 8 | 2 | 4,830 → 3,948 |
| fi-law | search, legacy batch | 17 of 21 | 21 → 22 | 23,563 → 26,646 |
| | v1 batch | 13 → 15 of 21 | 17 → 20 | 26,642 → 28,756 |
| mixed-notes | search, legacy batch | 17 → 18 of 20 | 25 → 27 | 12,515 → 12,356 |
| | v1 batch | 13 of 20 | 21 | 14,677 → 14,686 |

- **English is unchanged:** kubernetes, node-api, go-docs, open-records and pdf-office give
  byte-identical outputs, and the replays are identical. A language needs 5 % of a folder's
  chunks before queries use its keys, so a few misdetected chunks change nothing.
- **False absence claims stay 0.** A word that occurs in some inflected form is no longer
  reported "in no source" (fd-01: erään, as erä), and the term negatives keep their signals.
- **Gains:** fd-03 (märälle erälle luovutusluvan: the fallback now ranks `K-09.docx`), fl-12
  and fl-15 on v1, mn-16 on search. No question is lost on any path.
- **Tokens rise** where a phrasing or fallback that showed nothing now shows passages
  (finnish-dispatch search +1,418, fi-law search +13 %). Measured and not kept, since each loses
  coverage: key search only when no phrasing matches as typed (fi-law +1 %, but mn-16 lost),
  and the key fallback only when the as-typed fallback is empty (finnish-dispatch 3,533 tokens,
  but fl-12 lost on v1). Snowball stemmers with the same fusion covered less on fi-law (search
  21 phrases, v1 13 of 21) at fewer tokens.
- **Not solved:** vocabulary mismatches (enimmäisveloitus against katto, kansalaistaminen
  against kansalaisuus), split compounds (ylityökorvaus), k deletion (aika: ajan) and
  cross-language questions.
- **Index:** fi-law 6.0 → 7.4 MB, build 1.6 → 2.4–2.8 s; finnish-dispatch 10.7 → 13.0 MB,
  build 4.7 → 5.1–5.6 s; kubernetes about the same (12.8 → 12.5 MB). Single builds, noisy.

## Fixed instruction cost (plan T5)

[`instruction-cost.mjs`](../instruction-cost.mjs) counts the text Doktimoi puts in an agent's
context on its own, without an agent or model: [`instructions-before.json`](instructions-before.json)
is commit `8b86f92` (before T2, the T4 stop rule and T5), [`instructions.json`](instructions.json)
is branch `wp/m-skill`. Tokens are o200k, the offline metric's tokenizer: an approximation,
since Claude's tokenizer is not public, but the same text gives comparable differences. Paths are
replaced by fixed placeholders (`/home/user/project/docs` and a plugin cache path) first.

| Text | Paid | Before | After | Change |
| --- | --- | ---: | ---: | ---: |
| Skill description | every turn of every session with the plugin | 119 (560 chars) | 70 (299 chars) | −49 |
| SKILL.md body | every turn after the skill loads | 1,626 | 1,233 | −393 |
| Session/subagent start, indexed folder, Claude Code | every turn of the session | 160 | 175 | +15 |
| Session/subagent start, indexed folder, Codex | every turn of the session | 148 | 163 | +15 |
| Session start above indexed folders, Claude Code | every turn of the session | 125 | 169 | +44 |
| Session start above indexed folders, Codex | every turn of the session | 113 | 157 | +44 |
| Per-prompt reminder | each prompt | 23 | 23 | 0 |
| Grep/Read reminder, Claude Code | each bypassing Grep or whole read | 132 | 125 | −7 |
| Grep/Read reminder, Codex | each bypassing Grep or whole read | 166 | 159 | −7 |
| `files`, open-records (record folder) | each `files` call | 148 | 471 | +323 |
| `files`, Kubernetes (Markdown tables) | each `files` call | 6,770 | 7,091 | +321 |
| `--help` | on request | 1,028 | 1,018 | −10 |

- **What moved where:** the v1 record template and its reading rules left SKILL.md for the end of
  `files` output, printed only when the listing has field labels, so only record questions pay
  for it. The semantic `--mode auto` paragraph left SKILL.md; a folder with a semantic index gets
  it from `files` and from the weak-match hint of a lexical search. The legacy JSON array, v1
  prose scopes and fingerprints are no longer taught (the CLI still accepts them).
- **What was added:** the session-start context names a first `search` command with the query
  rule (T2), and SKILL.md has a stop rule on the absence signals (about 200 tokens, T4).
- **Net, per task:** a six-round Kubernetes memo in the plugin arm pays about 393 × 5 + 49 × 6
  − 15 × 6 ≈ 2,170 tokens less fixed text, before T2's expected saving of one whole round. A
  records task pays about 320 more for the template, once, in its `files` output.
- **Not checked here:** whether agents still find everything they need. The offline metric is
  unchanged by these edits (results hash `32a4df5a4d44…`, the same as [`t3.json`](t3.json)); the
  agent-level checks are in the [run guide](../run-guide.md).

## Fewer inflected-only hits (plan T7b)

[`t7b.json`](t7b.json) is the same measurement after T3+T8 (shared result selection), with
converter version 31, against [`t3.json`](t3.json). Key (stem) matches are now an expansion of
the as-typed search, not candidates of equal standing:

- Beside a phrasing that matches every term as typed, a passage that only one key list found is
  dropped; one that another list also found stays and ranks higher (mn-16).
- In the partial-term fallback, such a passage stays when the IDF weight of the query terms it
  holds is at least that of the best as-typed hit. As-typed partial hits can hold only common
  words (fd-04: *on*), and then the inflected ones point to the answer (`liitteet/S-10.xlsx`).

| Corpus | Path | Covered | Phrases | Tokens |
| --- | --- | ---: | ---: | ---: |
| finnish-dispatch | search, legacy batch | 5 of 8 | 5 | 7,158 → 6,672 |
| | v1 batch | 5 of 8 | 5 | 7,243 → 6,705 |
| fi-law | search, legacy batch | 17 of 26 | 22 | 25,622 → 23,756 |
| | v1 batch | 17 of 26 | 22 | 26,834 → 24,953 |
| mixed-notes | search, legacy batch | 18 of 24 | 27 | 16,615 → 16,215 |
| | v1 batch | 18 of 24 | 27 | 17,265 → 16,895 |

- **Nothing else changes:** every question keeps its visible phrases, absence claims and weak
  signals; false absence claims stay 0. Kubernetes, node-api, go-docs, open-records and
  pdf-office (no key languages) and the replays are identical. go-docs, open-records and
  pdf-office were run only as the final gate.
- **Where the tokens go:** fl-17 1,489 → 155, fl-03 1,089 → 689, fl-07 1,233 → 1,101, mn-17
  1,068 → 658, fd-01 812 → 326 (search; v1 alike). These are the passages a second phrasing
  found only inflected while the first matched as typed, and the inflected *erä* hits beside
  the rare as-typed *Harmaahaikara*.
- **Measured and not kept:**
  - Partial-term fallback hits as excerpts around their matching lines (key-aware): fi-law
    search −4,550 tokens against T7 with equal coverage, but the replay of recorded Kubernetes
    runs showed fewer cited lines (batch task 70 → 63 fully visible ranges, heldout 71 → 66).
  - Dropping every unconfirmed key-only hit, also in the fallback: 486 tokens fewer on
    finnish-dispatch, but fd-04 no longer shows `S-10.xlsx`. Weighing by the number of query
    terms held instead of their IDF did not separate fd-04 from fd-01.
  - Snowball stemmers (from `0e20231`) with the new fusion, on T7: fi-law search 22 → 21
    phrases, v1 15 → 13 of 26 (fl-12, fl-15).
  - Before the T3 merge, printing the best-matching lines of a long ledger paragraph that v1 cut
    from the top covered fd-01 and fd-05 on v1; T3's `select.mjs` already splits long units into
    lines, so it was dropped.

## Identifiers kept whole; feedback and self-tuning measured (plan 6.2, 6.4)

[`t10.json`](t10.json) is the same measurement with converter version 32, same machine and Node,
against [`t7b.json`](t7b.json). Three retrieval items of the plan were implemented behind this
metric; one is kept. go-docs, open-records and pdf-office ran only as the final gate.

**Kept: identifier forms stay one term** (`scripts/terms.mjs`). The lexical query already
matched `S-10`, `152511-080`, `v1.28` or `fs.exists` as a phrase of their parts, but three other
steps took each part as a term: the partial-term fallback (`080` matched any passage with that
number, `152511` any seal of the series as a prefix), the absence signals (`Rare: 152511` and
nothing about `080`) and the query-focused selection (a line with `10` scored like one with
`S-10`). Now an identifier is a word run joined by `- . : / =` without spaces in which a part
holds a digit, or a code separator joins a part of two characters or more (or three parts:
`a.b.c`). It is one fallback term (the FTS phrase of its parts), one signal term (absent only
when neither the phrase search nor the literal scan finds it) and one selection term (its parts
in sequence). Hyphenated words (`keep-alive`, `tasa-arvosuunnitelma`) still split.

| Corpus | Path | Covered | Phrases | Tokens |
| --- | --- | ---: | ---: | ---: |
| kubernetes | search, legacy batch, v1 batch, exact | 20 of 20 | 20 | equal |
| finnish-dispatch | search | 5 of 8 | 5 | 6,672 → 4,438 |
| | legacy batch | 5 of 8 | 5 | 6,696 → 4,462 |
| | v1 batch | 5 of 8 | 5 | 6,705 → 4,425 |
| fi-law | search, legacy batch, v1 batch | 17 of 21 | 22 | equal |
| mixed-notes | search | 18 of 20 | 27 | 16,215 → 16,240 |
| | legacy batch | 18 of 20 | 27 | 16,287 → 16,312 |
| | v1 batch | 18 of 20 | 27 | 16,895 → 16,918 |
| node-api | search | 19 of 20 | 29 | 30,248 → 30,240 |
| | legacy batch | 19 of 20 | 29 | 30,323 → 30,315 |
| | v1 batch | 19 of 20 | 29 | 31,901 → 31,900 |

- **Where it acts:** fd-02 (`152511-080` alone) 1,482 → 364 tokens and fd-06 (the seal in an
  English question) 1,577 → 461 on search, v1 alike: the ledger shows the seal's line instead of
  the lines numbered 080, and the signal says `Rare: 152511-080 (2 sources)`. mn-07 adds 25 tokens:
  `Query 1: no passage has every term. Rare: 3.10.2017 (1 source).`, a signal the parts (3, 10,
  2017) were too common to give. na-02 and na-18 (`server.listen`, `fs.exists`) differ by a few
  tokens in what the selection shows.
- **Held-out, blind (go-docs, open-records, pdf-office together):** search 46 covered, 81 phrases,
  85,530 → 85,556 tokens; legacy batch 85,734 → 85,760; v1 44 covered, 79 phrases, 87,568 → 87,541.
  Coverage, correct absence signals (10) and false absence claims (0) are equal; 9 of their
  outputs change.
- **Unchanged:** false absence claims 0 on every corpus and path, correct absence signals equal,
  the replays of the recorded runs identical (70, 71 and 43 fully visible cited ranges; receipts
  18/18 files). validate-retrieval 20/20. The index itself is the same (Kubernetes 12,505,088
  bytes before and after; builds within noise, Kubernetes 6.4 s), since only queries change; the
  converter bump rebuilds existing indexes once.
- **Golden parity:** five query-syntax edge cases change on purpose (`edge-digits-hyphen`,
  `edge-dots`, `edge-slash`, `edge-email`, `edge-version`, reasons in `INTENTIONAL`): an absent
  identifier is now named absent instead of showing passages with one of its parts. The other
  differences of the full check were there before this change (14 on the base commit).
- **Metric fix:** the signal parsers ended a term list at its first full stop, so `Rare: 3.10.2017`
  read as `3`. A list now ends at a stop followed by a space, `]` or the line end. With the fix,
  the base commit gives the T7b results hash (`70965c5aebb2`) unchanged.
- **Limits:** `1.29` does not match `v1.29` (as in the lexical query already), and an identifier
  is reported present when the literal scan finds it inside a longer one (`ABC-1234` for
  `ABC-123`), so no false absence follows.

**Rejected: pseudo-relevance feedback (RM3-style) for weak searches.** When no passage had every
term and no semantic index existed, the first three partial-term matches gave up to five
expansion words (shared by two of them, in at most a tenth of the folder, weighted by share times
IDF), searched beside the query terms; hits found only that way were labelled "match only words
of the top passages (…), not the query, and may lack the fact". Against the identifier commit it
changed no coverage on any dev corpus or path and changed only negative questions: fi-law search
+110 tokens, mixed-notes +120, node-api +1,150 (fl-24 to fl-26, mn-22, na-21, na-22). With five
feedback passages and ten terms: equal coverage, node-api +1,088, fi-law +120, mixed-notes −276. The weak
positives it could reach (fd-04, fd-08) have feedback passages that are three template circulars
whose shared words tie, so it expanded with template words. Code in `3832834`, reverted.

**Rejected: self-tuning by known-item tests.** Probes from up to 100 chunks per folder, evenly
spaced in hash order: the last heading of a chunk as a query that must find the chunk, and the
two rarest of its eight longest body words (each in two chunks or more). The option with the best
mean reciprocal rank in the first ten wins, another than the default only by 0.01.

- *BM25 column weights* (standard 1.5/4/1, flat 1.5/1/1, title 1.5/10/1), chosen at full builds
  (`fd55bef`): standard on four corpora, flat on node-api (MRR 0.749 → 0.763), which cost node-api
  +451 search tokens at equal coverage. Applied to all corpora, flat gives fi-law −104,
  Kubernetes −9 and node-api +451, title node-api −721 and the others equal: coverage never moves with the weights,
  and the probes' MRR does not predict the output cost. Tuning took 140–580 ms per build.
- *Chunking* (`ace4b2c`), chosen when every source is converted in one update and kept in the
  manifest: `sections` (today's chunks) or `merged` (parts of a section split at 2,400 characters
  joined again up to 4,800). Picks: sections on kubernetes (0.529 against 0.493) and fi-law (0.867
  against 0.845), merged on mixed-notes (0.860 → 0.877, −536 search tokens at equal coverage) and
  node-api (0.749 → 0.781), where na-11 is lost on every ranked path (19 → 18) and tokens rise by
  1,454. Probes cost 130–660 ms per first build.
- *Chunk sizes for all corpora* (against the identifier commit), to see what any selector could gain: 1,200 characters saves
  Kubernetes 3,486 search tokens, but the replays fall (batch task 70 → 34 fully visible cited
  ranges, heldout 71 → 33, meeting 43 → 24) and fi-law and node-api lose a question; 4,800 saves
  mixed-notes 536 and costs Kubernetes 3,189, and node-api loses a question. The probes never
  preferred 1,200, but a selector that is right on mixed-notes and wrong on node-api fails the
  gate.

**Not done:** host-suggested vocabulary (needs the user's consent, "later" in the plan) and
smaller embedding models (need a model download).

## Leaner output (plan T11)

[`t11.json`](t11.json) is the same measurement against [`t10.json`](t10.json), same machine and
Node (results hash `697bff510fa0`). The goal was fewer output tokens at equal accuracy. Tuned on
kubernetes, finnish-dispatch, fi-law, mixed-notes and node-api; go-docs, open-records and
pdf-office were the gate, read as aggregates only. Selection only changes what is shown, not the
index, so the converter version stays 32.

**Kept** (`scripts/select.mjs`):

- **Only the first three ranked chunks are filled up to whole.** Lower chunks still show their best
  unit and every other matching unit, but not the text around them (a chunk of at most 200 tokens
  is still shown whole). Before, the plan showed any chunk
  whole in rank order while it fit 70 % of the budget, and filled the rest of the chosen chunks
  up to whole at the end.
- **Markdown link reference definitions are silent**, as comments are. They hold only link
  targets, and the paragraphs keep the link text. They are kept as blank lines, so line numbers
  stay. A query term inside a definition (`[`server.listen()`]: #serverlisten`) no longer makes
  the definition a match. node-api's T10 search outputs printed 2,381 tokens of them, T11 none.
- **A comment stays one unit.** A comment or definition block over 320 tokens was split into
  lines and then shown as text lines. A chunk with only comments, definitions and headings is
  no longer a result.

| Corpus | Path | Covered, baseline → T10 → T11 | Phrases | Tokens, baseline → T10 → T11 | T11 − T10 |
| --- | --- | ---: | ---: | ---: | ---: |
| kubernetes | search | 17 → 20 → 20 | 17 → 20 → 20 | 15,922 → 19,548 → 19,504 | −44 |
| | legacy batch | 17 → 20 → 20 | 17 → 20 → 20 | 15,982 → 19,608 → 19,564 | −44 |
| | v1 batch | 20 → 20 → 20 | 20 → 20 → 20 | 14,110 → 20,394 → 20,327 | −67 |
| finnish-dispatch | search | 4 → 5 → 5 | 4 → 5 → 5 | 2,384 → 4,438 → 4,438 | 0 |
| | legacy batch | 4 → 5 → 5 | 4 → 5 → 5 | 2,408 → 4,462 → 4,462 | 0 |
| | v1 batch | 2 → 5 → 5 | 2 → 5 → 5 | 4,520 → 4,425 → 4,425 | 0 |
| fi-law | search | 17 → 17 → 17 | 21 → 22 → 22 | 23,208 → 23,756 → 23,410 | −346 |
| | legacy batch | 17 → 17 → 17 | 21 → 22 → 22 | 23,286 → 23,834 → 23,488 | −346 |
| | v1 batch | 13 → 17 → 17 | 17 → 22 → 22 | 26,408 → 24,953 → 24,602 | −351 |
| mixed-notes | search | 17 → 18 → 18 | 25 → 27 → 27 | 12,248 → 16,240 → 14,475 | −1,765 |
| | legacy batch | 17 → 18 → 18 | 25 → 27 → 27 | 12,320 → 16,312 → 14,547 | −1,765 |
| | v1 batch | 13 → 18 → 18 | 21 → 27 → 27 | 14,475 → 16,918 → 15,213 | −1,705 |
| node-api | search | 17 → 19 → 19 | 26 → 29 → 29 | 26,480 → 30,240 → 27,687 | −2,553 |
| | legacy batch | 17 → 19 → 19 | 26 → 29 → 29 | 26,555 → 30,315 → 27,762 | −2,553 |
| | v1 batch | 12 → 19 → 19 | 21 → 29 → 29 | 32,308 → 31,900 → 29,228 | −2,672 |
| go-docs | search | 14 → 17 → 17 | 24 → 28 → 28 | 27,770 → 33,342 → 33,201 | −141 |
| | legacy batch | 14 → 17 → 17 | 24 → 28 → 28 | 27,842 → 33,414 → 33,273 | −141 |
| | v1 batch | 13 → 16 → 16 | 23 → 27 → 27 | 34,601 → 34,731 → 34,452 | −279 |
| open-records | search | 9 → 14 → 14 | 16 → 24 → 24 | 25,679 → 26,653 → 26,653 | 0 |
| | legacy batch | 9 → 14 → 14 | 16 → 24 → 24 | 25,739 → 26,713 → 26,713 | 0 |
| | v1 batch | 7 → 13 → 13 | 14 → 23 → 23 | 22,755 → 26,734 → 26,454 | −280 |
| pdf-office | search | 15 → 15 → 15 | 29 → 29 → 29 | 24,344 → 25,561 → 25,561 | 0 |
| | legacy batch | 15 → 15 → 15 | 29 → 29 → 29 | 24,416 → 25,633 → 25,633 | 0 |
| | v1 batch | 10 → 15 → 15 | 21 → 29 → 29 | 26,389 → 26,076 → 26,076 | 0 |

- **Totals:** search 179,778 → 174,929 tokens (−2.7 %), dev corpora 94,222 → 89,514 (−5.0 %),
  gate corpora 85,556 → 85,415. No question loses a visible phrase on any path and no output gets
  longer. False absence claims stay 0, and the correct absence signals are equal on every corpus.
- **Replays unchanged:** 70, 71 and 43 fully visible cited ranges, 1,061, 1,395 and 318 visible
  cited lines, receipts 18/18 files, the same replayed tokens. They use `--limit 2` or `3`, so
  every chunk there is a top chunk.
- **Where it acts:** mixed-notes and node-api, whose searches rank many small sections of one long
  page. finnish-dispatch and pdf-office do not change: their lower chunks are short (shown whole
  by `SHORT_TOKENS`), PDF pages or ledgers, and node-api's link definitions have no counterpart there.
- **validate-retrieval** 20/20. **Golden parity:** 33 Kubernetes and small-corpus cases change on
  purpose (`TOP_WHOLE` in `INTENTIONAL`): lower chunks are no longer filled up whole. The 14 other
  differences of the full check were there before (the same 14 on `637d521`).

**Option not shipped: show lower chunks by their best unit only.** With the first three chunks
the only ones that show more than their best unit (no other matching units below), the weak cut
at 0.7 instead of 0.45 of the best chunk's best unit (unless a unit holds every term of one
query) and more units only for the first two chunks (`MORE_TOP` 2), search falls to 80,055 tokens
on the dev corpora (−15 % against T10, every dev gate and replay equal) and 79,058 on the gate
corpora (−7.6 %). But go-docs loses two covered questions (17 → 15, phrases 28 → 25) and
open-records one (14 → 13, 24 → 23), so it would trade accuracy for tokens. On the gate
aggregates, the weak cut at 0.7 alone costs open-records one phrase and go-docs one, and dropping
the lower chunks' other matching units costs go-docs two phrases, also when only units with a
query term the best unit lacks are kept.

**Measured and not kept** (dev corpora, search, against T10 unless noted):

- *Smaller budget:* 75 % of the budget keeps every dev phrase (dev −16 %), but the replays drop
  (heldout 71 → 70 fully visible ranges, meeting 43 → 39); 50 % loses six dev questions.
- *Weak chunks out of the depth phase:* the meeting replay drops (a chunk that answers a one-word
  identifier query scores below the chunks of the other query). Exempting chunks where one unit
  holds every term of a query fixes the replay, but on the gate corpora go-docs and pdf-office
  outputs grow (+320 and +620 tokens): the freed depth budget goes to more chunks' units.
- *Whole display of ranks 1–2 only up to a size:* 400 or 600 tokens drop the replays (batch 70 → 68
  or 69, heldout 71 → 64); 800 changes little.
- *No weak-cut exemption for rank 1 (`KEEP` 1):* loses fl-20 and drops the replays; only when
  chunk 0 is the best by a factor of two: −660 tokens in all, too little for another rule.
- *Lower chunks that add no new query term dropped (below 0.8–0.9 of the best):* loses mn-19,
  na-16 and network-additive.
- *Short lower chunks shown by their best unit:* loses na-16.
- *Front matter shown only when it matches:* −145 tokens on mixed-notes; not kept, since record
  folders can keep their facts there.
- *Near-duplicate passages* (word-set overlap of 70 % or more within one output) hold about 3,900
  tokens over all T10 dev search outputs; *breadcrumbs repeated* from the previous result 236,
  *blank runs* of removed comments 108. Too little for a rule; most outputs that fill their budget would
  show other text instead.

**Where the tokens still go:** on the dev corpora, the positive searches have shown all their
visible phrases after 56 % of their output tokens, in plan order (40,279 of 72,504, estimated per
chunk); the rest is mostly the top chunks shown whole. That whole
display is what the replays protect: the recorded agents cited 70 % of the lines the first round
showed, code and shortcodes included, because they cite whole sections. Cutting it needs a
replay or agent run that shows agents do without those lines.

**Not checked:** agent behaviour with the shorter outputs (that needs the agent benchmark);
semantic and hybrid searches, whose meaning-only chunks the plan treats as before.

## PDF and Office extraction (plan T12)

[`t12.json`](t12.json) is the same measurement against [`t11.json`](t11.json), same machine and
Node (results hash `20f02b46f8b4`, skill commit `f294f52`). The user asked for work on
pdf-office, so its per-question outputs were read; go-docs and open-records stayed blind (totals
only). Extraction and chunking change, so the converter version is 33.

**Diagnosis of pdf-office at T11** (search path; v1 alike):

| Question | T11 | Cause |
| --- | --- | --- |
| po-02 | 2 of 3 phrases | Ranking and vocabulary: the queries say *remediated*, *calendar*; `bod-15-01.pdf` says *mitigated within 30 days*. Half the output was an OCR copy of `bod-19-02.pdf` page 3 (extraction). |
| po-05 | 1 of 2 | Answer key: the expected sentence is shown, from `bod-20-01.pdf` page 6; the key wants the Word template's copy, whose Scope section ranks lower. Word italics and link runs cost tokens. |
| po-14 | 0 of 2 | Selection and ranking: the `Risk` sheet ranks fourth, so only its best line shows, the column header, which ties with the long guidance cell `A4` and is shorter. Cells padded with hundreds of spaces (`Introduction!A6`). |
| po-19 | 1 of 2 | Extraction, then ranking: the heading *Action One - Identify and Submit a Lead Point of Contact* was a plain line of a page-long chunk. It is now a heading, but its section has neither *Securing* nor *supersedes* and does not rank. |
| po-01, 03, 07, 09 | covered, 640–1,490 tokens | Extraction: OCR text of scanned pages with a text layer repeated the native lines with other line breaks and quotes; pdf.js space runs printed triple spaces. |
| po-10, 11, 12, 23 | covered, 800–1,560 | Extraction and chunking: Federal Register running headers (*VerDate…*, *jbell on…*, the page header) on every page; page 2 one 9,347-character paragraph. |
| po-08 | covered | Table rows were whole; the senate table (rotated page) printed cells in reverse order. |
| po-17 | covered | Fine; the Word change-history table was raw HTML. |
| po-20–24 | negatives | Absence signals correct; nothing to fix. |

**Kept:**

- **PDF lines from geometry** (`scripts/pdftext.mjs`): pdf.js runs are grouped by baseline in
  the text's own direction (rotated pages read row by row), superscripts join their line, and a
  space goes where glyphs have a gap. Prose columns are found by gutters that no line crosses,
  with prose on both sides, and read column by column; gaps between table columns hold short
  cells, so rows stay one line, also when the stream draws them column by column.
- **Paragraphs and headings:** a line gap clearly wider than the page's usual one (ignored where
  vertically justified columns vary their gaps), an indented first line or a move to the next
  column (unless the sentence goes on) starts a paragraph; table rows stay together. Bold lines
  (font names, with `fontExtraProperties`) where most text is not bold, and lines 1.2 times the
  body size, become Markdown headings, and their path carries over pages: `Page 3 > Required Actions`.
- **Running headers and footers:** a short block first or last on a page that repeats (digits
  aside) on at least 40 % of three or more pages is kept on its first page only; page numbers
  on none. **Hyphenation:** a word split at a line end is joined, unless the document writes it
  with a hyphen elsewhere; soft hyphens always join.
- **OCR copies:** an OCR line is dropped when each of its words lies in a three-word run of the
  native text (quotes, dashes and spacing folded), so another line break does not make it new.
  Changed numbers, signs or words keep a line, as before.
- **Word:** tables become pipe tables with one row per line (the GFM plugin kept tables without
  a header row as HTML); italics are plain text; the Title and Subtitle styles are headings;
  comments are kept after the text with their mark (`[RV1]`). **Spreadsheets:** runs of spaces
  in shown cell values become one space (records keep the value).

| Corpus | Path | Covered, T11 → T12 | Phrases | Tokens, T11 → T12 |
| --- | --- | ---: | ---: | ---: |
| pdf-office | search | 15 → 15 of 19 | 29 → 29 | 25,561 → 24,769 (−3.1 %) |
| | legacy batch | 15 → 15 | 29 → 29 | 25,633 → 24,841 |
| | v1 batch | 15 → 15 | 29 → 29 | 26,076 → 24,894 (−4.5 %) |
| kubernetes, finnish-dispatch, fi-law, mixed-notes, node-api, go-docs, open-records | every path | equal | equal | equal |

- **No coverage gain.** The four uncovered questions are ranking or answer-key cases (above);
  tokens fall 3–5 % and every visible phrase stays. Per question: po-01 1,488 → 794, po-03
  1,124 → 838, po-07 1,467 → 1,136, po-09 639 → 440, po-22 1,386 → 1,164; po-11 797 → 1,490
  and po-17 499 → 1,158 rise, since smaller chunks now pass the weak cut and fill the budget.
- **Unchanged:** false absence claims 0, correct absence signals equal, the replays identical
  (70, 71, 43 fully visible ranges; receipts 18/18). finnish-dispatch (Word, Excel, PNG) and
  open-records (one workbook) give identical outputs. validate-retrieval 20/20. Golden parity:
  the same 14 unexpected differences as before (file listings and ledger selection, none from
  converted files); no new ones.
- **Index:** pdf-office 196 → 258 chunks, 668 → 791 KB; build 116 → 114 s, nearly all OCR (44
  calls). Other corpora unchanged.
- **Measured and not kept:** the first version broke a paragraph at every indented line, which
  split the NICS Totals row from its table and lost po-08; table rows are now exempt.
- **Not solved:** po-02 and po-19 need ranking or vocabulary help, po-14 a selection that
  prefers a guidance cell over a tied header, po-05 a key that accepts the PDF's copy. Scanned
  pages with a text layer are still OCRed (most of the build time); their text layers carry
  misreads (*Cl SA*, *Infonnation*) that OCR lines keep beside them. PDF tables are rows of
  space-separated cells, without column headers per cell. PowerPoint was not changed.

## Notes

- **Plan section 2.6 is reproduced.** The plan reported 17/20 for search with 15,923 tokens, and
  20/20 for v1 with 14,113 tokens. The same passages are visible here. The token differences
  (1 and 3) are the final newline of each output: the plan counted it, but Claude Code's tool
  results drop it (none of the recorded results ends with one). Counting the newline, the
  totals match exactly.
- **v1 wins on Kubernetes but loses on the held-out corpora** (68 against 89 of 115 covered,
  with 12 % more tokens). The tags show where: qualifiers, tables, PDF pages, code and
  cross-language questions. Its sentence selection drops table rows and qualifiers that search
  shows in full passages, such as the `**MQTT** | 5 | IP` row of mixed-notes `mn-01`. On long
  table chunks it shows the chunk from the top until its output cap (`partial output_cap`):
  - For pdf-office `po-08`, v1 shows 1,598 tokens of state rows without the Totals row. Search
    shows that row in a 182-token excerpt.
  - For finnish-dispatch `fd-01` and `fd-05`, v1 shows the top of a 152-line ledger chunk until
    its cap (1,599 tokens) but not line 82. Search shows line 82 in a 214-token excerpt.
- **Multi-source questions are weak on every path** (4/16 covered). For 9 of the other 12, the
  first round shows only some of the expected passages.
- **Exact mode for Kubernetes uses the expected phrase as its literal,** so 20/20 checks the
  verification path and its cost, not retrieval. On finnish-dispatch the literal is the seal
  number, and exact mode lists only the matching line, not the unloading bay on the next line.
- **False absence claims:** both the Finnish and the English permission question of
  finnish-dispatch (`fd-03`, `fd-07`) get "No matching evidence." on every path, although
  `K-09.docx` holds the answer. The recorded lexical lookup
  ([`retrieval-0157`](../claude/retrieval-0157-2026-11-30-windows/finnish-lexical.json)) returned
  nothing for them either. Its semantic modes ranked `K-09.docx` first for the English question
  only.
- **The replay matches the recorded runs.** The recorded runs used Doktimoi 0.15.7. The replayed
  first round shows the same cited lines, apart from 3 more lines (of 2,569) in the heldout runs.
  Its output is slightly shorter overall:
  - The recorded results end with a host line ("Shell cwd was reset to …").
  - 0.15.15 drops the padding of Markdown table cells and prints a repeated extraction note only
    once (`[Extraction: as above]`).
  - 0.15.15 sometimes widens an excerpt within a passage. This adds tokens and shows the 3 extra
    heldout lines.
- **OCR:** pdf-office has scanned pages, some stored as JPEG 2000 or CCITT images that pdf.js
  decodes with its WebAssembly decoders. Its build makes 44 OCR calls with Doktimoi's default OCR
  languages (`eng+fin`). finnish-dispatch makes 3 OCR calls. OCR results are cached inside each
  index, so every fresh copy runs OCR again. The output is the same each time.
- **Deterministic:** two full runs gave the same results hash (`bc5e141bd2ea…`, in full in
  `baseline.json`) and byte-identical outputs. A run takes about 3.2 minutes, 2 of them for the
  pdf-office build with its OCR. Building the Kubernetes index takes 5 s, against 2 minutes
  before the node:sqlite rewrite (a run then took about 7 minutes).

## What is not checked

- A visible phrase is evidence in the output, not a correct answer. Agent accuracy needs the
  agent benchmark.
- Before scoring, the metric checks each phrase against the raw source only for Markdown,
  plain-text, reStructuredText and AsciiDoc sources. It checks absent terms against all text
  sources, including CSV, HTML, YAML, JSON and XML, but not against Office files, PDFs or images.
  The report counts the sources it cannot check (`unverifiedSources`: all 16 of pdf-office, 9 of
  finnish-dispatch, 1 of open-records).
- [`verify-questions.mjs`](../corpora/verify-questions.mjs) checks phrases and absent terms of the
  held-out corpora against Doktimoi's converted text of every source. All six corpora in
  the baseline passed with that checkout, pdf-office with the same OCR language data.
  The Kubernetes phrases are all in Markdown. The finnish-dispatch phrases in a PNG, a Word file
  and an Excel file were checked with `doktimoi read`, and all hold.
- Each question uses its queries as written, at default budgets and limits.
- The metric replays the first retrieval round against a local copy. It can
  skip commands with unsupported shell syntax. Later rounds contribute
  recorded output only. To try a change on later batches use the
  [replay tools](../replay/README.md#reading-the-citation-report).

## Reproduce

In Bash, set `OUT` to an existing private directory outside the checkout
and `OTHER` to a second checkout with its dependencies installed. The
Finnish dispatch and PDF/Office corpora require OCR models. For local
copies or a mirror see the [setup guide](../../plugin/skills/doktimoi/references/index.md).

```sh
npm ci --prefix plugin/skills/doktimoi
node benchmarks/offline-metric.mjs --output "${OUT:?set OUT}/report.json"
node benchmarks/offline-metric.mjs --cli "${OTHER:?set OTHER}/plugin/skills/doktimoi/scripts/doktimoi.mjs" \
  --output "${OUT:?set OUT}/other.json"
```

- **Options:** `--corpus NAME` limits the corpora, `--paths search,batch-v1` the paths, and
  `--no-replay` skips the recorded runs. `--outputs DIR` saves every CLI output.
- **Question sets:** [`questions/kubernetes.json`](questions/kubernetes.json) (from
  `validation-queries.json`), [`questions/finnish-dispatch.json`](questions/finnish-dispatch.json)
  (from `finnish-dispatch/lookup.mjs`) and every `benchmarks/corpora/<name>/questions.json`.
- **Results hash:** it covers everything except the implementation and timings, so two checkouts
  with equal results have equal hashes.
- **Comparing checkouts:** `--cli` measures another checkout's CLI with this checkout's metric,
  questions and corpora.

## Question format

A question set is a JSON object with these fields:

- `corpus`: lowercase name.
- `role`: `dev` or `heldout`.
- `languages`.
- `written`: date.
- `location` (optional): repository path of a corpus folder or ZIP. The default is the folder of
  the file.
- `questions`.

Each question has these fields:

- `id`.
- `ask`: the user's question, at most 512 characters.
- `lang`.
- `queries`: 1–4 first-round queries.
- `exact` (optional): a literal for exact mode.
- `kind`: `positive` or `negative`.
- `expected`: `source` relative to `docs/` and a verbatim `phrase`. Required for positives.
- `absence` (negatives): `terms` with `absentTerms`, or `fact`.
- `tags` (optional).

The metric rejects a set that breaks these rules. It excludes a question whose phrase or absent
term does not hold in the corpus.
