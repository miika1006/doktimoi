# Going on in another session

What a new session needs besides `AGENTS.md`, as of 29 December 2026.
Remove this file at the release.

## Goal

Agents should find the relevant details in a folder of documents at least as reliably as with their own file tools, using fewer tokens. A lost detail is worse than a used token.

## The owner's decisions

- **The algorithm** (added passages that the session was not shown, `leftovers.mjs`) stays in development until it is the best choice. A failed comparison is no reason to stop it.
- **Accuracy decides.** Tokens may rise for a good reason, must stay below ordinary file tools, and the rise is explained (`AGENTS.md`).
- **Few general mechanisms.** No hand-set rules one after another, and nothing tuned on the documents or runs that judge it. An idea is tested with numbers before it is dropped.
- `main` is not changed. No pull request, merge or release without asking.
- Keep features intact. Obtain consent before downloading or enabling an embedding model.
- Treat earlier release exceptions as open until fixed or accepted again.
- Debrief every plugin benchmark with a question key. Check leads from the replies against the recordings.
- Use only project material in the repository. Keep raw runs outside the checkout until reviewed for privacy. Exclude machine paths, personal documents, private sessions and statistics derived from them.
- Use the repository's `AGENTS.md` for the testing and release criteria. Personal permissions and local setup belong outside the repository.

## Where things are

| Subject | File |
|---|---|
| Branches, open decisions, open improvements | [`todo.md`](todo.md) |
| Code review of the whole skill, 28 December: the faults, how each was corrected, what is still open | [`code-review.md`](code-review.md) |
| Every search experiment with its numbers | [`search-experiments.md`](search-experiments.md) |
| The added passages: what was tried and dropped, how to test a change | [`stop-rule-plan.md`](stop-rule-plan.md) |
| Free tests on recorded runs, debriefs, continued runs | [`benchmarks/replay/README.md`](../benchmarks/replay/README.md) |
| How to make agent runs, step by step | [`benchmarks/run-guide.md`](../benchmarks/run-guide.md) |
| Text recognition: design and measurements | [`better-ocr-plan.md`](better-ocr-plan.md) |
| Semantic search: design and measurements | [`meaning-search-plan.md`](meaning-search-plan.md) |
| How agents word their searches: free tests (no better instruction found), and the plan of an agent test | [`instruction-test-plan.md`](instruction-test-plan.md) |

## State

- **Baseline.** `0ca8f67e` is the development snapshot for this handoff. The released version is 0.21.0.
- The development snapshot passed its Windows and Linux test suites and the nine CI jobs. Recheck the checkout after any local changes.
- **Measured with Claude Code and the plugin on four benchmark folders**

| | Added passages | Branch before them | Ordinary file tools |
|---|---:|---:|---:|
| [25 December, Linux](../benchmarks/claude/four-folders-2026-12-31-linux/README.md): wrong answers | 0 of 300 | 10 of 300 | 1 of 100 |
| Tokens a run | 225,000 | 271,000 | 1,409,000 |
| [28 December, Windows, that day's code](../benchmarks/claude/four-folders-2026-12-28-windows/README.md): wrong answers | 0 of 300 | 8 of 300 | 0 of 75, and one run that opened no Word file |
| Tokens a run | 254,000 | 309,000 | 1,538,000 |

  The first passed all four of its rules. **The repeat holds three of four:** the rule on needed places never on screen fails narrowly (1.33 against 2.17 a run, p 0.058 with a limit of 0.05), because only 12 of 100 questions have such a
  place and two of them went the other way. By the outcomes written before the runs the gain is not repeated in full; what to make of it is the owner's decision. Every run with the skill used fewer tokens than the run without it. The
  folders were no longer unused in the repeat.
- The four-folder comparison predates the current changes. Review its Windows repeat separately.
  The larger archived tasks are measured with Claude Code on Linux (30 December); Codex still needs the comparison.
  Check macOS and compare the released plugin on those four folders separately.
  Semantic search is off by default. Its [25 December trial](meaning-search-plan.md#agent-runs-of-25-december-not-passed) did not pass.

## Next

1. Keep the four-folder repeat and any new release comparison separate. The owner decides the release.
2. Check the [exception retrieval experiment](search-experiments.md#finding-exceptions-in-a-different-section-28-december-2026) and [adjacent paragraphs](search-experiments.md#context-at-a-markdown-paragraph-boundary) in fresh paired runs. Review Go and Node answers for any details displaced by another paragraph. Check what the host actually displayed, including truncated tool results.
3. Check the [Office fixes](todo.md#leads-of-the-repeat-on-windows-28-december) in the next paired Office run. Keep the existing approval boundary.
4. The [release runs of 30 December](todo.md#release-runs-of-30-december-2026) with Claude Code on Linux are recorded. Codex runs of the same tasks do not pass (`todo.md`).
   **Before a release:** the release checks of `AGENTS.md` with the code to be released: at least five pairs a task, total and median tokens below ordinary files on every task, lost pairs explained, misses reviewed by hand. Then the root README against the code, one
   What's new section, and the three version files.
5. **The added passages:** [`stop-rule-plan.md`](stop-rule-plan.md), from its step 3. A stop rule and several changes of the ranking were tested and dropped, so do not try them again. Write the questions of a new folder before any
   search; the four folders no longer count as unused.
6. The [first-search experiment](first-search.md) led to shared instructions. Check the
   session guidance and skill together when repeating plugin trials. Earlier results
   used different wording. Review the [remaining suggestions](code-review.md#corrected-on-28-december-2026)
   before making further changes.

## Going on with Codex

- **Start.** Read this file and `todo.md` in the working branch.
- **Check first:** `npm ci --prefix plugin/skills/doktimoi`, then `node --test`. On Windows use Git Bash; PowerShell changes the quotes in commands.
- The runner starts the selected host itself. Write raw results to a private directory outside the checkout. The `benchmarks/claude/` and `benchmarks/codex/` directories hold reviewed project evidence only.
- **The plugin arm exists for Claude Code only** (`--arm plugin`). It loads `plugin/` with its hooks. For [Codex](../benchmarks/run-guide.md#r4-codex), disable installed skills and hooks in both arms. Only the treatment reads the checkout's skill file (`--arm doktimoi`).
- **Before Claude runs with the plugin**, follow the [isolation checks](../benchmarks/run-guide.md#p-preflight). Get permission before changing any installed plugin.
- **Reading answers blind:** `judge.mjs sheet` writes the answers without their version. On 28 December each sheet was read by a subagent that saw only the sheet, and the judge then read every answer called wrong or unsure. Do the
  same with separate sessions that are given the sheet alone, and commit the verdicts before `key.json` is opened.
- **Recordings.** The four-folder runs use public benchmark documents. Raw recordings and debriefs contain excerpts and stay outside Git. Only the recorded evidence in the repository is available in a fresh checkout.
