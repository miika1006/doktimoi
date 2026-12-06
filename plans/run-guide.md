# Run guide: agent benchmarks on your own computer

Draft. These runs call the Claude Code CLI and cost subscription usage, so they never run in the
cloud session. Each section says what a run decides. A later step extends this guide with the
other plan items.

## Before any run

- Node 22.22.2+, 24.15+ or 26+, npm 12.2.1+, and a logged-in `claude` CLI (`claude --version`).
- One git worktree per implementation, each with its own dependencies. The runner measures the
  checkout it lives in (skill, hooks, launcher), so run each checkout's own
  `benchmarks/agent-benchmark.mjs`:

  ```sh
  git worktree add ../dk-before 8b86f92          # development branch before T2/T4 stop rule/T5
  git worktree add ../dk-after <merge commit>    # development branch after wp/m-skill is merged
  npm ci --prefix ../dk-before/skills/doktimoi
  npm ci --prefix ../dk-after/skills/doktimoi
  ```

- The receipts task needs the Finnish dispatch corpus: unzip
  `benchmarks/finnish-dispatch/corpus.zip` into an empty folder (it holds `docs/` and
  `sources.json`) and set `DISPATCH` to that folder. In PowerShell write `$env:DISPATCH`
  instead of `"$DISPATCH"`.
- Write every output into this checkout's `benchmarks/claude/` with a new folder name; the
  runner refuses existing folders. Name folders `<task>-<arm>-<implementation>-<date>-<os>`,
  for example `kube-plugin-after-2026-12-10-windows`.
- Accuracy checks after each run (AGENTS.md: accuracy first):

  | Task | Task file | Corpus | Accuracy check |
  | --- | --- | --- | --- |
  | kube | `benchmarks/task.md` (default) | pinned Kubernetes (default) | `node benchmarks/check-answers.mjs DIR` and `node benchmarks/claude/qualifier-check.mjs DIR` |
  | heldout | `benchmarks/heldout-task.md` | pinned Kubernetes | `node benchmarks/check-answers.mjs DIR` |
  | meeting | `benchmarks/meeting-question.fi.md` | pinned Kubernetes | the three PDB cases in each answer, by hand (no checker) |
  | receipts | `benchmarks/finnish-dispatch/receipts.en.md` | `--corpus "$DISPATCH"` | `node benchmarks/finnish-dispatch/check.mjs --receipts DIR` |

- Report rounds, tokens, the accuracy check and what was not checked for every arm, and
  classify follow-up calls as in [followup-classification.md](followup-classification.md).

## T2, T4 stop rule and T5 (draft)

What changed (branch `wp/m-skill`): the session-start and subagent-start context name a first
`search` command and the query rule; SKILL.md teaches one multi-question syntax
(`--query … --next …`), a bounded stop rule on the CLI's absence signals, and no record template
or semantic paragraph (both moved into CLI output); the description is 299 characters instead
of 560. The offline cost record is in
[benchmarks/offline/README.md](../benchmarks/offline/README.md#fixed-instruction-cost-plan-t5).

### A. Plugin arm, before and after (decides T2 and the T5 description)

The plugin arm loads the checkout as a real plugin (hooks, Skill tool, `bin/` launcher), so it is
the only arm that sees the session-start context and the skill description. Run both
implementations on all four tasks, 3 pairs each (24 runs):

```sh
for impl in before after; do
  node ../dk-$impl/benchmarks/agent-benchmark.mjs --agent claude --arm batch-plugin --pairs 3 --output benchmarks/claude/kube-plugin-$impl-DATE-OS
  node ../dk-$impl/benchmarks/agent-benchmark.mjs --agent claude --arm batch-plugin --pairs 3 --task benchmarks/heldout-task.md --output benchmarks/claude/heldout-plugin-$impl-DATE-OS
  node ../dk-$impl/benchmarks/agent-benchmark.mjs --agent claude --arm batch-plugin --pairs 3 --task benchmarks/meeting-question.fi.md --output benchmarks/claude/meeting-plugin-$impl-DATE-OS
  node ../dk-$impl/benchmarks/agent-benchmark.mjs --agent claude --arm batch-plugin --pairs 3 --task benchmarks/finnish-dispatch/receipts.en.md --corpus "$DISPATCH" --output benchmarks/claude/receipts-plugin-$impl-DATE-OS
done
```

Task paths are relative to the folder you run from; run from this checkout, or pass absolute
paths.

Decides:

- **T2 (first round searches):** in `after`, round 1 holds a doktimoi `search` (with the Skill
  load in the same round) in the text tasks, and `files` only in receipts. Accept when rounds
  drop, accuracy does not, and follow-up searches do not rise (the plan's risk: first queries
  written before SKILL.md is read). Expected about one round less per text task.
- **T5 description:** every `after` run loads the skill or runs doktimoi without being told to
  (the prompt does not name it). A run that falls back to Grep or file reads is a trigger loss.
- **T4 stop rule:** the kube runs look for `change-pv-reclaim-policy` and the heldout runs for
  Pod Security Admission details, pages the pinned corpus lacks. Count the calls spent on them
  after the first absence signal (cause A in the classification). Accept when they are at most
  two search rounds and no answer calls a documented point absent.

### B. Doktimoi arm with the new SKILL.md (ablation reference)

The `batch-doktimoi` arm reads SKILL.md with Read and has no hooks, so it isolates the
instruction text. Run `after` on all four tasks, 3 pairs each (12 runs). These are the reference
(B0) for the ablation and are compared with the recorded 0157 runs, keeping in mind that those
used Doktimoi 0.15.7 and an older retrieval:

```sh
node ../dk-after/benchmarks/agent-benchmark.mjs --agent claude --arm batch-doktimoi --pairs 3 --output benchmarks/claude/kube-doktimoi-after-DATE-OS
node ../dk-after/benchmarks/agent-benchmark.mjs --agent claude --arm batch-doktimoi --pairs 3 --task benchmarks/heldout-task.md --output benchmarks/claude/heldout-doktimoi-after-DATE-OS
node ../dk-after/benchmarks/agent-benchmark.mjs --agent claude --arm batch-doktimoi --pairs 3 --task benchmarks/meeting-question.fi.md --output benchmarks/claude/meeting-doktimoi-after-DATE-OS
node ../dk-after/benchmarks/agent-benchmark.mjs --agent claude --arm batch-doktimoi --pairs 3 --task benchmarks/finnish-dispatch/receipts.en.md --corpus "$DISPATCH" --output benchmarks/claude/receipts-doktimoi-after-DATE-OS
```

### C. SKILL.md ablation (decides which lines stay, plan T5 item 4)

Each variant drops one block of SKILL.md and nothing else.
[`benchmarks/skill-ablation.mjs`](../benchmarks/skill-ablation.mjs) writes a variant into a
separate worktree and refuses to touch the checkout it runs from; `--list` shows the units, and a
test keeps them in step with SKILL.md:

| Unit | Block removed | Tasks it can affect most |
| --- | --- | --- |
| `query-rule` | the query-wording bullet (2–3 terms, `--next`, parallel calls) | all |
| `scope` | `--path`/`--exclude` bullet | kube, heldout |
| `results` | result format and `--brief` bullet | kube, heldout |
| `exact` | `--mode exact` bullet | heldout, receipts |
| `records` | record-question bullet (v1 through `files`) | receipts |
| `planning` | feature-planning pointer to retrieve.md | kube, heldout |
| `read-and-stop` | read-once, cite-unchanged and stop paragraph | all |
| `absence` | the "When the folder does not say" section (T4 stop rule) | kube, heldout |
| `reading` | read references and caps paragraph | all |
| `citation` | citation, inference and qualifier paragraph | all |
| `shell` | literal-command and Node paragraph | all |

For each unit:

```sh
git worktree add ../dk-abl-UNIT <merge commit>
npm ci --prefix ../dk-abl-UNIT/skills/doktimoi
node benchmarks/skill-ablation.mjs --unit UNIT --checkout ../dk-abl-UNIT
node ../dk-abl-UNIT/benchmarks/agent-benchmark.mjs --agent claude --arm batch-doktimoi --pairs 3 --output benchmarks/claude/kube-ablation-UNIT-DATE-OS
node ../dk-abl-UNIT/benchmarks/agent-benchmark.mjs --agent claude --arm batch-doktimoi --pairs 3 --task benchmarks/finnish-dispatch/receipts.en.md --corpus "$DISPATCH" --output benchmarks/claude/receipts-ablation-UNIT-DATE-OS
```

The runner records the variant's SKILL.md hash (`skillSha256`), so each output folder names the
text it measured.

- **Pass 1:** kube and receipts for all 11 units (66 runs). **Pass 2:** heldout and meeting
  only for the units whose removal showed no loss in pass 1 (at most 66 runs).
- **Decision rule against B0, per task:** a unit stays if removing it lowers any accuracy check
  (answer key, qualifier count, citation check), adds 0.5 or more rounds on average, or adds 5 %
  or more tokens. Otherwise it is a removal candidate.
- **Confirm before shipping:** a variant without all removal candidates runs on all four tasks
  (12 runs) and must match B0's accuracy, since removals can interact. Then bump nothing but
  SKILL.md; the plan's target is at most 900 tokens.
- Three runs per arm are few: a one-run difference in an accuracy check is noise unless it
  repeats on a second task; rerun that unit with `--pairs 3` into a new folder before deciding.

### Not measured offline (only these runs can show it)

- Whether agents write good first queries from the session context alone, before SKILL.md.
- Whether agents obey the stop rule, and whether it ever makes them stop on a point the
  documents do hold under other words (a false "not documented").
- Whether the shorter description still triggers the skill; trigger rate needs the plugin arm.
- Syntax errors of `--query … --next` against JSON in PowerShell and cmd (plan T5 item 1); the
  recorded runs used the Bash tool only.
- Whether agents find the record template in `files` output as reliably as in SKILL.md
  (receipts runs: one v1 request with no follow-up was the recorded behaviour).
