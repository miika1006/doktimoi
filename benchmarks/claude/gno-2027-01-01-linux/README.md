# GNO, ripgrep-all and bm25s against Doktimoi 0.22.1, Claude Code on Linux

**Status: rules written before any run. No results yet.**

The owner asked for a comprehensive comparison with [GNO](https://github.com/gmickel/gno), by the same idea as [the one with QMD](../qmd-2027-01-01-linux/README.md): the tool
set up as its authors intend, with all its features. The owner also set when to stop: when the difference is clear after many comparisons. If GNO is better, find out why.
A small test of [ripgrep-all](https://github.com/phiresky/ripgrep-all) and [bm25s](https://github.com/oaustegard/claude-skills) on the current version was added the same day.
Results are published whichever way they fall.

## What is compared

- **Doktimoi** 0.22.1 as a plugin with its hooks, keyword search only. The prompt does not name it.
- **GNO** 2.24.0 (`03a84d9`), the closest competitor: local keyword search, search by meaning and both together over Markdown, PDF, Word, Excel and PowerPoint. Set up as its README says:
  - all four models of its default preset: vectors, query expansion, reranker and the one that writes answers
  - every folder embedded in full beforehand, and described with `gno context add`
  - the protocol that `gno agents install` puts into Claude's instruction file. GNO's skill, 52 kB, is loaded when the agent wants it, as in an ordinary installation
  - `gno query`, `search`, `vsearch`, `ask`, `context build` and the commands that read documents
- **ripgrep-all** 0.10.10 (`fce1a28`) and **bm25s** (skill `7b6b657`, package 0.3.18): two runs on each task below.

| Task | Files | Doktimoi's runs | ripgrep-all | bm25s |
| --- | --- | --- | --- | --- |
| Kubernetes review | 409 Markdown | five of the QMD comparison | yes | yes |
| Finnish statutes (`fi-law`) | 72 Markdown | five of the QMD comparison | yes | yes |
| Mixed Finnish and English notes | 358 Markdown | five of the QMD comparison | yes | yes |
| Node.js docs | 62 Markdown | five of the QMD comparison | | |
| Go docs | 95 Markdown, 36 HTML | five of the QMD comparison | | |
| PDF and Office (`pdf-office`) | 12 PDF, 2 Word, 2 Excel | new | yes | |
| Finnish course (`course-fi`) | 57 long Markdown | new | | |
| Finnish Word documents (`word-fi`) | 52 Word | new | | |
| Finnish PDF reports (`ely-pdf`) | 70 PDF | new | | |
| Working files (`business-office`) | 85 Excel, 59 Word, 53 PDF | new | | |

The reused runs were made the same morning with the same code of the plugin, Claude Code 2.1.358 and Opus 5.5 at medium effort, which all new runs use too. Each run starts in a fresh folder without
personal settings, memory, other plugins or MCP servers.

**Departures from GNO's defaults, all in its favour or needed here**

- `inferenceTimeout` is 20 minutes instead of 30 seconds. On this computer without a GPU the query expansion otherwise gives up.
- Searches may take 30 minutes instead of two and are not moved to the background, a run three hours instead of 15 minutes, and the agent is told that time does not matter. GNO's runs are made one at a time, and the building of its indexes pauses for them.
- `gno setup` refuses the Kubernetes folder because of file names such as `secret.md`. All folders are therefore added with `gno collection add` and `gno update`, which its README also shows.
- GNO has no adapter for HTML, so it does not see Go's 36 HTML pages, and no word forms for Finnish in its keyword search. Both are what the tool does by itself.

**Left out:** open-data tables in CSV and photographed receipts, which GNO does not read; GNO as an MCP server, which runs the same search; its memory, session archive and web pages, which are not document search.
ripgrep-all reads no Excel, and the two workbooks of `pdf-office` count against it. Doktimoi's `.doktimoicontext` and its optional search by meaning are not used.

## Rules

1. **Rounds.** One round is one run of GNO on all ten tasks and one of Doktimoi on the five without earlier runs. At least two rounds are made, at most five.
2. **Tokens.** Total of each run, cached input counted once, from Claude Code's own usage report. The tokens of GNO's local models are not counted for it or against it. On a task the difference is *clear* when every run of one tool used fewer tokens than any run of the other.
3. **When to stop.** After round two and after every later round: stop when the same tool is clearly cheaper on at least eight of the ten tasks, and the other does not have three or more right answers more over
   all tasks. Counted over the runs made so far, as shares when the numbers of runs differ.
4. **If GNO is better.** On a task where GNO is clearly cheaper, or misses clearly fewer items (three or more, as shares of five runs), both tools are brought to five runs on that task whatever rule 3 says, and the cause
   is looked for in the recordings: what each tool showed, in how many rounds, and what Doktimoi left out.
5. **Accuracy.** The checker of each task for every tool. Every item it does not confirm is read by hand without seeing the tool, Doktimoi's reused answers again among the others. Kubernetes: the six conditions of `qualifier-check.mjs`,
   unconfirmed ones read by hand. One or two items on a task are within the spread between runs.
6. **All runs count.** A run that broke the isolation rules stays in the tables and is named. A run cut off by a usage limit or a restart of the computer before its answer is made again.
7. Nothing is changed or tuned after the first counted run. If GNO's first run shows that the instructions keep it from being used as intended, as happened with QMD, the change and the reason are written here and the run is kept as a pilot.
8. The small test of ripgrep-all and bm25s is reported as what it is: two runs on a task show large differences only.

**Known limits.** One agent, one model, one operating system, and about 25 questions in one task, more than most people ask at once. The judge is the session that maintains Doktimoi. Doktimoi was developed with
the five text tasks and `pdf-office` in sight; the other four folders were kept apart until its added passages were finished. GNO was developed with none of them. Times are not reported, because runs share the computer.

## Making the runs

```sh
node benchmarks/claude/gno-2027-01-01-linux/run.mjs prepare WORK   # needs git, npm, Bun, Cargo, Python, curl, pandoc, poppler and ripgrep; 6 GB of models
node benchmarks/claude/gno-2027-01-01-linux/run.mjs index WORK     # GNO's vectors, about six hours on four processors
node benchmarks/claude/gno-2027-01-01-linux/run.mjs run WORK 2
node benchmarks/claude/gno-2027-01-01-linux/judge.mjs sheet        # then write the verdicts, before opening key.json
node benchmarks/claude/gno-2027-01-01-linux/judge.mjs result
```

## Pilot

**13:25, GNO's first run on `pdf-office`** is kept in `pilot-pdf-office-gno/` and not counted. It answered all 24 questions with 1.57 million tokens in 46 rounds. One full query took over ten minutes, because GNO's index building and
Doktimoi's picture reading used the same processor. Claude Code moved it to the background at its limit, and its end opened a second turn, which the runner rejects. Changed before any counted GNO run: index building
pauses while a GNO agent works, the limit is 30 minutes, and nothing goes to the background. What the agent is told about GNO is otherwise the same. The runs of the other tools that were made meanwhile count.

**About 14:55, GNO's runs stopped after two finished ones**, at the owner's word. Neither agent used `gno context build`, although the protocol names it for evidence from several documents.
GNO's README says that it halves the number of searches, so leaving it out would not test the tool at its best. The two runs show the tool as it behaves when installed by its README. They were
set aside then, and are back in the series as `pdf-office-gno-1/` and `mixed-notes-gno-1/`, see below.

What its bundles hold was then measured without an agent: eight questions of a folder asked as they are written, and how many of the needed places the answer contains.

| Call, `pdf-office` | Needed places held | Size of an answer |
| --- | ---: | ---: |
| `gno query -n 10` | 1 of 16 | 2.7 kB |
| bundle of 12,000, as the protocol and the README write it | 0 of 16 | 2.1 kB |
| bundle of 40,000 | 10 of 16 | 26.5 kB |
| bundle of 80,000 for four questions together | 7 of 16 | 42.2 kB |
| bundle of 60,000 for two questions together | 9 of 16 | 40.1 kB |

| Call, `mixed-notes` | Needed places held | Size of an answer |
| --- | ---: | ---: |
| bundle of 40,000 | 10 of 11 | 18.6 kB |
| bundle of 80,000 for four questions together | 5 of 11 | 30.2 kB |

- **A budget of 12,000 tokens is 12,000 bytes**, most of them for hashes and the list of what was left out. Neither GNO's command nor its MCP server passes a token counter to the code that fills the bundle. One short passage fits.
- **With `--fast` the three questions tried found nothing**, so the full search is used.
- **Claude Code does not show GNO's compact bundle.** Over MCP, GNO sends a compact text and a complete structured copy, and says that its savings were measured on hosts that give the model the text. Claude Code 2.1.358 gives the copy. `text-mcp.mjs`
  leaves the copy out, so the agent here gets the compact text. An ordinary user of Claude Code does not.

**The instructions from here on** add to GNO's own protocol: "GNO's MCP server is connected too, with its tools named mcp__gno__. As GNO's guide says, start with gno_context when evidence is needed: call it first for every question,
with the question as the goal and budgetTokens 40000 (the budget counts bytes, mostly bookkeeping, so a smaller one or several questions in one goal leave out needed passages), many calls at once. Answer from the bundles, and use the
ladder of the block only for what they leave open." The size was chosen on the first eight questions of two of the ten tasks, which helps GNO there. Doktimoi gets no instruction at all. The series starts again with round one in all ten tasks.

**15:30, the first run with these instructions** finished its answer with 1,833,841 tokens in 17 rounds, eight bundles among its calls, but the runner rejected it: its isolation check allowed no MCP server at all. It now allows the
measured tool's own one and no other. The run is kept as `pilot-pdf-office-gno-bundles/` and made again. Two trials of the corrected runner started Claude by mistake and were cut off after about 100 seconds each; they are not kept.

## Cut short

**17:20, the series goes on with GNO as installed.** The runs told to start with the bundles are kept as `*-gno-bundles-1/` and reported apart:

| Task | GNO as installed | Told to start with the bundles |
| --- | ---: | ---: |
| PDF and Office | 1,026,396 tokens, 18 rounds | 2,450,513 tokens, 17 rounds |
| Mixed notes | 803,358 tokens, 19 rounds | 1,895,697 tokens, 11 rounds |
| Finnish statutes | not yet run then | 4,299,861 tokens, 15 rounds |

One run each. On the notes the bundles saved eight rounds, but 25 of them filled the conversation to 280,000 tokens against 85,000, and every round sends it again. With the instruction GNO would look worse than it is. The owner therefore
chose the setup and wording of the first two runs for the rest, and those two count again. The agent may still use `gno context build`, as the protocol says. `run.mjs` of commit `71559f6` made the runs with bundles; the statutes run had
already started with them and is the third.

**17:24, fewer runs than rule 1 asks for**, decided by the owner after seeing the tokens of the runs above and the checker's counts for them, before any answer was read by hand. GNO gets one run on each of six tasks: the two above, and
the four Finnish folders (`fi-law`, `course-fi`, `word-fi`, `ely-pdf`), where a more accurate search would show first. There is no second round, and no run of GNO on `go-docs`, `node-api`, `business-office` and `kubernetes`.
So rule 3 is not met, and "clear" in the sense of rule 2 is not claimed for a tool with one run. Rule 4 still holds: if GNO misses three items fewer on a folder, that folder gets more runs and the cause is looked for.

## Accuracy so far

The four tasks whose runs are all made were read first (`review-1/`): 150 answers that the checkers leave open, without the tool's name, verdicts before the key. `course-fi`, `word-fi` and `ely-pdf` stay unread until GNO has answered them,
or its answers could be told apart. The checkers' counts for each run had been seen before, with the tool's name.

| Task | Doktimoi | GNO as installed | GNO told to use bundles | ripgrep-all | bm25s |
| --- | ---: | ---: | ---: | ---: | ---: |
| PDF and Office | 47/48 | 24/24 | 24/24 | 47/48 | |
| Mixed notes | 120/120 | 24/24 | 24/24 | 48/48 | 48/48 |
| Finnish statutes | 130/130 | 26/26 | 26/26 | 52/52 | 51/52 |
| Working files | 50/50 | | | | |
| Kubernetes review | 29/30 | | | 11/12 | 11/12 |

- **Missed:** Doktimoi's run 1 on PDF and Office gives the one-year deadline and the weaker policy of `po-01` but not the 90 days, and says that it did not see them. ripgrep-all's run 2 names one of three requirements (`po-16`). bm25s's run 2 says that
  the beer tax is not in the folder (`fl-20`). The Kubernetes reviews of ripgrep-all's run 1 and bm25s's run 2
  leave out the feature gate. The screen also flagged the countdown in all four, because it accepts one page only; all four say that the grace period includes `preStop`. Two answers were counted right without a side condition (`review-1/borderline.json`): one of Doktimoi's, one of GNO with bundles.
- No difference between the tools can be told from these numbers.
