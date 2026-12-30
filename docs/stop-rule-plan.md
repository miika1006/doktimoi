# Plan: improve the added passages

As of 28 December 2026, for a session on another computer. Read [`handoff.md`](handoff.md) first for the goal and the owner's decisions.

After the first `batch`, every call adds the best passages the session was not shown until 5,000 tokens are full ([`leftovers.mjs`](../plugin/skills/doktimoi/scripts/leftovers.mjs)). A stop rule and the ideas for ranking were tested and
[dropped](#do-not-try-again). Two faults were corrected, and both corrections had a fault of their own (A and B below). **The patch for A and B was applied on 28 December 2026**, the search part after the
free tests that were still missing: [what was measured and decided](#the-patch).

## Next steps

1. **Prepare.** On Windows use Git Bash; PowerShell changes the quotes in commands. Node 22.16 or later.

   ```sh
   git fetch origin && git switch claude/nifty-knuth-l0fz2b && git pull --ff-only
   npm ci --prefix plugin/skills/doktimoi
   node --test
   ```

2. **Done on 28 December 2026:** the [patch](#the-patch) for faults A and B is applied with its three tests, and the faults of the [code review](code-review.md#corrected-on-28-december-2026) are corrected. Both were checked with
   all tests on Windows and Linux and with the free tests below, without an agent run.
3. **Do not go on with small changes of the ranking.** A change that means nothing moves a set by up to 0.8 places, and recordings with the same questions cannot confirm an idea that came from them.
   - **New questions first.** Write the questions of a new folder before any search, so that an idea can fail on something it did not come from. The four folders have 13 places that were missed, which is too few.
   - **Leave the agent's words as they are:** no other wording beat them in the free tests ([`instruction-test-plan.md`](instruction-test-plan.md): 12.0 of 344 places never shown, against 12.3 to 16.4 with question words added and 36.0 with the user's sentence).
4. **Agent runs.** The repeat of the comparison that `AGENTS.md` asks for before a gain in accuracy is claimed was made on 28 December 2026 on Windows:
   [three of its four rules hold](../benchmarks/claude/four-folders-2026-12-28-windows/README.md), 0 wrong answers against 8, and the places never on screen miss their limit (p 0.058). It cost $23 at list prices and its debriefs $21 more.
   For a next series use a new results folder, write its rules first and use folders that no run has met.

## How to test a change of the algorithm

Write the rule before the run. The rule used so far: together at most 0.5 places fewer, no set over 0.5 fewer; for a change that is meant to find more, at least 1.0 more.

1. **Recorded runs,** half a minute in all, everything is in the repository or its history. Restore the folders of 19 and 22 December first with `git checkout 2221422f -- benchmarks/claude/NAME`, and remove them afterwards. `now` shows the places below; a variant of the choice is an option in `--variants`, a change of the search shows by itself.

   ```sh
   lv() { c=$1; shift; r=; for f; do r="$r --runs benchmarks/claude/$f"; done; node benchmarks/replay/leftovers-variants.mjs --corpus $c $r; }
   lv sqlalchemy simple-core-2026-12-23-linux                                                     # 13.41 of 16
   lv kubernetes kube-2026-12-22-linux/plugin kube-2026-12-22-linux/plugin-repeat                 # 1.80 of 4
   lv mixed-notes mixed-notes-2026-12-22-linux/plugin mixed-notes-2026-12-22-linux/plugin-repeat  # 4.00 of 4
   lv go-docs go-docs-2026-12-22-linux/plugin go-docs-2026-12-22-linux/plugin-repeat w2-go-docs-2026-12-18-linux/default w2-go-docs-2026-12-18-linux/default-repeat          # 8.89 of 13
   lv node-api node-api-2026-12-22-linux/plugin node-api-2026-12-22-linux/plugin-repeat w2-node-api-2026-12-18-linux/default w2-node-api-2026-12-18-linux/default-repeat     # 6.19 of 8
   lv rust-reference rust-reference-2026-12-25-linux/today rust-reference-2026-12-25-linux/today-2  # 5.10 of 7
   lv fi-law fi-law-2026-12-18-linux/plugin                                                       # 2.00 of 2
   ```

   Before the patch of 28 December the row read 13.41, 2.80, 4.00, 8.83, 6.19, 5.10 and 2.00 ([why Kubernetes lost a place](#the-patch)); with the first patch (`d4afa41`) 13.53, 2.90, 3.67, 9.51, 5.88, 5.40 and 2.00, and the footnote test below 34.6.
   Windows and Linux give the same figures to the digit. `--never` in place of a variant lists the places never on screen, with their ranks. The older figures of Go and Node in this file used other sets of runs, so compare only with a run of your own.
2. **Footnotes and links,** two minutes each. Now 35.0 of 46: Rust 8.4 footnotes of 9, 2.0 links of 10, 7.0 plain of 7; PEPs 9.6 of 12 and 8.0 of 8.

   ```sh
   git -c core.autocrlf=false clone https://github.com/python/peps ../peps && git -C ../peps checkout e003f7d714e00bf9432f4caffe9b7f8e3a69282d
   node benchmarks/replay/pointed-to.mjs --folder rust --docs benchmarks/corpora/rust-reference/docs
   node benchmarks/replay/pointed-to.mjs --folder peps --docs ../peps/peps
   ```

3. **The built code** with `leftovers.mjs`, same `--runs`, before and after; a confirmation on recordings that had no part in the idea; tests on small made-up folders in English and Finnish.
4. **After every change:** all tests, push, GitHub's three systems, and the result here, in [`search-experiments.md`](search-experiments.md) and in `CHANGELOG.md`, also if it is negative.

## Open faults

A and B were found in a review of the two corrections, each shown with a made-up folder through `openProject` and its `leftovers`. No recorded run suggested any fault of this list, so the recordings may test the corrections.

**A. An edited file keeps far fewer passages than the correction promises.** *Certain.* `foundAgain` looks for the whole text of a passage, cut and written exactly as before. Eight questions on a copy of the Kubernetes documents, every
file edited in the same way, and the share of the renamed passages that is found again:

| Edit | Now | With the patch |
| --- | ---: | ---: |
| A line added at the top | 93% | 100% |
| A paragraph added after every third heading, which moves the cuts after it | 83% | 100% |
| One word added to every tenth line | 50% | 91% |
| Line ends changed from LF to CRLF, as an editor or Git on Windows does | **2%** | 100% |

In made-up files these lose the passage too: a row added to a CSV file, at the top or at the end; a row added to a Markdown table; a sentence changed beside the answer in the same passage; a renamed file.
*Place:* `foundAgain` in `leftovers.mjs`, `marked` in `leftovers()` of `doktimoi.mjs`.
*Corrected on 28 December by the [patch below](#the-patch), which keeps a mark for every line. The first patch, to which the column "With the patch" belongs:* keep the longest line of the passage, in letters and digits and without the number of a CSV row, instead of its whole text. When a chunk is gone, take the passage of the same source that now holds this line. The record keeps its size, and
footnotes are found as well. In the made-up files above all edits but the renamed file then keep the passage. Of two passages of a file with the same longest line the first is taken; that was so for 12 of the 381.

**B. A short word lost its weight, so a rare short name drowns.** *Certain; a regression of the correction for short words.* Since `"ram"*` also counts "ramp", the search takes "ram" for a common word, and the word itself scores no more than its
longer namesakes. One file holds the answer, 30 others the longer words. The chance of the right passage, and its rank where it is not first:

| Question | Before the correction | Now | Proposed |
| --- | ---: | ---: | ---: |
| "ram limit" (others: "ramp", "limit") | 0.99 | **0.09** | 0.99 |
| "car costs" (others: "card", "care", "costs") | 0.99 | **0.04** | 0.99 |
| "fee each morning" (others: "feed", "each morning") | 0.99 | **0.01, last of 31** | 0.99 |
| "job limit" (answer: "Jobs stop …") | not found | 0.98 | 0.98 |
| "key rotation" (answer: "Keys are …") | not found | 0.98 | 0.98 |
| "työ vuokra" (answer: "työssä") | not found | 0.98 | 0.98 |

*Place:* `passageTerms` and `passages` in `store.mjs`.
*Corrected on 28 December by the [patch below](#the-patch), which takes the better of the two word scores. The first patch (column "Proposed") added them up:* a word of three or four letters without a digit gives two terms, itself and its beginning (`"ram"`, `"ram"*`), and `passages` drops the word itself when no passage holds it, which its count already tells. Without that last
part "job limit" falls to 0.38. It changes only the search, so no index is rebuilt.
*Tried in a copy on the recordings,* by the rule used for the correction itself (at most 0.5 places fewer together, none over 0.5 fewer), written before the run:

| Places shown | SQLAlchemy | Kubernetes | Notes | Go | Finnish law | Node | Rust | Together |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Before the correction | 13.30 | 2.80 | 4.00 | 8.89 | 2.00 | 6.24 | 5.10 | 42.33 |
| Now | 13.41 | 2.80 | 4.00 | 8.83 | 2.00 | 6.19 | 5.10 | 42.33 |
| Proposed | 13.53 | 2.90 | 3.67 | 9.51 | 2.00 | 5.88 | 5.40 | 42.89 |

It passes, and `pointed-to.mjs` gives 34.6 instead of 35.0 of 46 (PEP footnotes 8.8, was 9.6; Rust links 2.4, was 2.0), which its rule allows. All tests of `leftovers.test.mjs` and `references.test.mjs` pass. A question over 70,000 passages took 115 to 168 ms with
short words, 94 to 151 ms before them, so speed is no concern. Build it: the examples decide, and the recordings only show that nothing is lost.

**C. The same line under another heading counts as read.** *Certain that it happens, unsure whether it is worth a change.* "The rental price is 40 euros a day." stands under "Boats" and under "Bikes". Once the one is shown, the other is never added, and the agent does not
learn that bikes cost the same. *Place:* `lineKeys` and `isUnread` in `unread.mjs`, which know lines and not where they stood. In the Kubernetes documents every long line of 4,957 of the 20,113 passages also stands under another heading. Many
of these are standard sentences (how many was not counted), so printing them all again would fill the room with repeats. *A narrow correction to try:* only within one file, and only when the passage holds a number. *Test to add:* the example. Do it only if a real folder shows a loss.

**D. Copies share one chance.** A text that stands in four folders (versions, a copy per customer) gets a quarter of the worth each, 0.22 instead of 0.70 in the example, though it is printed once. Adding up the worth of equal texts failed: 0.8 of 4 places fewer on
Kubernetes, because it also lifts the standard sentences. Leave it until a folder of versions shows a loss.

**E. A short line that was never shown counts as read.** `isUnread` wants 20 letters or digits not shown. When a list was shown but for its last line, "Limit: 40 MB", that line is never added. No recorded place was lost this way.

**F. A footnote can be printed twice in one addition.** *Certain, small.* The footnote is chosen by itself because a passage points to it, and then the passage around it for its own words: `U2 a.md:5-11` and `U3 a.md:9-9`. On the Rust reference 2% of the added characters were
repeats. *Place:* the end of the choice in `renderLeftovers`. *Correction:* before sorting by place, drop a chosen entry whose lines lie inside another chosen one of the same section. *Test to add:* a section with a cafe, a boat and the note "[^1]: Half price in July.", and
another that says "The boat rent is 40 euros a day.[^1]"; the note must stand in the output once.

**Limits, not faults.** A renamed file loses the passages of earlier questions. With the patch a passage that the agent itself edited can come back to it in its new form, because the tool cannot tell who wrote it. The first additions have the least room, because Claude Code shows 30,000 bytes of a call with its own answer: about 18 to 21 passages, later ones 30 to 38, although agents used the early
ones most (16% cited in the second call, 8% in the fifth). Why an excerpt of `sa-18` in a first answer ended in mid-sentence is still open.

**Checked in the review and in order:** speed in a made-up folder of 10,000 files and 70,000 passages (a call after an edit of a 1.5 MB file took 1.4 s, one without an edit 0.6 to 1.2 s; a deleted file costs nothing noticeable); the size of the record (64 KB for a
batch of the most questions, 20, written in one piece); records of earlier versions; paths, which use forward slashes on every system.

### Second review: the rule, written before the run

The search part of the patch counts a short word twice (itself and its beginning), so in "fee photography" the fee weighs double. Two forms are compared on recordings that had no part in choosing it, with the product's
own code (`leftovers.mjs --cli`), against the code before `d91616d`:

- **P,** the first patch: both terms are added up.
- **M:** the higher of the two sums counts, one with the short words as they are, one with their beginnings, both as a share of the first. A short word that no passage holds counts by its beginning.

*Recordings:* the runs without added passages in `meaning-search-2026-12-25-linux`, `two-batches-2026-12-25-linux`, `fi-law-2026-12-19-linux`, `w2-fi-law-2026-12-18-linux`, `w2-kube-2026-12-18-linux`, the `w2a`, `w2b` and `next-read` arms of Go and Node, and the `2026-12-21-windows` ones.
A place counts with the share of the runs that had missed it in which it is shown now. *Passed* when all places together fall by at most 0.3, and no place is shown in over 20% fewer of the runs that had missed it (for one missed by fewer than five runs: in at most one run fewer).
M replaces P only if it passes, a made-up folder shows P worse than the old code where M is not, and `pointed-to.mjs` gives at least as much as with P.

### The patch

*Applied on 28 December 2026. Its text is in `git show 1f7f4f0:docs/stop-rule-plan.md`, that of the first patch in `git show d4afa41:docs/stop-rule-plan.md`.* The first patch kept the longest line of a passage and added up both word scores. The second
review found it worse than the code of that day in two cases, which the applied patch answers with a mark for every line and with the better of the two word scores (M above):

- A longest line that stands in several places of a file (the same general sentence, code line or table row) led to the wrong section. In the Node documents, with a line added at the top of every file, the first patch took a wrong passage for 54 of 361,
  the code of that day for 1, marks for every line for 4. With a word added to every tenth line the first patch found 75% of the passages right, the code of that day 25%, the marks 96%.
- Questions with "how", "what", "does", "mitä" or "wie" lost: the chance of the right passage for "how long does the warranty last" fell from 0.66 to 0.17. M keeps 0.66 and gives "ram", "job" and "työ" what the first patch gave them.

**Measured on 28 December 2026 on Windows, at `1f7f4f0`.** The two rules disagree about the search part, so all four tests are given.

1. **The recorded runs of [the tests above](#how-to-test-a-change-of-the-algorithm).** By their rule (no set over 0.5 fewer) the search part fails:

   | Places shown | SQLAlchemy | Kubernetes | Notes | Go | Finnish law | Node | Rust | Together |
   | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
   | Before the patch | 13.41 | 2.80 | 4.00 | 8.83 | 2.00 | 6.19 | 5.10 | 42.33 |
   | With the patch | 13.41 | 1.80 | 4.00 | 8.89 | 2.00 | 6.19 | 5.10 | 41.39 |

   The whole difference on Kubernetes is one place in one run: `plan-cni` ("networking solution which supports NetworkPolicy") in `kube-2026-12-22-linux/plugin-repeat/3-plugin`, the only run of the ten that had missed it. The code before the patch adds
   it there and the patch does not. A place counts once however many runs missed it, so this one run is a whole place.
2. **The rule of the second review on its own recordings:** 114 runs in which 47 needed places had been missed, replayed with `leftovers.mjs --cli` and three versions of the code. One run was left out, `w2-kube-2026-12-18-linux/w2a/1-plugin`: no version
   can replay it, because one of its calls names a path that is not in the documents. **Passed:** against the code before `d91616d` the places together rise by 0.16 (allowed: 0.3 fewer), and no place is shown in over 20% fewer of the runs that had
   missed it. The largest loss is `plan-zone`, shown in 3 instead of 4 of 10 runs, which the code before the patch loses as well.

   | Places, each with the share of the runs that had missed it | Kubernetes (3) | SQLAlchemy (17) | Finnish law (1) | Go (13) | Node (9) | Notes (4) | Together (47) |
   | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
   | Code before `d91616d` | 1.82 | 12.75 | 1.00 | 9.48 | 7.33 | 3.20 | 35.58 |
   | Code before the patch | 1.76 | 12.75 | 1.00 | 9.55 | 7.33 | 3.20 | 35.58 |
   | With the patch | 1.72 | 12.75 | 1.00 | 9.54 | 7.33 | 3.40 | 35.73 |

3. **Footnotes and links** (`pointed-to.mjs`): 35.0 of 46 with the patch, to the digit what the code before it gives, and more than the 34.6 of the first patch.
4. **Made-up folders:** the two new tests of the search part pass ("ram limit" finds the one file about RAM among thirty about ramps with a chance over 0.9; "how long does the warranty last" keeps the warranty first). The test of the
   marks, "an edit beside a passage, in it or of the line ends keeps it", passes too. None of the recorded tests shows the marks, because they edit no file.

**Decision.** The owner decided on 28 December to apply the part for fault A at once, and the search part if the tests still missing (2 and 3) passed by the rule written for them before the run. They passed, so the whole patch is applied.
**The lost place of test 1 is a known cost of it.** If a new folder shows a loss of the same kind, take the search part back: `passages` and `passageTerms` in `store.mjs` and the two tests named in 4.

- The two tests of the search part closed their handle of the index after the folder was removed, which Windows refuses. They now close it in the test body, as does the older test that had failed GitHub's Windows tests since `d91616d`.
- A record that a session wrote before the patch holds one hash for a passage instead of a mark for every line. It is read as it is, and such a passage is not found again after an edit.

## Why needed places rank low

Traced on 26 December 2026 with today's code of the product on 104 recorded runs of eleven folders (the algorithm's own recordings with their additions taken out, those of the development branch, and the four folders). A place is listed when today's
code does not show it in at least half of the runs that had missed it: 32 places in 27 passages. Finnish law, the mixed notes and the business files have none. The ranks are among all passages, the middle one of the runs, for the agent's best question.

| Cause | Passages | Where |
| --- | ---: | --- |
| **The agent asked in other words:** in the first ten for the question as the user wrote it, below the tenth and at least twice as low for the agent's | 8 | `sa-14`, `sa-23`, `sa-25`, `go-10`, `rr-16`, `cf-12`, `cf-18`, `plan-zone` |
| **The passage lacks words of the question:** below the tenth for the agent's question, and for the user's no better or hardly better | 11 | `sa-02`, `sa-20`, `go-04`, `go-11` (two), `go-16`, `na-18`, `rr-05`, `rr-13`, `rr-14`, `ep-15` |
| **Crowded out:** 2nd to 8th for the agent's question, but others fit better | 7 | `go-19`, `rr-17`, `rr-23`, `cf-05`, `wf-14`, `wf-15`, `plan-cni` |
| Not cut into a findable passage | 0 | |
| Taken for shown | 0 | |
| Fault of the test: the phrase of `wf-14` ends in the middle of a word ("kyttyräloht"), and places are compared by whole words, so it can never count as shown | 1 | |

- **It is a matter of room more than of one wrong rank.** 26 to 45 questions wait for the 20 to 38 passages of one addition, and some 800 passages compete. A passage that is not among the first three unread ones of a question rarely gets in.
- **The worth of a passage does not change while the better ones are printed.** `cf-05` is the best unread passage of its question in every call of five runs and is never printed: the first passage, long since shown, took most of the chance. The
  obvious remedy failed ([below](#do-not-try-again)).
- The words of the headings and the path are in the index of a passage already, so they are not a cause. Words that stand in the next passage are one for five places at least, but [counting them cost footnotes](#do-not-try-again).

## Do not try again

Each was tested by a rule written beforehand. The commits hold the full tables: `git show 6bfd918:docs/stop-rule-plan.md`.

| Idea | Result |
| --- | --- |
| **Stop rule:** add only passages worth at least 0.025 (the sum of their chances over all questions) | 31.2 of 48 places as before and up to 22% fewer tokens, but the confirmation lost 0.5 of 1.5 in `course-fi`: a passage second best for its question had a worth of 0.020 |
| The same, with each question's two best passages first | Held on recordings at the second try, then failed in the product: 1.2 of 46 fewer in `pointed-to.mjs`, no tokens saved, two tests of `leftovers.test.mjs` failed |
| Other limits: 0.03, 0.033, 0.04 | 31.2, 30.4, 27.0 of 48 |
| Room of 4,000 or 3,000 tokens instead of 5,000; 3,000 when nothing was asked since | 29.3, 25.9; 30.0 of 48 |
| Stop at 50 to 80% of all unread worth | No effect: the room is always full first |
| Chance by rank instead of by score | 28.7 to 30.9 of 48 |
| A room that falls from call to call, a budget for the session, tokens per question, a question that is settled, adding only after calls that ask | Not better |
| Count a passage as unread until 70% of it was shown | SQLAlchemy +0.6, `course-fi` -0.5: failed |
| Share a question's chance anew among its unread passages, in full or by half | 36.0 and 35.4 instead of 35.7 of 47; single sets lost 0.8 to 1.0 |
| The user's prompt as questions of its own, with 0.3, 0.5 or all of the chance | 35.5, 35.1, 33.9 instead of 35.7 of 47 |
| Weights of path, heading, pieces and repeated words in `passages()` | 27.8 to 31.0 instead of 30.6: a plateau |
| Four-letter pieces of a question also by their beginning | 35.3 instead of 35.7 |
| **A question's word may stand in the next passage** (share 0.4, only the one after) | The only idea that lifted places in several folders: 38.3 instead of 35.7 of 47, confirmed with 25.4 instead of 23.5 of 35, all of it SQLAlchemy's. Built, it failed `pointed-to.mjs`: 34.2 instead of 35.0 of 46, twice. The four folders gained nothing |
| One room of added passages shared by all calls of a round, instead of a room for each | 128 instead of 156 of 222 needed places on 30 December, for 4 to 5% fewer tokens in a run. The rule allowed 5% fewer places |

- **Why stop rules fail:** a chance says how well a passage fits, not whether the first answer already held everything. In small folders, or with many passages alike, single worths are small although the passages fit. Passages that come first by rank push out
  footnotes, which have a quarter of the chance of the text that points to them.
- **Why ranking changes fail:** the room is fixed, so what lifts one place pushes out another.
- **A new attempt needs a new reason,** and for the next-passage idea one why footnotes should keep their place, with new questions in a new folder.
- **`sa-18`,** never printed in nine recorded runs, is no fault: today's code prints it in 7 of the 9.
- **Printing a shared source or section line once** would save 1 to 3% of the added tokens. Not worth doing first.
- **Do not overrate the cost.** On the [four folders](../benchmarks/claude/four-folders-2026-12-31-linux/README.md) a run cost 16% more at list price than without the algorithm but used fewer tokens in all, and much of the 31% rise in `course-fi` comes from one run of three.

The recordings of the four folders are not in the repository, because it is public and they hold long excerpts. Their figures cannot be repeated from a fresh copy.
