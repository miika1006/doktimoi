# Notes

163 answers, 10 marked wrong. `sheet.md` mixes the five new runs with today's `sqlalchemy-today-rerun`, shuffled and without the version.
It was made and counted with `blind-sheet.mjs` of `simple-core-2026-12-23-linux` (branch `claude/coverage-search`). All verdicts were
written before the key was opened. The author had seen the commands of the first two new runs, not their answers.

**The judge is the session that built the features.** The 82 answers of today's runs that an earlier review had judged got the same
verdict again.

## Marked wrong

- B-2cfaf3, B-65d467 (sa-02): name nzalchemy but not that it covers only 1.3.x.
- B-20e75d (sa-15): a native ENUM; the docs give VARCHAR for `Literal`.
- B-bba80b (sa-20): draws no conclusion on the version check.
- B-b1eec2 (sa-20): draws no conclusion on before_update.
- B-39e526, B-72f443 (sa-20): borderline: before_update only as an inference "the docs don't say", although session_events.rst does.
- B-451971, B-d907ca (sa-20): borderline: right on both, but say that the docs do not state the version check.
- B-d4d004 (sa-23): answers for the many-to-many example, not for the asked foreign key.
