# Todo

Open improvements. Each one describes a general case. Check it offline first, then with paired
runs on a corpus that did not suggest it, as `AGENTS.md` requires. Results stand in
[`benchmarks/README.md`](../benchmarks/README.md), ideas that failed in
[`search-experiments.md`](search-experiments.md), and earlier states of this list in git history
(the long version: `git show 1f22736b:docs/todo.md`).

## Release 0.22.0

`main` contains the released 0.22.0 (31 December 2026). All eight tasks pass the token
check on Linux with both agents: [Claude Code](../benchmarks/README.md#claude-code-on-linux-development-branch) and
[Codex](../benchmarks/codex/series-2026-12-31-linux/README.md).

**Kubernetes with Codex passes narrowly** (−4.9% in total, −4.3% in the median). Five pairs before the longer `read` used 12.3% more tokens than file tools. Doktimoi
takes 6.2 rounds instead of 8.0 but carries more text into each.

**Known gaps, accepted by the owner for this release and open for the next one:**

- **fl-09, Codex only** (when a rent increase takes effect). The main rule, all that the answer key asks for, is always right. The two-month period of regulated
  housing is missing in 2 of 5, 4 of 10 and 5 of 10 answers of three series, and never with file tools or in the last five Claude Code runs. In all ten sessions of the last series the screen showed
  the sentence of section 27 that names section 32 for such housing. Five sessions went on to its text, and the other five never saw it. A general remedy would be to show, or offer to read, a section of the same
  document that a printed passage names by number. `references.mjs` follows only footnotes and links, and only for Claude Code.
- **go-04.** The condition that a change applies only to files requiring a newer version stands in
  another section than the change. Claude Code states it in 2 of 10 answers against 6 of 10 with file tools, Codex in
  0 of 5 against 1 of 5. The passage was on screen in 6 of 10 Claude Code runs, and 2 of those answers used it, and in 1 of 5 Codex runs.
- **po-05, Codex only.** The condition that a production system is in scope at publication is missing in 4 of 10 and 8 of 10 answers of
  two series (file tools: 1 and 2 of 10). The deadlines, all that the question and its key ask for, are always right. The condition was on screen in all twenty sessions, so a search change is
  unlikely to correct it.
- **More tokens than 0.21.0 with Claude Code on the Finnish statutes** (340,911 against 289,160 a run). The
  added passages cost about 100,000 of them, and the answer check finds the same answers without them. Lower the cost where they find
  nothing new.

## Release 0.22.1, in `main`

Merged on 1 January 2027 with the owner's approval, after every test passed on Linux, Windows and macOS. Same search as 0.22.0. The comparisons with
[QMD](../benchmarks/claude/qmd-2027-01-01-linux/README.md) and with [GNO, ripgrep-all and bm25s](../benchmarks/claude/gno-2027-01-01-linux/README.md) were cut
short by the owner and are published; no more runs are needed.

## Decisions of the owner

- The added passages (`leftovers.mjs`) stay in development until they are the best choice. A failed
  comparison is no reason to stop them.
- Few general mechanisms: no hand-set rules one after another, and nothing tuned on the documents or
  runs that judge it. An idea is tested with numbers before it is dropped.
- ripgrep beside the index and [code mode](code-mode-plan.md) stay on the list for the next version.
- Search by meaning gets one more, planned test: [plan](hybrid-plan.md). Its step 1, the recordings of GNO, can start.
- `build`, `sync` and `status` in Codex's `$` list: [plan](codex-commands-plan.md), not started.
- Readers of our own instead of the npm packages and LibreOffice, a branch for each library: [plan](own-readers-plan.md), under way;
  its status table says what is merged. Working trial code for every part is in [`benchmarks/own-readers/`](../benchmarks/own-readers/README.md).
- Last of all, when the libraries are replaced: every part of our own that took the place of a library is examined in depth and made better than
  the original: [how](own-readers-plan.md#last-every-part-better-than-its-original).

## Added passages

- **Room.** On the free bench 3,000 tokens instead of 5,000 keep 12.1 of 13.4 places on SQLAlchemy and
  4.5 of 5.1 on the Rust reference for about a third fewer added tokens; 2,000 keep 10.0 and 4.2. An
  [earlier trial](search-experiments.md#do-not-try-again) with other folders lost more.
- **They fill their room even when nothing fits**, which costs tokens where the first answer already holds
  everything. Stop rules and changes of the ranking [were tested and dropped](search-experiments.md#do-not-try-again).
- **The same line under another heading counts as read.** "The rental price is 40 euros a day." stands
  under "Boats" and under "Bikes": once the one is shown, the other is never added. Many repeated lines are standard sentences, so
  try it only within one file and for passages with a number, and only if a real folder shows a loss.
- **Copies share one chance.** A text that stands in four folders gets a quarter of the worth each. Adding up
  the worth of equal texts lost 0.8 of 4 places on Kubernetes. Leave it until a folder of versions shows a loss.
- **A short line that was never shown counts as read**, because a passage needs 20 letters or digits not shown.
- **A footnote can be printed twice in one addition**, once by itself and once inside the passage around it.
  Before sorting by place, drop a chosen entry whose lines lie inside another one of the same section.
- **Trimming shown paragraphs from the edges can drop a list's lead-in or a closing condition**, because lines
  count as shown for the whole session and not for their source. In 155 replayed runs 285 lead-ins were dropped, 73 of them on
  the strength of another source and 10 with a negation. Keeping a lead-in that ends in a colon changes 166 of
  876 later outputs and loses no needed place; trimming only what the same source printed changes 429. Both need paired runs.
- **The paragraph of consecutive conditions leaves spare room unused** in 15 of 1,017 replayed later calls.
- **The gain of the consecutive-condition rule on the bench comes from go-16 alone**, the question that
  suggested it. It still needs paired runs on a corpus that did not suggest it. Watch go-11 and na-13 for displaced details.
- The limits of the late additions (140 and 90 tokens, two leads, 250 characters, eight lines, four
  opening words and the weights of the line score) were not compared with other values.
- `SKILL.md` says nothing about the added passages. Changing it needs agent runs.
- The owner has not decided what to make of the [Windows repeat](../benchmarks/claude/four-folders-2026-12-28-windows/README.md) of the four-folder comparison:
  0 wrong answers against 8, but the places never on screen miss their limit (p 0.058 against 0.05).

## Excerpts and read hints

- An excerpt can end at a line that introduces a list or a code example it does not show. 78 of 3,871
  recorded Codex excerpts end in a colon.
- An excerpt can start in the middle of a section, just below the sentence that states the default. Show
  the general rule or the opening of a section before its exceptions or a continuation.
- An excerpt of a sheet does not say that the sheet ends there. Three of five Codex sessions on
  PDF/Office guessed rows past the end.
- Return the table row that holds the asked value together with the header.
- An answer shows the value of a camelCase setting the question asks for. PascalCase settings and
  command-line flags such as `--max-retries` do not get it yet. The hint also takes a formula such as `GOGC / 100` for a value.
- Two paragraphs can describe a boundary differently. [Keeping the preceding paragraph](search-experiments.md#context-at-a-markdown-paragraph-boundary)
  works in some prose batches. The earlier condition can still be lost when there are few headings to shorten.
- A proposed `read` is not a displayed passage. Check unsupported citations separately from answer
  accuracy, especially when the question asks about something absent from the source.
- `read` cuts the passage that no longer fits in the middle of a word, and drops the last references at its
  limit. `Continue` and `not read` name them, at the cost of another call (16 of 24 debriefs of 28 December).
- `partial output_cap` stands on most questions of a first batch, so it tells the agent nothing.
- The note on extraction is repeated on every excerpt (18 of 24 debriefs). Once per document would do.
- When an exact identifier also occurs in another section, the answer does not say so.
- The `X defined at` pointer names one of several matching names, so agents take it for a side note.
- A passage promoted for its two-word spelling prints `Possible spelling` only when its best paragraph
  fits. Printing it always changes 2 of 414 replayed batches.
- Measure whether one extra search for an exception, before an answer states a general rule, finds more
  exceptions without costing simple lookups tokens.

## Ranking

- When a question asks about a change history, rank the sibling section whose metadata has `changes:` higher.
- Pages that exist in two languages take two places in the results. When most words of a question are in no
  source, ask the agent to put it in the language of the documents.
- When an appendix lists several versions, mark the one in force. Print the newer date beside a value that a
  later document supersedes.
- Match the forms of a date: 3 October 2017, 3.10.2017 and 2017-10-03.
- A summary may name fewer options than the sections that follow it. Check [the later definitions](search-experiments.md#lists-that-omit-later-definitions)
  against the full list and its cited lines.
- The first word of a query is never split into its parts when word pairs are scored (`analyse` in
  `select.mjs`). Tried on the free bench on 30 December and not taken: 7 of 234 first batches changed, all on the Rust reference
  (rr-22 gained 5 places, rr-25 gained 4 and lost 4). A folder with more `snake_case` names could show more.

## Records

- Case-insensitive join keys.
- A `ratio` of two lookups; `calculate` needs a `join`.
- A question about a topic in no source prints ten or more unrelated rows.
- One wrong key refuses the whole batch (`read` for `refs`).
- A workbook read whole returns its first sheet only.
- `files` could show the range of years in a table, and records could be ranked. Its sentence "a partial line ends
  with its next step" is stale for a source that is not fully indexed.
- Verify that agents use `files` for named columns and joins, while questions about named subjects start with a prose batch.

## Files, hooks and limits

- **Pictures are read one at a time.** A first index of a folder with thousands of pictures takes tens of minutes and
  uses a part of the processor. Reading several at once may shorten it; not measured.
- `tests/evals.test.mjs` and `tests/injection.test.mjs` leave a folder each in the system's temporary folder on every run.
- Git still reads the folder's own `.git/config`, which can name a file on another computer
  (`core.excludesFile`, `include.path`). No program runs. Closing it means listing the files without Git.
- The passages of a locked file leave the index until it can be read again, and the background server may
  notice up to a minute late that it can. Keeping them would show text that cannot be checked against the file.
- The hook approves `--ask` batches up to 16 KiB; about forty questions of 200 characters ask the user.
- Folder names in the session note are not in quotes, so a short name that reads as an order still goes in. Quoting them
  changes a text agents were measured with, so it waits for agent runs.
- `push(...)` and `Math.max(...)` on a very long list can overflow, and HTML nested 20,000 deep takes seven
  seconds to fail.
- Four of five agents kept their draft in Claude Code's scratch folder and got an approval prompt
  ([runs of 25 December](../benchmarks/claude/meaning-search-2026-12-25-linux/README.md)). The hook now approves a draft there. Whether agents run the
  check without a prompt has not been measured.

## Benchmarks

- **Accuracy gaps that repeated in earlier Codex series** on synthetic tasks, each against 10 of 10 with ordinary files: a currency given
  in 5 and 4 of 10 answers, an eligibility condition in 8 and 7 of 10, and the stricter of two size limits
  in 6 of 10 on Windows. They block a release until a series on the final code clears them.
- **The control prompt changed** on 29 December: it no longer asks for selective searches and reads. Totals measured before and after are not
  comparable. A small trial suggests the removed sentence lowers the control's tokens on Claude Code (98,645 against 123,480, four runs each) and
  hardly on Codex.
- The key of go-10 contains "(added in Go 1.21)", which the question does not ask for. Correcting it moves
  go-10 to hand review in every recorded run.
- The checker marks a rounded value or another thousands separator as missing.
- GitHub's Ubuntu job sometimes hangs in `apt-get install libreoffice` until its time limit. Branch 7 of the
  [readers plan](own-readers-plan.md) needs no LibreOffice.
- **ripgrep beside the index** has shown no gain so far (Claude Code, five runs a task): Go 215,748 tokens a run against
  227,874 without it, Node.js 125,963 against 106,224, the same values found. Both tasks leave almost nothing to find. It needs a
  task where Doktimoi misses something.

The [renewal plan](benchmark-renewal-plan.md) covers all recorded runs on one released version and a small new comparison with
four other search tools. It waits until after the release.

Comparisons still needed:

- Claude Code on Windows, with the Office corrections of 28 December.
- Any agent session on macOS (CI runs the unit tests there).
- The section metadata line (added, changed and deprecated versions) on a second corpus.
