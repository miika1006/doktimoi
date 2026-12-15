# Changelog

Notable changes per version, newest first. Measured results are in [benchmarks](benchmarks/README.md).
Versions before 0.14.2 predate the skill's `package.json` and are in the git history only.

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
