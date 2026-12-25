# Leftovers of the session on documents that had no part in making them

Written on 25 December 2026 before the first run. The owner approved these ten runs.

**Question.** Does the search of the branch `claude/session-coverage` (every later call also prints up to 6,000 tokens of the best passages the session was not shown, footnotes and linked
sections included) give better answers than today's search on ordinary questions about a folder that did not suggest any part of it?

**Setup.** [`rust-reference`](../../corpora/rust-reference/README.md), 25 questions in one task. Five runs with the branch (`leftovers`, `8b71258`) and five with the development
branch (`today`, `e3770d6`), the two sets at the same time on the same computer. No embedding model, Claude Code 2.1.353, `claude-opus-5-5` at medium effort.

**Expected.** More of the needed places on screen at the answer, for about as many tokens. Possible regression: agents trust the added passages and stop sooner, or lose their thread.

**Rules.** The branch counts as better on this task only if all of this holds:

1. At least one call in at least 4 of its 5 runs printed leftovers. If not, the idea was not tested.
2. A larger share of the 40 needed places is on screen when the agent answers than with today's search, or both are at 97% or more.
3. At least 3 fewer of 125 answers are wrong than with today's search, judged without seeing the version. A smaller difference either way is called "no difference shown";
   3 or more additional wrong answers is a regression.
4. Its mean tokens are at most 1.25 times today's.

Nothing is tuned on these runs, and no run is left out unless its audit fails. **Not checked:** ordinary files on this task, so the rule that every run stays below them is open here.

**Note, written before any answer was read.** The runner stopped both sets after their first run: its audit took the words `tail call` in a question (rr-15) for the shell command `tail`. The
agents had run only allowed commands. The audit now leaves out the text of a question (`tests/benchmark.test.mjs`). Run 1 of each version was audited again and is kept, with the first
verdict in `auditBeforeFix` of `summary.json`; tokens of these two runs had been seen by then. The runner does not resume after a change of its own code, so runs 2 to 5 are in
`leftovers-2` and `today-2`. The measured plugin code did not change.

## Result: not passed, two of four rules

All ten runs passed their audit. List price $5.90: $3.76 for the branch, $2.15 for today's search.

| Rule | Limit | Branch | Today | Holds |
|---|---|---|---|---|
| 1. Runs that printed leftovers | 4 of 5 | 5 | – | yes |
| 2. Needed places on screen at the answer | more than today | 95.0% (190 of 200) | 92.0% (184 of 200) | yes |
| 3. Wrong answers | 3 fewer than today | 2 of 125 | 4 of 125 | **no**, no difference shown |
| 4. Mean tokens | 1.25 times today's | 280,273 (**1.45 times**) | 193,922 | **no** |

**Every wrong answer lacked a needed place that was never on screen**, in both versions, as in the [15 runs on SQLAlchemy and Go](../session-room-2026-12-25-linux/README.md):

| Version | Question | What was wrong |
|---|---|---|
| Branch | rr-16 | leaves out that the rule applies only if the type cannot be copied |
| Branch | rr-13 | right, but calls the documented answer for a constant an inference (strict) |
| Today | rr-23, twice | says the documents do not tell what happens in other positions |
| Today | rr-07 | misses that a macro's negative literal becomes two tokens |
| Today | rr-06 | leaves out one of two conditions (borderline) |

**Why the tokens rose.** Every call after the first batch filled its room: 12,900 to 24,000 characters were added to each, also when an agent read eight lines. Agents made as many rounds as today (5.2 and
5.4), so nothing was saved elsewhere, and every later round sends the added text again. In 17 cases an added passage was the first to show a needed place (3.4 a run); agents with
today's search found most of those places by asking again. On SQLAlchemy and Go the branch had used 6 and 18% fewer tokens, because agents there made fewer calls.
The room does not depend on how likely the best unread passage still is to hold an answer. That is the weakness this task shows.

**Judging.** All 250 answers were read without the version: those `check-answers.mjs` leaves open in [`review/sheet.md`](review/sheet.md), and those it accepted by itself in
[`review/rest-sheet.md`](review/rest-sheet.md) (written by `review/rest-sheet.mjs`; two of the six wrong ones were among them). The verdicts were committed before the key was opened.
The judge is the session that wrote the code and the questions.

**Limits.** Five runs a version cannot tell 2 from 4 wrong answers. Two of today's runs lost a round to a first command that the hook did not approve; the tokens include it.
No ordinary-file runs. One operating system.

To repeat: `node measure.mjs` in this folder. The count of all answers: `review/verdicts.json` and `review/rest-verdicts.json` with their key files.
