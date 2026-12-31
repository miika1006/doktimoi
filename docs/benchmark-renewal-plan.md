# Plan: every benchmark on the newest version, and a new competitor comparison

**Status: waiting.** Written on 31 December 2026. Nothing here has been run, and nothing here belongs to the
release in preparation. Start after that release is out.

**Goal.** Every agent result in the repository was made with one released version of Doktimoi, and every
known alternative was measured again against that version.

**Why.** The recorded runs come from more than ten versions (0.14.1 to the development branch), two models
of Claude and four of Codex. The comparison with other search tools is from 0.17.1 with one run per tool, and
from 0.14.7. Neither says how the current version compares.

## What counts as the newest version

- All runs use one release tag, the **target**. Write its commit into this file before the first run.
- A run stays valid for a later release while the files that agents meet are the same: `SKILL.md`, `scripts/`,
  `hooks/` and `bin/`. Compare the script hashes in the run's `implementation.json` and the files in Git. A version number alone expires nothing.
- If a release changes those files while the series is under way, finish the series on the target. Do not mix versions within one task.
- One Claude Code version, one Codex version, one model per agent and one effort for the whole series. Turn off automatic updates of both for its duration.
  If a model is withdrawn halfway, run the unfinished tasks again from the start with both arms.

## Size

| Part | What | Runs | Who | Needs |
| --- | --- | ---: | --- | --- |
| [A1](#a-competitors) | Competitors, one run per tool and folder | 52 | Claude Code session | tools installed again |
| [A2](#a-competitors) | Competitors that came close, up to five runs | 0 to 208 | Claude Code session | A1 |
| [B](#b-claude-code-on-linux) | Claude Code on Linux | 150 | Claude Code session | – |
| [C](#c-claude-code-on-windows) | Claude Code on Windows | 110 | Claude Code session | – |
| [D](#d-codex) | Codex on Linux and Windows | 110 | owner, in a Codex session | – |
| [E](#e-runs-that-need-a-decision) | Search by meaning | 25 | Claude Code session | consent to a model download |
| [E](#e-runs-that-need-a-decision) | macOS, both agents | 80 | owner | a Mac |
| [F](#f-checks-without-an-agent) | Checks without an agent | – | any | – |

Without the parts that need a decision, that is 422 runs, and at most 630 with all of A2. A repeat after an accuracy question adds
10 runs per task. In the Linux runs of 30 and 31 December an agent worked 21 to 130 seconds on one answer (mean of an arm), and building the index took up to 109 seconds (PDF and Office).

## Rules for every run

The rules of [`AGENTS.md`](../AGENTS.md) and the [run guide](../benchmarks/run-guide.md) apply. In particular:

1. A clean context: no installed Doktimoi, no other skills, plugins or MCP servers, no personal instructions, memory or hooks. Run the
   preflight of the run guide on each operating system first.
2. Five pairs per task, both arms new and alternating. The file-tool arm is never taken from an earlier series.
3. `--debrief` for Doktimoi on every corpus with a `questions.json`. Kubernetes, receipts, the held-out review and the meeting question have none.
4. A failed run stays in the analysis. Only a failure before the first model call (login, usage limit, network) is repeated.
5. Tokens are judged by `check-token-pairs.mjs`: total and median over the five pairs. Accuracy is judged on the sum of the five pairs, with
   every answer that the checker does not confirm read by hand, without seeing the arm.
6. An item missed more often than with file tools gets five more pairs. po-24 follows [its own rule](../benchmarks/corpora/pdf-office/README.md).
7. Raw runs stay outside the checkout. Before a run enters the repository, remove user names, home folders and encoded blobs from it, and search the result for them.
8. Runs made at the same time are fine for tokens and accuracy. Their times are then not reported.

## Preparation

Make these changes in one go before the first run. A change of `agent-benchmark.mjs` in the middle of a series makes its two arms incomparable for the token check.

1. **`benchmarks/preregistration.md`.** Its locked sections describe 0.17.1, eight arms and Windows. Replace it with a new registration for part A that
   states the tools, folders, run counts and the rule for A2 below. Commit it before the first run. The old one stays in Git history.
2. **`benchmarks/competitors/make-configs.mjs`.** New pins, the seven tools that have no adapter there, and Recoll called directly on Linux
   (`recoll-wsl.mjs` exists only for Windows). Take the starting point of the November adapters from
   [`competitors-2026-11-16/make-configs.mjs`](../benchmarks/claude/competitors-2026-11-16/make-configs.mjs).
3. **`benchmarks/prereg-run.mjs`.** It knows eight arms and six corpora. Add the new arms, the Kubernetes review and which tool reads which folder.
   Add the new tool names to the word list of `prereg-blind.mjs`.
4. **`benchmarks/run-guide.md`.** Steps R1 to R10 describe 0.15.15 to 0.17.0 and a removed plan folder. Rewrite the guide to the steps of this plan and drop R1, R1b, R3 and R7 to R9.
5. Run `node --test` and `make-configs.mjs --check`.

## A. Competitors

Claude Code on Linux. Recoll runs there without a wrapper, no antivirus scan disturbs the runs, and part B gives results from the same machine.

### Tools

State on 31 December 2026. **Pin the newest release, or the newest commit where there is none, on the day the series starts**, and write each pin into the registration.

| Tool | Last measured | Reads PDF and Office | Before the first run |
| --- | --- | --- | --- |
| [ripgrep-all](https://github.com/phiresky/ripgrep-all) | 0.17.1 series | PDF and Word, not Excel | no newer commit than the old pin `fce1a28`; needs `rg`, pandoc and poppler |
| [rgx](https://github.com/danalec/rgx) | 0.17.1 series | yes | under active development, now `rgx-v0.10.0`; read its manual again for our skill |
| [Recoll](https://framagit.org/medoc92/recoll) | 0.17.1 series | yes | check for a version after 1.43.14 |
| [QMD](https://github.com/tobi/qmd), `qmd search` | 0.17.1 series, 0.14.7 | no | now 2.9.0; no model file may appear after a search |
| [bm25-search](https://github.com/ozekimasaki/bm25-search) | 0.17.1 series | no | unchanged since the old pin `f810eab` |
| [bm25s](https://github.com/oaustegard/claude-skills) skill `bm25` | 0.17.1 series | no | repository changes daily; check that `bm25/` still exists |
| [Meme](https://github.com/qntx/meme), keyword search | 0.14.7 | no | Rust version of QMD; build from source |
| [QMD Search](https://github.com/glebis/claude-skills) skill | 0.14.7, one run of three | no | a wrapper of QMD |
| [library-docs](https://github.com/um1b/library-docs) | 0.14.7 | no | no change since January 2026 |
| [GBrain](https://github.com/garrytan/gbrain), keyword search | 0.14.7 | no | import without embeddings; three Kubernetes pages failed to import in November |
| [doc-search](https://github.com/r04943083/doc-search-skill) | 0.14.7 | yes | works through an MCP server by default; the runs use its command line |
| [fidx](https://github.com/williamliu-ai/fidx), `--mode lexical` | never | check in the pilot | its licence adds an attribution addendum; read it before publishing results |
| [GNO](https://github.com/gmickel/gno), `gno search` | never | yes | embedding starts by itself in the background; switch it off, or leave the tool to part E |

[Code Context Engine](https://github.com/elara-labs/code-context-engine) is the fourteenth. It parses source code, always searches by meaning and works through MCP, so it cannot run in this
part. It moves to part E. If it is left out there too, the README keeps saying that it was not measured and why.

Look once for new alternatives before the registration is committed: a local tool that searches documents, works from a command line and needs no account. Add at most three. After the commit the list is closed.

Every tool uses its own skill and recommended settings. A tool without a skill gets one from its manual, as the three in
[`skills/`](../benchmarks/competitors/skills) did. Part A allows no model downloads, MCP servers or accounts.

### Folders

| Folder | Files | Why | Tools |
| --- | --- | --- | --- |
| Kubernetes review | 409 Markdown | the task of November, a long review | all 13 |
| fi-law | 72 Finnish statutes | Finnish inflection, long documents | all 13 |
| mixed-notes | 358 short notes | two languages, many small files | all 13 |
| pdf-office | 12 PDF, 2 Word, 2 Excel | formats | the 5 that read them: rga, rgx, Recoll, doc-search, GNO |

The Doktimoi arm is `--arm doktimoi`: its prompt names the skill, as the prompt of a competitor names its own. The `plugin` arm of part B does not, so the two are never put in one row.

### A1: one run each

52 runs: 13 tools on three folders, 5 on the fourth, and file tools and Doktimoi on all four. Go folder by folder, with file tools and Doktimoi on the same day as the tools.

Try each adapter first on the four small files of [`poisoned`](../benchmarks/corpora/poisoned/README.md). That run counts for nothing and only shows that the index holds every file, the search answers and the audit passes.
An adapter that fails twice because of our setup is corrected. A tool that cannot finish by itself is recorded as failed.

### A2: more runs only where it is close

A tool goes on to five runs on a folder when, in A1 on that folder, either is true:

- it used at most **1.5 times** Doktimoi's tokens, or
- it got **more answers right** than Doktimoi, after reading the unconfirmed ones by hand.

The limit is that wide because a single run says little: in the current Kubernetes series one plugin run used 1.4 times the mean of its own arm. File tools and Doktimoi also go to five runs on
that folder. Every other tool stops at its one run. If all go on, A2 is 208 runs. In December's single runs 2 of 13 results of other tools were within the token limit
(rga and bm25s on the notes).

### What may be said afterwards

- After A1: a table with one run per tool, marked as such, and no ranking between tools that are close.
- After A2: "fewer tokens than X on folder Y" when both total and median over five runs are lower, and "at least as accurate" when Doktimoi has no fewer right answers in total. Name every folder and question where a tool did better.
- Always: keyword search only, one agent, one model, one operating system. Tools that also search by meaning were measured without it.

## B. Claude Code on Linux

Arms `baseline` and `plugin` (`batched` and `batch-plugin` only if the replaced run used them), five pairs each.

| Task | Runs | Replaces |
| --- | ---: | --- |
| Kubernetes review | 10 | `kube-2026-12-30-linux` |
| fi-law | 10 | `fi-law-2026-12-31-linux` |
| pdf-office | 10 | `pdf-office-2026-12-31-linux` |
| receipts | 10 | `receipts-2026-12-30-linux` |
| open-records | 10 | `open-records-2026-12-30-linux` |
| go-docs | 10 | `go-docs-2026-12-30-linux` with its repeat |
| node-api | 10 | `node-api-2026-12-30-linux` with its repeat |
| mixed-notes | 10 | `mixed-notes-2026-12-30-linux` |
| poisoned | 10 | `poisoned-2026-12-17-linux` |
| business-office, course-fi, ely-pdf, word-fi | 40 | `four-folders-2026-12-31-linux` and `four-folders-2026-12-28-windows` |
| sqlalchemy, rust-reference | 20 | the Linux trials on these folders (see [Old folders](#old-folders)) |

Look at go-04 separately, the known gap of the release.

## C. Claude Code on Windows

Arms `baseline` and `plugin`, five pairs each: 11 tasks, 110 runs. This also closes the open comparison with the Office corrections in [todo](todo.md#benchmarks).

| Task | Replaces |
| --- | --- |
| Kubernetes review | `kube-2026-12-09`, `kube-plugin-2026-12-09`, `kube-2026-12-16`, `kube-2026-12-21` |
| receipts | `receipts-2026-12-09`, `receipts-plugin-2026-12-09` |
| Held-out review | `heldout-2026-12-09`, `heldout-plugin-2026-12-09` |
| Meeting question | `meeting-2026-12-09`, `meeting-plugin-2026-12-09` |
| mixed-notes | `corpus-mixed-notes-2026-12-09`, `mixed-notes-2026-12-21` |
| node-api | `corpus-node-api-2026-12-09`, `node-api-2026-12-21` |
| go-docs | `corpus-go-docs-2026-12-09` |
| fi-law | `corpus-fi-law-2026-12-09`, `corpus-fi-law-doktimoi-2026-12-10` |
| pdf-office | `corpus-pdf-office-2026-12-09` |
| open-records | `corpus-open-records-2026-12-10` |
| poisoned | `poisoned-2026-12-09` |

All names end in `-windows`. The old tables also have a Doktimoi arm whose prompt names the skill. It is not run again here: users have the plugin, and part A measures the named skill.

## D. Codex

Arms `baseline` and `doktimoi`, five pairs each, in an isolated profile as step R4 of the run guide describes. The owner starts these. The Claude Code session writes the prompt and checks the results from the raw runs.

| System | Tasks | Runs | Replaces |
| --- | --- | ---: | --- |
| Linux | Kubernetes, receipts, pdf-office, fi-law, go-docs, open-records, node-api, mixed-notes | 80 | the release series, if it was archived, and `evidence-coverage-2026-12-29-linux` |
| Windows | Kubernetes | 10 | `kube-2026-12-16-windows` |
| Windows | small-index: policies, and the bilingual guide with a build log | 20 | `small-index-2026-12-16-windows` |

- The six synthetic folders of `evidence-coverage` are not in the repository, so that series cannot be repeated. The public folders take its place.
- Use the default model of that day. The old Windows runs with Astra and Sol are not repeated for each model.
- Look at fl-09 and po-05 separately.
- Codex competitors: only QMD was ever measured (`skill-comparison-2026-11-15`). Run a tool with Codex only if it passes A2 with fewer tokens or more right answers than Doktimoi.

## E. Runs that need a decision

- **Search by meaning (25 runs, Windows).** Kubernetes with `--retrieval lexical`, `auto` and `hybrid`, mixed-notes with `lexical` and `auto`, five runs each with `--arm doktimoi`.
  Replaces `kube-auto-2026-12-08`, `hybrid-0157-2026-11-30` and `corpus-mixed-notes-auto-2026-12-08`. `retrieval-0157-2026-11-30` needs the same model but no agent. The model is downloaded only with consent.
- **Competitors with their models.** QMD, Meme, GNO, fidx and Code Context Engine search by meaning at their best. A fair comparison runs them against Doktimoi's `hybrid`. Each downloads a model of its own. Not counted in the table above; decide after A2.
- **macOS (80 runs).** Claude Code on the Kubernetes review, receipts, the held-out review and the meeting question, and Codex on the Kubernetes review, the held-out review, the Finnish archive decision and receipts. Replaces the
  twelve `*-2026-12-07-macos` folders and `codex/mac-2026-11-22`. Without a Mac the old runs are deleted and the README says that agents were not measured on macOS with the current version.

## F. Checks without an agent

Run them on the target before any agent run. A failure here stops the series.

| Check | Where | Replaces |
| --- | --- | --- |
| `node --test`, also with `DOKTIMOI_TEST_OCR=1` | Linux, Windows | `claude/tests-0170-windows.log` |
| `validate-retrieval.mjs`, `offline-metric.mjs`, `rank-metrics.mjs`, `grouped-retrieval.mjs` | one system | figures in [`offline`](../benchmarks/offline/README.md) that name 0.15.7 |
| `plugin-smoke.mjs` (starts a real Claude Code session) | Linux, Windows | – |
| `scale.mjs --sizes 1000,10000,100000` | Linux | `scale/2026-12-09-linux.json`, made before the index held data for added passages |
| Reading of pictures and scans | Linux | `ocr/2026-12-24`, only if the reader or its models changed since |

## Old folders

Parts B to E replace the folders named there. The rest belong to changes that were tried and dropped. Their code is gone, so they cannot be run on the newest version.

| Folder | Conclusion stands in |
| --- | --- |
| `meaning-search`, `two-batches`, `session-coverage`, `session-room`, `section-notes`, `continued`, `simple-core`, `rust-reference` (all of 23 to 25 December, Linux) | [search experiments](search-experiments.md) |
| `corpus-mixed-notes-autodefault-2026-12-08-windows` | [benchmark overview](../benchmarks/README.md#semantic-fallback) |
| `pilot-subagent-2026-12-09-windows` | [benchmark overview](../benchmarks/README.md#sub-agent-pilot-r7) |
| `codex/windows-v1-2026-12-15` | its own README |
| `prereg-2026-12-10-windows`, `competitors-2026-11-16`, `codex/skill-comparison-2026-11-15` | replaced by part A |

**Proposal:** check that each conclusion and its figures stand in `search-experiments.md`, change the links to the last commit that holds the folder, and delete the folders. The same goes for the tables of
the `SKILL.md` ablation (R3) and the output variants W2 and W3. Then every run left in the repository is from the newest version. The ablation is made again when `SKILL.md` next changes, not here.

Before deleting, note what still reads these folders:

- The [free test bench](../benchmarks/replay/README.md) reads every recording under `benchmarks/claude` by default. Delete the old ones only when the new runs on SQLAlchemy and Rust are in place, and run its `law` check after that.
- `tests/four-folders.test.mjs` tests the script in `four-folders-2026-12-31-linux`. It goes with the folder.
- `continued` points to runs in `session-room`, `session-coverage` and `rust-reference`. Delete them together.
- `search-experiments.md` gives commands of the free test bench that name `simple-core` and `rust-reference`. Change them to the new runs, whose figures will differ, or say which commit they need.
- `replay/leftovers-variants.mjs`, `offline/README.md` and `offline/questions/finnish-dispatch.json` name old folders.

## Order

1. Release. Write the target commit here. Get the decisions listed below.
2. Part F, then the preparation. Commit the registration.
3. Part A1 and part B on the same four folders, then the rest of B.
4. Part A2.
5. Part C. Part D can run beside any of these, from its own checkout.
6. Part E, as decided.
7. Documents and deletions.

After each task: check, read the open answers by hand, archive, replace the old folder in the same commit with a `removedRuns` note, push. An interrupted series then leaves finished tasks behind and the rest in their old state.

**A loss does not stop the series.** This is a measurement, not a release check. But a repeated accuracy loss, or more tokens than file tools on any task, goes into [todo](todo.md) as something that blocks the next release.

## Documents to change at the end

- [`README.md`](../README.md): Measured results, Other search tools, When not to use it, Comparison and FAQ.
- [`benchmarks/README.md`](../benchmarks/README.md): one section per agent and system with one table each. Remove the sections on 0.15 to 0.17 and the development branch.
- [`benchmarks/competitors/README.md`](../benchmarks/competitors/README.md), [`benchmarks/run-guide.md`](../benchmarks/run-guide.md), `benchmarks/scale/README.md` and `benchmarks/offline/README.md`.
- [`todo.md`](todo.md): the comparisons still needed, and the gaps that the runs confirm or clear.
- Uninstall the competitors and remove their clones, indexes and caches.
- Delete this file. What remains useful belongs in the pages above.

## Done when

- Every `summary.json` under `benchmarks/claude` and `benchmarks/codex` was made with the target, or its folder is deleted.
- No table in a README names an earlier version of Doktimoi as a current result.
- All 14 tools have a result, or a sentence that says why not.
- `node --test` passes, no link is broken and no local path or user name is in the new runs.

## Decisions for the owner

| Question | Proposal |
| --- | --- |
| May the folders of dropped trials be deleted? | yes, with links to Git history |
| May an embedding model be downloaded for part E? | decide after A2 |
| Is a Mac available? | if not, delete the macOS runs |
| Is price judged beside tokens? | report it in every table, judge by tokens as now |
| Are competitors measured with Codex too? | only those that beat Doktimoi in A2 |
