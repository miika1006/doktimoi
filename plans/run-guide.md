# Run guide: agent benchmarks on your own computer

Every run below calls the Claude Code or Codex CLI and uses your subscription, so none of them ran
in the cloud session. Run the steps in order. Each says what it decides, how accuracy is checked,
what stays unchecked and which recorded results it replaces (AGENTS.md: only the latest
measurement is kept). The plan is [token-efficiency.fi.md](token-efficiency.fi.md); the status
and plan coverage are in [implementation-status.md](implementation-status.md).

## Overview

| Step | Runs | Agent time, approx. | Decides | Status |
| --- | ---: | --- | --- | --- |
| [P. Preflight](#p-preflight) | 1 smoke session | 2 min | the CLI, login and settings isolation work | ready |
| [R1. Plugin arm, before vs after the branch](#r1-plugin-arm-before-vs-after-the-branch) | 24 | 40 min | ship the branch or not; T2, T5 description, T4 stop rule | ready |
| [R1b. Bisect a loss](#r1b-bisect-a-loss-only-if-r1-shows-one) | 3 per commit | 5 min per commit | which work package caused an R1 loss | only if R1 loses |
| [R2. Same-day Doktimoi vs file tools](#r2-same-day-doktimoi-vs-file-tools-readme-rows-and-ablation-reference) | 30 (min. 12) | 45 min (15) | the README rows; ablation reference B0 | ready |
| [R3. SKILL.md ablation](#r3-skillmd-ablation) | 66 + up to 66 + 12 | 1.5 h + 1.5 h + 15 min | which SKILL.md blocks stay (T5 item 4) | ready |
| [R4. Codex](#r4-codex-macos) | 36 (min. 12) | 1 h | the Codex README rows on the new version | ready |
| [R5. Auto mode (opt-in)](#r5-auto-mode-opt-in-needs-consent) | 12 + 2 embeddings | 15 min + embedding time | keep or remove auto mode (plan 6.2) | blocked: runner has no auto arm |
| [R6. Held-out corpora](#r6-held-out-corpora-under-benchmarkscorpora) | — | — | generalization beyond the dev corpora (plan 5) | blocked: runner cannot read these corpora |

"Agent time" comes from the recorded runs' means (Kubernetes memo 80–130 s, held-out memo
80–100 s, meeting 50 s, receipts 20–30 s). Add index builds (Kubernetes about 6 s, 87 s on
0.15.15 with QMD; finnish-dispatch with OCR) and CLI start-up.

**Usage limits.** Runs count against your plan like any Claude Code or Codex session. The best
proxy is `cost_usd` in each `summary.json` (an API-price equivalent, not a charge on a
subscription): about $0.57 per Kubernetes Doktimoi run, $0.98 per ordinary-file control, $0.65
held-out, $0.30 meeting, $0.23 receipts. R1 is about $11 equivalent and 8 M total tokens
(mostly cache reads), R2 about $16, R3 pass 1 about $26. Run one step per usage window. If a
limit stops a run, the runner stops before recording it: wait for the reset, then repeat the
same command with `--resume` (it continues only when every hash matches).

## Prerequisites (once)

1. **Node and npm:** Node 22.22.2+, 24.15+ or 26+, npm 12.2.1+ (`node --version`,
   `npm --version`).
2. **Checkouts.** The runner measures the checkout it lives in (skill, hooks, launcher,
   manifest), so each implementation gets its own worktree with its own dependencies. Outputs
   go into this checkout.

   ```sh
   cd doktimoi                                  # this checkout, branch claude/nifty-knuth-l0fz2b
   BEFORE=075007418e288a95ebfedacd2051dadb647b6705   # merge-base with main: 0.15.15, before the branch
   AFTER=$(git rev-parse HEAD)                  # or the release commit, see note below
   git worktree add ../dk-before $BEFORE
   git -C ../dk-before cherry-pick -n de83928   # runner only: adds --arm plugin/batch-plugin; no skill or hook change
   git worktree add ../dk-after $AFTER
   npm ci --prefix ../dk-before/skills/doktimoi # 0.15.15 still installs QMD (about 1.1 GB, no model download)
   npm ci --prefix ../dk-after/skills/doktimoi
   npm ci --prefix skills/doktimoi              # for the checkers in this checkout
   ```

   Before and after both report version 0.15.15. For runs that go into the README (R2, R4),
   bump the version first (both manifests and `skills/doktimoi/package.json`, one commit) and
   use that commit as `AFTER`, so tables name a real version. R1 can use the branch tip.
3. **Finnish dispatch corpus** (receipts task, Codex Finnish task):

   ```sh
   DISPATCH=$HOME/dk-dispatch                   # an empty folder outside the repo
   python3 -m zipfile -e benchmarks/finnish-dispatch/corpus.zip "$DISPATCH"   # docs/ and sources.json; "python" on Windows
   ```

4. **OCR language data.** The finnish-dispatch build OCRs its receipt scans (`eng+fin`), and the
   receipts answer key needs them. On first use tesseract.js data is downloaded from
   `cdn.jsdelivr.net` into `~/.cache/doktimoi/ocr` (or `DOKTIMOI_OCR_CACHE`). Warm it once and
   check for OCR warnings:

   ```sh
   node ../dk-after/skills/doktimoi/scripts/doktimoi.mjs build "$DISPATCH/docs"
   node ../dk-after/skills/doktimoi/scripts/doktimoi.mjs search "$DISPATCH/docs" --mode exact --query 152512-080
   rm -rf "$DISPATCH/docs/.doktimoi"            # the runner copies only manifest files; keep the source clean
   ```

   The exact search must list `kuitit/L-51.png` (the seal number is on that scan); "OCR
   was unavailable" in the output means the language data is missing.

   Where the host is blocked, set `DOKTIMOI_OCR_LANG_PATH` to a folder with
   `eng.traineddata.gz` and `fin.traineddata.gz`. Kubernetes tasks need no OCR. After each
   receipts run, the run's `*.build.log` must show no OCR warning.
5. **Logins, on the subscription and not an API key:**
   - Claude Code: `claude --version`, then `claude` once and `/login` with your Claude account.
     Unset `ANTHROPIC_API_KEY` in the shell you run from (the runner passes the environment on,
     and a set key bills the API).
   - Codex (Mac): `codex --version`, `codex login` with ChatGPT, `codex login status`. Unset
     `OPENAI_API_KEY`.
6. **Shell.** Commands are bash (Git Bash on Windows). In PowerShell write `$env:DISPATCH`
   for `"$DISPATCH"` and set variables with `$DATE = Get-Date -Format yyyy-MM-dd`. Common
   variables:

   ```sh
   DATE=$(date +%F); OS=windows                 # or macos, linux
   C=benchmarks/claude; X=benchmarks/codex
   ```

## P. Preflight

```sh
node --test                                     # in ../dk-after; OCR tests only with DOKTIMOI_TEST_OCR=1
node benchmarks/validate-retrieval.mjs          # in ../dk-after: 20/20
node ../dk-after/benchmarks/plugin-smoke.mjs    # one real Claude Code session: hooks, skill, bin/, approval, a slash command
```

`plugin-smoke` also proves that your Claude Code accepts every flag the runner passes
(`--plugin-dir`, `--setting-sources project`, `--strict-mcp-config`, `--no-session-persistence`,
`--effort`). Save the `node --test` output as `$C/tests-<version>-$OS.log`; it replaces
`benchmarks/claude/tests-0157-windows.log`.

**Settings isolation.** The runner starts Claude with `--setting-sources project
--strict-mcp-config`, so user plugins, hooks and MCP servers stay out; user-level CLAUDE.md
still loads, equally in both arms. After the first run of any step, check the init event:

```sh
node -e 'const fs=require("fs");for(const f of process.argv.slice(1)){const e=JSON.parse(fs.readFileSync(f,"utf8").split("\n")[0]);console.log(f,"| claude",e.claude_code_version,"| auth",e.apiKeySource,"| mcp",e.mcp_servers.length,"| plugins",e.plugins.filter(p=>p.path!=="builtin").map(p=>p.name).join(",")||"none")}' $C/NEW_FOLDER/*.events.jsonl
```

Expect `auth none` (subscription login, no key), `mcp 0`, and `plugins none` (Doktimoi and
control arms) or only doktimoi (plugin arms). Anything else: stop and fix the settings.

## Accuracy checks per task

| Task | Flags | Check | Not checked |
| --- | --- | --- | --- |
| kube: Kubernetes production memo | (defaults) | `node benchmarks/check-answers.mjs DIR` (ten sections, every cited range exists) and `node benchmarks/claude/qualifier-check.mjs DIR` (six qualifiers per answer, /18 per arm) | claim-by-claim support; qualifiers beyond the six |
| heldout: batch-platform memo | `--task benchmarks/heldout-task.md` | `check-answers.mjs DIR`; by hand: Pod Security Admission details are said to be absent from the corpus, and no documented point is called absent | no qualifier screen exists for this task |
| meeting: Finnish PDB question | `--task benchmarks/meeting-question.fi.md` | by hand: the three PDB cases in each answer, with citations | no checker |
| receipts: records question | `--task benchmarks/finnish-dispatch/receipts.en.md --corpus "$DISPATCH"` | `node benchmarks/finnish-dispatch/check.mjs --receipts DIR` (exact values and sources) | prose outside the JSON |
| finnish (Codex only) | `--task benchmarks/finnish-dispatch/task.fi.md --corpus "$DISPATCH"` | `node benchmarks/finnish-dispatch/check.mjs DIR` | — |

For every folder also run `node benchmarks/claude/summarize-runs.mjs DIR` (tokens, seconds,
cost, rounds, calls, failed audits, denied calls, errors). Report each arm's accuracy next to
its tokens and say what was not checked. Task paths are relative to this checkout: run every
command from here.

Round-1 content per run (T2), from the raw events:

```sh
node -e 'const fs=require("fs");for(const f of process.argv.slice(1)){const ev=fs.readFileSync(f,"utf8").trim().split("\n").map(l=>JSON.parse(l));const tu=ev.filter(e=>e.type==="assistant").flatMap(e=>e.message.content.filter(c=>c.type==="tool_use").map(c=>[e.message.id,c]));const label=c=>{const m=c.name==="Bash"&&/doktimoi(?:\.mjs)?"?\s+(\w+)/.exec(c.input.command);return m?"doktimoi "+m[1]:c.name+(c.input.skill?":"+c.input.skill:"")};console.log(f,"|",tu.filter(t=>t[0]===tu[0]?.[0]).map(t=>label(t[1])).join(", "))}' DIR/*.events.jsonl
```

The recorded 0.15.7 Doktimoi runs print `Read` (SKILL.md alone) for every text task.

## R1. Plugin arm, before vs after the branch

The plugin arm loads the checkout as a real plugin (hooks, Skill tool, `bin/` launcher), so it is
the only arm that sees the session-start context and the skill description. The prompt does not
name doktimoi. Kube and receipts use the batching prompt (`batch-plugin`), heldout and meeting
the plain one (`plugin`), matching the recorded studies. 4 tasks × 2 implementations × 3 runs =
**24 runs**.

```sh
for impl in before after; do
  R=../dk-$impl/benchmarks/agent-benchmark.mjs
  node $R --agent claude --arm batch-plugin --pairs 3 --output $C/kube-plugin-$impl-$DATE-$OS
  node $R --agent claude --arm plugin --pairs 3 --task benchmarks/heldout-task.md --output $C/heldout-plugin-$impl-$DATE-$OS
  node $R --agent claude --arm plugin --pairs 3 --task benchmarks/meeting-question.fi.md --output $C/meeting-plugin-$impl-$DATE-$OS
  node $R --agent claude --arm batch-plugin --pairs 3 --task benchmarks/finnish-dispatch/receipts.en.md --corpus "$DISPATCH" --output $C/receipts-plugin-$impl-$DATE-$OS
done
```

**Decides** (per task, after against before):

- **The branch as a whole:** ship when no accuracy check is lower on any task and mean tokens
  are lower on at least the kube and receipts tasks. A lower accuracy check on any task blocks
  shipping until R1b names the cause.
- **T2, first round searches:** in `after`, round 1 holds a doktimoi `search` (with the Skill
  load in the same round) in the text tasks, and `files` in receipts. Accept when rounds drop,
  accuracy holds and follow-up searches do not rise. Expected: about one round less per text
  task.
- **T5 description (299 characters):** every `after` run loads the skill or runs doktimoi
  without being told (`audit.skillLoads`, `audit.doktimoiCommands`, `audit.launcherCommands` in
  `summary.json`). A run that only reads files is a trigger loss.
- **T4 stop rule:** kube runs look for `change-pv-reclaim-policy`, heldout runs for Pod
  Security Admission details; the pinned corpus lacks both. Count calls on them after the
  first absence signal (cause A in [followup-classification.md](followup-classification.md)).
  Accept at most two search rounds, and no answer that calls a documented point absent.
- **T1:** `before` runs that Glob the folder may list `.doktimoi/chunks/*.md`; `after` runs
  must list only sources.

**Supersedes:** nothing recorded (no plugin-arm run exists). After the decision, commit both
sets, then delete the four `*-plugin-before-*` folders in a second commit and add to each
`*-plugin-after-*` `summary.json` a `removedRuns` entry
(`{"runs": "...-plugin-before-...", "reason": "0.15.15 comparison for the branch decision", "commit": "<first commit>"}`).

## R1b. Bisect a loss (only if R1 shows one)

Rerun only the losing task and arm, 3 runs per point, at the first-parent merges of the branch.
The plugin arm exists natively from `537bed1`; for `$BEFORE` reuse R1's runs.

| Commit | Adds | Work package |
| --- | --- | --- |
| `537bed1` | own `node:sqlite` index (via `5372061`), text copies off disk, light install, new formats, plugin arm | store layer, T1, T9 |
| `abe21b6` | `files`: table fields only, sources' language | T6 |
| `83fbab4` | absence signals, auto hint, labelled meaning-only hits | T4 (signals) |
| `acd0301` | stem-key index for inflected languages | T7 |
| `c4a27a6` | shared query-focused selection, HTML comments hidden | T3, T8 |
| `4120f05` | session-start first search, stop rule, lighter SKILL.md and description, template in `files` | T2, T4 (stop rule), T5 |
| `6e6d494` | inflected-only hits weighed against as-typed ones | T7b |

```sh
git worktree add ../dk-at-COMMIT COMMIT && npm ci --prefix ../dk-at-COMMIT/skills/doktimoi
node ../dk-at-COMMIT/benchmarks/agent-benchmark.mjs --agent claude --arm ARM --pairs 3 [TASK FLAGS] --output $C/bisect-TASK-COMMIT-$DATE-$OS
```

Bisect folders are pilots: delete them once the cause is fixed, and name their commit in the
fixed run's `removedRuns`.

## R2. Same-day Doktimoi vs file tools (README rows and ablation reference)

The README compares Doktimoi 0.15.7 with controls recorded on Claude Code 2.1.326 and 2.1.332.
Rerun both arms the same day with your Claude Code version, on `AFTER`:

```sh
R=../dk-after/benchmarks/agent-benchmark.mjs
node $R --agent claude --arm batch-study --pairs 3 --output $C/kube-$DATE-$OS                       # 9: baseline, batched, doktimoi
node $R --agent claude --arm batch-study --pairs 3 --task benchmarks/finnish-dispatch/receipts.en.md --corpus "$DISPATCH" --output $C/receipts-$DATE-$OS   # 9
node $R --agent claude --arm both --pairs 3 --task benchmarks/heldout-task.md --output $C/heldout-$DATE-$OS        # 6: baseline, doktimoi
node $R --agent claude --arm both --pairs 3 --task benchmarks/meeting-question.fi.md --output $C/meeting-$DATE-$OS # 6
```

**30 runs.** Minimum (if your Claude Code version is still 2.1.332): Doktimoi arm only,
**12 runs**: `--arm batch-doktimoi` for kube and receipts, `--arm doktimoi` for heldout and
meeting.

**Decides:** the "with Doktimoi" and "without" numbers of every README row, and B0, the
reference for R3 (the `doktimoi` runs of these folders). Accept the new version only if each
task's Doktimoi accuracy is at least the control's and at least the recorded 0.15.7 result
(kube 14/18 qualifiers, receipts 3/3 exact, heldout valid citations in all, meeting all three
cases).

**Supersedes:**

| New run | Delete | Notes |
| --- | --- | --- |
| `kube-$DATE-$OS` (full) | `benchmarks/claude/batch-2026-11-23-windows/`, `benchmarks/claude/batch-doktimoi-0157-2026-11-30-windows/` | |
| `receipts-$DATE-$OS` (full) | `benchmarks/claude/receipts-0154-2026-11-30-windows/`, `benchmarks/claude/receipts-doktimoi-0157-2026-11-30-windows/` | |
| `heldout-$DATE-$OS` | `benchmarks/claude/heldout-0157-2026-11-30-windows/` | |
| `meeting-$DATE-$OS` | `benchmarks/claude/meeting-0157-2026-11-30-windows/` | |
| minimum, kube / receipts | only the two `*-doktimoi-0157-*` folders | the control folders stay |
| minimum, heldout / meeting | the `N-doktimoi.*` files and their `runs` entries in the 0157 folders' `summary.json`, with a `removedRuns` note | the baseline runs stay |
| test log | `benchmarks/claude/tests-0157-windows.log` | |

`hybrid-0157-2026-11-30-windows/` and `retrieval-0157-2026-11-30-windows/` stay (other retrieval
modes) until R5. Put a `removedRuns` entry naming the last commit that holds the old runs into
each new `summary.json`. Deleting the 0157 folders changes the offline metric's replay set
(`offline-metric.mjs` discovers every Claude Doktimoi/plugin run in `benchmarks/claude/`) and
breaks links in `benchmarks/offline/README.md` and `plans/followup-classification.md`: point
those links at the commit, and note that later offline results replay the new runs.

## R3. SKILL.md ablation

Each variant drops one block of SKILL.md and nothing else.
[`benchmarks/skill-ablation.mjs`](../benchmarks/skill-ablation.mjs) writes it into a separate
worktree and refuses the checkout it runs from; `--list` shows the units, and a test keeps them
in step with SKILL.md. The runner records each variant's `skillSha256`.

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

```sh
for UNIT in query-rule scope results exact records planning read-and-stop absence reading citation shell; do
  git worktree add ../dk-abl-$UNIT $AFTER
  npm ci --prefix ../dk-abl-$UNIT/skills/doktimoi
  node benchmarks/skill-ablation.mjs --unit $UNIT --checkout ../dk-abl-$UNIT
  R=../dk-abl-$UNIT/benchmarks/agent-benchmark.mjs
  node $R --agent claude --arm batch-doktimoi --pairs 3 --output $C/ablation-kube-$UNIT-$DATE-$OS
  node $R --agent claude --arm batch-doktimoi --pairs 3 --task benchmarks/finnish-dispatch/receipts.en.md --corpus "$DISPATCH" --output $C/ablation-receipts-$UNIT-$DATE-$OS
done
```

- **Pass 1:** kube and receipts, 11 units, **66 runs**. **Pass 2:** heldout and meeting with
  `--arm doktimoi` (to match B0), only for units whose removal showed no loss in pass 1, **up to
  66 runs**.
- **Decision rule against B0, per task:** a unit stays if removing it lowers any accuracy check
  (answer key, qualifier count, citation check), adds 0.5 or more rounds on average, or adds
  5 % or more tokens. Otherwise it is a removal candidate.
- **Confirm:** one worktree without all removal candidates (apply each unit in turn), all four
  tasks, **12 runs**; it must match B0's accuracy, since removals can interact. Then change
  only SKILL.md. The plan's target is at most 900 tokens (the body is 1,233 o200k tokens now).
- Three runs per arm are few: a one-run accuracy difference is noise unless it repeats on a
  second task; rerun that unit into a new folder before deciding.

**Supersedes:** nothing recorded. The variant folders are dropped variants: commit them once
(the decision's evidence), delete them in the next commit, and name that commit in the
`removedRuns` of the folders that stay. If the confirmed variant ships, its 12 runs become the
new Doktimoi-arm result and supersede R2's `doktimoi` runs (same rule). Keep the ablation
folders out of `benchmarks/claude/` while the offline metric runs, or pass `--no-replay`; it
replays every Doktimoi run it finds there.

## R4. Codex (macOS)

The plan calls for Codex where results already exist: the README's Codex rows are Doktimoi
0.14.4–0.14.7. Codex cannot run the plugin arm (the runner refuses it; `codex exec
--ignore-user-config` loads no hooks), so T2 and the session-start text stay unmeasured on
Codex; these runs measure SKILL.md and the CLI (T3–T7, T5 body). Same tasks as the recorded
study, `--arm batch-study`, all arms the same day: 4 tasks × 9 = **36 runs**.

```sh
R=../dk-after/benchmarks/agent-benchmark.mjs   # default model gpt-6-astra; the recorded study used gpt-6.1-sol
node $R --agent codex --arm batch-study --pairs 3 --output $X/production-$DATE-macos
node $R --agent codex --arm batch-study --pairs 3 --task benchmarks/heldout-task.md --output $X/heldout-$DATE-macos
node $R --agent codex --arm batch-study --pairs 3 --task benchmarks/finnish-dispatch/task.fi.md --corpus "$DISPATCH" --output $X/finnish-$DATE-macos
node $R --agent codex --arm batch-study --pairs 3 --task benchmarks/finnish-dispatch/receipts.en.md --corpus "$DISPATCH" --output $X/receipts-$DATE-macos
```

Minimum, only if `--model gpt-6.1-sol` is still served: `--arm batch-doktimoi --model
gpt-6.1-sol`, **12 runs**, compared with the recorded control arms.

**Decides:** the Codex rows (the recorded study had Doktimoi +25.3 % and +43.6 % tokens on the
two Finnish tasks against batched files; the v1 records path and `files` did not exist then).
Accuracy: production and heldout with `check-answers.mjs` and the qualifier screen
(`qualifier-check.mjs`, rubric `benchmarks/codex/quality-review.md`), finnish with `check.mjs`,
receipts with `check.mjs --receipts`.

**Supersedes:** `benchmarks/codex/mac-2026-11-22/{production,heldout,finnish,receipts-lexical-0147}/`
and their entries in that study's `means.json`, `quality.md` and README tables (minimum: only
their `N-doktimoi.*` runs and `runs` entries, with `removedRuns`). The hybrid and competitor
folders stay (other retrieval mode or arm).

## R5. Auto mode (opt-in, needs consent)

> **Consent step.** This installs the optional semantic package (node-llama-cpp, about 735 MB)
> and downloads an embedding model (`ggml-org/embeddinggemma-300M-GGUF`,
> `embeddinggemma-300M-Q8_0.gguf`, 333,590,944 bytes, from huggingface.co; pinned in
> `benchmarks/embedding-model.json`). Do it only if you decide to; nothing else in this guide
> needs it.

**Decides (plan 6.2):** keep auto mode if it is at least as accurate as lexical search at equal
or fewer tokens, or more accurate at the same cost. Otherwise remove semantic search entirely
(`embed`, `disable-semantic`, auto and hybrid modes, their texts). Accuracy: the task checks
above, plus whether an auto fallback answer cites a meaning-only hit as fact.

**Blocked:** the runner has no auto arm. `--retrieval` accepts only `lexical` or `hybrid`;
`hybrid` tells the agent to use hybrid mode (`armInstructions`) and fails a run without a
successful hybrid command; `--prepared` requires `hybrid`. Needed in `agent-benchmark.mjs`:
`--retrieval auto` that embeds or uses `--prepared` as hybrid does, says only that a semantic
index exists (no mode named, in the Doktimoi and plugin arms), counts `--mode auto` commands and
auto-fallback outputs in the audit instead of requiring hybrid ones, and records the embedding
model.

Prepare now (works today, after consent):

```sh
npm ci --prefix ../dk-after/skills/doktimoi/semantic
mkdir -p ../dk-sem && cp -r examples/kubernetes/docs ../dk-sem/kube && cp -r "$DISPATCH/docs" ../dk-sem/dispatch
for d in kube dispatch; do
  node ../dk-after/skills/doktimoi/scripts/doktimoi.mjs build ../dk-sem/$d
  node ../dk-after/skills/doktimoi/scripts/doktimoi.mjs embed ../dk-sem/$d   # downloads the model once; Kubernetes took 5.1 min on the maintainer's machine, hours on CPU only
done
```

Then, once the runner has the auto arm, 4 tasks × 3 = **12 runs**, compared with R2's lexical
`doktimoi` runs (same day if possible):

```sh
R=../dk-after/benchmarks/agent-benchmark.mjs
node $R --agent claude --arm batch-doktimoi --retrieval auto --prepared ../dk-sem/kube --pairs 3 --output $C/kube-auto-$DATE-$OS
node $R --agent claude --arm doktimoi --retrieval auto --prepared ../dk-sem/kube --pairs 3 --task benchmarks/heldout-task.md --output $C/heldout-auto-$DATE-$OS
node $R --agent claude --arm doktimoi --retrieval auto --prepared ../dk-sem/kube --pairs 3 --task benchmarks/meeting-question.fi.md --output $C/meeting-auto-$DATE-$OS
node $R --agent claude --arm batch-doktimoi --retrieval auto --prepared ../dk-sem/dispatch --pairs 3 --task benchmarks/finnish-dispatch/receipts.en.md --corpus "$DISPATCH" --output $C/receipts-auto-$DATE-$OS
```

The plan also asks for the held-out corpora with their negative questions (blocked, R6) and,
on Codex, the same arm (`--agent codex`, Mac). Also rerun `node benchmarks/validate-retrieval.mjs`
in all three modes for a new `retrieval-*` folder.

**Supersedes:** `benchmarks/claude/hybrid-0157-2026-11-30-windows/` and
`benchmarks/claude/retrieval-0157-2026-11-30-windows/` if semantic search is removed (with the
code); if auto stays, the auto runs are a new arm and the hybrid folder stays as the reason
hybrid is not recommended. Codex hybrid folders under `mac-2026-11-22/` follow the same rule.

## R6. Held-out corpora under benchmarks/corpora/

**Blocked; the runner cannot use these corpora yet.** Missing:

1. **Manifest format.** `verifyCorpus` needs `sources.json` as
   `{revision, files: [{path: "docs/…", bytes, sha256}]}` (the Kubernetes format). The six
   corpora use a list `[{local, url, sha256, license}]` without `bytes`; only
   `offline-metric.mjs` reads it.
2. **Task prompts.** No task file exists per corpus. `questions.json` holds offline-metric
   questions (143, 28 negative); an agent task needs a prompt (for example 8–10 questions with
   two negatives, one cited answer each), written and committed before any run.
3. **Answer checker.** `check-answers.mjs` is fixed to `examples/kubernetes` and the
   ten-section memo, and `qualifier-check.mjs` to the Kubernetes production task. Nothing grades
   an agent answer against `questions.json` (`answer`, `expected` sources) or checks "not
   documented" on the negatives.

Once these exist: per corpus `--corpus benchmarks/corpora/NAME --task TASK`, `--arm both`
(6 runs), Claude first, Codex where the Claude result is mixed. pdf-office needs the OCR data
from the prerequisites (44 OCR calls per build).

## Optional: the everyday-setup row

The root README's first row ran in the maintainer's own Claude Code (many plugins, a global
batching rule), outside the runner, with private traces. Rerun it only by hand: the receipts
prompt in your normal setup, three sessions with the plugin from `AFTER` on an indexed copy of
`$DISPATCH/docs`, three with the plugin disabled on a copy without an index. Otherwise keep the
row and keep its version label.

## After the runs

1. **Check and summarize** every new folder: the task checks above, `summarize-runs.mjs`, the
   settings one-liner, failed audits (`failedAudits` must be 0; an audit-failed run is recorded
   and `--resume` does not repeat it, so rerun that arm into a new folder). Classify follow-up
   calls of the Doktimoi and plugin runs as in
   [followup-classification.md](followup-classification.md).
2. **Write a README.md in each kept folder:** versions (Doktimoi commit, Claude Code or Codex,
   Node, OS), means, accuracy per arm, what was not checked, and negative results.
3. **Update the tables**, one row per arm, no history:
   - `benchmarks/README.md`: "Claude Code, Windows" summary table, the per-task tables
     (Production review, Receipt comparison, Other tasks), a plugin-arm row per task from R1
     `after`, the "Codex, macOS" table from R4; replace "Doktimoi 0.15.7" and the Claude Code
     versions in the intro; remove "No run has been recorded yet" from the plugin-arm bullet.
   - Root `README.md`, "Measured results": the Claude Code table (Tokens and Cost columns are
     `(with − without) / without`), the Tokens, Cost, Accuracy and "Where it saves less"
     paragraphs, and the Codex paragraph.
4. **Delete superseded runs** in the same commit as the new ones, per each step's
   "Supersedes", with `removedRuns` notes naming the commit that still holds them. Never edit a
   kept run's data.
5. **Commit** (`benchmarks/** -text` keeps the bytes), one commit per step, e.g.
   `Record the plugin arm before and after the branch (R1)`, then push.

### What a result means for which change

| Result | Change to adjust or revert | Commit |
| --- | --- | --- |
| R1 after: round 1 is still a lone Skill load or Read in text tasks | T2 session-start text | `818fccc` in `4120f05` |
| R1 after: more follow-up searches than before, weaker first queries | T2 (first query before SKILL.md); restore the old start text | `818fccc` |
| R1 after: a run never loads the skill or runs doktimoi | T5 description; restore the 560-character one | `05e4fc1` |
| R1/R3: an answer calls a documented point absent, or more calls after an absence signal | T4 stop rule (SKILL.md section, ablation unit `absence`); signals themselves | `05e4fc1`, `bb9495f`; `83fbab4` |
| Receipts: extra `files`/v1 calls or a wrong value | T5 record template in `files` output; T6 field list | `ae461bc`; `abe21b6` |
| kube/heldout: cited lines missing from first outputs, more `read` calls | T3 selection (top chunks whole within 70 % of the budget, default limit 10) | `c4a27a6` |
| Finnish tasks (receipts, meeting, Codex finnish) lose accuracy or gain tokens | T7 stem keys; T7b weighing | `acd0301`; `6e6d494` |
| Builds fail, an index error, or tokens up on every task with equal rounds | store layer (`node:sqlite` index, text off disk) | `5372061` |
| R3: a unit's removal shows no loss | delete that block from SKILL.md (ablation result) | new commit |
| R5: auto not at least as accurate at equal tokens | remove semantic search entirely (plan 6.2) | new commit; `skills/doktimoi/semantic/` |

Revert a work package with `git revert -m 1 <merge>` and bump `converterVersion` if chunking or
ranking changes. Later merges build on earlier ones (T7b on T7 and T3), so revert the smallest
part that the bisect names instead of a whole wave.

## Not measured offline (only these runs can show it)

- Whether agents write good first queries from the session context alone, before SKILL.md.
- Whether agents obey the stop rule, and whether it ever makes them stop on a point the
  documents hold under other words (a false "not documented").
- Whether the shorter description still triggers the skill; trigger rate needs the plugin arm.
- Syntax errors of `--query … --next` against JSON in PowerShell and cmd (plan T5 item 1); the
  recorded runs used the Bash tool only.
- Whether agents find the record template in `files` output as reliably as in SKILL.md
  (receipts runs: one v1 request with no follow-up was the recorded behaviour).
