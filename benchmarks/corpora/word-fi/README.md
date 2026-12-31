# word-fi (held-out, Finnish, Word)

52 Finnish Word documents of public bodies and associations: self-monitoring plans, contract terms, government proposals, budgets, instructions, price lists, templates and a few forms.

- Origin: files listed as Finnish in the catalogue [superdoc-dev/docx-corpus](https://huggingface.co/datasets/superdoc-dev/docx-corpus), fetched from `docxcorp.us`. 210 rows were drawn at
  random, the first 75 downloaded, and near copies, other languages and three minutes or agendas about named people left out. The file names were written from the titles.
- License: the catalogue is ODC-BY; the documents state none, which is why they are fetched and not kept here.
- Questions: 25 (20 positive, 5 absent by terms), 34 expected phrases. Many answers have an exception or a second value close by.
- The documents are **not in this repository**. `node benchmarks/corpora/fetch-docs.mjs benchmarks/corpora/word-fi` downloads them and checks every SHA-256 against `sources.json`.
- Role: held out. Do not tune retrieval on it. Sealed: no search was run on these questions before the first agent runs (`sealed` in `questions.json` keeps the offline metric from printing search output).
- Written on 2026-12-25 by the session that also wrote the session leftovers, from sections drawn at random and the documents around them, read as plain converted text. Skipped were
  sections nobody would ask about. Every quote and absent term was checked with `verify-questions.mjs`, which reads the text the index holds.
- Check: `node benchmarks/corpora/verify-questions.mjs benchmarks/corpora/word-fi`
