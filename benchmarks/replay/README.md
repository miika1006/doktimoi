# Free test bench

What would a change have shown the agents of recorded runs? The bench runs the product's own code on their questions,
answers and tool output. No agent runs and no paid model is called, so a variant is measured in minutes and costs nothing.

It rests on one regularity of the recorded runs: an agent that had everything it needed on screen almost never answered
wrong, and one that had not was wrong about one time in fifteen (`law`). So the bench counts what was on screen.

It needs Node and the skill's packages, on Linux, macOS or Windows (PowerShell or Git Bash):

```sh
node benchmarks/replay/replay.mjs law
node benchmarks/replay/replay.mjs first --mode lexical --mode hybrid
node benchmarks/replay/replay.mjs later --mode lexical --mode hybrid
node benchmarks/replay/replay.mjs reworded --mode lexical --mode hybrid
node benchmarks/replay/replay.mjs unread --mode lexical --mode default
```

| Test | Question it answers |
| --- | --- |
| `law` | Does "everything on screen, so almost never wrong" still hold? It checks the bench, not the product. Run it after new recordings. |
| `first` | How many needed places would the first `batch` of each run show now, and with how many tokens? |
| `later` | How many needed places not yet on screen would the later batches of one to four questions show? |
| `reworded` | How many needed places does one question a call show: as the documents word it, in words they do not use, and for the questions that have no such wording? |
| `unread` | Would the [unread list](../../docs/meaning-search-plan.md#2-the-unread-list) have named the passages that hold what the run never saw? |

| Option | Meaning |
| --- | --- |
| `--mode` | `lexical` searches by words, `default` as the command does without `--mode`, `hybrid` and `auto` by meaning as well. Repeat it to compare. Every mode but `lexical` makes vectors first: it needs the [optional package and model](../../plugin/skills/doktimoi/references/index.md#ask-about-the-local-ai-option), and on a processor hours for all corpora. |
| `--runs FOLDER` | Recorded runs, `benchmarks/claude` unless named; repeat it for several folders |
| `--corpus NAME` | Only this question set; repeat it for several. `kubernetes` is the planning task. |
| `--cli PATH` | Another version's `doktimoi.mjs`, for example in a `git worktree` of the commit to compare with. Give it its own `--work`. |
| `--draft` | `unread` searches with the whole answer as `--draft` does, not with each question and its answer |
| `--work FOLDER` | Copies of the documents and their indexes, kept because vectors take long; the system's temporary folder unless named |
| `--save FILE` | Every row with the printed output as JSON, to look at single cases |

## What it can and cannot tell

- **Write the rule before the run**: which figure has to rise by how much, and what may not fall. Trying variants until one
  is a little better finds noise. A first version of this bench missed the real share by up to 8 points, so count only
  differences of about 10 points.
- **A better first answer is not a better final answer.** On SQLAlchemy three searches showed 29, 34 and 45% of the needed
  places first and all ended between 81 and 85%, because agents search again.
- **It does not show what an agent does with the output.** Whether it opens the right title needs an agent run.
- A needed place counts as seen when its phrase was printed, whatever markup or line breaks stood in it. The same fact in
  other words elsewhere does not count, so all shares are a little low.

So a change goes through these steps, and stops at the first one it fails:

1. `node --test`.
2. This bench, against a rule written down first.
3. About ten agent runs, only on tasks where today's search loses most, with the owner's consent: they use the subscription.
4. Five paired runs per task before a release (AGENTS.md).

## Files

- `replay.mjs`: the tests. It reads the question sets of [`benchmarks/corpora`](../corpora) and the recordings of
  `benchmarks/claude`.
- `judged.json`: answers of 105 runs judged by hand without knowing which search the run had; 95 of them are recorded on the branch
  `claude/coverage-search` only. Other runs are graded by [`check-answers.mjs`](../corpora/check-answers.mjs), which finds wrong
  values and false absences only. Read every answer it calls wrong after new recordings: a question whose right answers lack a
  number that it does not ask for belongs in `falseAlarms`.
- `reworded.json`: every other question of five folders in words the documents do not use, written from the question alone before
  any result.
- `plans.json`: seven conditions a sound plan for the [Kubernetes task](../task.md) states, with the place that states each.
