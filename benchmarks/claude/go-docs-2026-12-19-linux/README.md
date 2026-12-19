# go-docs, 2026-12-19 (Linux, Claude Code, development branch)

Branch `claude/nifty-knuth-l0fz2b` at 5ddaf3d. Go documentation in Markdown and HTML, 19
answerable and 5 unanswerable questions ([questions](../../corpora/go-docs/questions.json)).
Claude Code with claude-opus-5-5 at medium effort, five pairs; the plugin arm with `--debrief`
(after the measured run, not counted). This corpus suggested none of the changes since 0.20.3.

| Pair | Files tokens | Doktimoi tokens | Saved |
| ---: | ---: | ---: | ---: |
| 1 | 771,854 | 273,602 | 64.6% |
| 2 | 900,442 | 231,787 | 74.3% |
| 3 | 737,328 | 269,642 | 63.4% |
| 4 | 912,906 | 207,773 | 77.2% |
| 5 | 739,603 | 184,914 | 75.0% |
| Sum | 4,062,133 | 1,167,718 | 71.3% |

`check-token-pairs.mjs 5 files plugin` passes. Means per run: list-price cost $0.652 → $0.422,
rounds 25.6 → 7.0, calls 49.8 → 6.4.

Accuracy. Checker: supported 53 → 50, review 35 → 34 (not graded), value missing 7 → 3, uncited
0 → 8, false absence 0 in both, negatives 25/25 stated absent in both, invalid citations 0. By hand:

- go-10 (value missing, files 5, Doktimoi 3): the key's first number is "added in Go 1.21"; every
  answer gives the default (`auto`) and the `toolchain` directive. Checker false negative, found.
- go-11 files runs 2 and 4 (value missing): default and `default.pgo` stated without the version;
  found. Doktimoi runs 1–5 (uncited): the same facts cited from `doc/go1.21.md:180-186`, which
  states them; found.
- go-13 Doktimoi runs 3 and 5 (uncited): placeholders vary by driver (`$1` for Postgres) cited
  from `doc/database/prepared-statements.md:9-12`, which states it; found, though without the
  key's warning against building SQL with Sprintf.
- go-18 Doktimoi run 4 (uncited): cites another tutorial's `go mod init example.com/hello`
  instead of the getting-started tutorial's `example/hello`; missed.

So every graded item was found in both arms except go-18 once for Doktimoi (1 of 5; the release
rule asks for a repeat only when an item misses more often and repeats).

Debrief leads: a `?`, `$` or backtick in `--ask` blocks auto-approval and agents then took
doktimoi for missing (three runs); partial hints could point to the section holding the missing
term; one ask could take alternative phrasings. "Rank guides above release notes" was also
raised; it is specific to this kind of corpus and is not taken up.

Supersedes `go-docs-2026-12-17-linux` (0.20.3, three pairs), removed in the commit that adds it.
