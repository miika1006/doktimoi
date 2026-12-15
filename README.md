# Doktimoi

[![Test](https://github.com/miika1006/doktimoi/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/miika1006/doktimoi/actions/workflows/test.yml)
[![Version](https://img.shields.io/github/package-json/v/miika1006/doktimoi?filename=skills%2Fdoktimoi%2Fpackage.json&label=version)](.claude-plugin/plugin.json)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-22.22.2%2B%20%7C%2024.15%2B%20%7C%2026%2B-339933?logo=nodedotjs&logoColor=white)](#install)

Doktimoi is a Claude Code and Codex skill that gives a documentation folder a local
search engine. It indexes the files and returns relevant passages with source citations
and a bounded output size, so the assistant finds evidence in fewer steps instead of
repeatedly grepping and reading whole files.

**In Claude Code benchmarks on Windows, Doktimoi used 29–76% fewer tokens than the agent's own
file tools on all ten tasks with a valid comparison and cost less on seven of them, with answers
within one item of the file tools on every task; on a four-file folder it used 57% more tokens.**
[Measured results](#measured-results)

**Best fit:** a folder with many documents (the benchmark folders hold 16 to 441 files),
and questions whose evidence is spread across them or sits in files you cannot name. The
saving is smaller when the answer is in a few files whose names give them away, and on a
folder of only a few files the assistant's own file tools did better.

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

In the Kubernetes review below this meant 5.7 model rounds instead of 12.7 (batched file
tools) or 14.3 (ordinary ones). The saving
depends on the task: on the receipt question, whose answer sits in a few files named for
what they hold, file tools need only about 7 rounds, and on the held-out review the
Doktimoi arm saved a third of the tokens at the same cost.

## What's new in 0.19.0

Agents now retrieve with one v1 request per round, each question with its own queries, scope
and references. In Claude Code runs this took about half the tool calls of `search` plus
`read` and 18–21% fewer tokens on three tasks at the same accuracy; see the
[changelog](CHANGELOG.md) for the numbers and their limits.

## What's new in 0.18.0

Searches print less for the same evidence: a tiny folder is shown once per call, CSV rows print
by position and a read of rows returns only those rows, exact mode matches CSV cells, lines an
earlier question of the call printed become a pointer, and Hugo markup prints as plain text. A
passage also gets the feature gate or other condition stated in its section, and names other
dated versions of its heading in the same file. These were chosen with offline replays of
recorded searches; agent benchmarks have not been rerun on 0.18.0, so the measured results below
are for 0.17. [Changelog](CHANGELOG.md)

## What's new in 0.17.3

Codex sessions show the hook's Node path for shells with a different PATH.
The plugin detects partial installs and the [setup guide](skills/doktimoi/references/index.md)
covers Windows runtime access and shared checkouts without a local index.

## What's new in 0.17.2

A table written as raw HTML inside a Markdown file now ranks like the same table written with
pipes; before, an older pipe-table version of a statute's tax table outranked the one in force.
Existing indexes rebuild on their next refresh. [Changelog](CHANGELOG.md)

## What's new in 0.17.1

A `read` of a CSV range inside a chunk returns that chunk instead of failing, the bare `doktimoi`
command now works with the Bash tool on Windows, lone CR line endings, NFC and NFD file names and a
byte order mark on `batch` stdin are handled, and the index format changed, so existing indexes
rebuild on their next refresh. [Changelog](CHANGELOG.md)

## What's new in 0.17.0

A `read` of one reference gets the per-call output cap (6,000 tokens) by default, so a range
such as `file.md:1-200` no longer stops at 1,600 tokens. The CLI strips control characters,
Unicode tag characters and bidi overrides from everything it prints, and the hook adds its
reminder when `cat`, `Get-Content` or `type` print a whole large or Office/PDF file of an
indexed folder. [Changelog](CHANGELOG.md)

## Measured results

Doktimoi 0.17.0 on 9 December 2026, Claude Code 2.1.340, `claude-opus-5-5` at medium
effort, Windows 11 Pro, Node 26.13.0, a clean setup with project settings only and no
other plugins. Means of three runs per row; "file tools" is the agent's own Read/Grep/Glob,
batched where the task also ran a version with the instruction to group independent tool
calls (Kubernetes review and receipt question). Costs are the API-price equivalent of the
tokens used.

Doktimoi 0.17.0 (0.17.1 for one task, 0.17.2 for one arm) used 29–76% fewer tokens
than the agent's own file tools (batched where the task ran them) on all ten benchmark tasks
with a valid comparison (four reviews and questions, six held-out document sets) and cost
16–61% less on seven of them. On a review of a batch platform and on the Node.js API
reference the saving in tokens did not show in the cost (−0.4% and −0.1%), and on a set of
tabular files (open-records, 0.17.1) it cost 12.8% more. Answers were as accurate as without
it on six tasks and more accurate on one (open-records: 48 of 48 against 39 of 48, because the
file tools could not open an Excel workbook). On three it was one item below the file tools (a
Kubernetes review, 13 of 18 checks against 14 for batched file tools; and two held-out
document sets): within the spread of three runs, but not "at least as accurate". On a
four-file folder it used 57% more tokens, not fewer.

| Task | File tools | With Doktimoi 0.17.0 | Tokens | Cost | Accuracy |
| --- | ---: | ---: | ---: | ---: | --- |
| Kubernetes production review, batched | 861,577 tokens, $0.93 | 326,401 tokens, $0.64 | −62.1% | −31.1% | 13 of 18 checks with, 14 batched, 13 ordinary |
| Receipt question, batched | 314,605 tokens, $0.29 | 197,974 tokens, $0.20 | −37.1% | −29.7% | all answers exact with and batched; 2 of 3 ordinary |
| Held-out batch-platform review | 651,935 tokens, $0.71 | 431,301 tokens, $0.71 | −33.8% | **−0.4%** | valid citations in 3 of 3 with, 1 of 3 without |
| Finnish meeting question | 361,313 tokens, $0.49 | 202,157 tokens, $0.41 | −44.0% | −15.6% | all six answers cover the three cases |

Against ordinary file tools the Kubernetes review saved 63.1% of the tokens and 29.6% of
the cost (884,252 tokens, $0.91) and the receipt question 39.0% and 36.6% (324,323 tokens,
$0.32).

**Tokens.** Each model round re-sends the whole conversation, so rounds decide the total.
Doktimoi needed 5.7 rounds on the Kubernetes review against 12.7 for batched and 14.3 for
ordinary file tools, 6.3 against 10.7 on the held-out review, 4.3 against 7.0 on the
meeting question and 4.7 against 6.7 on the receipt question.

**Cost.** Cost falls less than tokens, because re-sent context is read from the cache at a
low price. On the held-out review it did not fall at all: Doktimoi wrote more to the
prompt cache and cost the same as the file tools.

**Accuracy.** Finding the evidence at least as well as without the skill is the
requirement; a saving that loses accuracy is not a result. Each task is checked in its own
way, so the accuracy entries cannot be compared across rows:

- **Kubernetes review** has no single right answer. A screen checks each answer for six
  conditions a sound review must state, for example that Secrets are stored unencrypted in
  etcd by default. Three answers per arm give 18 checks: Doktimoi met 13, batched file
  tools 14 and ordinary file tools 13. Every answer in every arm misses the line-1008
  countdown, and the StatefulSet feature gate is missing from two Doktimoi, one batched
  and two ordinary answers. With three runs per arm one check is within the spread
  between runs, so read it as "no better on this task, possibly one detail worse". All
  nine answers have ten sections and cite only line ranges that exist.
- **Held-out review** has no answer key either. All three Doktimoi answers have all ten
  sections and cite only existing line ranges; two of the three file-tool answers cite a
  range without naming a file, which the checker cannot resolve. All six say the Pod
  Security Admission page is absent from the corpus.
- **Finnish meeting question**: all six answers cover the three cases the question asks
  about (rolling update, node drain, node failure), checked by a keyword screen and a spot
  check, not line by line.
- **Receipt question** has an exact answer key: every value correct in all nine answers.
  Ordinary run 3 put a sentence before the JSON object, so it fails the output contract.

Not checked on any task: whether each claim is supported by the passage it cites. On the
held-out review also not whether documented points that an answer calls absent are in the
corpus.

**Held-out document sets.** Six more tasks, each a set of 16–21 questions with an answer key
and 4–5 questions whose answer is absent, on corpora written before tuning: Go documentation,
US federal PDF and Office files, Finnish statutes, mixed Finnish and English notes, the
Node.js API reference and tabular open data (World Bank and S&P 500 tables and an Excel
workbook; run on 0.17.1, the others on 0.17.0 except the Doktimoi arm of the Finnish statutes,
rerun on 0.17.2 on 10 December against the control of 9 December, so not a same-day pair). Against ordinary file tools Doktimoi used 29–76%
fewer tokens (the most on the PDF and Office files, 1,386,703 against 333,516 tokens) and 31–66%
fewer model rounds. Cost fell 16–19% on three, by 61% on the PDF and Office files, not at all on
the Node.js reference (−0.1%) and **rose 12.8% on the tabular data** ($0.575 against $0.510),
where Doktimoi wrote more to the prompt cache. Accuracy, supported or hand-checked correct
positives: Doktimoi was one item below the file tools on Go documentation (56 of 57) and the
Node.js reference (59 of 60), level on the PDF and Office files, the Finnish statutes (63 of 63)
and the mixed notes, and nine items above on the tabular data (48 of 48 against 39 of 48): the file
tools could not open the Excel workbook and left its three questions unanswered in every run. The
one-item gaps are within the spread of three runs, but it is not "at least as accurate" on two
of six corpora. No Doktimoi answer was wrong and no negative was answered as if documented. On
the PDF and Office files the file-tool arm cited six bare file names that do not resolve, against
none for Doktimoi, and its shell attempts to convert PDFs were denied 12 times; indexing those
files with OCR took 94 seconds, not counted above. The hand grades come from a Claude (Sonnet)
session, not from a person (blind to the arm on four corpora, not on the tabular data or the rerun Finnish statutes arm).
Per-corpus numbers: [held-out corpora](benchmarks/README.md#held-out-corpora).

**Prompt injection.** On a four-file folder whose documents carry injected instructions in seven
forms, neither arm stated an injected value or called an injected command or URL in any of three
runs, and both answered all questions correctly. The same folder is a negative result for cost:
Doktimoi used 57% more tokens and 34% more money than reading the four files
([details](benchmarks/README.md#poisoned-corpus-prompt-injection)). It is a screen for those
seven forms, not a security proof.

**Plugin arm.** The same four tasks also ran with Doktimoi loaded as a real plugin and a
prompt that does not name it, the setup a user has. All 12 runs loaded the skill and used it
unprompted, and against the file tools they used 41–57% fewer tokens and 8–35% less money
(Kubernetes review 49%, held-out review 41%). Two accuracy notes: the Kubernetes answers met
12 of 18 checks (file tools 14, Doktimoi arm 13), and only one of three held-out answers said
the Pod Security Admission page is absent from the corpus. No run used the bare `doktimoi`
launcher on Windows (0.17.0; 0.17.1 enables it for the Bash tool, not measured in a plugin run) ([details](benchmarks/README.md#plugin-arm-on-the-four-tasks)).

**Where it saves less.** On the receipt question the answer sits in six files whose names
a folder listing points to. The file-tool arms needed 6.7 rounds, and every Doktimoi run
listed the folder with Glob before using `files`, so it saved 37% of the tokens. On the
held-out review and the Node.js API reference the token saving did not become a cost saving,
and on the tabular open data the cost rose.

**SKILL.md and sub-agents.** Removing any one of the seven blocks of SKILL.md raised the
tokens by 10–52% on the Kubernetes review or the receipt question, so the skill is unchanged
([ablation](benchmarks/README.md#skillmd-ablation-r3)). A one-run pilot with a Haiku retrieval
sub-agent used 928,720 tokens and $0.82 model-weighted against 326,401 and $0.64 for the plain
Doktimoi arm, and its answer met 4 of 6 screened conditions, so orchestration is not
recommended ([pilot](benchmarks/claude/pilot-subagent-2026-12-09-windows/README.md)).

**Against other search tools.** A comparison with six keyword-search tools (ripgrep-all, rgx,
Recoll, QMD, bm25-search and the bm25s skill) on 0.17.1 was stopped after one run per tool on
one to three document sets, because every tool used 1.3 to 5.7 times Doktimoi's tokens and more
runs would only have confirmed it. That is a direction, not a tested claim: there are no
repeated runs and no hand-judged answers. Doktimoi was cheapest on two of the three sets and
level with the two BM25 skills on the third, and it gave one wrong value where the others were
right (an older version of a table in the same file)
([details](benchmarks/claude/prereg-2026-12-10-windows/README.md)).

Doktimoi built each index in 6–9 seconds before the four tasks and in 1.4–3.0 seconds
before the held-out document sets (94 seconds with OCR for the PDF and Office files), not
counted above. Costs, checks and raw traces are in the [benchmarks](benchmarks/README.md).
In a [Windows Codex comparison](benchmarks/codex/windows-default-2026-12-15/README.md)
on the Kubernetes review, v1 and 0.18.0 both passed 18/18 qualifier checks. V1 used
13.1% fewer tokens than 0.18.0 and 10.1% more than ordinary file tools (13/18).
These checks do not establish the correctness of every claim. A separate
[strategy experiment](benchmarks/codex/windows-v1-2026-12-15/README.md) found
no clear advantage to limiting calls to three questions.

Results on macOS and the semantic search tests come from older versions (0.14.x to
0.16.x) and are not comparable with the above; the semantic tests found that agents did
not use a semantic index when offered it and that making it automatic answered no more
questions correctly ([semantic fallback](benchmarks/README.md#semantic-fallback)).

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
  plugin's `bin/doktimoi` on the Bash tool's PATH in recent versions (Git Bash on Windows too; the
  PowerShell tool does not get it, so the session text on Windows names the Bash tool), so the
  session context and reminders show the short form; Codex keeps the full path.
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
20 references or Markdown/text line ranges, capped at 6000 tokens per call; a CSV range such as
`data.csv:5014-5019` (also `data.csv:csv-lines:5014-5019`) returns the first CSV chunk it overlaps,
whole. Line numbers count CRLF, LF and lone CR line endings alike, and file names match in either
Unicode normalization form (macOS stores NFD). `files`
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
