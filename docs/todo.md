# Todo

Open improvements, most useful first. Each one describes a general case. Check it offline
first, then with paired runs on a corpus that did not suggest it, as `AGENTS.md` requires.

## Excerpts and read hints

- An excerpt can end at a line that introduces a list or a code example it does not show.
- Several excerpts of one PDF page or Office passage print under the same reference, the whole
  passage's `extracted-lines` range. Naming each excerpt's own lines, as Markdown does, would let an
  agent cite and reread the right part.
- `read` cuts the passage that no longer fits in the middle of a word. `Continue` recovers the line,
  but a cut at a line or sentence end would read better.
- When an exact identifier also occurs in another section, the answer does not say so. An agent that
  asked for a constant's description missed its value in another table of the same page.
- Measure in paired runs whether one extra search for an exception, before an answer states a general
  rule, finds more exceptions without costing simple lookups tokens.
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
