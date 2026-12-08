# Doktimoi

[![Test](https://github.com/miika1006/doktimoi/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/miika1006/doktimoi/actions/workflows/test.yml)
[![Version](https://img.shields.io/github/package-json/v/miika1006/doktimoi?filename=skills%2Fdoktimoi%2Fpackage.json&label=version)](.claude-plugin/plugin.json)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-22.22.2%2B%20%7C%2024.15%2B%20%7C%2026%2B-339933?logo=nodedotjs&logoColor=white)](#install)

Doktimoi is a Claude Code and Codex skill that gives a documentation folder a local
search engine. It indexes the files and returns relevant passages with source citations
and a bounded output size, so the assistant finds evidence in fewer steps instead of
repeatedly grepping and reading whole files.

**With Claude Code, Doktimoi 0.16.0 used 43–69% fewer tokens and cost 12–28% less than
the agent's own file tools on three of four benchmark tasks.** On a records question whose
answer sits in a few files that a folder listing finds by name it used 8% fewer tokens but
cost 17% more. Answers were as accurate as without it on three tasks. On the fourth, a
Kubernetes review, one of three Doktimoi answers left out one detail that its search had
found, so it met 14 of 18 checks against 15 of 18 without it.
[Measured results](#measured-results)

**Best fit:** a folder with many documents, and questions whose evidence is spread across
them or sits in files you cannot name. When the answer is in a few files whose names give
them away, or the folder holds only a few files, the assistant's own file tools do about
as well.

Supports Markdown (also MDX, Quarto, R Markdown), plain text, Word, Excel and PowerPoint
(including macro-enabled, template, binary and legacy files), OpenDocument, RTF, PDF, HTML,
EPUB, RST, AsciiDoc, LaTeX, Org, MediaWiki, Textile, DocBook, DITA, JATS, Akoma Ntoso,
Jupyter notebooks, email (`.eml`/`.mbox`), subtitles (`.vtt`/`.srt`), draw.io, Mermaid, SVG,
CSV/TSV, YAML, JSON and PNG/JPEG/WebP/BMP/GIF/TIFF images. Search runs locally: BM25 keyword search on SQLite's
full-text index through Node's built-in `node:sqlite`, and optional semantic search
(not recommended for now, see step 2 of [first use](#first-use-in-a-folder)).
Doktimoi retrieves; your assistant writes the answer.

## What Doktimoi adds

- **Document ingestion and local OCR**, including images inside Word, Excel, PowerPoint
  and PDF. Citations keep files, Markdown lines, PDF pages or Excel sheets and cells.
- **Automatic refresh** before searching when documents change.
- **Token-budgeted output**: selected passages (1600 tokens by default), several
  questions per call, exact-phrase listing in place of `grep -rn`.
- **Product-analysis guidance**: separate shipped features, roadmap items, customer
  requirements and unknowns.

For Markdown-only collections, a Markdown search tool such as
[QMD](https://github.com/tobi/qmd) with its own skill may be enough.

## Where the token saving comes from

An agent re-sends the whole conversation on every model round, so most tokens are
repeated context. Doktimoi saves by needing fewer rounds and by adding less to each:

- **Passages, not file names.** A search returns the relevant paragraphs with their
  source lines, so the agent does not follow a Grep hit with a file read.
- **Several questions per call.** One `search` call answers up to 20 questions
  (`--query … --next --query …`), and the skill tells the agent to send independent calls
  in the same round.
- **Bounded output.** A call returns at most 6000 tokens and 20 KB, shared between its
  questions; a passage that does not fit is cut to an excerpt around the match.
- **No repeated text.** Adjacent hits of one file merge into one result, and a `read`
  call fetches only the missing line ranges of up to 20 references at once.
- **Citations come with the passage.** Every result starts with its file and line range,
  checked against the source file when it is returned, so the agent cites it without
  reopening the source. A citation describes the file at that moment; it is not stored
  or updated if the file changes later.
- **No permission stalls.** The hook approves the read-only commands, so the agent does
  not fall back to Grep and whole-file reads.

In the Kubernetes review below this meant 7 model rounds instead of 24. The saving depends
on the task: on the receipt question, whose answer sits in a few files named for what they
hold, file tools need only about 8 rounds too, and Doktimoi saved 8% of tokens at a higher
cost.

## What's new in 0.16.0

**QMD is dropped.** Doktimoi now keeps its own index in one SQLite database through Node's
built-in `node:sqlite` instead of building on [QMD](https://github.com/tobi/qmd). QMD made
the 735 MB local embedding runtime and the native `better-sqlite3` module part of every
install, and Doktimoi already did its own ranking and wrote to QMD's internal tables, which
broke easily. The core install is now about 170 MB instead of 1.1 GB; semantic search is a
separate package installed only with your consent. An index from an earlier version is
rebuilt on the next search.

Also new: no text copies of your documents in `.doktimoi/`, stemming for Finnish, Estonian,
Swedish, German, French and Spanish, passages focused on the query, a search command in the
session-start hint, and a skill of 936 tokens instead of 1,626.

## Measured results

Doktimoi 0.16.0 on 7 December 2026, Claude Code 2.1.332, `claude-opus-5-5` at medium
effort, macOS 26.6.2 (Apple silicon), a clean setup with project settings only and no
other plugins. Means of three runs per row; "without" uses the agent's own file tools, and
"batched" means both arms were told to group independent tool calls. The receipt row leaves
out one Doktimoi run that failed the audit.

| Task | Without Doktimoi | With Doktimoi 0.16.0 | Tokens | Cost | Accuracy |
| --- | ---: | ---: | ---: | ---: | --- |
| Kubernetes production review, batched | 751,428 tokens, $0.72 | 429,161 tokens, $0.64 | −42.9% | −12.0% | 14 of 18 checks with, 15 of 18 without |
| Held-out batch-platform review | 1,159,883 tokens, $0.80 | 360,671 tokens, $0.57 | −68.9% | −28.3% | all six answers complete, valid citations |
| Finnish meeting question | 335,060 tokens, $0.39 | 175,253 tokens, $0.31 | −47.7% | −19.5% | all six answers cover the three cases |
| Receipt question, batched | 323,597 tokens, $0.25 | 299,013 tokens, $0.29 | −7.6% | **+17.2%** | all answers exact in both arms |

**Tokens.** Each model round re-sends the whole conversation, so rounds decide the total.
On the Kubernetes review Doktimoi needed 7.3 rounds, batched file tools 13.3 and ordinary
file tools 23.7 (−65.5% tokens against ordinary); on the held-out review 6.3 against 21.3.

**Cost.** Cost falls less than tokens, because re-sent context is read from the cache at a
low price.

**Accuracy.** Finding the evidence at least as well as without the skill is the
requirement; a saving that loses accuracy is not a result. Each task is checked in its own
way, so the accuracy entries cannot be compared across rows:

- **Kubernetes review** has no single right answer. A screen checks each answer for six
  conditions a sound review must state, for example that Secrets are stored unencrypted in
  etcd by default. Three answers per arm give 18 checks. Doktimoi met 14, batched and
  ordinary file tools 15 each. The gap is one detail in one answer: Doktimoi's second run
  left out the StatefulSet feature gate, although its search had returned that passage.
  One ordinary file-tool run left out the same gate, and almost every run in every arm
  missed one line-level citation. With three runs per arm, one check is within the spread
  between runs (on Windows, 0.16.0 met 13 of 18, as did batched file tools), so read it as "no
  better on this task, possibly one detail worse", not as weaker search.
- **Held-out review** has no answer key either. All six answers have all ten
  sections and cite only line ranges that exist.
- **Finnish meeting question**: all six answers cover the three cases the question asks
  about (rolling update, node drain, node failure).
- **Receipt question** has an exact answer key: every value correct in all answers of both
  arms.

Not checked on any task: whether each claim is supported by the passage it cites.

**Where it saves less.** The receipt question has an exact answer in a 441-file archive,
but in six files whose names a folder listing points to (three receipt images, a circular,
a tariff and a ledger). The file-tool arms answered it in about 8 rounds, and every
Doktimoi run first listed the folder with `find` before using `files`, so the saving was
small and the cost higher.

On Windows, 0.16.0 used 361,115 tokens on the Kubernetes review, 62.1% fewer than batched
file tools. With a semantic index offered, no run used it: lexical search found a full match
for every query, and the skill turns to semantic search only when it does not. On a
Finnish/English corpus agents ignored the suggestion to use it; made automatic, it ran
six to eight times per run but answered no more questions correctly than keyword search
([semantic fallback](benchmarks/README.md#semantic-fallback)). Not yet
measured on 0.16.0: the other tasks on Windows and forced semantic search; Codex is no longer measured. Costs, checks, raw traces,
the plugin arm and earlier versions' results are in the [benchmarks](benchmarks/README.md).

## Example uses

Open your documentation folder and ask:

- “In this meeting: does approval routing support this exception, and under what conditions?”
- “Plan offline approvals in `suunnitelma.md`, including requirements, components,
  source repositories, dependencies and unresolved questions.”
- “Compare these customer notes and pricing sheets with the product docs, separating
  supported features from missing evidence.”
- “doktimoi status” shows the index, semantic search and background server state.
- “Turn off semantic search for this folder” removes embeddings; keyword search stays.

The skill selects retrieval depth from the task: one targeted lookup for a single
question, several questions per call for independent ones, a v1 request for record
questions, and requirement/constraint discovery
for feature planning. No mode switch is required. Retrieval budgets limit tool
output; they do not shorten the requested plan or remove its details.

## Install

Requires **Node.js 24.15+ (or 22.22.2+) and npm 12.2.1+** on the machine running the
assistant. On first use the skill installs its npm dependencies and builds the index;
plugin installation alone does not install them.

**Ask your assistant** (Codex or Claude Code with file and terminal access):

```text
Install this skill for me, including its npm dependencies:
https://github.com/miika1006/doktimoi/tree/main/skills/doktimoi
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

The commands are only for you to type and add nothing to the model's context; the model
still loads the skill on its own in indexed folders. Codex has no plugin commands: use `$doktimoi`.

**Codex plugin**, then invoke `$doktimoi`. Review and trust its hooks in Codex
(`/hooks`, or Settings → Hooks) before expecting them to run:

```sh
codex plugin marketplace add miika1006/doktimoi
codex plugin add doktimoi@doktimoi
```

On macOS a desktop app or login shell can keep an older Node than your terminal. Check
`node --version` in the assistant's terminal, or use the absolute path from
`nvm which --lts`. The [setup guide](skills/doktimoi/references/index.md) covers nvm,
Windows and the macOS CPU backend for semantic search.

### First use in a folder

Hooks do nothing in a folder until it has an index (a `.doktimoi/` folder), except to name
an indexed folder up to two levels below it.

1. Open Claude Code in the documentation folder and run `/doktimoi:build` (or
   `/doktimoi:build <folder>`). Claude installs the npm dependencies if they are missing,
   checks OCR and builds the index. You approve `npm ci` and `build` as usual; only
   read-only commands on an existing index are approved automatically.
2. Skip semantic search for now. `/doktimoi:embed` installs an optional package (several
   hundred MB) and downloads a local model of a few hundred MB, but in the benchmarks it
   has not made answers more accurate: agents found every answer with keyword search,
   including English questions about Finnish-only pages, and running the semantic fallback
   automatically did not help either ([semantic fallback](benchmarks/README.md#semantic-fallback)).
   It is not recommended until a way is found to make it useful.
3. Ask questions as usual. You do not need to mention doktimoi.

The hooks check for the index on every call, so they start working in the same session:

| After the build | Starts |
| --- | --- |
| One-line reminder with each prompt (`UserPromptSubmit`, before Claude sees it) | next prompt |
| Automatic approval of `search`, `read`, `files`, `status` | next tool call |
| Reminders on folder-wide Grep and whole reads of large files | next tool call |
| Background refresh after Claude edits a file | next edit |
| Fuller session note, with a first `search` command | next session, resume, `/clear` or compaction |

Prompts that start with `/` get no reminder. Later sessions in the folder need no setup:
the index refreshes in the background when a session starts or Claude edits a file, and
each search picks up other changes. In Codex, invoke `$doktimoi` and ask it to index the
folder.

### Plugin hooks

- `PreToolUse` auto-approves the skill's own read-only `search`, `batch`, `read`,
  `files`, `status` and `help` commands, run as a single command on an already indexed folder,
  either as `node "<skill>/scripts/doktimoi.mjs" …` or as `doktimoi …`. Claude Code puts the
  plugin's `bin/doktimoi` on the Bash tool's PATH in recent versions, so on Linux and macOS the session
  context and reminders show the short form; Codex and Windows keep the full path.
  Everything else goes through the normal permission flow. In an indexed folder,
  folder-wide Grep, recursive shell searches and whole reads of large or Office/PDF
  files get a reminder to use doktimoi.
- `SessionStart` and `SubagentStart` add a short retrieval reminder in indexed folders,
  or name the indexed folders up to two levels below the working folder (not below a
  home folder or filesystem root), and
  say when an updated plugin still needs its npm dependencies (`npm ci`).
- `UserPromptSubmit` adds one line to each prompt in or above an indexed folder, naming
  it and asking the model to use doktimoi before Grep or file reads (about 40 tokens a
  prompt; slash commands get none).
- `SessionStart`, `PostToolUse` (Edit/Write) and Codex `apply_patch` refresh changed
  files of an existing index in the background. Hooks never create an index or enable
  semantic search.

## How it works

The index is a disposable, machine-local `.doktimoi/` folder; source documents are never
rewritten or uploaded. It is one SQLite database, plus extracted images, and keeps no
text copies of your documents for Grep or file listings to find. Keyword search needs no
AI model. Optional semantic search runs a local embedding model only after you agree to
install its package and download the model. With it enabled, `--mode auto`
answers by keywords while a passage holds every search term and adds matches by meaning
only when none does. A hidden per-folder server keeps
the index open (and the model loaded, when enabled) and answers searches in parallel; it never
creates an index or enables a model.

`search` returns cited passages; `--next` starts another question in the same call
(`--query a --query "a alt" --next --query b`), and `--mode exact` lists every matching line. `read` expands up to
20 references or Markdown/text line ranges, capped at 6000 tokens per call. `files`
lists the indexed sources, folding large folders to a count, with each folder's record
field labels and, under them, the v1 request template for record questions. Searches
verify returned sources against their hashes. OCR can misread text, and Excel formulas
use cached values, so check critical facts in the linked source.

The only network access is OCR recognition data (`cdn.jsdelivr.net`, first OCR) and the
optional semantic model (`huggingface.co`, `embed` only). Each fails within 30 seconds
with the host named instead of waiting: without OCR data the text is still indexed and
images are marked for the next `build`. The
[setup guide](skills/doktimoi/references/index.md) covers mirrors and offline folders.

An optional v1 request answers record comparisons, joins and date-effective rules (it
also takes strict scopes and prose questions). For example:

```sh
node "<skill>/scripts/doktimoi.mjs" batch "<folder>" --requests '{"v":1,"questions":[{"ask":"Which order is largest?","compare":{"op":"max","in":{"paths":["orders"]},"field":"Amount"}}]}'
```

Each question reports `evidence`, `complete`, `partial`, `ambiguous` or
`no_evidence` and lists its supporting excerpts. A partial result names the
next read or missing input. Repair skipped/failed sources and rebuild before
relying on a finite comparison. Existing skill routing remains available.
The receipt question above measures v1 on one task.
[Contract and worked comparison](skills/doktimoi/references/retrieve.md)

[Setup and CLI](skills/doktimoi/references/index.md) ·
[Search workflow](skills/doktimoi/SKILL.md) ·
[Benchmarks](benchmarks/README.md) ·
[Test fixtures](examples/README.md)

## License

Doktimoi is released under the [MIT License](LICENSE). Contributions are welcome:
see [CONTRIBUTING.md](CONTRIBUTING.md); report security problems as described in
[SECURITY.md](SECURITY.md). Third-party documents under `examples/` and
`benchmarks/corpora/` keep their own licenses, recorded next to them.
