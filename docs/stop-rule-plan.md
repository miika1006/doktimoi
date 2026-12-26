# Plan: fewer added passages that hardly fit, without losing a place

Written on 26 December 2026 for a session on another computer. Read [`handoff.md`](handoff.md) first for the goal and the owner's decisions.
**State: designed and tested free of charge, not built.** The product's code is unchanged.

## The problem

After the first `batch`, every call adds the best passages the session was not shown until 5,000 tokens are full ([`leftovers.mjs`](../plugin/skills/doktimoi/scripts/leftovers.mjs)), even when only
unlikely ones are left. On the [four folders](../benchmarks/claude/four-folders-2026-12-31-linux/README.md) a run cost 16% more at list price than without the algorithm. In `course-fi`, a `read` that itself prints
2,000 characters gets about 15,000 more, call after call.

Do not overrate it. The algorithm used fewer tokens in all, and much of the 31% rise in `course-fi` comes from one run of three. This saves cost; it is no proven gain in accuracy.

## The change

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
this case, **so the four folders do not confirm the combination.** That needs recordings that had no part in it, see step 3.

- **0.025 rather than 0.03,** though 0.03 saves more and lost nothing here: 0.033 loses places, and a lost detail is worse than a used token. Do not move the number after seeing step 3.
- **Tried in an earlier round and not better:** a room that falls from call to call, a budget for the session, tokens per question, a question that is settled after some passages, adding only after calls that ask something.
- **What no stop rule can do:** a chance says how well a passage fits, not whether the first answer already held everything. Rust, which suggested the change, does not gain.
- **What the free test cannot see:** an agent that gets less text may call more often.

## Steps

1. **Prepare.** On Windows use Git Bash; PowerShell changes the quotes in `--variants`.

   ```sh
   git fetch origin && git switch claude/nifty-knuth-l0fz2b && git pull --ff-only
   npm ci --prefix plugin/skills/doktimoi
   node --test
   ```

2. **Write down the rule** (it is below) before any run, and change it only before step 3.
3. **Confirm on recordings that had no part in the choice.** They are in the repository and need no agent.

   ```sh
   V='{"now":{},"new":{"turn":2,"least":0.025}}'; R=benchmarks/claude; T=benchmarks/replay/leftovers-variants.mjs
   node $T --corpus sqlalchemy --runs $R/meaning-search-2026-12-25-linux/sqlalchemy --runs $R/two-batches-2026-12-25-linux/sqlalchemy --variants "$V"
   node $T --corpus kubernetes --runs $R/meaning-search-2026-12-25-linux/kubernetes --runs $R/two-batches-2026-12-25-linux/kubernetes --variants "$V"
   node $T --corpus fi-law --runs $R/fi-law-2026-12-18-linux --variants "$V"
   ```

   **Rule:** the places shown fall by at most 0.3 together, and none is shown in over 20% fewer of its runs. They are new runs, but SQLAlchemy and Kubernetes are not new documents. If it fails, the change is not built.
4. **Build it** with tests in `tests/leftovers.test.mjs`, on small made-up folders: a passage below the limit is left out; the second best of a question is printed though its worth is below it; a passage that fits two questions
   a little is printed because the worth is summed; when nothing is worth it there is no lead line; in English and Finnish. Show which of them fail on the old code. The test "the likeliest passages come first
   whatever their size" may need the new order, but must not get weaker.
5. **Test the built code** before and after, from a second `git worktree`:
   - `benchmarks/replay/leftovers.mjs` on the six folders of the first table: no folder loses more than 0.3 places.
   - `benchmarks/replay/pointed-to.mjs` (how to run it is at its top): at most 0.5 of 46 fewer. **This is the likeliest to fail.** Its sessions ask few questions, so little worth is summed, and a footnote has only a quarter
     of the chance of the passage that points to it. If it fails, do not lower the limit until it passes. Think again, for example about passages that are pointed to by a question's two best.
6. **All tests,** push, and check GitHub's tests on Linux, Windows and macOS.
7. **Record** the result here, in [`search-experiments.md`](search-experiments.md) and in `CHANGELOG.md` (Unreleased), also if it is negative.
8. **Agent runs only with the owner's consent.** They belong in the repeat of the comparison that `AGENTS.md` asks for before a gain in accuracy is claimed: 28 runs, about $20 at list price; the weekly limit resets on
   31 December 2026, 03:00 UTC. Use a new results folder and write its rules first. The four folders are no longer unused, so say so or use new ones.

## Not worth doing first

- **Printing a shared source or section line once.** References and labels take 8 to 28% of the added tokens, but few of them repeat: joining neighbours would save 1 to 3%.
- **Places the algorithm still never showed** on the four folders: `cf-18` (second for the original question, but 7th to 85th for the agent's own words), `ep-15` (8th to 19th), `wf-14` and `wf-15` (5th to 7th; one place of `wf-14` is not
  found at all). These are misses of ranking, which neither rule changes.

The recordings of the four folders are not in the repository, because it is public and they hold long excerpts. Their figures above cannot be repeated from a fresh copy.

## Second idea: a passage that was shown in part

Written before its confirmation. The test counts a passage as shown once half of it was on screen, so its other lines never come. With `partly` 0.7 (unread until 70% was shown, its worth times the unshown share) the six folders
show 35.3 of 48 places instead of 31.2, with the same tokens and no place less often.

**Rule:** on `meaning-search-2026-12-25-linux`, `two-batches-2026-12-25-linux`, `fi-law-2026-12-18-linux` and the 12 development runs of the four folders, `partly` 0.7 shows at least 1.0 place more together, no place in over 20% fewer
of its runs, and adds at most 2% more tokens.

**Result:** _not yet run._
