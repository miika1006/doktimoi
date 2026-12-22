# Todo

Open improvements, most useful first. Each one describes a general case. Check it offline
first, then with paired runs on a corpus that did not suggest it, as `AGENTS.md` requires.

## Next

- **Split a batch of more than 20 questions.** `batch` takes at most 20 `--ask` questions. It refuses a
  longer list and asks for the rest as a second batch in the same round. Most agents send that
  batch in a later round instead, as the plugin debriefs of 22 December 2026 show. Accept the
  longer list and split it inside the CLI; `proseRequests` in `requests.mjs` already splits it for
  the hook's check. Decide how the output cap (6,000 tokens, 20,000 bytes) applies, so that later
  questions do not lose their evidence.

## Excerpts and read hints

- Some `partial ... read` hints point at a range unrelated to the question, or at the start of a
  series instead of the year asked for.
- A table can be cut off after its heading or introduction.
- An excerpt can start just after the sentence that holds the default value.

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
