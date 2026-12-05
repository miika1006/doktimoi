# Offline retrieval metric: baseline

5 December 2026. Doktimoi 0.15.15 (skill folder at commit `3fef177`), measured by
[`offline-metric.mjs`](../offline-metric.mjs) at commit `b80cb20` on Linux x64, Node 22.23.5.
No agent or model is involved. The full report is [`baseline.json`](baseline.json).

The metric runs the doktimoi CLI as an agent does, on a fresh copy of each corpus that is
verified against its `sources.json`. For every question it runs four paths at default budgets:
`search` with one `--query` per phrasing, a legacy `batch` array, a v1 `batch` question and
`search --mode exact` when the question has a literal. It records:

- whether each expected phrase is visible in a passage of the expected source (whitespace and
  case normalized). A question is covered when all its phrases are visible, partial when some are;
- the output's o200k tokens, counted as Claude Code shows the output (without the final newline);
- absence claims ("No matching evidence.", v1 `no_evidence`): correct on negative questions,
  false on positive ones.

It then replays the first retrieval round (the first model round with a doktimoi `search`,
`batch` or `read`) of every recorded Claude Doktimoi-arm run against a local index of the same
corpus, and reports how much of the final answer's cited lines (or, for JSON answers, cited files)
that round already showed.

## Results

| Corpus | Path | Covered | Partial | Phrases | Tokens | Tokens per phrase | False absence |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| kubernetes (dev) | search | 17/20 | 0 | 17/20 | 15,922 | 937 | 0 |
| | legacy batch | 17/20 | 0 | 17/20 | 15,982 | 940 | 0 |
| | v1 batch | 20/20 | 0 | 20/20 | 14,110 | 706 | 0 |
| | exact | 20/20 | 0 | 20/20 | 2,375 | 119 | 0 |
| finnish-dispatch (dev) | search | 4/8 | 0 | 4/8 | 2,384 | 596 | 2 |
| | legacy batch | 4/8 | 0 | 4/8 | 2,408 | 602 | 2 |
| | v1 batch | 2/8 | 0 | 2/8 | 4,520 | 2,260 | 2 |
| | exact | 0/2 | 0 | 0/2 | 236 | - | 0 |
| fi-law (held-out) | search | 17/21 | 1 | 21/26 | 23,208 | 814 | 0 |
| | legacy batch | 17/21 | 1 | 21/26 | 23,286 | 817 | 0 |
| | v1 batch | 13/21 | 2 | 17/26 | 26,408 | 1,116 | 0 |
| mixed-notes (held-out) | search | 17/20 | 2 | 25/29 | 12,248 | 407 | 0 |
| | legacy batch | 17/20 | 2 | 25/29 | 12,320 | 409 | 0 |
| | v1 batch | 13/20 | 4 | 21/29 | 14,475 | 523 | 0 |
| open-records (held-out) | search | 9/16 | 3 | 16/27 | 25,679 | 1,261 | 0 |
| | legacy batch | 9/16 | 3 | 16/27 | 25,739 | 1,264 | 0 |
| | v1 batch | 7/16 | 4 | 14/27 | 22,755 | 1,346 | 0 |

Tokens are all questions of the path; tokens per phrase divides the positive questions' tokens by
the visible phrases. The 13 negative questions of the held-out corpora got no absence claim on any
path: search falls back to passages with some of the terms. Over the three held-out corpora search
covers 43/57 positive questions with 61,135 tokens and v1 33/57 with 63,638 tokens.

First-round sufficiency, three runs per task (Kubernetes runs on the pinned corpus, receipts on
finnish-dispatch):

| Recorded runs | First-round calls | Tokens, replayed (recorded) | Cited ranges fully visible | Cited lines visible, replayed (recorded) | Visible in all recorded calls |
| --- | ---: | ---: | ---: | ---: | ---: |
| [batch-doktimoi](../claude/batch-doktimoi-0157-2026-11-30-windows/) | 10 | 7,660 (7,731) | 70/139 | 53% (53%) | 100% |
| [heldout](../claude/heldout-0157-2026-11-30-windows/) | 11 | 8,797 (8,850) | 71/131 | 50% (50%) | 98% |
| [meeting](../claude/meeting-0157-2026-11-30-windows/) | 3 | 3,294 (3,344) | 43/62 | 57% (57%) | 100% |
| [hybrid](../claude/hybrid-0157-2026-11-30-windows/) | 11 | not replayed (7,878) | 53/118 recorded | recorded 43% | 100% |
| [receipts-doktimoi](../claude/receipts-doktimoi-0157-2026-11-30-windows/) | 3 | 872 (959) | JSON answer | files 18/18 (18/18) | 18/18 |

Tokens are the mean first-round output per run. The hybrid runs need the semantic index, which
the metric never builds, so only their recorded outputs are scored.

## Notes

- **Plan section 2.6 is reproduced.** It reported 15,923 tokens and 17/20 for search and 14,113
  tokens and 20/20 for v1. The same passages are visible here; the token difference (1 and 3) is
  the final newline of each output, which the plan counted and Claude Code's tool results drop
  (none of the recorded results ends with one). With the newline the totals match exactly.
- **v1 wins on Kubernetes but loses on the held-out corpora** (33/57 against 43/57 covered). Its
  sentence selection drops table rows and qualifiers that search shows in full passages, for
  example the `**MQTT** | 5 | IP` row of mixed-notes `mn-01`. On finnish-dispatch `fd-01` and
  `fd-05` v1 shows the first 1,600 tokens of a 152-line ledger chunk (`partial output_cap`) and not
  line 82, which search shows as an excerpt.
- **Exact mode for Kubernetes uses the expected phrase as its literal**, so 20/20 checks the
  verification path and its cost, not retrieval. On finnish-dispatch the literal is the seal
  number, and exact mode lists only the matching line, not the unloading bay on the next line.
- **False absence claims**: the Finnish and the English permission question of finnish-dispatch
  (`fd-03`, `fd-07`) get "No matching evidence." on every path, although `K-09.docx` holds the
  answer. The recorded lookup run (`retrieval-0157`) found nothing for them either.
- **Replay against recorded runs**: the replayed first round shows the same cited lines as the
  recorded one (within 2 lines per run). It is slightly shorter because 0.15.15 prints repeated
  extraction notes once (`[Extraction: as above]`) and the recorded results end with a host line
  ("Shell cwd was reset to …").
- **Deterministic**: two full runs gave the same results hash (`a171980bb076`) and byte-identical
  outputs. A run takes about 3.5 minutes, 2 of them building the Kubernetes index.

## What is not checked

- A visible phrase is evidence in the output, not a correct answer; agent accuracy needs the
  agent benchmark.
- Phrases are checked against the source text only for Markdown and plain-text sources. In
  spreadsheets, Office files and images the phrase must match Doktimoi's converted text.
- An absent term is verified only against text sources (Markdown, CSV, HTML and similar).
- Each question uses the queries as written, at default budgets and limits.
- The replay maps the recorded command onto the local copy; it cannot replay a first round that
  uses shell syntax the parser refuses, and it does not replay later rounds.

## Reproduce

```sh
npm ci --prefix skills/doktimoi
# finnish-dispatch has receipt images: OCR needs eng and fin language data. Where the default
# download host is blocked, point DOKTIMOI_OCR_LANG_PATH at a folder with <lang>.traineddata.gz.
node benchmarks/offline-metric.mjs --output report.json
node benchmarks/offline-metric.mjs --cli /path/to/other/checkout/skills/doktimoi/scripts/doktimoi.mjs --output other.json
```

`--corpus NAME` limits the corpora, `--paths search,batch-v1` the paths, `--no-replay` skips the
recorded runs and `--outputs DIR` saves every CLI output. The question sets are
[`questions/kubernetes.json`](questions/kubernetes.json) (from `validation-queries.json`),
[`questions/finnish-dispatch.json`](questions/finnish-dispatch.json) (from
`finnish-dispatch/lookup.mjs`) and every `benchmarks/corpora/<name>/questions.json`. The results
hash covers everything except the implementation and timings, so two checkouts with equal results
have equal hashes.

## Question format

A question set is a JSON object: `corpus` (lowercase name), `role` (`dev` or `heldout`),
`languages`, `written` (date), optional `location` (repository path of a corpus folder or ZIP;
default the folder of the file) and `questions`. Each question has `id`, `ask` (the user's
question, at most 512 characters), `lang`, `queries` (1–4 first-round queries), optional `exact`
(a literal for exact mode), `kind` (`positive` or `negative`), `expected` (`source` relative to
`docs/` and a verbatim `phrase`; required for positives), for negatives `absence` (`terms` with
`absentTerms`, or `fact`), and optional `tags`. The metric rejects a set that breaks these rules
and excludes a question whose phrase or absent term does not hold in the corpus.
