# AGENTS.md

Doktimoi is a Claude Code and Codex plugin: a skill plus a Node CLI that indexes a
local documentation folder (SQLite FTS5 with BM25 through Node's built-in `node:sqlite`,
optional local embeddings) and returns source-cited passages within a token budget.
Hooks auto-approve its read-only commands in Claude Code and keep indexes fresh.

## Layout

`plugin/` is what hosts install: Claude Code and Codex copy only this folder (the root
`.claude-plugin/marketplace.json` points at it). Codex hashes every installed file before each
hook runs, inside the hook's timeout, so tests, benchmarks and other development files stay
outside it, and so do installed npm packages: `doktimoi install` puts them in a per-user
package home keyed by the lockfile (`scripts/dependencies.mjs`), which the CLI resolves through
a Node resolve hook. A `node_modules` next to `package.json`, as in a development checkout,
still comes first.

- `plugin/skills/doktimoi/SKILL.md` – the instructions agents load. Keep it short: every
  token is paid in every session that uses it. Setup and rare topics go in
  `plugin/skills/doktimoi/references/`.
- `plugin/skills/doktimoi/scripts/doktimoi.mjs` – CLI and `openProject` (index, search,
  read, batch). `store.mjs` is the index database (chunk text, full-text search,
  records, manifest, OCR cache, vectors), `output.mjs` is the after-selection output pass
  (markup cleanup, tabular display, within-call pointers), `unread.mjs` lists passages that fit a
  draft and that the session was not shown, `leftovers.mjs` adds unread passages to later calls and
  `references.mjs` finds the footnotes and sections they point to, `server.mjs` runs the per-folder background
  search server, `background.mjs` moves long index updates to a process of their own and keeps their progress, `sources.mjs` lists and chunks sources, the other scripts convert formats.
- `plugin/skills/doktimoi/semantic/` – optional semantic search with its own `package.json`
  (node-llama-cpp), installed only with the user's consent, like the model download.
- `plugin/hooks/` – `pretooluse.mjs` (approvals in Claude Code, reminders, SessionStart and
  SubagentStart context), `sync.mjs` (async refresh and server warm-up), `common.mjs` (paths).
  `hooks.json` serves both hosts. Codex accepts no bare `allow`, so under Codex (`PLUGIN_ROOT`
  set) the hook gives reminders only.
- `plugin/bin/doktimoi` – launcher Claude Code puts on the Bash tool's PATH, so agents run
  `doktimoi search ...`; keep it CommonJS and executable (`git update-index --chmod=+x`).
- `plugin/commands/` – Claude Code slash commands (`/doktimoi:search` etc.), user-only
  (`disable-model-invocation`) so they cost no context; Codex ignores them.
- `plugin/.claude-plugin/plugin.json` is the Claude Code manifest and `plugin/plugin.json` the
  Codex manifest. Bump the version in both and `plugin/skills/doktimoi/package.json` together.
- `tests/` – `node:test` suites. `benchmarks/` – agent benchmark runner, the
  retrieval validator, the free test bench (`replay/`), trial readers that the plugin does not use
  (`own-readers/`, see [the plan](docs/own-readers-plan.md)) and recorded evidence.
- `examples/kubernetes/` – a pinned corpus with SHA-256 hashes. Never edit it.

## Commands

```sh
npm ci --prefix plugin/skills/doktimoi # dependencies (Node 22.16+, 24+ or 26+; npm 10.9.2+, 12.2.1+ recommended)
node --test                            # all tests; OCR tests run only with DOKTIMOI_TEST_OCR=1 (=pictures without LibreOffice)
node benchmarks/validate-retrieval.mjs # 20 expected passages against the pinned corpus
node benchmarks/replay/replay.mjs first # what a change would have shown recorded runs, without an agent
node benchmarks/plugin-smoke.mjs       # real Claude Code with the plugin: hooks, skill, bin/, approval, a slash command
```

CI runs on Linux, Windows and macOS (`.github/workflows/test.yml`). Changes must work on
all three: use `path`, never hard-coded separators, and test Windows paths
(drive letters, Git Bash `/c/...`, 8.3 short names) and macOS realpaths (`/private/var`).

## Rules

- Hooks run on every tool call and session start. Keep them fast, use only Node built-ins
  in `pretooluse.mjs`, never create an index, and on error write to stderr and let the
  tool proceed. Anything slow belongs in the async `sync.mjs` hook.
- Auto-approval is a security boundary. Approve only a single doktimoi `help`/`search`/
  `batch`/`read`/`unread`/`files`/`status` command in an indexed folder, with strictly parsed options
  and nothing a shell could expand, chain or redirect. Add a test for every widened case.
- Never download or enable an embedding model without the user's consent.
- When chunking or ranking changes, bump `converterVersion` in `openProject` so
  existing indexes rebuild.
- Code comments and JSDoc are in English. Comment the why, not the what. Mark a known
  limit with `// shortcut: <limit>, <when to upgrade>`.

## Release checks

- At every version bump, review the entire root README against the current
  skill, CLI, hooks and tests. Verify commands, defaults, limits, examples and
  platform behavior. Check performance and accuracy claims against the recorded
  agent, OS, task and version. Qualify or remove unsupported claims.
- Keep one What's new section for the current release. Move older release notes
  to CHANGELOG.md and check that the heading matches all version manifests.
- Judge tokens per task over at least five pairs, not pair by pair. Block release if on any
  task Doktimoi's total, or its median run, uses as many or more provider tokens than ordinary
  files. The median keeps one costly control run from deciding the result, and a saving on one
  task never offsets a loss on another. Run `node benchmarks/check-token-pairs.mjs` with the
  planned pair count and result directories. Report every lost pair and look into its cause.
- A release may use more tokens than the previous one, even many more, only when accuracy
  rises (see "Accuracy comes first") and every task still passes the token check above. The benchmark README then explains the rise: tokens per run before and after, what
  the added tokens are (more text per answer, more rounds, or both), which missed items they
  recovered, and which cheaper variant was tried and why it was not enough. Without a
  measured gain in accuracy, a rise beyond the spread between runs blocks the release.
- Judge accuracy per task on the sum over at least five pairs, not pair by pair: a
  six-item screen varies by one or two items between runs of the same arm. Check both
  arms against the task key or qualifier and citation checks, review every item a check
  marks missing by hand, and count a checker false negative as found. Block release
  when Doktimoi misses an item more often than ordinary files and a repeat of five more
  pairs shows the same item missing more often. Keep failed pairs in the analysis.

## Benchmarks

- For each change, state the expected benefit and possible regressions. Choose
  checks proportional to the risk. Verify documentation against source and
  evidence. For behavior changes, reproduce the issue, compare before and after
  under the same conditions and test unaffected scenarios. Use multiple corpora
  and budgets for retrieval changes and paired agent runs for agent-facing
  performance claims. Report regressions, uncertainty and untested cases.
- Try a retrieval idea on the [free test bench](benchmarks/replay/README.md) before any agent run, against
  a rule written down first. Run agents only for what passes it.

- **Accuracy comes first.** Doktimoi must find the evidence at least as well as the
  same agent without it; a token saving with less accurate answers is a regression, not a
  result. Every agent benchmark reports an accuracy check next to its tokens, for the
  Doktimoi arm and the ordinary-file control alike (exact answer key where the task has
  one, otherwise the qualifier screen and citation check), and says what was not checked.
  Do not ship a retrieval or skill change that lowers a recorded accuracy result,
  judged as in the release checks: summed over at least five pairs, misses reviewed by hand,
  and the drop confirmed by a repeat. A gain is judged the same way: fewer missed items over
  at least five pairs, confirmed by a repeat, with no other task losing items.
- Results are evidence: never change the data of a recorded run (`benchmarks/** -text`).
  Record a run's package versions as a plain list (`python-packages.txt`), never under a
  dependency-file name (`requirements*.txt`, lockfiles) that Dependabot would treat as installed.
- **Only the latest measurement is kept, in the folders and in every README.** One result
  per benchmark, meaning agent, OS, task, retrieval mode and arm. When a benchmark or one
  of its arms is run again, commit the new run and delete what it supersedes: the older
  run folders or that arm's run files and its entries in `summary.json` (leave a
  `removedRuns` note naming the commit), with their pilots, failed attempts, dropped
  variants, reviews and logs. Tables in the root README and `benchmarks/README.md` show
  one row per arm and no version-by-version history. Older runs live in git history.
  The runner refuses existing output folders; `--resume` continues only when nothing changed.
- Use the [paired benchmark instructions](benchmarks/README.md#reproduce) for a new comparison.
  Archive reviewed project results by agent in `benchmarks/codex/` and `benchmarks/claude/`.
  Report negative results as plainly as positive ones, and keep setup time separate.
- Use `--debrief` on both hosts for every plugin or explicit skill run on a held-out corpus.
  It resumes the measured session after scoring and reveals the key and failed calls. Verify
  the replies against the call log and new paired runs before drawing conclusions.
- When agents miss something, first find out whether it was on their screen (`replay.mjs misses`, `why.mjs`): only
  what never was can be fixed by the search. Follow [the order of steps](benchmarks/replay/README.md#when-agents-miss-something).
- Do not tune for the benchmark corpora. A change must help any documentation folder: state the
  general case it fixes, test it on new synthetic data rather than benchmark files, and confirm it
  with paired runs on a corpus that did not suggest it. Never add corpus-specific words, paths,
  fields or examples to the skill, hints or code.
- Start both arms in fresh workspaces free of personal instructions, memory, rules, hooks,
  unrelated skills and MCP servers. Check isolation separately on each operating system.
  Claude runs use project settings and allow-listed tools. Only the plugin arm loads the
  checkout as a plugin. Disable installed plugins and automatic skill discovery in both
  Codex arms. Only the skill arm reads the checkout's skill. Keep raw runs outside the
  checkout and review any project evidence for privacy.
