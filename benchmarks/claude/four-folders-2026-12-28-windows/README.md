# The four-folder comparison again, on Windows and with today's code

Written on 28 December 2026, before any run. The owner approved 28 agent runs that day, about $20 at list prices, to be made at once on the owner's Windows machine.
**State: finished on 28 December 2026. All 28 runs were made that day and no audit failed. Three of the four rules hold; rule 3 fails narrowly.**

**Question.** Does the [comparison of 25 December](../four-folders-2026-12-31-linux/README.md) repeat? There the search with added passages (every call after the first also prints the best passages the session
was not shown) had 0 wrong answers of 300 against 10 of 300 for the development branch without them. `AGENTS.md` asks for a repeat before a gain in accuracy is claimed, and for agent runs on Windows before a release.

## Result

| | Algorithm | Development | Ordinary files |
|---|---:|---:|---:|
| Wrong answers | **0 of 300** | 8 of 300 | 25 of 100, all in one run (below) |
| Needed places never on screen, a run | **1.33** | 2.17 | not counted |
| Tokens a run | **254,000** | 309,000 | 1,538,000 |
| List price a run | $0.80 | **$0.68** | $1.31 |
| Tool calls a run | 5.9 | 7.8 | 29.8 |

| Rule | Result | |
|---|---|---|
| 1 Tested | 12 of 12 runs printed added passages | holds |
| 2 Not worse | Difference -2.7 points, upper limit -0.7 (below 1.5); no folder with more wrong answers | holds |
| 3 Sees more | 1.33 against 2.17 places, p 0.058 (limit 0.05) | **fails** |
| 4 Tokens | 0.86 times the development version (mean of the four folders; 0.82 of the total); every run below ordinary files | holds |

**By the table of outcomes written first, the gain is not repeated in full,** because its first row needs all four rules. The wrong answers repeat (0 against 8 here, 0 against 10 then, so 0 of 600 against 18 of 600 in both together),
and the places never on screen point the same way as then (1.25 against 2.33, p 0.023) but stay within chance at this size. What to make of it is the owner's decision.

| Folder | Wrong: algorithm, development, files | Places never on screen in three runs: algorithm, development | Tokens a run: algorithm, development, files |
|---|---|---|---|
| `course-fi` | 0, 0, 0 | 6, 9 | 201,000, 189,000, 596,000 |
| `ely-pdf` | 0, 2, 0 | 3, 5 | 231,000, 421,000, 3,045,000 |
| `word-fi` | 0, 2, 25 | 7, 8 | 394,000, 344,000, 714,000 |
| `business-office` | 0, 4, 0 | 0, 4 | 191,000, 282,000, 1,795,000 |

**Where the eight wrong answers came from** (four questions, reasons in [`review/reasons.json`](review/reasons.json)). Three of the four questions are the same as in the first comparison:

- **Five lacked a place that the added passages showed the algorithm** (bo-05 in all three runs, wf-20 in two). The algorithm's agents got the place of wf-20 from added passages in all three runs, and that of bo-05 in two and from a call's
  own answer in the third. This is the part that can be credited to the algorithm.
- **One lacked a place that the algorithm's agents got from a call's own answer** (bo-19). Agents ask differently from run to run.
- **Two had the text on screen** (ep-05 twice) and left out its second exception. This is chance as far as the recordings tell.

**Worse:** the list price a run is 17% higher although the tokens are fewer (16% then), because more of them are new text and fewer are read again from the cache. The algorithm used 6% more tokens on `course-fi`, where neither version had a
wrong answer, and 14% more on `word-fi`.

**The ordinary-file run of `word-fi` answered no question.** Its agent could not open the Word files: it tried `unzip`, `tar`, Node and PowerShell, which the runner does not allow, and never Python, which it allows and which the run of
`business-office` used 21 times. The task text does not name Python. The audit passed, so the run counts by the rules; its 714,000 tokens are a poor measure of what reading that folder with ordinary tools costs (1,661,000 on Linux). Rule 4
holds against it all the same.

**Reading.** Each sheet was read by one subagent that saw nothing but the sheet. The judge then read every answer a reader called wrong or unsure, still without the versions, and decided as the first comparison did: what the question
asks decides. The verdicts were committed (`20936bac`) before the key was opened. Fourteen borderline answers were counted correct, seven of each version; counted as wrong, the result would be 7 against 15. The reference of wf-01 is
incomplete, as then.

**What it does not show.** One judge of the same kind as the session that wrote the code and the questions. The folders are not unused. A difference between the branches, not of the added passages alone. Not Codex, not one question at
a time. The user's own rules load in both versions (`AGENTS.md`); one of them tells agents to follow Doktimoi's hints, and in 11 of the 12 runs on `word-fi` and `business-office` the agent then ran `inspect` for a partly read document,
which the hook does not approve, so that call was refused.

**Cost.** The 28 measured runs came to $23.05 at list prices ($9.63, $8.20 and $5.22). The 24 debriefs came to $21.39 more, about as much as a run each, because a resumed session reads its whole conversation again. No result
counts them, but the owner pays for them: say so before the next series.

**What the agents said afterwards** ([how to read debriefs](../../run-guide.md#debriefs-ask-the-agent-why-it-missed)): leads, not results. Ten of the twelve algorithm agents called the added passages useful, two mostly noise; five also named repeats
or passages off the subject among them. Raised by both versions alike: `read` stops at its limit and leaves references unread (16 of 24), the note on extraction is repeated on every excerpt (18), the hint to `inspect` a partly read
document was of no use (12), an excerpt stops before the deciding line (10). Nothing concerned Windows. Eighteen agents said the checker calls a right citation missing. That holds: `check-answers.mjs` gives "uncited" for 17 of 25
answers of `ely-pdf` and 19 of `word-fi`, whose file names hold spaces, on Linux as on Windows. The verdicts here come from reading, so the result does not depend on it.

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
