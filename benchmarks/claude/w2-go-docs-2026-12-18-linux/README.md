# W2/W3 variants on the Go documentation held-out set, Claude Code on Linux

Plugin arm only, five pairs each, 18–19 December 2026, `claude-opus-5-5` at medium effort,
development branch, [go-docs corpus](../../corpora/go-docs/) (24 questions, 5 with no answer).
`default`, `w2a` and `next-read` ran on Claude Code 2.1.352. The first `w2b` arm stopped after
four pairs at the 5-hour usage limit; Claude Code had updated to 2.1.353 by the time the limit
reset and the runner refuses to resume across versions, so `w2b` was rerun in full on 2.1.353
together with a second default arm (`default-2.1.353`). The four-pair attempt is not kept.

| Variant | Claude Code | Mean tokens | vs default (same version) | Model rounds | batch / read | Supported | Value missing | go-18 right tutorial |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| default | 2.1.352 | 238,203 | | 7.2 | 25 / 11 | 50 | 4 | 4/5 |
| `w2a` | 2.1.352 | 256,601 | +7.7% | 7.2 | 30 / 14 | 53 | 1 | 4/5 |
| `next-read` | 2.1.352 | 232,595 | −2.4% | 6.8 | 27 / 9 | 52 | 3 | 4/5 |
| default | 2.1.353 | 262,306 | | 7.2 | 29 / 11 | 54 | 0 | 4/5 |
| `w2b` | 2.1.353 | 251,030 | −4.3% | 7.2 | 25 / 13 | 54 | 2 | 2/5 |

Every arm stated all 25 absent facts with no false absence. The two default arms differ by 10%
in tokens with the same settings, which bounds what five pairs can show.

Reviewed by hand:
- **go-11** is "uncited" in nearly every answer of every arm: the answers are right and cite
  the same facts in `doc/go1.21.md` instead of `doc/pgo.md`. A checker false negative.
- **go-10** "value missing (1.21)": the answers give `auto` and the `toolchain` directive but
  not that the directive came with Go 1.21. A missing detail, counted as the checker says.
- **go-18** asks for the command in the *getting started* tutorial (`go mod init example/hello`).
  Three `w2b` answers gave the *create-module* tutorial's `go mod init example.com/greetings`
  instead; one answer in each other arm did the same. A real miss, more often with `w2b`
  (3/5 against 1/5); by AGENTS.md it decides only after a repeat of five pairs.
- `next-read` answer 5 cites `toolchain.md` without its folder (one invalid citation).

```sh
O=benchmarks/claude/w2-go-docs-2026-12-18-linux
node benchmarks/claude/summarize-runs.mjs $O/default $O/w2a $O/next-read $O/default-2.1.353 $O/w2b-2.1.353
node benchmarks/followups.mjs $O/default $O/w2a $O/next-read $O/default-2.1.353 $O/w2b-2.1.353
for v in default w2a next-read default-2.1.353 w2b-2.1.353; do node benchmarks/corpora/check-answers.mjs benchmarks/corpora/go-docs $O/$v; done
```

A five-pair repeat of `default` and `w2b`: [repeat.md](repeat.md).
