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
