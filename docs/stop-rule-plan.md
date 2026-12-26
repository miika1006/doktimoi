# Plan: improve the added passages

Written on 26 December 2026 for a session on another computer. Read [`handoff.md`](handoff.md) first for the goal and the owner's decisions.

**State: the stop rule and the ideas for ranking were tested and dropped. Two faults found on the way are corrected. What is left needs new questions or the owner's consent to agent runs** ([steps](#steps)).

## The problem

After the first `batch`, every call adds the best passages the session was not shown until 5,000 tokens are full ([`leftovers.mjs`](../plugin/skills/doktimoi/scripts/leftovers.mjs)), even when only
unlikely ones are left. On the [four folders](../benchmarks/claude/four-folders-2026-12-31-linux/README.md) a run cost 16% more at list price than without the algorithm. In `course-fi`, a `read` that itself prints
2,000 characters gets about 15,000 more, call after call.

Do not overrate it. The algorithm used fewer tokens in all, and much of the 31% rise in `course-fi` comes from one run of three. This saves cost; it is no proven gain in accuracy.

## The stop rule that was tested

A passage's *worth* is the sum of its chances over all questions asked so far. Two rules, neither of which depends on a folder:

1. **Each question's two best passages come first,** if they are still unread, whatever their worth.
2. **Of the rest, only passages worth at least 0.025 are added.**

Rule 2 alone fails (below): a passage can be second best for one question and still have a small worth, because many others score almost the same.

In `renderLeftovers`, `questions` holds one list per question: the likely passages, best first, and after them what those point to (`followed`).

```js
// A question's best passages, added before the rest and whatever their chance (docs/stop-rule-plan.md).
const FIRST = 2;
// The answers a passage is expected to bring, over all questions, below which it is not worth its tokens.
const LEAST = 0.025;

// In the loop that fills `pool`, mark an entry `early` when it is among the first FIRST of any question.
// Before renderRetrieval and tokens() are called for it, which also saves time:
if (!early && worth < LEAST) continue;
// Instead of the order by worth alone:
items.sort((a, b) => b.early - a.early || b.worth - a.worth);
```

- With nothing chosen the function already returns `''`, so the call prints its own answer without the lead line.
- The index and the session file keep their form: no new `converterVersion`.
- `references/retrieve.md`: add half a sentence that less or nothing is added when nothing likely is left. `SKILL.md` stays.

## What was tested

[`leftovers-variants.mjs`](../benchmarks/replay/leftovers-variants.mjs), which got the options `least`, `mass`, `again`, `rank` and `turn` for this. It counts how many places that some recorded run never saw the
added passages would have shown. Six folders, 48 places:

| Variant | Shown, of 48 | Added tokens: Go, Kubernetes, notes, Node, Rust, SQLAlchemy |
| --- | ---: | --- |
| Now | 31.2 | 13,223, 11,970, 12,880, 6,293, 19,674, 26,030 |
| `least` 0.025 | 31.2 | -5%, 0%, -22%, -1%, 0%, -8% |
| `least` 0.03 | 31.2 | -13%, -2%, -32%, -3%, -6%, -20% |
| `least` 0.033 | 30.4 | -19%, -3%, -38%, -5%, -10%, -28% |
| `least` 0.04 | 27.0 | -33%, -10%, -47%, -10%, -18%, -40% |
| Smaller room, 4,000 | 29.3 | -20%, -14%, -20%, -20%, -17%, -11% |
| Smaller room, 3,000 | 25.9 | -40%, -32%, -40%, -40%, -37%, -29% |
| `again` 3,000: less room when nothing was asked since the last addition | 30.0 | -16%, -11%, -12%, -4%, -14%, -16% |
| `mass` 50 to 80% of all unread worth | 31.2 | 0%: the room is always full first |
| `rank` 0.25, 0.5, 1: chance by rank instead of score | 30.9, 30.3, 28.7 | 0% |
| `turn` 2 | 31.1 | 0% |
| **`turn` 2 with `least` 0.025** | **31.1** | -5%, 0%, -21%, 0%, 0%, -7% |
| `turn` 2 with `least` 0.03 | 31.1 | -12%, -2%, -31%, -3%, -5%, -18% |
| `turn` 3 with `least` 0.03 | 30.7 | -11%, -2%, -30%, -2%, -5%, -15% |

**The confirmation of `least` 0.025 alone failed.** The rule, committed before the run (`8967e70`): on the 12 recorded development runs of the four folders the places shown fall by at most 0.3 together, no place in over 20%
fewer of its runs, and at least 5% fewer added tokens on average.

| Folder | Places | Now | `least` 0.025 | `turn` 2 with `least` 0.025 | `turn` 2 with `least` 0.03 |
| --- | ---: | ---: | --- | --- | --- |
| `course-fi` | 4 | 1.5 | **1.0**, -10% | 2.0, -10% | 2.0, -24% |
| `ely-pdf` | 2 | 1.0 | 1.0, -36% | 1.0, -34% | 1.0, -41% |
| `word-fi` | 5 | 2.5 | 2.5, 0% | 2.5, -1% | 2.5, -1% |
| `business-office` | 2 | 2.0 | 2.0, -47% | 2.0, -46% | 2.0, -55% |

It lost 0.5 in `course-fi`: a passage of worth 0.0204 that was second best for its question. In all three runs of the algorithm itself the same place (`cf-05`) was never on screen, for the same reason. Rule 1 comes from
this case, **so the four folders do not confirm the combination.**

- **0.025 rather than 0.03,** though 0.03 saves more and lost nothing here: 0.033 loses places, and a lost detail is worse than a used token. Do not move the number to make a rule hold.
- **Tried in an earlier round and not better:** a room that falls from call to call, a budget for the session, tokens per question, a question that is settled after some passages, adding only after calls that ask something.
- **What no stop rule can do:** a chance says how well a passage fits, not whether the first answer already held everything. Rust, which suggested the change, does not gain.
- **What the free test cannot see:** an agent that gets less text may call more often.

## The combination failed its confirmation too

The rule, committed before the run (`32b968b`): on recordings that had no part in the choice, the places shown fall by at most 0.3 together, and none is shown in over 20% fewer of its runs.

| Recordings | Places | Now | `turn` 2 with `least` 0.025 | Added tokens |
| --- | ---: | ---: | ---: | ---: |
| SQLAlchemy, 10 runs of 25 December | 17 | 12.190 | 11.857 | -14% |
| Kubernetes, 10 runs of 25 December | 3 | 2.133 | 2.133 | -2% |
| Finnish law, 10 runs of 18 December | 2 | 2.000 | 2.000 | -27% |

The loss is 0.333, one place in one of the three runs that had missed it. That is over 0.3, so it fails. `turn` 2 alone lost nothing here, but gained nothing either.

## A passage that was shown in part

Found with the new option `--never`: in nine of the ten SQLAlchemy runs of the algorithm in `session-room-2026-12-25-linux` the place of `sa-18` ranked third for a question and was never on screen. The free test drops a passage once
half of it was shown. With `partly` 0.7 the six folders showed 35.3 of 48 places instead of 31.2 for the same tokens. **It failed as well** (rule in `884c53f`: at least 1.0 place more, none in over 20% fewer of its runs):
SQLAlchemy gained 0.6, `course-fi` lost 0.5, five other sets stayed the same.

**The product does not have the half rule.** `isUnread` in [`unread.mjs`](../plugin/skills/doktimoi/scripts/unread.mjs) counts a passage as unread while lines with 20 letters or digits of it were not shown. So the row "now" in the tables above is not
quite the product, and part of what `partly` 0.7 gained is probably in the product already.

**Why `sa-18` was not printed: it waited in the queue, it was not taken for shown.** Traced through the product's code on the nine runs that missed it, with their recorded additions taken out:

- `isUnread` calls the passage unread in every call. It costs 161 tokens, so its size is no obstacle either.
- It is third for the question that asks for it, but the first two score 1.5 and it scores 0.66 of that, so its chance is 0.045 to 0.054. Its question then adds nothing more to it.
- In the call after the first batch 25 to 26 questions compete, and in the later ones up to 45. The passage stands 50th to 62nd by worth, and the room ends after about 20 to 35 passages. It moves up only as the passages before it are printed, and reaches the room in the fourth or fifth added block.
- The recorded version was an older one (chance by absolute score, order by chance for the size), in which it stood about 260th. **Today's code prints it in 7 of the 9 runs.** So no fault is left here, and nothing should be built for it.

## The test was mended, and the stop rule dropped

[`leftovers-variants.mjs`](../benchmarks/replay/leftovers-variants.mjs) now asks the product's own `isUnread` what is unread. Its row "now" agrees with the product's code (`leftovers.mjs`) on 48 of 48 places in Go and 71 of 72 in SQLAlchemy. The one
difference is unexplained; the test guesses the cost of a passage's reference and labels, which may tip a passage at the end of the room. **All tables above are from before this change.** `now` shows more in some folders since then (SQLAlchemy 13.3 of 16, was 12.4).

The comparison was repeated once, with the same variant (`turn` 2 with `least` 0.025), recordings and rule:

| Recordings | Places | Now | Variant | Added tokens |
| --- | ---: | ---: | ---: | ---: |
| SQLAlchemy | 17 | 13.19 | 12.86 | -10% |
| Kubernetes | 3 | 1.80 | 2.13 | 0% |
| Finnish law | 2 | 2.00 | 2.00 | -20% |

It held: 16.99 together both times. So it was built in a copy of the product and measured with `pointed-to.mjs`, rule: at most 0.5 of 46 fewer.

| Places after three calls | Now | Variant |
| --- | ---: | ---: |
| Rust: footnotes, of 9 | 8.4 | 7.4 |
| Rust: links, of 10, and plain, of 7 | 2.0, 7.0 | 2.0, 7.0 |
| PEPs: footnotes, of 12 | 9.6 | 9.4 |
| PEPs: plain, of 8 | 8.0 | 8.0 |
| Tokens a session: Rust, PEPs | 22,881, 19,038 | 22,873, 19,003 |

**It failed: 1.2 fewer, and no tokens saved.** Passages that come first by rank push out footnotes, which have a quarter of the chance of the text that points to them. Two tests of `tests/leftovers.test.mjs` failed as well: in small folders, or with many passages
alike, single worths are small although the passages fit. A worth that depends on how many passages score alike is no measure of need. **Do not try another limit, order or room without a new reason.**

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
  obvious remedy failed ([below](#ideas-tried-for-the-ranking)).
- The words of the headings and the path are in the index of a passage already, so they are not a cause. Words that stand in the next passage are one, for `sa-23`, `sa-25`, `go-11`, `na-18` and `rr-14` at least: counting them in part
  brought those places into more runs ([below](#a-questions-word-may-stand-in-the-next-passage-passed-on-recordings-failed-on-footnotes)).

## Ideas tried for the ranking

All in a copy of `leftovers-variants.mjs` with the product's `isUnread`. "Six folders" are the recordings of the first table, Rust with those of today's search; "confirming" are the three sets of the stop rule and the development runs of the four folders.

| Idea | Six folders and Finnish law, now 35.7 of 47 | Confirming, now 23.5 of 35 | Verdict |
| --- | ---: | ---: | --- |
| A question's chance is shared anew among its unread passages: each chance divided by 1 minus the chances of the passages shown | 36.0 | 23.9 | Failed: SQLAlchemy -0.8, Word files -1.0 |
| The same by half | 35.4 | 24.2 | Failed: Kubernetes -1.0, gain within noise |
| The user's prompt, each paragraph and list item a question of its own, with 0.3, 0.5 or all of the chance | 35.5, 35.1, 33.9 | not run | Failed |

Weights of the two scores in `passages()` of `store.mjs`, on the same folders without Rust (now 30.6):

| Change | Shown |
| --- | ---: |
| Path and heading at half, a quarter or an eighth of the text's weight | 30.7, 31.0, 29.4 |
| Pieces count less for a passage's length (weight 3, 8 in `bm25(pieces_fts)`) | 29.0, 27.8 |
| Pieces at half or double the share of the words | 30.9, 29.5 |
| Repeated words count more (weight 3 instead of 8) | 30.0 |

The weights lie on a plateau. Nothing here is worth building, and the reason is the same each time: the room is fixed, so what lifts one place pushes out another.

### A question's word may stand in the next passage: passed on recordings, failed on footnotes

**Idea.** A passage of 600 bytes often states a rule in one passage and names the thing it is about in the text or example after it. So a word or piece of the question that a passage lacks counts in part when the passage after it in the same section holds it. It is not
the same as the earlier attempts to lend the score of the section or the chance of a neighbour, which also lifted passages beside a good one for words they already had.

| Share counted | From the passage | Go | Kubernetes | Notes | Node | Rust | SQLAlchemy | Together |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 (now) | | 5.10 | 2.80 | 4.00 | 5.38 | 5.10 | 13.30 | 35.7 |
| 0.2, 0.4 | before | 5.10, 5.07 | 1.80, 1.80 | 4.00, 4.00 | 5.38, 5.38 | 5.60, 6.00 | 13.42, 13.71 | 35.3, 36.0 |
| 0.2, 0.4 | before and after | 5.30, 5.47 | 1.80, 1.80 | 4.00, 4.00 | 5.38, 6.38 | 5.60, 6.33 | 13.31, 13.35 | 35.4, 37.3 |
| 0.6, 0.8 | before and after | 4.17, 3.58 | 1.80, 1.10 | 3.08, 2.14 | 5.73, 4.77 | 7.00, 6.33 | 13.46, 12.17 | 35.2, 30.1 |
| **0.4** | **after** | 5.50 | 1.80 | 4.00 | 6.38 | 6.27 | 14.31 | **38.3** |

**Confirmation of "after, 0.4", by a rule written before the run** (together at least 1.0 place more, no set more than 0.5 fewer): SQLAlchemy 15.30 instead of 13.19, Kubernetes 1.60 instead of 1.80, Finnish law and the four folders the same. Together 25.4 instead of
23.5 of 35, so it **passed. But the whole gain is SQLAlchemy's**, whose questions are the same as in the choice; the four folders, whose questions are new, gained nothing and lost nothing.

The places gained are `sa-23` and `sa-25` (now in all ten runs), `go-11`, `na-18`, `rr-14` and `rr-23`; lost in one or two runs are `sa-14`, `plan-clock` and `plan-cni`.

**Built in a copy of the product it failed `pointed-to.mjs`:** 34.2 instead of 35.0 of 46 places, and the rule allows 0.5 fewer. Rust: footnotes 8.0 (now 8.4), links 2.0 (2.0), plain 7.0 (7.0); PEPs: footnotes 9.2 (9.6), plain 8.0 (8.0). The tokens are the same. All
13 tests of `tests/leftovers.test.mjs` passed. A question took 63 ms instead of 27 on the Kubernetes documents (20,113 passages), because the matches of every single term are read.

**One more try, with words only and a share of 0.8** (cheaper, and the rule the same): 39.0 instead of 35.7 on the first seven sets, 25.4 instead of 23.5 on the confirming ones with the same distribution, but again 34.2 of 46 in `pointed-to.mjs`. **Closed: do not try other
shares.** It is still the only idea that lifted places in several folders (Go, Node, Rust, SQLAlchemy). A new attempt needs a reason why footnotes should keep their place, and a new folder with new questions, because on the four folders it did nothing.

## Faults found in the code

Each was shown with a folder of a few made-up files, through `openProject` and its `leftovers`. No recorded run suggested them, so the recordings may test their corrections.

1. **A question forgets its places when their file is edited.** `chunkId` is made of the source, the line numbers and the text, and `asked-` keeps chunk names. One line added at the top of a file changes every name in it, `section(chunk)` finds nothing, and
   all earlier questions lose all their passages in that file for the rest of the session. In the example the passage is printed without the edit and never after it. This meets everyone who edits the documents while asking about them.
   *Correction:* keep with each passage a hash of its source and of its text, both salted with the session as in `unread.mjs`. When a chunk is gone, cut only the file with that source hash anew and take the passage with the same text. The index stays as it is. [Built.](#two-corrections-built-on-26-december-2026)
2. **Short words match only in the very form of the question.** `passageTerms` makes a beginning (`"polic"*`) only of words of five letters or more, and `piecesOf` keeps words of up to four letters whole. So "job limit" finds nothing in "Jobs stop after nine
   hours", "key rotation" nothing in "Keys are changed", and "työ" nothing in "työssä". The first answer finds such words, English and Finnish, because it stems them.
   *Correction, [built](#two-corrections-built-on-26-december-2026):* in `passageTerms`, a word of three or four letters without a digit also by its beginning (`"job"*`). The four examples are found, and the seven sets below show 35.5 instead of 35.7 places, none more than 0.2 fewer. That passed a rule
   written first (at most 0.5 fewer). It changes only the search, so no index is rebuilt. Doing the same for the four-letter pieces gave 35.3, so leave them. The gain is proved by the examples only, not by a recording.
3. **Copies share one chance.** A text that stands in four folders (versions, a copy per customer) gets a quarter of the worth each, 0.22 instead of 0.70 in the example, though it is printed once. *The obvious correction failed:* adding up the worth
   of equal texts before sorting lost 0.8 of 4 places on Kubernetes, because it also lifts the standard sentences that many pages repeat. Leave it until a folder of versions shows a loss.
4. **A short line that was never shown counts as read.** `isUnread` wants 20 letters or digits not shown. When a list was shown but for its last line, "Limit: 40 MB", that line is never added. No recorded place was lost this way.
5. **The first additions have the least room.** Claude Code shows 30,000 bytes of a call, the call's own answer included. The second batch of a run prints most, so its addition ends after about 18 to 21 passages, later ones after 30 to 38, although the agents used the early additions
   most (16% cited in the second call, 8% in the fifth). This is a limit of the host, not a fault to correct.

No fault was shown in the first answer: a wrapped sentence with its condition on the next line came out whole at budgets of 300 and 2,400, so why an excerpt of `sa-18` ended in mid-sentence is still open.

## Second review: faults still open

Found on 26 December 2026 in a review of the two corrections. Each was shown with a made-up folder, through `openProject` and its `leftovers`.

**A. An edited file keeps far fewer passages than the correction promises.** *Certain.* `foundAgain` looks for the whole text of a passage, cut and written exactly as before. Eight questions on a copy of the Kubernetes documents, every
file edited in the same way, and the share of the renamed passages that is found again:

| Edit | Now | By the passage's longest line |
| --- | ---: | ---: |
| A line added at the top | 93% | 100% |
| A paragraph added after every third heading, which moves the cuts after it | 83% | 100% |
| One word added to every tenth line | 50% | 92% |
| Line ends changed from LF to CRLF, as an editor or Git on Windows does | **2%** | 100% |

In made-up files these lose the passage too: a row added to a CSV file, at the top or at the end; a row added to a Markdown table; a sentence changed beside the answer in the same passage; a renamed file.
*Place:* `foundAgain` in `leftovers.mjs`, `marked` in `leftovers()` of `doktimoi.mjs`.
*Correction:* keep the key of the passage's longest line instead of the hash of its text, counted in letters and digits as `lineKeys` in `unread.mjs` does; that also drops line ends and markup. When a chunk is gone, take the first passage of the same source
that holds a line with this key. Leave out the number of a CSV row (`row 5: `), which changes with every row above it. The record stays the same size. Search all lines of the section, not only whole passages, and a footnote is found as well.
*Test to add:* the edits of the table above on small files, in `tests/leftovers.test.mjs` beside "an edited file keeps its passages".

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
*Correction (column "Proposed"):* a word of three or four letters without a digit gives two terms, itself and its beginning (`"ram"`, `"ram"*`), and `passages` drops the word itself when no passage holds it, which its count already tells. Without that last
part "job limit" falls to 0.38. It changes only the search, so no index is rebuilt.
*Tried in a copy on the recordings,* by the rule used for the correction itself (at most 0.5 places fewer together, none over 0.5 fewer), written before the run:

| Places shown | SQLAlchemy | Kubernetes | Notes | Go | Finnish law | Node | Rust | Together |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Before the correction | 13.30 | 2.80 | 4.00 | 8.89 | 2.00 | 6.24 | 5.10 | 42.33 |
| Now | 13.41 | 2.80 | 4.00 | 8.83 | 2.00 | 6.19 | 5.10 | 42.33 |
| Proposed | 13.53 | 2.90 | 3.67 | 9.51 | 2.00 | 5.88 | 5.40 | 42.89 |

It passes, and `pointed-to.mjs` gives 34.6 instead of 35.0 of 46 (PEP footnotes 8.8, was 9.6; Rust links 2.4, was 2.0), which its rule allows. All tests of `leftovers.test.mjs` and `references.test.mjs` pass. A question over 70,000 passages took 115 to 168 ms with
short words, 94 to 151 ms before them, so speed is no concern. Build it: the examples decide, and the recordings only show that nothing is lost.
*Test to add:* the first and the fourth row, in "a short word finds its other forms".

## Two corrections, built on 26 December 2026

- **Short words** (`passageTerms` in `store.mjs`): a word of three or four letters now matches by its beginning, as longer ones did, so "job" finds "jobs" and "työ" finds "työssä". The index is the same. What it may cost: "fee" also finds "feed".
- **Edited files** (`foundAgain` in `leftovers.mjs`): a line added at the top of a file renames its sections, and earlier questions lost their passages there. The session's record now also keeps a hash of the source and of the text, by which they are
  found again. A footnote or a linked opening is cut in another way and may still be lost.

Both are faults proved with made-up files, not gains on recordings. On the final code: `pointed-to.mjs` 35.0 of 46 as before; `leftovers.mjs` shows 56 instead of 55 of 72 missed places in SQLAlchemy and 17 instead of 18 of 48 in Go, counted over all runs. All tests pass on
Linux.

## Steps

1. **Prepare.** On Windows use Git Bash; PowerShell changes the quotes in `--variants`.

   ```sh
   git fetch origin && git switch claude/nifty-knuth-l0fz2b && git pull --ff-only
   npm ci --prefix plugin/skills/doktimoi
   node --test
   ```

2. **Done:** the two corrections above.
3. **Do not go on with small changes of the ranking.** Shares, weights, order, room, the user's own prompt and copies were all tried and stay within the noise: a change that means nothing moves a set by up to 0.8 places. A set of recordings with
   the same questions cannot confirm an idea that came from them. What could still help, in this order:
   - **New questions first.** Write the questions of a new folder before any search, so that an idea can fail on something it did not come from. The four folders have 13 places that were missed, which is too few.
   - **The agent's words** are the cause with the most folders. The instruction in `SKILL.md` asks for "2–4 distinctive words", and in eight cases the user's own question ranks the passage far better. Adding the user's prompt to the added passages did not help, but
     asks that keep the words of the question were not tested. `replay.mjs reworded` shows the first answer free of charge; whether agents ask better needs agent runs.
   - The list of never-shown places, with ranks: `node benchmarks/replay/leftovers-variants.mjs --corpus NAME --never --runs FOLDER`.
4. **For every change of the algorithm,** in this order: a variant in `leftovers-variants.mjs` on the six folders; a confirmation on recordings that had no part in the idea; the built code with `leftovers.mjs` and `pointed-to.mjs` (at most 0.5 of 46
   fewer) before and after; tests on small made-up folders in English and Finnish.
5. **After every change:** all tests, push, GitHub's tests on Linux, Windows and macOS, and the result here, in [`search-experiments.md`](search-experiments.md) and in `CHANGELOG.md` (Unreleased), also if it is negative.
6. **Agent runs only with the owner's consent.** They belong in the repeat of the comparison that `AGENTS.md` asks for before a gain in accuracy is claimed: 28 runs, about $20 at list price; the weekly limit resets on 31 December 2026,
   03:00 UTC. Use a new results folder and write its rules first. The four folders are no longer unused, so say so or use new ones.

## Not worth doing first

- **Printing a shared source or section line once.** References and labels take 8 to 28% of the added tokens, but few of them repeat: joining neighbours would save 1 to 3%.
- **Places the algorithm still never showed** on the four folders: `cf-18` (second for the original question, but 7th to 85th for the agent's own words), `ep-15` (8th to 19th), `wf-14` and `wf-15` (5th to 7th; the second place of `wf-14`
  is a fault of the test, see above). These are misses of ranking, which neither rule changes.

The recordings of the four folders are not in the repository, because it is public and they hold long excerpts. Their figures above cannot be repeated from a fresh copy.
