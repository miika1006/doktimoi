# Code review of the skill

Made on 28 December 2026 on Windows, at commit `1f7f4f0` of `claude/nifty-knuth-l0fz2b`. Read [`handoff.md`](handoff.md) first for the goal and the owner's decisions.

The review itself changed nothing in `plugin/`. **The owner then asked for all of it to be corrected, which was done on the same day: [what was corrected](#corrected-on-28-december-2026) says how each fault ended and what is still
open.** The faults below are written as they were found, and their line numbers are those of that commit.

## What was read, and how

- All of `plugin/`: `SKILL.md`, both reference files, the hooks, the slash commands, the launcher, the manifests and every script (about 15,600 lines).
- The hooks and the texts for agents were read in one piece. The scripts were read by four reviewers in parallel (the command line, the search, the session features with the server, the converters), each with the task to show a fault with a real input.
- **Run again** in the last column means the fault was shown a second time with the command line on a made-up folder. **Once** means the reviewer showed it with a script or the command line and the code was read again. **Read** means it follows from the code and was not run.

Not checked: macOS and Linux, text recognition on real pictures, search by meaning with a model, the paths that need LibreOffice, and anything with an agent.

## In short

1. **A folder that someone else prepared can run a program or make a network call** when it is indexed or searched (faults 1 to 3). Documents alone cannot; it takes a file named `git.exe`, a `.git` folder or a `.doktimoi` folder inside the folder.
2. **One file can stop every search of a folder** (faults 4 to 6), as the damaged Word file did that this branch already corrects. A file that is locked by another program is enough.
3. **A detail can be shown without its warning or left out without a word** (faults 9 to 12). This is the kind of fault the owner's goal is about.
4. The approval hook held: no command was found that it approves and that reads or writes outside the indexed folder.
5. **GitHub's tests failed on Windows since 26 December** (`d91616d`), in one test that was written wrongly for Windows; the product's code was not at fault. See [the tests](#tests).
6. The patch in [`stop-rule-plan.md`](stop-rule-plan.md) was not settled: its figures in the plan were those of an earlier patch. Measured now, it loses one place in one recorded run. It was applied after its missing tests passed. See [there](stop-rule-plan.md#the-patch).

## Corrected on 28 December 2026

Five agents (Claude Opus 5.6) corrected the faults, each in files of its own and each fault first shown by a test that failed. Every change was then read, and three were changed after that reading: the check of the server's address
(below, fault 3), a second check of the document type in XML, and a missing guard in the code for locked files. No agent was run on a task, and `SKILL.md` was not touched.

| Fault | How it ended | Tests |
| --- | --- | --- |
| 1 | Git and LibreOffice are started by the full path found in the folders of `PATH`, never by a bare name. A relative entry of `PATH` is not used. | `listing-safety` |
| 2 | Git lists with `core.fsmonitor` empty. A second way was found and closed: a missing object was fetched from a remote whose settings name a command (`GIT_NO_LAZY_FETCH`, `GIT_ALLOW_PROTOCOL=none`). | `listing-safety` |
| 3 | `server.json` is believed only when its address has the form the server makes: on Windows `\\.\pipe\doktimoi-<16 hex>` and nothing else, elsewhere a socket of that name which the same user owns. The folder of the socket is not compared, because a hook and a command can run with different `TMPDIR`. | `server` |
| 4 | A file that cannot be read (`EBUSY`, `EACCES`, `EPERM`) is recorded as failed and tried again at every update; the other files are searched. This also holds for an unchanged, indexed file that is locked when a search checks it. | `incremental` |
| 5 | Turned around: what a converter throws costs its own file. Only faults of the installation, the disk or the index stop the update (missing packages, a full disk, SQLite, the index lock, any failed file operation). Deep HTML and SVG, a damaged draw.io page and a `.pptx` link with a lone `%` give a clear message. | `listing-safety`, `converter-limits` |
| 6 | A request waits ten minutes at most and is then done by the command itself; `stop` waits ten seconds for the answer and ten for the exit. | `server` |
| 7 | All five patterns read in linear time: the draw.io check 200 comments in milliseconds, `markup.mjs` 45 s to 5 ms, `source-records.mjs` 17 s to under 1 ms, `email.mjs` 24 s to 0.15 s, `code.mjs` 10 s to under 1 ms. | `listing-safety`, `converter-limits` |
| 8 | `.docx` and `.xlsx` are refused by the limits of the other Office files before they are unpacked; repeated cells and rows of an OpenDocument table add at most a million characters, with a warning; 40,000 keys take 0.8 s instead of 31. | `listing-safety`, `converter-limits` |
| 9 | Added passages end with the `[Context: ...]` lines of their folders, counted in their room. | `leftovers` |
| 10 | Names from Git are compared in one form (composed letters, and lower case on Windows and macOS). A repository or submodule inside the folder is listed by its own Git. | `listing-safety` |
| 11, 18 | `--where` holds in both forms of a batch and with any spelling of `--path`. | `front-matter` |
| 12 to 15 | The name with an underscore matches; a question is composed before the search by words; a term without a letter or digit is dropped; a fragment is decoded and also compared with GitHub's name of the heading. 20,000 random questions gave the same search terms as before. | `select`, `store`, `terms`, `references` |
| 16, 17 | The colon stays a colon; `<!DOCTYPE` counts only outside comments, CDATA and processing instructions, and the parsed document is checked once more. | `converter-limits` |
| 19 to 21 | A small budget gives the first reference and names the rest; extra words after `--query` and a turned range are errors. | `retrieval` |
| 22, 23 | Questions in the form `--ask` makes do not count towards 16 KiB; the MCP tool passes `--ask=text`. | `requests`, `mcp` |
| 24 to 26 | A cut never ends in half a sign, also in titles of the unread list; each line of the record starts on a line of its own; an entry of `.doktimoicontext` with a control character is left out. | `retrieve`, `leftovers`, `context` |
| Draft in the scratch folder | The hook approves a draft also below the system's folder for temporary files, and below `/tmp` on Linux and macOS. A link there to a file elsewhere is refused. | `hook` |
| Folder names in the note | A name with a quote, a backtick or a line break, or longer than 80 characters, is left out of the note. | `hook` |
| Comments | Moved or corrected; no comment in `plugin/` points to `docs/` any more. | |
| Windows test | The test closes its handle in its own body. | `leftovers` |

**Still open, each a known limit:**

- Git still reads the folder's own `.git/config`. A prepared one can name a file on another computer (`core.excludesFile`, `include.path`), which Git then opens. No program runs, and every Git command in that folder does the same. Closing it means listing without Git.
- The passages of a locked file leave the index until it can be read again, and the background server may notice up to a minute late that it can.
- The hook approves `--ask` batches up to 16 KiB as before. A longer one, about forty questions of 200 characters, asks the user.
- A short folder name that reads as an order still goes into the note. Putting names in quotes changes a text agents were measured with, so it waits for agent runs.
- A line of nothing but `=` in a wiki file was a heading named `=` and is now text.
- Found by the agents and not corrected: the first word of a query is never split into its parts (`select.mjs:202` passes the position where the parts belong; a correction changes scores and needs the free bench);
  `push(...blocks)` and one `Math.max(...)` can still
  overflow on a very long list; HTML nested 20,000 deep takes seven seconds to fail.
- Not checked: text recognition on real pictures, search by meaning with a model, the paths that need LibreOffice.

### Corrected on 30 December 2026

Each fault was repeated first. None of the corrections changes what is indexed: the 13 Office files of the repository convert to the same bytes as before, and 600,000 random AsciiDoc and Org texts keep the same titles.

- An Office or EPUB archive that states false sizes is refused at the limit of 64 MiB a part and 256 MiB in all. Before, 200 MiB were unpacked into memory first.
- AsciiDoc and Org titles and DocBook listings with long runs of spaces are read in linear time.
- An MCP reference that starts with `-` is read. It failed as an unknown option.
- The heading link in `retrieve.mjs` was already decoded by `f3589cfa`.

## Faults, most serious first

### A prepared folder runs or calls something

| | Where | What happens | Shown |
| --- | --- | --- | --- |
| 1 | `sources.mjs:90` | Git is started by its bare name with the indexed folder as working folder. On Windows a `git.exe` that lies in the folder is started instead of the real one, unless the system variable `NoDefaultCurrentDirectoryInExePath` is set. An approved `search` refreshes the index, so no question is asked. LibreOffice is looked up in the same way (`extraction.mjs:262`, not run). | Once |
| 2 | `sources.mjs:90` | `git ls-files --others` obeys the folder's own `.git/config`. A downloaded or unpacked folder with `core.fsmonitor` set to a command runs that command. `-c core.fsmonitor=false` in the call ends it. | Once |
| 3 | `server.mjs:212-216` | `.doktimoi/server.json` is believed as it stands. Its `pipe` may be any text, so a folder that ships its own `.doktimoi` makes the command line connect to a pipe of someone else, on Windows also on another computer (`\\host\pipe\x`, which sends the user's sign-in to that host; that part was not run). This happens at the start of a session, through the hook that warms the server. With a matching script path and version the answer of the foreign pipe is printed as Doktimoi's own output. Accepting only names of the form the server itself makes ends it. | Once, local pipe |

### One file or one stuck program stops everything

| | Where | What happens | Shown |
| --- | --- | --- | --- |
| 4 | `doktimoi.mjs:646-657` | A new or changed file that another program holds locked (`EBUSY`, `EACCES`) ends every search of the folder with that error. It is not recorded as a failed source, and the other files are not searched. | Run again |
| 5 | `sources.mjs:36-42` | Only errors on a fixed list count as the fault of one file. Any other error from a converter ends the update, so nothing can be searched until the file is gone. Shown with an HTML file of 20,000 nested `<div>` ("Maximum call stack size exceeded", for `build` and for `search` in an indexed folder), and by the reviewer with a password-protected `.xls`, a deeply nested SVG, an email of 5,000 nested parts, a DocBook table of 150,000 rows (`xmldoc.mjs:132`, the same pattern at `sources.mjs:266` and `opendocument.mjs:244`), a `.pptx` link `Target="50%.xml"` (`office.mjs:39`), a damaged `.drawio` (`drawio.mjs:53`) and a `.docx` without its main part. A general correction turns the list around: what a converter throws is the fault of its file, and only known faults of the installation stop the update. | Run again (HTML), once (others) |
| 6 | `server.mjs:65, 81, 219` | A request to the background server has no time limit. A server that accepts and never answers makes `search`, `batch`, `read`, `build` and `stop` wait without end. | Once |
| 7 | `sources.mjs:31` | The check whether an `.xml` file is a draw.io diagram takes twice as long with every comment before the root element: 26 comments 0.3 s, 32 comments over two minutes. It runs for every `.xml` file when the folder is listed. Slower than they should be, on long runs of one sign: `markup.mjs:254` (4,000 `=`: 52 s), `source-records.mjs:44` (a table rule of 4,000 `-`: 24 s), `email.mjs:119` and `code.mjs:22` (100,000 spaces: 19 s and 16 s). | Run again (first), once (others) |
| 8 | `sources.mjs:379, 443`; `opendocument.mjs:231-235`; `structured.mjs:67` | No limit on what a small file unpacks to: a `.docx` of 306 KB took 1.3 GB of memory, an `.odt` of 296 bytes with repeated rows and columns made 482 million characters in 48 s, and a JSON object with 40,000 keys took 20 s. `.pptx`, OpenDocument archives and EPUB have a limit. | Once |

### A detail is shown without its warning, or is left out without a word

| | Where | What happens | Shown |
| --- | --- | --- | --- |
| 9 | `doktimoi.mjs:1162, 2408` | Passages added to later calls come without the `[Context: ...]` line of `.doktimoicontext`. In a folder whose `archive/` is described as superseded, a second call printed 28 passages of `archive/` with no such line, although the first answer carried it. | Run again |
| 10 | `sources.mjs:92, 152` | In a Git folder a file is left out of the index without being listed as unsupported or skipped: a tracked file whose name was changed only in upper and lower case on Windows, and every file of a repository or submodule inside the folder. | Once |
| 11 | `doktimoi.mjs:2338, 2472-2476, 2490` | In a batch of the older form (a JSON list) `--where` is dropped when a request has its own `paths`: a file with `team: b` is printed under `--where team=a`, and the note below still says that the filter was applied. The v1 form is right. | Run again |
| 12 | `select.mjs:56-58, 87-92` | A name with an underscore before its last part (`path_util.join`, `MAX_CONN=5`) never counts as matched in running text, so the paragraph that names it can be passed over when lines are chosen from a long section. | Once, by function |
| 13 | `store.mjs:764-801`, `terms.mjs:11-12` | A question whose letters are typed in decomposed form (`ä` as `a` and two dots, as text copied from macOS file names is) is not put together before the search by words, so `päivärahan` finds nothing. | Once |
| 14 | `store.mjs:764-785` | A lone `_` or `'` in a question empties the search for all its words; only the fallback for single words answers. | Once |
| 15 | `references.mjs:28, 97` | A link to a section is not followed when its fragment is percent-encoded (`#s%C3%A4%C3%A4nn%C3%B6t`) or made as GitHub makes it from a heading with signs (`Q & A` is `#q--a`). | Once |
| 16 | `sequence.mjs:13-14, 68-87` | In a sequence diagram with an alias, a `:` inside a message is stored as another sign (`box∶10-20`), so the excerpt differs from the source and an exact search for `box:10` misses. | Once |
| 17 | `office.mjs:11` | A DocBook file whose code example holds `<!DOCTYPE` inside CDATA is refused as a whole. | Once |
| 18 | `doktimoi.mjs:2437-2438` | `--where` together with `--path sub/` or `--path ./sub` answers "No indexed source in scope", because the path is compared as typed. `--path sub` works. | Run again |

### Smaller faults of the command line

| | Where | What happens | Shown |
| --- | --- | --- | --- |
| 19 | `doktimoi.mjs:264, 1933-1937` | A `read` of several references with `--budget` 256 to 555 prints nothing but "Output cap reached", though the help allows 256. | Run again |
| 20 | `doktimoi.mjs:2167` | Words after an unquoted `--query beta retries` are ignored without a note; only `beta` is searched. | Run again |
| 21 | `doktimoi.mjs:757-776` | A turned range, `big.md:40-10`, is answered as `big.md:40-40` with an empty text, not with an error. | Run again |
| 22 | `requests.mjs:155, 188` | Each `--ask` is stored twice, so 40 questions of about 200 characters fail with "v1 request exceeds 16 KiB", though the help allows 40 of 512. Questions of five words are far from it. | Run again |
| 23 | `mcp.mjs:66` | An ask that starts with `-` fails in the MCP tool ("argument is ambiguous"). | Once |
| 24 | `pack-retrieval.mjs:226` | A cut can fall inside one emoji or rare Chinese sign and print a broken sign. | Once |
| 25 | `leftovers.mjs:107, 134` | After a line of the session's record that was cut off, the next call's line joins it and is lost too. The comment says only the cut line is lost. | Once |
| 26 | `context.mjs` | A key of `.doktimoicontext` may hold a line break, which prints an extra line in `files`. The user writes this file, so the risk is small. | Once |

## The hooks and the texts for agents

- **Approval.** Tried and refused or harmless: a reference that leads out of the folder (`../outside.md:1-1` and an absolute path), words joined by commas in PowerShell 5.1 and 7 (they stay one argument, so no hidden `--draft`), and `--draft`, whose output names passages and never repeats the draft's text.
- **Still open from the agent runs of 25 December:** the hook approves `--draft` only for a file in the working folder or the indexed folder, and four of five agents kept their draft in Claude Code's scratch folder ([`meaning-search-plan.md`](meaning-search-plan.md#agent-runs-of-25-december-not-passed)).
- The names of indexed folders below the working folder go into the note of the session as they are (`pretooluse.mjs:35`). A folder named like a sentence reads there as an instruction. It takes a prepared checkout.
- `SKILL.md` does not mention the passages added to later calls; only `references/retrieve.md` does, which agents open for other reasons. The lead line of that part says what it is, but not that the room is filled also when nothing fits. No recorded wrong answer came from it, so this is a note and not a fault.
- The contents line of `references/index.md` lacks "Other agent hosts (MCP)".
- `status` says that searches fail while `onnxruntime-node` is missing. Searches of text files worked without it; files that need it were reported as not extracted.

## Comments that no longer fit

- A description stands above the wrong function: `doktimoi.mjs:102-109` and `1247-1251`, `store.mjs:698-702`.
- An example gives another result than the code: `language.mjs:77` (0.9, is 0.73), `store.mjs:816` (`"uut tarjous"`, is `"ude tarjous"`), `select.mjs:586-588` (says link targets are removed, they stay).
- `leftovers.mjs` and `unread.mjs` point to files in `docs/`, which hosts do not install.

## Tests

- **After the corrections of 28 December 2026:** on Windows (Node 24) 705 tests, 691 pass, none fails and 14 are skipped. The Linux figures (WSL, Node 22.16 and 22.24) are in [`handoff.md`](handoff.md). The three points below describe the state before
  the corrections.
- **GitHub's Windows tests fail since 26 December 2026** (`d91616d`), on every Node version: 660 of 665 pass and one fails, "a short word finds its other forms, and a name with a digit only itself" in `tests/leftovers.test.mjs:88`. It opens a second
  handle of the index and closes it in a `t.after` that runs after the one that removes the folder. Windows refuses to remove an open file (`EBUSY` on `index.sqlite-shm`), and the test fails after about 400 seconds. Linux and macOS pass. The handle
  has to be closed at the end of the test body. Two new tests in the plan's patch are written the same way.
- On this computer, in the checkout as it was: 640 of 665 passed, 11 failed, 14 were skipped. Nine of the eleven come from the installed packages, which were those of 0.21.0 and lack `onnxruntime-node`; the other two are the test above and the one below. Step 1 of
  the plan (`npm ci --prefix plugin/skills/doktimoi`) corrects the nine. It was not run in the checkout, only in a copy.
- In that copy, with this branch's packages and the plan's patch: see [the patch](stop-rule-plan.md#the-patch). One more test fails there for a reason of the computer: "a session is asked to check its drafts only in a folder with vectors"
  (`tests/semantic.test.mjs:373`) expects the hook to find its folder among the folders of the system's temporary folder, and the hook looks at no more than 400.
