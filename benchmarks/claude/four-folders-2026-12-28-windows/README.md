# The four-folder comparison again, on Windows and with today's code

Written on 28 December 2026, before any run. The owner approved 28 agent runs that day, about $20 at list prices, to be made at once on the owner's Windows machine.
**State: no run is made yet.**

**Question.** Does the [comparison of 25 December](../four-folders-2026-12-31-linux/README.md) repeat? There the search with added passages (every call after the first also prints the best passages the session
was not shown) had 0 wrong answers of 300 against 10 of 300 for the development branch without them. `AGENTS.md` asks for a repeat before a gain in accuracy is claimed, and for agent runs on Windows before a release.

## What differs from the first comparison

- **The algorithm is today's development branch** (`5e10e0b6`), not the commit measured then (`8b57d17`). Since then: a short word finds its other forms, the passages of a file edited during the session are kept, the corrections of the
  code review of 28 December, and the better of two word scores in the search for added passages. A release would hold this code, so this is the code to measure. The other version is the same as then (`57d4d89`).
- **Windows 11** in place of Linux. Checkouts have CRLF line ends, as Git for Windows makes them.
- **The folders are no longer unused.** The places that the first comparison's runs missed were studied on 26 December, and the two first changes above followed that study. The questions and documents are unchanged. A gain here is therefore
  not a gain on material the code has never met, and the record says so wherever it gives the result.
- **Debriefs.** After a run with the plugin is measured, the runner shows its agent the key and asks what would have helped (`--debrief`). The reply costs tokens that no result counts, and it cannot change the answer. The first comparison
  had none.
- **A plain environment.** The runner is started from a Claude Code session, so `run.mjs` removes that session's variables (`CLAUDE…`) and every folder of `PATH` that holds another `doktimoi` launcher. An installed Doktimoi plugin is
  uninstalled for the time of the runs, as [`run-guide.md`](../../run-guide.md) asks.

Everything else is the same: the four folders and their 100 questions, three runs of each version in each folder (24) and one a folder with the agent's ordinary file tools (4), both versions side by side in every round and taking turns to be
first, three runs at a time, all 25 questions of a folder as one task, Claude Code 2.1.353, the runner's default model at medium effort, no embedding model. Each version builds its own indexes beforehand with its own code.

**Expected.** Fewer needed places never on screen, and as many or fewer wrong answers. Possible regressions: the changes since the first comparison lose a place that it showed; more tokens where the first answer already holds everything, as on
`course-fi` then (31% more); something that only Windows shows, such as paths, line ends or the size of what Claude Code prints.

## Rules

The rules are those of the first comparison, with the same limits, and the same script applies them: `node ../four-folders-2026-12-31-linux/judge.mjs result .`

1. **Tested:** at least 10 of the 12 algorithm runs printed added passages. If not, the idea was not tested.
2. **Not worse:** over 100 questions, the upper end of the one-sided 95% interval of the difference in wrong answers (questions drawn again within their folder) is below 1.5 points,
   and no folder has 3 or more additional wrong answers.
3. **Sees more:** fewer needed places are never on screen, by a sign-flip test over the questions, p at most 0.05.
4. **Tokens:** every algorithm run stays below the ordinary-file run of its folder. On average the algorithm uses at most 1.05 times the tokens of the development version, or it has fewer
   wrong answers; then the record explains where the added tokens go.

| Outcome | What it means |
|---|---|
| All four hold, and the algorithm has fewer wrong answers | The gain of the first comparison is repeated, on Windows and with today's code. Merging and releasing stay the owner's decisions |
| All four hold, with as many wrong answers | At least as accurate as the development version. The gain is not repeated |
| Only 2 fails, with fewer or as many wrong answers | Not shown either way: too few answers. Development goes on |
| 3 or more additional wrong answers, in all or in one folder | Not ready. The misses are studied, and changes are tested on other material |

Nothing is tuned on these runs. No run is left out unless its audit fails; a run cut off by a usage limit or by the runner's time limit is made again. All 700 answers are read without the version, also those the
checker accepts, and `key.json` stays closed until the verdicts are committed. The debriefs are read only after that.

**Known limits.** The judge is a session of the same kind as the one that wrote the code and the questions. The folders are not unused (above). Three runs a version and folder; one ordinary-file run a folder. A difference between the branches, not of the added
passages alone. 25 questions in one task are more than most people ask at once. The documents are fetched, not kept here, and can disappear; the hashes tell.

## To make the runs

```sh
D=benchmarks/claude/four-folders-2026-12-28-windows
J=benchmarks/claude/four-folders-2026-12-31-linux/judge.mjs
node $D/run.mjs prepare WORK   # checkouts, packages, documents, Claude Code, indexes; no agent
node $D/run.mjs run WORK       # the 28 runs; the same command goes on after a stop
node $J evidence $D            # what the rules need of each recording; then commit the run folders
node $J sheet $D               # then read review/sheet-*.md, fill review/verdicts.json, commit
node $J result $D
```

`WORK` is a folder outside the repository, with no space in its path. The recordings (`*.events.jsonl`) and the debriefs are not committed, because this repository is public and they hold long excerpts of documents without a stated
licence; `evidence.json` keeps what the rules need.
