# W2/W3 variants on Finnish statutes, Claude Code on Linux

Plugin arm only, five pairs each, 18 December 2026, Claude Code 2.1.352, `claude-opus-5-5` at
medium effort, development branch. Each folder sets `DOKTIMOI_EXPERIMENT` (recorded as
`experiment` in `summary.json`); the default is the plugin arm of
[fi-law-2026-12-18-linux](../fi-law-2026-12-18-linux/README.md), same commit of the skill.
The three variants ran at the same time.

| Variant | Mean tokens | vs default | Model rounds | Calls | batch / read | `partial output_cap` lines | Accuracy |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| default | 232,043 | | 5.8 | 7.6 | 28 / 10 | 124 of 172 | 70 supported, 0 false absence, 25/25 absent |
| `w2a` (more condition words) | 213,558 | −8.0% | 5.4 | 7.4 | 26 / 11 | 139 of 182 | same |
| `w2b` (lend spare budget across files) | 227,260 | −2.1% | 5.8 | 7.4 | 24 / 12 | 133 of 175 | same |
| `next-read` (one combined read line) | 245,724 | +5.9% | 6.0 | 7.8 | 26 / 13 | 137 of 178 | same |

fl-01 cites vuosilomalaki §5 in all 15 variant answers. The 35 review items per arm were not
hand-graded. One corpus and five pairs: the differences are within the spread seen between
runs of the same arm (plugin pairs here range 172,826–318,240 tokens), so no variant is decided
on this corpus alone. The other corpora are in the `w2-*` folders next to this one.

```sh
D=benchmarks/claude/fi-law-2026-12-18-linux/plugin; O=benchmarks/claude/w2-fi-law-2026-12-18-linux
node benchmarks/claude/summarize-runs.mjs $D $O/w2a $O/w2b $O/next-read
node benchmarks/followups.mjs $D $O/w2a $O/w2b $O/next-read
for v in w2a w2b next-read; do node benchmarks/corpora/check-answers.mjs benchmarks/corpora/fi-law $O/$v; done
```
