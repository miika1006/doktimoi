# Competitors for the pre-registered comparison

Adapters for the keyword-search arms of [the pre-registration](../preregistration.md), section 2.
No arm downloads a model, starts an MCP server or uses hybrid search.

| Arm | Tool | Pinned commit | Skill the agent reads |
| --- | --- | --- | --- |
| rga | [ripgrep-all](https://github.com/phiresky/ripgrep-all) | `fce1a28` | [skills/rga/SKILL.md](skills/rga/SKILL.md) |
| rgx | [rgx](https://github.com/danalec/rgx) | `1dfbc6f` | [skills/rgx/SKILL.md](skills/rgx/SKILL.md) |
| qmd | [QMD](https://github.com/tobi/qmd), `qmd search` only | `aa247d0` (2.9.0) | the project's `skills/qmd/SKILL.md` |
| bm25-search | [bm25-search](https://github.com/ozekimasaki/bm25-search) | `f810eab` | the project's `skills/bm25-search/SKILL.md` |
| bm25s | [oaustegard/claude-skills `bm25`](https://github.com/oaustegard/claude-skills) | `7b6b657` | the project's `bm25/SKILL.md` |
| recoll | [Recoll](https://framagit.org/medoc92/recoll) `recollq`, version 1.43.14 | `443fa5e` | [skills/recoll/SKILL.md](skills/recoll/SKILL.md) |

GNO (`03a84d9`, 2.24.0) has its adapter in [its own comparison](../claude/gno-2027-01-01-linux/run.mjs), because it needs models and an index for each folder.

Recoll was added after registration (pre-registration, section 9). rga, rgx and Recoll ship no agent skill. Their skills here only restate usage from each project's README
and manual, at the same length and with the same citation rule, so that they get instructions
comparable to the tools that have one. [file-search-skill](https://github.com/netresearch/file-search-skill)
wraps rga but also directs the agent to rg, fd and ast-grep, which the arm's isolation rules forbid.

## Setup on the benchmark machine

1. Clone each repository into one folder and check out its pinned commit
   (`git -C <clone> checkout <commit>`). The runner refuses any other commit or local changes.
2. Build rga and rgx from those checkouts (`cargo build --release`), so the binary matches the
   pin. rga also needs ripgrep (a real `rg` executable, not Claude Code's `rg` shell function), pandoc and poppler (`pdftotext`) on PATH. Build QMD from its checkout as its
   README says. Install `bm25s` for Python (`pip install bm25s`); bm25-search needs only Python
   3.10+ with SQLite FTS5.
3. Recoll (Windows only through WSL, because its native Windows build is a paid download): in a
   WSL folder, unpack Ubuntu's `recollcmd` package and its libraries, and add two scripts:
   `rq` (runs `recollq`), and `rc-setup.sh CONFDIR DOCS` (writes `recoll.conf` with `topdirs`,
   `indexstemminglanguages = english finnish` and runs `recollindex -z`). Put that folder in
   `machine.json` as `recollWslPrefix`; [recoll-wsl.mjs](recoll-wsl.mjs) calls it and translates
   paths. Check out Recoll's source at the pinned commit as `recoll` beside the other clones.
4. Copy `machine.example.json` to `machine.json`, fill in this machine's absolute paths, then:

   ```sh
   node benchmarks/competitors/make-configs.mjs --check
   node benchmarks/competitors/make-configs.mjs
   ```

   `configs/` and `machine.json` are machine-specific and not committed; each run records its
   config and the config's SHA-256 in `summary.json`.
5. Run an arm with `--arm competitor --competitor benchmarks/competitors/configs/<name>.json`.

## Check in the pilot (R8)

- QMD: no model file appears under the run's `qmd-cache` after `qmd search`.
- bm25-search: the `status` setup log lists every corpus file it should index (Markdown, HTML).
- rga: Git Bash on Windows puts its own `pdftotext` (xpdf, no stdin support) first on PATH; copy
  poppler's `pdftotext`, `rg` and `pandoc` beside `rga.exe`, where rga looks first.
- rga and rgx: on pdf-office the answers cite PDF pages, and `.xlsx` handling is what the tool
  does by itself (missing a format counts against the tool, section 2).
