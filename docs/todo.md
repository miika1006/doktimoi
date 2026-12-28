# Todo

Open improvements, most useful first. Each one describes a general case. Check it offline
first, then with paired runs on a corpus that did not suggest it, as `AGENTS.md` requires.

## State on 28 December 2026

- **Corrected on 28 December:** the 26 faults of the code review, the test that had failed GitHub's Windows tests since 26 December, and faults A and B of the added passages ([`code-review.md`](code-review.md#corrected-on-28-december-2026),
  [`stop-rule-plan.md`](stop-rule-plan.md#the-patch)).
- **Branches.** `main` is the released 0.21.0. `claude/nifty-knuth-l0fz2b` is the development branch and holds everything else: the new text recognition, diagrams, code inside documents, the free
  test tools, optional semantic search and the algorithm (passages the session was not shown). `claude/meaning-search` and `claude/session-coverage` were merged into it and hold nothing of their own.
- **The algorithm** passed its comparison on four unused folders, 28 agent runs: [all four rules hold](../benchmarks/claude/four-folders-2026-12-31-linux/README.md). **The repeat of 28 December, on Windows with that day's code, holds three of the four**
  ([record](../benchmarks/claude/four-folders-2026-12-28-windows/README.md)): 0 wrong answers against 8 and fewer tokens, but the places never on screen (1.33 against 2.17 a run) miss their limit, p 0.058 against 0.05.
- **Waiting for the owner:** the release, what to make of the repeat, and whether the reminder to run `unread` stays automatic. Before a release the go-16 gap below must be fixed. Nothing accepted for an earlier release is accepted in this development version (the owner, 28 December 2026): each known gap is open until it is fixed or accepted anew.
- One damaged Word file stops the indexing of a whole folder in the released 0.21.0. It is corrected on the development branch.
- The added passages fill their room even when nothing fits, which costs tokens where the first answer already holds everything (31% more on the Finnish Markdown folder of that comparison). A stop rule and changes of the ranking were tested and dropped; what could still help: [`stop-rule-plan.md`](stop-rule-plan.md).

## Faults found in the code review

All 26 are corrected. What the corrections left open, from [`code-review.md`](code-review.md#corrected-on-28-december-2026):

- The first word of a query is never split into its parts when lines are chosen (`select.mjs:202`). A correction changes scores, so try it on the free bench first.
- Git still reads the folder's own `.git/config`, which can name a file on another computer. Closing it means listing the files without Git.
- The size check of `.docx` and `.xlsx` believes the sizes the archive states.
- The passages of a locked file leave the index until it can be read. Keeping them while the file's size and time are unchanged would be kinder, and would show text that cannot be checked against the file.
- The hook approves `--ask` batches up to 16 KiB; about forty questions of 200 characters ask the user.
- Folder names in the session note are not in quotes, and `SKILL.md` says nothing about the passages added to later calls. Both change texts that agents were measured with, so they wait for agent runs.
- A heading link in `retrieve.mjs` is not decoded as in `references.mjs`; an MCP reference that starts with `-` fails; some title patterns of AsciiDoc and Org may be slow on long runs of spaces.

## The draft check

- Four of five agents kept their draft in Claude Code's scratch folder and got an approval prompt ([runs of 25 December](meaning-search-plan.md#agent-runs-of-25-december-not-passed)). Since 28 December the hook approves a
  draft there too. Whether agents now run the check without a prompt has not been measured.

## Leads of the repeat on Windows, 28 December

Seen in the call logs or the checker, so more than a debrief's word. None is corrected.

- **The hint to `inspect` a partly read document leads to a refused call.** The hook does not approve `inspect`, and an agent told to follow Doktimoi's hints runs it: 11 of the 12 runs on the two Office folders lost a call this way,
  in both versions alike. Either the hook approves `inspect` when it only reads (a widened case needs its test), or the hint names a command that is approved.
- **`check-answers.mjs` calls a citation missing when the file name holds a space:** "uncited" for 17 of 25 answers of `ely-pdf` and 19 of `word-fi`, on Linux as on Windows. Comparisons that read the answers are not affected; a screen
  that trusts the checker is.
- **The ordinary-file arm cannot open Word files on Windows unless the agent thinks of Python,** the only program the runner allows it for that. One of two such runs answered nothing. The task text could name it, for both systems alike.
- From the debriefs only, both versions alike: `read` stops at its limit and leaves references unread (16 of 24 runs); the note on extraction is repeated on every excerpt (18); an excerpt stops before the deciding line (10).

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
