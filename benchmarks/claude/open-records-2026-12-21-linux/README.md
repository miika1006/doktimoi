# open-records, 2026-12-21 (Linux, Claude Code, development branch)

Tabular open data (World Bank CSV, S&P 500 files, a two-sheet spreadsheet), 16 answerable and 4
unanswerable questions ([questions](../../corpora/open-records/questions.json)). Claude Code
2.1.353 with claude-opus-5-5 at medium effort, Ubuntu 26.04 in WSL 2 (Windows 11 host), Node
22.24.0, five pairs. Both arms ran from a Linux clone of the development branch at `32de312`
(code as `7c0e6e0`), with no Doktimoi plugin installed and no Windows paths on PATH; the plugin
arm with `--debrief` (after the measured run, not counted). It replaces
`open-records-2026-12-19b-linux` (plugin at `ddd7acc`, 152,156 tokens per run, by hand 74/80 →
80/80), now in git history.

| Pair | Files tokens | Doktimoi tokens | Saved |
| ---: | ---: | ---: | ---: |
| 1 | 164,440 | 96,416 | 41.4% |
| 2 | 179,635 | 92,335 | 48.6% |
| 3 | 183,501 | 64,134 | 65.0% |
| 4 | 221,250 | 97,485 | 44.1% |
| 5 | 266,631 | 119,586 | 55.1% |
| Sum | 1,015,457 | 469,956 | 53.7% |

`check-token-pairs.mjs 5 files plugin` passes. Means per run: list-price cost $0.281 → $0.275,
rounds 10.4 → 4.0, calls 8.4 → 3.2, agent time 49 s → 42 s, denied attempts 19 → 0, operation
errors 9 → 0.

**Accuracy.** Checker: supported 76 → 79, value missing 1 → 0, false absence 3 → 1, negatives
20/20 stated absent in both, invalid citations 0 → 4. By hand:

- Files run 2: or-11, or-12 and or-13 marked not documented because the agent could not open
  `people/deaths.xlsx`; missed.
- Files run 3, or-03 (value missing): 53,155 by truncation of 53,155.5 from the cited GDP and
  population rows; found.
- Doktimoi run 3, or-03 (false absence): says the documents give no per-capita figure and
  computes about 53,156 from the cited rows; checker false negative, found.
- Doktimoi run 5 (4 invalid citations): `csv-lines:` locators the checker does not parse, on the
  right rows; not wrong.

So by hand 77/80 with file tools and 80/80 with Doktimoi; absent facts 20/20 in both.

**Debriefs** (`plugin/*.debrief.txt`): a derived value (per-capita, a difference across years)
in one request instead of two lookups; a worked `compare` example in the skill; a one-line
`no_evidence` when a key term is in no source.

`followups.mjs`: 9 batch and 1 read calls, 9 later batches, 5 of 110 status lines `partial
output_cap`.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/open-records-2026-12-21-linux/files benchmarks/claude/open-records-2026-12-21-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/open-records benchmarks/claude/open-records-2026-12-21-linux/files benchmarks/claude/open-records-2026-12-21-linux/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/open-records-2026-12-21-linux/files benchmarks/claude/open-records-2026-12-21-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/open-records-2026-12-21-linux/plugin
```
