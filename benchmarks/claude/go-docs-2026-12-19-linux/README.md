# go-docs, 2026-12-19 (Linux, Claude Code, development branch)

Go documentation in Markdown and HTML, 19 answerable and 5 unanswerable questions
([questions](../../corpora/go-docs/questions.json)). Claude Code 2.1.353 with claude-opus-5-5 at
medium effort, five pairs. The file-tools arm ran at 5ddaf3d; the plugin arm is a rerun at
`0fc1a2a` plus the session-hint clause "plus any document or section name the question gives"
(committed with this README), later the same day, with `--debrief` (after the measured run, not
counted). This corpus suggested none of the
changes since 0.20.3.

| Pair | Files tokens | Doktimoi tokens | Saved |
| ---: | ---: | ---: | ---: |
| 1 | 771,854 | 195,667 | 74.6% |
| 2 | 900,442 | 211,117 | 76.6% |
| 3 | 737,328 | 186,945 | 74.6% |
| 4 | 912,906 | 157,336 | 82.8% |
| 5 | 739,603 | 185,366 | 74.9% |
| Sum | 4,062,133 | 936,431 | 76.9% |

`check-token-pairs.mjs 5 files plugin` passes. Means per run: list-price cost $0.652 → $0.388,
rounds 25.6 → 5.4, calls 49.8 → 6.0.

Plugin arm runs of the same day, in git history before this README's last change (tokens per
run, go-18 missed):

| Code | Tokens | Rounds | go-18 missed |
| --- | ---: | ---: | ---: |
| 5ddaf3d | 233,544 | 7.0 | 1 of 5 |
| 3dfe534 (batch hint) | 218,901 | 6.2 | 2 of 5 |
| 0fc1a2a (read hint reserved for every cut question) | 228,470 | 6.4 | 1 of 5 |
| 0fc1a2a + name clause (this folder) | 187,286 | 5.4 | 2 of 5 |

Accuracy. Checker: supported 53 → 53, review 35 → 32 (not graded), value missing 7 → 1, uncited
0 → 9, false absence 0 in both, negatives 25/25 stated absent in both, invalid citations 0. By hand:

- go-10 (value missing, files 5, Doktimoi 1): the key's first number is "added in Go 1.21"; every
  answer gives the default (`auto`) and the `toolchain` directive. Checker false negative, found.
- go-11 files runs 2 and 4 (value missing): default and `default.pgo` stated without the version;
  found. Doktimoi runs 1–5 (uncited): the same facts cited from `doc/go1.21.md`, which states
  them; found.
- go-19 Doktimoi run 3 (uncited): `go test -fuzz=Fuzz` cited from `doc/tutorial/fuzz.md:304-310`,
  which states it; found.
- go-13 Doktimoi run 2 (uncited): placeholders vary by driver (`$1` for Postgres) cited from
  `doc/database/prepared-statements.md:5-12`, which states it; found.
- go-18 Doktimoi runs 3 and 5: both answer with `go mod init example.com/hello` from
  `call-module-code.html`, another tutorial; missed. Both asked "go mod init tutorial create
  go.mod" without the tutorial's name, and their debriefs say so, although the session hint now
  asks to keep a document name the question gives. The file-tools arm finds
  `getting-started.html` by name in 5 of 5.

So every graded item was found in both arms except go-18: Doktimoi missed it in 6 of the 20
plugin runs of the day (table above), file tools in 0 of 5. The release rule counts that as a
confirmed miss. The released 0.20.3 run had the same pattern (one of three plugin answers cited
another tutorial's `example.com/hello`, then graded as found), so it predates this branch.

Debrief leads: when a question names a document, its file name is the strongest clue, and the
file-tools arm uses it; three runs ask for the path or title to count in ranking.
