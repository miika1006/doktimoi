# node-api (held-out, English)

English API reference with many code blocks and tables: the complete Node.js `doc/api`
Markdown set (62 files, 3.3 MB, every module listed in `doc/api/index.md`).

- Origin: https://github.com/nodejs/node, `doc/api/*.md`, pinned to tag `v22.12.0`
  (URLs in `sources.json`, SHA-256 per file; bytes are unchanged).
- License: MIT (`LICENSE` holds the MIT text from the repository's `LICENSE`).
- Formats: Markdown only.
- Questions: `questions.json`, 25 questions (20 positive, 5 negative: 2 absence by terms,
  3 absence by fact), 6 answered by tables or lists, 1 by a code block, 2 multi-source,
  10 needing a qualifier or exception. Written on 2026-12-05 from the documents before any
  tuning, phrased as a user would ask. `expected` phrases are checked against Doktimoi's
  converted text; `queries` are what an agent would try first from the question alone.
- Role: held out. Do not tune retrieval on it; report results next to the dev corpora.
- Check: `node benchmarks/corpora/verify-questions.mjs benchmarks/corpora/node-api`
