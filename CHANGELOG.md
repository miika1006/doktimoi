# Changelog

Notable changes per version, newest first. Measured results are in [benchmarks](benchmarks/README.md).
Versions before 0.14.2 predate the skill's `package.json` and are in the git history only.

## Unreleased

- **Minus signs and hyphens in PDFs:** some programs store every hyphen and minus sign as a soft hyphen, which was left out, so "-419" was read as "419" and "60-64" as "6064". They are read now. Such pages were also taken for unread and recognized a second time.
- **Tables in PDFs:** where a PDF has tags for its tables, each row is one line, also when its cells take several, and the cells stand under their headings.
- **Filled PDF forms:** what was typed or ticked in a form is read where it stands on the page.
- **Text recognition on PDF pages that also have text** reads only their pictures, words that are drawn as shapes, and text in a font
  without readable letters, instead of the whole page. That takes less time and gives fewer misread copies of the page's own text. Words that are only drawn were not read before.
- Excel: a sheet with a title above its table shows the table's headings beside the rows found, and lookups know its
  columns by name. They used to take the title for the headings. Comments are read with their cells, and dates whose form
  depends on the computer's language show the year first (`2025-12-31`, not `12/31/25`).
- Word: ticked and empty boxes show as `[x]` and `[ ]`, a cell merged over rows keeps the columns below it in place, and
  headings in a template's own style are headings.
- CSV files with a title line, rows of uneven length, a decimal comma beside semicolons or the Windows encoding of Excel are read.
  Uneven rows and that encoding used to fail the file. A title row no longer names the columns.
- HTML tables whose first row names the columns are shown like Word tables.
- E-mail attachments of a supported format are read, from `.eml` files. So are the pictures in EPUB books and the SmartArt
  and comments of PowerPoint slides.

## 0.22.1

- Comparisons and `calculate` read negative numbers, with or without a unit. They used to leave them out and
  mark the answer partial. `(200)` stays refused, because brackets can also mean a note. `subtract` gives no
  percentage of a negative number, which would have the wrong sign. Existing indexes rebuild once.
- In a Linux sandbox that ends background work with the command, an index of an earlier version was never brought up to
  date when that takes over 20 seconds: each search started again from the beginning. The search now names the `build` to
  run, and later searches there do not wait again.
- A `.sduml` line with thousands of spaces no longer takes seconds to read.

## 0.22.0

- A long index update no longer holds up the conversation. `build` and `sync` move to the background after 20 seconds
  and say how far they are, `status` shows the files done, the pictures read and the estimated time left, and searches
  answer from the previous index meanwhile. The first search after a plugin update used to rebuild the whole index before it answered.
  `--wait` waits to the end, for scripts; `--strict` does too. In a Linux sandbox that ends background work with
  the command, the command keeps running and prints its progress.
- Codex is told to read the skill's instructions once per session. It used to open `SKILL.md` again on every question,
  about 1,700 tokens each time. Claude Code already loaded it once, and its texts are unchanged.
- `Caddyfile` and `*.caddyfile` are indexed, each site, snippet and the global options under a heading of their own.
- On Windows a plugin update no longer fails with "Access is denied" while the search server or an index update runs.
- Updated libraries: mammoth 1.13.1, ignore 7.0.18, node-llama-cpp 3.22.5 and tar 8.2.3, which closes the open
  advisories of tar, and the libraries they bring. Extraction is unchanged on ten test folders. HTML nested thousands of levels deep, which used to be reported as failed, is now read.
- An empty `where` in a lookup, comparison or join keeps every record. It used to refuse the whole request.
- `read` of a few lines inside a long passage of a converted file shows those lines alone when the whole passage does
  not fit. It used to start from the top of the passage, could stop before the lines asked for and left no room for the
  other references.
- A `read` of several references prints up to 8,400 tokens and 28,000 bytes, as a long `batch` does, instead of 6,000 and
  20,000. Each reference still gets at most what it would get alone, and an explicit `--budget` stays capped at 6,000 tokens.
- A lookup without an exact match shows the records whose longer value contains the wanted words (`Acme` in
  `Acme Corporation`, but never `AB-1` in `AB-1-2`), or the values the looked-up record does have for the `where`
  field (`Year 1960 to 2025`). It used to cite an unrelated first row, which cost another search.
- `calculate` divides or subtracts a field of a record and a field of the record joined to it, exactly, and
  shows both operands. A comparison of more than five records shows the five nearest the result instead of all.
- A lookup with more matches than fit the output shows their number and those that fit. It used to show none.
- A single `batch` accepts up to 40 questions. Above 20, its default ceilings
  rise from 6,000 tokens and 20,000 bytes to 8,400 tokens and 28,000 bytes.
  An explicit `--budget` stays capped at 6,000 tokens.
- Both hosts start prose questions about named subjects in one batch. Table
  operations start with `files` for field names. Search results distinguish a
  missing spelling from a possible two-word form and can show a single mention
  or a neighbouring section with its own citation.
- In Claude Code, after a prose query, later `batch` and `read` calls can add up to 5,000
  tokens from earlier questions, including linked sections and footnotes.
  Source and metadata restrictions apply to these passages too. Session
  tracking stores hashes, locations and scores in `.doktimoi/`. Set
  `DOKTIMOI_USAGE=0` to disable tracking, usage logging and these additions.
  Existing indexes rebuild once. See [index sizes and replay results](docs/search-experiments.md#leftovers-of-the-whole-session).
  Short words such as “job” also find “jobs”. Edits during a session retain
  eligible passages.
- A Word file whose link table is damaged is reported and left out, as other unreadable files are. Before, one
  such file stopped the indexing of the whole folder.
- No single file stops the searches of a folder any more. A file that another program holds locked, and a file that
  breaks its converter in any way (an SVG nested 20,000 levels deep, a Word file without its main part, an encrypted
  `.xls`), is reported as failed and the rest is searched; only a fault of the installation, the disk or the index
  still stops an update. A `.docx` or `.xlsx` that unpacks to more than the Office limits is refused unread, repeated
  cells of an OpenDocument table add at most a million characters, and long runs of one sign no longer take seconds to read.
- A folder prepared by someone else can no longer make a search run a program or call another computer. Git and
  LibreOffice are started from the folders of `PATH` only, never from the indexed folder; the listing of files ignores
  the commands that the folder's own Git settings name; and a `.doktimoi/server.json` is believed only when it names
  an address the background server itself makes.
- A background server that accepts a request and never answers holds a command up for at most ten minutes, and `stop`
  for twenty seconds. The command then does the work itself.
- In a Git folder, the files of a repository or submodule inside it are indexed, by that repository's own ignore rules.
  Before, they were left out without a note. A file renamed only in upper and lower case stays listed on Windows and macOS.
- The passages added to later calls carry the `[Context: ...]` line of `.doktimoicontext`, as search results do. A file
  edited during the session keeps its added passages also when lines were added above them, a word was changed in
  them or the line ends changed: a passage is found again by most of its lines, not by its whole text. A rare short
  word of a question, such as "RAM" in a folder that speaks of ramps, weighs in their choice as a word of its own again.
- `--where` also holds in a batch of the older form whose request has its own `paths`, and with `--path sub/` or
  `--path ./sub`. `read` of several references gives text also with `--budget 256`. A range that ends before it starts
  (`a.md:40-10`) and words after an unquoted `--query` are errors instead of an empty or partial answer. Forty `--ask`
  questions of 512 characters fit one batch; the hook still asks for approval when they exceed 16 KiB.
- Searches find a name with an underscore before its last part (`path_util.join`) in running text, a question typed with
  decomposed letters (`a` and two dots for `ä`), and a question that holds a lone `_` or `'`. A link to a section is
  followed also when its fragment is percent-encoded or named as GitHub names headings with signs. A cut never splits
  an emoji. A colon in a message of a sequence diagram with aliases is stored as it is, and a DocBook file whose code
  example shows `<!DOCTYPE` in CDATA is indexed.
- The hook approves a draft for `unread` also in the system's folder for temporary files, where agents keep their notes.
  A session note no longer names an indexed folder whose name holds a quote, a backtick or a line break or is longer than 80 characters.
- Existing indexes rebuild once.
- When space is tight, an excerpt also shows where its subject starts. A match deep in a section comes
  with the text that opens the section, where a default is usually stated, and a match in YAML front
  matter with the first text of the body. This applies to the two best passages of a question and
  stays within its share. It mostly changes batches of many questions.
- The `read` hint of a cut answer names the passage that adds most query words to what is shown,
  instead of the first one left out. Of a long passage it names only the lines left out.
- An excerpt of a PDF, Office or other converted document cites its own lines (`page:3:extracted-lines:12-18`)
  instead of the whole passage, so two excerpts of one passage no longer share a reference. Reading
  such a reference returns the passage around it.
- A `read` that ends before the last line of a passage from a PDF, Office or other converted document says how to go
  on, as it does for text files: `[Continue: read "report.pdf:page:3:extracted-lines:1-60" --from 41]`. Until now the
  rest was easy to miss. The MCP tool `doktimoi_read` takes `from` for it.
- Agents build each search from the question's own words, the guide it names first, instead of codes or
  synonyms they remember. They follow a read hint to another file when the answer is a date, limit or
  price, and search once for a missing fact alone before calling it missing.
- An HTML table or other HTML block of a Markdown file longer than 4,800 characters is indexed in parts,
  so a search finds the rows it is about instead of the whole table. Existing indexes rebuild once.
- When a question asks for a camelCase setting such as `Cache.maxEntries` and the excerpts only mention it,
  the answer also shows the text that opens the setting's own section, where its default value usually stands.
- A small table is shown whole when it fits, and an excerpt no longer ends at a table header
  without a row.
- `doktimoi unread` checks a draft: it lists the passages that fit a plan (`--draft plan.md`) or a question with
  its answer so far (`--ask`), and that this session has not been shown. The skill runs it when the user asks for unread
  passages, not for every review. In a
  folder with semantic search the session note asks for it once before a plan, design or decision is final. To know
  what a session has read, the command keeps salted hashes of the lines it printed, no text and no file names, until
  a session that starts over two days later removes them; `DOKTIMOI_USAGE=0` turns that off.
- Semantic search compares short pieces of about 600 characters instead of 900 tokens. In a `batch`, `--mode hybrid`
  makes room for the piece nearest in meaning first, and `--mode auto` does so for questions whose words no passage
  holds together. If the model fails, `auto` answers by words and says so. Folders with semantic search are embedded once
  more: run `embed` after the update. Searches without `--mode` are unchanged.
- Only `embed` downloads the embedding model. In a folder with embeddings, a search by meaning, `sync` or the start of
  a session fetched a missing model file (334 MB) without asking. Now they do without it and name `embed`.
- A file that `QMD_EMBED_MODEL` names is no longer deleted when it is not a GGUF model.
- SequenceDiagram.org diagrams are indexed: `.sduml` files, `.txt` files that hold one, and SVG exports, which carry
  their source. Messages and notes show the names of the participants instead of their aliases.
- draw.io diagrams are also read from `.dio` and `.xml` files, from PNG exports that include the diagram (no text
  recognition needed) and from SVG exports with a URL-encoded one.
- Code, scripts and configuration inside Word, OpenDocument, PDF, HTML and Excel files keep their lines and
  indentation, and names such as `SHED_TOKEN` are no longer escaped in Word files. A code block longer than 4,800
  characters is indexed in parts that start at a function, service or other natural border. Existing indexes rebuild once.
- `read` finds an absolute path also when the folder is named by a link to it, as every temporary folder is on macOS.
- Text in pictures and scanned pages is read with PaddleOCR's open models instead of Tesseract. On ordinary office scans
  99.9% of the words that hold a digit are right (88.5% before). Rows of forms and tables stay whole, and pages that lie on
  their side or upside down are read. It still runs on your computer only. The first picture downloads about 23 MB from
  `huggingface.co/PaddlePaddle`, and pictures already indexed are read again once.
  ([Measurements](benchmarks/ocr/2026-12-24/README.md))
- `DOKTIMOI_OCR_MODELS` (a mirror or a folder) replaces `DOKTIMOI_OCR_LANG_PATH`. Of the 102 language codes of the earlier
  reader 65 still work. The others, among them Arabic, Hebrew and Vietnamese, are refused with a list of the codes to use.
- `doktimoi install` runs no install script of any package. Where the native recognition library does not load (Intel Macs, musl
  Linux, Windows without the Visual C++ runtime) it adds the WebAssembly build, which reads the same text about three
  times slower.
- A scanned page on a very large sheet no longer fails its whole PDF file: it is drawn smaller.

## 0.21.0

- File and folder names are search terms: a name such as `population.csv` completes a
  query the text cannot match alone, labelled as a partial match; a passage holding every term
  in its text still ranks alone. Indexes rebuild (converter 39).
- A question that holds a file's whole name of two or more words (`getting started` for
  `getting-started.html`) ranks that file's matching passages first.
- A word with a leading dash is a search term: `go test -fuzz` or `--dry-run` finds the flag. It used
  to exclude every passage with that word, an undocumented syntax that is gone.
- The plugin lives in `plugin/`, and the marketplace installs only that folder: about 3 MB instead
  of the whole repository with its benchmarks.
- `doktimoi install` runs `npm ci` into a per-user folder outside the plugin
  (`~/.cache/doktimoi/packages`; `XDG_CACHE_HOME` or `DOKTIMOI_PACKAGES` moves it). Claude Code,
  Codex and later versions share it until the lockfile changes, and a damaged install is
  replaced. `doktimoi install semantic` does the same for optional semantic search. Packages load
  only from there or from the skill's own `node_modules`, never from a parent folder such as
  `~/node_modules`. The agent asks before installing. SheetJS ships in the plugin
  (`plugin/skills/doktimoi/vendor/`), so installing needs only the npm registry.
- Codex: hooks no longer time out. Codex hashes every plugin file before each hook, which the
  smaller plugin makes fast, and Codex 0.179 on Windows keeps the hook's input open, which the
  hooks no longer wait for. The hooks return no permission decision there, because Codex rejects
  it; its own approval policy applies. The README explains why Codex on Windows asks for every
  command when Node comes from nvm-windows, and the one `icacls` grant that lets its sandbox run it.
- Folders in a Git repository index and search when a sandbox refuses to start Git (Codex on
  Windows).
- An answer shows the heading or table row that defines a code name (`MAX_RETRY_COUNT`) its
  evidence only mentions, from the sources the question may cite, and the version metadata comment
  under the first excerpt's heading. Query words count inside snake_case names when excerpt lines
  are picked.
- `status --usage [--days N]` summarizes a local call log without question text
  (`DOKTIMOI_USAGE=0` turns it off).
- `.doktimoicontext` describes folders and files; descriptions appear next to their results.
- `--where key=value` and per-question `where` filter by Markdown front matter;
  `files --fields` lists the fields.
- `doktimoi mcp` serves `batch` and `read` to MCP hosts.
- Finnish `-si` nouns (vuosi/vuoden, vesi/veden, käsi/käden) share a search key; indexes
  rebuild.
- Tried and dropped after paired runs on four corpora: wider condition words (w2a), lending
  spare output to questions that would need a read (w2b) and one combined `Next: read` line
  (next-read). Each raised tokens on at least one corpus without improving accuracy.
- Record requests: `lookup` and `compare` take `where: {"<field>": "<value>"}` (1–4 fields) to
  keep one year or category; a lookup that matches several records and has exactly one ask word
  equal to one record's value (`Sweden GDP 2024` → `Year=2024`) returns that record and says
  so. A question-level `in: {paths}` is read as `paths`, and each rejected request names its fix
  and the valid keys.
- `read` of a page, OCR, sheet or other numbered range that matches no passage returns the
  passages it overlaps and names them, instead of an error. The session hint states the
  20-question limit per batch and that `$` or backticks in a question block auto-approval.
  With more than 20 questions it says to send every batch at once, not after the first results.
  It also asks to keep the guide, policy or section a question names in its ask.
- A question cut at the output cap names the read of its next passage even at the end of a
  full batch: the space for that hint is reserved up front. Before, the last questions of a
  20-question batch often got only "narrow scope".
- In a large batch a passage whose pieces do not all fit its question's share shows the best one
  instead of none, and the read hint covers all the missing pieces, not only the first line.
- A term the first result lacks and only one source holds is named with that source
  (`First result lacks: 3.10.2017 (only in notes/2017-10-03.md)`).
- `join` takes `where` too, for a target table with a row per year or category. A lookup with no
  exact match takes a value equal but for case and says so; a matched lookup stays complete when
  unrecognized layouts never contain its value; a guessed sheet range points to the passage holding
  its first row or names the sheet's last row.
- A spreadsheet lookup prints the header row and the matched rows instead of each match's whole
  passage, and unmatched-layout examples (free-text note rows) are cited only when nothing
  matched; before, a two-row lookup could print no row at all.
- A folder whose sources are mostly CSV, TSV or spreadsheets starts the session with `files`
  instead of a prose batch (`.doktimoi/records-v1`). Indexes rebuild (converter 40).
- Benchmarks: `followups.mjs`, `rank-metrics.mjs` and `--debrief`, which asks each measured
  plugin run why it missed and what would have helped. The corpus checker accepts a derived
  result the reference names ("about 53,156") and extra precision.
- Node 22.16+, 24+ or 26+ instead of 22.22.2+, 24.15+ or 26+, and npm 10.9.2+ instead of
  12.2.1+. The old minimums copied npm 12's own; the whole suite passes on Node 22.16.0 and
  24.0.0, while 22.13–22.15 lack SQLite's FTS5. CI tests both with their bundled npm.

## 0.20.4

- `status` names missing npm packages and the install command. After a plugin
  update it described a healthy index although every search, read and index
  update failed. With a complete install its output is unchanged.
- Document that Claude Code and Codex keep separate plugin copies that each need
  `npm ci` after an update, and that Codex skips updated hooks until you review them.

## 0.20.3

- Approve retrieval commands whose quoted text contains `;`, `&`, `|`, `<` or `>`,
  such as `--ask "S&P 500 energy"`. These are literal inside quotes in Bash,
  PowerShell and cmd; the hook refused them without a reason, and agents fell back
  to other commands. Outside quotes they are still refused, as are `$` and backticks.

## 0.20.2

- Fix `search`, `read` and `batch` on Windows in folders inside a Git
  repository. Since 0.19.1 the background server failed there with "Cannot read
  properties of undefined (reading 'split')", because its window-hiding wrapper
  changed what promisified `execFile` and `exec` calls return.
- Keep the callback and options of child process calls that pass `undefined`
  for an optional argument in the same wrapper.

## 0.20.1

- Approve an `--ask` list of up to 40 values in an indexed folder when each
  20-question part is valid. The CLI then says to send the first 20 and the
  rest as a second batch in the same round. Claude sent 23–27 questions in
  every fi-law session, and the hook refused them without a reason.
- Ask agents to run the read named by a `partial` line before calling a fact
  missing. One answer called a documented deadline undocumented.
- Remove guidance that mirrored one benchmark's checks (defaults, flags,
  permissions, timing clauses). The general rule on prerequisites and
  defaults stays.

## 0.20.0

- Suggest one complete, verified v1 read for eligible small text collections
  at the index root. Preserve scoped requests and existing search budgets.
- Accept repeated `--ask` for independent v1 prose questions and validate
  literal requests before approving them in an indexed folder.
- Shorten repeated paths in multi-question `--ask` answers when doing so
  saves tokens or fits another same-file citation without dropping evidence.
- Explain invalid v1 result limits in CLI errors.
- Keep close prose matches and their conditions when explicit v1 budgets
  are shared. Recover a second heading for identical evidence selected
  by another question when the citation fits.
- Reuse exact token counts and line offsets within v1 requests. Skip Git
  discovery only when no enclosing repository or location override applies.
- In single v1 searches, use remaining space for matching paragraphs and
  format narrow CSV and TSV rows by position so more complete rows fit.
  Resolve links to unique Markdown heading IDs in eligible sources.
- Avoid opening absent ignore files after checking their paths.
- Protect pending server metadata while another process refreshes the index.
- Measure grouped evidence across corpora, audit Windows file listings and
  Codex command traces, and compare session guidance against ordinary files.

## 0.19.1

- Keep v1 output within its token and byte budgets, including hints, shared
  excerpts and repeated headings. Prefer close literal matches in tight prose
  batches when every question has a match. Keep nearby conditions and cite
  identical passages under different headings where space permits.
- Validate line ranges, read explicit CSV ranges across chunks and report
  incomplete references alongside search coverage gaps.
- Document Windows PowerShell quoting and avoid blocking writers during Git
  discovery. Extend retrieval validation and Windows Codex benchmarks.

## 0.19.0

v1 requests are the default retrieval. Measured with Claude Code (plugin, hooks live), 3 runs
per arm against 0.18.0 `search`/`read`: Kubernetes review 209k vs 256k tokens (4.7 vs 8 tool
calls), Finnish law 254k vs 317k (5.7 vs 9), receipts 56k vs 71k (2 vs 2.7), with the same
qualifier, answer-key and receipt values. Runs vary widely; Codex was not rerun.

- SKILL.md and the session-start and reminder hooks lead with one v1 `batch --requests` call
  per round: each question carries its own queries, scope and refs. `search` remains for a
  folder of a few small files; `read` and `--mode exact` are unchanged.
- The approval hook also approves a well-formed v1 object (`"v":1`) that fails validation, such
  as more than 20 questions, so the CLI's error reaches the agent instead of a bare approval
  prompt; options, shell syntax and the indexed-folder check are as strict as before.
- SKILL.md ablation units follow the new text (`refs` and `statuses` added, `scope` folded into
  `query-rule`).

## 0.18.0

Output changes chosen offline; agent benchmarks have not been rerun on this version.

- A search in a folder whose whole indexed text fits the first question's budget (at most
  1,600 tokens, two or more sources) prints that text once, with a note that every indexed line
  is shown and which sources are not indexed. Each question then names its best matches and
  keeps its absence notes; exact listings print as before. `--brief` is unchanged.
- A shown passage gets the condition stated elsewhere in its section (a feature gate, "must be
  enabled", "not supported", "deprecated", an alpha or beta feature, a prerequisite, Finnish
  "vain jos" and "ei sovelleta"), up to 4 lines and 80 tokens, for the first four chunks of a
  question. A passage under a heading that differs from other headings of the same file only by a
  date or version names those siblings: `[Other versions in this file: lines 159-297 "Liite
  (5.12.2025/1099)"]`.
- Display cleanup that keeps every line and value: Hugo heading `{#id}` and empty `<a id>`
  anchors are dropped, a glossary tooltip prints as its text and other shortcodes print as
  `[name key=value]`. Code, link targets and `ref` shortcodes stay as written.
- CSV and TSV: rows of tables up to five columns print by position under one `columns:` line per
  file per call. A read of a row range returns exactly those rows, joined across chunks, and
  names rows it could not show. Exact mode matches a phrase such as `Finland,FIN,2024` cell by
  cell (quotes and spaces around separators ignored); when no row holds it, rows that hold its
  words in order follow a label saying so. Ranked search hides rows without any query term behind
  `[… rows A-B: no query term]`, unless a term names a column or no row holds one; reads and exact
  listings show every row.
- In a search call with several questions, a run of at least three lines an earlier question
  already printed becomes `[… lines A-B: see Qn]`. Selection and the per-call cap are computed
  before this, so no question shows other evidence because of it.
- A ranked search in which no question found a passage ends with the indexed languages; when at
  least two questions found none of their terms and the folder has record fields, it also lists
  those fields and the v1 request template that `files` would print.
- A v1 batch prints coverage shared by every question (such as an unsupported source) once, as
  `All questions: partial ...`, instead of on every question.
- v1 batches, from a v1-only agent trial: a question may carry `refs` and `queries` together
  (both run; a ref that does not resolve keeps its partial status). A ref range that ends on a
  blank line between passages reads normally instead of reporting `obsolete_ref`; a ref to a
  file that is not indexed reports `unknown_path` with nearby paths. v1 evidence prints the
  `[Other versions in this file: ...]` pointer once per output, and a v1 request whose prose
  questions all come back empty gets the same language and record-field hint as search.
- Index format unchanged: no rebuild.

## 0.17.3

- Detect missing direct dependencies after incomplete plugin installs and skip
  background refresh until they are restored.
- Show Codex the hook's Node executable and document recovery when the agent
  shell has a different PATH or sandbox permissions.
- Let collaborators search original documents when local retrieval is unavailable.

## 0.17.2

- Fixed: a table written as raw HTML inside a Markdown file ranked below the same table written
  with pipes, because its `<tr>` and `<td>` tags counted toward the passage length. In a Finnish
  statute that holds five versions of a tax table, the search returned a superseded version
  first and one benchmark answer gave the old value. Table tags on raw HTML lines are now left
  out of the search text; the passage itself is returned unchanged. Indexes rebuild once.
- Benchmarks: a comparison with ripgrep-all, rgx, Recoll, QMD, bm25-search and bm25s was started
  and stopped after one run per tool, when every tool had used 1.3 to 5.7 times Doktimoi's tokens
  ([what was measured](benchmarks/claude/prereg-2026-12-10-windows/README.md)). The runner gained
  a Recoll adapter, and its audit accepts reads of tool output that Claude Code saved for the run.
- Fixed: a table cell with a backslash directly before a pipe (Word, OpenDocument and XML
  document tables) lost the backslash; other backslashes print as before.
- Hardening from code scanning: the XML comment pattern before a DOCTYPE and the embedding
  model name check no longer backtrack on crafted input, and an HTML comment closed with
  `--!>` is recognized as a comment.

## 0.17.1 – 2026-12-10

- `read` accepts a line range inside a CSV chunk, with or without `csv-lines`
  (`population.csv:csv-lines:5014-5019`, `gdp.csv:1-5`), and returns the chunk that holds it
  instead of "Unknown or obsolete chunk".
- On Windows the session-start text and reminders name the short `doktimoi` command, to be run
  with the Bash tool; PowerShell does not find it.
- The session-start text says that `files` replaces a Glob listing and that a folder of a few
  small files costs less to read directly.
- Fixed: files with lone CR line endings could not be read by line range or searched in exact
  mode, and a CRLF inside a quoted CSV field shifted the line count by one. Existing indexes are
  rebuilt (index format 34).
- Fixed: exact search, `read` and `--path` now match names and text typed in the other Unicode
  normalization form (NFC against NFD).
- Fixed: `read` with an absolute Windows 8.3 short-name reference, and `batch` JSON on stdin that
  starts with a UTF-8 BOM.
- Security: the approval hook no longer approves a command in which `\'` hides an option from its
  parser on Linux and macOS.
- Document lines that look like Doktimoi's own output (`[Extraction: ...]`, `other.md:1-3`, `Q2`)
  print with a leading backslash, so a poisoned document cannot forge tool notes or result headers.

## 0.17.0 – 2026-12-09

- A read of one reference gets the per-call output cap (6,000 tokens) by default, as a read of
  several references did. A range such as `file.md:1-200` no longer stops at 1,600 tokens with a
  Continue notice; `--budget` still lowers it.
- The CLI removes control characters (except tab and line breaks), Unicode tag characters and bidi
  overrides from everything it prints. Page and vertical-tab breaks from converted files become
  spaces.
- The hook adds its reminder when a shell command (`cat`, `Get-Content`, `gc`, `type`) prints a
  whole large or Office/PDF file of an indexed folder, as it already did for the Read tool.

## 0.16.1 – 2026-12-08

- Fixed: deleting many rows from the full-text index could overflow when reading the write result.

## 0.16.0 – 2026-12-07

- Own index on Node's built-in `node:sqlite` (FTS5, BM25) replaces QMD; QMD is no longer installed.
  Semantic search is an optional package installed only with consent. Older indexes are replaced.
- Inflection-robust search through a stem-key index (Finnish and other languages), with own light
  suffix strippers instead of vendored Snowball stemmers; dotted, slashed and versioned
  identifiers are searched whole.
- Query-focused passages from more ranked chunks, top chunks shown whole, repeated passages
  skipped; absent and rare query terms are reported.
- `files` lists only table and form fields and names each source's language.
- New formats: OpenDocument, RTF, legacy PPT and every Office variant, EPUB, email and mbox,
  Jupyter notebooks, WebVTT and SubRip, RST, AsciiDoc, LaTeX, Org, MediaWiki, Textile, DocBook,
  DITA, JATS, Akoma Ntoso; OCR of TIFF, BMP and GIF; JPEG 2000, JBIG2 and CCITT images in PDFs.
- PDF line and heading reconstruction, Word tables as pipe tables.
- SKILL.md shortened after an ablation; one multi-question search syntax and a bounded stop rule.

## 0.15.15 – 2026-12-05

- A Claude Code smoke test; agents use the short `doktimoi` command.

## 0.15.14 – 2026-12-05

- Network calls fail within 30 seconds and name the host.

## 0.15.13 – 2026-12-05

- `doktimoi` runs as a bare command in Claude Code; shorter prompt reminder.
- `tar` overridden to 8.1.3 for its symlink and PAX advisories.

## 0.15.12 – 2026-12-05

- `/doktimoi` slash commands; sessions and prompts near an index get a reminder.

## 0.15.11 – 2026-11-30

- Citations name the nearest heading; rare terms are kept; padded tables fit the budget.

## 0.15.10 – 2026-11-30

- Evidence is numbered in question order; `files` lists only real field labels.

## 0.15.9 – 2026-11-30

- A failed record question cites only the rows, layouts and paths it needs.

## 0.15.8 – 2026-11-30

- Copied passages collapse, Markdown tables are labelled, lookups stop cleanly at the cap.

## 0.15.7 – 2026-11-30

- Version used for the rerun of every Claude benchmark; no code change.

## 0.15.6 – 2026-11-30

- Fewer v1 rounds in everyday sessions.

## 0.15.5 – 2026-11-30

- Stronger session-start context: load the skill before using file tools.

## 0.15.4 – 2026-11-30

- `files` shows each folder's record field labels.

## 0.15.3 – 2026-11-30

- Generic v1 example; session start hints at `files`.

## 0.15.2 – 2026-11-30

- Record questions go to a single v1 request; OCR confidence reported for v1 record operands.

## 0.15.1 – 2026-11-30

- `files` command; record comparisons and dated editions run as v1 requests; Windows fixes;
  a LibreOffice conversion that exits without output is retried.

## 0.15.0 – 2026-11-29

- Versioned structured retrieval requests (v1); addressable records kept through conversion.

## 0.14.8 – 2026-11-23

- Auto mode (semantic matches only when keyword search finds no passage with every term).

## 0.14.7 – 2026-11-22

- Path-only citation fields respected; fewer checks of Office XML.

## 0.14.6 – 2026-11-22

- Exact scans stay within their byte and token budgets when many hits are requested.

## 0.14.5 – 2026-11-22

- Long explicit embedding builds resume; every document is checked as embedded.

## 0.14.4 – 2026-11-22

- Fixed clipped citations and workbook reads.

## 0.14.3 – 2026-11-16

- Dependencies updated to their latest versions.
