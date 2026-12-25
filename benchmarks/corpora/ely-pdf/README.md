# ely-pdf (held-out, Finnish PDF)

70 PDF files, 75 MB, of the Finnish regional centres for economic development, transport and the environment (ELY): decisions, announcements, grant guides, employment
reviews with tables, target documents, a fishery newsletter and an annual report of 192 pages. A few are in Swedish. Many pages hold charts and scans that are read as pictures.

- Origin: files of `www.ely-keskus.fi` in the public [CC-MAIN-2021-31-PDF-UNTRUNCATED](https://digitalcorpora.org/corpora/file-corpora/cc-main-2021-31-pdf-untruncated/) collection.
  Drawn with seed 20261225 from 538; PDFs without a text layer or under 150 words were left out, and at most 14 are monthly employment reviews.
- License: documents of public authorities, no licence stated in the collection. Officials are named in them as they published it; no question asks about a person.
- Questions: 25 (20 positive, 5 absent by terms), 35 expected phrases; two questions need two documents, one crosses languages.
- Building the index reads 600 pictures: 24 minutes on 4 processors, also in the check below. Build it once for each version and give it to the runner with `--prepared`.
- The documents are **not in this repository**. `node benchmarks/corpora/fetch-docs.mjs benchmarks/corpora/ely-pdf` downloads them and checks every SHA-256 against `sources.json`.
- Role: held out. Do not tune retrieval on it. Sealed: no search was run on these questions before the first agent runs (`sealed` in `questions.json` keeps the offline metric from printing search output).
- Written on 2026-12-25 by the session that also wrote the session leftovers, from sections drawn at random and the documents around them, read as plain converted text. Skipped were
  sections nobody would ask about. Every quote and absent term was checked with `verify-questions.mjs`, which reads the text the index holds.
- Check: `node benchmarks/corpora/verify-questions.mjs benchmarks/corpora/ely-pdf`
