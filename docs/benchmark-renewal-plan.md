# Plan: every benchmark on the newest version, and a small competitor comparison

**Status: waiting.** Written on 31 December 2026. Nothing here has been run, and nothing here belongs to the
release in preparation. Start after that release is out.

**Goal.** Every agent result in the repository was made with one released version of Doktimoi. A few runs show
whether the closest other search tools still use clearly more tokens than it does.

**Why.** The recorded runs come from more than ten versions (0.14.1 to the development branch), two models
of Claude and four of Codex. The comparison with other search tools is from 0.17.1 with one run per tool, and
from 0.14.7. Neither says how the current version compares.

**Decided by the owner on 31 December 2026:**

- The folders of dropped trials may be deleted, with links to Git history.
- The embedding model may be downloaded for the runs of search by meaning.
- There is no Mac. The macOS runs are deleted and not replaced.
- Price is not judged. Tokens and accuracy are.
- Competitors are measured with one agent, and with as few runs as show the direction. Not every tool is tested.

## What counts as the newest version

- All runs use one release tag, the **target**. Write its commit into this file before the first run.
- A run stays valid for a later release while the files that agents meet are the same: `SKILL.md`, `scripts/`,
  `hooks/` and `bin/`. Compare the script hashes in the run's `implementation.json` and the files in Git. A version number alone expires nothing.
- If a release changes those files while the series is under way, finish the series on the target. Do not mix versions within one task.
- One Claude Code version, one Codex version, one model per agent and one effort for the whole series. Turn off automatic updates of both for its duration.
  If a model is withdrawn halfway, run the unfinished tasks again from the start with both arms.

## Size

| Part | What | Runs | Who |
| --- | --- | ---: | --- |
| [A](#a-competitors) | Four other search tools | 4 to 12 | Claude Code session |
| [B](#b-claude-code-on-linux) | Claude Code on Linux | 150 | Claude Code session |
| [C](#c-claude-code-on-windows) | Claude Code on Windows | 110 | Claude Code session |
| [D](#d-codex) | Codex on Linux and Windows | 110 | owner, in a Codex session |
| [E](#e-search-by-meaning) | Search by meaning | 25 | Claude Code session |
| [F](#f-checks-without-an-agent) | Checks without an agent | – | any |

That is 399 to 407 runs. A repeat after an accuracy question adds 10 runs per task. In the Linux runs of 30 and 31 December an agent worked
21 to 130 seconds on one answer (mean of an arm), and building the index took up to 109 seconds (PDF and Office).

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

1. **`benchmarks/competitors/make-configs.mjs`.** New pins for ripgrep-all, QMD and bm25s, and a new adapter for GNO. Remove the adapters of rgx, Recoll and bm25-search with
   their skills and `recoll-wsl.mjs`.
2. **The large comparison of December is not repeated.** Delete `benchmarks/preregistration.md`, `prereg-run.mjs`, `prereg-blind.mjs`, `prereg-analyze.mjs` and their two test files.
   The rule for part A stands below.
3. **`benchmarks/run-guide.md`.** Steps R1 to R10 describe 0.15.15 to 0.17.0 and a removed plan folder. Rewrite the guide to the steps of this plan and drop R1, R1b, R3 and R7 to R9.
4. Run `node --test` and `make-configs.mjs --check`.

## A. Competitors

The question is only whether another tool comes near Doktimoi in tokens. Claude Code on Linux, because part B gives the figures to compare with on the same machine.

### Tools

| Tool | Why this one | Before the run |
| --- | --- | --- |
| [ripgrep-all](https://github.com/phiresky/ripgrep-all) | came closest in December: 1.33 times Doktimoi's tokens on the notes | needs `rg`, pandoc and poppler; no newer commit than the old pin `fce1a28` |
| [bm25s](https://github.com/oaustegard/claude-skills), skill `bm25` | second closest, 1.42 times | the repository changes daily; check that `bm25/` still exists |
| [QMD](https://github.com/tobi/qmd), `qmd search` | the best-known document search among them | done on five folders on 1 January 2027: [results](../benchmarks/claude/qmd-2027-01-01-linux/README.md) |
| [GNO](https://github.com/gmickel/gno), `gno search` | never measured, and reads the same kinds of file as Doktimoi | embedding starts by itself in the background; it must be off |

Pin the newest release, or the newest commit where there is none, on the day of the runs. Every tool uses its own skill, or one written from its manual, and keyword search only: no models, MCP servers or accounts.
If GNO cannot run without its model, leave it out and say so.

GNO, ripgrep-all and bm25s were run on 1 January 2027: [results](../benchmarks/claude/gno-2027-01-01-linux/README.md).

**Not run again:** rgx, Recoll and bm25-search (1.56 to 4.84 times Doktimoi's tokens in December), Meme and QMD Search (a Rust version and a wrapper of QMD),
and library-docs, GBrain and doc-search (22 to 95% more tokens than plain file tools in November). fidx and Code Context Engine stay unmeasured, the latter because it is made for source code.

### Runs

One folder, **mixed-notes** (358 short notes in two languages). The others came closest to Doktimoi there, so a clear loss on it says the most.

1. Try each adapter on the four small files of [`poisoned`](../benchmarks/corpora/poisoned/README.md). It counts for nothing and shows only that the index holds every file, the search answers and the audit passes.
2. **One run per tool: 4 runs.** Compare with the mean of the five plugin runs and the five file-tool runs of part B on the same folder, made the same day with the same versions. No extra Doktimoi runs.
3. **Stop** for a tool that used more than **1.5 times** the plugin's mean tokens. The direction is clear.
4. **Two more runs** for a tool within that limit, at most 8 runs. Then stop in every case.

The limit is that wide because one run says little: on Kubernetes one plugin run used 1.4 times the mean of its own arm. Check the answers of every run as in part B, and name each question a tool got right and Doktimoi did not.

A competitor's prompt names its skill and the plugin's prompt does not. That favours the competitor, so it does not weaken a result where the competitor uses more.

### What may be said afterwards

The README gets one short table: tool, runs, tokens, times Doktimoi's tokens, right answers. State one folder, one agent, keyword search only, and the number of runs. "Clearly more tokens" needs more than 1.5 times.
Call anything closer "about the same" or give the figure, and claim no ranking. The tools not run again get one sentence with a link to the old results in Git history.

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

All names end in `-windows`. The old tables also have a Doktimoi arm whose prompt names the skill. It is not run again here, because users have the plugin.

## D. Codex

Arms `baseline` and `doktimoi`, five pairs each, in an isolated profile as step R4 of the run guide describes. The owner starts these. The Claude Code session writes the prompt and checks the results from the raw runs.

| System | Tasks | Runs | Replaces |
| --- | --- | ---: | --- |
| Linux | Kubernetes, receipts, pdf-office, fi-law, go-docs, open-records, node-api, mixed-notes | 80 | `series-2026-12-31-linux` and `evidence-coverage-2026-12-29-linux` |
| Windows | Kubernetes | 10 | `kube-2026-12-16-windows` |
| Windows | small-index: policies, and the bilingual guide with a build log | 20 | `small-index-2026-12-16-windows` |

- The six synthetic folders of `evidence-coverage` are not in the repository, so that series cannot be repeated. The public folders take its place.
- Use the default model of that day. The old Windows runs with Astra and Sol are not repeated for each model.
- Look at fl-09 and po-05 separately.

## E. Search by meaning

25 runs with Claude Code on Windows and `--arm doktimoi`, five of each:

- Kubernetes review with `--retrieval lexical`, `auto` and `hybrid`
- mixed-notes with `--retrieval lexical` and `auto`

They replace `kube-auto-2026-12-08`, `hybrid-0157-2026-11-30` and `corpus-mixed-notes-auto-2026-12-08`. `retrieval-0157-2026-11-30` is repeated with the same model and needs no agent.
The owner allowed the download of Doktimoi's own embedding model for this. Remove it afterwards if nothing else uses it.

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

Parts B to E replace the folders named there. The rest are deleted without a new run: most belong to changes that were tried and dropped, whose code is gone.

| Folder | Conclusion stands in |
| --- | --- |
| `meaning-search`, `two-batches`, `session-coverage`, `session-room`, `section-notes`, `continued`, `simple-core`, `rust-reference` (all of 23 to 25 December, Linux) | [search experiments](search-experiments.md) |
| `corpus-mixed-notes-autodefault-2026-12-08-windows` | [benchmark overview](../benchmarks/README.md#semantic-fallback) |
| `pilot-subagent-2026-12-09-windows` | [benchmark overview](../benchmarks/README.md#sub-agent-pilot-r7) |
| `codex/windows-v1-2026-12-15` | its own README |
| `prereg-2026-12-10-windows`, `competitors-2026-11-16`, `codex/skill-comparison-2026-11-15` | part A, and one sentence in the README on the tools not run again |
| the twelve `*-2026-12-07-macos` folders, `codex/mac-2026-11-22` | nowhere: the README says that agents were not measured on macOS with the current version |

Check that each conclusion and its figures stand in `search-experiments.md`, change the links to the last commit that holds the folder, and delete the folders. The same goes for the tables of
the `SKILL.md` ablation (R3) and the output variants W2 and W3. Then every run left in the repository is from the newest version. The ablation is made again when `SKILL.md` next changes, not here.

Before deleting, note what still reads these folders:

- The [free test bench](../benchmarks/replay/README.md) reads every recording under `benchmarks/claude` by default. Delete the old ones only when the new runs on SQLAlchemy and Rust are in place, and run its `law` check after that.
- `tests/four-folders.test.mjs` tests the script in `four-folders-2026-12-31-linux`. It goes with the folder.
- `continued` points to runs in `session-room`, `session-coverage` and `rust-reference`. Delete them together.
- `search-experiments.md` gives commands of the free test bench that name `simple-core` and `rust-reference`. Change them to the new runs, whose figures will differ, or say which commit they need.
- `replay/leftovers-variants.mjs`, `offline/README.md` and `offline/questions/finnish-dispatch.json` name old folders.

## Order

1. Release. Write the target commit here.
2. Part F, then the preparation.
3. Part B, mixed-notes first, with part A on the same day.
4. Part C, then part E.
5. Documents and deletions.

Part D can run beside any of these, from its own checkout.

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
- The four tools of part A have a result, or a sentence that says why not.
- `node --test` passes, no link is broken and no local path or user name is in the new runs.

