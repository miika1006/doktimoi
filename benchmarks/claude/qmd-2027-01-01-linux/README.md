# QMD against Doktimoi 0.22.1, Claude Code on Linux

**Status: the rules of the first series were written before any run, those of the second (QMD with its models) while the first was
under way and before any run of its own.**

The owner asked for a comparison with [QMD](https://github.com/tobi/qmd), the best-known document search for agents, on every
text task of the benchmark set, and decided that the results are published whichever way they fall.

## What is compared

- **Doktimoi** 0.22.1 as a plugin with its hooks (`measured-commit.txt`). The prompt does not name it.
- **QMD** 2.9.0 (`aa247d0`), **keyword search only**: `qmd search`, `get`, `multi-get`, `ls`. The prompt names the project's own
  skill and its commands. Its search with local models is the second series below.
- **Tasks:** the Kubernetes review (409 Markdown files), Finnish statutes, mixed Finnish and English notes, Node.js and Go
  documentation. QMD also gets Go's 36 HTML pages, which its default setting would leave out.
- **Left out:** PDF and Office files, receipts and open-data tables. QMD indexes text files and cannot read them.
- **Runs:** five of each tool on each task, 50 in all, in turns, three at a time. Claude Code 2.1.358, Opus 5.5 at medium effort.
  **Correction:** these rules said Opus 5.6 when the runs began. The run script did not name the model, so the runner's default, Opus 5.5, was used for
  both tools. Found in the fifth round. The two tools are comparable with each other, but not with the Opus 5.6 tables of 0.22.0.
  Each run starts in a fresh folder without personal settings, memory, other plugins or MCP servers.

**What differs besides the search.** QMD's arm is told its tool and must read the skill, which costs it a round but leaves no doubt
what to use. It may read files with Claude's `Read` tool, and may not use loops, pipes or other content searches. Times are not
reported, because three runs share the computer.

## Is this how QMD is meant to be used?

Partly. QMD is made for what these tasks ask: an agent that finds and reads Markdown documentation on the same computer, with the skill used here.
Keyword search is one of its supported modes, and the one its skill names for exact words and for computers where the models do not run. **The skill's default
is another one:** structured `qmd query`, which joins keywords and meaning, and reranks the results with a model. The first series therefore measures QMD's
lighter mode, so a second one measures the default:

- **QMD with everything on:** planned as five more runs on each task, 25 in all; 13 were made (see the results). Query expansion, vectors and the reranker with the standard models
  and settings, 40 candidates, as `qmd query` does by itself. Every folder gets a one-line `context` description, which QMD's README calls its key feature.
  The agent may use `qmd query`, `qmd search` and `qmd vsearch`, and is told to start every question with a structured `qmd query`. The index with vectors is made beforehand
  and copied to each run. Commands may take ten minutes instead of two, because the reranker is slow without a GPU,
  and the runs are made one at a time.
  The first draft of these rules left the reranker and the descriptions out. The owner asked for all features before any run was made.
- **Instruction changed after a pilot.** The first instruction only said that the skill's recommendations hold, and warned that a `qmd query` can take minutes. The
  first run (`pilot-kubernetes-semantic/`, 996,417 tokens) then made one `qmd query` and 25 keyword searches, and the second, stopped early on the statutes, had made only keyword
  searches. That would have measured the first series again. The warning is an effect of this computer, so the agent is now told that time does not matter and to
  start with the default mode. Neither run counts. The answers were not looked at before the change.
- **A fault in the rule check.** The pinned runner calls a `qmd query` whose `$'...'` text holds an apostrophe a violation. Found in the first run and corrected in the
  repository, not in the running series. `summary.json` keeps the first verdict; the results use the commands checked again with the corrected code.
- It is compared with the same Doktimoi runs as the first series, by the same rules. Doktimoi's open answers are read again among QMD's, so that the tool stays hidden; the first verdict stands. Doktimoi's own optional semantic search stays off.
- **Slow searches can raise QMD's price, not its tokens.** A reranked query takes 25 to 70 seconds here, and longer when an agent starts several at once. If the
  provider's prompt cache expires meanwhile, the text is paid for again at the full price. Costs of this series are therefore an upper limit for a computer with a GPU. An agent may
  also turn the reranker off itself; how often that happened is reported.
- Not covered: QMD as an MCP server, which runs the same search, metadata filters (these documents carry no QMD metadata) and its splitting of source code.
  Doktimoi's counterpart of `context` (`.doktimoicontext`) is not used, which favours QMD.

## Rules

1. **Tokens:** total and median of the five runs on each task, cached input counted once, and the list-price cost. A tool uses fewer on a task only
   when both the total and the median are lower. Otherwise the task is called even.
2. **Accuracy:** the checker of each task for both tools. Every item it does not confirm is read by hand without seeing the tool. Kubernetes:
   the six conditions of `qualifier-check.mjs`, 30 for each tool, unconfirmed ones read by hand.
   A difference of one or two items on a task is within the spread between runs and is not called a difference.
3. **All runs count.** A run that broke the isolation rules stays in the tables and is named, with the totals without it beside them. A run cut off by a
   usage limit before its answer is made again. So is one cut off by a restart of the computer: node-api, second series, run 1. Cut off by the usage limit and made again: node-api, second series, run 2.
4. Nothing is changed or tuned after the first run. Each item QMD got right and Doktimoi did not is named.

**Known limits.** One agent, one model, one operating system, and about 25 questions in one task, which is more than most people ask at once. The
judge is the session that maintains Doktimoi. Doktimoi was developed with these tasks in sight, QMD was not.

## Results of the first series: QMD's keyword search

Means of five runs. Tokens count cached input once. Cost is the list price.

| Task | Tool | Tokens, mean | Median | Cost | Rounds | Items right |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Kubernetes review | **Doktimoi** | **186,511** | 211,133 | **$0.569** | 4.6 | 29/30 |
| | QMD keyword search | 1,079,416 | 1,088,244 | $0.965 | 22.2 | 27/30 |
| Finnish statutes | **Doktimoi** | **254,841** | 245,915 | **$0.766** | 5.0 | 130/130 |
| | QMD keyword search | 1,752,325 | 1,641,733 | $1.279 | 25.6 | 130/130 |
| Mixed notes | **Doktimoi** | **166,257** | 177,466 | **$0.581** | 3.8 | 120/120 |
| | QMD keyword search | 699,013 | 660,862 | $0.810 | 13.4 | 120/120 |
| Node.js docs | **Doktimoi** | **141,080** | 144,612 | **$0.442** | 3.8 | 125/125 |
| | QMD keyword search | 748,449 | 757,496 | $0.768 | 18.4 | 124/125 |
| Go docs | **Doktimoi** | **164,010** | 162,407 | **$0.488** | 4.2 | 120/120 |
| | QMD keyword search | 737,748 | 726,664 | $0.754 | 17.0 | 120/120 |

- **Tokens:** Doktimoi used 76 to 86% fewer on every task, and its most expensive run used fewer than QMD's cheapest run of the same task.
  **Cost** was 28 to 42% lower. The gap is smaller because most of QMD's tokens were cached input, which is cheap.
- **Accuracy: no difference.** Doktimoi had 524 of 525 items and QMD 521. No task differs by more than two items, which the rules do not call a difference.
  There is no item that QMD got right in more runs than Doktimoi did.
- **What was missed:** the feature gate behind a StatefulSet's volume deletion policy (Kubernetes, Doktimoi run 2, QMD runs 1, 2 and 5), and the URL class's
  port for `ftp`, which QMD's run 1 called undocumented (Node.js).
- **Where QMD's rounds go:** its agents asked one question per command, on average 36 to 87 tool calls in a run depending on the task, and read files in several pieces. Keywords also match
  inflected Finnish words poorly.

**Runs that broke the isolation rules.** Three QMD runs used a small `grep` in a file they had already found: Kubernetes 1, mixed notes 1 and Node.js 4.
Without them QMD's means are 1,159,624, 676,444 and 746,187 tokens, which changes no conclusion. All Doktimoi runs kept the rules.

**How the answers were judged.** The checkers left 242 answers open. They were read without the tool's name and the verdicts written before the key was opened
(`review/`). Eight were counted right although they leave out a side condition of the reference (`review/borderline.json`): two of Doktimoi's and six of QMD's.
Counted wrong, they make it 522 against 515. The Kubernetes screen flagged 11 conditions, read by hand with the tool's name visible. Seven are in the answer in other
words, or cited from another page than the one the screen accepts: Doktimoi run 4 (not-ready Pods count as 0%) and runs 2, 4 and 5, and QMD runs 1, 3 and 4
(the countdown includes `preStop`).

These runs used Opus 5.5, so they cannot be set beside the file-tool runs of 0.22.0, which used Opus 5.6.

## Results of the second series: QMD with everything on

**Stopped after 13 of 25 runs.** The owner ended it on 1 January 2027, after seeing the token figures of the runs so far, because the difference was plain.
The answers had not been judged then. Three runs each on Kubernetes, the statutes and the notes, two each on Node.js and Go. An unfinished Node.js run is not counted.
Doktimoi's figures are its five runs of the first series.

| Task | QMD's runs | QMD, mean tokens | Median | Cost | Rounds | Items right | Doktimoi, mean tokens | Doktimoi's change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Kubernetes review | 3 | 1,311,515 | 1,230,197 | $1.116 | 23.7 | 17/18 | 186,511 | −86% |
| Finnish statutes | 3 | 2,219,358 | 2,350,705 | $1.689 | 27.3 | 78/78 | 254,841 | −89% |
| Mixed notes | 3 | 1,082,487 | 1,121,386 | $1.067 | 17.7 | 72/72 | 166,257 | −85% |
| Node.js docs | 2 | 1,091,723 | (two runs) | $1.084 | 21.0 | 50/50 | 141,080 | −87% |
| Go docs | 2 | 1,477,231 | (two runs) | $1.262 | 25.0 | 48/48 | 164,010 | −89% |

- **Tokens:** QMD's cheapest run of each task used 4.2 to 6.6 times as many as Doktimoi's most expensive one. Against QMD's own keyword search the means are 22 to 100% higher, but
  some runs overlap on every task except Go, so with two or three runs that is an indication, not a result.
- **Accuracy: no difference.** QMD had 265 of 266 items. The one missed is again the feature gate behind a StatefulSet's volume deletion policy (Kubernetes run 2).
- **The models were used:** on average 20 `qmd query` a run, none with the reranker turned off, 8 keyword or vector searches and 15 `qmd get`. A run took 7 to 34 minutes without a GPU.
- **Why more tokens:** the searches are still one command each. An agent rereads its whole conversation every round, and the answers of `qmd query` are longer. In the first series both tools put nearly
  the same text on the screen (statutes: 107,000 characters for Doktimoi, 140,000 for QMD), but QMD's agents took 26 rounds for it and Doktimoi's 5.
- **A query that QMD refuses:** the Finnish spelling `v1 -rajapinnat` ends a `vec:` or `hyde:` line with an error, because a hyphen after a space means exclusion. The agent asked again.
- **Isolation rules:** one QMD run broke them, with one `grep` in a file it had found (Node.js 1). The other violations in `summary.json` are the fault in the rule check described above.
- **How the answers were judged:** 174 open answers of both tools read without the tool's name (`review-semantic/`), none wrong. Answers of Doktimoi read in both series got the same verdict. Five leave out a side
  condition (`borderline.json`): three of Doktimoi's and two of QMD's. Kubernetes was read by hand with the tool's name visible: run 3 has both points that the screen flagged.

**Not measured:** single questions, where QMD needs few rounds and the gap should be much smaller, a computer with a GPU, and which tool ranks the right passage higher.

## To make the runs

```sh
node benchmarks/claude/qmd-2027-01-01-linux/run.mjs prepare WORK   # checkout, packages, QMD, Claude Code; no agent
node benchmarks/claude/qmd-2027-01-01-linux/run.mjs run WORK       # the same command goes on after a stop
# The second series, with QMD's three standard models in WORK/models under the names in run.mjs:
node benchmarks/claude/qmd-2027-01-01-linux/run.mjs prepare-semantic WORK
node benchmarks/claude/qmd-2027-01-01-linux/run.mjs run-semantic WORK
```

`WORK` is a folder outside the repository.
