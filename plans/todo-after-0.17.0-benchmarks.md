# Open items after the 0.17.0 benchmark round

Found during the 0.17.0 benchmark round on Windows (Claude Code 2.1.340) and what remains after
the fixes released in 0.17.1. Everything fixed is in the CHANGELOG, not here.

1. **Glob before `files` on record questions.** In the non-plugin arm the Glob is sent in the
   same model round as the SKILL.md read (3 of 3 receipts runs: Read, Glob, `files`, `batch`), so
   no skill wording can prevent it. The session-start text of plugin sessions now says `files`
   replaces a Glob listing; that is not measured on a record question.
2. **Overhead on tiny folders, unmeasured.** On the five-question poisoned corpus Doktimoi used
   57% more tokens than file tools (189,668 against 120,883). The session-start text now says a
   few small files are cheaper to read directly, but the benchmark's Doktimoi arms deny direct
   reads, so the sentence is not measured.
3. **Token saving without a cost saving (held-out review, node-api, open-records).** The held-out
   review used 33.8% fewer tokens at the same cost (0.707 against 0.710 USD equivalent), node-api
   45.1% fewer at the same cost, and open-records (0.17.1) 29.4% fewer at 12.8% higher cost
   (0.575 against 0.510): the Doktimoi arm wrote more to the prompt cache (open-records 47,000
   tokens per run against 29,000). Search output is the cache-write cost: 15-19.7k characters per
   call against the 20,000-byte cap, the first parallel batch is 50-53% of cache writes, and the
   skill load is 3%. Candidates: a lower budget for calls with three or more `--next` groups, and
   demoting `reference/` API-schema chunks. Both need an accuracy check first.
4. **The plugin eval suite cannot run on Windows.** `claude plugin eval . --scaffold
   --allow-tools Bash` (Claude Code 2.1.340) refuses every case: "A shell tool (Bash or
   PowerShell) was granted but this machine cannot confine it (no sandbox backend on this
   platform...)". Doktimoi needs Bash, so run the R10 eval suite on macOS or Linux. On this
   machine use WSL 2 (Ubuntu, kernel 6.18; `bwrap`, the Claude CLI, and Node 22.24.0 with npm
   12.2.3 through nvm are installed, `socat` is not): log in to the Claude CLI in WSL, clone or
   mount the repo on the Linux file system (not `/mnt/c`), `npm ci --prefix skills/doktimoi`,
   `node benchmarks/make-evals.mjs`, then the `claude plugin eval` commands of the run guide's
   R10. Tried 2026-12-09 in WSL: `node --test` passes there (see
   `benchmarks/claude/tests-0170-linux.log`), but every eval case is refused: "the Docker
   (~/.docker, DOCKER_CONFIG) credential store on this machine holds a symbolic link inside it
   (at or under its contexts entry)". Docker Desktop's WSL integration links `~/.docker/contexts`
   and `features.json` to `/mnt/c/Users/<user>/.docker`, and setting `DOCKER_CONFIG` to an empty
   folder does not help. Run it after replacing those links with plain copies (the user's
   decision: it changes the Docker integration), or in a WSL distro without Docker integration,
   or on a Mac.
5. **Sub-agent arm (R7): excerpts not in the requested format.** In the one pilot run the Haiku
   retriever returned five times without any `EXCERPT ... END EXCERPT` block, so no excerpt could
   be verified. Model-weighted cost was 0.816 USD equivalent against 0.641 for the plain Doktimoi
   arm, so orchestration stays undocumented; fix the format only if the arm is revisited.
6. **Cross-platform checks that need a Mac.** The Linux and Windows cases of the audit are
   covered by `tests/crossplatform-*.test.mjs`; still to run on macOS: `/private/var` realpaths,
   case-insensitive but case-preserving volumes, NFD file names from the file system, and zsh
   quoting of `--query` and the JSON of `batch`.
7. **PowerShell 5.1 strips the inner quotes of `--requests '{...}'`.** The JSON argument reaches
   the CLI without its double quotes when it is passed as a single-quoted string. Decide how
   agents should pass the JSON in that shell, and add a test.
8. **The `macos-15` CI pin is unconfirmed.** The macOS job in `.github/workflows/test.yml` was
   moved from `macos-latest` to `macos-15` because runners were not acquired in time; confirm
   from the first CI runs that it is acquired and passes.
9. **Linux agent benchmarks in WSL: started, not finished.** On 2026-12-09 the four README tasks
   (R2) were started in WSL 2 from `~/dk-linux` (a clone of this repo at the 0.17.0 commit
   d638f53, `npm ci` done, Node 22.24.0, Claude Code 2.1.340 logged in with the subscription).
   The dispatch corpus is extracted at `~/dk-dispatch` and its OCR check passed. The run was
   stopped during the first Kubernetes run; `~/dk-linux/benchmarks/claude/kube-2026-12-09-linux`
   is partial and not in the repo. To continue, in WSL from `~/dk-linux` (`unset
   ANTHROPIC_API_KEY`), with a new date and fresh output folders (or `--resume` on the same day):

   ```sh
   C=benchmarks/claude; DATE=$(date +%F); D=$HOME/dk-dispatch
   node benchmarks/agent-benchmark.mjs --agent claude --arm batch-study --pairs 3 --output $C/kube-$DATE-linux
   node benchmarks/agent-benchmark.mjs --agent claude --arm batch-study --pairs 3 --task benchmarks/finnish-dispatch/receipts.en.md --corpus $D --output $C/receipts-$DATE-linux
   node benchmarks/agent-benchmark.mjs --agent claude --arm both --pairs 3 --task benchmarks/heldout-task.md --output $C/heldout-$DATE-linux
   node benchmarks/agent-benchmark.mjs --agent claude --arm both --pairs 3 --task benchmarks/meeting-question.fi.md --output $C/meeting-$DATE-linux
   ```

   Copy each finished folder into this repo's `benchmarks/claude/`, check it as in the run guide,
   and add "Claude Code, Linux" rows to the READMEs. Delete the partial folder first.
