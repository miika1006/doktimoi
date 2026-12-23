# Plan: a simple core for Doktimoi

Status: steps 1 to 3 are done, 23 December 2026. Search changes are frozen. On the branch
`claude/simple-core` plain `batch` questions use the simple search ([result](#result)). Every other
request, and `main`, still use today's. Nothing is removed yet. Next is step 4, the agent runs.

Doktimoi saves tokens because an agent asks everything in one call and gets short cited passages
back. The search behind that call has grown from 1,139 lines (0.17.1) to 2,022, and that growth
moved the evidence in an agent's first answer from 63% to 65%. This plan builds a search of at most
400 lines, lets agent runs decide between the two, and removes the tuned code if the simple one is
as good. On a tie the smaller code wins.

## Resuming work

```sh
git fetch origin claude/simple-core && git switch claude/simple-core
npm ci --prefix plugin/skills/doktimoi
```

Start Claude Code in the checkout and prompt:

> Read docs/simple-core-plan.md and continue from the first open step. Work in English; give only
> the final summary in Finnish.

- [x] Step 1: freeze search changes (owner, 23 December 2026; today's search is `e3770d6`)
- [x] Step 2: build the simple search ("Answer plain batch questions with the simple search")
- [x] Step 3: add a corpus nobody has searched ("Add a sealed SQLAlchemy corpus for the agent runs")
- [x] Step 4: decide with agent runs ([result](#third-result-close-except-for-one-point): close, but one point missed; the owner decides)
- [ ] Step 5: remove what the result makes unnecessary
- [ ] Step 6: release

Tick a step and add its commit here when it is done.

## Why

### What earns its place

Recorded Claude Code runs on Linux, five pairs per task:

- In all 45 pairs over nine tasks Doktimoi used fewer tokens than ordinary file tools, 27.9 million
  against 5.9 million together (−79%).
- Rounds explain 90% of the variation in tokens (110 runs, about 41,000 tokens per round). On the
  largest tasks they fell from 23–28 to about 5.
- Telling the file-tool agent to send its calls together saved only 2.6% (Windows, 0.17.0). The
  saving comes from one call that answers every question, not from parallel calls.
- Accuracy is at its ceiling in several tasks. Checked by hand, file tools got 100 of 100 answers
  right on both node-api and mixed-notes, and Doktimoi 200 of 200 and 199 of 200. Better ranking has
  no accuracy left to win there.

### What shows little or no effect

An untuned prototype ([Appendix A](#appendix-a-the-prototype), 68 lines) on top of Doktimoi's own
converters, against today's search under the same output caps. The number is the share of expected
source passages visible in the first answer ([Appendix B](#appendix-b-how-the-numbers-were-measured)):

| Questions as sent | Questions | Simple | Today | Difference in points (95% interval) |
| --- | ---: | ---: | ---: | ---: |
| Agents' own asks, replayed from recorded runs | 99 | 57.1% | 59.5% | −2.4 (−10.5 to +5.7) |
| Question sentences, all in one batch | 127 | 50.0% | 38.6% | +11.4 (+3.1 to +19.7) |
| Question sentences, one per call | 127 | 73.4% | 65.5% | +7.9 (+1.2 to +15.0) |
| Hand-picked keywords, one per call | 127 | 76.9% | 80.1% | −3.1 (−9.4 to +3.1) |

- **The tuning fits its corpora.** On agents' own asks today's search leads clearly only in go-docs
  (65% against 52%) and node-api (78% against 60%), whose runs prompted the changes of 22 December.
  The simple search is ahead in fi-law, pdf-office and mixed-notes.
- **The big steps were not ranking.** Plugin tokens fell on node-api and go-docs when the batch hint
  was reworded, when one batch took 40 questions and when the skill told agents to use the
  question's own words. On Kubernetes and mixed-notes they stayed flat through all changes. These
  changes were bundled, so this rests on timing alone.
- **Noise is about 10%.** Two identical arms of five runs differed by that much, so five runs cannot
  show a ranking change that is worth less.
- **Semantic search made no answer more accurate** in its benchmarks, and the README already
  advises against it.
- **Agents use little of the surface.** In 80 recorded plugin runs they called `batch --ask`,
  `read`, `files` and a few JSON record requests: never `search`, exact mode or `--where`.

### What this evidence does not show

- It covers the first answer only. Agents recover from a weak one with another round, which costs
  tokens. Only step 4 measures that.
- The first prototype's rules were fixed before any result was seen. Three additions came after:
  the missing-word line, the `read` hint and identifiers as phrases. They moved the shares by 1–3
  points, two up and two down. This is not a blind test; the new corpus in step 3 is.
- The benchmark tasks ask 20–26 things at once. Real use may be one to three, where the saving is
  probably smaller. Step 4 measures that too.

## The simple core

What it must do. Everything else has to prove that it removes a round or protects an answer.

1. Turn documents into text with line or page references (PDF, Office, images, e-mail and the
   rest). Unchanged: this is what an agent's own Grep cannot do.
2. Take up to 40 questions in one `batch`, under today's caps: 6,000 tokens and 20,000 bytes, above
   20 questions 8,400 and 28,000, and at most 1,600 tokens per question.
3. Give every question its best passage before any question gets a second one.
4. Print each passage as whole lines under its section heading, with a reference `read` returns
   unchanged. A passage cut from the middle of a table repeats the table's header row.
5. Give each question one status line: its passages, a `read` hint for the best passage that did not
   fit, and the words found in no source. A word is missing only when no text holds it as typed.
6. Keep `[Extraction: ...]`, `[Visual: ...]`, the note on files that failed or are unsupported, and
   `guardMarkup`, which stops a document from imitating tool output.
7. Keep `read`, `files`, `status`, `--path`, `--exclude`, automatic refresh and the approval of
   read-only commands.

Limits that keep it simple:

- At most 400 lines for cutting, searching and packing together.
- No word lists, no per-language rules and no special case for a document type.
- Its only numbers: passage size (600 UTF-8 bytes), candidates per question (10), the
  word-beginning rule (words of five or more letters leave the last three free) and the caps.
- SKILL.md at most 4,000 characters (now 5,185).

## Step 1: freeze

Frozen by the owner on 23 December 2026. Until step 4 has decided, ranking and excerpts change only to
correct a wrong result: a false claim, a wrong reference, an exceeded cap. The ideas in
[todo.md](todo.md) wait.

**"Today's search" is the development branch at `e3770d6`, not `main`.** The owner asked whether `main`
(`80ac8c8`, 0.21.0) is the better reference, because the development branch has open work. It is not:

- Only the search may differ. This branch contains the whole development branch, so both arms share its
  other changes: 40 questions in a batch, the skill text, long HTML tables in parts. Against `main` a win
  could come from those.
- The development branch is the harder opponent. It finds what `main` finds, or slightly more, and used
  fewer tokens in all four tasks recorded with both:

  | | `main` | Development | Simple |
  | --- | ---: | ---: | ---: |
  | Evidence in the first answer: agents' own asks | 66.5% | 68.1% | 67.8% |
  | Question sentences together | 45.3% | 45.7% | 61.4% |
  | One question sentence per call | 65.5% | 65.5% | 71.0% |
  | Keywords, one question per call | 80.1% | 80.1% | 77.3% |
  | Tokens per recorded run: Kubernetes | 182,911 | 180,907 | |
  | go-docs | 183,289 | 173,978 | |
  | node-api | 106,669 | 95,476 | |
  | mixed-notes | 159,181 | 148,835 | |

  Evidence as in [Appendix B](#appendix-b-how-the-numbers-were-measured), but with lists in groups of 12,
  because `main` takes at most 20 questions per call. Runs: ten per task, five for `main` except node-api.
- Nothing in it is half done. Every change has tests, its last code change was measured, and CI passes on
  Linux and Windows. What is open are ideas.

`main` is shown in the comparison on [the old corpora](#the-old-corpora) with its recorded runs.

Still useful from the owner: a look at real use. `doktimoi status "<folder>" --usage` shows the calls; this
shows how many questions a batch holds (the log has no query text). If most hold one to three, the
one-question runs of step 4 matter most.

```sh
node -e 'const n={};for(const l of require("fs").readFileSync(process.argv[1],"utf8").trim().split("\n")){const r=JSON.parse(l);if(r.command==="batch")n[r.questions]=(n[r.questions]??0)+1}console.log(n)' "<folder>/.doktimoi/usage.jsonl"
```

## Step 2: build the simple search

Replace only what `batch` returns for plain questions, and delete nothing yet. SKILL.md, hooks,
server and record lookups stay identical to the baseline, so step 4 measures the search alone.

| File | Change |
| --- | --- |
| `scripts/passages.mjs` (new) | cut sections to passages, search, pack: Appendix A |
| `scripts/store.mjs` | a full-text table for passages, written and deleted where `chunks_fts` rows are |
| `scripts/doktimoi.mjs` | in `retrieve()`, questions without `lookup`, `compare`, `editions`, `where` or `refs` use the new search and print through `renderRetrieval`; bump `converterVersion` |
| `tests/passages.test.mjs` (new) | the tests below |

The prototype lacks these, and the build needs them: incremental updates, `--path` and `--exclude`
applied before the ten-candidate limit, table headers, warnings and coverage, today's status words
(`evidence`, `partial output_cap`, `no_evidence`), and the character split for Chinese, Japanese and
Korean (`normalizeCjkForFTS` in `store.mjs`). A JSON question with several `queries` searches all
their words together. Make the table contentless like `chunks_fts` and read the text from the stored
chunk: as a plain table it takes 17 MB for Kubernetes, where the whole index now takes 12 MB.

**Tests**, on synthetic files and never on benchmark text:

- Each printed reference reads back exactly the printed lines (Markdown, PDF, Word, a sheet).
- With 1, 20, 21 and 40 questions every question has its best passage first and no cap is exceeded.
- Missing words: as typed, inside a longer word, hyphenated, a Finnish inflected form, capital Ä.
- A Chinese question, a table cut in two, a scoped search, a file that changes during the call.
- A document that imitates `Q1` and `E1` lines stays quoted text.

**Expected benefit:** about 2,000 fewer lines after step 5, and more evidence when questions arrive
as sentences. **Possible regressions:** fewer hits in reference documentation full of identifiers,
more and shorter passages per question, slower answers in very large folders.

**Done when**

- `node --test` passes. List every old test that asserts today's ranking in the commit message; do
  not edit one silently.
- `offline-metric.mjs --paths batch-v1 --no-replay`, run in both checkouts, shows the build at most 6
  points behind today's search on the existing corpora. The prototype was 3 points behind on
  keywords, so a larger gap means that the build differs from what was measured.
- A one-off batch of three questions takes at most 0.3 s with 400 files, and 20 keyword questions at
  most 1.5 s with 10,000 files.

`validate-retrieval.mjs` expects 20 of 20 Kubernetes passages. By keywords the prototype finds 19 and
misses `hpa-requests`. Report the build's result; answers in step 4 decide, not this check.

### Result

`passages.mjs` (221 lines) cuts, chooses and packs; `store.mjs` keeps the table and ranks (94 lines
more). That is 315 of the 400 lines allowed, without word lists or rules for a language or a document type.
Step 4 added one weight. This section shows the build as it was before that.

| Check | Limit | Result |
| --- | --- | --- |
| `node --test` | passes | passes: 553 tests, 12 of them skipped (OCR and Windows) |
| Random documents and questions, 3,344 batches | no fault | none: caps hold, Markdown and text references name exactly the printed lines, and `read` accepts the CSV ones |
| `offline-metric.mjs`, seven corpora | 6 points behind | 1.7 behind: 87.4% against 89.1% (−7.2 to +3.9) |
| Three questions, 409 files | 0.3 s | **missed:** 0.44 s, today 0.71 s |
| 20 keyword questions, 10,225 files | 1.5 s | **missed:** 5.2 s, today 9.8 s |
| `validate-retrieval.mjs` | report only | 19 of 20, `hpa-requests` missing; today 20 |
| `golden-parity.mjs` | none new | every other command prints what today's code prints |

The time limits were too tight: they came from a bare script around the prototype. A real call also
loads the whole CLI and the list of files and sections, and it checks every file for changes properly
(3.1 of the 5.2 s). The build changed none of that. It is faster than today's search in every case
measured:

| Whole call without the server | 409 files | 1,000 files | 10,225 files |
| --- | ---: | ---: | ---: |
| 3 keyword questions, build / today | 0.44 / 0.71 s | 0.83 / 1.31 s | 4.2 / 8.4 s |
| 20 keyword questions | 0.50 / 0.94 s | 0.93 / 1.77 s | 5.2 / 9.8 s |
| 20 sentences | 0.73 / 3.36 s | 1.51 / 6.75 s | 10.3 / 57.3 s |

**Evidence in the first answer,** measured as in [Appendix B](#appendix-b-how-the-numbers-were-measured):

| Questions as sent | Questions | Build | Today | Difference in points (95% interval) |
| --- | ---: | ---: | ---: | ---: |
| Agents' own asks | 99 | 58.1% | 59.5% | −1.4 (−9.8 to +7.0) |
| Sentences, all in one batch | 127 | 49.2% | 38.6% | +10.6 (+2.8 to +18.9) |
| Sentences, one per call | 127 | 71.0% | 65.5% | +5.5 (−1.6 to +12.2) |
| Keywords, one per call | 127 | 77.3% | 80.1% | −2.8 (−9.1 to +3.5) |
| Keywords, 20 per call | 127 | 50.9% | 56.6% | −5.6 (−13.8 to +2.2) |
| Keywords, all in one batch | 127 | 56.0% | 61.9% | −5.9 (−14.2 to +2.4) |

Both searches flag 14 of the 24 unanswerable questions and make no false claim on the 127 others. No
answer exceeded a cap.

**Where it is weaker**

- **Keywords in a full batch, most of all on Kubernetes.** With the validator's 20 questions in one
  batch it shows 11 of the 20 passages, today's search all 20. The right passage is among the best
  three for 18 of them but first for only nine, and a full batch has room for one or two each.
- With the words agents really sent on Kubernetes (ten recorded runs) the same 20 passages are at 20%
  against 27% (−7.0, −20 to +6). So today's 20 of 20 holds for the validator's keywords, not for use.
- Table rows asked in words (open-records, 16 questions): 81% against 94%. Agents have record lookups
  for these, which did not change.
- A question alone takes more tokens with keywords, 1,317 against 913.
- The index grows by 40 to 50%, for Kubernetes from 13.2 to 18.6 MB, until step 5 removes the older
  tables.

**What differs from the prototype**

- A heading stays with the text below it, so it is never a hit by itself.
- A passage that is repeated under the same headings prints once and names up to three other places.
- When the best passages do not all fit, the longest are cut between words and marked.
- A request goes whole to one search: one `lookup`, `compare`, `editions`, `where`, `refs` or `known`
  in it keeps all its questions on today's search.
- The prototype's line numbers for PDF and Word were off by two. Tests now check them. `read` gives
  exactly the printed lines for Markdown and text; for PDF, Word and sheets it gives the section
  around them, as before.
- Tokens of long text without spaces are counted in pieces: 20 questions over lines of 19,000 letters
  take 0.3 s. Counted whole they took 21 s, and today's search takes 26 s.

Left out, because nothing above needs them: line-numbered heading context, definitions, section
metadata, linked sections, parallel references, version notes, merged neighbours and clean-up of CSV
cells and HTML tags.

Fourteen old tests describe today's search. They keep their assertions and now ask for it with the
internal option `passages: false`; the commit message lists them. They go in step 5.

## Step 3: a corpus nobody has searched

[benchmarks/corpora/sqlalchemy](../benchmarks/corpora/sqlalchemy/README.md) holds the SQLAlchemy 2.1.10
documentation, `doc/build/**/*.rst` without `changelog/` from the PyPI source package: 152 files, 2.2 MB,
MIT license. It is English reference documentation, where today's search does best, so the choice
favours today's search.

A separate agent that saw neither the search code nor any Doktimoi output wrote its 25 questions from
the documents. The mix is that of node-api: 5 have no answer in the documents, 6 are answered by
tables or lists, 2 need two sources and 9 have a condition or exception. Every answer, quote and
absence was then checked by hand with plain text search, and nothing had to be changed.

- **Do not look at search output for it before step 4.** Afterwards it is no longer new. Those runs are done, so
  the `sealed` line in its `questions.json` is gone and default runs include it.
- `check-answers.mjs` did not know `.rst` files and would have graded every answer `uncited`. Now it
  does; the 283 recorded answers of the other corpora grade exactly as before.
- The commands of step 4 passed a trial in both arms with a stand-in for Claude Code (no model, no
  search).

## Step 4: decide with agent runs

The rules below are fixed before the first run. Add results under them; do not edit them.

All runs use `claude-opus-5-5` at medium effort and Claude Code 2.1.353, as the recorded Linux runs did,
and the runner is unchanged, so recorded runs can be reused. They need a computer logged in to Claude Code
([prerequisites](../benchmarks/run-guide.md#prerequisites-once)) and count against its subscription; the
cloud session that keeps this plan will do, as it did for the Linux runs of 17 to 19 December. The runner
looks for `claude` beside the Node binary first:

```sh
npm install --prefix ../cc353 @anthropic-ai/claude-code@2.1.353
mkdir -p ../cc353/bin && cp "$(node -p process.execPath)" ../cc353/bin/node
ln -s ../node_modules/.bin/claude ../cc353/bin/claude && export PATH=$PWD/../cc353/bin:$PATH
```

### Many questions at once

Two tasks, node-api (today's best result offline) and SQLAlchemy, with five runs per arm and task, both
arms at the same time: 20 runs. Recorded node-api runs took 36 s and cost $0.31 each and go-docs runs 42 s
and $0.39, so expect about $7, roughly double with repeats (API-price equivalent).

```sh
git worktree add --detach ../dk-today e3770d6
git worktree add --detach ../dk-simple claude/simple-core
for A in today simple; do npm ci --prefix ../dk-$A/plugin/skills/doktimoi; done
R=$PWD/benchmarks/claude/simple-core-$(date +%F)-linux; mkdir -p $R
for T in node-api sqlalchemy; do for A in today simple; do
  node ../dk-$A/benchmarks/agent-benchmark.mjs --agent claude --arm plugin --pairs 5 --offline-replay exclude \
    --corpus benchmarks/corpora/$T --task benchmarks/corpora/$T/task.md --output $R/$T-$A &
done; wait; done
for T in node-api sqlalchemy; do node benchmarks/corpora/check-answers.mjs benchmarks/corpora/$T $R/$T-*/; done
node benchmarks/claude/summarize-runs.mjs $R/*/
```

Review by hand every answer the check does not mark `supported`. Most SQLAlchemy answers have no number to compare, so expect 16
such answers in each of its runs and about 6 in a node-api run, some 220 in all. A session that has not
seen the runs judges them without knowing the arm:

```sh
cat > $R/plan.json <<'EOF'
{"corpora": {
  "../../corpora/node-api": ["node-api-today", "node-api-simple"],
  "../../corpora/sqlalchemy": ["sqlalchemy-today", "sqlalchemy-simple"]}}
EOF
node benchmarks/prereg-blind.mjs --plan $R/plan.json --sheet $R/review.md --verdicts $R/verdicts.json --key $R/key.json
```

The sheet holds the answers graded `review` and the absent facts that got an answer. Read the few
others (`value_missing`, `uncited`, `false_absence`, `missing`) directly.

- **Accuracy** fails when the simple search gives more wrong or missing answers than today's in a
  task, and five more runs per arm show the same question missed more often again.
- **Tokens** are the mean of the two tasks' ratios, simple divided by today.

| Accuracy | Tokens | Decision |
| --- | --- | --- |
| equal | at most 1.10 | the simple search wins: step 5 |
| equal | 1.10 to 1.25 | five more runs per arm in the worse task, judged on all runs. If it stays above 1.10, fix one cause found in the traces and run both tasks once more: at most 1.10 wins, anything else loses |
| equal | above 1.25 | it loses |
| fails | any | it loses |

Five runs cannot tell a true 5% from a tie, and need not: the test should catch a loss that matters.
Ten percent of a node-api run is about 10,000 tokens, where ordinary files use 316,000.

#### First result: 1.22, so one fix and one rerun

Run on 23 December 2026 in the cloud session, 30 runs, none failing its audit. Every run named all five
unanswerable questions. node-api got its five more runs per arm because five pairs gave a mean ratio of 1.12.

| Mean tokens per run | Runs per arm | Today | Simple | Ratio |
| --- | ---: | ---: | ---: | ---: |
| node-api | 10 | 93,215 | 143,789 | 1.54 |
| SQLAlchemy | 5 | 295,620 | 262,596 | 0.89 |
| Mean of the ratios | | | | **1.22** |

On node-api an agent with the simple search needed 4.4 rounds instead of 3.2. It read 8 to 13 more ranges,
and all ten runs had to look a second time for the default `backlog` of `server.listen()`.

**Cause:** BM25 rewards a repeated word. In passages of 600 bytes that puts one that says a word of the
question three times before the one that holds five of its words. The fact was among the ten candidates,
but a full batch prints about two of them per question. This is not special to node-api: with the asks
recorded on five corpora the fact ranks third to tenth for 26 questions in a hundred.

**Fix:** one weight in the query, so that repeats count little (`*passages()` in `store.mjs`). Nothing in the
index changes. Measured with real output on the old corpora before the rerun, agents' asks as the mean of
five corpora and the others as the mean of 127 questions on seven:

| Expected evidence shown | Today | Simple before | Simple with the fix |
| --- | ---: | ---: | ---: |
| Agents' own asks, first answer | 59.6% | 58.1% | 59.7% |
| Agents' own asks, after reading the hints of the open questions | 72.4% | 67.2% | 71.1% |
| of these node-api, first answer and after hints | 78 and 84% | 60 and 64% | 68 and 76% |
| Sentences, all in one batch | 38.6% | 49.2% | 48.4% |
| Sentences, one per call | 65.5% | 71.0% | 69.7% |
| Keywords, one per call | 80.1% | 77.3% | 77.3% |

`validate-retrieval.mjs` now finds 20 of 20. Tried and dropped: naming three passages in every hint (31
reads per run and 3 points less in the first answer), scoring a passage by its section too, preferring
passages that add missing words, and finding the parts of names such as `maxHeaderSize`. Each gave agents'
asks less than this weight or cost several points elsewhere.

**How the rerun counts,** fixed before it starts: five runs per arm in both tasks, both arms at the same time.
The simple arm is the fixed build's runs only. Today's arm is all its runs so far, since its code is the same.
Accuracy is judged on the answers of the rerun. At most 1.10 wins; anything else loses.

#### Second result: 1.25, and the owner's decision

Rerun with the fixed build at `8848daa`, 20 runs, all audits passed.

| Mean tokens per run | Runs, today and simple | Today | Simple | Ratio |
| --- | ---: | ---: | ---: | ---: |
| node-api | 15 and 5 | 93,706 | 138,521 | 1.48 |
| SQLAlchemy | 10 and 5 | 278,565 | 283,581 | 1.02 |
| Mean of the ratios (95% interval 1.13 to 1.38) | | | | **1.25** |

By the table above the simple search loses. The weight brought its facts into the first answer: no agent asked
again for `backlog`, the default of `parseArgs` or the limits of a worker. But agents asked again for others,
and the runs did not get measurably cheaper.

The owner then relaxed the demand (23 December 2026, before any run on the old corpora had finished): **the
simple search need not be as good as today's, close is enough, and no fix or complexity may come back while it is
tested.** So this replaces the table above:

- **No more fixes.** From here SKILL.md gets shorter and code is removed. Only a wrong result is corrected: a
  false claim, a wrong reference or an exceeded cap.
- **Close** means, over SQLAlchemy and the nine old tasks: tokens at most 1.25 times today's as the mean of the
  ten ratios, and correct answers at most two points in a hundred fewer than today's in total.
- **Two things stay as they were,** because `AGENTS.md` demands them for every release: every run uses fewer
  tokens than its ordinary-file pair, and no question is missed more often than with ordinary files, judged on
  five more runs when it is.
- If all four hold, the simple search replaces today's: step 5. Otherwise the owner decides on the numbers.

#### Third result: close, except for one point

The runs, the review and every number are in
[the result folder](../benchmarks/claude/simple-core-2026-12-23-linux/README.md).

| Condition | Result | Holds |
| --- | --- | --- |
| Tokens at most 1.25 times today's | 0.99 (0.92 to 1.08) | yes |
| Correct answers at most two points fewer | 851 against 861 of 865: 1.2 points | yes |
| Every run below its ordinary-file pair | yes, in the nine tasks that have one | yes |
| No question missed more often than with ordinary files | the StatefulSet feature gate in the Kubernetes task: 1 of 10 answers, ordinary files 2 of 5, today's search 8 of 10 | **no** |

- The three other facts that five runs missed and ordinary files did not (`na-16`, `mn-11`, `fl-13`) were not missed again
  in five more runs.
- Weakest for the simple search: node-api, 1.57 times the tokens, and SQLAlchemy, 115 against 121 of 125 correct.
- SQLAlchemy has no ordinary-file runs for all questions at once, so the last two conditions are unchecked there.

So by the rule the owner decides. Recommended: accept it. The gate is a side remark that the task does not ask for,
and getting it back would take the kind of rule that this plan removes.

### One question at a time

An addition to the first proposal: this is probably the common case, and the large tasks do not cover
it. The first ten answerable SQLAlchemy questions in file order (`sa-01` to `sa-12` without `sa-04` and
`sa-08`), one per session, in three arms (`--arm baseline`, today, simple): 30 runs, at a guess $3–6.
`taskText({ questions: [question] })` from `make-task.mjs` writes each task file; the check then lists
the other questions as missing.

Result: all 30 answers correct. 60,539 tokens with ordinary files, 41,393 with today's search and 39,588 with the
simple one, but $0.080, $0.096 and $0.097. Fewer tokens, not less money: the README must say so.

This has no pass mark. If neither search beats ordinary files here, the README must say that the
plugin pays off for many questions at once and not for single lookups.

### The old corpora

The owner wants both searches compared on the same old tasks at the end, before anything is removed. All
nine recorded Linux tasks, whatever the result above. The simple arm runs with the final, shorter SKILL.md
([step 6](#step-6-release)), so that these are also the release runs.

| Arm | Runs |
| --- | --- |
| Simple | 45 new: five per task |
| Today's | recorded on 22 December at the same search code, ten per task: Kubernetes, go-docs, node-api, and mixed-notes (one small change older). 25 new: fi-law, pdf-office, open-records, receipts and poisoned, recorded only with older versions |
| `main` and file tools | recorded runs only |

- Recorded runs from the owner's computer count only if today's node-api runs above come within 15% of
  the recorded mean of 95,476 tokens. Otherwise repeat today's arm in those four tasks too.
- Accuracy is a share of the runs, since one arm can have ten and the other five.
- These corpora shaped today's search, so they favour it. What counts as close is fixed
  [above](#second-result-125-and-the-owners-decision).

About $23 (API-price equivalent).

## Step 5: remove

Only after a win, one commit per row, each with its tests and with `node --test` green.

| Area | Today | Afterwards |
| --- | --- | --- |
| Ranking, excerpts and packing: `select`, `retrieve`, `pack-retrieval`, `terms`, `stem`, `language`, the ranking functions in `doktimoi.mjs`, `chunks_norm` in `store.mjs` | about 2,500 lines | at most 400, plus what record answers still need. `renderRetrieval`, `guardMarkup` and the warnings stay |
| `search` and JSON prose questions | their own path | the same simple search; `/doktimoi:search` stays |
| Semantic search: `semantic/`, `embed`, `disable-semantic`, vectors, `--mode auto` and `hybrid` | about 700 lines and a second npm package | gone; for one release the commands say so |
| Background server: `server.mjs`, `stop`, the warm-up in `sync.mjs` | about 300 lines, 757 lines of tests | stays, by the measurement below |
| Exact mode, `--small`, `--where`, `known`, `fingerprints`, MCP | small | decided one by one from real use; keep when unsure |
| Record lookups: `records`, `source-records`, `requests` | 756 lines | unchanged; tables are another need with their own evidence (open-records) |

An option removed from the CLI must leave the approval parser in the same commit.

**The server** exists because one call today loads and checks a lot: 0.5–0.75 s in folders of 130 to
410 files, and about 1.1 s per search at 10,000 files against 14 ms through the server
([scale test](../benchmarks/scale/README.md)). Remove the server only if a one-off batch of three
questions stays under 0.5 s at 1,000 files on Linux and Windows. **The finished build takes 0.83 s on
Linux, so the server stays** unless the freshness check and the tokenizer become much faster.

## Step 6: release

1. Done in "Shorten the skill for the simple search": shorten SKILL.md to what the simple search still needs. `[Same text ...]`, `[Lines ...]` and the
   semantic setup go. Do this before the runs on [the old corpora](#the-old-corpora), so they measure the
   final text.
2. Those runs are the release runs. After step 5, send every `batch` and `read` recorded in them to the
   finished code: it must print the same bytes. Run a task again only where it does not. Apply the release
   checks in `AGENTS.md`.
3. Repeat one task on Windows. CI covers unit tests on all three systems.
4. Update the README, the references, the CHANGELOG and the three version numbers. Say that every
   index rebuilds once.

## If the simple search loses

- Record the result here, delete the build and keep today's search, frozen.
- Remove semantic search anyway. Its evidence does not depend on step 4.
- Make today's search smaller by switching off one group of rules at a time, offline on all
  corpora: file-name priority, relaxed queries, language keys, sibling sections, definition lookups
  and same-text pointers. Delete each group whose absence stays within the noise. Add no new rules.

## Rules for AGENTS.md

Proposed text, added in step 5 or, after a loss, with the freeze:

> - **Search is frozen.** Change ranking, excerpts or packing only to correct a wrong result: a false
>   claim, a wrong reference, an exceeded cap. An idea for better hits needs a failure from real use,
>   not from a benchmark trace.
> - **Keep only what shows.** A change meant to save tokens stays only when five paired runs on a
>   corpus that did not suggest it show more than two identical arms differ (about 10%). Otherwise
>   revert it.
> - **One in, one out.** Search code stays under 400 lines without word lists, and SKILL.md under
>   4,000 characters.

## Risks

| Risk | How the plan handles it |
| --- | --- |
| Weaker first answers in identifier-heavy documents cost a round | node-api, the worst case offline, is one of the two tasks |
| A word's beginning matches unrelated words (`GraphQL` finds `graph`) | the missing-word line checks the whole word as typed; the effect on ranking is in the numbers |
| A table row without its header is misread | header row repeated, with a test |
| Sentences are slow in very large folders: 20 take 10 s at 10,000 files (today 57 s) | the skill asks for 2–4 words, and 20 such questions take 5 s. Do not leave out common words: that cut the evidence from 73% to 64% |
| Keywords in a full batch show less, most of all on Kubernetes | node-api, where agents' own asks lose most (60% against 78%), decides in step 4; the Kubernetes task runs again in step 6 |
| Someone uses semantic search | the commands explain the removal for one release; keyword search goes on |
| Conflicts with other work on the search | the search is frozen, this branch contains the whole development branch, and the new code is in its own file |
| Tuning starts again | the rules above |

## Decisions for the owner

The plan goes on with the default unless the owner says otherwise.

1. **Start of the freeze.** Decided on 23 December 2026: now, with the development branch at `e3770d6` as
   today's search ([why not `main`](#step-1-freeze)).
2. **New corpus.** Decided on 23 December 2026: SQLAlchemy. A folder of the owner's own documents would
   show real use better, but then neither the documents nor the answers could be committed.
3. **One-question runs.** Default: yes.
4. **Semantic search is removed even if the simple search loses.** Default: yes.
5. **Comparison on the old corpora.** Decided on 23 December 2026: yes, before anything is removed.
6. **How good the simple search must be.** Decided on 23 December 2026: close is enough, and no fix or complexity
   comes back while it is tested.
7. **Replace today's search although the feature gate is missed?** Open. No default: nothing is removed before the
   owner answers.

## Appendix A: the prototype

Measured exactly as printed; the build differs as listed under step 2. `passagesOf` takes the
converted sections already in the index.

```js
import { DatabaseSync } from 'node:sqlite';

const PASSAGE = 600; // characters; 300 and 1,200 gave the same share of evidence

/** Joins the text blocks of one converted section to passages of up to PASSAGE characters, on whole lines. */
export function passagesOf({ source, location, heading = '', text }) {
  const lines = text.split('\n'), range = /^(.*lines:)(\d+)-\d+$/.exec(location), out = [];
  let start = -1, end = -1, size = 0;
  const flush = () => {
    if (start >= 0) out.push({ source, heading, text: lines.slice(start, end + 1).join('\n'),
      ref: `${source}:${range ? `${range[1].replace(/^lines:$/, '')}${+range[2] + start}-${+range[2] + end}` : location}` });
    start = -1; size = 0;
  };
  for (const [i, line] of lines.entries()) {
    let block = line.length;
    if (!line.trim()) for (let k = i + 1; lines[k]?.trim(); k++) block += lines[k].length;
    if (size + block > PASSAGE) flush();
    if (!line.trim()) continue;
    if (start < 0) start = i;
    end = i; size += line.length;
  }
  flush();
  return out;
}

/** One table, plain bm25(), any word may match; no weights, fallbacks or languages. */
export function openPassages(passages, tokens) {
  const db = new DatabaseSync(':memory:');
  db.exec("CREATE VIRTUAL TABLE p USING fts5(path, heading, text, tokenize='unicode61')");
  const add = db.prepare('INSERT INTO p(rowid, path, heading, text) VALUES (?, ?, ?, ?)');
  db.exec('BEGIN'); passages.forEach((p, i) => add.run(i + 1, p.source, p.heading, p.text)); db.exec('COMMIT');
  const ranked = db.prepare('SELECT rowid AS row FROM p WHERE p MATCH ? ORDER BY bm25(p) LIMIT 10');
  const exists = db.prepare('SELECT 1 FROM p WHERE p MATCH ? LIMIT 1'), inside = db.prepare('SELECT 1 FROM p WHERE instr(lower(text), ?) LIMIT 1');
  // A word of five or more letters matches by its beginning, so inflected forms match in any language.
  const term = word => word.length > 4 && !/\d/.test(word) ? `"${word.slice(0, Math.max(4, word.length - 3))}"*` : `"${word}"`;
  const parse = ask => ask.toLowerCase().split(/\s+/).map(word => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')).filter(Boolean)
    .map(text => ({ text, parts: text.match(/[\p{L}\p{N}]+/gu) }));
  // An identifier (fs.exists, S-10) counts as its parts and, together, as one phrase.
  const phrase = parts => parts.length > 1 ? `"${parts.join(' ')}"` : term(parts[0]);
  // A missing word must be missing as typed: neither the start of a word nor inside one.
  const missing = ({ text, parts }) => text.length > 2 && !exists.get(`"${parts.join(' ')}"*`) && !inside.get(text);

  return function batch(asks) {
    const long = asks.length > 20, maxBytes = long ? 28000 : 20000, maxTokens = Math.min(long ? 8400 : 6000, 1600 * asks.length);
    const questions = asks.map(ask => {
      const words = parse(ask), terms = new Set(words.flatMap(({ parts }) => [...parts.filter(part => part.length > 1).map(term), phrase(parts)]));
      return { rows: terms.size ? ranked.all([...terms].join(' OR ')).map(({ row }) => row) : [], shown: [],
        absent: words.filter(missing).map(({ text }) => text) };
    });
    const printed = new Map(), blocks = [];
    const line = (q, i, ids, next) => `Q${i + 1} ${ids || (q.rows.length ? 'partial' : 'no_evidence')}${next ? ` more: read ${passages[next - 1].ref}` : ''}${q.absent.length ? ` In no source as typed: ${q.absent.join(', ')}.` : ''}`;
    // Reserve every status line at its longest, then fill: every question's best passage first, then every second best, ...
    const longest = q => q.rows.reduce((a, b) => a && passages[a - 1].ref.length >= passages[b - 1].ref.length ? a : b, 0);
    const reserve = questions.map((q, i) => line(q, i, '', longest(q))).join('\n');
    let used = tokens(reserve), bytes = Buffer.byteLength(reserve);
    for (let rank = 0; rank < 10; rank++) for (const q of questions) {
      const row = q.rows[rank];
      if (!row) continue;
      const p = passages[row - 1], known = printed.get(row), id = known ?? `E${printed.size + 1}`;
      const text = known ? '' : `\n${id} ${p.ref}\n${p.heading ? `[${p.heading}]\n` : ''}${p.text}`;
      const cost = tokens(text) + 3, size = Buffer.byteLength(text) + 5;
      if (used + cost > maxTokens || bytes + size > maxBytes) continue;
      used += cost; bytes += size; q.shown.push(id);
      if (!known) { printed.set(row, id); blocks.push(text); }
    }
    return [...questions.map((q, i) => line(q, i, q.shown.join(' '), q.rows.find(row => !printed.has(row)))), ...blocks].join('\n');
  };
}
```

## Appendix B: how the numbers were measured

Linux container, 4 vCPU, 22 December 2026. Today's search is `e3770d6`, called as agents call it
(`batch --ask`) without server or OCR; the simple search reads the same converted sections. The
seven question sets hold 127 answerable questions and 24 without an answer.

- **Score:** the share of a question's expected source and phrase pairs visible in the output, as
  `benchmarks/offline-metric.mjs` judges it, averaged over questions. The intervals come from 5,000
  resamples of the questions.
- **Agents' own asks:** the first batches of recorded plugin runs, sent again. For 30 of 30 checked
  runs the replay gave today's search the output that was recorded.
- **Words found in no source:** both flag 14 of the 24 unanswerable questions, and neither makes a
  false claim on the 127 answerable ones.
- **Caps and references:** 189 prototype batches of 1 to 40 questions stayed under every cap, and
  1,457 printed line references matched their files.

Simple / today, percent:

| Corpus | Agents' asks | Sentences, one batch | Sentences, one per call | Keywords, one per call |
| --- | ---: | ---: | ---: | ---: |
| kubernetes | – | 50 / 55 | 95 / 90 | 95 / 100 |
| node-api | 60 / 78 | 53 / 25 | 90 / 68 | 78 / 88 |
| go-docs | 52 / 65 | 50 / 39 | 68 / 76 | 79 / 87 |
| fi-law | 59 / 51 | 43 / 29 | 55 / 52 | 67 / 62 |
| mixed-notes | 57 / 54 | 55 / 55 | 73 / 70 | 78 / 75 |
| pdf-office | 58 / 49 | 50 / 24 | 80 / 48 | 88 / 88 |
| finnish-dispatch | – | 50 / 50 | 25 / 38 | 25 / 38 |

- **Tokens per call** were alike except for keywords, where today's search printed fewer (883 against
  1,233).
- **Earlier versions,** the same asks in groups of 12 (four corpora): 0.17.1, 0.20.1 and 0.21.0 each
  63%, `e3770d6` 65%, the first prototype 70%.
- **Settings:** passages of 300, 600 and 1,200 characters gave 62%, 60% and 61% on agents' asks, and
  English stemming instead of word beginnings 59%.

Search time of the prototype, Kubernetes passages copied to simulate larger folders:

| Files | One question of a few words, median | One whole sentence, median | Writing the table |
| ---: | ---: | ---: | ---: |
| 409 | 0.9 ms | 9 ms | 0.1 s |
| 4,090 | 9 ms | 96 ms | 1.9 s |
| 10,225 | 22 ms | 230 ms | 5.3 s |
