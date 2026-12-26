# Plan: stop adding passages that hardly fit

Written on 26 December 2026 for a session on another computer. Start with [`handoff.md`](handoff.md) for the goal and the owner's decisions. **State: planned and tested free of charge,
not built.** The product's code is unchanged.

## The problem

After the first `batch` every call adds the best passages the session was not shown, until 5,000 tokens are full ([`leftovers.mjs`](../plugin/skills/doktimoi/scripts/leftovers.mjs)). It fills them
even when only unlikely passages are left. On [four folders](../benchmarks/claude/four-folders-2026-12-31-linux/README.md) the list price a run was 16% higher than without the
algorithm. In the recordings of `course-fi` a `read` that itself prints 2,000 characters gets 15,000 to 16,000 more, call after call.

**Do not overrate it.** `course-fi` used 31% more tokens, but one of its three runs made two calls more than the others and accounts for most of that. The algorithm used fewer tokens in all. This is a small
improvement of cost, not of accuracy.

## The change

A passage has a worth: the sum, over all questions so far, of its chance to hold the answer. In other words, how many answers it is expected to bring. **Stop at the first passage whose worth is below
0.025.** Passages are sorted by worth, so everything after it is worth less. One constant, no word list, nothing that depends on a folder.

In `renderLeftovers`:

```js
// The answers a passage is expected to bring, summed over the questions, below which it is not worth its tokens.
// On recorded runs 0.033 lost the first needed places (docs/stop-rule-plan.md).
const LEAST = 0.025;
...
for (const entry of items) {
  if (entry.worth < LEAST) break; // Sorted, so the rest is worth less.
```

- If nothing is left, the function already returns `''`: the call then prints its own answer only, without the lead line.
- Better: leave such passages out before `renderRetrieval` and `tokens` are called for them, which also saves time. Then the pool has to be filtered by `worth`, not the sorted list.
- The index does not change: no new `converterVersion`. The session file keeps its form.
- `retrieve.md` says "up to 5,000 tokens", which stays true. Add half a sentence that less, or nothing, is added when nothing likely is left. `SKILL.md` stays as it is.

## What was tested to get here

[`leftovers-variants.mjs`](../benchmarks/replay/leftovers-variants.mjs), options `least`, `mass` and `again`. Six folders with 48 places that some recorded run never saw (`fi-law` has none left). "Shown" is how many of them
the added passages would have shown.

| Variant | Shown, of 48 | Added tokens: Go, Kubernetes, notes, Node, Rust, SQLAlchemy |
| --- | ---: | --- |
| Now | 31.2 | 13,223, 11,970, 12,880, 6,293, 19,674, 26,030 |
| **Least worth 0.025** | **31.2** | -5%, 0%, -22%, -1%, 0%, -8% |
| 0.03 | 31.2 | -13%, -2%, -32%, -3%, -6%, -20% |
| 0.033 | 30.4 | -19%, -3%, -38%, -5%, -10%, -28% |
| 0.036 | 28.9 | -25%, -5%, -41%, -6%, -13%, -34% |
| 0.04 | 27.0 | -33%, -10%, -47%, -10%, -18%, -40% |
| Smaller room, 4,000 | 29.7 | -20%, -14%, -20%, -20%, -17%, -11% |
| Smaller room, 3,000 | 25.9 | -40%, -32%, -40%, -40%, -37%, -29% |
| 3,000 when nothing was asked since the last addition | 30.3 | -16%, -11%, -12%, -4%, -14%, -16% |
| Stop at 50 to 80% of all unread worth | 31.2 | 0%: the room is always full first |

- **0.025 and not 0.03,** although 0.03 also lost nothing: 0.033 already loses places on Go and SQLAlchemy, and a lost detail is worse than a used token.
- **Tried before and not better** (the fourth round, before the scores were corrected): a room that falls from call to call, a budget for the session, tokens per question, a question that counts as settled after
  some passages, adding only after calls that ask something. Do not repeat them without a new reason.
- **What no stop rule can do:** the chance says how well a passage fits, not whether the first answer already held everything. So Rust, the case that suggested the change, hardly gains.

## Confirmation on the four folders

These recordings exist only on the computer of the session that made them, so this step is done there, once. Twelve recorded runs of the development version, which never saw an added passage.

**Rule, written before the run:** with 0.025 the places shown fall by at most 0.3 together, no place is shown in over 20% fewer of its runs, and the added tokens fall by at least 5% on average over the four folders. If a
place is lost, the change is not built. If only the saving is missing, it is not worth the code.

**Result:** _not yet run._

## Steps on the other computer

1. **Fetch and prepare.** Branch `claude/nifty-knuth-l0fz2b`. On Windows use Git Bash, because PowerShell changes the quotes in `--variants`.

   ```sh
   git fetch origin && git switch claude/nifty-knuth-l0fz2b && git pull --ff-only
   npm ci --prefix plugin/skills/doktimoi
   node --test
   ```

2. **Build** the change above with tests in `tests/leftovers.test.mjs`, each on a small made-up folder: a passage below the limit is not printed; one just above it is; a passage that fits two questions a
   little is printed because the worth is summed; when nothing is worth it, the call prints no lead line; English and Finnish. Show that the first and the fourth fail on the old code.
3. **Free tests with the product's code.** Needs no agent.

   ```sh
   for c in "go-docs go-docs-2026-12-22-linux" "node-api node-api-2026-12-22-linux" "sqlalchemy simple-core-2026-12-23-linux" "kubernetes kube-2026-12-22-linux" "mixed-notes mixed-notes-2026-12-22-linux"; do
     set -- $c; node benchmarks/replay/leftovers.mjs --corpus $1 --runs benchmarks/claude/$2 --work ../stop-work/$1 --save ../stop-work/$1.json
   done
   node benchmarks/replay/pointed-to.mjs
   ```

   Run each before and after the change, from a second `git worktree` with its own `--work`. **Rule:** no folder loses more than 0.3 places, and `pointed-to` loses at most 0.5 of 46. `pointed-to` matters
   most: its sessions ask few questions, so the worth is summed over few and the limit cuts more there. If it fails, the limit must not be lowered until it passes; the change is dropped or thought over again.
4. **All tests,** then push, and check GitHub's tests on Linux, Windows and macOS.
5. **Record** the result here, in [`search-experiments.md`](search-experiments.md) and in `CHANGELOG.md` (Unreleased), also if it is negative.
6. **Agent runs only with the owner's consent.** Not needed for this change alone: it can only leave out text, and the free test covers that. It belongs in the repeat of the
   four-folder comparison that `AGENTS.md` asks for before a gain in accuracy is claimed (28 runs, about $20 at list price; the weekly limit resets on 31 December 2026, 03:00 UTC). For it, set `VERSIONS` in a copy
   of `run.mjs`, use a new results folder, and write the rules first. The four folders are then no longer unused, so say so.

## If there is time for more

In this order, each by its own rule and free of charge first:

1. **Print a shared source or section line once** when several added passages come from one section. References and labels took 19 to 28% of the added tokens, so this saves without leaving out any text. Check that
   an agent can still cite every passage.
2. **The go-16 gap** ([`todo.md`](todo.md)), which has to be fixed or accepted before a release.
