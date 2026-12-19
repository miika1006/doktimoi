# Plugin arm with the tabular start (cbae74c)

Five plugin runs at cbae74c, where the session hint in the parent folder says to start with
`files`, paired with `../files`. Tokens: 126,555 / 365,247 / 170,340 / 149,891 / 221,090 (mean
206,625 against 182,130 for `../plugin`). Pair 2 used more tokens than its files run (227,602).

Run 2's debrief and call log: the `files` template had no lookup example, so the agent read
`references/retrieve.md` (8,452 characters); multi-line JSON in `--requests` needed approval; and a
lookup of Profession=politician in `people/deaths.xlsx` returned `partial output_cap` with no rows.
The cause of the last: each matched sheet row cited its whole 14-row passage, and the sheets'
note rows were cited as unmatched-layout examples in the same all-or-nothing record group. The
next commit trims sheet matches to the header and matched rows, cites layout examples only when
nothing matched, and adds a one-line lookup example to the template. Superseded by the repeat
after that commit.
