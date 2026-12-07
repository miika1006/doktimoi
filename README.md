# Doktimoi

Doktimoi is a Claude Code and Codex skill that gives a documentation folder a local
search engine. It indexes the files and returns relevant passages with source citations
and a bounded output size, so the assistant finds evidence in fewer steps instead of
repeatedly grepping and reading whole files.

**With Claude Code, Doktimoi 0.15.7 used 53.6% fewer tokens and cost 34% less in an
everyday setup, and 52–64% fewer tokens than batched file tools on a records question
and a documentation review, with answers at least as accurate as without it.**
The saving was 15–34% on other tasks. On macOS, 0.16.0 saved 43–69% on three tasks but
only 8% on the records question, at a higher cost; Codex, last measured on older versions, saved less
and used more tokens on two Finnish archive tasks.
[Measured results](#measured-results)

Supports Markdown (also MDX, Quarto, R Markdown), plain text, Word, Excel and PowerPoint
(including macro-enabled, template, binary and legacy files), OpenDocument, RTF, PDF, HTML,
EPUB, RST, AsciiDoc, LaTeX, Org, MediaWiki, Textile, DocBook, DITA, JATS, Akoma Ntoso,
Jupyter notebooks, email (`.eml`/`.mbox`), subtitles (`.vtt`/`.srt`), draw.io, Mermaid, SVG,
CSV/TSV, YAML, JSON and PNG/JPEG/WebP/BMP/GIF/TIFF images. Search runs locally: BM25 keyword search on SQLite's
full-text index through Node's built-in `node:sqlite`, and optional semantic search.
Since 0.16.0 the index is Doktimoi's own; earlier versions were built on [QMD](https://github.com/tobi/qmd).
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

In the review below this meant 6 model rounds instead of 23. The saving depends on the
task: on a Finnish archive question whose answer sits in a few small files, Codex used more tokens
with Doktimoi than with batched file tools.

## What changed in 0.16.0

**QMD is dropped.** Doktimoi now keeps its index in one SQLite database through Node's
built-in `node:sqlite`, instead of building on [QMD](https://github.com/tobi/qmd). Why:

- **Install size.** QMD made the local embedding runtime (`node-llama-cpp`, 735 MB) a
  required dependency, so every install was about 1.1 GB even when semantic search was
  never used. The core install is now about 170 MB. Semantic search has its own package,
  installed only when you agree to it, together with the model.
- **No native modules for keyword search.** QMD needs `better-sqlite3`, whose prebuilt
  binary must match the operating system and Node version. Failed installs cost tokens too,
  in sessions spent debugging setup. `node:sqlite` ships with Node.
- **Doktimoi had outgrown it.** It already did its own ranking, fallback search and result
  fusion, and wrote to QMD's tables through internal functions, which broke easily. It
  used none of QMD's tree-sitter grammars or MCP server.

The new store first reproduced QMD's schema and ranking, checked against recorded outputs,
and was changed only after that. An index from an earlier version is rebuilt from the
sources on the next search.

**Other changes**, aimed at fewer model rounds and smaller tool output:

- **No text copies on disk.** The index stores document text compressed inside the
  database, so Grep and file listings no longer find duplicates of your documents in
  `.doktimoi/`.
- **Search in the first round.** The session-start hint and the skill show the search
  command itself, so the agent searches in the same turn it loads the skill.
- **Query-focused passages.** One selection step serves `search`, `batch` and v1: the best
  chunks are shown whole first, then other matching parts, within the same token budget.
- **"Not documented" signals.** Search says when no indexed source contains a term.
- **Inflected languages.** Doktimoi's own stemming for Finnish, Estonian, Swedish, German,
  French and Spanish finds inflected forms. English results are unchanged.
- **A shorter skill.** One taught multi-question syntax (`--query … --next`), and
  SKILL.md down from 1,626 to 936 tokens; an ablation removed the blocks agents did not need.
- **Better `files` output.** Record field labels come from tables only, and each source
  shows its language.
- **Leaner output**, also from PDF and Office files (3–4.5% fewer tokens at the same
  coverage); HTML comments are left out of passages.

The measured effect is mixed: on macOS, 0.16.0 used 43–69% fewer tokens than file tools on
three tasks but saved only 8% on the records question at 17% higher cost, and met one screened
condition fewer than the controls on the Kubernetes review (see below). Against 0.15.15 as a
plugin it used 5–17% fewer tokens on three tasks and 10% more on the held-out review
([plugin arm](benchmarks/README.md#claude-code-plugin-arm-macos)).

## Measured results

### Claude Code on Windows

Doktimoi 0.15.7 on 30 November 2026, `claude-opus-5-5` at medium effort, Windows 11,
antivirus scanning off. Means of three runs per row; "without" uses the agent's own file
tools, and "batched" means the agent was told to group independent tool calls.

| Task | Without Doktimoi | With Doktimoi 0.15.7 | Tokens | Cost | Accuracy |
| --- | ---: | ---: | ---: | ---: | --- |
| Receipt question, everyday setup with many plugins | 502,855 tokens, $0.53 | 233,334 tokens, $0.35 | −53.6% | −34.2% | 3/3 exact with, 2/3 without |
| Same question, clean benchmark, batched file tools | 379,516 tokens, $0.31 | 180,513 tokens, $0.23 | −52.4% | −27.4% | 3/3 exact with, 2/3 without |
| Kubernetes production review, batched file tools | 953,057 tokens, $0.89 | 342,817 tokens, $0.57 | −64.0% | −35.9% | 14/18 with, 13/18 without |
| Held-out batch-platform review, unbatched | 695,069 tokens, $0.73 | 588,337 tokens, $0.65 | −15.4% | −10.9% | valid citations in all six |
| Finnish meeting question, unbatched | 290,713 tokens, $0.36 | 193,349 tokens, $0.30 | −33.5% | −18.4% | all six cover the three cases |

**Tokens.** Each model round re-sends the whole conversation, so rounds decide the
total. On the Kubernetes review Doktimoi needed 6 rounds, batched file tools 14.7 and
ordinary file tools 23.3 (−75.7% tokens against ordinary). On the receipt question it
answered from one v1 request built from the field labels `files` lists.

**Cost.** Cost falls less than tokens, because re-sent context is read from the cache at
a low price.

**Accuracy.** Finding the evidence at least as well as without the skill is the
requirement; a saving that loses accuracy is not a result. Both receipt misses without
Doktimoi had correct values but prose outside the required JSON. On the Kubernetes
review "screened qualifications" counts six decision-relevant conditions in each of
three answers; every answer has ten sections and existing citation ranges, and the memos
were not reviewed claim by claim.

**Where it saves less.** The held-out review saved 15.4%: its control now needs half the
tokens it did on 16 November, and one Doktimoi run took 13 rounds. With a semantic index
the Kubernetes review used 454,440 tokens (−52.3%) and met 12/18 conditions, so keyword
search is the better default for English technical documentation.

The everyday setup is the maintainer's own Claude Code with many plugins and a global
batching rule; the prompt did not mention Doktimoi, and the session-start hint led every
run to load the skill. The Kubernetes file-tool controls ran a week earlier on Claude
Code 2.1.326, which by a same-day rerun of 0.14.8 used about 10% fewer tokens than
2.1.332. Costs, checks, raw traces and limits are in the
[Claude Code results](benchmarks/README.md#claude-code-windows).

### Claude Code on macOS

Doktimoi 0.16.0 on 7 December 2026, Claude Code 2.1.332, `claude-opus-5-5` at medium
effort, macOS 26.6.2, the same clean setup. Means of three runs per row; the receipt row
leaves out one Doktimoi run that failed the audit.

| Task | Without Doktimoi | With Doktimoi 0.16.0 | Tokens | Cost | Accuracy |
| --- | ---: | ---: | ---: | ---: | --- |
| Kubernetes production review, batched file tools | 751,428 tokens, $0.72 | 429,161 tokens, $0.64 | −42.9% | −12.0% | 14/18 with, 15/18 without |
| Receipt question, batched file tools | 323,597 tokens, $0.25 | 299,013 tokens, $0.29 | −7.6% | +17.2% | 3/3 exact both |
| Held-out batch-platform review, unbatched | 1,159,883 tokens, $0.80 | 360,671 tokens, $0.57 | −68.9% | −28.3% | valid citations in all six |
| Finnish meeting question, unbatched | 335,060 tokens, $0.39 | 175,253 tokens, $0.31 | −47.7% | −19.5% | all six cover the three cases |

Two results are negative: on the Kubernetes review Doktimoi met one screened condition
fewer than the file-tool controls, and on the receipt question it saved little and cost more,
because the controls needed only about 8 rounds and every Doktimoi run first listed the
folder with `find`. Details in the [macOS results](benchmarks/README.md#claude-code-macos).

### Codex on macOS

Not rerun on 0.15.7, which needs the Mac. On 22 November 2026, Codex (`gpt-6.1-sol`,
Apple M1) with Doktimoi 0.14.4–0.14.7, before v1 requests and `files`, saved 13.1% and
5.3% against batched file tools on the two Kubernetes reviews but used 25.3% more on a
Finnish archive decision and 43.6% more on the receipt comparison.
[Codex results and version evidence](benchmarks/codex/mac-2026-11-22/README.md#doktimoi-versions)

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
2. Optionally run `/doktimoi:embed` for semantic search. It installs an optional package
   (several hundred MB) and downloads a local model of a few hundred MB; running the
   command is your consent. Keyword search works without it.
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
only when none does; in [passage tests](benchmarks/claude/retrieval-0157-2026-11-30-windows/README.md)
it matched keyword search on English queries (20/20) and found 5 of 8 bilingual passages
against 4 for keywords and 2 for always-on hybrid fusion. A hidden per-folder server keeps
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

Version 0.15.0 adds an optional v1 request for record comparisons, joins and
date-effective rules (it also takes strict scopes and prose questions). For example:

```sh
node "<skill>/scripts/doktimoi.mjs" batch "<folder>" --requests '{"v":1,"questions":[{"ask":"Which order is largest?","compare":{"op":"max","in":{"paths":["orders"]},"field":"Amount"}}]}'
```

Each question reports `evidence`, `complete`, `partial`, `ambiguous` or
`no_evidence` and lists its supporting excerpts. A partial result names the
next read or missing input. Repair skipped/failed sources and rebuild before
relying on a finite comparison. Existing skill routing remains available.
The receipt comparison above measures v1 on one task.
[Contract and worked comparison](skills/doktimoi/references/retrieve.md)

[Setup and CLI](skills/doktimoi/references/index.md) ·
[Search workflow](skills/doktimoi/SKILL.md) ·
[Benchmarks](benchmarks/README.md) ·
[Test fixtures](examples/README.md)
