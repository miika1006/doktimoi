# rust-reference (held-out, English)

The reference of the Rust language: 121 Markdown files, 1.4 MB, with rule labels (`r[...]`), grammar blocks, code, tables, notes and edition notes.

- Origin: `src/` of [rust-lang/reference](https://github.com/rust-lang/reference) at commit `e88e83147c199adbf35ebf3619278fb20d310037`, bytes unchanged. `sources.json` has the
  URL and SHA-256 of each file.
- License: MIT or Apache-2.0 (`LICENSE-MIT`, `LICENSE-APACHE`).
- Questions: `questions.json`, 25 questions (21 positive, 4 negative: 3 absence by terms, 1 by fact) in 21 documents, 40 needed places, 12 with a qualifier or exception.
- Topics were drawn at random: sections of over 450 characters, one a file, without those used in [`pointed-to.json`](../../replay/pointed-to.json). Going down the drawn list, a
  section was skipped when it held no rule somebody would ask about. None was chosen because it points to another text.
- Written on 2026-12-25 by the session that also wrote the session leftovers, before any search was run on these questions. Every quote and absent term was checked with
  `verify-questions.mjs` and plain text search. The same documents, not these questions, had served in the free test of following references.
- Role: held out. Do not tune retrieval on it. It was sealed until its [first agent runs](../../claude/rust-reference-2026-12-25-linux/README.md) were recorded.
- Check: `node benchmarks/corpora/verify-questions.mjs benchmarks/corpora/rust-reference`

## Judging answers

`check-answers.mjs` accepts many answers for a number or a name in backticks alone, and in the first runs two of those were incomplete. Read all of them. Rust is well known and a model may remember an answer, so the cited lines must hold it. An answer is right when it
has the conclusion and every condition of `answer` that the question asks for; an extra true detail does no harm.

- rr-12: the table of register classes gives r0 to r7; the frame pointer is in the table of reserved registers further down. Both are asked for. The same table rules out r6 on ARM, which the reference answer leaves out: naming it is right, leaving it out is no fault.
- rr-15: the only mention is the WebAssembly target feature `tail-call`.
- rr-22: "no, not before 2024" is enough.
- rr-25: "yes" needs its limit, a variant that is marked itself.
