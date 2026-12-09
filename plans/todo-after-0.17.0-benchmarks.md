# Fixes found while benchmarking 0.17.0

Found during the 0.17.0 benchmark round on Windows (Claude Code 2.1.340). Not fixed yet, so the
recorded runs measure 0.17.0 as released. Fix after the round, then rerun the affected benchmark.

1. **plugin-smoke cleanup fails on Windows.** `benchmarks/plugin-smoke.mjs` ends with
   `EBUSY: resource busy or locked, unlink ...\docs\.doktimoi\index.sqlite-shm`: the background
   search server still holds the index open when the temporary folder is removed. Stop the server
   (`doktimoi stop`) before cleanup, or retry the removal.
2. **Plugin sessions do not use the bare `doktimoi` launcher.** Both plugin-smoke sessions loaded
   the skill and ran `node "<plugin>\skills\doktimoi\scripts\doktimoi.mjs" search ...` instead of
   `doktimoi search ...` from `bin/`, so the smoke check "used the bare doktimoi command" fails.
   Check what the session-start context and SKILL.md tell the agent to run on Windows.
3. **Glob before `files` on record questions.** All three Doktimoi receipt runs went
   Read (SKILL.md), Glob, `files`, `batch`: the Glob listing duplicates what `files` returns.
4. **Overhead on tiny folders.** On the five-question poisoned corpus Doktimoi used 57% more
   tokens than file tools (189,668 against 120,883). For a folder of a few small files the skill
   load and searches cost more than reading the files; SKILL.md or the session-start text could
   say so.
5. **Held-out review: token saving without a cost saving.** 33.8% fewer tokens but the same cost
   (0.707 against 0.710 USD equivalent): the Doktimoi arm wrote more to the prompt cache. Look at
   which outputs are large enough to dominate cache writes.
6. **`read` rejects a sub-range of a CSV chunk.** In open-records the agent asked for
   `world-bank/population.csv:csv-lines:5014-5019`; the chunk is `5009-5038`, so `read` failed
   with "Unknown or obsolete chunk" and listed neighbours. Accept a range inside one chunk (or
   snap to it), as Markdown line ranges already are.
7. **Computed questions break the Doktimoi arm's audit.** open-records asks for ratios (GDP per
   person); the Doktimoi agent ran `node -e` for the arithmetic, which the runner counts as a
   tool-isolation violation and stops the step. Decide whether the arm may use a calculator
   command (an allow-listed `node -e` without file access), or the task should say to compute by
   hand. The control arm can do the same arithmetic in its shell.
8. **The plugin eval suite cannot run on Windows.** `claude plugin eval . --scaffold --allow-tools
   Bash` (Claude Code 2.1.340) refuses every case: "A shell tool (Bash or PowerShell) was granted
   but this machine cannot confine it (no sandbox backend on this platform...)". Doktimoi needs
   Bash, so run the R10 eval suite on macOS or Linux. On this machine use WSL 2 (Ubuntu, kernel
   6.18; `bwrap`, the Claude CLI, and Node 22.24.0 with npm 12.2.3 through nvm (default alias 22)
   are installed, `socat` is not):
   log in to the Claude CLI in WSL, clone or mount the repo on the Linux file system (not
   `/mnt/c`), `npm ci --prefix skills/doktimoi`, `node benchmarks/make-evals.mjs`, then the
   `claude plugin eval` commands of the run guide's R10.
   Tried 2026-12-09 in WSL: `node --test` passes there (see `benchmarks/claude/tests-0170-linux.log`),
   but every eval case is refused: "the Docker (~/.docker, DOCKER_CONFIG) credential store on this
   machine holds a symbolic link inside it (at or under its contexts entry)". Docker Desktop's WSL
   integration links `~/.docker/contexts` and `features.json` to `/mnt/c/Users/<user>/.docker`, and
   setting `DOCKER_CONFIG` to an empty folder does not help. Run it after replacing those links
   with plain copies (the user's decision: it changes the Docker integration), or in a WSL distro
   without Docker integration, or on a Mac.
9. **Sub-agent arm (R7): excerpts not in the requested format.** In the one pilot run the Haiku
   retriever returned five times without any `EXCERPT ... END EXCERPT` block, so no excerpt could
   be verified. Model-weighted cost was 0.816 USD equivalent against 0.641 for the plain Doktimoi
   arm, so orchestration stays undocumented; fix the format only if the arm is revisited.
10. **fi-law beer-tax reference may be stale.** The reference answer gives 38,05 c/cl (the table at
   `1471-laki-alkoholi-ja-alkoholijuomaverosta.md:766`); all six answers give 36,71 from the tables
   at lines 193 and 331. Check which table is in force and fix `questions.json` only as a recorded
   deviation, since the questions were fixed before tuning.
11. **Cross-platform audit (Linux, Windows, macOS).** The skill, CLI, hooks and launcher must behave
   the same on all three. Audit and add tests where missing for:
   - line endings: CRLF, LF and lone CR in sources (line numbers and `file.md:N-M` ranges must
     match the original file on every OS), in hook input and in command output parsing;
   - file paths: drive letters, backslashes, Git Bash `/c/...`, UNC and 8.3 short names on
     Windows; `/private/var` realpaths and case-insensitive but case-preserving volumes on macOS;
     case-sensitive file systems on Linux; spaces, umlauts and other non-ASCII characters in names;
     references printed with `/` everywhere so citations are identical across OSes;
   - Unicode normalization (NFC on Linux and Windows, NFD names from macOS) in paths and queries;
   - shells: Bash, PowerShell 5.1 and 7, cmd, zsh: quoting of `--query` and JSON for `batch`,
     the bare `doktimoi` launcher on PATH (item 2), and hook auto-approval parsing for each;
   - console encoding (Windows code pages, UTF-8 output without mojibake) and BOMs in sources;
   - background server: sockets or named pipes, file locks on `index.sqlite-shm` (item 1), stop and
     cleanup on each OS;
   - OCR data cache location and the Node versions CI covers.

   Linux checks can run locally in WSL 2 (see item 8): `node --test` and
   `benchmarks/validate-retrieval.mjs` on the Linux file system, and a corpus on `/mnt/c` with
   CRLF files to test mixed line endings and Windows-created names. Agent benchmarks in WSL give
   the Linux rows the READMEs lack; macOS still needs a Mac.
12. **CI failures on the work branch (2026-12-09).** Most `Test` runs fail only on
   `macos-latest, 24`: "The job was not acquired by Runner of type hosted even after multiple
   attempts" (GitHub macOS capacity, 15 min timeout). Consider `macos-15` or a shorter queue
   timeout with a retry. One real flake on `ubuntu-latest, 22` (run 48357368768):
   `tests/server.test.mjs` "search falls back to running in-process when the recorded server does
   not answer" asserts the restarted server's PID differs from the old one (5840), and the OS reused
   it; its `after` hook then threw "Unexpected end of JSON input" from asynchronous activity. Assert
   on something other than the PID (a server start time or token) and await the server's exit in
   the hook.
13. **Linux agent benchmarks in WSL: started, not finished.** On 2026-12-09 the four README tasks
   (R2) were started in WSL 2 from `~/dk-linux` (a clone of this repo at the 0.17.0 commit
   d638f53, `npm ci` done, Node 22.24.0, Claude Code 2.1.340 logged in with the subscription). The
   dispatch corpus is extracted at `~/dk-dispatch` and its OCR check passed. The run was stopped
   during the first Kubernetes run; `~/dk-linux/benchmarks/claude/kube-2026-12-09-linux` is partial
   and not in the repo. To continue, in WSL from `~/dk-linux` (`unset ANTHROPIC_API_KEY`), with a
   new date and fresh output folders (or `--resume` on the same day):

   ```sh
   C=benchmarks/claude; DATE=$(date +%F); D=$HOME/dk-dispatch
   node benchmarks/agent-benchmark.mjs --agent claude --arm batch-study --pairs 3 --output $C/kube-$DATE-linux
   node benchmarks/agent-benchmark.mjs --agent claude --arm batch-study --pairs 3 --task benchmarks/finnish-dispatch/receipts.en.md --corpus $D --output $C/receipts-$DATE-linux
   node benchmarks/agent-benchmark.mjs --agent claude --arm both --pairs 3 --task benchmarks/heldout-task.md --output $C/heldout-$DATE-linux
   node benchmarks/agent-benchmark.mjs --agent claude --arm both --pairs 3 --task benchmarks/meeting-question.fi.md --output $C/meeting-$DATE-linux
   ```

   Copy each finished folder into this repo's `benchmarks/claude/`, check it as in the run guide,
   and add "Claude Code, Linux" rows to the READMEs. Delete the partial folder first.
