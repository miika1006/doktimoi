# sqlalchemy (held-out, English)

Guides and reference of a Python database library: the SQLAlchemy 2.1.10 documentation with its
tutorial, ORM, Core and dialect parts, FAQ, error list and glossary. 152 reStructuredText files,
2.2 MB, from 3 to 2,822 lines. The API reference is mostly `.. autoclass::` lines; the docstrings
they pull in are not in the files, so many parameter defaults are absent.

The set was sealed until 23 December 2026: nobody had read search output for these documents before the
agent runs that compared three searches. Those runs are recorded in the branch `claude/coverage-search`
(`benchmarks/claude/simple-core-2026-12-23-linux` and `coverage-search-2026-12-23-linux`). Since then the
set is an ordinary held-out one. For a new one, a top-level `sealed` line in `questions.json` keeps
`offline-metric.mjs` from printing its search output by default.

- Origin: `doc/build/**/*.rst` without `changelog/` from the source package `sqlalchemy-2.1.10.tar.gz`
  on [PyPI](https://pypi.org/project/SQLAlchemy/2.1.10/), SHA-256
  `fea5643722303be9cd9a9bb18924fb451046522d3a83d9b1dea118411575b182`; bytes unchanged. `sources.json`
  has the SHA-256 per file, and the part of its URLs after `#` is the path inside the package.
- License: MIT (`LICENSE` from the package).
- Formats: reStructuredText only, indexed as source text.
- Questions: `questions.json`, 25 questions (20 positive, 5 negative: 2 absence by terms, 3 absence
  by fact), 6 answered by tables or lists, 2 by a code block, 2 multi-source, 9 needing a qualifier
  or exception; the answers are in 21 documents. `queries` are what somebody would try first from
  the question alone.
- Written on 2026-12-23 by a separate agent that had the documents, node-api's `questions.json` as a
  format example and a format check. Its call log shows no other file, no network use and no search
  tool. The repository's `AGENTS.md`, which describes Doktimoi in general, was in its context. Every
  answer, quote and absence was then checked by hand with plain text search; nothing was changed.
- Role: held out. Do not tune retrieval on it.
- Check: `node benchmarks/corpora/verify-questions.mjs benchmarks/corpora/sqlalchemy`

## Judging answers

`check-answers.mjs` can compare a number only in sa-01, sa-02, sa-07 and sa-10 (there the first of
two), so it marks the other 16 answerable questions `review`. The library is well known and a model may
remember an answer, so the cited lines must hold it.

- sa-02: the footnote says only "Supports version 1.3.x only at the moment." Repeating it is enough;
  the answer need not add that 2.1 is therefore not covered.
- sa-13: the page announces a table of supported versions, but it is generated and not in the file.
- sa-20: the versioning page names `Query.update()`, not `session.execute(update(...))`. Its general
  sentence, that the feature only applies to a flush, covers the case asked.
