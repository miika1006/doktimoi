# Todo

Open improvements, most useful first. Each one describes a general case. Check it offline
first, then with paired runs on a corpus that did not suggest it, as `AGENTS.md` requires.

## State on 25 December 2026

- **Branches.** `main` is the released 0.21.0. `claude/nifty-knuth-l0fz2b` is the development branch and holds everything else: the new text recognition, diagrams, code inside documents, the free
  test tools, optional semantic search and the algorithm (passages the session was not shown). `claude/meaning-search` and `claude/session-coverage` were merged into it and hold nothing of their own.
- **The algorithm** passed its comparison on four unused folders, 28 agent runs: [all four rules hold](../benchmarks/claude/four-folders-2026-12-31-linux/README.md). A repeat has not been made.
- **Waiting for the owner:** the release, and whether the reminder to run `unread` stays automatic. Before a release the go-16 gap below must be fixed or accepted, and agent runs made on Windows.
- One damaged Word file stops the indexing of a whole folder in the released 0.21.0. It is corrected on the development branch.
- The added passages fill their room even when nothing fits, which costs tokens where the first answer already holds everything (31% more on the Finnish Markdown folder of that comparison). A stop rule and changes of the ranking were tested and dropped; what could still help: [`stop-rule-plan.md`](stop-rule-plan.md).

## Excerpts and read hints

- An excerpt can start in the middle of a section, just below the sentence that states the default. The
  agent then needs one more read (node-api question na-01, seen in debriefs; the answers were right).
- An answer shows the value of a camelCase setting the question asks for. PascalCase settings and
  command-line flags such as `--max-retries` do not get it yet.
- An excerpt can end at a line that introduces a list or a code example it does not show.
- `read` cuts the passage that no longer fits in the middle of a word. `Continue` recovers the line,
  but a cut at a line or sentence end would read better.
- When an exact identifier also occurs in another section, the answer does not say so. An agent that
  asked for a constant's description missed its value in another table of the same page.
- Measure in paired runs whether one extra search for an exception, before an answer states a general
  rule, finds more exceptions without costing simple lookups tokens.
- The `X defined at` pointer names one of several matching names, so agents take it for a side note.

## Ranking

- When a question asks about a change history, rank the sibling section whose metadata has
  `changes:` higher.
- Pages that exist in two languages take two places in the results.
- When an appendix lists several versions, mark the one in force.
- A clause that adds an exception to a behaviour described on another page can stay out of the
  results when the ask uses other words than that page. Known gap: go-docs question go-16 ("error when
  no proxy is left"), complete in 6 of 10 runs in two series. Every agent
  that missed it had put "fallback" or "falls back" in its ask, words the deciding passage lacks.

## Records

- Case-insensitive join keys.
- A `ratio` of two lookups.
- Make agents start from `files` in a folder of records.

## Not measured on the 0.21.0 search code

- Claude Code on Windows, and on Linux the Finnish statutes, PDF and Office, and open-records tasks.
- Codex on the larger benchmark tasks.
- Any agent session on macOS (CI runs the unit tests there).
- The section metadata line (added, changed and deprecated versions) on a second corpus.
