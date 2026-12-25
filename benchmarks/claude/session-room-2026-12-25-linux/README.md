# Leftovers of the session, 6,000 tokens a call

Written on 25 December 2026 before the first run. The owner approved 15 runs.

**Change.** Every `batch` and `read` after the first `batch` prints up to 6,000 instead of [3,000](../session-coverage-2026-12-25-linux/README.md) tokens of the best
passages the session was not shown. Chosen and confirmed on recorded runs ([second round](../../../docs/search-experiments.md#leftovers-of-the-whole-session)).

**Setup.** The plugin of the branch `claude/session-coverage`, no embedding model, Claude Code 2.1.353, `claude-opus-5-5` at medium effort. Ten runs on the 25
SQLAlchemy questions in two sets of five (`sqlalchemy`, `sqlalchemy-repeat`) and five on the 24 Go questions (`go-docs`). "Today" is the development branch: ten
recorded SQLAlchemy runs at `e3770d6` and ten Go runs at `d55cd03`, whose code is the same (one later commit records results). The Go runs were made on another computer (WSL 2), so times are not compared.

**Expected from the free test,** with the product's code: 51 instead of 41 of 77 needed SQLAlchemy places that were never seen; 15 of 36 on Go, where the second
clause of go-16 would be on screen in 8 of 10 runs instead of 6. For at most 31 to 34% more tokens. Possible regression: agents stop sooner or lose their thread.

**Rules.** The change counts as a gain on these tasks only if all of this holds:

1. At least one call in at least 12 of 15 runs printed leftovers. If not, the idea was not tested.
2. At least 92% of the needed SQLAlchemy places are on screen when the agent answers (today 84.9%, with 3,000 tokens 91.2%).
3. At most 5 of 250 SQLAlchemy answers are wrong (today 11), and at most 3 in either set of five, judged without seeing the version.
4. go-16 names the error when no proxies are left in at least 4 of 5 answers (today 6 of 10, ordinary files 5 of 5), and at most one other of the 120 Go answers is
   wrong (today 0 of 240).
5. Every Go run uses fewer tokens than the cheapest ordinary-file run (751,335). For SQLAlchemy no ordinary-file runs of the whole task exist, so that is not checked.

Nothing is tuned on these runs, and no run is left out unless its audit fails. SQLAlchemy and go-docs both had a part in choosing the change, so a pass still needs a task
that did not, before a release.
