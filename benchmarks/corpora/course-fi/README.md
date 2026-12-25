# course-fi (held-out, Finnish, long Markdown)

The Finnish text of the open university course Full Stack: 57 Markdown files, 1.16 MB, chapters of up to 60 kB with code, exercises and front matter.

- Origin: `src/content/*/fi/*.md` of [fullstack-hy2020/fullstack-hy2020.github.io](https://github.com/fullstack-hy2020/fullstack-hy2020.github.io) at commit `9c24482abcf387699d0f36bcdff5811dbe2ce5a7`, bytes unchanged.
- License: CC BY-NC-SA 3.0, which is why the files are fetched and not kept here.
- Questions: 25 (20 positive, 5 absent by terms), 40 expected phrases.
- The documents are **not in this repository**. `node benchmarks/corpora/fetch-docs.mjs benchmarks/corpora/course-fi` downloads them and checks every SHA-256 against `sources.json`.
- Role: held out. Do not tune retrieval on it. Sealed: no search was run on these questions before the first agent runs (`sealed` in `questions.json` keeps the offline metric from printing search output).
- Written on 2026-12-25 by the session that also wrote the session leftovers, from sections drawn at random and the documents around them, read as plain converted text. Skipped were
  sections nobody would ask about. Every quote and absent term was checked with `verify-questions.mjs`, which reads the text the index holds.
- Check: `node benchmarks/corpora/verify-questions.mjs benchmarks/corpora/course-fi`
