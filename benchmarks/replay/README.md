# Free test bench

`replay.mjs` runs the search code on questions from recorded agent sessions.
It works offline without starting an agent. The separate interview, rewrite
and continuation tools below can start live Claude Code sessions with
`--go`. The [paired runner](../run-guide.md#debriefs) supports interviews
on both hosts after the measured answer.

The `law` check compares visible evidence with the answers in the recordings.
Use the replay to identify missing text. Check the effect on answers and
provider tokens in fresh paired runs.

It needs Node and the skill's packages (`npm ci --prefix plugin/skills/doktimoi`), on Linux, macOS or Windows (PowerShell or Git Bash).
`<run folder>` stands for the folder that holds the `N-plugin.events.jsonl` files, often a subfolder of the benchmark's:

```sh
node benchmarks/replay/replay.mjs law
node benchmarks/replay/replay.mjs citations --corpus go-docs --runs benchmarks/claude/go-docs-2026-12-30-linux/plugin
node benchmarks/replay/replay.mjs first --mode lexical
node benchmarks/replay/replay.mjs later --mode lexical
node benchmarks/replay/replay.mjs reworded --mode lexical
node benchmarks/replay/replay.mjs unread --mode lexical
```

| Test | Question it answers |
| --- | --- |
| `law` | Does "everything on screen, so almost never wrong" still hold? It checks the bench, not the product. Run it after new recordings. |
| `misses` | How far from the shown excerpts did the places stand that a run never saw, and did a hint name them? |
| `citations` | Which cited lines appear in successful recorded Doktimoi calls? Use `--save` for the first round and final visibility of each keyed passage. |
| `first` | How many needed places would the first `batch` of each run show now, and with how many tokens? |
| `later` | How many needed places not yet on screen would the later batches of one to four questions show? |
| `extra` | What if each batch had also printed the best passages the run had not seen, and what would that cost at most? |
| `reworded` | How many needed places does one question a call show: as the documents word it, in words they do not use, and for the questions that have no such wording? |
| `unread` | Would the [unread list](../../docs/search-experiments.md#search-by-meaning-and-the-unread-list) have named the passages that hold what the run never saw? |

| Option | Meaning |
| --- | --- |
| `--mode` | `lexical` searches by words, `default` as the command does without `--mode`, `hybrid` and `auto` by meaning as well. Repeat it to compare. Every mode but `lexical` makes vectors first: it needs the [optional package and model](../../plugin/skills/doktimoi/references/index.md#ask-about-the-local-ai-option), and on a processor hours for all corpora. |
| `--runs FOLDER` | Recorded runs, `benchmarks/claude` unless named; repeat it for several folders |
| `--corpus NAME` | Only this question set; repeat it for several. `kubernetes` is the planning task. |
| `--cli PATH` | Another version's `doktimoi.mjs`, for example in a `git worktree` of the commit to compare with. Give it its own `--work`. |
| `--titles N` | `extra` adds the N best unseen passages of each question, 2 unless named |
| `--draft` | `unread` searches with the whole answer as `--draft` does, not with each question and its answer |
| `--work FOLDER` | Copies of the documents and their indexes, kept because vectors take long; the system's temporary folder unless named |
| `--save FILE` | Every row with the printed output as JSON, to look at single cases |

## Reading the citation report

`citations` checks stored command results against the pinned text files. It stops at the measured answer. With `--save FILE` each row contains the cited ranges and the expected passages by question. Save reports outside the checkout. `initial` covers the first retrieval round. `status` covers all measured calls. `cited` tests whether a citation for that question includes the keyed passage.

A full match requires every substantive line at its source location. Partial
and absent mean some or none were shown. Unknown covers missing output,
unsupported locations and ambiguous matches. Check these by hand along with
valid alternative citations. A heading and a later passage can support a
claim even if a citation spans omitted lines. Record that range as partial
and verify the claim separately. For a live run check the text delivered to
the model, since a host can truncate or filter a longer tool result.

`leftovers.mjs` measures a different question. It holds the recorded calls fixed, strips any old block of added passages and tries the current selection on the remaining output. Failed calls and missing outputs contribute no text. The reported token estimate assumes the agent makes the same follow-up calls.

`token-shares.mjs RUN_FOLDER...` splits the tokens of recorded runs by what causes them, and counts how many added passages the answers cite. Use it before a change that is meant to save tokens: it tells how much there is to save.

## What it can and cannot tell

- **Write the rule before the run**: which figure has to rise by how much, and what may not fall. Trying variants until one
  is a little better finds noise. A first version of this bench missed the real share by up to 8 points, so count only
  differences of about 10 points.
- **A better first answer is not a better final answer.** On SQLAlchemy three searches showed 29, 34 and 45% of the needed
  places first and all ended between 81 and 85%, because agents search again. A fourth way, the same questions in two
  calls, was tried with agents because it showed more first (41.5 against 32.3%), and ended at 82% as well: a better first answer replaced their
  own searches ([record](../claude/two-batches-2026-12-25-linux/README.md)). Do not spend agent runs on a gain in the first answer alone.
  Unread passages added to every later call did last until the answer: 91 against 85% ([record](../claude/session-coverage-2026-12-25-linux/README.md)).
- **It does not show what an agent does with the output.** Whether it opens the right title needs an agent run.
- A needed place counts as seen when its phrase was printed, whatever markup or line breaks stood in it. The same fact in
  other words elsewhere does not count, so all shares are a little low.

So a change goes through these steps, and stops at the first one it fails:

1. `node --test`.
2. This bench, against a rule written down first.
3. For a release comparison, run at least five pairs per task and apply the
   [token and accuracy checks](../../AGENTS.md#release-checks).

## When agents miss something

Follow these steps in order. The first two are free and decide what kind of fault it is.

1. **Was it on screen?** `misses` tells for each needed place that was never shown how far it stood from what was.

   ```sh
   node benchmarks/replay/replay.mjs misses --runs benchmarks/claude/<run folder>
   node benchmarks/replay/why.mjs --corpus kubernetes --question plan-zone --runs benchmarks/claude/<run folder> --output /tmp/why
   ```

   The second command lists, for one question, which runs had the text on screen and which stated it. It asks nobody yet.
2. **Never on screen: a fault of the search or of the questions asked.** Try a change with the tests above, for example `extra`.
   For ideas, `debrief.mjs` asks the agents: those with a wrong answer what was missing and what would have brought it, those that
   found the same place late how they did. Read the replies, write the proposals as a numbered list, and start it again with
   `--proposals` and the same `--output`, which holds the first replies: everyone then reads all replies and says for each proposal whether it would have changed what they did.

   ```sh
   node benchmarks/replay/debrief.mjs --corpus sqlalchemy --runs benchmarks/claude/<run folder> --output /tmp/debrief
   ```

   About $0.80 an agent for both rounds (list price, `claude-opus-5-5`), with `--go` only. **Count before building:** agents know the
   missing text by then and take what would have led to it for a rule. In the first use nine of 25 asked to fill the gaps between two
   shown pieces and eight to follow the read hints, and both showed fewer needed places when counted over all recordings.
3. **On screen but not in the answer: no search can fix it. Ask the agents why.** Add `--go` to the second command. It rebuilds the
   sessions from the recordings, so it works long after the runs and on another computer, and asks in two rounds:
   - *Round 1:* each agent alone. Those that left it out are asked why; those that stated it, how they came to.
   - *Round 2:* each agent reads all other replies, says which fit its own case and which it believes least, corrects itself, and names one
     change. Those that stated it say what they did differently.

   A run costs about $0.42 at list price for both rounds (Kubernetes, `claude-opus-5-5`).
   A stopped series goes on where it was when started again with the same `--output`.
4. **Check the replies against the recordings.** They are explanations after the fact, and round 2 makes agreement likely. Calls, quotes and
   lengths can be checked, reasons cannot. In the [first use](../claude/meaning-search-2026-12-25-linux/debrief/README.md) three agents blamed the word
   limit, and the memos showed that it was not the reason.
5. **Try the remedy on the same evidence.** `rewrite.mjs` rebuilds runs up to their last tool result and has each agent write only its answer
   again, once as it was and once with an instruction added to the skill text it had read. Without `--go` it only prepares the sessions.

   ```sh
   node benchmarks/replay/rewrite.mjs --add added.txt --output /tmp/rewrite --run benchmarks/claude/<run folder>/1-plugin.events.jsonl
   ```

   - **Several rewrites per run and arm, not one.** In the [first use](../claude/meaning-search-2026-12-25-linux/rewrite/README.md) three of seven
     failed runs succeeded without any change. An unchanged rewrite costs about $0.16, one with an instruction $0.41 (Kubernetes).
   - Unchanged rewrites alone tell how much of a gap is chance. Do them before looking for a cause.
   - Take the runs that succeeded too, or a change that breaks something goes unnoticed.
   - Try it on a task that did not suggest the change.
   - It cannot test a change of the search: other output would have led to other calls. `continue.mjs` can, see below.
6. **Let failed runs go on with another version.** `continue.mjs` keeps a recording up to its first batch (`--after first-batch`), up to the end
   of its searches (`--after last`) or up to a tool call by number. From there the agent works on with live tools and the plugin of a
   checkout, with the documents, the index and the session's record of what it was shown in place.

   ```sh
   git worktree add --detach ../other-checkout <commit>
   npm ci --prefix ../other-checkout/plugin/skills/doktimoi
   node benchmarks/replay/continue.mjs --corpus benchmarks/corpora/go-docs --version now=. --version new=../other-checkout --repeat 3 --output /tmp/continued --run benchmarks/claude/<run folder>/2-plugin.events.jsonl
   ```

   - A checkpoint ends after every pending call in the same group has returned. Rebuilding the search history includes those results. Messages after the measured result, such as an interview with the answer key, are excluded.
   - A live continuation checks for a conflicting installation, disables personal instructions and memory, and checks the resumed session and plugin. Any guidance already in the kept recording remains part of that prefix.
   - A continuation only tests the calls after its cutoff. Keep the measured prefix and earlier answers separate from the resulting token counts.
   - The version that failed must go on as well: many failures heal by chance.
   - Take as many runs that succeeded, or harm goes unnoticed. Judge without seeing the version.
   - The first repeat of a run costs about $0.70, each further one $0.20, because the recorded part is then in the model's cache.
   - It says which change helps in known situations, not how often such situations occur.
7. **Confirm with new paired runs** (AGENTS.md). Steps 1 to 6 only tell what is worth them.

## Files

- `sessions.mjs`: rebuilds a recorded run as a session that Claude Code can resume.
- `why.mjs`: asks the agents of recorded runs in two rounds.
- `debrief.mjs`: asks the agents of runs that lacked a place, and of those that found it late, in two rounds.
- `continue.mjs`: lets recorded runs go on from a chosen call with live tools and another version of the plugin.
- `rewrite.mjs`: has the agents of recorded runs write their answer again, with and without one more instruction.
- `notes.mjs`: has a model write notes about every section of some pages; `rewrite.mjs --notes` puts them under the passages a run had read.
- `leftovers.mjs`: what if every later call had also printed the best passages the session was not shown, for all questions so far? Results in [search experiments](../../docs/search-experiments.md). Its "at most" holds only for the calls that the run made: agents who get more text can also call more often (the Rust reference: +28% at most, +45% with agents).
- `leftovers-variants.mjs`: compares other ways to choose them, and counts a place once however many runs missed it. `--never` lists the needed places
  that were never on screen in each run, with their ranks: whether the search ranked them too low or a better one crowded them out.
- `pointed-to.mjs`, with `pointed-to.json`: does a session show the footnotes and sections that a relevant text points to? Needs no recordings; download the documents first.
- `replay.mjs`: the tests. It reads the question sets of [`benchmarks/corpora`](../corpora) and the recordings of
  `benchmarks/claude`.
- `judged.json`: answers of 135 runs judged by hand without knowing which search the run had; 85 of them are in git history only, at
  `55eef1e`. Other runs are graded by [`check-answers.mjs`](../corpora/check-answers.mjs), which finds wrong
  values and false absences only. Read every answer it calls wrong after new recordings: a question whose right answers lack a
  number that it does not ask for belongs in `falseAlarms`.
- `reworded.json`: every other question of five folders in words the documents do not use, written from the question alone before
  any result.
- `plans.json`: seven conditions a sound plan for the [Kubernetes task](../task.md) states, with the place that states each.
