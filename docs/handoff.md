# Going on in another session

What a new session needs besides `AGENTS.md`, as of 28 December 2026. Remove this file at the release.

## Goal

Doktimoi stands between an AI agent and a folder of documents: the agent finds the relevant details at least as well as with its own file tools, with fewer tokens. The owner's folders hold
hundreds of long Markdown files, PDFs, Excel and Word files, and the answers are used to plan important things. A lost detail is worse than a used token.

## The owner's decisions

- **The algorithm** (added passages that the session was not shown, `leftovers.mjs`) stays in development until it is the best choice. A failed comparison is no reason to stop it.
- **Accuracy decides.** Tokens may rise for a good reason, must stay below ordinary file tools, and the rise is explained (`AGENTS.md`).
- **Few general mechanisms.** No hand-set rules one after another, and nothing tuned on the documents or runs that judge it. An idea is tested with numbers before it is dropped.
- **No feature is removed,** and `main` is not changed. No pull request, merge or release without asking.
- **The cost of agent runs is no concern in development** (the owner, 28 December 2026): no price is estimated or asked about before runs, and they may be made on the owner's Windows machine when the work needs them. Say which runs are made and how many.
  Tokens and price matter in the result: the skill must work with fewer tokens, and if possible cheaper.
- Everything must work on Linux, Windows and macOS. Work, code and commits are in English; messages to the owner are in Finnish, short and in plain words.

## Where things are

| Subject | File |
|---|---|
| Branches, open decisions, open improvements | [`todo.md`](todo.md) |
| Code review of the whole skill, 28 December: the faults, how each was corrected, what is still open | [`code-review.md`](code-review.md) |
| Every search experiment with its numbers | [`search-experiments.md`](search-experiments.md) |
| Free tests on recorded runs, debriefs, continued runs | [`benchmarks/replay/README.md`](../benchmarks/replay/README.md) |
| Text recognition: design and measurements | [`better-ocr-plan.md`](better-ocr-plan.md) |
| Semantic search: design and measurements | [`meaning-search-plan.md`](meaning-search-plan.md) |
| How agents word their searches: free tests (no better instruction found), and the plan of an agent test | [`instruction-test-plan.md`](instruction-test-plan.md) |

## The comparison on four unused folders is finished

[Record](../benchmarks/claude/four-folders-2026-12-31-linux/README.md): all four rules hold. 0 wrong answers of 300 for the algorithm, 10 of 300 for the development branch, 1 of 100 for ordinary file tools. All 28 approved runs are used up, and the verdicts and
the key are committed. The recordings were never committed, because this repository is public; they are only on the machine of that session.

**The repeat, 28 December 2026, on Windows and with that day's code** ([record](../benchmarks/claude/four-folders-2026-12-28-windows/README.md)): **three of the four rules hold, and the rule on places never on screen fails narrowly**
(1.33 against 2.17 a run, p 0.058 with a limit of 0.05). 0 wrong answers of 300 for the algorithm again, 8 of 300 for the branch before it; 254,000 tokens a run against 309,000. By the outcomes written before the runs the gain is
therefore not repeated in full, and what to make of it is the owner's decision. The folders were no longer unused. The debriefs cost as much again as the runs ($21 on top of $23 at list prices).

## Next

1. **Go on from the development branch** `claude/nifty-knuth-l0fz2b`. `claude/session-coverage` was merged into it on 25 December 2026 with the owner's approval. `main` is unchanged.
2. **Before a release:** fix the go-16 gap ([`todo.md`](todo.md)). The owner said on 28 December 2026 that nothing accepted for an earlier release is accepted in this development
   version: every known gap is open again until it is fixed or accepted anew. Agent runs on Windows are made (the repeat above); the release checks of `AGENTS.md` on the benchmark tasks are not.
   The weekly usage limit noted here earlier belonged to the machine of another session. On the owner's Windows machine no limit holds runs back.
3. **Done on 28 December 2026, with the owner's decisions of that day:**
   - The 26 faults of the [code review](code-review.md#corrected-on-28-december-2026) are corrected, each with a test. What is still open is listed there.
   - GitHub's Windows tests had failed since 26 December (`d91616d`) in one test that removed its folder before it closed the index. The test is corrected.
   - The patch of [`stop-rule-plan.md`](stop-rule-plan.md#the-patch) for the two newest corrections of the added passages is applied. Its search part loses one place in one recorded run and passed the rule
     written for it; the owner chose to go by that rule.
   - The hook approves a draft for `unread` also in the system's folder for temporary files, and the files of a repository or submodule inside an indexed Git folder are indexed.
   - Checked with all tests on Windows (705 tests: 691 pass, 14 skipped, none fails) and on Linux (WSL, Node 22.16 and 22.24: 701 tests, 684 pass, 17 skipped, none fails) and with the free tests, which give the figures of before for every search but the patch's. No agent was run.
4. **Next work: [`stop-rule-plan.md`](stop-rule-plan.md)**, from its step 3. A stop rule and several changes of the ranking were tested and dropped, so do not try them again. The plan has the figures, the rules
   and the steps with their commands. Its free tests need no approval. The four folders no longer count as unused.
5. **The agent texts were not touched.** `SKILL.md` and the session notes are as they were measured; two things wait there for agent runs ([code review](code-review.md#corrected-on-28-december-2026)): quotes around folder
   names in the note, and a word in `SKILL.md` about the passages added to later calls.
