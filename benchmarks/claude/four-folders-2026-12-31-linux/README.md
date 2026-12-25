# The algorithm against the development branch on four unused folders

Written on 25 December 2026, before any run. The owner approved 28 agent runs, first for after the weekly usage limit resets on 31 December 2026,
03:00 UTC, and later the same day, before any counted run, to be started at once and to go on until the limit is reached. The rest follows after the reset.
**State: prepared. No counted run made; see the note on a trial below.**

**Question.** Is the search of `claude/session-coverage` (the first answer is today's; every later call also prints the best passages the session was not shown) at least as accurate as the
development branch's search on folders like the owner's: long Finnish Markdown files, PDFs, Word and Excel?

## Setup

| Folder | Content | Questions | Needed places |
|---|---|---:|---:|
| [`course-fi`](../../corpora/course-fi/README.md) | 57 long Finnish Markdown files | 25 | 40 |
| [`ely-pdf`](../../corpora/ely-pdf/README.md) | 70 Finnish PDFs, 600 pictures read | 25 | 35 |
| [`word-fi`](../../corpora/word-fi/README.md) | 52 Finnish Word documents | 25 | 34 |
| [`business-office`](../../corpora/business-office/README.md) | 197 English files, mostly Excel and Word | 25 | 36 |

- **Versions:** the plugin of `8b57d17` (`algorithm`) and of `57d4d89` (`development`), both run by the runner of `8b57d17`. Besides the added passages the first also reads code and
  diagrams in documents better, so a difference is a difference of the branches, not of the algorithm alone.
- **Runs:** three of each version in each folder (24), and one a folder with the agent's ordinary file tools (`files`, 4). The versions stand side by side in every round and take turns to
  be first; three runs at a time. All 25 questions are one task. Claude Code 2.1.353, the runner's default model at medium effort, no embedding model.
- **Indexes** are built beforehand, because reading the PDFs' pictures takes about 24 minutes. Each version indexes with its own code. Here both started from one set of picture readings,
  which is allowed because the text reader is the same in both: with it the second index took under 5 minutes.

**Expected.** Fewer needed places never on screen, and as many or fewer wrong answers. Possible regressions: agents stop sooner because they trust the added passages, and more tokens
where the first answer already holds everything, as on [`rust-reference`](../rust-reference-2026-12-25-linux/README.md).

## Rules

Accuracy decides. `judge.mjs result` applies these:

1. **Tested:** at least 10 of the 12 algorithm runs printed added passages. If not, the idea was not tested.
2. **Not worse:** over 100 questions, the upper end of the one-sided 95% interval of the difference in wrong answers (questions drawn again within their folder) is below 1.5 points,
   and no folder has 3 or more additional wrong answers.
3. **Sees more:** fewer needed places are never on screen, by a sign-flip test over the questions, p at most 0.05.
4. **Tokens:** every algorithm run stays below the ordinary-file run of its folder. On average the algorithm uses at most 1.05 times the tokens of the development version, or it has fewer
   wrong answers; then the record explains where the added tokens go. The owner's decision: tokens may rise for a good reason.

| Outcome | What it means |
|---|---|
| All four hold | At least as accurate as the development version on such folders. It becomes the first choice; merging and releasing stay the owner's decisions |
| Only 2 fails, with fewer or as many wrong answers | Not shown either way: too few answers. Development goes on |
| 3 or more additional wrong answers, in all or in one folder | Not ready. The misses are studied, and changes are tested on other material |

**Chance to pass rule 2,** computed beforehand: 88% if the algorithm halves the errors, 39% if both are equal. A failure is therefore not proof of a loss, and a pass is not proof of a gain.

Nothing is tuned on these runs. No run is left out unless its audit fails; a run cut off by a usage limit is made again. All 700 answers are read without the version, also those the
checker accepts, and `key.json` stays closed until the verdicts are committed.

**Known limits.** The judge is the session that wrote the code and the questions. Three runs a version and folder; one ordinary-file run a folder. One operating system. 25 questions in one
task are more than most people ask at once. The documents are fetched, not kept here, and can disappear; the hashes tell.

## Note: a trial that started real agents by mistake

On 25 December, after the rules were committed (`157ae1f`), the start of a run was to be tried with a stand-in program instead of Claude Code. The runner puts the folder of its own Node first
on `PATH`, where another `claude` was installed, so real agents (Claude Code 2.1.358) started on `course-fi`: one run with each version, and one with ordinary files that was stopped
after seconds. About $1.20 at list prices, before the time the owner had approved. **None of them counts**, and they are not kept here. Seen from them: tokens and cost, the lengths of the outputs, and the
algorithm's answer to cf-01.

It led to two corrections before the versions were frozen. `run.mjs` now starts the pinned Claude Code beside its own copy of Node and checks its version first.
And the algorithm (`8b57d17`) counts what Claude Code shows in bytes: Finnish text of 29,440 characters took 30,305 bytes and was moved to a file, so the agent got a file name and
opened the file with `sed`, which fails the audit. English folders cannot show this fault. No answer or missing place played a part in the correction.

## To make the runs

```sh
D=benchmarks/claude/four-folders-2026-12-31-linux
node $D/run.mjs prepare WORK   # checkouts, packages, documents, Claude Code, indexes; no agent
node $D/run.mjs run WORK       # the 28 runs; the same command goes on after a stop
node $D/judge.mjs evidence     # what the rules need of each recording; then commit the run folders
node $D/judge.mjs sheet        # then read review/sheet-*.md, fill review/verdicts.json, commit
node $D/judge.mjs result
```

**To go on elsewhere:** the same commands on a fresh checkout. `run` skips the committed runs and makes the rest. Do not run it in two places at once. Start `sheet` only when all 28 are there.
The recordings (`*.events.jsonl`) are not committed, because this repository is public and they hold long excerpts of documents without a stated licence; `evidence.json` keeps what the rules need.

`WORK` is a folder outside the repository. `judge.mjs` was tried on the ten recorded Rust runs and gave their recorded counts (2 and 4 wrong of 125).
