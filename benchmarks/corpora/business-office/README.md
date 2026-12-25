# business-office (held-out, English, Excel and Word)

197 working files of many trades: Excel workbooks, Word documents and some PDFs, such as price lists, rosters, protocols, policies, schedules and e-mails.

- Origin: [burtenshaw/gdpval-excel](https://huggingface.co/datasets/burtenshaw/gdpval-excel) at revision `a075bde77bfd499aec79ef5e084171dee3122c00`, reference files of
  OpenAI's GDPval tasks. Four Word files are left out because their link table is not valid XML, which today's converter cannot read.
- License: not stated, which is why the files are fetched and not kept here.
- Questions: 25 (20 positive, 5 absent by terms), 36 expected phrases. One phrase of bo-20 is in a price table that exists only as a picture.
- The documents are **not in this repository**. `node benchmarks/corpora/fetch-docs.mjs benchmarks/corpora/business-office` downloads them and checks every SHA-256 against `sources.json`.
- Role: held out. Do not tune retrieval on it. Sealed: no search was run on these questions before the first agent runs (`sealed` in `questions.json` keeps the offline metric from printing search output).
- Written on 2026-12-25 by the session that also wrote the session leftovers, from sections drawn at random and the documents around them, read as plain converted text. Skipped were
  sections nobody would ask about. Every quote and absent term was checked with `verify-questions.mjs`, which reads the text the index holds.
- Check: `node benchmarks/corpora/verify-questions.mjs benchmarks/corpora/business-office`
