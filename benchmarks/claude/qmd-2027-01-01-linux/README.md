# QMD's keyword search against Doktimoi 0.22.1, Claude Code on Linux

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

- **QMD with everything on:** five more runs on each task, 25 in all. Query expansion, vectors and the reranker with the standard models
  and settings, 40 candidates, as `qmd query` does by itself. Every folder gets a one-line `context` description, which QMD's README calls its key feature.
  The agent may use `qmd query`, `qmd search` and `qmd vsearch`, and is told that the skill's recommendations hold. The index with vectors is made beforehand
  and copied to each run. Commands may take ten minutes instead of two, because the reranker is slow without a GPU.
  The first draft of these rules left the reranker and the descriptions out. The owner asked for all features before any run was made.
- It is compared with the same Doktimoi runs as the first series, by the same rules. Doktimoi's own optional semantic search stays off.
- Not covered: QMD as an MCP server, which runs the same search, metadata filters (these documents carry no QMD metadata) and its splitting of source code.
  Doktimoi's counterpart of `context` (`.doktimoicontext`) is not used, which favours QMD.

## Rules

1. **Tokens:** total and median of the five runs on each task, cached input counted once, and the list-price cost. A tool uses fewer on a task only
   when both the total and the median are lower. Otherwise the task is called even.
2. **Accuracy:** the checker of each task for both tools. Every item it does not confirm is read by hand without seeing the tool. Kubernetes:
   the six conditions of `qualifier-check.mjs`, 30 for each tool, unconfirmed ones read by hand.
   A difference of one or two items on a task is within the spread between runs and is not called a difference.
3. **All runs count.** A run that broke the isolation rules stays in the tables and is named, with the totals without it beside them. A run cut off by a
   usage limit before its answer is made again.
4. Nothing is changed or tuned after the first run. Each item QMD got right and Doktimoi did not is named.

**Known limits.** One agent, one model, one operating system, and about 25 questions in one task, which is more than most people ask at once. The
judge is the session that maintains Doktimoi. Doktimoi was developed with these tasks in sight, QMD was not.

## To make the runs

```sh
node benchmarks/claude/qmd-2027-01-01-linux/run.mjs prepare WORK   # checkout, packages, QMD, Claude Code; no agent
node benchmarks/claude/qmd-2027-01-01-linux/run.mjs run WORK       # the same command goes on after a stop
# The second series, with QMD's three standard models in WORK/models under the names in run.mjs:
node benchmarks/claude/qmd-2027-01-01-linux/run.mjs prepare-semantic WORK
node benchmarks/claude/qmd-2027-01-01-linux/run.mjs run-semantic WORK
```

`WORK` is a folder outside the repository.
