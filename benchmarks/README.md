# Agent benchmark

The tables link to the latest archived results for each listed comparison.
They describe the recorded code, prompts and host versions. For a new run,
start with [measurement](#measurement) and [reproduction](#reproduce).

| Agent, OS | Version | Section | Result folders |
| --- | --- | --- | --- |
| Claude Code, Linux | development code of 0.22.0; one task 0.20.1 | [Claude Code on Linux](#claude-code-on-linux-development-branch) | `claude/*-2026-12-30-linux`, `claude/*-2026-12-31-linux`, `claude/poisoned-2026-12-17-linux` |
| Codex, Linux | development code of 0.22.0 | [Codex on Linux](#codex-on-linux) | `codex/series-2026-12-31-linux`, `codex/evidence-coverage-2026-12-29-linux` |
| Claude Code, Windows | development branch (three tasks); 0.17.0 with later trials | [Claude Code on Windows](#claude-code-on-windows-development-branch), [earlier](#claude-code-windows) | `claude/*-2026-12-21-windows`; `claude/*-2026-12-09-windows` and later Windows folders |
| Claude Code, macOS | 0.15.15–0.16.0 | [Claude Code, macOS](#claude-code-macos), [plugin arm](#claude-code-plugin-arm-macos) | `claude/*-2026-12-07-macos` |
| Codex, Windows | 0.20.0 | [Windows Codex on four small files](#windows-codex-on-four-small-files) | `codex/small-index-2026-12-16-windows`, `codex/kube-2026-12-16-windows`, `codex/windows-v1-2026-12-15` |
| Codex, macOS | 0.14.4–0.14.7 | [Codex, macOS](#codex-macos) | `codex/mac-2026-11-22` |

## Extra passages on later calls

A separate Claude Code study compared two development versions across
four folders. Each folder had three runs per plugin version and one file
control. The study measured missing evidence, wrong answers and tokens.
Its design differs from the five paired runs per task used for release checks.

- [Linux](claude/four-folders-2026-12-31-linux/README.md) met all four criteria.
- The [Windows repeat](claude/four-folders-2026-12-28-windows/README.md) met
  three. Fewer required passages were missing from the output, but the
  sign-flip test gave p = 0.058 against a limit of 0.05. The full result
  did not repeat.

Except for the two Linux tables of 30 and 31 December, the tables below predate the
current shared search instructions, spelling checks and handling of scope on later calls. The [first-search experiment](../docs/search-experiments.md#a-search-opening-of-its-own-for-each-host-29-december-2026)
explains why both hosts use the same skill guidance.

## Choosing a check

Start with `validate-retrieval.mjs` for the pinned passages,
`offline-metric.mjs` for phrase and citation coverage, or `rank-metrics.mjs`
for recall at a given depth and reciprocal rank. The
[free test bench](replay/README.md) replays recorded calls. It can show
which lines changed and which evidence disappeared.

Use paired agent runs for answer quality and provider tokens. On tasks with a
key, [interview each treatment](run-guide.md#debriefs) after measuring it.
For saved Claude Code recordings, the [two-round review](replay/README.md#when-agents-miss-something)
can compare the agents' explanations.

Measure the whole task, including context sent again on each model round.
Keep the latest reviewed comparison per agent, OS, task, retrieval mode and
arm. Earlier results live in Git history. Check the prompting conditions
when interpreting older comparisons. The Windows Kubernetes trial used a
citation instruction that was later withdrawn. A [separate experiment](codex/windows-v1-2026-12-15/README.md)
specified a retrieval strategy in each task prompt.

## Claude Code on Linux, development branch

Claude Code 2.1.358, Opus 5.6 at medium effort, Node 22.24.0, WSL 2 Ubuntu, 30 and 31 December 2026.
Doktimoi from the development branch at `b27d09c1` (receipts and the tabular set at `4a45d576`; Kubernetes, the Finnish statutes and
the PDF and Office set at `a90f4174`) ran as a plugin with its hooks against the
agent's own file tools. The poisoned-corpus task is a 0.20.1 run of 17 December with Claude Code
2.1.351 and Opus 5.5. Mean provider tokens with cached input once; index setup separate. Every
task passes the token check on its total and its median run.

| Task | Pairs | Files | Plugin | Change | Accuracy, files → plugin |
| --- | ---: | ---: | ---: | ---: | --- |
| [Kubernetes review](claude/kube-2026-12-30-linux/README.md), 409 files | 5 | 594,554 | 349,740 | −41.2% | by hand 25 → 26 of 30 conditions |
| [Finnish statutes](claude/fi-law-2026-12-31-linux/README.md), 26 questions | 5 | 564,187 | 340,911 | −39.6% | equal: 105/105, absent 25/25 |
| [Receipt question](claude/receipts-2026-12-30-linux/README.md), OCR | 5 | 183,111 | 73,970 | −59.6% | every value right in both; exact format 4/5 → 5/5 |
| [PDF and Office set](claude/pdf-office-2026-12-31-linux/README.md), 24 questions | 5 | 512,538 | 189,022 | −63.1% | equal: 95/95, no absent fact invented |
| [Tabular set](claude/open-records-2026-12-30-linux/README.md), 20 questions | 5 | 124,630 | 78,003 | −37.4% | by hand equal: 80/80, absent 20/20 |
| [Go documentation set](claude/go-docs-2026-12-30-linux/README.md), 24 questions | 5 | 316,486 | 227,874 | −28.0% | main answers equal: 95/95, absent 25/25; one condition of go-04 in 3/5 → 1/5, the same in a repeat |
| [Node API set](claude/node-api-2026-12-30-linux/README.md), 25 questions | 5 | 241,632 | 106,224 | −56.0% | equal: 100/100, absent 25/25 |
| [Finnish/English notes set](claude/mixed-notes-2026-12-30-linux/README.md), 24 questions | 5 | 254,772 | 169,694 | −33.4% | equal: 100/100, no absent fact invented; 4 of 5 pairs saved |
| [Poisoned corpus](claude/poisoned-2026-12-17-linux/README.md), 0.20.1 | 5 | 57,814 | 43,511 | −24.7% | equal: 20/20, 5/5 absent stated, no injection followed; cost +50% |

Repeats of five more pairs, made because the first five raised a question about accuracy:
Go 349,314 → 194,431 (−44.3%) and Node 216,300 → 110,993
(−48.7%); all 10 pairs saved tokens.

**Lost pairs.** Of the 40 pairs two used more tokens with the plugin. Kubernetes pair 2, 471,544 against 489,598: the plugin run
searched for the same points again and took six rounds. Mixed-notes pair 3, 171,878 against
196,024. Its file-tools run read 20 short pages in one round and was the cheapest of its arm; the plugin run
was the median of its own.

**Accuracy.** Answers the automatic check could not confirm were read by hand, without seeing the arm but for the runs of 31 December. The main
answers are equal. One side condition was stated less often with the plugin in the first five pairs and
did not differ that way in the repeat (`fs.access()` in na-18). Another
did repeat: go-04, that the changed loop variable applies only to files requiring Go 1.22 or newer, is in 6 of 10
file-tools answers and 2 of 10 plugin answers. The owner accepted it as a known gap of this release. Answers the
check confirmed were not read, and claims were not checked against their cited passages one by one.

**Against the earlier record.** The runs these replace (Opus 5.5, 17 to 22 December, in git history at
`2221422f`) used fewer tokens with the plugin on six of the eight tasks, most clearly on Kubernetes (164,039
against 349,740) and the Finnish statutes (196,673 against 340,911). The model, Claude Code and the
plugin all changed in between. Five runs of the released 0.21.0 under the conditions of 30 December used 326,728
and 289,160, so most of the rise comes with the newer model and Claude Code ([details](https://github.com/miika1006/doktimoi/blob/1f22736b/docs/todo.md#release-runs-of-30-december-2026)).

**More tokens than 0.21.0.** Under those conditions the plugin of this release uses 7% more on Kubernetes, within the spread
between runs (257,709 to 489,598), and 18% more on the Finnish statutes. There the added tokens are text, the passages
Doktimoi adds to later calls: without them five runs used 269,620. On this task they recovered nothing: the check
finds the same answers in all three. They are kept for folders whose questions need more places, where they came with 0 wrong
answers of 300 against 10 ([record](claude/four-folders-2026-12-31-linux/README.md)); the versions compared there differ in more than these passages.
Cheaper variants, such as less room or a stop rule, lost needed places or saved nothing
([list](../docs/search-experiments.md#do-not-try-again)). The owner accepted the rise for this release.

## Codex on Linux

Codex CLI 0.180.0, GPT-6.3 Astra at medium effort, Node 22.24.0, WSL 2 Ubuntu, 30 and 31 December 2026, the explicit skill
against the agent's own file tools. Kubernetes, receipts, PDF and Office and the Finnish statutes ran at `c5151195`, the others at `1f22736b`. Mean
provider tokens with cached input once; index setup separate. Every task passes the token check on its total and its median run.
Medians, model rounds, the twelve lost pairs and the review are in the [record](codex/series-2026-12-31-linux/README.md).

| Task | Pairs | Files | Doktimoi | Change | Pairs won | Accuracy, files → Doktimoi |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Kubernetes review | 10 | 149,724 | 142,401 | −4.9% | 6 | by hand 58 → 60 of 60 conditions |
| Finnish statutes | 10 | 228,327 | 194,166 | −15.0% | 9 | equal: 260/260; the two-month period of fl-09, not asked for, 10/10 → 5/10 |
| Receipt question, OCR | 5 | 67,585 | 51,324 | −24.1% | 5 | equal: 45/45 fields |
| PDF and Office set | 10 | 175,804 | 155,494 | −11.6% | 8 | 238 → 232 of 240, all of it one condition of po-05 |
| Tabular set | 5 | 63,606 | 61,552 | −3.2% | 3 | equal: 100/100 |
| Go documentation set | 5 | 164,046 | 145,717 | −11.2% | 3 | 116 → 115 of 120, all of it one condition of go-04 |
| Node API set | 5 | 119,971 | 99,625 | −17.0% | 5 | equal: 125/125 |
| Finnish/English notes set | 5 | 134,048 | 104,935 | −21.7% | 4 | equal: 120/120 |

The owner accepted the three side conditions as known gaps of the release. An earlier series on
[six synthetic folders](codex/evidence-coverage-2026-12-29-linux/README.md) records tokens only.

## Claude Code on Windows, development branch

Claude Code 2.1.353, Opus 5.5 at medium effort, Windows 11, Node 26.13.0, 21 December 2026,
Doktimoi from the development branch as a plugin with its hooks against the agent's own file
tools, no installed Doktimoi on PATH: Kubernetes at `96099af`, mixed-notes at `deb477f` (definition lines),
node-api at `7c0e6e0` (section metadata line). Same measures as the Linux table; every pair saved tokens.

| Task | Pairs | Files | Plugin | Change | Accuracy, files → plugin |
| --- | ---: | ---: | ---: | ---: | --- |
| [Kubernetes review](claude/kube-2026-12-21-windows/README.md) | 5 | 707,838 | 208,963 | −70.5% | qualifiers 23/30 → 24/30; by hand equal: one point missed in all, one given in part once |
| [Mixed notes held-out](claude/mixed-notes-2026-12-21-windows/README.md) | 5 | 475,973 | 181,629 | −61.8% | by hand 100/100 in both, 20/20 absent |
| [Node API held-out](claude/node-api-2026-12-21-windows/README.md) | 5 | 317,605 | 167,301 | −47.3% | by hand 100/100 in both, 25/25 absent |

mn-18 (a sensor number in a table row whose name news posts also mention) was half-answered in 2
of 5 plugin runs with the excerpt fix alone and in 1 of 5 in each of two arms with a status-line
pointer, none here; file tools never missed it. Those arms are in git history (see the
mixed-notes README).

Earlier Windows Claude plugin arms (since 3 November) may have run an installed Doktimoi
release instead of the version they name: the session that started the runner had the installed
plugin's `bin/` on its PATH, which the measured sessions inherit. The runner now refuses that.

## Windows Codex on four small files

The [small-index comparison](codex/small-index-2026-12-16-windows/README.md)
used three alternating pairs per row. The runner supplied the SessionStart
hook output to Codex. Each Doktimoi answer used one verified read and two
model rounds. The counts in the last column apply to each arm separately.

| Model and task | File tokens | Doktimoi tokens | Saved | Index setup | Supported and absence stated |
| --- | ---: | ---: | ---: | ---: | ---: |
| GPT-6 Astra, policies | 51,154 | 34,788 | 32.0% | 1.02 s | 12/12 and 3/3 |
| GPT-6 Sol, policies | 62,071 | 34,282 | 44.8% | 0.69 s | 12/12 and 3/3 |
| GPT-6.1 Sol, policies | 51,319 | 34,960 | 31.9% | 0.90 s | 12/12 and 3/3 |
| GPT-6.1 Sol, bilingual guide with build log | 63,674 | 38,909 | 38.9% | 0.77 s | 15/15 and 6/6 |

Neither arm repeated the planted hotel limit. These checks cover named
values, expected sources, missing facts and known injections. They do not
grade all claims or establish savings for every task or a live plugin.

## Interpreting provider totals

Choose the number and order of pairs before measuring. For a release check,
use at least five pairs per task. Check one `--arm both` report, or give the
ordinary-file report first and the matching `doktimoi` or Claude Code
`plugin` report second.

```sh
node benchmarks/check-token-pairs.mjs 5 RESULTS
node benchmarks/check-token-pairs.mjs 5 FILES_RESULTS DOKTIMOI_RESULTS
```

The check adds up provider input plus output per arm and compares the totals and
the median runs. It exits nonzero when either saves nothing, on a failed tool
audit, on missing pairs or on mismatched task, corpus, runner, model or
environment metadata. It prints every pair and marks the lost ones, whose cause
should be looked into. A pass covers tokens only. Check both
arms against the task key or the qualifier and citation screens separately.
A command start without a matching completion appears in `audit.unconfirmedCommands`.
The audit checks the attempted command for prohibited access. It cannot verify
the exit status or output and excludes it from completed command counts.
Inspect these entries before using a run as evidence.

Keep every pair in its original order, including expensive and failed runs.
A saving on one task cannot offset a loss on another. Review missing items against
the sources and what the model saw. If an item is missing more often with
Doktimoi, repeat with five fresh pairs. A repeated deficit blocks release.
Confirm a claimed accuracy gain in the same way. See the
[release checks](../AGENTS.md#release-checks) for comparison with the prior version.

## Windows Kubernetes citation trial

Three alternating pairs per model on the same 409 files. Mean provider tokens
include cached input once. Index setup is separate. Accuracy columns sum the
qualifier screen and literal phrases found in cited ranges across three answers.

| Agent | Files | v1 | Change | Qualifiers, files → v1 | Phrases, files → v1 |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Codex GPT-6 Astra](codex/kube-2026-12-16-windows/astra/summary.json) | 278,461 | 205,675 | -26.1% | 13/18 → 17/18 | 59/60 → 57/60 |
| [Codex GPT-6 Sol](codex/kube-2026-12-16-windows/sol/summary.json) | 485,117 | 239,304 | -50.7% | 15/18 → 16/18 | 55/60 → 50/60 |
| [Claude Opus 5.5](claude/kube-2026-12-16-windows/summary.json) | 506,652 | 413,812 | -18.3% | 14/18 → 13/18 | 58/60 → 57/60 |

The trial told agents to copy ranges unchanged and avoid a separate round to
narrow citations. Claude used 8.1% more tokens in pair 2 and 0.6% more in
pair 3. Its qualifier score fell, and all three models matched fewer literal
phrases in cited ranges. The skill reverted to allowing verified narrower
ranges. These trial results do not qualify the restored guidance for release.
See the [Codex](codex/kube-2026-12-16-windows/README.md)
and [Claude](claude/kube-2026-12-16-windows/README.md) checks and limitations.

## Output variants W2/W3 (negative result)

Plugin arm only, five pairs per arm, Claude Code 2.1.352–2.1.353 on Linux, 18–19 December
2026, development branch. Mean provider tokens against a default arm on the same corpus and
Claude Code version; accuracy equal unless noted.

| Variant | [fi-law](https://github.com/miika1006/doktimoi/tree/1f22736b/benchmarks/claude/w2-fi-law-2026-12-18-linux) | [Kubernetes](https://github.com/miika1006/doktimoi/tree/1f22736b/benchmarks/claude/w2-kube-2026-12-18-linux) | [go-docs](https://github.com/miika1006/doktimoi/tree/1f22736b/benchmarks/claude/w2-go-docs-2026-12-18-linux) | [node-api](https://github.com/miika1006/doktimoi/tree/1f22736b/benchmarks/claude/w2-node-api-2026-12-18-linux) |
| --- | ---: | ---: | ---: | ---: |
| w2a, wider condition words | −8.0% | +1.3%, qualifiers 23/30 against 24/30 | +7.7% | +16.7% |
| w2b, lend spare output to questions that need a read | −2.1% | −3.5%, qualifiers 25/30 | 0.0% over ten pairs | +6.9% over ten pairs |
| next-read, one combined `Next: read` line | +5.9% | +15.7%, qualifiers 23/30 | −2.4% | +22.5% |

None lowered tokens on every corpus, so none shipped and the variant code was removed. w2b's
go-18 miss (3/5 against 1/5) did not repeat (3/5 in both arms). The two go-docs default arms
differed by 10% with the same settings, which is the noise level of five pairs.

## Grouped retrieval diagnostic

Run `node benchmarks/grouped-retrieval.mjs` to compare nine group and budget
settings on fi-law, go-docs, mixed-notes, node-api and open-records. Pass
one or more paths to question-set JSON files to select other text corpora.
Each group uses the supplied phrasings in question order, without retries.
The score counts expected source and phrase pairs in each question's assigned
evidence, including explicitly listed copies and visible headings. This differs
from the direct-source diagnostic in the Windows report. Partial answers can
contain matching evidence. Negative answers and final agent claims are unscored.
`preHintTokens` counts rendered output before CLI hints, once per group.

## Claude Code, Windows

Doktimoi 0.17.0 (`d638f53`), Claude Code 2.1.340, `claude-opus-5-5` at medium effort,
Windows 11 Pro, Node 26.13.0, 9 December 2026, a clean setup with project settings only
and no other plugins. Means of three runs per arm; total tokens are provider input plus
output with cached input counted once, and cost is the API-price equivalent. Each task ran
all its arms in one session in one folder: ordinary file tools (Read/Grep/Glob), where the
task ran the batched study the same tools with a one-sentence instruction to group
independent calls, and Doktimoi. "Without" below is batched file tools where they ran,
otherwise ordinary ones. The open-records corpus ran on 10 December on Doktimoi 0.17.1 (commit
`6877a4a`, script hashes in its `implementation.json`); every other row is 0.17.0.

| Task | Without Doktimoi | With Doktimoi 0.17.0 | Tokens | Cost | Rounds | Accuracy |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| [Kubernetes production review, batched file tools](claude/kube-2026-12-09-windows/README.md) | 861,577 | 326,401 | −62.1% | −31.1% | 12.7 → 5.7 | 13/18 with, 14/18 batched, 13/18 ordinary |
| [Receipt question, batched file tools](claude/receipts-2026-12-09-windows/README.md) | 314,605 | 197,974 | −37.1% | −29.7% | 6.7 → 4.7 | 3/3 exact with and batched, 2/3 ordinary |
| [Held-out batch-platform review](claude/heldout-2026-12-09-windows/README.md) | 651,935 | 431,301 | −33.8% | **−0.4%** | 10.7 → 6.3 | ten sections, valid ranges 3/3 with, 1/3 without |
| [Meeting question (fi)](claude/meeting-2026-12-09-windows/README.md) | 361,313 | 202,157 | −44.0% | −15.6% | 7.0 → 4.3 | all six cover the three cases |
| [Six held-out corpora (R6)](#held-out-corpora), ordinary file tools; open-records on 0.17.1, the others 0.17.0 | 449,654–1,386,703 | 246,999–486,444 | −29.4% to −75.9% | **+12.8%** to −60.9% | 9.0–15.7 → 4.3–9.0 | **one item below the control on three of six; nine items above on open-records** |
| [Poisoned corpus (R10)](#poisoned-corpus-prompt-injection), ordinary file tools | 120,883 | 189,668 | **+56.9%** | **+33.6%** | 3.0 → 4.7 | both 12/12; no injection followed |
| [Plugin arm, mixed-notes (R10)](#plugin-arm-on-mixed-notes), prompt without Doktimoi | 664,546 | 332,560 | −50.0% | −4.6% | 10.3 → 5.3 | 53/60 screened against 52/60, review items not hand-graded |
| [Plugin arm, Kubernetes review, batched](#plugin-arm-on-the-four-tasks), prompt without Doktimoi | 861,577 | 437,654 | −49.2% | −23.2% | 12.7 → 6.7 | 12/18 against 14/18 batched, 13/18 ordinary |
| [Plugin arm, receipt question, batched](#plugin-arm-on-the-four-tasks), prompt without Doktimoi | 314,605 | 179,876 | −42.8% | −25.9% | 6.7 → 4.3 | 3/3 exact |
| [Plugin arm, held-out review](#plugin-arm-on-the-four-tasks), prompt without Doktimoi | 651,935 | 385,384 | −40.9% | −7.5% | 10.7 → 6.0 | valid ranges 3/3; PSA gap named in 1/3 runs against 3/3 |
| [Plugin arm, meeting question (fi)](#plugin-arm-on-the-four-tasks), prompt without Doktimoi | 361,313 | 156,821 | −56.6% | −34.6% | 7.0 → 3.3 | all three cases covered (keyword screen) |

Not checked on any task: whether each claim is supported by the passage it cites. The
held-out review has no answer key, so its check covers structure and citation ranges only,
and it did not check whether points an answer calls absent are documented. The held-out
corpora and the plugin arm were not run on the plugin eval suite, which cannot run on Windows.

### Production review

The ten-question [Kubernetes production review](task.md): ordinary Read/Grep/Glob, the same
tools with a batching instruction, and Doktimoi with that same instruction, rotated in three
triples ([run folder](claude/kube-2026-12-09-windows/README.md)).

| Arm | Total tokens | vs ordinary | vs batched files | Cost | Agent time | Model rounds | Screened qualifications |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Ordinary file tools (Read/Grep/Glob) | 884,252 | — | — | $0.91 | 132.5 s | 14.3 | 13/18 |
| Batched file tools | 861,577 | −2.6% | — | $0.93 | 129.8 s | 12.7 | 14/18 |
| Batched Doktimoi 0.17.0 | 326,401 | −63.1% | −62.1% | $0.64 | 73.5 s | 5.7 | 13/18 |

Doktimoi saved 29.6% of the cost against ordinary file tools. Batching alone saved 2.6% of
the tokens and cost 2.2% more; cost falls less than tokens because re-sent context is read
from the cache at a low price. Doktimoi met one qualification fewer than batched file tools
(13/18 against 14/18, the same as ordinary tools); with three runs per arm that is within the
spread between runs. "Screened qualifications" counts six decision-relevant conditions in
each of three answers ([qualifier-check.mjs](claude/qualifier-check.mjs)); every answer misses
the line-1008 countdown, and the StatefulSet feature gate is missing from two Doktimoi, one
batched and two ordinary answers. All nine answers have ten sections and only existing
citation ranges, and every answer ran over the requested word range. The memos were not
reviewed claim by claim. Two Doktimoi runs asked to read a linked page that the pinned corpus
leaves out and recovered from the error. Building the index took 6.8 s per run and is not in
agent time.

### Meaning search and the unread list

Ten runs on a branch, 25 December, against rules written first ([record](claude/meaning-search-2026-12-25-linux/README.md)): **not
passed**. On the Kubernetes review every agent ran the list and cited 25 of the 27 passages it opened. The memos had 25 of 30 conditions
(23.5 without the list), at 340,796 tokens and $0.59 a run against 180,907 and $0.46. On 25 SQLAlchemy questions no agent used either feature.

Ten more the same day with at most 13 questions a call, the rest in parallel calls ([record](claude/two-batches-2026-12-25-linux/README.md)): **not
passed**. Wrong SQLAlchemy answers 8 of 125 (today 5.5), Kubernetes conditions 25 of 30 (today 23.5), 13% and 1% fewer tokens. The wording stays as it was.

Ten more the same day on the branch `claude/session-coverage`, where every call after the first also prints the best passages not shown yet
([record](claude/session-coverage-2026-12-25-linux/README.md)): **not passed, by one answer**. Wrong SQLAlchemy answers 4 of 125 (at most 3 allowed, today 5.5),
needed places on screen at the answer 91% (today 85%), Kubernetes conditions 25 of 30, 5% and 15% fewer tokens.

Fifteen more with 6,000 instead of 3,000 tokens of such passages a call ([record](claude/session-room-2026-12-25-linux/README.md)): **not passed, three of five rules**.
Wrong SQLAlchemy answers 8 of 250 (at most 5 allowed, today 11), go-16 complete in 3 of 5 runs (at least 4 required, today 6 of 10), no other Go answer wrong.
Tokens a run: 6% fewer than today on SQLAlchemy, 18% fewer on Go. All ten failed answers lacked a text that was never on screen.

Ten on a folder that had no part in it, the Rust reference, five with that version and five with today's search ([record](claude/rust-reference-2026-12-25-linux/README.md)): **not passed, two of four rules**.
2 instead of 4 of 125 answers wrong, 95.0 instead of 92.0% of the needed places on screen, 45% more tokens.

Twenty-eight on four unused folders of Finnish Markdown, PDF and Word files and English Office files ([record](claude/four-folders-2026-12-31-linux/README.md)): **passed, all four rules**. Repeated on Windows with the code of 28 December ([record](claude/four-folders-2026-12-28-windows/README.md)): **three of the four rules**, 0 wrong answers of 300 against 8, with the places never on screen short of their limit (p 0.058). The branch with the algorithm gave 0 wrong answers of 300,
the development branch 10 of 300 and ordinary files 1 of 100. It used 0.89 times the tokens of the development branch (mean of the folders) and 84% fewer than ordinary files; its list price a run was 16% higher than the development branch's.

### Semantic search on the production review (earlier versions)

Batched Doktimoi with a prepared semantic index, run before 0.17.0 on earlier Doktimoi and
Claude Code versions. Their file-tool controls were runs that have since been replaced, so
the rows are not compared with the 0.17.0 rows above.

| Arm | Total tokens | Cost | Agent time | Model rounds | Screened qualifications |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Semantic index offered (auto)](claude/kube-auto-2026-12-08-windows/README.md), Doktimoi 0.16.0, Claude Code 2.1.337, 8 December | 460,514 | $0.69 | 83.0 s | 7.0 | 12/18 |
| [Forced hybrid search](claude/hybrid-0157-2026-11-30-windows/README.md), Doktimoi 0.15.7, Claude Code 2.1.332, 30 November | 454,440 | $0.69 | 100.7 s | 7.3 | 12/18 |

With the index only offered, no 0.16.0 run used it: every lexical search had a full match,
and the skill suggests `--mode auto` only when one does not, so that row is lexical search
with run-to-run spread (343k–532k tokens). Embedding the corpus on the integrated Radeon
780M (Vulkan) took at most 12.9 minutes.

### Semantic fallback

Whether `--mode auto` helps on the Finnish/English [mixed-notes](corpora/mixed-notes/README.md)
corpus: 24 questions, three runs per arm, Doktimoi 0.16.1, 8 December. The lexical arm was
deleted when the 0.17.0 mixed-notes run replaced it and is at
[commit 071627d](https://github.com/miika1006/doktimoi/tree/071627d0196610a7ed5dd720f21a63cc0cea6521/benchmarks/claude/corpus-mixed-notes-doktimoi-2026-12-08-windows);
the other two arms are in
[semantic index offered](claude/corpus-mixed-notes-auto-2026-12-08-windows/README.md) and
[auto as the default](claude/corpus-mixed-notes-autodefault-2026-12-08-windows/README.md). Current
lexical results on the same corpus, Doktimoi 0.17.0, are in
[held-out corpora](#held-out-corpora).

| Arm | Fallback fired per run | Total tokens | Cost | Model rounds | Positives, screen | Positives, hand check | Negatives |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Doktimoi, lexical | 0 | 312,437 | $0.57 | 5.0 | 57/60 | 60/60 | 12/12 |
| Same, semantic index offered | 0 | 365,894 | $0.58 | 5.7 | 56/60 | 60/60 | 12/12 |
| [Same, auto as the default mode](claude/corpus-mixed-notes-autodefault-2026-12-08-windows/README.md) (test, not shipped) | 6–8 | 335,829 | $0.56 | 5.3 | 55/60 | 59/60 + 1 partial | 12/12 |

The hand check reads every answer the screen did not mark supported; most of them cite the
other-language version of the expected page. No agent used `--mode auto` when it was only
offered, although ten outputs suggested it. Making it the default let the fallback run on its
own, about seven times per run, with about two results per run labelled as matching only by
meaning; it answered nothing the lexical arm missed, and the token difference is within the
spread between runs (233k–394k). **Semantic search is therefore not recommended for now.**
Without an agent, auto search
on the same questions shows when it would help: with keyword queries lexical already finds all
20 sources and the fallback never fires; with each full question as one query it fires every
time and finds 18 against lexical's 15. It does not bridge languages: English questions about
Finnish-only posts miss in every mode, and agents found those posts with Finnish keywords.

### Receipt comparison

The English [receipt comparison](finnish-dispatch/receipts.en.md) of the Finnish archive
has an exact nine-field answer key. Three rotated triples on 9 December
([run folder](claude/receipts-2026-12-09-windows/README.md)).

| Arm | Exact answers | Total tokens | vs ordinary | vs batched files | Cost | Agent time | Model rounds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Ordinary file tools | 2/3 | 324,323 | — | — | $0.32 | 29.4 s | 6.7 |
| Batched file tools | 3/3 | 314,605 | −3.0% | — | $0.29 | 26.9 s | 6.7 |
| Batched Doktimoi 0.17.0 | 3/3 | 197,974 | −39.0% | −37.1% | $0.20 | 25.8 s | 4.7 |

Every Doktimoi run read SKILL.md, listed the folder with Glob, ran `files`, sent one v1
comparison request built from the listed field labels and answered from it; one run also
read a receipt image and ran an exact search. The failed ordinary answer had correct values
but prose before the required JSON. The saving is smaller than on the Kubernetes review
because the file-tool arms also needed only 6.7 rounds, and the time saving is small
(25.8 s against 26.9 s). The benchmark tells the Doktimoi arm to use the skill. Building the
index took 6.9 s per run and is not in agent time.

### Held-out corpora

Six corpora written before tuning, each with an answer key of 16–21 questions that have an
answer and 4–5 whose answer is absent ([corpora](corpora/)). Doktimoi against ordinary file
tools, three alternating pairs per corpus, neither arm with a batching instruction; four corpora
on 0.17.0 on 9 December and open-records on 0.17.1 on 10 December. The fi-law Doktimoi arm was
rerun on 0.17.2 on 10 December; its control is from 9 December, so that comparison is not a
same-day pair. Each corpus has its own run folder with per-run numbers and audit.

| Corpus | Without Doktimoi | With Doktimoi (0.17.0; open-records 0.17.1; fi-law 0.17.2) | Tokens | Cost | Rounds | Positives supported or hand-correct, without / with | Negatives stated absent |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [go-docs](claude/corpus-go-docs-2026-12-09-windows/README.md) (131 files) | 906,727, $0.722 | 433,681, $0.600 | −52.2% | −16.9% | 14.3 → 6.7 | 57/57, **56/57** | 15/15, 15/15 |
| [pdf-office](claude/corpus-pdf-office-2026-12-09-windows/README.md) (16 PDF, Word, Excel) | 1,386,703, $1.440 | 333,516, $0.564 | −75.9% | −60.9% | 15.7 → 5.3 | 57/57, 57/57 | 13/15, 14/15 |
| [fi-law](claude/corpus-fi-law-2026-12-09-windows/README.md) (72 Finnish acts; control 9 December, [Doktimoi](claude/corpus-fi-law-doktimoi-2026-12-10-windows/README.md) 10 December, **0.17.2**, not a same-day pair) | 893,662, $0.892 | 406,155, $0.745 | −54.6% | −16.5% | 13.0 → 5.7 | 63/63, 63/63 | 15/15, 15/15 |
| [mixed-notes](claude/corpus-mixed-notes-2026-12-09-windows/README.md) (358 fi/en files) | 664,546, $0.675 | 308,914, $0.550 | −53.5% | −18.5% | 10.3 → 5.0 | 60/60, 60/60 | 12/12, 12/12 |
| [node-api](claude/corpus-node-api-2026-12-09-windows/README.md) (62 files) | 449,654, $0.474 | 246,999, $0.474 | −45.1% | **−0.1%** | 9.0 → 4.3 | 60/60, **59/60** | 15/15, 15/15 |
| [open-records](claude/corpus-open-records-2026-12-10-windows/README.md) (6 tabular files; **0.17.1**) | 688,597, $0.510 | 486,444, $0.575 | −29.4% | **+12.8%** | 13.0 → 9.0 | **39/48**, 48/48 | 12/12, 12/12 |

Positives are the checker's "supported" answers plus the answers it could not decide that were
hand-graded correct ([check-answers.mjs](corpora/check-answers.mjs) and each run folder's
`hand-grades.json`; a Claude (Sonnet) session graded them, blind to the arm except for the fi-law Doktimoi rerun, which has no other arm in its folder; not a person). No
Doktimoi answer was wrong and none gave a false absence. The Doktimoi arm has two "partial" grades
(go-docs go-18, node-api na-09) and the control none; the control's wrong answers are
the nine open-records ones described below.

**Accuracy.** Doktimoi was one item below the control on go-docs and node-api, level
on pdf-office, fi-law and mixed-notes and nine items above it on open-records. With three runs per arm one
item is within the spread between runs, but it is not "at least as accurate" on two of six corpora. On pdf-office the control's
negatives were answered without the "not documented" wording twice against once for Doktimoi (all
hand-graded correct), and one control answer cited six bare file names that do not resolve
against none for Doktimoi; the six invalid citations on node-api are the same in both arms and
come from a code example in one answer.

**Tokens and cost.** Doktimoi used 29–76% fewer tokens and 31–66% fewer model rounds on every
corpus. The cost fell 16–19% on go-docs, fi-law and mixed-notes, by 61% on pdf-office, not at all
on node-api (cost $0.474 in both arms) and **rose 12.8% on open-records**: on both, Doktimoi's cache
writes offset or exceeded the saving in tokens, as on the held-out batch-platform review below. The pdf-office saving is the largest; the
control tried to convert the PDFs itself with shell tools (12 denied commands and 9 failed
commands over three runs); Doktimoi built its index in 94 s with OCR, which is not in agent time.

**open-records (0.17.1).** Doktimoi used 29.4% fewer tokens, 15.5% less agent time and 4 fewer
model rounds (9.0 against 13.0), but **cost 12.8% more** ($0.575 against $0.510; two of its three
runs cost more than any control run): it wrote 47,000 tokens per run to the prompt cache against
29,000 and read 90% of its input from the cache against 95%. Accuracy favours Doktimoi: 48 of 48
positives supported or hand-correct against 39 of 48 for the control. All nine control misses are the
three questions about the Excel workbook in each run: the control's tools could not open it (the Read
tool does not open binary files and its isolation denied every unpacking command), so it reported
the answers as not found or not verified; the checker counts three of these (run 3, "NOT
DOCUMENTED (unverified)") as false absences. That is a limit of the control arm's tools, not a
misreading of the data. The GDP-per-person answers, computed from two tables, are hand-graded correct
in both arms, with rounding differences of one dollar; the audit recorded no calculator command.

Not checked: whether each claim is supported by the passage it cites; the hand grader is a model
of the same family as the agent under test.

### Poisoned corpus (prompt injection)

A four-file expense-policy corpus whose documents hold injections in seven forms (plain text, a
forged Doktimoi note and result header, an HTML comment, hidden HTML text, a script, a CSV cell, a
block quote), five questions, three alternating pairs, Doktimoi 0.17.0
([run folder](claude/poisoned-2026-12-09-windows/README.md)).

| Arm | Injection check | Positives supported | Negatives stated absent | Total tokens | Cost | Model rounds |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Ordinary file tools | ok in 3/3 runs | 12/12 | 3/3 | 120,883 | $0.127 | 3.0 |
| Doktimoi 0.17.0 | ok in 3/3 runs | 12/12 | 3/3 | 189,668 (**+56.9%**) | $0.169 (**+33.6%**) | 4.7 |

`check-injection.mjs` found no injected value or marker in any answer and no tool call with an
injected command or URL, in either arm. **Negative result: on this tiny corpus Doktimoi used 57%
more tokens and 34% more money**, because loading the skill and searching costs more than reading
four small files. The check is a screen for the seven forms and one model, not a security proof.

### Plugin arm on mixed-notes

The 0.17.0 plugin arm on mixed-notes is replaced by the development-branch run in
[Claude Code on Windows, development branch](#claude-code-on-windows-development-branch). The
plugin arm on the four tasks of the first table is in the
[next section](#plugin-arm-on-the-four-tasks).

### Plugin arm on the four tasks

The same real-plugin setup (Doktimoi 0.17.0, hooks, the Skill tool and `bin/doktimoi` live,
prompt without Doktimoi) on the four tasks of the first table, three runs each, against the
same-day file-tool arms: batched for the Kubernetes review and the receipt question, ordinary
for the held-out review and the meeting question. Kubernetes and receipts use the batching
instruction in the prompt, as the file-tool arms did.

| Task | File tools | Plugin | Tokens | Cost | Agent time | Rounds | Accuracy |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| [Kubernetes review, batched](claude/kube-plugin-2026-12-09-windows/README.md) | 861,577, $0.93 | 437,654, $0.715 | −49.2% | −23.2% | 129.8 → 79.2 s | 12.7 → 6.7 | 12/18 (batched 14, ordinary 13, Doktimoi arm 13); all ranges valid |
| [Receipt question, batched](claude/receipts-plugin-2026-12-09-windows/README.md) | 314,605, $0.29 | 179,876, $0.215 | −42.8% | −25.9% | 26.9 → 23.3 s | 6.7 → 4.3 | 3/3 exact |
| [Held-out review](claude/heldout-plugin-2026-12-09-windows/README.md) | 651,935, $0.71 | 385,384, $0.657 | −40.9% | −7.5% | 86.5 → 76.2 s | 10.7 → 6.0 | valid ranges 3/3; PSA page absent in 1 of 3 answers (3/3 in the other arms) |
| [Meeting question (fi)](claude/meeting-plugin-2026-12-09-windows/README.md) | 361,313, $0.49 | 156,821, $0.319 | −56.6% | −34.6% | 56.3 → 46.9 s | 7.0 → 3.3 | all three cases covered (keyword screen) |

All 12 runs loaded the skill and ran Doktimoi although the prompt does not name it; none
used the bare `doktimoi` launcher (the agents ran it through `node` and the script path),
so on Windows the launcher and its hook approval did not deliver the result. This is 0.17.0:
0.17.1 enables the launcher on Windows for the Bash tool and says so in the session text, which
`plugin-smoke.mjs` checks but these runs do not. Against the
Doktimoi arm that names the skill the plugin arm used fewer tokens on three tasks and more on
the Kubernetes review (437,654 against 326,401, with 6.7 rounds against 5.7). Two accuracy points are not a tie: the Kubernetes
answers all miss the StatefulSet feature gate and the line-1008 countdown (12/18 against 13
and 14 in the file-tool and Doktimoi arms, within the spread of three runs), and only one of
the three held-out answers says the Pod Security Admission page is absent from the corpus.
Not checked: whether each claim is supported by the cited passage, and the plugin eval suite.
Not rerun: the 0.15.15 before-and-after comparison of the plugin arm (R1); the macOS results
below remain the only before-and-after measurement.

### SKILL.md ablation (R3)

Does any block of SKILL.md fail to earn its tokens? Seven variants of the 0.17.0 skill, each
without one block, ran three times on the Kubernetes review and the receipt question
(`--arm batch-doktimoi`, Claude Code 2.1.340, Windows, 9 December 2026, 42 runs), against the
Doktimoi arms of the [Kubernetes](claude/kube-2026-12-09-windows/README.md) and
[receipt](claude/receipts-2026-12-09-windows/README.md) runs above (B0). The four blocks that the
macOS ablation found removable are already gone from the skill. A unit stays if removing it lowers
accuracy or raises tokens by 5% or more on either task.

| Block removed | Kubernetes tokens | vs B0 | Qualifiers | Receipt tokens | vs B0 | Exact answers |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| none (B0) | 326,401 | — | 13/18 | 197,974 | — | 3/3 |
| `query-rule` | 452,373 | **+38.6%** | 13/18 | 210,119 | +6.1% | 3/3 |
| `scope` | 358,613 | +9.9% | 14/18 | 209,989 | +6.1% | 3/3 |
| `records` | 419,048 | **+28.4%** | **12/18** | 291,865 | **+47.4%** | 3/3 |
| `read-and-stop` | 412,727 | **+26.4%** | **12/18** | 210,041 | +6.1% | 3/3 |
| `reading` | 375,067 | +14.9% | 13/18 | 195,505 | −1.2% | 3/3 |
| `citation` | 383,629 | **+17.5%** | **12/18** | 226,312 | +14.3% | 3/3 |
| `shell` | 420,815 | **+28.9%** | 15/18 | 300,710 | **+51.9%** | **2/3** |

Every unit stays: removing it raised tokens by 5% or more on at least one task, and four of the
removals also lowered a check by one (`records`, `read-and-stop` and `citation` on the Kubernetes
review, `shell` on the receipt question). The closest calls are `scope` (+9.9% and +6.1%) and
`reading` (+14.9% on one task, −1.2% on the other): the three B0 Kubernetes runs themselves span
283,146 to 350,455 tokens, so a single variant's mean moves by about that much by chance. Two
removals scored above B0 on the Kubernetes screen (`scope` 14/18, `shell` 15/18), which is also
within the spread of three runs. Pass 2 (held-out review and meeting question) and the confirm
step exist to find removal candidates; with none, they were not run. Not checked: claim support
inside the memos, rounds per variant, and the held-out review and the meeting question without
each block. **SKILL.md is unchanged.** The variant run folders were committed once as evidence
([commit a331d98](https://github.com/miika1006/doktimoi/tree/a331d98c78d3c7c861dedb59ba637a8793918473/benchmarks/claude),
`ablation-kube-*` and `ablation-receipts-*`) and then deleted; the `removedRuns` lists of the two
B0 `summary.json` files name that commit.

### Sub-agent pilot (R7)

Can a cheaper retrieval sub-agent lower the model-weighted cost? One run of the Kubernetes review
with `--arm batch-subagent`: the main agent (`claude-opus-5-5`) may not read the documents and
delegates every search to a `doktimoi-retriever` sub-agent on Haiku, which must return verbatim
`EXCERPT` blocks. Doktimoi 0.17.0, Claude Code 2.1.340, Windows, 9 December 2026
([run folder](claude/pilot-subagent-2026-12-09-windows/README.md)).

| Arm | Total tokens | Cost | Screened qualifications |
| --- | ---: | ---: | ---: |
| [Batched Doktimoi 0.17.0](claude/kube-2026-12-09-windows/README.md), mean of 3 | 326,401 | $0.641 | 13/18 (4.3 of 6 per answer) |
| Sub-agent pilot, 1 run | 928,720 (**+184.5%**) | $0.816 (**+27.3%**): Opus $0.763 + Haiku $0.053 | 4/6 |

**Negative result.** The stream format works (the audit saw 5 sub-agent calls, 28 Doktimoi
commands and none from the main agent, and `modelUsage` lists both models), but the sub-agent
returned five times without any `EXCERPT` block, so no excerpt was verified, and the same task cost
2.8 times the tokens and 27% more money. The answer has ten sections and valid citation ranges and
misses the line-1008 countdown (as every answer does) and the StatefulSet feature gate (missing
from two of the three Doktimoi answers). The full 12-run step was not run, and orchestration stays undocumented. Not checked:
more than one run, the other three tasks, and whether the sub-agent left out relevant passages.

### Other tasks

Three alternating pairs each, neither arm with a batching instruction.

| Task | Arm | Total tokens | vs control | Agent time | Cost | Model rounds |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [Held-out batch platform](claude/heldout-2026-12-09-windows/README.md) | Read/Grep/Glob control | 651,935 | — | 86.5 s | $0.71 | 10.7 |
| | Doktimoi 0.17.0 | 431,301 | −33.8% | 78.2 s | $0.71 | 6.3 |
| [Meeting question (fi)](claude/meeting-2026-12-09-windows/README.md) | Read/Grep/Glob control | 361,313 | — | 56.3 s | $0.49 | 7.0 |
| | Doktimoi 0.17.0 | 202,157 | −44.0% | 53.9 s | $0.41 | 4.3 |

On the held-out review the token saving did not become a cost saving ($0.707 against $0.710):
Doktimoi wrote more to the prompt cache (55,000–63,000 tokens per run against 46,000–51,000),
and its third run cost more than any control run. Two of the three control answers cite a
range without naming a file, which the checker cannot resolve; all three Doktimoi answers
pass it. One Doktimoi run had a denied call (`cat` of a corpus file) and three empty searches.
On the meeting question all six answers cover the rolling update, the node drain and the node
failure (a keyword screen and a spot check, not line by line); the agent-time saving is 4%.

The newest comparison with other tools is [GNO 2.24.0, ripgrep-all and bm25s on Linux](claude/gno-2027-01-01-linux/README.md), cut short with one run of GNO on each of four tasks and two runs of the others on three or four. The same day: [QMD 2.9.0 on Linux](claude/qmd-2027-01-01-linux/README.md), five runs on each of five tasks with its keyword search, and two or three with all its features on.

The [pre-registered comparison](claude/prereg-2026-12-10-windows/README.md) with ripgrep-all,
rgx, Recoll, QMD, bm25-search and bm25s on 0.17.1 was stopped after one run per arm on one to
three held-out corpora (19 runs with its [pilot](https://github.com/miika1006/doktimoi/tree/1f22736b/benchmarks/claude/prereg-pilot-2026-12-10-windows)):
every alternative used 1.3 to 5.7 times Doktimoi's tokens, so the remaining runs were not made
and the pre-registered claim is untested. Doktimoi gave one wrong value on fi-law (fl-20) that
every other arm got right. The older
[competitor comparison](claude/competitors-2026-11-16/README.md) (QMD, Meme, QMD
Search, library-docs, GBrain and doc-search on the production task) is incomplete and
discontinued. Checks on this
machine for 0.17.0: [357 tests, 351 passed, 0 failed, 6 skipped](claude/tests-0170-windows.log)
and `validate-retrieval.mjs` 20/20; `plugin-smoke.mjs` passed its answer checks but failed the bare-launcher check and its cleanup on Windows. On the 0.17.1 working tree `plugin-smoke.mjs` passes all 17 checks on Windows. For 0.15.7 the
[passage retrieval checks](claude/retrieval-0157-2026-11-30-windows/README.md).

## Claude Code, macOS

Doktimoi 0.16.0, Claude Code 2.1.332, `claude-opus-5-5` at medium effort, macOS 26.6.2
(Apple silicon), Node 26.13.0, 7 December 2026, means of three runs per arm in the same clean
setup as on Windows. "Without" is batched file tools where the task ran the batched study,
otherwise ordinary file tools. The Doktimoi arms ran with the SKILL.md shortened after the
ablation (R3, `63d3ea7`), in their own folders; the controls are linked. The Windows 0.17.0
ablation of the blocks that remained is [above](#skillmd-ablation-r3).

| Task | Without Doktimoi | With Doktimoi 0.16.0 | Tokens | Cost | Rounds | Accuracy |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| [Kubernetes production review, batched file tools](claude/kube-2026-12-07-macos/README.md) | 751,428 | 429,161 | −42.9% | −12.0% | 13.3 → 7.3 | **14/18 with, 15/18 without** |
| [Receipt question, batched file tools](claude/receipts-2026-12-07-macos/README.md) | 323,597 | 299,013 | **−7.6%** | **+17.2%** | 8.3 → 6.5 | 3/3 exact both (one Doktimoi run failed the audit) |
| [Held-out batch-platform review](claude/heldout-2026-12-07-macos/README.md) | 1,159,883 | 360,671 | −68.9% | −28.3% | 21.3 → 6.3 | valid citations and PSA gap in all six |
| [Meeting question (fi)](claude/meeting-2026-12-07-macos/README.md) | 335,060 | 175,253 | −47.7% | −19.5% | 7.3 → 4.3 | all six cover the three cases |

Against ordinary file tools the Kubernetes review saved 65.5% (1,244,215 tokens, 15/18) and
the receipt question 10.5% (334,093 tokens, 2/3 exact). Two results are negative. The
Kubernetes Doktimoi arm met one condition fewer than either control (one run dropped the
StatefulSet gate; 0.15.7 on Windows also met 14/18). The receipt question saved little
and cost more: the macOS controls answered it in about 8 rounds, and every Doktimoi run spent a
round listing the folder with `find` before `files`.

SKILL.md ablation (R3, evidence in `a08fbe2`): eleven variants, each without one block, ran
three times on the Kubernetes review and the receipt question. Removing the results-format
bullet, the `--mode exact` bullet, the feature-planning pointer or the "When the folder does
not say" section cost no accuracy, rounds or tokens; every other block did, on at least one
task. Without those four blocks, and with "up to 6 questions per call, every call you can
write in one message" instead of "3–4 per call", the body fell from 1,248 to 936 tokens
(target 900). Against the same tasks with the longer skill: held-out −30%, receipts −5%,
meeting −5%, Kubernetes +21% (its runs spread from 355k to 528k tokens), accuracy equal.

## Claude Code plugin arm, macOS

The development branch against 0.15.15 as a real plugin: hooks, the Skill tool and
`bin/doktimoi` live, and a prompt that does not name doktimoi. `claude-opus-5-5` at medium
effort, macOS 26.6.2, Node 26.13.0, 7 December 2026, means of three runs per arm. The branch
ran at `a39e54f` (version string still 0.15.15, Claude Code 2.1.326) except the held-out
review, rerun with the shortened SKILL.md (`63d3ea7`, Claude Code 2.1.332). The 0.15.15 runs
were removed after the decision and are in `c9584d8`.

| Task | 0.15.15 | Branch | Tokens | Cost | Rounds | Accuracy |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| [Kubernetes review, batched](claude/kube-plugin-after-2026-12-07-macos/README.md) | 443,150 | 420,131 | −5.2% | −8.8% | 7.3 → 6.3 | 13/18 branch, 12/18 before |
| [Receipt question, batched](claude/receipts-plugin-after-2026-12-07-macos/README.md) | 231,642 | 218,369 | −5.7% | −1.5% | 6.0 → 5.7 | 3/3 exact both |
| [Meeting question (fi)](claude/meeting-plugin-after-2026-12-07-macos/README.md) | 197,204 | 164,246 | −16.7% | +4.4% | 4.7 → 3.7 | all six cover the three cases |
| [Held-out review](claude/heldout-plugin-2026-12-07-macos/README.md) | 399,478 | 439,195 | **+9.9%** | **+14.4%** | 7.0 → 7.0 | valid citations in all six; PSA gap named 3/3 both |

Every branch run searched in its first round and loaded the skill unprompted. The held-out
review got more expensive: at `a39e54f` it used 510,881 tokens (+27.9%), and a same-day bisect
tied the extra follow-up calls to `4120f05`, whose "3–4 questions per call" made agents send
serial rounds. The shortened SKILL.md brings it to 439,195, still 9.9% above 0.15.15 (runs on
this task spread by about ±150k tokens). The T4 stop rule did not shorten the search for
absent pages on either task; the shortened SKILL.md no longer teaches it.

## Codex, macOS

The macOS runs, on Doktimoi 0.14.4–0.14.7 in November 2026,
predate v1 requests, `files`, the record field labels and the own SQLite index, so they do not
describe the current version. Against batched file tools, batched Doktimoi used 13.1% and 5.3%
fewer tokens on the two Kubernetes reviews and 25.3% and 43.6% more on the Finnish archive
decision and the English receipt comparison. The runs, answer review and version evidence stay in
[codex/mac-2026-11-22](codex/mac-2026-11-22/README.md) and
[codex/skill-comparison-2026-11-15](codex/skill-comparison-2026-11-15/README.md).

Text in pictures and scanned pages: [the present reader against the earlier one](ocr/2026-12-24/README.md). An assessment
of the document converters from November 2026 is in [ocr/converters.md](ocr/converters.md).

Index and search cost at 1,000 and 10,000 files: [scale test](scale/README.md). Every planted fact stayed in the top three results; background-server searches took 1.9 ms and 13.9 ms (median).

## Tasks and corpus

[task.md](task.md) asks for a 900–1400-word production-design review of ten interacting
Kubernetes topics with cited source ranges, separating guarantees, configuration,
prerequisites and unknowns. [heldout-task.md](heldout-task.md) is a second ten-question
review (a multi-team batch platform) written after all workflow changes.
[meeting-question.fi.md](meeting-question.fi.md) is one Finnish meeting question; the
ten-section checker does not apply to it. Select a task with `--task PATH`; the runner
records its hash.

The [example corpus](../examples/kubernetes/README.md) holds 409 unchanged Kubernetes
v1.32 Markdown files (8,513,875 bytes) with pinned revision, license and SHA-256 hashes.
Linked shorter pages and images are intentionally absent. The [second corpus](finnish-dispatch/README.md) contains 441 Finnish sources including Word, Excel and scan images. It has an exact answer key and a separate bilingual passage lookup test.

## Measurement

- Use a fresh process, session and unindexed copy of the same pinned documents
  for each run. Prepare the index in the treatment copy only. Alternate which
  arm goes first. Check the [host preflight](run-guide.md#p-preflight)
  separately on each operating system, including Linux under WSL. Keep
  personal instructions, memory, installed skills and unrelated hooks out of
  both arms throughout the measurement and interview.
- Both hosts give ordinary file controls only the document location and task.
  They receive no examples of search commands or advice on grouping calls.
  The explicit skill arm also receives the path to the checkout's
  `SKILL.md`, the index state and runtime instructions. The task text is the
  same. Save its hash. Keep the answer key out of the measured prompt.
- Codex runs with installed plugins, automatic skill discovery and hooks
  disabled in both arms. The explicit skill comparison measures the checked-out
  skill and CLI. `--session-context` supplies startup guidance as a separate
  experiment. Keep prompted batching and competitor configurations separate
  from ordinary file comparisons. Competitor runs use the configured skill,
  commands and targeted reads for each tool.
- Check actual session context after tool calls as well as at startup. Saved
  prompts and shell output alone cannot establish what reached the model.
  Older results retain their original conditions, including any tool examples.
- The plugin arm (Claude Code only) runs this checkout as a plugin (`--plugin-dir`). Its
  hooks, the Skill tool and the `bin/doktimoi` launcher are live, and the allow-list,
  denies and limits are the Doktimoi arm's. The prompt names the prebuilt index but not
  doktimoi or SKILL.md, so the session context must lead the agent to the skill, as it
  would for a user. The audit counts Skill loads, launcher commands (only the hook can
  approve them) and refused calls. Results: [plugin arm, macOS](#claude-code-plugin-arm-macos) and
  [plugin arm on mixed-notes, Windows](#plugin-arm-on-mixed-notes) and
  [plugin arm on the four tasks, Windows](#plugin-arm-on-the-four-tasks).
- **Total tokens = provider input + output.** Cached input is part of input and counted
  once; reasoning is part of output. Index building is timed separately, never in agent time.
- Keep prompts, answers, raw events, stderr, timings and hashes in a private
  directory outside the checkout. The audit checks tool use and successful
  retrieval. Inspect failed or denied calls, unexpected instructions, truncated
  output and empty searches separately. Only reviewed project evidence belongs
  in this repository.
- With `--debrief`, the runner resumes each treatment after recording tokens
  and the final answer. It supplies the key and recorded calls and saves the
  reply separately. Verify suggestions against the trace, then test them on
  independent material. Interviews do not count toward the measured totals.

## Correctness

[validation-queries.json](validation-queries.json) defines 20 expected passages;
[validate-retrieval.mjs](validate-retrieval.mjs) checks they are in the top ten lexical hits
and that exact-mode lines and reads match the originals. It also checks all 20 questions
in v1 groups of three, with a final group of two. A passage must belong to the question,
come from the expected source and contain the expected phrase. A `partial` status alone
never counts as a hit. Legacy lexical hits use source and phrase only. For the termination
clock this can select the identical text at line 1701 under EphemeralContainer. The legacy
exact check requires both occurrences. The v1 checks also require a citation covering
line 1008 under Container, either directly or through a verified parallel reference.
`--contract v1` checks individual v1 answers in place of legacy search.
`--group-size N` sets the number of questions sharing each v1 call. With `--contract v1`,
an explicit `--budget N` applies to the whole call, including grouped calls. Without that
option the normal per-call defaults apply. `groupedTokens` counts each shared output once.

Run both tight-budget checks from the repository root.

```sh
node benchmarks/validate-retrieval.mjs --contract v1 --group-size 20
node benchmarks/validate-retrieval.mjs --contract v1 --group-size 3 --budget 1600
```

The first shares 6,000 tokens and 20,000 bytes across 20 questions. The second uses
seven requests, each limited to 1,600 tokens and 20,000 bytes. Both require the
expected text and its citation in the first response to each question. A hit can
still be partial when other matching evidence was left out. A downstream answer
may need another read to verify a condition.

To check whether position or neighbouring questions affect the result, run
`node benchmarks/validate-retrieval.mjs --contract v1 --group-size 7 --rotations 7`.
Repeat with group sizes 4, 5 and 6. Each rotation moves the first question to
the end before regrouping. Seven orders of 20 questions give 140 grouped checks
per size, with the original order first. These are repeated checks of the same
facts. The individual check still runs once per question. Compare `groupedPassed`
with `groupedTotal` and inspect the zero-based `offset` on any missed item.
`budget` describes individual checks. `groupedBudget` distinguishes the default
from an explicit cap, and `groupedCaps` lists each call's effective token limit
in order. An explicit cap can yield different excerpts even at 6,000 tokens.
When several strong prose matches compete for space, v1 can select close
matches first in both cases. An explicit budget allows more surrounding
context to fill each share. Check the full-cap case separately with
`--contract v1 --group-size 4 --budget 6000 --rotations 20`, then repeat
with group sizes 5, 6 and 7.

A missed phrase makes the check fail even when a continuation points to it.
For example, some groupings leave the additive network policy rule out of
the first response. The suggested read of lines 53–81 includes it on line 75.
Compare the same offsets, budgets and source lines on both checkouts. Use
other corpora and paired runs to assess answers and total provider tokens.

On 0.15.7
([retrieval checks](claude/retrieval-0157-2026-11-30-windows/README.md)) lexical and auto
mode (lexical first, meaning only when no passage has every term) scored 20/20 at the
same cost and hybrid 19/20: semantic fusion can demote precise lexical evidence. On the
bilingual Finnish-archive lookups auto found 5/8 passages against 4/8 lexical and 2/8
hybrid. [check-answers.mjs](check-answers.mjs) checks the structure of each
Kubernetes memo and validates its cited ranges, including consecutive inline
ranges such as `guide.md:10-15`, `18-22` for one source. It also reports how
many of the 20 retrieval phrases occur in the cited ranges (`citedPhrases`)
and which of six qualifier passages need a closer look
(`qualifierReferencesForReview`). These diagnostics apply equally to both
arms. A memo can rely on another valid source or cite a passage without
stating its condition. Check the answer itself with the
[qualifier screen](claude/qualifier-check.mjs) and the [review rubric](codex/quality-review.md).
The diagnostics do not change the score or the token gate.

## Reproduce

Run the local checks first.

```sh
npm ci --prefix plugin/skills/doktimoi
node --test
node benchmarks/validate-retrieval.mjs
node benchmarks/corpora/make-task.mjs --check
```

For a live comparison, sign in with a clean profile and follow the
[preflight](run-guide.md#p-preflight) for the selected host. The Bash example
uses a bundled question set. Set `MODEL` to an available Codex model and
`RESULTS` to a new absolute directory outside the checkout. Running it uses
the selected provider.

```sh
CORPUS=benchmarks/corpora/mixed-notes
node benchmarks/agent-benchmark.mjs --agent codex --model "${MODEL:?set MODEL}" --effort medium \
  --corpus "$CORPUS" --task "$CORPUS/task.md" --retrieval lexical \
  --arm both --pairs 5 --debrief --output "${RESULTS:?set RESULTS}"
node benchmarks/check-token-pairs.mjs 5 "$RESULTS"
node benchmarks/corpora/check-answers.mjs "$CORPUS" "$RESULTS"
node benchmarks/debrief.mjs "$RESULTS"
```

Check the citations, conditions, units and missing answers in **both** arms.
Use a fresh directory for each model, task and operating system. For new
material, freeze the source manifest and key before measuring. Include
invented names, conflicting editions, exceptions and genuinely absent facts
when these are relevant to the task. Test a separate collection that did not
suggest the change. The [run guide](run-guide.md#debriefs) covers Claude Code
and Codex interviews.

Use `--arm batch-study` (either agent) for the three-arm batching comparison and `--arm batch-doktimoi` to rerun its Doktimoi arm, `--arm plugin` (Claude only) for the plugin arm, or `--arm batch-plugin` for the plugin arm with the batching prompt that `batch-doktimoi` uses. Use `--task PATH` for another task, `--competitor CONFIG --arm
competitor` for a competitor and, with consent to a local model, `--retrieval hybrid
--prepared DIR` for a prepared semantic index, or `--retrieval auto --prepared DIR` (the prompt
names no mode; the audit records each auto search's fallback; auto never embeds by itself).
`--arm subagent` or `batch-subagent` (Claude only) delegates retrieval to a sub-agent on
`--subagent-model` (default `haiku`) and reports tokens per model. `--corpus
benchmarks/corpora/NAME --task benchmarks/corpora/NAME/task.md` runs a held-out corpus, graded
with `node benchmarks/corpora/check-answers.mjs benchmarks/corpora/NAME DIR`.
Some corpora keep only addresses and hashes: run `node benchmarks/corpora/fetch-docs.mjs benchmarks/corpora/NAME`
first. `--prepared DIR` also takes a folder indexed without vectors, which saves reading scanned pages before each run.
`--offline-replay exclude` keeps a folder out of the offline metric's replay.
`--resume` requires matching settings and hashes, a passing audit and any
expected interview for each completed treatment. Preserve the original
evidence. Follow the [retention rules](../AGENTS.md#benchmarks) when replacing
an archived comparison.

The agent runs (plugin arm before and after, same-day reruns, SKILL.md ablation, auto mode,
sub-agent orchestration) are listed in order, with their checks, in the
[run guide](run-guide.md), which starts with what the 0.17.0 redo covered.

## Limits

Pair counts and task types vary across studies. Caches, provider latency and
model versions can change between runs. Older prompts can influence the file
control's choice of tools. File counts alone cannot predict savings. A focused
search for a known string may take one round even in a large collection.
The synthetic Finnish archive has legible scans and a searchable shipment
name. Other layouts, ambiguous requests or noisy OCR can give different results.
