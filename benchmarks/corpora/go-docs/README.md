# go-docs (held-out, English)

Product and user documentation of a different kind than API reference: the Go project's
guides, tutorials, FAQ, release notes (Go 1 to 1.28), module and security documentation
and the go.mod reference. 131 files, 2.7 MB: 36 HTML (some with template syntax and
embedded tables) and 95 Markdown (some with embedded HTML tables).

- Origin: https://github.com/golang/website, `_content/doc/**` and `_content/ref/mod.md`,
  pinned to commit `4442517f30af4a467ed3ae6477f428523546470c` (URLs and SHA-256 per file in
  `sources.json`; bytes unchanged). Images, scripts and the blog/tour/talks content are left out.
- License: content CC BY 4.0, code BSD-3-Clause, Copyright The Go Authors (`LICENSE`, `NOTICE.md`).
- Questions: `questions.json`, 24 questions (19 positive, 5 negative: 3 absence by terms,
  2 by fact), 2 multi-source, 7 needing a qualifier or version exception, 4 with code, 1 with a table.
  Written on 2026-12-05 from the documents before any tuning; `expected` phrases are checked
  against Doktimoi's converted text, `queries` are first-round queries from the question alone.
- Note: many answers sit in release notes whose structure repeats across versions, so a
  question often needs the right version file.
- Role: held out. Do not tune retrieval on it.
- Check: `node benchmarks/corpora/verify-questions.mjs benchmarks/corpora/go-docs`
