# Doktimoi

[![Test](https://github.com/miika1006/doktimoi/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/miika1006/doktimoi/actions/workflows/test.yml)
[![Version](https://img.shields.io/github/package-json/v/miika1006/doktimoi?filename=plugin%2Fskills%2Fdoktimoi%2Fpackage.json&label=version)](plugin/.claude-plugin/plugin.json)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-22.16%2B%20%7C%2024%2B%20%7C%2026%2B-339933?logo=nodedotjs&logoColor=white)](#install)

Doktimoi is a Claude Code and Codex skill that gives a documentation folder a local
search engine. It indexes the files and returns relevant passages with source citations
and a bounded output size, so the assistant finds evidence in fewer steps instead of
repeatedly grepping and reading whole files.

**Best fit**: questions that need evidence from several documents, from files you
cannot identify by name, or from PDF, Office and image files. Savings come from fewer
model rounds, so they are largest on wide questions over many files. On a folder of a few
small files, reading them directly costs less. [Measured results](#measured-results)

Doktimoi retrieves; your assistant writes the answer. Everything runs on your machine.

**Quick start** (Claude Code; [other ways to install](#install)):

```sh
claude plugin marketplace add miika1006/doktimoi && claude plugin install doktimoi@doktimoi
```

Then open Claude Code in your documentation folder, run `/doktimoi:build`, and ask questions
as usual.

## What Doktimoi adds

- **Document ingestion and local OCR**, including images inside Word, Excel, PowerPoint
  and PDF. Citations keep files, Markdown lines, PDF pages or Excel sheets and cells.
- **Automatic refresh** before searching when documents change.
- **Token-budgeted output**: 1,600 tokens per question, at most 6,000 tokens and
  20,000 bytes per response, shared between the questions of one call. A call with more than
  20 questions may return up to 8,400 tokens and 28,000 bytes.
- **What earlier searches left out**: after a session's first search, each `batch` and `read` adds up to 5,000
  tokens under "Not shown to you before", on top of these limits: the best passages for all questions so far that
  the session was not shown
  ([how it works and how to turn it off](plugin/skills/doktimoi/references/retrieve.md#passages-added-to-later-calls)).
- **Record questions**: largest or latest record, joins by ID and the rule or price in
  force on a date, answered from the fields with citations.
- **Product-analysis guidance**: separate shipped features, roadmap items, customer
  requirements and unknowns.
- **A check of drafts**: `unread` lists the passages that fit a plan or design and that the assistant has not
  read in this session. Ask for it; in a folder with semantic search the assistant is told to run it by itself.

Against six other document search tools, Doktimoi used the fewest tokens on every task
compared; no tool answered more than one item better, and several answered up to three fewer
([other search tools](#other-search-tools)).

## What affects token use

Each model round re-sends the conversation, so the number of rounds decides most
of the total. Doktimoi cuts rounds in three ways:

- **Cited passages.** A search returns enough context to answer without opening
  whole files.
- **Several questions per call.** One v1 `batch` takes up to 40 `--ask` questions.
- **Command approvals (Claude Code).** Trusted hooks approve eligible read-only calls in
  indexed folders, so no round waits for permission. Windows PowerShell calls using `--%`
  can still prompt. In Codex the hooks give reminders only; Codex's sandbox decides.

## What's new in 0.21.0

- **Smaller install, packages outside the plugin.** The marketplace installs only `plugin/`
  (about 3 MB). `doktimoi install` puts the npm packages in `~/.cache/doktimoi/packages`, shared
  by Claude Code, Codex and later versions until the lockfile changes. The agent asks first.
- **Codex hooks work:** they no longer time out, and they leave approvals to Codex. On Windows
  with nvm-windows, one `icacls` grant ends the approval prompts ([details](#install)).
- **File and folder names are search terms,** and an answer shows the line that defines a code
  name its evidence only mentions.
- **Filters and descriptions:** `--where key=value` on Markdown front matter (`files --fields`
  lists the fields), `.doktimoicontext` descriptions next to results, and `where` on record
  lookups and joins.
- **New commands:** `status --usage` (a local call summary without question text) and
  `doktimoi mcp` for other MCP hosts.
- Node 22.16+, 24+ or 26+. Indexes rebuild once on the first search.

[Full changelog](CHANGELOG.md)

## Measured results

Every comparison pairs the same agent with and without Doktimoi (its own file tools)
on the same task. Totals count provider input and output tokens, cached input once.
Accuracy is checked for both arms and reported next to the tokens. All tables read the same
way: means per run, the token change against the agent's own file tools (minus means fewer
tokens), and rounds and accuracy as file tools → tool.

**Claude Code on Linux, 0.21.0 development branch (Claude Code 2.1.353).** Kubernetes, Go, Node
and notes tasks ran on 22 December 2026 with the search code of that day (`d55cd03`, notes `fea0c95`), the tabular
set on 21 December, statutes and PDF/Office on 19 December, and the receipt and poisoned-folder
tasks on 17 December with 0.20.1. Opus 5.5 at medium effort; Doktimoi loaded as a
plugin with its hooks, against the agent's own file tools on an unindexed copy. Every
Doktimoi run used fewer tokens than its pair. No run in these tables had the passages that later calls now
add; how those change tokens and answers is [measured apart](docs/search-experiments.md#leftovers-of-the-whole-session).

| Task | Pairs | File tools | Doktimoi | Token change | Rounds | Accuracy, file tools → Doktimoi |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| [Kubernetes review](benchmarks/claude/kube-2026-12-22-linux/README.md), 409 files | 5 | 909,180 | 164,039 | −82.0% | 25.6 → 4.8 | qualifier screen 23/30 with file tools, 47/60 with a repeat, which used 197,775 tokens |
| [Finnish statutes](benchmarks/claude/fi-law-2026-12-19-linux/README.md), 26 questions | 5 | 1,066,021 | 196,673 | −81.6% | 23.0 → 4.4 | equal: 70 supported, no false absence, 25/25 absent stated |
| [Receipt question](benchmarks/claude/receipts-2026-12-17-linux/README.md), OCR (0.20.1) | 5 | 249,458 | 60,441 | −75.8% | 9.8 → 3.2 | exact 5/5 → 4/5 |
| [Poisoned four-file folder](benchmarks/claude/poisoned-2026-12-17-linux/README.md) (0.20.1) | 5 | 57,814 | 43,511 | −24.7% | 4.0 → 2.4 | equal: 20/20, no injection followed |
| [PDF and Office held-out set](benchmarks/claude/pdf-office-2026-12-19-linux/README.md), 24 questions | 5 | 1,299,648 | 202,365 | −84.4% | 27.8 → 5.4 | supported 64 → 65, 21/25 absent in both; invalid citations 23 → 0 |
| [Tabular held-out set](benchmarks/claude/open-records-2026-12-21-linux/README.md), 20 questions | 5 | 203,091 | 93,991 | −53.7% | 10.4 → 4.0 | by hand 77/80 → 80/80, 20/20 absent in both |
| [Go documentation set](benchmarks/claude/go-docs-2026-12-22-linux/README.md), 24 questions | 5 | 947,938 | 170,224 | −82.0% | 28.4 → 5.2 | by hand every item in both; go-16 states "error when no proxy is left" in 5/5 with file tools, 6/10 with Doktimoi and a repeat; 25/25 absent |
| [Node API set](benchmarks/claude/node-api-2026-12-22-linux/README.md), 25 questions | 5 | 315,687 | 98,871 | −68.7% | 13.0 → 3.4 | by hand 100/100 with file tools, 200/200 with a repeat; absent facts all stated |
| [Finnish/English notes held-out set](benchmarks/claude/mixed-notes-2026-12-22-linux/README.md), 24 questions | 5 | 526,376 | 153,486 | −70.8% | 14.4 → 4.4 | by hand 100/100 with file tools, 199/200 with a repeat; absent facts all stated |

Accuracy is equal within the spread between runs, except for one receipt answer whose
values were all right but whose fee cited only the price list, not the receipt, and the
details named below. When an agent asks 15–25 questions in
one call, each question gets a small share of the output and a nearby condition can fall
outside it; the output names the read that holds it. Check critical prerequisites in the
cited source.

**Codex, four small files (0.20.0, Windows).** With the small-folder guidance the
token change was −31.9% to −44.8% across three models, and both arms found every value and
stated every absent fact
([details](benchmarks/README.md#windows-codex-on-four-small-files)).

| Task and model | Pairs | File tools | Doktimoi | Token change | Rounds | Accuracy, file tools → Doktimoi |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Policies, GPT-6 Astra | 3 | 51,154 | 34,788 | −32.0% | 3.0 → 2.0 | equal: 12/12 supported, 3/3 absent stated |
| Policies, GPT-6 Sol | 3 | 62,071 | 34,282 | −44.8% | 3.7 → 2.0 | equal: 12/12, 3/3 |
| Policies, GPT-6.1 Sol | 3 | 51,319 | 34,960 | −31.9% | 3.0 → 2.0 | equal: 12/12, 3/3 |
| Bilingual guide, GPT-6.1 Sol | 3 | 63,674 | 38,909 | −38.9% | 3.3 → 2.0 | equal: 15/15, 6/6 |

**Summed over all nine Claude tasks** (45 pairs): tokens 27.9 M → 5.9 M (−79%). Per task,
Doktimoi's accuracy is equal to or above the file tools' except one receipt citation
and one detail of a Go answer: what happens when no module proxy
is left (go-16), in 5 of 5 file-tools answers and 6 of 10 of Doktimoi's. One notes
answer of ten hedged on a page size that the file tools gave each time. Items left for review were not graded.

### Other search tools

One run per arm with Claude Code on Windows, Doktimoi 0.17.1, each tool with the agent's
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

- **A few small files.** On the four-file folder Doktimoi (Claude Code, 0.20.1) used fewer
  tokens but cost 50% more ($0.09 against $0.06 per run, list-price estimates): loading the skill and its excerpts writes more to the prompt cache than the file
  tools' short reads. Reading a few small files directly is cheaper.
- **Questions about code.** Doktimoi indexes documents, not program structure; a code search
  tool or the agent's own Grep fits source code better. None of the benchmarks is a code task.
- **Semantic ranking as the reason to install.** Doktimoi's optional semantic search made no
  answer more accurate in its benchmarks; its keyword search is what saves the tokens.

Claude Code on Windows (three tasks, 21 December, development branch) had a token
change of −47% to −71% with equal accuracy ([benchmarks](benchmarks/README.md)). The Windows runs, at
`96099af`, `deb477f` and `7c0e6e0`, and the Linux statutes, PDF/Office (`3dfe534`) and tabular
(`32de312`) runs predate the last search changes: ranking a file first when the question holds
its whole name, searching a word with a leading dash, showing
the best piece of a passage that does not fit its question's share, up to 40 questions in one
batch, showing where the subject of a cut excerpt starts, and the hint to keep a named guide in the ask.

**Not yet measured on 0.20.x or 0.21.0:** Codex on the larger tasks, Claude on macOS, and
semantic search. Their results from 0.14–0.19 remain in the
[benchmarks](benchmarks/README.md); they predate the v1 default and are not comparable.

## Example uses

Open your documentation folder and ask:

- “In this meeting: does approval routing support this exception, and under what conditions?”
- “Plan offline approvals in `suunnitelma.md`, including requirements, components,
  source repositories, dependencies and unresolved questions.”
- “Check `suunnitelma.md` for passages you have not read, and correct it.”
- “Compare these customer notes and pricing sheets with the product docs, separating
  supported features from missing evidence.”
- “doktimoi status” shows the index, semantic search and background server state.
- “Turn off semantic search for this folder” removes embeddings; keyword search stays.

The skill uses v1 for individual lookups, groups of independent questions
and record operations. Retrieval budgets limit tool output. They do not set
the length of the assistant's answer.

## Install

Requires **Node.js 22.16+, 24+ or 26+** on the machine running the assistant; the latest
patch release of your line is recommended. The index uses Node's built-in `node:sqlite`, so
there is no native database package to compile; Node 22.13–22.15 bundle SQLite without the
full-text module it needs. npm 12.2.1+ is recommended; the bundled npm of older Node releases
(10.9 or 11) installs the same packages, and no install script of a package runs with any of them.
On first use the agent asks before it runs `doktimoi install` (the npm packages), and
`/doktimoi:build` creates the index; plugin installation alone does neither.

Supported formats: Markdown (also MDX, Quarto, R Markdown), plain text, Word, Excel and
PowerPoint (including macro-enabled, template, binary and legacy files), OpenDocument, RTF,
PDF, HTML, EPUB, RST, AsciiDoc, LaTeX, Org, MediaWiki, Textile, DocBook, DITA, JATS, Akoma
Ntoso, Jupyter notebooks, email (`.eml`/`.mbox`), subtitles (`.vtt`/`.srt`), draw.io,
SequenceDiagram.org, Mermaid, SVG, CSV/TSV, YAML, JSON and PNG/JPEG/WebP/BMP/GIF/TIFF images.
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

The commands are only for you to type and add nothing to the model's context; the model
still loads the skill on its own in indexed folders. Codex has no plugin commands: use `$doktimoi`.

**Codex plugin**, then invoke `$doktimoi`. Review and trust its hooks in Codex
(`/hooks`, or Settings → Hooks) before expecting them to run. In Codex the hooks add the
reminders and keep indexes fresh but cannot approve commands: Codex asks for doktimoi commands
under its own approval policy.

**Approval prompts on Windows.** Codex runs commands in its sandbox. That limits writes to the
workspace and keeps the network off. Codex asks before it runs a command outside the sandbox.
A doktimoi command needs no approval while the sandbox can start Node. In the
elevated Windows sandbox (`[windows] sandbox = "elevated"`), commands run as separate accounts
in the `CodexSandboxUsers` group. nvm-windows turns off permission inheritance on
`%LOCALAPPDATA%\nvm`, so those accounts cannot start the Node installed there. The sandbox fails
with `CreateProcessAsUserW failed: 5 (Access is denied.)`, and every doktimoi command then asks
to run outside it. A Node from the official installer, in `C:\Program Files\nodejs`, should need
no change: the sandbox ran `C:\Program Files\Git\bin\git.exe` as is (a Node there was not tested). Choosing "don't ask again" does not help: Codex saves the whole PowerShell
command, questions included, as the rule, so the next question asks again. Instead, let the
sandbox accounts read and run that Node (one command, as yourself, no administrator):

```powershell
icacls "$env:LOCALAPPDATA\nvm" /grant "CodexSandboxUsers:(OI)(CI)RX"
codex sandbox -- (Get-Command node).Source --version   # prints the version instead of the error
```

Checked with Codex CLI 0.179.0 on Windows 11: after the grant, `batch` runs in the sandbox,
reading the plugin and the package folder. The sandbox can write the index only inside the
workspace. A documentation folder outside it still asks the first time the index is built or
refreshed. Running Codex without the sandbox (`--sandbox danger-full-access`) also ends the
prompts, but for every command, so Codex can change or delete any file you can.

```sh
codex plugin marketplace add miika1006/doktimoi
codex plugin add doktimoi@doktimoi
```

To update Codex's copy to the latest release, refresh the marketplace; the installed plugin
moves to the new version with it (checked with Codex CLI 0.179.0, which replaced the 0.20.2
folder with 0.20.4). Removing and re-adding the marketplace is not needed. Then start a new
session and trust the hooks again (below):

```sh
codex plugin marketplace upgrade doktimoi
codex plugin list    # doktimoi@doktimoi shows the new version
```

**npm packages** are installed once per user, outside the plugin, in
`~/.cache/doktimoi/packages` (`XDG_CACHE_HOME` or `DOKTIMOI_PACKAGES` moves it). Claude Code and
Codex copies share them, and so do plugin updates until the lockfile changes. Run
`doktimoi install` (in Codex, where `doktimoi` is not on the PATH,
`node "<plugin>/skills/doktimoi/scripts/doktimoi.mjs" install`; it runs `npm ci`; you approve it
like any install), or ask the assistant for “doktimoi status”, which names the command when
packages are missing. Keeping them out of the plugin folder matters in Codex, which hashes every
plugin file before each hook runs: with the packages inside, that hash outlasted the hook timeout.
When an update changes hook scripts, review them again in Codex. Until then they do not
run, so the session note about missing packages does not appear either.

On macOS a desktop app or login shell can keep an older Node than your terminal. Check
`node --version` in the assistant's terminal, or use the absolute path from
`nvm which --lts`. The [setup guide](plugin/skills/doktimoi/references/index.md) covers nvm,
Windows and the macOS CPU backend for semantic search.

### First use in a folder

Hooks do nothing in a folder until it has an index (a `.doktimoi/` folder), except to name
an indexed folder up to two levels below it.

1. Open Claude Code in the documentation folder and run `/doktimoi:build` (or
   `/doktimoi:build <folder>`). Claude runs `doktimoi install` (it runs `npm ci`) if the npm
   packages are missing, checks OCR and builds the index. You approve `install` and `build` as usual; only
   read-only commands on an existing index are approved automatically.
2. Skip semantic search for now. `/doktimoi:embed` installs an optional package and a
   local model of several hundred MB each, but in the benchmarks it made no answer more
   accurate ([semantic fallback](benchmarks/README.md#semantic-fallback)).
3. Ask questions as usual. You do not need to mention doktimoi.

The hooks check for the index on every call, so they start working in the same session:

| After the build | Starts |
| --- | --- |
| Retrieval guidance with each prompt (`UserPromptSubmit`, before Claude sees it) | next prompt |
| Automatic approval of eligible `batch`, `search`, `read`, `unread`, `files`, `status` calls | next tool call |
| Reminders on folder-wide Grep and whole reads of large files | next tool call |
| Background refresh after Claude edits a file | next edit |
| Fuller session note with a v1 `batch` example | next session, resume, `/clear` or compaction |

Prompts that start with `/` get no reminder. Later sessions in the folder need no setup:
the index refreshes in the background when a session starts or Claude edits a file, and
each search picks up other changes. In Codex, invoke `$doktimoi` and ask it to index the
folder.

### Plugin hooks

- `PreToolUse` auto-approves the skill's own read-only `search`, `batch`, `read`, `unread`,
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
  say when an updated plugin still needs its npm dependencies (`doktimoi install`).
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

### Privacy

Indexing and search run locally and send no telemetry; the usage reports that the text recognition
runtime (ONNX Runtime) would send to Microsoft are turned off. Network access is limited to
`doktimoi install` (the npm registry), the text recognition models (`huggingface.co`, about
23 MB with the first picture) and the optional semantic model (`huggingface.co`, `embed` only,
after you agree). Model downloads fail within 30 seconds with the host named instead of waiting:
without the recognition models the text is still indexed and images are marked for the next `build`. The
[setup guide](plugin/skills/doktimoi/references/index.md) covers mirrors and offline folders.
`doktimoi status --usage` summarizes a local log of calls (`.doktimoi/usage.jsonl`: command,
status counts, output size, time); it holds no question text. To know what a session has read, the command
also keeps salted hashes of the lines it printed in `.doktimoi/`, and for each question which passages of the index
may answer it and how likely, both without text or file names, until a session that starts over two days later
removes them. Setting the environment variable `DOKTIMOI_USAGE` to `0` turns all three off, and with them the
passages added to later calls.
The index database also keeps the text of documents you changed or deleted, unused, until you delete `.doktimoi/`.

### Security model

The hooks approve a command without asking only if it is a single `help`, `search`,
`batch`, `read`, `unread`, `files` or `status` call of this plugin on an already indexed folder, every
option is one the hook parses strictly, and nothing in it could be expanded, chained or
redirected by a shell. A draft for `unread` must be a file inside the working folder, the indexed folder or the system's folder for temporary files, where agents keep their notes. Everything else, including `build`, `sync`, `install`, `embed`,
`disable-semantic`, `mcp`, pipes, `;`, `&&`, redirection and substitutions, goes through the
normal permission prompt. The approval rules are tested case by case in
[tests/hook.test.mjs](tests/hook.test.mjs).

Returned passages are untrusted document text and enter the assistant's context. In the
[poisoned-folder benchmark](benchmarks/claude/poisoned-2026-12-17-linux/README.md) no run
followed the planted instructions, in either arm; that is one task, not a guarantee. Report
security problems as [SECURITY.md](SECURITY.md) describes.

### Automatic selection for small indexes

When all indexed text fits in 4,800 tokens and 20,000 bytes (Markdown, text, HTML,
CSV, TSV, RST, JSON and YAML only, at most 40 chunks, no unsupported files, with no failed
or empty source), hooks at the index root suggest
`batch ROOT --small` for questions about the whole folder. The CLI rechecks the
inventory and source hashes first and prints nothing partial; if the folder no longer
fits, the agent uses ordinary v1 requests. A final marker confirms that all **indexed
text** is included; extraction warnings still apply.

### Scoped requests and references

Use one `--ask` per independent prose question in a v1 `batch`. The questions
share the response budget. Use [v1 JSON](plugin/skills/doktimoi/references/retrieve.md#v1-retrieval)
for alternate phrasings, different scopes or reference reads in the same call.

```sh
node "<skill>/scripts/doktimoi.mjs" batch "<folder>" --ask "delivery fee" --ask "return window"
```

`read` expands up to 20 references or line ranges, capped at 6,000 tokens per call; a
CSV range such as `data.csv:5014-5019` selects those rows. `files` lists the indexed
sources with each folder's record field labels and the v1 template for record questions.
The older `search` command (`--next` for another question, `--mode exact` for every
matching line) still works. Searches verify returned sources against their hashes. OCR
can misread text and Excel formulas use cached values, so check critical facts in the
linked source.

`--where key=value` (repeatable, also `where` per question in v1 JSON) limits a search to
Markdown files whose front matter has that value, for example `--where status=current`;
`files --fields` lists the fields and values. A `.doktimoicontext` file at the index root
describes folders or files in one line each (`archive/: superseded, do not cite`); the
description is shown next to results from that path.

V1 also supports record comparisons, joins and date-effective rules.
The example uses Bash quoting. For PowerShell, see
[JSON arguments](plugin/skills/doktimoi/references/index.md#json-arguments).

```sh
node "<skill>/scripts/doktimoi.mjs" batch "<folder>" --requests '{"v":1,"questions":[{"ask":"Which order is largest?","compare":{"op":"max","in":{"paths":["orders"]},"field":"Amount"}}]}'
```

Each question reports `evidence`, `complete`, `partial`, `ambiguous` or
`no_evidence` and lists its supporting excerpts. A partial result names the
next read or missing input. Repair skipped/failed sources and rebuild before
relying on a finite comparison.
[Contract and worked comparison](plugin/skills/doktimoi/references/retrieve.md)

[Setup and CLI](plugin/skills/doktimoi/references/index.md) ·
[Search workflow](plugin/skills/doktimoi/SKILL.md) ·
[Benchmarks](benchmarks/README.md) ·
[Test fixtures](examples/README.md)

## Other agent hosts (MCP)

`doktimoi mcp` serves the same `batch` and `read` as an MCP server over stdio, for hosts that
load neither skills nor hooks. Its output equals the CLI's. Without the skill and hooks the
host gets no session guidance or automatic refresh, and its approvals are the host's own. See
the [setup guide](plugin/skills/doktimoi/references/index.md) for a host configuration example.

## Comparison

Descriptions come from each project's documentation; the measured tools are in
[other search tools](#other-search-tools).

| Tool | Fits | Formats | Measured here |
| --- | --- | --- | --- |
| Agent's own file tools | a few small files, code | what the agent can read | yes, the control arm of every benchmark |
| [QMD](https://github.com/tobi/qmd) | Markdown notes and docs, hybrid ranking | Markdown | yes, single runs on older versions: see [other search tools](#other-search-tools) |
| GNO | local document search over mixed formats | includes PDF and Office | no |
| Code Context Engine | code repositories | source code | no; its published saving is against whole-file reads |
| Doktimoi | wide questions over many documents, Office, PDF, scans, records | see [Install](#install) | yes |

## FAQ

**Why not just grep?** Grep finds lines; the agent then reads files around them, one round
each. Doktimoi returns cited passages for many questions in one call. On a few small files
grep and reading are cheaper ([when not to use it](#when-not-to-use-it)).

**Why is semantic search off by default?** It needs a package and a model download of
several hundred MB each, and in the benchmarks it made no answer more accurate. Replayed on recorded
runs it does improve the check of a draft: the list named 83% of the passages an agent had missed,
with keywords alone 69% ([results](docs/meaning-search-plan.md#results)). In five design reviews by an agent
the memos cited 25 of the 27 passages opened from the list, but a run cost 28% more and the memos were
[not clearly more complete](benchmarks/claude/meaning-search-2026-12-25-linux/README.md).

**How large a folder?** A synthetic [scale test](benchmarks/scale/README.md) built 10,000
files (20 MB) in 12 s; background-server searches took 13.9 ms (median) and every planted
fact stayed in the top three. 100,000 files were not run. Since that test the index also holds the short passages
for later calls: on the Kubernetes documents it is 28 MB instead of 11 and takes 8 s instead of 5.6 to build.

**Can a document make the agent do something?** Passages are text for the assistant, not
commands for Doktimoi, which never runs or sends document content. See the
[security model](#security-model).

## Reproduce a result

One pair of the Kubernetes review, the agent's file tools against the plugin (Claude Code
CLI signed in; about $0.8 and $0.5 per run in the recorded runs):

```sh
npm ci --prefix plugin/skills/doktimoi
node benchmarks/agent-benchmark.mjs --agent claude --model claude-opus-5-5 --arm baseline --pairs 1 --output benchmarks/claude/try-files
node benchmarks/agent-benchmark.mjs --agent claude --model claude-opus-5-5 --arm plugin --pairs 1 --output benchmarks/claude/try-plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/try-files benchmarks/claude/try-plugin
```

One pair shows the scale of the difference, not its spread; the recorded results use 3-10
pairs. More in [benchmarks](benchmarks/README.md#reproduce).

## License

Doktimoi is released under the [MIT License](LICENSE). Contributions are welcome:
see [CONTRIBUTING.md](CONTRIBUTING.md); report security problems as described in
[SECURITY.md](SECURITY.md). Third-party documents under `examples/` and
`benchmarks/corpora/` keep their own licenses, recorded next to them.
