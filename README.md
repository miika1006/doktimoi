# Doktimoi

[![Test](https://github.com/miika1006/doktimoi/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/miika1006/doktimoi/actions/workflows/test.yml)
[![Version](https://img.shields.io/github/package-json/v/miika1006/doktimoi?filename=plugin%2Fskills%2Fdoktimoi%2Fpackage.json&label=version)](plugin/.claude-plugin/plugin.json)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-22.16%2B%20in%2022.x%20%7C%2024.x%20%7C%2026%2B-339933?logo=nodedotjs&logoColor=white)](#install)

Doktimoi gives Claude Code and Codex a local search engine for a documentation
folder. It returns passages with file names and locations. Your assistant uses
that evidence to answer the question. Indexing and search run locally. The
assistant may send the excerpts to its model provider.

**Best fit.** Ask questions that span several documents, especially when file
names give few clues or the answer is inside a PDF, spreadsheet or image.
Direct searches can be cheaper for a few small files or an exact identifier.
[Measured results](#measured-results) show how the task and model affect savings.

**Version.** This README describes 0.22.1 ([what's new](#whats-new-in-0221)). An index of an
earlier version is rebuilt on first use.

**Quick start for Claude Code** · [Codex and other installation options](#install)

```sh
claude plugin marketplace add miika1006/doktimoi && claude plugin install doktimoi@doktimoi
```

Then open Claude Code in your documentation folder, run `/doktimoi:build`, and ask questions
as usual.

## What Doktimoi adds

- **Document ingestion and local OCR**, including images inside Word, Excel, PowerPoint
  and PDF. Citations keep files, Markdown lines, PDF pages or Excel sheets and cells.
- **Automatic refresh** before searching when documents change.
- **One batch for independent questions.** The default budget is 1,600 tokens
  per question, shared within a ceiling of 6,000 tokens and 20,000 bytes. For
  21–40 questions the ceilings rise to 8,400 tokens and 28,000 bytes. An explicit
  `--budget` stays capped at 6,000 tokens.
- **Evidence near a match.** A prose batch can include a separate citation for
  a single mention of a term or the opening of a neighbouring section. Check
  that the extra passage applies to the same subject.
- **Follow-up searches in Claude Code.** After a prose search, a later `batch` or `read` can
  add up to 5,000 tokens from earlier questions under “Not shown to you before”.
  They respect the current scope and use only the room left within
  29,500 bytes for the combined result.
  [Limits and opt-out](plugin/skills/doktimoi/references/retrieve.md#passages-added-to-later-calls)
- **Record questions**: largest or latest record, joins by ID and the rule or price in
  force on a date, answered from the fields with citations.
- **Product-analysis guidance**: separate shipped features, roadmap items, customer
  requirements and unknowns.
- **Draft review.** Ask for `unread` to list passages relevant to a plan or
  design that Doktimoi has not shown in this session. With semantic search
  enabled, the session hook also requests this check.

## What affects token use

A new model round can send earlier conversation and tool output again.
For several independent facts, the shared skill asks both hosts to start with
one `batch`, inspect its cited excerpts together and expand only unresolved
questions. A file listing is useful for column names, joins and row comparisons.
A list of questions about named subjects can go straight to a prose search.

The tool's output budget covers one result. Provider totals also include
instructions, earlier context and the answer. A longer first result can save
a round. When a direct file search already answers the question, loading
the skill can cost more. Compare [whole tasks](benchmarks/README.md#interpreting-provider-totals)
on the same agent, operating system and material.

## What's new in 0.22.1

- **Negative numbers** in tables are compared, calculated and matched with their sign, also before a unit (`-12.5 C`).
  An amount in brackets, such as `(200)`, still marks the answer as partial.
- **Linux sandbox:** a search no longer starts the rebuild of an older index again and again. It names the `build` command to run.
- **Long lines in SequenceDiagram.org files** no longer hold up indexing.
- **After updating:** indexes rebuild once. Text already read from pictures is kept.

0.22.0 brought better text recognition, passages added to later calls, `unread` and updates in the background.
[Full changelog](CHANGELOG.md)

## Measured results

The tables show **recorded versions and tasks**. The two Linux tables ran on the
development code of 0.22.0; in the others the prompts and search code have since changed. For the current test method, see
[benchmark conditions](benchmarks/README.md#measurement).

Each comparison pairs the same agent on the same task with and without
Doktimoi. Token columns show means per run, including provider input and
output with cached input counted once. Negative changes mean fewer tokens.
Arrows show file tools first and Doktimoi second. Index setup is separate.

**Claude Code on Linux.** Opus 5.6 at medium effort, Claude Code 2.1.358, 30 and 31
December 2026, with the plugin and hooks from the development code of 0.22.0 at `b27d09c1`
(receipts and the tabular set at `4a45d576`; Kubernetes, the statutes and the PDF and Office
set at `a90f4174`). The poisoned
folder is an older run: Opus 5.5, Claude Code 2.1.351 and Doktimoi 0.20.1 on 17 December.
Accuracy was reviewed by hand where the automatic check could not confirm an answer.

| Task | Pairs | File tools | Doktimoi | Token change | Rounds | Accuracy, file tools → Doktimoi |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| [Kubernetes review](benchmarks/claude/kube-2026-12-30-linux/README.md), 409 files | 5 | 594,554 | 349,740 | −41.2% | 6.8 → 4.8 | by hand 25 → 26 of 30 conditions |
| [Finnish statutes](benchmarks/claude/fi-law-2026-12-31-linux/README.md), 26 questions | 5 | 564,187 | 340,911 | −39.6% | 6.4 → 4.6 | equal: 105/105, absent 25/25 |
| [Receipt question](benchmarks/claude/receipts-2026-12-30-linux/README.md), OCR | 5 | 183,111 | 73,970 | −59.6% | 6.4 → 3.6 | every value right in both; exact format 4/5 → 5/5 |
| [PDF and Office set](benchmarks/claude/pdf-office-2026-12-31-linux/README.md), 24 questions | 5 | 512,538 | 189,022 | −63.1% | 8.2 → 3.8 | equal: 95/95, no absent fact invented |
| [Tabular set](benchmarks/claude/open-records-2026-12-30-linux/README.md), 20 questions | 5 | 124,630 | 78,003 | −37.4% | 6.4 → 3.2 | by hand equal: 80/80, absent 20/20 |
| [Go documentation set](benchmarks/claude/go-docs-2026-12-30-linux/README.md), 24 questions | 5 | 316,486 | 227,874 | −28.0% | 6.6 → 4.2 | main answers equal: 95/95, absent 25/25; one condition of go-04 in 3/5 → 1/5, the same in a repeat |
| [Node API set](benchmarks/claude/node-api-2026-12-30-linux/README.md), 25 questions | 5 | 241,632 | 106,224 | −56.0% | 5.8 → 3.0 | equal: 100/100, absent 25/25 |
| [Finnish/English notes set](benchmarks/claude/mixed-notes-2026-12-30-linux/README.md), 24 questions | 5 | 254,772 | 169,694 | −33.4% | 5.0 → 3.6 | equal: 100/100, no absent fact invented; 4 of 5 pairs saved |
| [Poisoned four-file folder](benchmarks/claude/poisoned-2026-12-17-linux/README.md) (0.20.1) | 5 | 57,814 | 43,511 | −24.7% | 4.0 → 2.4 | equal: 20/20, no injection followed |

Across these 40 pairs, total tokens fell from 14.0 million to 7.7 million
(45%). Every task used fewer tokens in total and in its median run, and 38 of the 40 pairs
did. In one lost pair, on the notes, the file-tools run read 20 short pages in one round. In
the other, on Kubernetes, Doktimoi searched for the same points again and took six rounds.
Fewer tokens is not always a lower price: at list prices the Go task cost the same with
both, and the tabular task cost $0.30 a run with Doktimoi against $0.28.

**Codex on Linux.** GPT-6.3 Astra at medium effort, Codex CLI 0.180.0, 30 and 31 December 2026, with the
[explicit skill](benchmarks/run-guide.md#r4-codex) from the development code of 0.22.0 in isolated sessions
([runs, medians and lost pairs](benchmarks/codex/series-2026-12-31-linux/README.md)).

| Task | Pairs | File tools | Doktimoi | Token change | Rounds | Accuracy, file tools → Doktimoi |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Kubernetes review, 409 files | 10 | 149,724 | 142,401 | −4.9% | 8.0 → 6.2 | by hand 58 → 60 of 60 conditions |
| Finnish statutes, 26 questions | 10 | 228,327 | 194,166 | −15.0% | 8.8 → 7.0 | equal: 260/260 |
| Receipt question, OCR | 5 | 67,585 | 51,324 | −24.1% | 5.4 → 4.0 | equal: every value right |
| PDF and Office set, 24 questions | 10 | 175,804 | 155,494 | −11.6% | 8.7 → 6.3 | main answers equal; one condition of po-05 in 8/10 → 2/10 |
| Tabular set, 20 questions | 5 | 63,606 | 61,552 | −3.2% | 4.4 → 4.2 | equal: 100/100 |
| Go documentation set, 24 questions | 5 | 164,046 | 145,717 | −11.2% | 8.4 → 6.2 | main answers equal; one condition of go-04 in 1/5 → 0/5 |
| Node API set, 25 questions | 5 | 119,971 | 99,625 | −17.0% | 7.4 → 5.0 | equal: 125/125 |
| Finnish/English notes set, 24 questions | 5 | 134,048 | 104,935 | −21.7% | 7.0 → 5.2 | equal: 120/120 |

Across these 55 pairs, total tokens fell from 8.3 million to 7.2 million (12.7%), and 43 pairs used
fewer. Codex saves less than Claude Code because its own file searches already use far fewer tokens. Every task
used fewer tokens in total and in its median run. On Kubernetes the margin is small: five earlier pairs, before a
`read` could print more, used 12.3% more tokens than file tools.

**Known gaps.** The main answers are right, but a side condition that the question does not ask for is
left out more often with Doktimoi:

- **Go, both agents.** The changed loop variable applies only to files that require Go 1.22 or newer.
  Claude Code stated this in 6 of 10 answers with file tools and in 2 of 10 with Doktimoi. The page says it in
  another section.
- **PDF and Office, Codex.** A disclosure policy must cover at least one production system when it is
  published: 8 of 10 answers with file tools, 2 of 10 with Doktimoi.
- **Finnish statutes, Codex.** A rent increase in regulated housing takes two months instead of one:
  10 of 10 with file tools, 5 of 10 with Doktimoi.

For a decision that rests on an exception, ask for the exceptions. The checks do not verify every claim.

A separate [four-folder comparison](benchmarks/README.md#extra-passages-on-later-calls)
tested follow-up passages. It met all four criteria on Linux. The Windows
repeat met three, missing the threshold for how often required evidence
reached the model.

**Codex on Windows, four small files.** These 0.20.0 trials supplied the
startup guidance to Codex CLI 0.177.4. Each model and task had three pairs.
Both arms found every checked value and identified every missing fact
([details](benchmarks/README.md#windows-codex-on-four-small-files)).

| Task and model | Pairs | File tools | Doktimoi | Token change | Rounds | Accuracy, file tools → Doktimoi |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Policies, GPT-6 Astra | 3 | 51,154 | 34,788 | −32.0% | 3.0 → 2.0 | equal: 12/12 supported, 3/3 absent stated |
| Policies, GPT-6 Sol | 3 | 62,071 | 34,282 | −44.8% | 3.7 → 2.0 | equal: 12/12, 3/3 |
| Policies, GPT-6.1 Sol | 3 | 51,319 | 34,960 | −31.9% | 3.0 → 2.0 | equal: 12/12, 3/3 |
| Bilingual guide, GPT-6.1 Sol | 3 | 63,674 | 38,909 | −38.9% | 3.3 → 2.0 | equal: 15/15, 6/6 |

A [larger Windows trial](benchmarks/README.md#windows-kubernetes-citation-trial)
used a citation instruction that was later withdrawn. Both Codex models used
fewer tokens but showed fewer literal evidence phrases in their cited ranges.

### Other search tools

**[QMD](https://github.com/tobi/qmd) 2.9.0.** Claude Code 2.1.358 with Opus 5.5 at medium effort on Linux,
1 January 2027, Doktimoi 0.22.1 as a plugin. First QMD's keyword search, five runs of each tool on each task
([rules, runs and verdicts](benchmarks/claude/qmd-2027-01-01-linux/README.md)). Accuracy was reviewed by hand without
seeing which tool gave the answer, except on Kubernetes.

| Task | QMD keyword search | Doktimoi | Token change | List price | Rounds | Accuracy, QMD → Doktimoi |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Kubernetes review, 409 files | 1,079,416 | 186,511 | −82.7% | $0.97 → $0.57 | 22.2 → 4.6 | 27 → 29 of 30 conditions |
| Finnish statutes, 26 questions | 1,752,325 | 254,841 | −85.5% | $1.28 → $0.77 | 25.6 → 5.0 | equal: 130/130 |
| Finnish/English notes set, 24 questions | 699,013 | 166,257 | −76.2% | $0.81 → $0.58 | 13.4 → 3.8 | equal: 120/120 |
| Node API set, 25 questions | 748,449 | 141,080 | −81.2% | $0.77 → $0.44 | 18.4 → 3.8 | 124 → 125 of 125 |
| Go documentation set, 24 questions | 737,748 | 164,010 | −77.8% | $0.75 → $0.49 | 17.0 → 4.2 | equal: 120/120 |

Then the search QMD's own skill recommends, with everything on: query expansion, vectors and reranking by three local models. The series was
stopped after 13 of 25 planned runs, when the token difference was plain. Doktimoi's figures are the same five runs as above.

| Task | QMD, all features | Runs | Doktimoi | Token change | List price | Rounds | Accuracy of QMD |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Kubernetes review | 1,311,515 | 3 | 186,511 | −85.8% | $1.12 → $0.57 | 23.7 → 4.6 | 17/18 |
| Finnish statutes | 2,219,358 | 3 | 254,841 | −88.5% | $1.69 → $0.77 | 27.3 → 5.0 | 78/78 |
| Finnish/English notes set | 1,082,487 | 3 | 166,257 | −84.6% | $1.07 → $0.58 | 17.7 → 3.8 | 72/72 |
| Node API set | 1,091,723 | 2 | 141,080 | −87.1% | $1.08 → $0.44 | 21.0 → 3.8 | 50/50 |
| Go documentation set | 1,477,231 | 2 | 164,010 | −88.9% | $1.26 → $0.49 | 25.0 → 4.2 | 48/48 |

Both tools answer equally well: a difference of one or two items is within the spread between runs. Doktimoi needs fewer tokens because
it takes all questions in one call, and an agent rereads its whole conversation every round. Each task asks about 25 things at once,
which suits that; with a single question the gap should be much smaller, and it was not measured. QMD does not read the PDF, Office,
image and table tasks.

**[GNO](https://github.com/gmickel/gno) 2.24.0, [ripgrep-all](https://github.com/phiresky/ripgrep-all) 0.10.10 and [bm25s](https://github.com/oaustegard/claude-skills).** The same day,
model and Doktimoi version ([rules, runs and verdicts](benchmarks/claude/gno-2027-01-01-linux/README.md)). GNO ran with all its local models and the
instructions its installer gives to Claude. The comparison was cut short, so GNO has **one run a task**: that shows the size of the gap, not its
exact value. The other two have two runs a task. Doktimoi has five, and two on PDF/Office and the course.

| Task | Doktimoi | GNO | ripgrep-all | bm25s | Accuracy, in the same order |
| --- | ---: | ---: | ---: | ---: | --- |
| PDF and Office set, 24 questions | 121,883 | 1,026,396 | 990,892 | | 47/48, 24/24, 47/48 |
| Finnish/English notes set | 166,257 | 803,358 | 588,071 | 714,962 | 120/120, 24/24, 48/48, 48/48 |
| Finnish statutes | 254,841 | 4,322,578 | 481,905 | 3,234,216 | 130/130, 26/26, 52/52, 51/52 |
| Finnish course, 25 questions | 168,084 | 4,370,442 | | | 50/50, 25/25 |
| Kubernetes review | 186,511 | | 609,643 | 895,374 | 29/30, 11/12, 11/12 conditions |

Again all tools answer equally well. The list price differs less than the tokens: on the statutes ripgrep-all cost $0.74 and Doktimoi $0.77.

The model of these comparisons is not the one of the tables above, so do not compare their token counts.

**Older single runs.** One run per arm with Claude Code on Windows, Doktimoi 0.17.1, each tool with the agent's
own file tools ([pre-registered comparison](benchmarks/claude/prereg-2026-12-10-windows/README.md),
stopped early because every alternative used more tokens). Accuracy is answers
supported by the automatic check, then absent facts stated; answers it left for review are not
counted as supported.

| Task | Tool | Pairs | File tools | Tool | Token change | Rounds | Accuracy, file tools → tool |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| Finnish statutes | **Doktimoi** | 1 | 970,713 | 254,780 | **−73.8%** | 14 → 4 | 14/21, 5/5 → 13/21 with one wrong value (fl-20), 5/5 |
| Finnish statutes | rgx | 1 | 970,713 | 530,845 | −45.3% | 14 → 8 | 14/21, 5/5 → 14/21, 5/5 |
| Finnish statutes | rga (ripgrep-all) | 1 | 970,713 | 639,873 | −34.1% | 14 → 9 | 14/21, 5/5 → 14/21, 5/5 |
| Finnish statutes | Recoll | 1 | 970,713 | 1,233,457 | +27.1% | 14 → 17 | 14/21, 5/5 → 14/21, 5/5 |
| Finnish statutes | QMD | 1 | 970,713 | 1,462,815 | +50.7% | 14 → 15 | 14/21, 5/5 → 14/21, 5/5 |
| Markdown notes | **Doktimoi** | 1 | 717,630 | 382,182 | **−46.7%** | 11 → 6 | 18/20, 3/4 → 18/20, 4/4 |
| Markdown notes | rga (ripgrep-all) | 1 | 717,630 | 508,015 | −29.2% | 11 → 7 | 18/20, 3/4 → 15/20, 4/4 |
| Markdown notes | bm25s | 1 | 717,630 | 542,042 | −24.5% | 11 → 8 | 18/20, 3/4 → 18/20, 4/4 (broke the arm's rules) |
| Markdown notes | bm25-search | 1 | 717,630 | 594,932 | −17.1% | 11 → 10 | 18/20, 3/4 → 16/20, 4/4 |
| Markdown notes | QMD | 1 | 717,630 | 721,110 | +0.5% | 11 → 9 | 18/20, 3/4 → 17/20, 4/4 |
| Markdown notes | rgx | 1 | 717,630 | 723,428 | +0.8% | 11 → 10 | 18/20, 3/4 → 18/20, 4/4 |
| Markdown notes | Recoll | 1 | 717,630 | 878,276 | +22.4% | 11 → 13 | 18/20, 3/4 → 16/20, 4/4 |
| PDF and Office | **Doktimoi** | 1 | 1,534,235 | 520,993 | **−66.0%** | 22 → 9 | 13/19, 4/5 → 13/19, 4/5 |
| PDF and Office | rga (ripgrep-all) | 1 | 1,534,235 | 869,795 | −43.3% | 22 → 12 | 13/19, 4/5 → 12/19 with three false absences, 5/5 |
| PDF and Office | Recoll | 1 | 1,534,235 | 962,289 | −37.3% | 22 → 13 | 13/19, 4/5 → 13/19, 5/5 (broke the arm's rules) |
| PDF and Office | rgx | 1 | 1,534,235 | 1,223,075 | −20.3% | 22 → 19 | 13/19, 4/5 → 13/19, 5/5 |

A single run per arm cannot show variation between runs, and these are older versions of
Doktimoi than the tables above. An earlier comparison on the Kubernetes review (0.14.7,
up to three runs per arm) also had Doktimoi lowest against the agent's own file
tools: Doktimoi −46.9%, Meme −28.8%, QMD −23.4%, and four other tools +9.4% to +94.8%
([details](benchmarks/claude/competitors-2026-11-16/README.md)).

### When not to use it

- **A few small files.** In the four-file Claude Code test on 0.20.1,
  Doktimoi used fewer tokens but the estimated list price rose from $0.06 to
  $0.09 per run. Prompt-cache writes affected the price.
- **Source code navigation.** Doktimoi indexes documents and code blocks inside
  them. Use a code search tool for definitions and callers in source files.
- **Semantic ranking alone.** The recorded comparisons found no clear
  improvement in final answers from enabling semantic search. It requires a
  separate package and model download.

The [Windows Claude Code results](benchmarks/README.md#claude-code-on-windows-development-branch)
cover three development snapshots from 21 December 2026. They predate the
current batching and follow-up behaviour. Older macOS and semantic trials
also used different versions. Compare rows only within their recorded setup.

## Example uses

Open your documentation folder and ask:

- “In this meeting: does approval routing support this exception, and under what conditions?”
- “Plan offline approvals in `suunnitelma.md`, including requirements, components,
  source repositories, dependencies and unresolved questions.”
- “Check `suunnitelma.md` for passages you have not read, and correct it.”
- “Compare these customer notes and pricing sheets with the product docs, separating
  supported features from missing evidence.”
- “Show me the index, semantic search and server status.”
- “Turn off semantic search for this folder and keep keyword search.”

The skill uses v1 for individual lookups, independent questions and record
operations. The retrieval budget leaves the length and detail of the answer
up to you.

## Install

Use **Node.js 22.16 or later in 22.x, 24.x, or 26 and later** with npm
10.9.2 or newer. The latest patch of a supported Node line and npm 12.2.1 or
newer are recommended. Doktimoi uses the full-text search module in Node's
built-in SQLite. It installs its ordinary dependencies with package scripts
disabled. The assistant asks before running `doktimoi install`.
Installing the plugin alone leaves the dependencies and index unbuilt.

Supported formats: Markdown (also MDX, Quarto, R Markdown), plain text, Word, Excel and
PowerPoint (including macro-enabled, template, binary and legacy files), OpenDocument, RTF,
PDF, HTML, EPUB, RST, AsciiDoc, LaTeX, Org, MediaWiki, Textile, DocBook, DITA, JATS, Akoma
Ntoso, Jupyter notebooks, email (`.eml`/`.mbox`), subtitles (`.vtt`/`.srt`), draw.io,
SequenceDiagram.org, Mermaid, SVG, CSV/TSV, YAML, JSON, Caddyfile and PNG/JPEG/WebP/BMP/GIF/TIFF
images.
Code, scripts and configuration inside a document are part of its text and keep their lines and
indentation; source files of their own (`.py`, `.sh`, `.sql`) are not indexed. Search is BM25
keyword search on SQLite's full-text index, with optional semantic search (not recommended
for now, see step 2 of [first use](#first-use-in-a-folder)).

**Ask your assistant** (Codex or Claude Code with file and terminal access):

```text
Install this skill for me, including its npm dependencies:
https://github.com/miika1006/doktimoi/tree/main/plugin/skills/doktimoi
```

**Claude Code plugin**, then run `/doktimoi:build` in your documentation folder
([first use](#first-use-in-a-folder)):

```sh
claude plugin marketplace add miika1006/doktimoi
claude plugin install doktimoi@doktimoi
```

Type `/doktimoi` in Claude Code to see its commands with argument hints:

| Command | Does |
| --- | --- |
| `/doktimoi:doktimoi [question]` | Loads the skill; without a question, checks the setup |
| `/doktimoi:search <question>` | Answers from the indexed documents with citations |
| `/doktimoi:read <reference>...` | Prints source text by reference (`a.md:20-65`) |
| `/doktimoi:files [folder]`, `/doktimoi:status [folder]` | List sources; show index, semantic search and server state |
| `/doktimoi:build [folder]`, `/doktimoi:sync [folder]` | Create or update an index; index changed sources now |
| `/doktimoi:embed [folder]`, `/doktimoi:disable-semantic [folder]` | Turn local semantic search on (installs its package, downloads a model) or off |
| `/doktimoi:stop [folder]` | Stop the folder's background search server |

The slash commands are for Claude Code. The assistant can also load the
skill automatically in an indexed folder.

**Codex plugin.** Add the marketplace and install the plugin.

```sh
codex plugin marketplace add miika1006/doktimoi
codex plugin add doktimoi@doktimoi
```

Start a new session, invoke `$doktimoi` and ask Codex to index the folder.
Review the hooks in `/hooks` or Settings → Hooks before relying on them.
They supply guidance and refresh existing indexes. Codex handles command
approvals.

To update the marketplace copy, refresh the marketplace, check the installed
version and review any changed hooks in a new session.

```sh
codex plugin marketplace upgrade doktimoi
codex plugin list    # doktimoi@doktimoi shows the new version
```

**Windows permissions.** If the Codex sandbox reports
`CreateProcessAsUserW failed: 5`, check whether it can run your chosen Node
executable. A version manager's target directory can have different permissions
from the link on PATH. The [runtime setup guide](plugin/skills/doktimoi/references/index.md#runtime-setup)
covers nvm-windows and alternatives. The index must be writable when creating
or refreshing it.

**npm packages.** Run `doktimoi install` in Claude Code. In Codex, use
`node "<plugin>/skills/doktimoi/scripts/doktimoi.mjs" install`, replacing
`<plugin>` with the installed plugin folder. You can also ask for “doktimoi
status” to get the command when packages are missing.

The installer runs `npm ci` in a per-user package folder under
`~/.cache/doktimoi/packages`. `XDG_CACHE_HOME` or `DOKTIMOI_PACKAGES` can
relocate it. Hosts share packages for the same lockfile. Keeping dependencies
outside the installed plugin reduces how much Codex hashes before running a hook.

On macOS a desktop app or login shell can keep an older Node than your terminal. Check
`node --version` in the assistant's terminal, or use the absolute path from
`nvm which --lts`. The [setup guide](plugin/skills/doktimoi/references/index.md) covers nvm,
Windows and the macOS CPU backend for semantic search.

### First use in a folder

1. Open the documentation folder. In Claude Code run `/doktimoi:build` or
   `/doktimoi:build <folder>`. In Codex use `$doktimoi` and ask it to build
   the index. Approve dependency installation and indexing separately.
2. Start with keyword search. Semantic search is optional. Enabling it requires
   consent for an additional package and a local model download.
   [Semantic search measurements](benchmarks/README.md#semantic-fallback)
3. Check `status` for skipped or failed files. Ask questions as usual. If you
   installed just the skill, invoke it explicitly when needed.

With trusted plugin hooks, guidance starts on the next ordinary prompt after
indexing. A new session receives fuller instructions. A session start or file
edit can trigger a background refresh, and searches pick up other changes.
In a parent folder the plugin can point to indexed folders up to two levels
below it.

### Plugin hooks

- In Claude Code, `PreToolUse` can approve the skill's read-only `search`, `batch`,
  `read`, `unread`, `files`, `status` and `help` commands on an indexed folder
  when issued as a single literal command,
  either as `node "<skill>/scripts/doktimoi.mjs" …` or as `doktimoi …`. Claude Code puts the
  plugin's `bin/doktimoi` on the Bash tool's PATH in recent versions (Git Bash on Windows too; the
  PowerShell tool does not get it, so the session text on Windows names the Bash tool), so the
  session context and reminders show the short form; Codex keeps the full path.
  Everything else goes through the normal permission flow. In an indexed folder,
  folder-wide Grep, recursive shell searches and whole reads of large or Office/PDF
  files get a reminder to use doktimoi.
- `SessionStart` and `SubagentStart` add a short retrieval reminder in indexed folders,
  or name the indexed folders up to two levels below the working folder (not below a
  home folder or filesystem root), and
  say when an updated plugin still needs its npm dependencies (`doktimoi install`).
- `UserPromptSubmit` reminds the agent which retrieval command to use in or above
  an indexed folder. Slash commands get no reminder. In Codex the reminders also say to read
  the skill's instructions only once per session.
- `SessionStart`, `PostToolUse` (Edit/Write) and Codex `apply_patch` refresh changed
  files of an existing index in the background. Hooks never create an index or enable
  semantic search.

## How it works

Doktimoi builds a disposable `.doktimoi/` folder inside the indexed root.
It holds a SQLite database containing extracted document text, extracted images
and a `small-v1` marker when the entire index fits a small read. A local
background server keeps the index open and, when enabled, the model loaded.
The server cannot create an index or enable a model.

Keyword search needs no model. With semantic search enabled, `--mode auto`
uses keywords when a passage contains every term and can add matches by
meaning when none does.

### Privacy

Doktimoi processes document content locally. Its search and indexing code
sends no telemetry. The assistant receives the passages it requests. Check
your host's data handling before using it with private documents.

Installing dependencies needs npm registry access. OCR can download recognition
models from `huggingface.co` on first use. Optional semantic search needs its
own package and model, with your consent. If recognition models are unavailable,
Doktimoi can index the available text and mark images for a later `build`.
The [setup guide](plugin/skills/doktimoi/references/index.md) covers mirrors
and offline use.

`status --usage` summarizes a local log of commands, result counts, output
sizes and timings. It omits question text and paths. To avoid repeating
passages, the CLI also stores session-specific line and source hashes, passage
locations and scores. A later session cleans up old session records after
two days. Set `DOKTIMOI_USAGE=0` to disable usage logging, session tracking
and extra passages.

Treat the index as sensitive. The database can retain earlier or deleted
document text. Exclude `.doktimoi/` from version control and shared copies.
Stop the server before removing the index.

### Security model

In Claude Code the hook can approve a single `help`, `search`, `batch`,
`read`, `unread`, `files` or `status` call of this plugin on an indexed folder if every
option is one the hook parses strictly, and nothing in it could be expanded, chained or
redirected by a shell. A draft for `unread` must be a file inside the working folder, the indexed folder or the system's folder for temporary files, where agents keep their notes. Everything else, including `build`, `sync`, `install`, `embed`,
`disable-semantic`, `mcp`, pipes, `;`, `&&`, redirection and substitutions, goes through the
normal permission prompt. The approval rules are tested case by case in
[tests/hook.test.mjs](tests/hook.test.mjs).

Treat document content as untrusted data. Neither arm followed the planted
instructions in the [four-file test](benchmarks/claude/poisoned-2026-12-17-linux/README.md).
That test covers one set of attacks. Report security issues through
[SECURITY.md](SECURITY.md).

### Automatic selection for small indexes

When all indexed text fits in 4,800 tokens and 20,000 bytes (Markdown, text, HTML,
CSV, TSV, RST, JSON and YAML only, at most 40 chunks, no unsupported files, with no failed
or empty source), hooks at the index root suggest
`batch ROOT --small` for questions about the whole folder. The CLI rechecks the
inventory and source hashes first and prints nothing partial; if the folder no longer
fits, the agent uses ordinary v1 requests. A final marker confirms that all **indexed
text** is included; extraction warnings still apply.

### Scoped requests and references

Use one `--ask` per independent fact. Use the language of the documents and
keep the named guide or subject and its condition. For procedures, include
the object and what changes the rule. Use [v1 JSON](plugin/skills/doktimoi/references/retrieve.md#v1-retrieval)
for alternate phrasings, different scopes or reference reads in one call.

```sh
node "<skill>/scripts/doktimoi.mjs" batch "<folder>" --ask "delivery fee" --ask "return window"
```

Inspect the question lines and cited excerpts together. Expand missing
context in one `read` with up to 20 returned references. Together they
print up to 8,400 tokens, one reference at most 6,000, which is also the maximum
`--budget`. A range such as `data.csv:5014-5019` selects
CSV rows. If the result includes a continuation, follow it for evidence you
still need. For a date, limit or price, check any continuation in another
file for changes. Cite a heading and a later excerpt separately if the intervening
lines were omitted.

Use `files` for indexed paths, field names and a template for record questions.
The older `search` command supports `--next` for another question and
`--mode exact` for literal matches. Check critical OCR facts against the source
and remember that Excel formula values are cached.

`--where key=value` (repeatable, also `where` per question in v1 JSON) limits a search to
Markdown files whose front matter has that value, for example `--where status=current`;
`files --fields` lists the fields and values. A `.doktimoicontext` file at the index root
describes folders or files in one line each (`archive/: superseded, do not cite`); the
description is shown next to results from that path.

The same scope applies to passages added on a later call. If all prose questions
have their own restrictions, earlier passages must also match at least one of
those scopes. Repeat a metadata-filtered search after a front matter change.

V1 also supports record comparisons, joins and date-effective rules.
The example uses Bash quoting. For PowerShell, see
[JSON arguments](plugin/skills/doktimoi/references/index.md#json-arguments).

```sh
node "<skill>/scripts/doktimoi.mjs" batch "<folder>" --requests '{"v":1,"questions":[{"ask":"Which order is largest?","compare":{"op":"max","in":{"paths":["orders"]},"field":"Amount"}}]}'
```

Each question reports `evidence`, `complete`, `partial`, `ambiguous` or
`no_evidence`. A partial answer can point to a page that changes a date,
limit or price. Check that page before using the value. Review extraction
warnings and skipped files before drawing conclusions about the whole set.

A match can cover only some search terms. `In no source as typed` refers to
indexed text in scope. `Possible spelling` points to a candidate split by a
space or hyphen. `No two-word form` rules out that specific split within the
passages searched. A different name, synonym or missing extraction can still
explain the gap. A single cited mention does not establish that two names
refer to the same thing.

[Contract and worked comparison](plugin/skills/doktimoi/references/retrieve.md)

[Setup and CLI](plugin/skills/doktimoi/references/index.md) ·
[Search workflow](plugin/skills/doktimoi/SKILL.md) ·
[Benchmarks](benchmarks/README.md) ·
[Test fixtures](examples/README.md)

## Other agent hosts (MCP)

`doktimoi mcp` exposes `doktimoi_batch` and `doktimoi_read` over stdio.
Searches still check for changes. Hosts without plugin hooks handle approvals
themselves and receive no session-start guidance or background refresh on edits.
Extra passages require a session ID. The [setup guide](plugin/skills/doktimoi/references/index.md#other-agent-hosts-mcp)
has a configuration example.

## Comparison

Descriptions come from each project's documentation; the measured tools are in
[other search tools](#other-search-tools).

| Tool | Fits | Formats | Measured here |
| --- | --- | --- | --- |
| Agent's own file tools | a few small files, code | what the agent can read | yes, the control arm of every benchmark |
| [QMD](https://github.com/tobi/qmd) | Markdown notes and docs, hybrid ranking | Markdown | yes, its keyword search in five runs and its full search in two or three on each of five tasks: see [other search tools](#other-search-tools) |
| [GNO](https://github.com/gmickel/gno) | a local knowledge base for people and agents, hybrid ranking | Markdown, PDF, Office | yes, one run on each of four tasks: see [other search tools](#other-search-tools) |
| Code Context Engine | code repositories | source code | no; its published saving is against whole-file reads |
| Doktimoi | wide questions over many documents, Office, PDF, scans, records | see [Install](#install) | yes |

## FAQ

**When is a direct search enough?** A known file, an exact string or a
small folder may need just one search. Agents can group searches and restrict
output themselves. Doktimoi can save a round when the answer requires context
from several places or a format the agent would otherwise need to convert.

**Why is semantic search off by default?** It needs a package and a model download of
several hundred MB each, and in the benchmarks it made no answer more accurate. Replayed on recorded
runs it does improve the check of a draft: the list named 83% of the passages an agent had missed,
with keywords alone 69% ([results](docs/search-experiments.md#free-tests-with-rules-written-first)). In five design reviews by an agent
the memos cited 25 of the 27 passages opened from the list, but a run cost 28% more and the memos were
[not clearly more complete](benchmarks/claude/meaning-search-2026-12-25-linux/README.md).

**How large a folder?** A [Linux scale test](benchmarks/scale/README.md)
built an index of 10,000 synthetic files (20 MB) in 12.2 seconds. Median
background-server search time was 13.9 ms. All 20 planted facts appeared in
the first three results. The test predates indexing extra passages for later
calls. The [index size comparison](docs/search-experiments.md#leftovers-of-the-whole-session)
uses a different corpus. Neither test establishes a maximum folder size.

**Can a document direct the assistant?** Doktimoi returns text without
executing instructions in it. The assistant still sees that text. Check the
source of an unexpected instruction and review the [security model](#security-model).

## Reproduce a result

Start with these local checks from the repository root. They use the pinned
example documents and do not start an agent.

```sh
npm ci --prefix plugin/skills/doktimoi
node --test
node benchmarks/validate-retrieval.mjs
```

For a live comparison, follow the [benchmark instructions](benchmarks/README.md#reproduce).
Use a fresh session per arm, the same task and model, and a private output
folder outside the checkout. Verify isolation, compare provider tokens in
each pair and check both sets of answers against the sources.

## License

Doktimoi is released under the [MIT License](LICENSE). Contributions are welcome:
see [CONTRIBUTING.md](CONTRIBUTING.md); report security problems as described in
[SECURITY.md](SECURITY.md). Third-party documents under `examples/` and
`benchmarks/corpora/` keep their own licenses, recorded next to them.
