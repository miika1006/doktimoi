# Plan: a mode for agents that call tools from code

Written on 30 December 2026. Nothing here is built. It is a candidate for the version after the next release.

In a code mode the agent writes JavaScript that calls its tools, and only what the code prints reaches the model. Claude
Code has it as an experiment that is off by default. Codex uses it by default with nearly all of its models.

**In short**

- In Claude Code, code mode makes ordinary file search much cheaper, and doktimoi as it is today more expensive.
- One added instruction turned that around in four tasks: fewer tokens than doktimoi without code mode (15% in total) and
  than file search with code mode (34%). The automatic answer check found no lost answers.
- These are token totals. The cost has not been worked out, and elsewhere code mode used fewer tokens but cost more.
- Codex already ran in its own code mode in the recorded runs, and long outputs were probably cut there too.
- Next: cost, hand review and a test of what the instruction leaves out, then a hook note for Claude Code and a separate
  test for Codex.

## How the two hosts work

| | Claude Code 2.1.358 | Codex (CLI 0.179.0 in the recorded runs) |
| --- | --- | --- |
| Status | Experimental, off by default | On: 14 of the 15 models in its model list accept only code (`tool_mode: code_mode_only`), GPT-6.3 Astra among them |
| Tool that runs the code | `REPL` | `exec` |
| Turning it on | `CLAUDE_CODE_EXPERIMENTAL_CODE_MODE=1` in the shell or in `env` of `~/.claude/settings.json`, then "Yes, turn on Code Mode" once. Project settings are ignored, and we found no way for a plugin to turn it on | Nothing to do. The model's own setting wins over the user's, so `--disable code_mode` changes nothing for these models |
| Where it works | An interactive session in a terminal, and `claude -p` with `--settings`. Not the VS Code panel, the desktop app or cloud sessions | Wherever Codex runs such a model |
| What one program may show the model | About 30,000 characters (observed, not documented). The rest is saved to a file whose path is shown | 10,000 tokens by default. The program can ask for more, but the history cuts it again at about 12,000. Only the user's `tool_output_token_limit` raises that |
| Values between programs | Variables stay for the session, not after a resume | `store()` and `load()` |
| Permissions and hooks | Rules and `PreToolUse` hooks see each nested call under its usual name. A hook that times out refuses the call by default | Hooks see nested calls. Approval prompts for nested calls are untested |

**`claude -p`:** the documentation says code mode needs a terminal. Text inside the program and a
[public report](https://github.com/pingdotgg/t3code/discussions/36284) of a working session (2.1.330) say that `-p` starts it
when the variable is in the `env` block of `--settings`; the shell variable alone does nothing. Our own attempts confirm it: all
five sessions in WSL with 2.1.358 ran in code mode. `REPL` appears in neither the tool list nor the stream, so they were first
taken for ordinary sessions. The sign is nested call ids that start with `toolu_cc_`: every tool call of those five has one, and
none of the 110 ordinary benchmark sessions of 30 December does.

## What was measured

Claude Code 2.1.358 with Opus 5.6 at medium effort in WSL, 30 December, doktimoi at `b27d09c1`. Five sessions per cell, in an
interactive terminal, without personal settings, memory, skills or other plugins. Mean tokens per session, cached input included:

| Task | Files | Files, code mode | Doktimoi | Doktimoi, code mode | Doktimoi, code mode, instruction C |
| --- | ---: | ---: | ---: | ---: | ---: |
| Go documents | 387,216 | 271,332 | 271,426 | 349,037 | **226,125** |
| Node.js API | 285,985 | 222,734 | 155,041 | 178,246 | **125,508** |
| Finnish statutes | not run | 564,366 | 381,067 | 448,478 | **330,129** |
| Mixed notes | not run | 269,859 | 231,741 | 357,907 | **198,787** |

- Go and Node.js suggested the instruction. The statutes and the notes were run afterwards with the wording unchanged.
- Instruction C used fewer tokens than files with code mode in 19 of 20 pairs, and than doktimoi without code mode in 13 of
  20. The second gain is therefore an average, not a rule for every session.
- One Go session with C used 376,055 tokens in seven rounds, against 166,270 to 224,892 in the other four.
- **Accuracy:** `check-answers.mjs` found no lost value and no false absence that sets C apart from the other arms. C had four
  answers without the expected source, doktimoi without code mode one. **No answer was read by hand**, so this is a screen.
- **Cost was not worked out.** On Opus 5.6 a token read from the cache costs a twentieth of a new input token, and writing one to
  the cache costs more than a new one ([prices](https://platform.claude.com/docs/en/about-claude/pricing)). A lower total can
  therefore cost more if more of it is new text or output.
- **Part of the gain may not be doktimoi's.** One [outside test](https://habr.com/ru/articles/1123946/) (2.1.357, Sonnet 5.6) saw
  sessions start about 9,000 tokens smaller in code mode, because the tool descriptions are shorter. Every round sends them
  again, so over four or five rounds that is about 40,000 tokens, as much as C saved on average against doktimoi without code
  mode. This does not touch the comparison with files in code mode, which start equally small.
- The recordings hold account details and are kept outside the repository.

### Why doktimoi lost its advantage

One call prints up to about 29,400 characters, part of it passages added under "Not shown to you before". Two calls in one
program exceed the 30,000 characters. The agent printed the missing part in a later round, sometimes twice, and took 5 to 7
rounds in the Go task instead of 4 or 5. File search gained because code runs dozens of small searches in one program.

### The instructions tried

All were added to the session note only when code mode was on. They differ in how later calls are run and printed:

| | Later calls | Go | Node.js |
| --- | --- | ---: | ---: |
| A | All in one program, without the added passages | 233,673 | 149,396 |
| B | Each in a program of its own, printed whole | 299,568 (one session 607,151) | 139,334 |
| **C** | Each in a program of its own, without the added passages | **226,125** | **125,508** |

The wording of C:

> If you call tools from code (the REPL tool): Run the skill and the first batch in one piece of code and log the whole
> output. After that, run each focused batch and each read in a piece of code of its own, all in the same round, and log
> only its text before the line that starts with "Not shown to you before". One piece of code prints at most 30,000
> characters, so two outputs together are cut. Never log an output again in a later round.

### Codex

The recordings keep the commands but not the JavaScript.

- In the 30 archived pairs of 29 December all 213 tool calls were `exec` programs with one command each: code mode was in use,
  but nothing was combined or filtered.
- In the 526 doktimoi runs of the raw data 1,357 programs ran one command and 373 ran two or more. In 219 of the 373 the
  outputs together exceeded 40,000 characters.
- Programs that printed 40,000 to 60,000 characters added a median of 10,320 tokens to the context, where the text would
  need about 13,800. They were most likely cut at the limit. That the program filtered the text itself cannot be ruled out.
- Whether an answer missed something because of it has not been checked.

## Reports by others

- Anthropic has published no savings for Claude Code's code mode. Small public tests report 29 to 55% fewer input tokens, with
  2 to 12 sessions each and mostly another model. A report of 85% more tokens in Codex tested another tool, not Codex's own mode.
- Fewer tokens did not mean a lower cost. In the outside test above, 12 sessions with code mode used 12% less input and 22% more
  output than 12 without, and cost $0.616 against $0.600; all 24 answers were right. The model already wrote one script
  without code mode. The small Windows test reports 40% less input and over 40% higher cost for a link check, three runs each.
- In Codex the same outside test used 13% less input with direct calls than with code mode, two runs per task. Direct calls
  needed an edited model list (`model_catalog_json`), which an update can break.
- In [35,641 `exec` programs](https://huggingface.co/blog/yuhangzang/code-mode-empirical-study) of one author's Codex sessions, 71% of
  those that called a tool called only one. Our runs show the same habit.
- OpenAI's API guide advises direct calls when a search adapts to each result or citations must be kept, unless the program keeps the
  original output. So the code must print doktimoi's excerpts unchanged and never a summary of them.

## Plan

### 1. Settle accuracy and cost first (Claude Code)

- Work out from the existing recordings, for every arm, new input, cache writes, cache reads, output, list price and the size of
  the first request. This needs no new sessions and shows whether C saves money and how much comes from the smaller start.
- Read the answers of the 20 sessions with C by hand, next to those without code mode.
- **Main risk:** C leaves out the added passages, yet doktimoi records them as shown and never offers them again. On the free
  bench, giving the calls of one round a shared room for them showed 128 needed places instead of 156 of 222. Test C on tasks that
  need them: SQLAlchemy, the Rust reference and one of the four folders.
- If places are lost, add an option that leaves the passages out without recording them, or prints them once per round.
  The hook approves only options it knows, so a new one needs its own test.

**Rule, fixed now:** over at least five pairs per task C misses no item more often than doktimoi without code mode, and its
total and median tokens stay below both doktimoi without code mode and files with code mode. A task that fails is repeated
with five more pairs. The cause of every lost pair is looked into.

### 2. Build the Claude Code mode

- The hook adds the note only when `CLAUDE_CODE_EXPERIMENTAL_CODE_MODE` is `1`, so nobody else pays for it. The variable can
  be set where code mode does not start, so the note keeps its condition "if you call tools from code".
- Cover the notes for small and record folders, which C did not touch.
- Record the nested commands of real sessions before approving any new form. Today a plain batch, a quoted batch and a read
  are approved. A `cd` in front, a pipe, a redirect, an escaped apostrophe and a line break are not, and should stay so
  unless real sessions need them: approval is a security boundary.
- Try `"onFailure": "continue"` for the approval hook, so that a timeout leads to the normal permission check instead of a
  refusal. Codex reads the same `hooks.json`, so check that it accepts the field.
- Document how to turn code mode on, and that it is experimental. The user turns it on. Doktimoi never does.

### 3. Codex

- Test an instruction for `exec`: one doktimoi command per program, printed whole, with more questions in one batch. Keep it
  short and expect no sure gain: in the small Windows test a general search instruction raised Codex's input by 28%.
- Alternative: when commands are combined, `--budget` values that together stay below 10,000 tokens. Try it on the free bench first.
- Do not raise `max_output_tokens`: the second cut comes at about 12,000 tokens.
- Record the JavaScript or the visible output, so that cuts can be counted instead of estimated.
- Run paired sessions with the rule of step 1. The owner runs Codex.

### 4. Only if the steps above show a need

Structured results from the MCP server (`outputSchema`), so that code can filter by question and status. Filtering can drop
a condition or a citation, and sending text and structure together costs twice.

## Measuring it

The benchmark runner uses `claude -p` without `--settings`, so it does not start code mode. The sessions were driven in a
terminal with `tmux`, with the runner's own prompt, tool rules and isolation, in permission mode `dontAsk`.

`-p` can start it, so give the runner a code mode option that passes the variable through `--settings` and allows `REPL`. Accept a
run only if it has `toolu_cc_` ids and no `code-mode-opt-in` notice, and check that the hook sees the variable. The program itself
is not in the stream, so what it printed to the model has to be recorded in another way. If that fails, make the `tmux` driver
part of `benchmarks/`.

Count only model responses: calls made from code are logged as extra messages with zero tokens. Report cost next
to tokens.

## Open questions

- Does the gain hold for Office, PDF and record folders, small folders, and models other than Opus 5.6?
- Should cost join the rule of step 1? It judges tokens only.
- Why did one Go session with C take seven rounds?
- Will the feature stay? Claude Code may change or remove it in any release.
