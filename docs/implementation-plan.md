# Implementation plan: fewer retrieval rounds and lower setup friction

Status: proposal, 17 December 2026, against 0.20.4 (`34cc730`). Every item is
implemented on this branch and none is released; see each *Status* note. W1 passed its paired run; the W2/W3 output variants failed theirs and were removed. No release step (version bump, README review, What's new) has been done.

This plan turns a review of comparable agent retrieval tools into concrete work items.
The tools were QMD, GNO, Code Context Engine, jCodeMunch/tokensave, bluera-knowledge,
claude-local-docs, doc-search and skillc, plus Anthropic's programmatic tool calling.
Every item states the evidence behind it, the files it touches, its tests, the
benchmark that decides whether it ships, and its expected benefit and possible
regressions, as AGENTS.md requires. Accuracy comes first. An item that lowers a
recorded accuracy result does not ship, even if it saves tokens.

## Resuming work (handoff, 22 December 2026)

State of branch `claude/nifty-knuth-l0fz2b` at the handoff. Nothing is released and nothing is
merged to main. Check out the branch, run `npm ci --prefix plugin/skills/doktimoi`, start Claude
Code in the checkout and prompt:

> Read "Resuming work" in docs/implementation-plan.md and continue from the first open item.
> Work in English; give only the final summary in Finnish.

**Done and recorded** (Claude Code, five pairs each, every Doktimoi run below its pair):

| Task | Tokens vs file tools | Accuracy by hand | Plugin code measured |
| --- | ---: | --- | --- |
| fi-law, Linux | −81.6% | equal | 3dfe534 |
| node-api, Linux | −68.4% | equal (100/100, repeated) | b43bb3b |
| pdf-office, Linux | −84.4% | equal | 3dfe534 |
| go-docs, Linux | −80.7% | equal except a go-16 detail (accepted, below) | b43bb3b |
| open-records, Linux | −53.7% | 77 → 80/80 | 32de312 |
| mixed-notes, Linux | −69.8% | equal (100/100) | b43bb3b |
| Kubernetes, Linux | −79.9% | qualifiers 23 → 24/30 | b43bb3b |
| Kubernetes, Windows | −70.5% | equal | 96099af |
| mixed-notes, Windows | −61.8% | equal (100/100) | deb477f |
| node-api, Windows | −47.3% | equal (100/100) | 7c0e6e0 |

**go-18 is accepted** as a known limit (owner, 20 December): the released 0.20.3 run on main
missed it too (1 of 3 plugin answers took another tutorial's `example.com/hello`). The agent
leaves the tutorial's name out of its ask; Doktimoi's answer still shows the right file further
down. The 21 December rerun answered it in 5 of 5. **Improved 22 December:** a file whose whole
name the question holds ranks first (`f343b07`), and the hint keeps a named guide in the ask
(`b9163f7`); 20 of 20 runs with both are right (3 of 5 with the ranking alone). The same day's runs
also led to searching a word with a leading dash (`f97d4b3`) and showing the best piece of a passage
that does not fit its share (`b43bb3b`); all four Linux tasks were measured again after that. Tried and rejected: naming the files a cut answer left out (no help in either case).

**Open items, in order (everything that still blocks main):**

1. **Pre-merge host gate: done 22 December** (section below). Claude Code on Linux and Windows,
   Codex on Windows and Linux passed; macOS left out of this release by the owner.
   `check-token-pairs.mjs` passed for all twelve recorded tasks.
2. **Done on Windows, 21 December** (`benchmarks/claude/*-2026-12-21-windows`, both arms rerun
   after the shadowing fix; Kubernetes plugin at 96099af, mixed-notes at deb477f, node-api at
   7c0e6e0): every pair saved tokens (Kubernetes −70.5%, mixed-notes −61.8%, node-api −47.3%); accuracy equal by hand
   in all three (mixed-notes and node-api 100/100 in both arms). **mn-18 is fixed for now:** half
   answered in 2 of 5 with the snake_case excerpt fix (`dfc19b4`) alone, in 1 of 5 in each of two
   arms with a status-line pointer to the defining row (`e7c74cb`, `60e6941`; the agent cited the
   row unread), in 0 of 5 with the defining line printed as a one-line excerpt (`deb477f`). In that
   last arm every run asked with "anturi" and the excerpt fix brought the row, so the definition
   line is confirmed live only by node-api (no regression, −51.9% against −38.2% before) and
   offline on the two recorded misses.
   **Linux, 21 December (WSL 2 Ubuntu 26.04, `claude -p` on the claude.ai login, code `32de312`):**
   an offline comparison against the measured versions showed fi-law and pdf-office output
   unchanged (only the hint's name clause differs), so they stay; go-docs and open-records were
   rerun, both arms. go-docs −71.9%, every graded item found in both, go-18 5/5; go-16's clause
   "error when no proxy is left" in 5/5 file-tools and 0/5 plugin answers (0/5 also on 19
   December), counted found but a repeated gap in completeness; accepted by the owner as an exception for
   this release (21 December), like go-18 before. open-records −53.7%, by hand
   77/80 → 80/80. Every pair saved. Kubernetes, mixed-notes and node-api Linux rows stay at
   their measured versions; their current code is measured on Windows.
   Kubernetes has no `questions.json`, so its plugin command below must not pass `--debrief`.
   **Section metadata line (`7c0e6e0`):** an answer's first excerpt prints the key-value comment
   under its heading (added, changes, deprecated versions). node-api plugin rerun: 100/100 by
   hand, na-05 5/5 as before, −47.3% (median run 156,102 against 160,974 before; pair 2 an
   outlier from read hints). Not confirmed on a second corpus: none of the held-out corpora
   other than node-api has such comments (go-docs has JSON title blocks only), so a new
   corpus is needed before it counts as confirmed. Debriefs: the history sits in a sibling
   section (`cli.md` flag) of the first hit (`http.md`), a lead for ranking, not acted on.
   Debrief leads not acted on: read hints pointing at unrelated ranges, language twin pages, more than 20 asks per batch.
   Original instructions: **Rerun mixed-notes and Kubernetes on the current code** (five pairs each, both arms),
   because later changes (batch hint, "(only in ...)", reserved read hint, name clause) were
   not measured there. This also settles mn-18: a repeat decides whether its one partial
   answer was chance. Commands (run from the checkout; the plugin loads live from it, so do not
   edit code while they run):
   ```sh
   C="--agent claude --model claude-opus-5-5 --effort medium --pairs 5"
   mkdir -p benchmarks/claude/mixed-notes-<date>-<os>
   node benchmarks/agent-benchmark.mjs $C --corpus benchmarks/corpora/mixed-notes --task benchmarks/corpora/mixed-notes/task.md --arm baseline --output benchmarks/claude/mixed-notes-<date>-<os>/files
   node benchmarks/agent-benchmark.mjs $C --corpus benchmarks/corpora/mixed-notes --task benchmarks/corpora/mixed-notes/task.md --arm plugin --debrief --output benchmarks/claude/mixed-notes-<date>-<os>/plugin
   mkdir -p benchmarks/claude/kube-<date>-<os>
   node benchmarks/agent-benchmark.mjs $C --arm baseline --output benchmarks/claude/kube-<date>-<os>/files
   node benchmarks/agent-benchmark.mjs $C --arm plugin --debrief --output benchmarks/claude/kube-<date>-<os>/plugin
   ```
   Checks: `node benchmarks/check-token-pairs.mjs 5 <dir>/files <dir>/plugin` (every pair must
   save tokens); `node benchmarks/corpora/check-answers.mjs benchmarks/corpora/mixed-notes <dir>/files <dir>/plugin`;
   for Kubernetes `benchmarks/claude/qualifier-check.mjs` and `benchmarks/check-answers.mjs`.
   Review every item marked missing by hand. If the runs are on Linux, they replace the
   2026-12-19 folders (delete those and update both README tables and the total line); on
   another OS they are a new benchmark next to them. If a run is cut by the usage limit, move
   its files out of the folder and continue with `--resume`.
3. **Release 0.21.0**, asked by the owner on 22 December: version bump in both manifests and
   `plugin/skills/doktimoi/package.json`, What's new, a full README review against the code,
   `check-token-pairs.mjs` for every task, then merge to main.

**Optional leads from the debriefs** (general cases only; offline checks first, then paired
runs on a corpus that did not suggest them): partial read hints that point at unrelated
ranges; tables cut off after their heading; marking the version in force in multi-version
appendices; YAML `changes:` blocks dropped from excerpts; case-insensitive join keys; a
`ratio` of two lookups.

**Rules that bit before:** create the output folder's parent first; the runner refuses
existing folders; keep only the latest run per benchmark; never add corpus words, paths or
fields to the skill, hints or code.

## 0. Baseline evidence from recorded runs

Source: the Doktimoi arm event logs of the nine 17 December Linux Claude runs
(`benchmarks/claude/*-2026-12-17-linux/plugin*/*.events.jsonl`). These are read-only
counts. The script that produced them becomes work item W0.

| Measure | Value |
| --- | ---: |
| Doktimoi `batch` calls | 169 |
| Doktimoi `read` calls | 57 |
| `read` calls that open a file a `partial ... read <ref>` line had named | 51 (89%) |
| Question status lines | 997 |
| Lines with `partial output_cap` | 642 (64%) |
| Lines with `In no source as typed` | 139 (14%) |

What these numbers show:

1. **Output cap.** The 6,000-token and 20,000-byte cap per call is the binding
   constraint. Most questions in a multi-question batch end as `partial output_cap`.
   Agents then spend a round on the read that the tool itself suggested. That
   expansion round is the main remaining round cost.
2. **Vocabulary misses.** Most `In no source as typed` lines are deliberate absent
   items in the held-out tasks (`koiravero`, `etätyö`, `lomaraha`, `pyyntöraja` occur
   only in `task.md`). At least one is a real stemming miss. The fi-law corpus has
   `lomanmääräytymisvuoden` 19 times, but the agent asked for `lomanmääräytymisvuosi`.
   `keyFunction('fi')` maps `vuosi` to `vuos` and `vuoden` to `vuot`, so the
   normalized index cannot match them. The same holds for `vesi/veden` and
   `käsi/käden`. `kuukausi/kuukauden` already works through the `-us/-ude-` rule.

## Work items and order

| ID | Item | Kind | Target release |
| --- | --- | --- | --- |
| W0 | Round and follow-up analysis script | benchmark tooling | 0.21.0 |
| W1 | Finnish `-si`/`-de-` stem fold | ranking (index rebuild) | 0.21.0 |
| W2 | Output-cap coverage experiment (three variants) | selection / output | 0.21.0 if a variant passes |
| W3 | One merged next-step read line | output | 0.21.0 |
| W4 | One-command dependency install and vendored SheetJS | install | 0.21.0 |
| W5 | Folder and path descriptions in results | output + new file | 0.22.0 |
| W6 | Local usage summary (`status --usage`) | CLI | 0.22.0 |
| W7 | Front-matter metadata filters (`--where`) | index + CLI + hook | 0.23.0 |
| W8 | Optional stdio MCP server | new entry point | 0.23.0 |
| W9 | README and benchmark index restructure | documentation | with each release |
| W10 | Comparability metrics: recall@k, MRR, whole-file baseline | benchmark tooling | 0.21.0 |
| W11 | File and folder names as search terms | index + ranking | after agent runs |

Each release bumps the version in `.claude-plugin/plugin.json`,
`.claude-plugin/marketplace.json` (if it carries one), the root `plugin.json` and
`skills/doktimoi/package.json` together. Each release also reviews the whole README
and moves the previous What's new section to CHANGELOG.md.

---

## W0. Round and follow-up analysis script

**Why.** The decisions for W2 and W3 need a repeatable before/after measure of
expansion rounds, not only total tokens.

**Change.**
- New `benchmarks/followups.mjs <run-dir>...`. It reads `*.events.jsonl` only and never
  writes into a run folder. For each run it reports:
  - assistant turns with tool calls, and Doktimoi calls by command;
  - question lines by status and reason;
  - `read` calls whose references match an earlier `... read <ref>` continuation;
  - batches issued after the first round, and whether each repeats an earlier `--ask`.
- Output is JSON plus a short table. Arms are kept apart: `plugin`, `files` and
  their `-repeat` folders.

**Tests.** `tests/followups.test.mjs` with a synthetic three-turn events file: one
batch, one suggested read and one unrelated read.

**Acceptance.** Reproduces the section 0 numbers on the 17 December runs.

**Status: done.** `node benchmarks/followups.mjs benchmarks/claude/*-2026-12-17-linux` reproduces
51 of 57 suggested reads and 642 of 997 `partial output_cap` lines. It also shows that later
batches (128 across the Doktimoi arms) are a larger follow-up cost than reads (57). W2 and W3
are therefore judged by later batches as well as reads.

---

## W1. Finnish `-si` / `-de-` stem fold

**Evidence.** Section 0, item 2. `vuosi → vuos` but `vuoden → vuot`.

**Change.** `skills/doktimoi/scripts/stem.mjs`:
- In `keyFunction`, when `lang` is `fi` and the lower-cased word ends in `si`, with a
  vowel before the `s` and at least five letters, map the folded key's final `s`
  to `t`. Then `vuosi`, `vesi` and `käsi` share a key with `vuoden`, `veden` and
  `käden`.
- Restrict the rule to the nominative `-si` form (the word itself ends in `si`).
  A stem that ends in `s` after suffix stripping (`tarjous`, `kaus`) must keep the
  existing `-us/-ude-` handling.
- Update the `shortcut:` comment on `fold` to list the new pair.
- Bump `converterVersion` in `openProject` (`doktimoi.mjs:471`, `version: 35 → 36`).
  The normalized index changes, so existing indexes must rebuild.

**Collision check, before merging.** Add a one-off mode to W0 or a small script
(`benchmarks/stem-collisions.mjs`). It collects every distinct Finnish word in
`benchmarks/corpora/*/docs` and `examples/`, computes old and new keys, and lists
groups of words that newly share a key. Review the list by hand. If unrelated words
merge (likely candidates: verb forms like `-isi` conditionals such as `tekisi`),
narrow the rule. One option is to exclude words whose stem before `si` ends in `i`.

**Tests.** `tests/language.test.mjs` or `tests/store.test.mjs`, wherever the
existing stem cases are:
- `keyFunction('fi')` for `vuosi/vuoden/vuodelta`, `vesi/veden`, `käsi/käden`,
  `lomanmääräytymisvuosi/lomanmääräytymisvuoden` gives the same key per pair;
- a negative case for a conditional verb (`tekisi` vs `tekit`, or whatever the
  collision review shows);
- unchanged keys for `kuukausi/kuukauden`, `tarjous/tarjouksen`, `kauppa/kaupan`.

**Benchmarks.**
- `node --test`, `node benchmarks/validate-retrieval.mjs` (20/20 must hold).
- `benchmarks/offline-metric.mjs` and `grouped-retrieval.mjs` on fi-law and
  mixed-notes, before and after.
- Paired Claude runs on fi-law, five pairs. The `lomanmääräytymisvuosi` question
  should no longer report `In no source as typed`.

**Status: implemented and measured, not released.** Paired run on fi-law, 18 December
(`benchmarks/claude/fi-law-2026-12-18-linux`): every pair saves tokens (mean 1,056,793 →
232,043), accuracy equal to the 0.20.1 run in both arms (70 supported, 0 false absence, 25/25
absent), fl-01 cites §5 in 10/10 answers, plugin rounds unchanged at 5.8. W1 passes Step 1.
`siNoun()` in `stem.mjs` maps the `-de-`/`-te-` stem of a
listed noun to the nominative's `s` before `fold` (`vuode → vuos`, `käte → käs`), Finnish only;
`converterVersion` 37. The list, `SI_NOUN_STEMS`, comes from Kotus inflection type 27 in
`data/kotus/nykysuomensanalista2024.txt` (CC BY 4.0). `data/kotus/si-nouns.mjs` shows for each of
the 23 type 27 words whether the ordinary fold already joins it and which other Kotus headwords
the rule would catch, and holds the hand decisions; `tests/si-nouns.test.mjs` checks the list
against them. Included: vuosi, vesi, käsi, reisi, hiisi, paasi, marraskesi, orvaskesi. Excluded,
because a common word would join: tosi (todeta), viisi (viite), liesi (liete), heisi (heite),
mesi (ihmetellä), niisi (the pronoun niiden), uusi (puute, uute). kausi, kuukausi, kuusi, köysi,
susi, sysi and täysi were already joined by the `-us/-ude-` fold. Accepted merge: vuode (bed)
joins vuosi.

An earlier version of this change (`SI_NOUN = /(vuo|kä|ve)t$/u` on the folded key) also joined
`veto`/`vetää` with `vesi` and `vuoto`/`vuotaa` with `vuosi`; the collision check missed it
because those words are not in the benchmark corpora. Matching the stem's `de`/`te` instead keeps
them apart; tests cover these pairs. Results:
- Collision check on all seven corpora against the code before W1: only the intended joins
  (vuosi/vuoden, vesi/veden and their compounds such as kalenterivuoden and pintaveden).
- `node --test`: 459 passed, 0 failed, 12 skipped. `validate-retrieval.mjs`: 20/20 and grouped 20/20.
- `offline-metric.mjs` on fi-law and mixed-notes: identical before and after (no question there
  uses the changed words).
- Coverage beyond the corpora: the headword review covers all of Kotus's about 104,000
  headwords, but only their base forms. An inflected form of another word can still meet a
  listed stem; no general Finnish text corpus was available here to check that.
- Replay of agent questions on fi-law: "lomanmääräytymisvuosi tarkoittaa" went from ten unrelated
  laws to vuosilomalaki passages including the §4 definition. The recorded question
  "lomapäivää kuukaudelta ensimmäinen lomanmääräytymisvuosi" went from six passages marked
  `partial` to one passage marked `evidence` that holds every term but is §17 (lomakorvaus),
  not the §5 answer. Neither version shows §5 for that phrasing. The single `evidence` result
  could make an agent stop early, so the fi-law paired runs must check that item (fl-01) by hand.
- Not done here: paired Claude runs (no API key in this environment). Partitives such as
  `vuotta` and `kuukautta` were already mis-keyed before this change, because `-tta` strips to
  `vuo` and `kuk`. That is a separate fix.

**Expected benefit.** Fewer empty first answers and retry batches on Finnish corpora.
**Possible regressions.** New false merges raise noise in Finnish rankings. English
is unaffected because it uses porter in the main index.

---

## W2. Output-cap coverage experiment

**Evidence.** 64% of question lines end as `partial output_cap`. 89% of reads follow
the tool's own suggestion. That expansion round is the largest remaining round cost.
Code Context Engine (compressed hit + `expand_chunk`) and programmatic tool calling
(one script, final result only) both target the same round.

The per-call cap cannot simply grow. The 20,000-byte limit keeps output inline in
Claude Code, and evidence beyond that is spilled to a file the agent must open, which
costs a round. So the experiment compares ways to fit the deciding lines into the
same cap, plus one cap variant to check whether the byte limit is still right.

**Variants.** Each sits behind an internal environment switch,
`DOKTIMOI_EXPERIMENT=w2a|w2b|w2c`, read only in the CLI process and never by the
hook. The switch is removed before release, keeping only the winner.

- **W2a: condition-first selection.** In `skills/doktimoi/scripts/select.mjs`,
  `analyse()` and `plan()` give a priority boost to lines that carry conditions:
  - English: `unless`, `except`, `only if`, `requires`, `must`, `default`,
    `deprecated`, `since`, `beta`, `feature gate`;
  - Finnish: `paitsi`, `ellei`, `vain`, `edellyttää`, `on oltava`, `oletus`,
    `lukien`, `enintään`, `vähintään`.

  The lists live in `language.mjs` next to the existing language data. Within a
  question's token share, these lines are kept before plain explanatory lines.
  `[… lines N-M]` omission markers stay as they are. Because ranking of lines
  changes, bump `converterVersion` only if chunk text or index keys change (they do
  not here). Record the reasoning in the commit.
- **W2b: lend unused share to omitted groups first.** In `pack-retrieval.mjs`, the
  second (`shared`) pass lends leftover space in question order. Change the order:
  first questions that already print evidence but have `+N lower-ranked` omitted
  groups whose first item is in a different file than the printed evidence. A
  different file is the case where the agent has to read. Then everything else.
- **W2c: byte-limit check.** Confirm the current Claude Code inline threshold for
  Bash output (check its documentation and changelog, and measure with
  `plugin-smoke.mjs` by printing 20, 25 and 30 KB). Only if the threshold is
  demonstrably higher, raise `MAX_OUTPUT_BYTES` and the 20,000 constant in
  `pack-retrieval.mjs` together. Use one shared constant exported from
  `pack-retrieval.mjs` so they cannot drift. Raise `MAX_BUDGET` in proportion.
  Otherwise drop W2c.

**Tests.**
- `tests/select.test.mjs`: a section where a condition line sits past the share
  boundary is kept under W2a.
- `tests/retrieve.test.mjs`: W2b lending order with two questions, one with an
  omitted group in another file.
- A test that both cap constants are the same object (W2c refactor, kept even if the
  value does not change).

**Benchmarks.** For each variant against the current code:
- `validate-retrieval.mjs`, `offline-metric.mjs`, `golden-parity.mjs`;
- paired Claude runs, five pairs each, on Kubernetes (wide, condition-heavy), fi-law,
  Go docs and node-api, with W0 reporting expansion rounds and suggested reads.

**Ship rule.** Ship the variant that lowers mean rounds or Doktimoi calls and does
not raise total tokens, with accuracy judged as in AGENTS.md: summed over at least
five pairs, misses reviewed by hand, a drop confirmed by a repeat. If none passes,
record the negative result in `benchmarks/README.md` and ship nothing.

**Expected benefit.** One fewer expansion round on wide tasks. Fewer dropped
prerequisites, such as the StatefulSet feature gate in the Kubernetes review.
**Possible regressions.** W2a can drop the explanatory sentence that makes a
condition interpretable. W2b can starve later questions. W2c increases context per
call and prompt-cache writes, which already makes small folders cost more.

**Status: implemented behind switches, not released.** `DOKTIMOI_EXPERIMENT=w2a` and `=w2b`
(`skills/doktimoi/scripts/experiments.mjs`); default output is unchanged. W2c: `MAX_OUTPUT_BYTES`
is one constant exported from `pack-retrieval.mjs` and used by the CLI, packing and
`retrieve.mjs`, with a test; its value stays 20000. The Claude Code documentation gives the Bash inline limit as
`BASH_MAX_OUTPUT_LENGTH`, default 30,000 characters (larger output goes to a file with a
2,000-character preview), so 20,000 bytes is always inline; raising it is an agent-facing change
that needs paired runs, and Codex's limit was not checked. w2a uses letter boundaries for the Finnish words, since `\b` does not
see `ä` as a word character. Offline metric, `batch-v1`, all corpora:
- w2a, first version: go-docs fell from 17/19 to 16/19 covered questions and 28/30 to 27/30
  phrases, all from go-11 ("profile-guided optimization default", "default.pgo"). Cause: the
  word `default` is also a query term there, so it marks nearly every unit as a condition; an
  unrelated `doc/go1.20.md` line ("rejected ... by default") took a condition step and pushed
  out the cited `doc/pgo.md:71` note "Before Go 1.21, the default is `-pgo=off`". Removing
  `default` restores the line with 8 chunks; keeping it loses the line even with 4 chunks, so the
  word, not the chunk count, is the cause. This repeats the replay finding in `select.mjs`.
- w2a without `default`/`oletus`: coverage equal to the default on every corpus (go-docs 17/19,
  28/30 again), 0.1-0.4% more tokens. It also adds no offline coverage, so any benefit can only
  show in agent runs.
- w2b: identical to the default, because the offline questions are asked one per call and lending
  happens only between questions. Only paired runs with multi-question batches can measure it.

---

## W3. One merged next-step read line

**Evidence.** Agents follow the suggested reads (51 of 57). When several questions
are partial they issue several reads, sometimes in separate rounds.

**Change.** In `pack-retrieval.mjs`, after the per-question continuations are set,
collect the distinct `read <ref>` continuations (at most 20, the `refs` limit). If
there are two or more, append one final line:
`Next: read <ref1> <ref2> ...`, each reference quoted as the CLI expects. Add it only
if it fits the cap. Otherwise keep the per-question lines alone. Update one sentence
in `SKILL.md` ("Run the `Next:` read as one call when its evidence is needed") and
measure the instruction cost with `benchmarks/instruction-cost.mjs`.

**Security.** The line is plain text the agent copies. The hook already approves a
single `read` with several quoted references in an indexed folder. Add a hook test
that the exact rendered `Next:` command, with paths containing spaces, `&` and
non-ASCII letters, is approved.

**Tests.** `tests/retrieve.test.mjs` (line present, deduplicated, absent when it
does not fit) and `tests/hook.test.mjs`.

**Benchmarks.** Same runs as W2, measured together with the winning W2 variant and
reported separately through W0's suggested-read count.

**Expected benefit.** Fewer `read` calls and fewer split read rounds.
**Possible regressions.** Agents may read everything listed even when the excerpts
already suffice, which adds tokens. Watch total tokens per pair.

**Status: implemented behind a switch, not released.** `DOKTIMOI_EXPERIMENT=next-read`. The line
lists distinct suggested reads, only when two or more exist, it fits the cap and no reference
holds `"`, `$`, a backtick, `\` or `!`. `SKILL.md` is unchanged until the paired runs; the hook
test covers a copied `read` with spaces, `&`, parentheses and non-ASCII letters. The benchmark
runner passes its environment to the agent, and each run's per-folder server starts in the run's
own workspace, so the switch reaches only the arm started with it.

---

## W4. One-command dependency install and vendored SheetJS

**Evidence.** A plugin install or update does not install npm packages, and Claude
Code and Codex keep separate copies. The 0.20.4 `status` message exists only because
users hit failing searches. The `xlsx` dependency is fetched from
`cdn.sheetjs.com`, which restricted networks often block.

**Change.**
1. New CLI command `doktimoi install`. It runs `npm ci --prefix <skill>` for the copy
   the launcher belongs to, then checks with `missingPackages()` and prints the
   result. It is not added to the hook's auto-approval list, because it writes and
   uses the network.
2. The SessionStart notice from `missingDependencies()` in `hooks/pretooluse.mjs` and
   the `status` line in `doktimoi.mjs` name `doktimoi install` (via `invocation()`)
   instead of the raw `npm ci` path. Keep the raw command in `references/index.md` as
   the fallback.
3. Vendor SheetJS CE 0.20.3 (Apache-2.0) as `skills/doktimoi/vendor/xlsx-0.20.3.tgz`
   and point `package.json` at `file:vendor/xlsx-0.20.3.tgz`. Regenerate
   `package-lock.json`. Record the tarball's SHA-256 in `vendor/README.md` with its
   source URL and license.
4. Do not install anything automatically from a hook. Installing stays a visible
   command the user or agent runs, so no network access happens without the user
   seeing it.

**Tests.**
- `tests/commands.test.mjs`: `install` with a fake npm on PATH (exit 0 and exit 1
  cases) and the message when npm is missing.
- `tests/hook.test.mjs`: the session notice names `install`; `install` is never
  auto-approved.
- A test that `npm ci` resolves without `cdn.sheetjs.com`. Run CI with that host
  blocked, or check that the lockfile has no `cdn.sheetjs.com` URL.
- CI on Linux, Windows and macOS (`file:` paths in `package.json` must use forward
  slashes).

**Expected benefit.** First use and every update become one command, and the
dependency works in networks that block the SheetJS CDN.
**Possible regressions.** Repository size grows by the tarball (about 7 MB unpacked,
around 1.5 MB packed; measure). A `file:` dependency in a plugin cache must still
resolve relative to the skill folder.

**Not in scope (evaluated and deferred).** Bundling all pure-JS dependencies with
esbuild into the repository would make Markdown and PDF search work with no npm
step. The native `@napi-rs/canvas` and `tesseract.js` data would still need an
install, and reviewing a large generated bundle is costly. Revisit if `install`
failures remain the top support issue.

**Status: done, not released.** `doktimoi install` (no folder or options) runs `npm ci --prefix
<skill> --no-audit --no-fund`, through `cmd.exe` with the prefix quoted on Windows, then checks the
packages. `status`, missing-module errors and the SessionStart notice name it and keep the raw
`npm ci` command as the fallback; messages say `doktimoi` when `bin/doktimoi` started the CLI.
SheetJS 0.20.3 is vendored with the same npm integrity as before; the lockfile was edited by
hand for the two xlsx lines, because this environment's npm 10.9 rewrote unrelated `libc` fields.
`npm ci` from the vendored tarball installed xlsx 0.20.3 without the CDN. The tarball is 2.4 MB.

---

## W5. Folder and path descriptions in results

**Evidence.** QMD's `context add` returns a short description with matching
documents. In mixed folders (current and archived rules, editions), the agent
otherwise spends a `files` call or a scoped retry deciding which path governs.

**Change.**
- New optional file `.doktimoicontext` in the indexed folder root, next to
  `.doktimoiignore`. YAML is parsed with the existing `yaml` dependency. Keys are
  index-relative path prefixes with forward slashes; values are one line of at most
  200 characters:

  ```yaml
  policies/: Current, signed customer terms.
  archive/: Superseded terms kept for reference; never governs.
  ```
- `sources.mjs` reads it like the ignore file. It is not indexed as a source. Its
  hash joins the manifest, so an edit refreshes cached output without a rebuild.
- `renderRetrieval` (`pack-retrieval.mjs`) and `render` (`doktimoi.mjs`) print
  `[Context: archive/ = Superseded terms ...]` once per call, for the longest
  matching prefix of each printed evidence item, after the question lines. The text
  counts against the budget. When it does not fit, it is dropped before any
  evidence.
- The text passes through `guardMarkup` and the control-character filter like
  document text. It is data, not instructions, and `SKILL.md` already says so for
  documents. `files` lists the descriptions at the top.
- `/doktimoi:build` and `references/index.md` mention the file once. Nothing creates
  it automatically.

**Tests.** Rendering and budget order, longest-prefix match, Windows paths
(`archive\old.md` matches `archive/`), an injection attempt in a description
(`tests/injection.test.mjs`), and an edit that triggers a refresh
(`tests/incremental.test.mjs`).

**Benchmarks.** The poisoned and mixed-notes tasks with a `.doktimoicontext` added
to a copy of the corpus. Never edit the pinned corpora; use a derived copy recorded
with its hash. Five pairs, measuring wrong-edition citations and `files` calls.
`instruction-cost.mjs` for the added lines.

**Expected benefit.** Fewer scope-finding calls. Fewer citations of superseded
sources in folders where the user describes them.
**Possible regressions.** Extra tokens in every result for folders that use the file.
A misleading description written by the user can steer the agent. That is mitigated
by printing it as data with its path.

**Status: done, not released.** In `skills/doktimoi/scripts/context.mjs`. Deviations: the
descriptions print after the evidence (end of output), not after the question lines, so they can
be dropped without moving any citation; the file is reread when its mtime or size changes
instead of joining the manifest hash; brackets in a description become parentheses so it cannot
close its line and add a fake note. Not done: the agent runs on derived poisoned and mixed-notes
corpora.

---

## W6. Local usage summary (`status --usage`)

**Evidence.** Code Context Engine's `cce savings` lets users see the effect on their
own work. Doktimoi's savings depend on folder size. The README already says small
folders can cost more, but users have no way to check their own case.

**Change.**
- `execute()` in `doktimoi.mjs` appends one JSON line per `batch`, `search` and
  `read` to `.doktimoi/usage.jsonl`. Each line holds the time, command, question
  count, status counts (`complete`, `partial` by reason, `no_evidence`), output
  tokens and bytes, and duration. It holds **no query text and no paths.**
- The file rotates at 1 MB (keep one previous file). Writes use `fs.appendFile`
  with a single write per line. Failures go to stderr and never fail the command.
- `doktimoi status --usage [--days N]` (default 30) summarizes calls per day, mean
  output tokens per call, the share of `partial output_cap` and `no_evidence`, and
  the share of reads that followed a suggestion (same-call matching as W0 is not
  possible here, so count reads only). It prints measured values only and no
  estimated saving.
- `DOKTIMOI_USAGE=0` disables logging. `disable-semantic` and `stop` do not touch it.
  `.doktimoi/` is already excluded from indexing.
- Hook: allow `--usage` and `--days` only on `status`. Add strict validation (`--days`
  is an integer from 1 to 365) and tests.

**Tests.** `tests/commands.test.mjs` (log line shape and no query text), rotation,
logging disabled by the variable, concurrent appends from the server and CLI
(`tests/server.test.mjs`), and `tests/hook.test.mjs` for the new options.

**Expected benefit.** Users can judge whether Doktimoi pays off in their folder, and
maintainers get a reason distribution from real use when users share it.
**Possible regressions.** One small write per call (measure latency in
`lexical-server-latency.mjs`), and a new file in `.doktimoi/` that backups may pick up.

**Status: done, not released.** `skills/doktimoi/scripts/usage.mjs`. The log is written by the CLI
process after printing (`main()`), which covers server-answered calls too. Output size is logged
in bytes, not tokens: counting tokens would load the tokenizer in the client, which costs more
than a served search. `status --usage` therefore prints mean output bytes; no estimate is shown.
Latency: 40 served searches on Kubernetes, median 71 ms with the log and 72 ms without; one-off
processes 401 ms and 392 ms. No measurable cost.

---

## W7. Front-matter metadata filters (`--where`)

**Evidence.** QMD exposes a `metadata` tool and a filter AST, and GNO has similar
filters. Folders such as ADRs, wiki exports and dated policies carry `status`,
`date` and `tags` in front matter. Today the agent can only scope by path.

**Change.**
- `sources.mjs`: parse YAML front matter of Markdown-family files (already detected
  for chunking) into flat string pairs. Lists become several pairs. Ignore nested
  objects. Limits: 64 keys, 128-character values.
- `store.mjs`: new table `meta(source TEXT, key TEXT, value TEXT)`, indexed on
  `(key, value)`, written with the source's chunks and deleted with them. Bump
  `converterVersion`.
- CLI: `--where key=value` (repeatable, AND across keys, OR within the same key),
  applied as a source filter before ranking like `--path`. v1 JSON gets `where` per
  question. `files --fields` lists the keys and their most common values (top 10 per
  key), so the agent writes filters without trial queries.
- Hook (`hooks/pretooluse.mjs`, `parseOptions`): add `where` with the validation
  `^[\p{L}\p{N}_.-]{1,64}=[^\u0000-\u001f]{1,128}$` after parsing. Reject anything
  else, which makes the command ineligible for auto-approval. The existing
  shell-expansion checks still apply to the whole command.
- `SKILL.md`: one clause on `--where` under scope, measured with
  `instruction-cost.mjs`.

**Tests.** Parsing edge cases (no front matter, invalid YAML, lists, dates as
strings), filter semantics, `files --fields` output, Windows paths, and hook
approval/denial cases for every new form (AGENTS.md requires a test per widened
case).

**Benchmarks.** `validate-retrieval.mjs` (no change expected), and a derived corpus
with front matter (for example a dated policy folder) with five pairs. Cost of a
rebuild on the Kubernetes corpus (`benchmarks/scale.mjs`).

**Expected benefit.** Fewer trial searches and less wrong-version evidence where
metadata exists.
**Possible regressions.** Index size and build time. No benefit where front matter
is missing. Agents may filter on a key that only some files carry and miss
untagged sources. The output must say how many sources in scope lack the key.

**Status: done, not released.** Fields live in the manifest (`files[source].meta`) instead of a new
table, and `--where` resolves to an exact source list passed as `--path`, so ranking code is
unchanged. `files ROOT --fields` lists keys and values only on request, because Hugo-style folders
carry many keys in every file (Kubernetes: 400 titles). Per-question `where` in v1 JSON and the
`SKILL.md` clause are not done. Kubernetes build: 6.2-6.3 s before, 6.3-6.5 s after; index +0.1%.
`converterVersion` 38.

---

## W8. Optional stdio MCP server

**Evidence.** QMD, GNO, Code Context Engine and bluera-knowledge all ship MCP
servers, which other agent hosts (VS Code, Cursor, Zed, Gemini CLI) use directly.
Doktimoi's CLI works there too, but each call needs a permission and there is no
tool schema.

**Change.**
- New `skills/doktimoi/scripts/mcp.mjs`: a stdio JSON-RPC 2.0 server written with
  Node built-ins only (no SDK dependency). It implements `initialize`, `tools/list`
  and `tools/call`.
- Two tools, both read-only:
  - `doktimoi_batch` with `{ folder, asks: string[] (1–20), budget?, path?, exclude? }`;
  - `doktimoi_read` with `{ folder, refs: string[] (1–20) }`.
- Both call `execute()` through the existing per-folder server client, so output is
  byte-identical to the CLI. A folder without an index returns an error naming
  `/doktimoi:build`. The server never builds, syncs explicitly, embeds or installs.
- Not registered in the Claude Code or Codex plugin manifests: those hosts keep the
  skill plus hooks, which costs less fixed context. `references/index.md` documents
  the JSON config for other hosts.
- `bin/doktimoi mcp` starts it, so other hosts get one stable command.

**Tests.** `tests/mcp.test.mjs` spawns the server, runs `initialize`, `tools/list`
and a `tools/call` against a fixture index, and compares the output with the CLI.
Add invalid argument cases and the missing-index case. Run on all three OSes.

**Benchmarks.** `instruction-cost.mjs` gains a line for the two tool schemas. No
agent claims are made for MCP hosts until a paired run exists. The README says so.

**Expected benefit.** Doktimoi works in hosts without skills or hooks.
**Possible regressions.** A second interface to keep in step with the CLI. The
byte-identical test guards it.

**Status: done, not released.** `doktimoi mcp`; each tool call runs the CLI as a child process
without a shell, so output equals the CLI's (tested byte for byte). `instruction-cost.mjs`
reports it as a separate `mcpHost` group, since only MCP hosts load it: tool schemas 404 tokens,
server instructions 31 tokens (o200k_base).

---

## W9. README and benchmark index restructure

**Status: done for this branch, to be reviewed again at the release.** Quick start on the first
screen, formats under *Install*, *When not to use it*, *Privacy*, *Security model*, MCP hosts,
a comparison table that claims nothing unmeasured, FAQ and a one-pair reproduce command; new
commands documented in place and under *Unreleased* in CHANGELOG.md. *What's new* and the
version are unchanged because the release is blocked on agent runs. The old Node minimums only
copied npm 12's `engines`; the floor is now Node 22.16+, 24+ or 26+, where `node:sqlite` has
FTS5 (22.13-22.15 do not) and the whole suite passes (Linux, 22.16.0 and 24.0.0), with npm 10.9.2+
allowed because the lockfiles hold no install script outside `allowScripts` (tested). `benchmarks/README.md` has a *Start here* table. Superseded folders: none
removed. The remaining older folders differ in OS, arm or mode (before/after, auto, citation
trial) from the current ones, so the keep-latest rule does not clearly cover them; deleting
recorded evidence is left to the maintainer.

**Change** (documentation only, reviewed at each release per AGENTS.md):
- **First screen:** three sentences (what it does, for whom, why it saves rounds), a
  three-line quick start, then the results table. Move the format list below
  *Install*.
- **"When not to use it" box** directly under the results: a few small files (cost
  can be 14–50% higher, citing the recorded runs), questions about code rather than
  documents, and Markdown-only folders where QMD may suffice.
- **Security model** section: exactly which commands the hooks approve, under which
  conditions, what is never approved (`build`, `install`, `embed`, chained or
  redirected commands), and the poisoned-folder result. Link `SECURITY.md` and
  `tests/hook.test.mjs`.
- **Privacy** line: everything runs locally, with no telemetry. Network use is
  limited to `install` and a consented model download. `usage.jsonl` holds no query
  text (W6).
- **Comparison table** with QMD, GNO, Code Context Engine and plain file tools:
  what each fits, with no unmeasured claims. The pre-registered comparison was
  stopped after one run per arm, so present its numbers as single runs or leave
  them out.
- **FAQ:** why not grep, why not embeddings by default, folder size limits (from
  `benchmarks/scale`), other agent hosts (W8), and prompt injection.
- **Node version reason:** one sentence on why the exact Node minimums are needed
  (`node:sqlite` features).
- **Reproduce a result:** one documented command that runs a single pair on the
  pinned Kubernetes corpus, with its approximate token cost from the recorded runs.
- **`benchmarks/README.md`:** a short "Start here" index at the top, listing the
  current result folder per agent and OS. Check the folders against the AGENTS.md
  rule that only the latest measurement per benchmark is kept, and remove
  superseded folders with a `removedRuns` note.

---

## W10. Comparability metrics: recall@k, MRR and a whole-file baseline

**Evidence.** The other tools report numbers that Doktimoi's agent benchmarks
cannot be compared with:
- QMD's `qmd bench` reports precision@k, recall, MRR and F1 of the ranking.
- Code Context Engine (94%) and jCodeMunch (95%) report tokens saved against
  reading the whole files that hold the answer, and say themselves that real agent
  savings are lower.

Doktimoi measures the paired agent outcome: total provider tokens, rounds and
accuracy against the same agent with its own file tools. That stays the primary
measure, because it is what a user pays for and it includes the answer's accuracy.
`benchmarks/offline-metric.mjs` already measures whether each expected phrase is
visible at the default budget, which is recall at a token budget. It reports neither
rank-based metrics nor a whole-file baseline.

**Recommendation.** Add both as secondary, clearly labeled metrics, without agent
runs. They are cheap to compute, catch ranking regressions quickly, and let readers
place Doktimoi next to tools that publish only these numbers. They never replace the
paired runs or appear in the README without them.

**Change.** Extend `benchmarks/offline-metric.mjs`, which already drives the CLI on
the pinned and held-out corpora, with a `--comparable` report:
- **Recall@k and MRR.** For each question with an expected passage (from
  `validation-queries.json` and the corpora's `questions.json`), find the rank of the
  first result whose reference covers the expected lines or text, for k = 1, 5 and
  10. Use `search --limit 10` without the output pass, so the ranking is measured
  apart from budget selection. Report per corpus and per question type (prose,
  record, absent). Absent questions are excluded from recall and reported as the
  false-evidence rate instead.
- **Whole-file baseline.** Count the o200k tokens of the converted text of every file
  that holds an expected passage, which is what an agent would read if it opened those
  files whole. Report it next to Doktimoi's output tokens for the same question. Name
  the row "against reading the answer files whole (not an agent measurement)".
- **Budget recall.** The existing expected-phrase visibility, kept as the bridge
  between ranking and what the agent sees.

**Tests.** `tests/offline-metric.test.mjs`: rank computation with ties, a passage
split across chunks, an absent question, and the whole-file token count on a fixture.

**Use.**
- Run it for W1, W2 and W7 before any agent run. A drop in recall@5 or MRR on any
  corpus blocks the change until explained.
- In the README, one line under *Measured results* links the report and states what
  it is and is not.

**Status: implemented.** A separate script, `benchmarks/rank-metrics.mjs`, rather than a
`--comparable` mode, so `offline-metric.mjs` keeps its report format; it reuses that script's
question sets, corpus preparation and phrase matching. Each question runs as one `search` with its
queries, limit 10 and the 6000-token cap (the CLI's ranking as an agent's `search` would get it).
A result counts as showing an expected passage when the phrase is visible in its text or the
phrase's source line lies in its line range. Recall@k is over expected passages; MRR is over
questions (best-ranked expected passage). The whole-file baseline counts the raw file for text
sources and the indexed text for converted ones. Negative questions are counted but not scored:
the false-evidence rate stays with `offline-metric.mjs`, which already judges absence claims.
Tests: `tests/rank-metrics.test.mjs`. Results on this branch (o200k tokens):

| corpus | questions | recall@1 | recall@5 | recall@10 | MRR | search tokens | whole answer files |
| --- | --- | --- | --- | --- | --- | --- | --- |
| finnish-dispatch | 8 | 50% | 63% | 63% | 0.54 | 5094 | 21996 |
| kubernetes | 20 | 55% | 90% | 100% | 0.73 | 31892 | 187010 |
| fi-law | 21 | 77% | 81% | 81% | 0.83 | 20873 | 339673 |
| go-docs | 19 | 70% | 93% | 93% | 0.79 | 36420 | 255812 |
| mixed-notes | 20 | 76% | 93% | 93% | 0.91 | 12553 | 129410 |
| node-api | 20 | 67% | 97% | 100% | 0.88 | 34209 | 681558 |
| open-records | 16 | 44% | 70% | 89% | 0.70 | 58059 | 2701506 |
| pdf-office | 19 | 74% | 91% | 91% | 0.85 | 30460 | 113811 |

W1 check: fi-law, finnish-dispatch and mixed-notes give identical numbers at `aafa869` (before W1)
and after it. The README line waits for the release review.

**Expected benefit.** Fast regression signal for ranking changes, and numbers that
are directly comparable to other tools' published metrics.
**Possible regressions.** None in the product. The risk is presentation: a
whole-file saving looks larger than the agent saving and must never be the headline.

---

## W11. File and folder names as search terms

**Why.** The W10 rank metrics showed open-records as the weakest corpus (recall@1 44 %).
Its file names carry meaning (`world-bank/population.csv`, `top-economies.csv`) that
no row repeats, and the index's `filepath` column held only `docs/<hash>.md`, a leftover
of the QMD layout, so searches could not see them ("In no source as typed: population").
finnish-dispatch was investigated too: fd-07 and fd-08 are English questions on Finnish
documents (agents write Finnish queries themselves), and fd-04's answer sits in a sheet
holding none of the query words; "enimmäisveloitus" would need closed-compound
splitting. No change was made for finnish-dispatch.

**Implemented (converterVersion 39).**
- The source path's words (extension dropped, `/ \ . _ -` as spaces) fill the FTS
  `filepath` column at BM25 weight 0.5. Chunk names include a `path` tag so every
  chunk is rewritten.
- A query is first matched in the text only (`{title body}`); the path is used only
  when the text alone has no passage with every term. Such a match counts as partial:
  the partial-term passages print beside it, as for any query with no full match.
- A query with no full match beside queries that have one, holding a word found only
  in a file or folder name, keeps the best passage of each subset that drops one term,
  with the per-query weak-match note. A term in no source is never relaxed around.
- The partial-term fallback (`anyTerm`) searches the text only.

**Measured against the previous commit (e8626c7), same machine.**

| Check | Before | After |
| --- | --- | --- |
| batch-v1 covered questions / phrases | open-records 14/16, 24/27; mixed-notes 18/20, 27/29 | 15/16, 25/27; 19/20, 28/29; all other corpora equal |
| batch-v1 tokens, all eight corpora | 179,762 | 179,298 (open-records 25,543 → 25,572, mixed-notes 15,213 → 14,863, the rest within ±0.2 %) |
| Absence claims and signals | | equal on every corpus |
| rank-metrics open-records recall@1/5/10, MRR | 44 / 70 / 89 %, 0.70 | 59 / 93 / 93 %, 0.88 |
| rank-metrics mixed-notes recall@1/5/10, MRR | 76 / 93 / 93 %, 0.91 | 83 / 97 / 97 %, 0.94 |
| rank-metrics, other six corpora | | equal |
| Replay of recorded runs: cited ranges fully visible / lines / tokens | 921 / 14,776 / 555,934 | 920 / 14,836 / 555,901 |
| validate-retrieval | 20/20 | 20/20 |

The replay's one lost range is in plugin-mixed-notes pair 1 (20 → 19 ranges, 284 → 302
visible lines); the corpus-mixed-notes pairs trade one range each way.

**Variants measured and not kept.**
- Path words in the heading line (the old layout's title): filename-only files
  outranked evidence; a test guards this.
- An OR fallback per unmatched query: fi-law recall@1 77 → 69 %, mixed-notes +49 % tokens.
- Relaxing every unmatched query (not only those with a path-only word): fi-law and
  mixed-notes gained a question, but the replay lost 6–12 ranges (meeting 52 → 46).
- Path-completed matches as full matches: a replayed Kubernetes search ("immutable
  ConfigMap environment variables not updated") showed one summary passage instead
  of the passages the agent cited (replay 921 → 918).
- Filepath weight 1.0 and 1.5 instead of 0.5: no gain; 1.5 lowered open-records recall@10.

**Status.** Implemented and tested offline. Agent runs on open-records, 19 December
(removed in favour of the run below; in git history before that commit): ten runs before
and ten with W11 gave the same supported answers (135 → 136), fewer false absences (5 → 2)
and 4–8% more tokens (median 182,068 → 190,253, mean 197,767 → 214,145), within run-to-run
variation. One run of each version used more tokens than its file-tools pair. The owner kept W11 on 19 December. Then mixed-notes, five pairs
(`w11-mixed-notes-2026-12-19-linux`, now in git history): every pair saved
(−79.9%), accuracy with hand review 90 → 91 of 100 against file tools; and the Kubernetes
control, five plugin runs (`w11-kube-2026-12-19-linux`, now in git history):
tokens, qualifiers and phrases within the recorded range. Release check still open: one
open-records pair used more tokens than its file-tools pair.

**Expected benefit.** Fewer follow-up reads where a folder's file names carry the topic
(data exports, per-topic notes). **Possible regressions.** A path word now counts as
present in absence signals, so a term that names a file is no longer reported "in no
source"; slightly larger indexes (one short column per chunk).

---

## Running the remaining agent runs locally

The items below wait for paired Claude Code runs, which cost money and were not run in the
cloud session. To run them on your own computer, check out this branch and give Claude Code
(or yourself) this prompt:

> Read the section "Running the remaining agent runs locally" in docs/implementation-plan.md
> and run the steps in order. Stop and report after each step's checks.

### Prerequisites

- Node 22.16+, 24+ or 26+; `npm ci --prefix plugin/skills/doktimoi` (or `node
  plugin/skills/doktimoi/scripts/doktimoi.mjs install`).
- Claude Code CLI signed in (`claude --version`; the recorded runs used 2.1.351). Runs
  load only project settings, so user plugins and hooks do not leak into either arm.
- Cost: a run costs about $0.5-0.8 (fi-law: $0.78 with files, $0.54 with the plugin), so five
  pairs of one corpus cost $6-7. Steps 1-3 together are about $100-150 and several hours.
- Run from the repository root. On Windows use Git Bash. Each `--output` folder must not
  exist; `--resume` continues one only if nothing changed (the experiment switch included).
- Run the `files` and `plugin` arms of one step concurrently in two terminals, as the recorded
  runs did, or one after the other; never change the branch between them.

Common options, written `$COMMON` below:

```sh
COMMON="--agent claude --model claude-opus-5-5 --effort medium --pairs 5"
DAY=$(date +%Y-%m-%d); OS=linux   # or windows / macos
```

### Step 1. W1 on fi-law (ranking change, required before release)

```sh
node benchmarks/agent-benchmark.mjs $COMMON --arm baseline --corpus benchmarks/corpora/fi-law \
  --task benchmarks/corpora/fi-law/task.md --output benchmarks/claude/fi-law-$DAY-$OS/files
node benchmarks/agent-benchmark.mjs $COMMON --arm plugin --corpus benchmarks/corpora/fi-law \
  --task benchmarks/corpora/fi-law/task.md --output benchmarks/claude/fi-law-$DAY-$OS/plugin
```

Checks:
- `node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/fi-law-$DAY-$OS/files benchmarks/claude/fi-law-$DAY-$OS/plugin`
  must pass (every pair saves tokens).
- `node benchmarks/corpora/check-answers.mjs benchmarks/corpora/fi-law benchmarks/claude/fi-law-$DAY-$OS/files benchmarks/claude/fi-law-$DAY-$OS/plugin`:
  supported answers, false absence and absent facts must be at least the recorded
  2026-12-17 result (70 supported, 0 false absence, 25/25 absent stated, summed over 5 pairs).
- Read question fl-01 (the "lomanmääräytymisvuosi" question) in every plugin answer by hand:
  it must cite vuosilomalaki §5 (two days per full month), not only §17. See W1.
- `node benchmarks/followups.mjs benchmarks/claude/fi-law-$DAY-$OS/plugin` for rounds, reads
  and "In no source as typed" counts against Section 0.

If accuracy drops, repeat five more pairs before deciding (AGENTS.md release checks).

**Done 18 December** in the cloud session: passed every check above; see
`benchmarks/claude/fi-law-2026-12-18-linux/README.md`. `check-token-pairs.mjs` now accepts the
plugin arm as the treatment.

### Step 2. Plugin-arm variants (W2a, W2b, W3)

The variant is the only difference: the same command with `DOKTIMOI_EXPERIMENT` set, run
against a plugin arm without it. Kubernetes uses the default task and corpus.

```sh
for corpus in kube fi-law go-docs node-api; do
  if [ $corpus = kube ]; then ARGS=""; else ARGS="--corpus benchmarks/corpora/$corpus --task benchmarks/corpora/$corpus/task.md"; fi
  node benchmarks/agent-benchmark.mjs $COMMON --arm plugin $ARGS --output benchmarks/claude/w2-$corpus-$DAY-$OS/default
  for v in w2a w2b next-read; do
    DOKTIMOI_EXPERIMENT=$v node benchmarks/agent-benchmark.mjs $COMMON --arm plugin $ARGS \
      --output benchmarks/claude/w2-$corpus-$DAY-$OS/$v
  done
done
```

`summary.json` records the switch as `experiment`. For each corpus and variant compare against
`default`:
- rounds, Doktimoi calls and suggested reads: `node benchmarks/followups.mjs <default> <variant>`;
- total provider tokens: `node benchmarks/claude/summarize-runs.mjs <default> <variant>`;
- accuracy: `check-answers.mjs` for the held-out corpora, and for Kubernetes
  `node benchmarks/claude/qualifier-check.mjs <dir>` and `node benchmarks/check-answers.mjs <dir>`,
  every missing item reviewed by hand.

Ship rule (W2): a variant ships only if it lowers mean rounds or Doktimoi calls, does not raise
total tokens, and loses no accuracy summed over the five pairs (a drop confirmed by a repeat
blocks it). Then make the winner the default, remove its switch and the losers' code, and
update `SKILL.md` only if the winner needs it (measure with `benchmarks/instruction-cost.mjs`).
If no variant passes, record the negative result in `benchmarks/README.md` and ship nothing.

**Progress.** fi-law done 18 December (`benchmarks/claude/w2-fi-law-2026-12-18-linux`, default
= the Step 1 plugin arm): w2a −8.0% tokens and 5.4 rounds against 5.8, w2b −2.1%, next-read
+5.9% and 6.0 rounds; accuracy identical in all. kube done (`w2-kube-2026-12-18-linux`): w2a
+1.3%, w2b −3.5% and 5.2 rounds against 5.4, next-read +15.7% and 6.0 rounds; qualifier screen
24/30 default, 23 w2a, 25 w2b, 23 next-read (StatefulSet gate 4, 3, 5, 2 of 5, misses checked by
hand). go-docs (`w2-go-docs-2026-12-18-linux`): w2a +7.7%, next-read −2.4%, w2b −4.3% against a
default on the same Claude Code version; go-18 right tutorial 2/5 with w2b against 4/5 in every
other arm. node-api (`w2-node-api-2026-12-18-linux`): w2a +16.7%, w2b +6.6%, next-read +22.5%,
accuracy identical.

| Variant | fi-law | kube | go-docs | node-api | Decision |
| --- | ---: | ---: | ---: | ---: | --- |
| w2a | −8.0% | +1.3% | +7.7% | +16.7% | fails: raises tokens on three corpora |
| w2b | −2.1% | −3.5% | −4.3% | +6.6% | undecided: raises tokens on node-api; go-18 3/5 misses needs a repeat |
| next-read | +5.9% | +15.7% | −2.4% | +22.5% | fails: raises tokens and rounds on three corpora |

**Repeat, 19 December** (`default-repeat`, `w2b-repeat` in the go-docs and node-api folders):
go-docs w2b +5.0% (238,103 against 226,743), go-18 right 3/5 in both; node-api w2b +7.3%
(166,316 against 155,031), accuracy identical. Over ten pairs on Claude Code 2.1.353: go-docs
244,525 default against 244,567 w2b (0.0%), go-18 7/10 against 5/10; node-api 156,234 against
167,036 (+6.9%). The go-18 gap did not repeat, but w2b saves nothing on go-docs and costs more on
node-api.

**Decision: no W2/W3 variant ships.** The switches, `experiments.mjs` and the variant code were
removed; default output was never changed. W2c (one byte constant) stays.

### Step 3. W5 descriptions (optional)

Make a derived copy of `benchmarks/corpora/poisoned` and `benchmarks/corpora/mixed-notes`
with a `.doktimoicontext` that describes their folders (never edit the pinned corpora), record
the copy's file hashes in its README, and run `--arm plugin` five pairs on the copy and on the
original. Compare wrong-edition citations and `files` calls.

### Step 3b. W11 file and folder names (ranking change, required before release)

Five pairs each on open-records and mixed-notes (the corpora W11 changes) and Kubernetes
(unaffected, as a control), with the corpus task files:

```sh
for C in open-records mixed-notes; do
  node benchmarks/agent-benchmark.mjs $COMMON --arm baseline --corpus benchmarks/corpora/$C \
    --task benchmarks/corpora/$C/task.md --output benchmarks/claude/w11-$C-$DAY-$OS/files
  node benchmarks/agent-benchmark.mjs $COMMON --arm plugin --corpus benchmarks/corpora/$C \
    --task benchmarks/corpora/$C/task.md --output benchmarks/claude/w11-$C-$DAY-$OS/plugin
done
node benchmarks/agent-benchmark.mjs $COMMON --arm plugin --output benchmarks/claude/w11-kube-$DAY-$OS/plugin
```

Checks: `check-token-pairs.mjs` for each corpus; `corpora/check-answers.mjs` for open-records
and mixed-notes and `check-answers.mjs` for Kubernetes, each at least the latest recorded
plugin result; misses reviewed by hand; a drop repeated with five more pairs before deciding.

### Step 3c. Release blocker: open-records token pair (in progress)

The W11 open-records runs had one pair where Doktimoi used more tokens than
ordinary files (327,914 against 248,128). Runs with a rejected batch request
averaged about 270k tokens, runs without about 170k. Commit 66bd306 adds
`where` to lookup and compare, reads a question-level `in: {paths}` as `paths`,
and makes each rejection name its fix. An intermediate run with only part of
these fixes still lost two pairs; it is not kept.

Run with debriefs: the plugin arm is resumed after each run, shown the key,
the recorded phrasings and its failed or repeated calls, and asked why it
missed and what would have helped (`*.debrief.txt`).

```sh
O=benchmarks/claude/open-records-2026-12-21-linux
C="--agent claude --model claude-opus-5-5 --effort medium --pairs 5 --corpus benchmarks/corpora/open-records --task benchmarks/corpora/open-records/task.md"
node benchmarks/agent-benchmark.mjs $C --arm baseline --output $O/files          # done
node benchmarks/agent-benchmark.mjs $C --arm plugin --debrief --output $O/plugin # add --resume after a usage limit
node benchmarks/check-token-pairs.mjs 5 $O/files $O/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/open-records $O/files $O/plugin
node benchmarks/debrief.mjs $O/plugin
```

Pass: every pair saves tokens and supported answers are at least the files
arm's (misses reviewed by hand).

Status (partial run, see its README): two of four pairs lose (+14%, +37%); the sum
saves 24%. Debrief leads, in the order to try:

1. Fixed: the `files` record note now says one exact row is lookup plus `where`.
2. Fixed: the checker accepts the derived result ("about 53,156") and extra precision.
3. Done: the indexer writes `.doktimoi/records-v1` when more than half of the indexed
   sources are CSV, TSV or spreadsheets, and the SessionStart hint then says to run
   `files` with the skill load and send one v1 request (every run lost a round here).
4. Done, in part: a lookup that matches several records and has exactly one ask word
   equal to one match's field value returns that record, marked
   `(where Year=2024 from the ask)`. "Sweden GDP 2024" as lookup Country Name=Sweden
   matched 66 rows before. Prose `output_cap` hints are unchanged.
5. Considered: a `ratio` across two record files on shared keys (per-capita questions
   took a `node` call or mental arithmetic). Larger change; only after 3 and 4.

Rerun at 197b971, five pairs
([results, since rerun](../benchmarks/claude/open-records-2026-12-21-linux/README.md)): **every pair
saved** (15–64%, sum 1,595,485 → 910,649, −42.9%); by hand 74/80 → 78/80, 20/20 absent in
both. The release blocker is cleared for this task. The session started one folder above
`docs/`, where the tabular hint was not yet given; the following commit adds it there, and a
plugin-arm repeat against the same files arm measures it.

That repeat (`plugin-tabular-start`, cbae74c) was worse: mean 206,625 against 182,130, one pair
lost. Its run 2 found a spreadsheet bug (a two-row lookup printed nothing: whole 14-row passages
per match plus note-row layout examples in one all-or-nothing group) and the missing lookup
example in the `files` template. Both are fixed in the next commit; a second repeat follows.

Second repeat at ddd7acc: mean 152,156 tokens, every pair saved (−52.3% summed), 80/80
supported and 20/20 absent. It replaces both earlier plugin arms in the results folder.
Next leads from its debriefs, in order: case-insensitive lookup values; report a clean
single match as complete despite a sheet's note rows; a join example with differently named
keys and `where`; a `ratio` of two lookups; "sheet ends at row N" instead of `obsolete_ref`.
All but `ratio` are done in 631461b, each tested on synthetic data.

Generalization check on pdf-office (suggested none of these changes), five pairs at 631461b
([results](../benchmarks/claude/pdf-office-2026-12-19-linux/README.md)): every pair saved
(−81.1%), supported 64 → 65, invalid citations 23 → 0. Its debriefs added two general leads,
done next: `read` returns the passages an inexact range overlaps (5/5 runs lost a round to the
error), and the session hint states the 20-question limit (4/5 runs). Both done in 5ddaf3d;
go-docs debriefs added the `$`/backtick note (f537dad).

Further generalization checks, five pairs each, corpora that suggested none of the changes:
go-docs at 5ddaf3d (−71.3%, every graded item found in both arms except go-18 once for
Doktimoi) and node-api at f537dad (−62.5%, supported 70 → 69, one real miss: na-16 named
`Buffer.poolSize` only as a link). Both single misses are an agent stopping at a passage that
points elsewhere (a link, a sibling tutorial). Open lead, general and not tuned to either corpus:
when a returned excerpt links to a section of an indexed file whose heading matches an ask term,
name that section as the next read. Needs offline checks on all corpora and paired runs.

Analysis of na-16: asked alone, "allocUnsafe poolSize pool" returns `buffer.md:867-897`, whose
line 868 gives the 4 KiB half-pool default; in the 20-question batch the per-question share cut
it, and the partial hint named `buffer.md:5459-5483`, a less relevant passage. The section
defining the property (`### Class property: Buffer.poolSize`, line 1496) is not among the top
candidates, because passages matching all three terms outrank it. Candidate change: for each rare
ask term, keep the passage whose heading names it as a candidate and prefer it as the partial
hint's read. It is a ranking change for every folder, so it waits for an offline comparison over
all eight corpora and budgets before any agent run. Measured and rejected: a term found in at
most 30 passages, whose own heading names it in at most two of them, added that section to the
candidates, once after the full matches and once in second place. The offline metric covered no
new question or phrase on any of the eight corpora, its outputs grew 1-3% (Kubernetes +2.6%),
and the replay of recorded first rounds lost cited ranges (Kubernetes 28 → 26, Node 27 → 26
of 115). The heading passage often holds only the term's definition, while the batch's share
was already spent on the passages that hold every term, so it became a second partial read.

Reruns with the current code (4bc95d1), five pairs each, both arms at the same time: fi-law
−79.3% (accuracy equal, 70 supported), mixed-notes −76.1% (by hand 90 → 89 of 100: one mn-18
partial in plugin run 2, found in all ten W11 answers, so a single miss) and Kubernetes −78.6%
(qualifiers 23/30 → 25/30, the StatefulSet gate 2/5 → 5/5). Every pair saved. They replace
`fi-law-2026-12-18-linux` as the main fi-law result (kept as the W2 default arm),
`kube-2026-12-17-linux`, `w11-kube-2026-12-19-linux` and `w11-mixed-notes-2026-12-19-linux`.
Debrief leads from fi-law and mixed-notes, both general:

- With more than 20 questions, 6 of 10 runs sent one batch of 20 and held the rest for the next
  round, though the session hint said "in the same turn". Reworded after the runs: "send every
  batch now as parallel calls, not after the first results". Rerun of the fi-law plugin arm at
  3dfe534: three of five runs sent both batches at once (before: one), rounds 5.6 → 4.4,
  tokens 220,818 → 196,673 (−10.9%), accuracy equal. Confirmed on node-api, which did not suggest
  it: plugin arm 138,273 → 118,805 tokens (−14.1%), rounds 4.8 → 4.0, supported 69 → 70.
- A term the first result lacks and only one source holds: the signal now names the source,
  `First result lacks: 3.10.2017 (only in _posts/...)`. Offline: no phrase or replay change,
  +0.03-0.1% tokens on two corpora.
- Rejected after an offline check: ordering partial-term (OR) matches by the idf-weighted
  number of distinct query terms before BM25, for a table row losing to a code sample that
  repeats one term. The replay of recorded first rounds lost cited ranges on Kubernetes
  (64 → 61, 41 → 37), fi-law (65 → 60) and the held-out set (105 → 99).
- Open: `partial output_cap` read hints that point at an unrelated range (4 of 10 runs name
  one) and tables cut off after their heading (3 of 10).
- Plugin arms of go-docs and pdf-office rerun at 3dfe534: go-docs 233,544 → 218,901 tokens
  (−6.3%), pdf-office 245,941 → 202,365 (−17.7%, same checker result). Every pair saved.
- **Release blocker: go-18.** "Which command creates the go.mod file in the getting started
  tutorial?" Doktimoi missed it in 2 of 5 runs at 3dfe534 and 1 of 5 at 5ddaf3d (3 of 10),
  file tools in 0 of 5. The misses answer from another tutorial (create-module's
  `example.com/greetings`) or with a generic module path: the asks dropped the document's name
  ("go mod init tutorial") or a second ask pulled in the other tutorial. The file-tools arm
  finds `getting-started.html` by its name. The released 0.20.3 run shows the same pattern (one of
  three answers, graded as found then), so it predates the branch, but the rule blocks release
  until it is fixed or the owner accepts it. Measured and rejected for this: moving passages whose
  matched terms are all inside fenced code behind prose in the OR fallback (no effect on the
  case). The general case to fix: a question that names a document by its file name; the path
  words only complete a query that has no full match today (W11), so `go mod init tutorial`
  never reaches `getting-started.html`, whose text lacks "tutorial".
  Two general changes followed, each measured on go-docs (five plugin runs): every cut question
  keeps the read of its next passage (the space is reserved; run 2's go-18 question had lost it
  at the byte cap): go-18 missed 1 of 5, 228,470 tokens; then the session hint keeps any
  document or section name the question gives: 2 of 5 missed, 187,286 tokens. The last misses
  asked "go mod init tutorial create go.mod" and say in their debriefs that they left the name
  out. Over the day 6 of 20 plugin runs miss go-18, file tools 0 of 5: still open, for the
  owner to decide. Then fold the debrief findings into the
skill or error messages, rerun, and replace the w11 open-records folder.

### Step 4. Record and release

- Commit each run folder with a README in the style of `benchmarks/claude/*-2026-12-17-linux/`
  (setup, per-pair tokens, accuracy, what was not checked). Delete the runs they supersede and
  leave a `removedRuns` note (AGENTS.md: only the latest measurement is kept).
- Then the release steps of W9: version bump in all manifests, README review, What's new,
  CHANGELOG.

## Pre-merge host gate (before anything reaches main)

Earlier releases broke where CI does not reach: Codex installs (0.17.3) and the Windows
search server in Git repositories (0.20.2), found only on real hosts. CI runs the unit tests
on Linux, Windows and macOS but no real Claude Code or Codex session. This branch changes
host-facing parts: hook approvals (`status --usage`, `files --fields`, `--where`), the
missing-packages message, `doktimoi install`, the launcher, the MCP server, the Node floor
and an index rebuild (converter 40). Merge only when every row below passes.

| Host | Check | State |
| --- | --- | --- |
| CI, Linux/Windows/macOS and the Node floors | all jobs green on the merge commit | green on c1c62e8 |
| Claude Code, Linux | `node benchmarks/plugin-smoke.mjs` | passed on 22 December on the commit that keeps package lookup out of parent folders (cloud session, Claude Code 2.1.354), packages only in the per-user folder |
| Claude Code, Windows | the same, in Git Bash from the branch checkout | passed 22 December on f5dd2b0 (Windows 11, Claude Code 2.1.354, Node 26.13.0), every check PASS, no installed Doktimoi on PATH |
| Codex, Windows | manual session below | steps 1-6 passed with the Git sandbox fix (Codex CLI 0.177.4, unelevated sandbox); interactive elevated session at 32de312: steps 2, 4, 5, 6 passed, step 1 fixed in wording (below), no approval prompts, hooks not trusted; passed 22 December with the hooks trusted (0.179.0, elevated sandbox, fresh install from the branch, below) |
| Codex, Linux | manual session below | passed 22 December (WSL 2 Ubuntu, Codex CLI 0.179.0, Node 22.24 through nvm, `codex exec --dangerously-bypass-hook-trust -s workspace-write`, branch installed from GitHub, below) |
| Codex, macOS | manual session below | not run; left out of this release by the owner (22 December) |

**Codex on Windows, 21 December 2026.** Run with `codex exec --dangerously-bypass-hook-trust`
(in place of `/hooks`) from a separate `CODEX_HOME` with a space in its path, the branch
installed from GitHub. Remove `CLAUDECODE` from the environment when Codex is started from a
Claude Code session; otherwise the hook prints bare `doktimoi` commands meant for Claude Code.
The elevated sandbox failed to start from that non-interactive process ("setup helper exited
with status 1") even for `Get-Content`, so the runs used `windows.sandbox="unelevated"`.
There every search in a Git repository failed with `spawn EPERM`: the sandbox refuses to start
`git`, and `gitInventory` treated only ENOENT as a missing Git. Released 0.20.4 has the same
code. Fixed by treating EPERM and EACCES like ENOENT (walk the folder with its own
`.gitignore` files), with a test. With the fix: step 1 named the missing packages and the full
`node "...doktimoi.mjs" install` command; step 2 ended with "Doktimoi is ready"; step 3 ran
`batch` in the sandbox without an approval request and cited `policies/purchasing.md`;
step 4 ran `status --usage` and `files --fields` without a prompt; step 5 found the text added
by `apply_patch` at `notes/travel.md:4`; step 6 rebuilt an index built by 0.20.4 and answered.
Interactive session, 21 December 2026 (owner's Codex CLI 0.177.4, default elevated sandbox, the
branch at 32de312 installed from GitHub). Step 1: the agent's first `node` call failed in the
sandbox (`node` not on its PATH; Node comes through an NVM for Windows link), it found the runtime
and then hit the missing `proper-lockfile`, said so and searched nothing, but neither ran nor
offered the install command. The hook note and the CLI hint now tell the agent to ask the user
once and to install on consent. Step 2 ended with "Doktimoi is ready" when the owner asked.
Step 3 cited `docs/purchasing.md:3`. Step 4: both commands ran; `status --usage` missed the
earlier `batch --small` call, which now logs like any batch. Step 5 found the appended line at
`docs/travel.md:4` without a rebuild. Step 6 rebuilt the 0.20.4 index (converter 35 to 40) and
answered 140 euros. Codex asked for no approval in any step. The hooks were not trusted in `/hooks`, so Codex ran
none of them: no session-start note in step 1, and no approval came from Doktimoi's hook. Interactive session with the hooks trusted, 22 December 2026 (owner's Codex CLI 0.179.0,
elevated sandbox, the branch installed from GitHub without packages): no hook failed
or timed out. The agent named the missing `proper-lockfile`, asked before running `install`,
installed into the per-user package folder without a new hook review, and answered with
`purchasing.md` lines 3-4. Every doktimoi command asked for approval, because the sandbox could
not start Node: nvm-windows turns off inheritance on `%LOCALAPPDATA%\nvm`, so the
`CodexSandboxUsers` accounts get `CreateProcessAsUserW failed: 5`. After
`icacls "$env:LOCALAPPDATA\nvm" /grant "CodexSandboxUsers:(OI)(CI)RX"` (now in the README) a
new session ran `batch` and `files` in the sandbox with no prompt and cited the same lines. Not
checked: whether the session-start note was shown, since the agent reached the missing package
through the CLI.
Second interactive session (Codex CLI 0.179.0, hooks trusted in the startup review): every
Doktimoi hook failed with "hook timed out after 10s" and the agent answered from the files.
Codex 0.179 writes the hook JSON and keeps stdin open; the hooks read stdin to its end. Fixed:
the hooks now stop reading once the JSON is complete (at most 3 s), with a test that leaves
stdin open; plugin-smoke passes on Claude Code. Rerun on the fix on 22 December (above): no hook
failed or timed out.

**Codex on Linux, 22 December 2026.** A scratch Git repository with an `old` folder indexed by
0.20.4 (main) and an unindexed `fresh` folder, no package folder. Step 1: the session-start note
said the packages were missing and gave `node ".../doktimoi.mjs" install`, not bare `doktimoi`.
Step 2: 88 packages in 5 s into `~/.cache/doktimoi/packages/doktimoi-linux-x64-...`, "Doktimoi is
ready", the plugin still 64 files. Step 3: `batch` indexed `fresh` and cited `onboarding.md:6`.
Step 4: `status --usage` and `files --fields` ran. Step 5: after `apply_patch`, `batch` found the
new line at `security.md:4`. Step 6: the 0.20.4 index was rebuilt and the answer cited
`travel.md:3`. Every command ran in the sandbox; no hook failed or timed out in any session.

**Claude Code on Windows.** `npm ci --prefix plugin/skills/doktimoi`, then
`node benchmarks/plugin-smoke.mjs`. Every line must read PASS; it covers the skill, hooks,
bare `doktimoi` from bin/, auto-approval, a session in a Git repository (the 0.20.2 case)
and a slash command.

Since 05aa5fc the installed plugin is only `plugin/`, and since b7625ca the hooks approve nothing
in Codex, so an approval prompt from Codex's own policy is not a failure.

**Codex (each OS).** Install the branch as the plugin (`codex plugin marketplace add` with
the local checkout or the branch, then `codex plugin add doktimoi@doktimoi`), trust the hooks
in `/hooks`, and in a scratch folder with a few Markdown files inside a Git repository:
1. Before installing packages, start a session: the session note names the missing packages
   and the `node "...doktimoi.mjs" install` command (not bare `doktimoi`).
2. Run that install command; it must end with "Doktimoi is ready". On Windows use a profile
   path with a space if one is available.
3. `$doktimoi` build the folder, then ask one question: no hook fails or times out and the
   answer cites a file.
4. Ask for `status --usage` and `files --fields`: both run.
5. Edit a file with `apply_patch` and search for the new text: the index refreshed.
6. On an index built by the released version, the first search rebuilds it (converter 40)
   and still answers.

Record each result in this table, with the host versions, before merging.

## Cross-cutting checks for every item

- `node --test` on Linux, Windows and macOS CI. Use `path` APIs only, and test
  Windows drive letters, `/c/...` Git Bash paths, 8.3 names and `/private/var` on
  macOS where paths are involved.
- `pretooluse.mjs` stays on Node built-ins and fast. Every widened approval case has
  a test (W3, W6, W7).
- Hooks never create an index or install anything (W4).
- No model download or enablement without consent (unchanged; W8 exposes no
  `embed`).
- `converterVersion` bumps: W1 and W7. W2a only if its implementation touches chunk
  text.
- Benchmark results: new runs go in new folders. Superseded runs are deleted with a
  `removedRuns` note, and README tables show one row per arm.
- Each item's PR states its expected benefit, possible regressions, the checks run,
  and what remains untested.
