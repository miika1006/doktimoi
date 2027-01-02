# public-pdf (held-out, sealed, Finnish and English)

Ten public PDFs, most of them of Finnish authorities, with ten questions, for the first agent runs after the [own readers](../../../docs/own-readers-plan.md).

- **Sealed:** nobody looks at how the search does on these questions before those runs. The tools leave out a folder whose
  `questions.json` has the `sealed` line.
- **The documents are not in the repository**, because they state no licence. `sources.json` has the address and SHA-256 of each;
  `node benchmarks/corpora/fetch-docs.mjs benchmarks/corpora/public-pdf` downloads and checks them.
- **Origin:** CC-MAIN-2021-31-PDF-UNTRUNCATED and GovDocs1 of [Digital Corpora](https://digitalcorpora.org), drawn with a fixed random seed.
- **Check:** `node benchmarks/corpora/verify-questions.mjs benchmarks/corpora/public-pdf`
- **Judging:** an answer counts when it has the value with its sign, for the right row and column (`reading` in `questions.json`). A phrase such as "-48" alone is too short for a check by program, so the answers are read.
- **With 0.22.1 the check misses some phrases:** three of the PDFs store the minus sign as a soft hyphen, which that version leaves out.
