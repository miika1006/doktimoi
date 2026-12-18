# Repeat of default and w2b on go-docs (19 December 2026, Claude Code 2.1.353)

| Arm | Mean tokens | Model rounds | Supported | Value missing | go-18 right tutorial |
| --- | ---: | ---: | ---: | ---: | ---: |
| `default-repeat` | 226,743 | 6.4 | 53 | 2 | 3/5 |
| `w2b-repeat` | 238,103 (+5.0%) | 6.8 | 55 | 1 | 3/5 |

Over ten pairs on 2.1.353 (`default-2.1.353` + `default-repeat` against `w2b-2.1.353` +
`w2b-repeat`): 244,525 against 244,567 tokens, go-18 7/10 against 5/10. Absent facts 25/25 and
no false absence in both.
