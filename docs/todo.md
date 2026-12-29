# Todo

Open improvements, most useful first. Each one describes a general case. Check it offline
first, then with paired runs on a corpus that did not suggest it, as `AGENTS.md` requires.

## State on 28 December 2026

- **Corrected on 28 December:** the 26 faults of the code review, the test that had failed GitHub's Windows tests since 26 December, and faults A and B of the added passages ([`code-review.md`](code-review.md#corrected-on-28-december-2026),
  [`stop-rule-plan.md`](stop-rule-plan.md#the-patch)).
- `main` contains the released 0.21.0. The development snapshot at `0ca8f67e` includes text recognition, diagrams, code inside documents, the replay tools, optional semantic search and passages added to later calls.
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

The development checkout addresses three problems found in the recordings. Verify the effect on answers in the next Office comparison.

- An incomplete source used to trigger an `inspect` hint. Eleven of twelve Office runs tried this unapproved command. The message now reports incomplete indexing without asking for another command.
- The answer checker now recognizes complete manifest names containing spaces and punctuation. This avoids false alarms on `ely-pdf` and `word-fi`. Check any remaining missing citations against the actual source.
- The ordinary-file prompt now supplies only the document location and task. Recheck both arms with identical tasks. Older controls included tool examples, and some Office tasks suggested an XML reader.
- From the debriefs only, both versions alike: `read` stops at its limit and leaves references unread (16 of 24 runs); the note on extraction is repeated on every excerpt (18); an excerpt stops before the deciding line (10).

## Excerpts and read hints

- An excerpt can start in the middle of a section, just below the sentence that states the default. The
  agent then needs one more read (node-api question na-01, seen in debriefs; the answers were right).
- An answer shows the value of a camelCase setting the question asks for. PascalCase settings and
  command-line flags such as `--max-retries` do not get it yet.
- An excerpt can end at a line that introduces a list or a code example it does not show.
- Two paragraphs can describe a boundary differently. [Keeping the preceding paragraph](search-experiments.md#context-at-a-markdown-paragraph-boundary)
  works in some prose batches. The earlier condition can still be lost when there are few
  headings to shorten. Check both wordings and the lines that support them in paired runs.
- A proposed `read` is not a displayed passage. Check unsupported citations separately from
  answer accuracy, especially when the question asks about something absent from the source.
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
- The original Go comparison missed the final fallback in four of ten answers to go-16. The [later-call experiment](search-experiments.md#finding-exceptions-in-a-different-section-28-december-2026) recovers missing cases on replay. Watch for displacement of other details, especially go-11 and na-13, and check answers as well as what was printed.
- A summary may name fewer options than the sections that follow it. Check [the later definitions](search-experiments.md#lists-that-omit-later-definitions) against the full list and its cited lines. An exact match on the summary alone can hide a missing option.

## Records

- Case-insensitive join keys.
- A `ratio` of two lookups.
- Verify that agents use `files` for named columns and joins, while questions about named subjects start with a prose batch.

## Comparisons still needed on the development checkout

- Claude Code on Windows, and on Linux the Finnish statutes, PDF and Office, and open-records tasks.
- A publishable comparison of the explicit Codex skill on the larger archived tasks with verified session isolation.
- Any agent session on macOS (CI runs the unit tests there).
- The section metadata line (added, changed and deprecated versions) on a second corpus.
