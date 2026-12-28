# Going on in another session

What a new session needs besides `AGENTS.md`, as of 28 December 2026. Written for a session of another agent (Codex) that has none of the earlier sessions' memory: everything it needs is here or in the files named here.
Remove this file at the release.

## Goal

Doktimoi stands between an AI agent and a folder of documents: the agent finds the relevant details at least as well as with its own file tools, with fewer tokens. The owner's folders hold
hundreds of long Markdown files, PDFs, Excel and Word files, and the answers are used to plan important things. A lost detail is worse than a used token.

## The owner's decisions

- **The algorithm** (added passages that the session was not shown, `leftovers.mjs`) stays in development until it is the best choice. A failed comparison is no reason to stop it.
- **Accuracy decides.** Tokens may rise for a good reason, must stay below ordinary file tools, and the rise is explained (`AGENTS.md`).
- **Few general mechanisms.** No hand-set rules one after another, and nothing tuned on the documents or runs that judge it. An idea is tested with numbers before it is dropped.
- **No feature is removed,** and `main` is not changed. No pull request, merge or release without asking. An embedding model is never downloaded without asking.
- **Commit and push to the development branch freely** (28 December 2026). Run all tests first, and watch GitHub's tests on the three systems after the push.
- **The cost of agent runs is no concern in development** (28 December 2026): no price is estimated or asked about before runs, and they may be made on the owner's Windows machine when the work needs them. Say which runs are made and how many.
  Tokens and price matter in the result: the skill must work with fewer tokens, and if possible cheaper.
- **Nothing accepted for an earlier release is accepted in this development version** (28 December 2026). Every known gap, go-16 first, is open until it is fixed or accepted anew.
- **Every plugin run on a folder with `questions.json` is debriefed** (`--debrief`), and the replies are reported with the result as leads, never as results.
- **Comparisons with other search tools:** one run a tool first, and stop as soon as Doktimoi clearly uses fewer tokens. Software installed for a benchmark is removed afterwards.
- **Logs of the owner's own sessions stay on the owner's machine.** Only summed numbers are published, never a trace or the name of another plugin.
- Everything must work on Linux, Windows and macOS. Work, code and commits are in English; messages to the owner are in Finnish, short and in plain words, with proper ä and ö.
- **Code:** a description above every new function and class, sized to the need; no comment that tells a change's history or points to a plan, ticket or conversation; the main flow first and helpers below it; the smallest change that
  solves the whole task, with one small test for each fix that is not trivial.
- **Questions to the owner** come as one group, each with its explanation and a recommendation.

## Where things are

| Subject | File |
|---|---|
| Branches, open decisions, open improvements | [`todo.md`](todo.md) |
| Code review of the whole skill, 28 December: the faults, how each was corrected, what is still open | [`code-review.md`](code-review.md) |
| Every search experiment with its numbers | [`search-experiments.md`](search-experiments.md) |
| The added passages: what was tried and dropped, how to test a change | [`stop-rule-plan.md`](stop-rule-plan.md) |
| Free tests on recorded runs, debriefs, continued runs | [`benchmarks/replay/README.md`](../benchmarks/replay/README.md) |
| How to make agent runs, step by step | [`benchmarks/run-guide.md`](../benchmarks/run-guide.md) |
| Text recognition: design and measurements | [`better-ocr-plan.md`](better-ocr-plan.md) |
| Semantic search: design and measurements | [`meaning-search-plan.md`](meaning-search-plan.md) |
| How agents word their searches: free tests (no better instruction found), and the plan of an agent test | [`instruction-test-plan.md`](instruction-test-plan.md) |

## State

- **Branch:** `claude/nifty-knuth-l0fz2b` holds all development and is pushed. `main` is the released 0.21.0 and unchanged. Go on from the development branch under its present name.
- **Tests:** all pass on Windows (705 tests, 14 skipped), on Linux (WSL, Node 22.16 and 22.24: 701 tests, 17 skipped) and in GitHub's nine jobs on Linux, Windows and macOS.
- **Measured with agents, Claude Code with the plugin, on four folders like the owner's:**

| | Added passages | Branch before them | Ordinary file tools |
|---|---:|---:|---:|
| [25 December, Linux](../benchmarks/claude/four-folders-2026-12-31-linux/README.md): wrong answers | 0 of 300 | 10 of 300 | 1 of 100 |
| Tokens a run | 225,000 | 271,000 | 1,409,000 |
| [28 December, Windows, that day's code](../benchmarks/claude/four-folders-2026-12-28-windows/README.md): wrong answers | 0 of 300 | 8 of 300 | 0 of 75, and one run that opened no Word file |
| Tokens a run | 254,000 | 309,000 | 1,538,000 |

  The first passed all four of its rules. **The repeat holds three of four:** the rule on needed places never on screen fails narrowly (1.33 against 2.17 a run, p 0.058 with a limit of 0.05), because only 12 of 100 questions have such a
  place and two of them went the other way. By the outcomes written before the runs the gain is not repeated in full; what to make of it is the owner's decision. Every run with the skill used fewer tokens than the run without it. The
  folders were no longer unused in the repeat.
- **Not shown:** today's code on the nine benchmark tasks of the root README (their figures are from before the added passages); go-16 with today's code; Codex and macOS with agents; `main` on the four folders, so there is no
  figure for today's code against the release on them; semantic search with agents (the runs of 25 December [did not pass](meaning-search-plan.md#agent-runs-of-25-december-not-passed), and it is off by default).

## Next

1. **Ask the owner what to make of the repeat,** and whether `main` (0.21.0) should be measured on the four folders: 12 runs with indexes built by `main`'s own code. The owner was asked on 28 December and has not answered.
2. **The go-16 gap** ([`todo.md`](todo.md), under Ranking): a clause that adds an exception on another page stays out when the ask uses other words. It needs a general correction, tried on the free bench against a rule written first,
   then five pairs on go-docs and a repeat.
3. **The leads of the repeat** ([`todo.md`](todo.md#leads-of-the-repeat-on-windows-28-december)), small and general: the hint to `inspect` asks for a command the hook does not approve; `check-answers.mjs` calls a citation missing when
   the file name holds a space; the ordinary-file arm cannot open Word files unless the agent thinks of Python.
4. **Before a release:** the release checks of `AGENTS.md` with the code to be released: at least five pairs a task, every matched run below ordinary files, misses reviewed by hand. Then the root README against the code, one
   What's new section, and the three version files.
5. **The added passages:** [`stop-rule-plan.md`](stop-rule-plan.md), from its step 3. A stop rule and several changes of the ranking were tested and dropped, so do not try them again. Write the questions of a new folder before any
   search; the four folders no longer count as unused.
6. **The agent texts were not touched.** `SKILL.md` and the session notes are as they were measured; two things wait there for agent runs ([code review](code-review.md#corrected-on-28-december-2026)): quotes around folder
   names in the note, and a word in `SKILL.md` about the passages added to later calls.

## Going on with Codex

- **Start:** open the repository on the development branch and tell the session to read this file and `todo.md`. Codex loads `AGENTS.md` by itself. The earlier sessions were Claude Code; their memory does not come along, and
  what mattered in it is in the decisions above.
- **Check first:** `npm ci --prefix plugin/skills/doktimoi`, then `node --test`. On Windows use Git Bash; PowerShell changes the quotes in commands.
- **Agent runs measure an agent, not the session that starts them.** The runner starts the `claude` or `codex` program itself (`--agent claude|codex`), so a Codex session can make Claude runs when Claude Code is logged in on
  the machine, and the other way round. Results go to `benchmarks/claude/` or `benchmarks/codex/`.
- **The plugin arm exists for Claude Code only** (`--arm plugin`): it loads `plugin/` with its hooks. Every comparison of the added passages so far used it. With Codex the skill is read from its file (`--arm doktimoi`), and
  the hook only reminds, because Codex accepts no approval from a hook. Codex has not been measured on the larger tasks since 0.20.
- **Before Claude runs with the plugin:** uninstall an installed Doktimoi plugin (`claude plugin uninstall doktimoi@doktimoi`), or the runner refuses; install it again afterwards (`claude plugin install doktimoi@doktimoi --scope user`).
  The owner has 0.21.0 installed at user level. Ask before uninstalling it: other sessions lose it meanwhile.
- **Reading answers blind:** `judge.mjs sheet` writes the answers without their version. On 28 December each sheet was read by a subagent that saw only the sheet, and the judge then read every answer called wrong or unsure. Do the
  same with separate sessions that are given the sheet alone, and commit the verdicts before `key.json` is opened.
- **Commits:** end the message with the trailer of the agent that wrote it, or with none. Earlier ones name Claude.

## On the owner's Windows machine

- **`C:\TEMP\dk-four`**, the work folder of the repeat: both versions as Git worktrees (`algorithm`, `development`), their eight indexes (the PDF folder takes 25 minutes to build), Claude Code 2.1.353 and the logs of the runs. Keep it
  while the repeat is studied; remove the two worktrees with `git worktree remove` when it is not needed.
- **The recordings and debriefs of the repeat** lie in the run folders under `benchmarks/claude/four-folders-2026-12-28-windows/` and are in no commit, because the repository is public. They exist on this machine only. The free
  tools (`replay/why.mjs`, `replay/leftovers.mjs`) can read them there.
- **The documents of the four folders** are fetched (`benchmarks/corpora/*/docs`, not committed).
- **WSL** has Ubuntu with `nvm` (Node 22.16 and 22.24) and a copy of the repository in `~/doktimoi-linux`, whose `origin` is the Windows checkout: `git fetch origin && git reset --hard origin/claude/nifty-knuth-l0fz2b` brings it up to date.
  Use it for the Linux tests before a push.
- `git worktree list` also shows worktrees of earlier sessions (`C:\TEMP\dk-after`, `.claude/worktrees/section-reads`, some in a temporary folder). They hold nothing that is not in the branch; ask the owner before removing them.
