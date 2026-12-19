# go-docs, 2026-12-19 (Linux, Claude Code, development branch)

Go documentation in Markdown and HTML, 19 answerable and 5 unanswerable questions
([questions](../../corpora/go-docs/questions.json)). Claude Code 2.1.353 with claude-opus-5-5 at
medium effort, five pairs. The file-tools arm ran at 5ddaf3d; the plugin arm is a rerun at
`3dfe534` later the same day (session hint: send every batch of more than 20 questions at once),
with `--debrief` (after the measured run, not counted). This corpus suggested none of the
changes since 0.20.3.

| Pair | Files tokens | Doktimoi tokens | Saved |
| ---: | ---: | ---: | ---: |
| 1 | 771,854 | 201,404 | 73.9% |
| 2 | 900,442 | 230,882 | 74.4% |
| 3 | 737,328 | 255,510 | 65.3% |
| 4 | 912,906 | 207,036 | 77.3% |
| 5 | 739,603 | 199,672 | 73.0% |
| Sum | 4,062,133 | 1,094,504 | 73.1% |

`check-token-pairs.mjs 5 files plugin` passes. Means per run: list-price cost $0.652 → $0.432,
rounds 25.6 → 6.2, calls 49.8 → 7.0. The plugin arm at 5ddaf3d (in git history before this
README's last change) used 233,544 tokens and 7.0 rounds per run; the rerun 218,901 (−6.3%).

Accuracy. Checker: supported 53 → 52, review 35 → 33 (not graded), value missing 7 → 2, uncited
0 → 8, false absence 0 in both, negatives 25/25 stated absent in both, invalid citations 0. By hand:

- go-10 (value missing, files 5, Doktimoi 2): the key's first number is "added in Go 1.21"; every
  answer gives the default (`auto`) and the `toolchain` directive. Checker false negative, found.
- go-11 files runs 2 and 4 (value missing): default and `default.pgo` stated without the version;
  found. Doktimoi runs 1–5 (uncited): the same facts cited from `doc/go1.21.md`, which states
  them; found.
- go-13 Doktimoi run 4 (uncited): placeholders vary by driver (`$1` for Postgres) cited from
  `doc/database/prepared-statements.md:9-12`, which states it; found.
- go-18 Doktimoi runs 2 and 4: run 2 answers with the create-module tutorial's
  `example.com/greetings`, run 4 with a generic `go mod init example/mymodule` and says it did not
  open the getting-started page; both missed. Their asks were "go mod init getting started
  tutorial" beside "tutorial create module go mod init greetings" (run 2) and "go mod init
  tutorial" (run 4). The file-tools arm finds `getting-started.html` by name in 5 of 5.

So every graded item was found in both arms except go-18, missed by Doktimoi in 2 of 5 here and 1
of 5 at 5ddaf3d (3 of 10), against 0 of 5 with file tools. The release rule counts that as a
confirmed miss. The released 0.20.3 run had the same pattern (one of three plugin answers cited
another tutorial's `example.com/hello`, then graded as found), so it predates this branch.

Debrief leads: when a question names a document, its file name is the strongest clue, and the
file-tools arm uses it; three runs ask for the path or title to count in ranking.
