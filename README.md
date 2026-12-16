# Doktimoi

[![Test](https://github.com/miika1006/doktimoi/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/miika1006/doktimoi/actions/workflows/test.yml)
[![Version](https://img.shields.io/github/package-json/v/miika1006/doktimoi?filename=skills%2Fdoktimoi%2Fpackage.json&label=version)](.claude-plugin/plugin.json)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-22.22.2%2B%20%7C%2024.15%2B%20%7C%2026%2B-339933?logo=nodedotjs&logoColor=white)](#install)

Doktimoi is a Claude Code and Codex skill that gives a documentation folder a local
search engine. It indexes the files and returns relevant passages with source citations
and a bounded output size, so the assistant finds evidence in fewer steps instead of
repeatedly grepping and reading whole files.

**Best fit** — questions that need evidence from several documents or from files
you cannot identify by name. File count alone does not predict token savings.
On the 409-file Kubernetes review, changing how agents cite passages did not
consistently reduce tokens. Windows Claude used 8.1% and 0.6% more tokens
with v1 in two of three pairs. We withdrew the stricter citation instruction.
The restored guidance has not met the per-pair release criterion.
On a [four-file policy task](benchmarks/codex/small-index-2026-12-16-windows/README.md),
Windows Codex with the small-index session guidance used 31.9–44.8% fewer
tokens across three models. Both approaches found all four values in every
run. The runner supplied the hook output directly. [Measured results](#measured-results)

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
- **Token-budgeted output** with a shared v1 default of 1,600 tokens per question
  up to 6,000 tokens and 20,000 bytes per response. When precise prose searches
  compete for space, Doktimoi can select shorter excerpts. A heading marked
  `[Lines 3,9]` refers to lines in the file named directly above it. This saves
  space for a second citation when the same text appears under another heading.
- **Product-analysis guidance**: separate shipped features, roadmap items, customer
  requirements and unknowns.

For Markdown-only collections, a Markdown search tool such as
[QMD](https://github.com/tobi/qmd) with its own skill may be enough.

## What affects token use

Each model round can repeat earlier context. Smaller tool responses can save
tokens, but extra rounds can outweigh those savings.

- **Cited passages.** A search can return enough context to answer a question
  without opening the whole file.
- **Several questions per call.** Start with one v1 `batch` of up to 20 questions.
  Follow up on missing facts in parallel. JSON allows each question to specify
  its own queries, scope and references.
- **Shared output.** V1 can share an excerpt across questions. The agent can
  request missing ranges with `refs` when an excerpt omits a condition.
- **Command approvals.** Trusted hooks can approve eligible read-only calls in
  indexed folders. Windows PowerShell calls using `--%` can still prompt.

In the Kubernetes review with Doktimoi 0.17.0, Claude Code used
5.7 model rounds instead of 12.7 (batched file
tools) or 14.3 (ordinary ones). The saving
depends on the task: on the receipt question, whose answer sits in a few files named for
what they hold, file tools need only about 7 rounds, and on the held-out review the
Doktimoi arm saved a third of the tokens at the same cost.

## What's new in 0.20.0

- At an eligible index root, plugin hooks suggest one `batch ROOT --small`
  call for whole-folder questions. It returns the complete indexed text
  with citations or directs the agent to ordinary v1 requests.
- Each `--ask` in a v1 batch searches for a separate fact. The same command
  works in PowerShell and POSIX shells without embedding JSON.
- The CLI explains how to replace an invalid v1 result limit with a shared
  output budget.
- With a shared explicit budget, v1 can select close prose matches first
  and then fill the remaining space with context. When two questions find
  the same text under different headings, v1 can cite both locations.
- A single v1 search can use spare space for more matching paragraphs or
  complete rows from narrow CSV and TSV files. Links to unambiguous Markdown
  heading IDs such as `{#limits}` can supply supporting evidence.

[Full changelog](CHANGELOG.md)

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
The [Windows Kubernetes trial](benchmarks/README.md#windows-kubernetes-citation-trial)
reports all three pairs per model, including failures and citation checks.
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

The skill uses v1 for individual lookups, groups of independent questions
and record operations. Retrieval budgets limit tool output. They do not set
the length of the assistant's answer.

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
| Retrieval guidance with each prompt (`UserPromptSubmit`, before Claude sees it) | next prompt |
| Automatic approval of eligible `batch`, `search`, `read`, `files`, `status` calls | next tool call |
| Reminders on folder-wide Grep and whole reads of large files | next tool call |
| Background refresh after Claude edits a file | next edit |
| Fuller session note with a v1 `batch` example | next session, resume, `/clear` or compaction |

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
- `UserPromptSubmit` reminds the agent which retrieval command to use in or above
  an indexed folder. Slash commands get no reminder.
- `SessionStart`, `PostToolUse` (Edit/Write) and Codex `apply_patch` refresh changed
  files of an existing index in the background. Hooks never create an index or enable
  semantic search.

## How it works

The index is a disposable, machine-local `.doktimoi/` folder. Doktimoi does not
rewrite or upload source files. Returned text becomes part of the assistant's
context. The index includes a SQLite database, extracted images and an empty
`small-v1` file when a whole-index read fits. It keeps no
text copies of your documents for Grep or file listings to find. Keyword search needs no
AI model. Optional semantic search runs a local embedding model only after you agree to
install its package and download the model. With it enabled, `--mode auto`
answers by keywords while a passage holds every search term and adds matches by meaning
only when none does. A hidden per-folder server keeps
the index open (and the model loaded, when enabled) and answers searches in parallel; it never
creates an index or enables a model.

### Automatic selection for small indexes

When hooks are active at the index root, they suggest `batch ROOT --small`
for questions about the entire folder if all eligible indexed text fits.
The CLI checks the current inventory, source hashes and index revision before
confirming coverage. It prints no partial document text if the folder no
longer fits. The agent then uses ordinary v1 requests.

The limit is 4,800 rendered tokens and 20,000 UTF-8 bytes including citations
and warnings. The initial screen permits up to 40 chunks and 20,000 source
bytes across Markdown, plain text, HTML, CSV, TSV, RST, JSON and YAML files.
Unsupported, failed or empty sources prevent selection. The final marker
confirms coverage of **indexed text**. Extraction warnings still apply.

Use ordinary v1 requests for a subfolder or any narrower scope. A whole-index
read sends all indexed passages to the assistant. The command accepts no
additional arguments. Existing indexes get the hint on refresh.

### Scoped requests and references

Use one `--ask` per independent prose question in a v1 `batch`. The questions
share the response budget. Use [v1 JSON](skills/doktimoi/references/retrieve.md#v1-retrieval)
for alternate phrasings, different scopes or reference reads in the same call.

```sh
node "<skill>/scripts/doktimoi.mjs" batch "<folder>" --ask "delivery fee" --ask "return window"
```

The standalone `search` command returns cited passages. `--next` starts another question in the same call
(`--query a --query "a alt" --next --query b`), and `--mode exact` lists every matching line. `read` expands up to
20 references or Markdown/text line ranges, capped at 6000 tokens per call; a CSV range such as
`data.csv:5014-5019` (also `data.csv:csv-lines:5014-5019`) selects the requested rows
across chunks, subject to the output budget. Line numbers count CRLF, LF and lone CR line endings alike, and file names match in either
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

V1 also supports record comparisons, joins and date-effective rules.
The example uses Bash quoting. For PowerShell, see
[JSON arguments](skills/doktimoi/references/index.md#json-arguments).

```sh
node "<skill>/scripts/doktimoi.mjs" batch "<folder>" --requests '{"v":1,"questions":[{"ask":"Which order is largest?","compare":{"op":"max","in":{"paths":["orders"]},"field":"Amount"}}]}'
```

Each question reports `evidence`, `complete`, `partial`, `ambiguous` or
`no_evidence` and lists its supporting excerpts. A partial result names the
next read or missing input. Repair skipped/failed sources and rebuild before
relying on a finite comparison.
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
