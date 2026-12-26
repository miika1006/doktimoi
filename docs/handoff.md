# Going on in another session

What a new session needs besides `AGENTS.md`, as of 26 December 2026. Remove this file at the release.

## Goal

Doktimoi stands between an AI agent and a folder of documents: the agent finds the relevant details at least as well as with its own file tools, with fewer tokens. The owner's folders hold
hundreds of long Markdown files, PDFs, Excel and Word files, and the answers are used to plan important things. A lost detail is worse than a used token.

## The owner's decisions

- **The algorithm** (added passages that the session was not shown, `leftovers.mjs`) stays in development until it is the best choice. A failed comparison is no reason to stop it.
- **Accuracy decides.** Tokens may rise for a good reason, must stay below ordinary file tools, and the rise is explained (`AGENTS.md`).
- **Few general mechanisms.** No hand-set rules one after another, and nothing tuned on the documents or runs that judge it. An idea is tested with numbers before it is dropped.
- **No feature is removed,** and `main` is not changed. No pull request, merge or release without asking.
- Agent runs use up the owner's subscription: ask first, with the number of runs and the list price. No run is approved now.
- Everything must work on Linux, Windows and macOS. Work, code and commits are in English; messages to the owner are in Finnish, short and in plain words.

## Where things are

| Subject | File |
|---|---|
| Branches, open decisions, open improvements | [`todo.md`](todo.md) |
| Every search experiment with its numbers | [`search-experiments.md`](search-experiments.md) |
| Free tests on recorded runs, debriefs, continued runs | [`benchmarks/replay/README.md`](../benchmarks/replay/README.md) |
| Text recognition: design and measurements | [`better-ocr-plan.md`](better-ocr-plan.md) |
| Semantic search: design and measurements | [`meaning-search-plan.md`](meaning-search-plan.md) |
| How agents word their searches: free tests (no better instruction found), and the plan of an agent test | [`instruction-test-plan.md`](instruction-test-plan.md) |

## The comparison on four unused folders is finished

[Record](../benchmarks/claude/four-folders-2026-12-31-linux/README.md): all four rules hold. 0 wrong answers of 300 for the algorithm, 10 of 300 for the development branch, 1 of 100 for ordinary file tools. All 28 approved runs are used up, and the verdicts and
the key are committed. The recordings were never committed, because this repository is public; they are only on the machine of that session.

## Next

1. **Go on from the development branch** `claude/nifty-knuth-l0fz2b`. `claude/session-coverage` was merged into it on 25 December 2026 with the owner's approval. `main` is unchanged.
2. **Before a release:** accept or fix the go-16 gap ([`todo.md`](todo.md)) and make agent runs on Windows. Both need the owner's approval, and so does a repeat of the comparison, which
   `AGENTS.md` asks for before a gain in accuracy is claimed. The weekly usage limit stood at 94% on 25 December and resets on 31 December 2026, 03:00 UTC.
3. **Next work: [`stop-rule-plan.md`](stop-rule-plan.md).** Its first step is a tested patch: the two newest corrections of the added passages have a fault each. A stop rule and
   several changes of the ranking were tested and dropped, so do not try them again. The plan has the figures, the rules and the steps with their commands. Its free tests
   need no approval. The four folders no longer count as unused.
