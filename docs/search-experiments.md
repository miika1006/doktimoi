# Search experiments

What was tried in place of today's search or beside it in December 2026, what it showed, and where its code is. None of it is in use.
"Today" is the hand-tuned search at `e3770d6`. The branches `claude/simple-core` and `claude/coverage-search` are closed; their commits
are in this repository's history, so every commit named here can be checked out.

| Experiment | Result with agents | Code |
| --- | --- | --- |
| [Simple search](#simple-search) | Close, less accurate: 851 of 865 right, today 861 | `c23ca3d` |
| [Coverage search](#coverage-search) | Not passed: 15 wrong answers per five runs, today 5.5 | `c658937` |
| [Coverage search with lending](#lending-to-neighbours) | Not run: missed its free rule | `git show 55eef1e:docs/coverage-lending.patch` |
| [Search by meaning and the unread list](../benchmarks/claude/meaning-search-2026-12-25-linux/README.md) | Not passed, 1 of 4 rules; stays optional | in the plugin |
| [Questions in two calls](../benchmarks/claude/two-batches-2026-12-25-linux/README.md) | Not passed, 2 of 5 rules | `wording.patch` there |
| [Leaving out what was shown](#leaving-out-what-the-session-was-shown) | Not run: no effect in the free test | not kept |
| [**Leftovers of the whole session**](#leftovers-of-the-whole-session) | **Passed on four unused folders** ([record](../benchmarks/claude/four-folders-2026-12-31-linux/README.md)): 0 wrong answers against 10. Repeated on Windows with the code of 28 December: 3 of 4 rules, 0 wrong answers against 8 ([record](../benchmarks/claude/four-folders-2026-12-28-windows/README.md)). Before that: 3,000 tokens: not passed by one answer ([record](../benchmarks/claude/session-coverage-2026-12-25-linux/README.md)). 6,000: 3 of 5 rules ([record](../benchmarks/claude/session-room-2026-12-25-linux/README.md)). With footnotes and links, on a folder that had no part in it: 2 of 4 rules, 45% more tokens ([record](../benchmarks/claude/rust-reference-2026-12-25-linux/README.md)). Chosen anew, on failed runs that went on: 3 of 4 rules ([record](../benchmarks/claude/continued-2026-12-25-linux/README.md)). | [`leftovers.mjs`](../plugin/skills/doktimoi/scripts/leftovers.mjs) |

The coverage search as one patch on `e3770d6`: `git show 83a9c5f:benchmarks/replay/coverage-search.patch`.

## Simple search

About 320 lines in place of about 2,000. Sections are cut to passages of 600 bytes, any word may match, one BM25 formula ranks them, and there
are no word lists or rules for a language or document type. Plan: `git show 55eef1e:docs/simple-core-plan.md`.

- 170 agent runs on ten tasks: the same tokens on average (0.99), 98.4% right answers against 99.5%.
- The largest difference was on SQLAlchemy, where neither was tuned: 115 of 125 against 121. A Kubernetes condition was in 1 of 10 plans
  against 8.
- Kept as evidence: [the record](../benchmarks/claude/simple-core-2026-12-23-linux/README.md) with today's ten SQLAlchemy runs, which later
  comparisons use. The other runs: `git show 55eef1e:benchmarks/claude/simple-core-2026-12-23-linux/`.

## Coverage search

Known methods in place of rules: BM25 over words and four-letter pieces, scores turned into the chance that a passage holds the answer, and
the output packed like a knapsack by chance per token over all questions. Plan with sources: `git show 55eef1e:docs/coverage-search-plan.md`.
Runs: `git show 55eef1e:benchmarks/claude/coverage-search-2026-12-23-linux/README.md`.

- It showed more in the first answer (48% of the needed places against 32% on SQLAlchemy) and ended with less (82% against 85%).
- In 10 of 14 cases the missing line stood within 50 lines of a shown passage. Today's search picks single lines out of a section and
  joins them, which keeps conditions that a fixed cut loses.
- It needs a second full-text table: the index is 2 to 2.7 times as large.

### Lending to neighbours

A passage lends 0.3 of its chance to the ones before and after it, and an answer may have twice the room (`ALG_NEAR=0.3`). Three confirming folders
together gained 5.6 points, but PDF and Office files lost 4.2, and the rule allowed 3.

## Leaving out what the session was shown

Between 20 and 32% of the tokens of later searches repeat lines that the agent already had. Leaving those out makes room for new text at
no cost. In recorded runs the repeats fell from 23 to 6%, and the needed places never seen from 140 to 139 on three folders. The reason: 109 of
the 140 belong to questions the agent did not ask about again, so room in its later searches does not reach them.

## Leftovers of the whole session

That reason led to this version. The coverage search knows for every question which passages it did not print and how likely each holds the
answer. Every `batch` or `read` after the first batch also prints up to 5,000 tokens (3,000 in the first version, then 6,000) of the best unread passages, over **all**
questions asked so far. The first answer stays today's.

Tested free of charge on recorded runs ([`leftovers.mjs`](../benchmarks/replay/leftovers.mjs)). "At most" counts an added passage again in every later call.

The figures are those of the first test script (`83a9c5f`) and of 3,000 tokens a call. The product's code was run on four of the rows and differs by at most four places.

| Recorded runs | Needed places never seen | Now shown | Tokens of a run, at most |
| --- | ---: | ---: | ---: |
| SQLAlchemy, 25 December | 77 | 37 (48%) | +29% |
| Kubernetes, 25 December | 9 | 2 (22%) | +20% |
| go-docs, 18 December | 53 | 13 (25%) | +20% |
| node-api, 18 December | 28 | 18 (64%) | +18% |
| fi-law, 18 December | 1 | 1 | +23% |
| Kubernetes, 18 December | 7 | 3 (43%) | +39% |
| **Together** | **175** | **74 (42%)** | **+25%** |

- **First rule, 1,600 tokens a call: not passed.** It was chosen on go-docs, node-api and sqlalchemy. The four confirming folders showed 24 of
  49, but Kubernetes 0 of 15, and the rule asked for 15% in every folder.
- **Second rule, 3,000 tokens a call: passed.** The size was chosen after seeing all seven folders, so the rule was written anew and checked
  once on the other recordings in the table: at least 30% together, 15% in every folder, and 30% more tokens on average. The questions and
  documents are the same as before, only the runs are others.
- **Wrong answers:** 13 SQLAlchemy answers that `check-answers.mjs` or the blind review calls wrong lacked a needed place. All of it would have
  been shown for 8 of them. Eleven of the 13 are from runs used to choose the setting.
- **It needs its own index.** The same idea with the search behind `unread` showed 6% on go-docs and 13% on node-api, below the rule.
- **`extra` compared:** two unread passages per question of each batch showed more, 113 of 174 places, for 40 to 90% more tokens.

**With agents, 25 December: not passed by one answer.** Four of 125 SQLAlchemy answers were wrong, the rule allowed three, today's search has 5.5. It is the first
change after which agents had seen more when they answered (91.2% of the needed places, today 84.9%), without more tokens. No gain in accuracy is
shown. The rule written before the runs ended the development here; the owner decided the same day to go on with it until it is the best option.

**Second round, free of charge, 25 December: more room.** Sums mislead less when a place counts once however many runs missed it, so the variants are
compared on 49 distinct places in six folders ([`leftovers-variants.mjs`](../benchmarks/replay/leftovers-variants.mjs)). "Better" and "worse" are places shown in over 20% more or fewer of their runs.

| Variant | Places shown, of 49 | Better | Worse | Tokens of a run, at most |
| --- | ---: | ---: | ---: | ---: |
| 3,000 tokens a call | 32.5 | – | – | +25% |
| **6,000 tokens a call** | **37.4** | 9 | 0 | +39% |
| 4,500 tokens a call | 34.5 | 5 | 0 | +31% |
| 3,000, half by words and half by meaning (EmbeddingGemma) | 31.5 | 6 | 7 | +25% |
| 3,000, by meaning only | 24.0 | 6 | 16 | +24% |
| 6,000, half by words and half by meaning | 36.4 | 8 | 1 | +39% |
| 3,000, a passage gains from the scores of its section | 28.2 | 2 | 9 | +25% |
| 3,000, half the room also for the neighbours of shown passages | 31.8 | 3 | 7 | +24% |

- **A better weighting was not found.** Section support and lending to neighbours together were chosen on three folders, where they showed 98 of 153 instead of 75 (each run counted),
  and failed on the other recordings: more on go-docs, node-api and sqlalchemy, but 3 instead of 14 of 24 on Kubernetes and 6 instead of 19 of 19 on mixed-notes.
- **More room passed** a rule written first, on 30 other recordings (sqlalchemy and kubernetes of 25 December, fi-law): 16.0 instead of 12.9 of 22 distinct places, six better,
  none worse, at most +43% tokens in a folder. The questions of sqlalchemy and kubernetes are the same as before, only the runs are others.
- **The product's code** shows 51 instead of 41 of 77 on those sqlalchemy runs and 5 of 9 on Kubernetes, with 34 and 29% more tokens at most.
- The test cannot tell whether answers improve. That took 15 agent runs.

**With agents, 6,000 tokens: [not passed](../benchmarks/claude/session-room-2026-12-25-linux/README.md).** 93.0% of the needed SQLAlchemy places were on screen at the answer (today 84.9%),
for 6% fewer tokens on SQLAlchemy and 18% fewer on Go. But 8 of 250 answers were wrong (limit 5, today 11), and go-16 was complete in 3 of 5 runs (limit 4). Every failed answer
lacked a text that was never on screen, and every run that had it on screen answered right. The algorithm ranked those texts 9th or lower, or no question about them found them at all.

**Third round, free of charge: two ideas from those failures.** Compared on 51 distinct places in six folders, against 6,000 tokens (34.3 shown).

| Variant | Places shown, of 51 | Better | Worse |
| --- | ---: | ---: | ---: |
| **Follow footnotes and links, a quarter of the chance** | **35.7** | 2 | 0 |
| Follow footnotes only | 35.2 | 1 | 0 |
| Also reStructuredText labels (`:ref:`), at 0.35 | 30.8 of 47 (before 30.3) | 2 | 1 |
| The best passages' words added to the question | 32.3–33.7 | 0 | 2–6 |
| Word map learned from the folder (LSA), mixed into the scores | 33.0–34.4 | 0 | 1–3 |
| Word map as 15 to 50% of each question's chances, with references | 34.8–36.1 | 0–1 | 0–3 |

- **Following what a likely passage points to is built** ([`references.mjs`](../plugin/skills/doktimoi/scripts/references.mjs)). A footnote is shown by itself. A passage with over ten links is
  taken for a list of contents. The result hardly depends on the share: 0.15 to 0.5 gave 35.1 to 35.7. Nothing is added to the index.
- **The words of the documents are not built.** On four public question sets (250 questions each) the word map put 0.1 to 2.3 points more of the right texts in the best ten, clearly only on one of them. On
  the document folders it showed at most 0.4 more places of 51, for a map that every folder would have to learn.
- **Confirmed once on two folders never used before**, the Rust reference and 160 random Python PEPs, by a rule written before the code was in the product. The places and the pointing texts were drawn at random, and
  the questions written before any search ([`pointed-to.mjs`](../benchmarks/replay/pointed-to.mjs)). Notes that only name a work, a person or an address were left out.

| After three calls of a session | Places | Before | Now |
| --- | ---: | ---: | ---: |
| In a footnote that the asked text points to | 21 | 10.6 | **18.6** |
| In a section that the asked text links to | 10 | 0.8 | **2.8** |
| Other places | 15 | 15 | 15 |

- **On 40 other recorded runs** (sqlalchemy and kubernetes of 25 December, fi-law) 15.2 instead of 14.4 of 22 places. One Kubernetes place was shown in 3 instead of 4 of the 5 runs that had missed it, which is exactly the limit of the rule.
- **Cost:** the tokens are the same, because the room is. A call takes about 0.05 s longer at most on the recorded runs, and 0.2 s for 20 to 26 questions at once.
- These questions were written so that a reference leads to the answer. In ordinary work fewer do, so the gain there is smaller: 2 of 51 places in the six folders.
- It is not made for go-16 and sa-20, which nothing points to.

**With agents on the Rust reference: [not passed](../benchmarks/claude/rust-reference-2026-12-25-linux/README.md), two of four rules.** 25 new questions on randomly drawn sections, five runs a version. More of the
needed places were on screen (95.0%, today 92.0%), and 2 instead of 4 of 125 answers were wrong, which can be chance. But a run used 45% more tokens: today's search finds most here by itself, and every
later call still fills its 6,000 tokens, however unlikely the best unread passage is. All six wrong answers lacked a place that was never on screen.

**Fourth round, 25 December: what the failed runs, five experts and today's rules suggest.**

*What today's search does that the leftovers do not.* It guarantees every question a share, completes the text around a match (the lead line of a list, a neighbour, the opening of
a topic, the nearest condition), keeps a small table whole, and says how complete a question's evidence is. Most of it rests on word lists and limits set by hand. Only the first two have a general form.

*What the agents said.* 25 recorded agents of 25 December, 17 that failed and 8 that found the text late, saw the places they never had and named causes and ideas; then all voted on the
collected proposals ([`debrief.mjs`](../benchmarks/replay/debrief.mjs)). Most points: finish a cut unit (34), print footnotes (28, built before the vote but after their runs), follow
the read hints (25), look up what the answer would call inferred (19). None of the 25 thought that adding less would have helped.

*What the counts said.* 40 distinct needed places never seen in six development folders, 28.5 shown by the version of the third round in the test script:

| Idea | Places shown |
| --- | ---: |
| Text around open read hints first | 24.8–26.2 |
| Small gaps between two shown pieces first | 19.4 |
| Rest of every cut unit first | 11.2 |
| Lead line of a list added | 27.7 |

These fill before the ranked passages, in the same room, so a gentler form could do better. But the text next to what was shown holds the missing answer no more often than other
text: an agent that sees where the answer stood finds nearness convincing, and forgets the many near texts that held nothing. Count such an idea before building it.

*What was built.* Faults that the experts found, corrected in [`leftovers.mjs`](../plugin/skills/doktimoi/scripts/leftovers.mjs) and `store.mjs`:

- A chance falls with the score **as a share of the question's best score**. A long question matches no passage in full, so its low scores looked alike and none of its passages got room.
- Passages are ordered **by chance**, not by chance for their size, which favoured scraps.
- A repeated extraction warning is charged as printed, in short, and the room is 5,000 tokens.
- Words of a question that no passage holds **count in its possible score**, and an imaginary passage with score 0.4 takes part in its chances. Before this a Finnish question in an English
  folder scored a full 1.0 on one stray word, and the share of the best then made it look certain. This came second, from an objection to the first three.

The product's code, by rules written first. The recordings of the first row are those of `simple-core-2026-12-23-linux`, `go-docs-2026-12-22-linux`, `node-api-2026-12-22-linux`,
`kube-2026-12-22-linux`, `mixed-notes-2026-12-22-linux` and `fi-law-2026-12-19-linux`; `leftovers.mjs --save` writes each place of each run, and a place counts by the share of the runs that had missed it.
The code now gives 28.9: the labels lost a backslash after the table was made, which left one Kubernetes run without one place at the edge of the room.

| Recordings | Places | Before | Three faults corrected | All four |
| --- | ---: | ---: | ---: | ---: |
| Six development folders | 40 | 27.0 | 29.1 | **29.3** |
| The same, with eight questions of other folders in the first batch | 40 | 25.9 | 25.7 | **28.5** |
| 30 other recordings (sqlalchemy, kubernetes, fi-law) | 22 | 15.2 | 16.3 | **16.3** |
| Rust reference | 7 | 5.1 | 5.1 | 5.1 |
| `pointed-to.mjs`, two folders | 46 | 36.4 | 35.4 | 35.2 |
| Tokens added a run, development folders | | 15,611 | 14,797 | 14,801 |

- **The gain is mostly sqlalchemy's** (10.4 to 13.2 of 16). go-docs and node-api lost 0.2 and 0.3 places.
- **Footnotes and links lost 1.2 places.** The rule for the first three allowed 1.0, and they lost exactly that. The fourth had a rule of its own without this test, so this limit is now passed by 0.2.
- **Not built after a test:** dividing the chance by at least 150 tokens, against a paragraph on one line that fills the room. On documents rewritten in that form the order by chance alone lost 1.2 of 46 places, and the division won
  none of them back.

**With agents, 16 pairs of recorded runs that went on live: [not passed](../benchmarks/claude/continued-2026-12-25-linux/README.md), three of four rules.** With the three corrections 2.19 instead of 2.88 needed places a run were never seen, and
9 instead of 7 of 14 known wrong answers came out right. But the runs used 7.4% more tokens, and the rule allowed 5%. The owner decided that tokens may rise for a good reason, so the new choice stays on this branch as the candidate for a comparison
on new folders, where accuracy decides. Each call prints less than before; the extra tokens come from the number of calls, which varies by more than that from run to run, and so may the gain. The fourth correction has not been run with agents.

**An instruction to look up what the answer would call inferred: not passed.** 7 of 22 known wrong answers came out right with it and 8 without (same record).

**Cost of the index** on the Kubernetes documents: 28 MB instead of 11, built in 8 s instead of 5.6. A call takes 0.2 to 0.4 s longer.

**With agents on four unused folders like the owner's: [passed](../benchmarks/claude/four-folders-2026-12-31-linux/README.md), all four rules.** 100 new questions on long Finnish Markdown files, Finnish PDFs, Finnish Word documents and English Office files, three
runs a version and folder. 0 wrong answers of 300 against 10 for the development branch, 1.25 against 2.33 needed places a run never on screen, and 0.89 times its tokens (mean of the folders). The list price a run was 16% higher. Four of the ten wrong answers
lacked a place that the added passages showed the algorithm; the others cannot be credited to it. The branches differ in more than the added passages.

**Repeated on 28 December 2026, on Windows and with that day's code: three of the four rules hold** ([record](../benchmarks/claude/four-folders-2026-12-28-windows/README.md)). 0 wrong answers of 300 against 8, and 0.86 times the tokens. The places never on screen,
1.33 against 2.17 a run, miss their limit (p 0.058 against 0.05), so by the outcomes written before the runs the gain is not repeated in full. Five of the eight wrong answers lacked a place that the added passages showed the algorithm.
The folders were no longer unused: their missed places had been studied on 26 December.

## What the experiments taught

- Fewer or more places in the first answer say little about the last one: agents ask again until they think they are done.
- Almost every wrong answer lacks a place its agent never saw, and mostly for a question it did not ask about again.
- Shares on screen can rule a change out, not in.
- An agent that sees where the missing text stood finds a cause for it that does not hold for the many places where nothing was missing. Its ideas are worth counting, not building at once.
- Test with questions that the folder does not answer as well. The recordings hold almost none, and an error in the scores stayed hidden until some were added.

## Repeating or rewording what was shown

An idea of the owner: text that was on screen and not used could be shown again in other words, from the point of view of the question. In 25
recorded Kubernetes plans 24 of 175 conditions were missing, and 12 of those had been on screen. So this could help plans; wrong SQLAlchemy answers nearly
always lacked a place that was never shown.

Doktimoi has no model to reword with, so only the choice of what to repeat was tested, free of charge. A list of up to 3,000 tokens held the missing
condition in at most 3 of the 12 cases, whether it was made of the shown passages that fit the questions best, of their sentences with a condition word, or of such
sentences whose words the finished plan does not hold.

**Notes written in advance: not passed** ([record](../benchmarks/claude/section-notes-2026-12-25-linux/README.md)). A model wrote short notes about every section
before any question was known, and ten recorded runs wrote their plan again with the notes under the passages they had read. The notes were correct
and in view, but the plans stated 5 of the 11 missing conditions with them and 7 without. Whether a plan states what its agent has read
varies from one writing to the next, and neither more text nor an instruction has changed that so far.

## A stop rule for the added passages (26 December 2026)

Not built. A least worth, the same with each question's two best passages first, and passages that were shown in part all failed a rule written beforehand. The second held after the free test was mended, but built into the product it lost footnotes (1.2 of 46 places) and saved nothing there. Figures and next steps: [`stop-rule-plan.md`](stop-rule-plan.md).

**Why needed places rank low,** traced in 104 recorded runs: of 27 passages that today's code still does not show, the agent had asked in other words for 8, the passage lacks the question's words for 11, and better passages crowded out 7. Not built after free tests: sharing a
question's chance anew among its unread passages, the user's prompt as extra questions, other weights for headings and word pieces, adding up copies of a text, and words that stand in the next passage. The last one gained on recordings (38.3 instead of 35.7 of 47) but lost footnotes.

**Other words for the searches: not built** ([figures and plan](instruction-test-plan.md)). Replayed over 56 recorded runs, the agents' own words left 12.0 of 344 needed places never shown, dropped words added to later asks 12.3, dropped words added to every ask 15.5 to 16.4,
and the user's sentence in the first batch 36.0. The cases that suggested the idea had been picked because the agent's words failed there.
