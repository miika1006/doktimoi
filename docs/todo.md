# Todo

Open improvements, most useful first. Each one describes a general case. Check it offline
first, then with paired runs on a corpus that did not suggest it, as `AGENTS.md` requires.

## Excerpts and read hints

- Some `partial ... read` hints point at a range unrelated to the question, or at the start of a
  series instead of the year asked for.
- A table can be cut off after its heading or introduction.
- When a newer page changes a date that two shown excerpts agree on, only the read hint names it.
- The `X defined at` pointer names one of several matching names, so agents take it for a side note.

## Ranking

- When a question asks about a change history, rank the sibling section whose metadata has
  `changes:` higher.
- Pages that exist in two languages take two places in the results.
- When an appendix lists several versions, mark the one in force.
- A clause that adds an exception to a behaviour described on another page can stay out of the
  results. Known gap: go-docs question go-16 ("error when no proxy is left").

## Records

- Case-insensitive join keys.
- A `ratio` of two lookups.
- Make agents start from `files` in a folder of records.

## Not measured on the 0.21.0 search code

- Claude Code on Windows, and on Linux the Finnish statutes, PDF and Office, and open-records tasks.
- Codex on the larger benchmark tasks.
- Any agent session on macOS (CI runs the unit tests there).
- The section metadata line (added, changed and deprecated versions) on a second corpus.
