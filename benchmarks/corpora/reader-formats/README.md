# reader-formats (documents for the readers, English and Finnish)

232 public documents in the formats that the [own readers](../../../docs/own-readers-plan.md) read better or anew: PDF, Word, Excel,
PowerPoint, CSV, HTML, e-mail, EPUB and the old Office formats. 71 MB.

- **The documents are not in the repository**, because most state no licence. `sources.json` has the address, SHA-256 and origin of
  each; `node benchmarks/corpora/fetch-docs.mjs benchmarks/corpora/reader-formats` downloads and checks them.
- **Origin:** GovDocs1 and CC-MAIN-2021-31-PDF-UNTRUNCATED of [Digital Corpora](https://digitalcorpora.org), Word files of
  [docx-corpus](https://github.com/superdoc-dev/docx-corpus), and the test files of Apache POI, Apache Tika and pdf.js at fixed commits.
- **Choice:** drawn with fixed random seeds among the files that have the feature of a group, such as a CSV file with rows of uneven
  length. No search result was looked at.
- **Questions:** `reading.json`, 40 questions in ten groups. Each is asked alone, and counts as answered when the value stands in a
  passage shown, in its row or under its column: `node benchmarks/own-readers/ask-questions.mjs <checkout>`. One agent wrote them from
  the rendered documents, and another checked them, before the readers were changed.
  Afterwards only the names of 54 documents changed: they had been saved without `.docx` or `.xlsx`, so no version read them.
