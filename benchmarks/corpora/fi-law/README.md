# fi-law (held-out corpus)

Finnish statutes and decrees with inflection and cross-references. Held out: tune only on the
development corpora, report results here.

- **Origin:** consolidated Finnish legislation from Finlex open data, as Markdown from
  https://github.com/LawCodex/fi, retrieved by that project on 2026-10-11.
- **Pin:** commit `d0f021cf248aa866acfa84982a5b36a05df089c3`; every file's URL and SHA-256 is in `sources.json`.
- **License:** CC BY 4.0 (Finlex); see `NOTICE`.
- **Contents:** 72 files, about 2.8 MB, all `.md`: 60 acts (`docs/lait/<year>/`) and 12 decrees
  (`docs/asetukset/<year>/`). Includes tables (holiday-pay coefficients, alcohol tax table), amendment
  markers and notes on future entry into force.
- **Selection:** 16 well-known acts (working time, annual holidays, tenancy, citizenship, data
  protection, patient rights...) plus acts and decrees chosen by a hash of the path from files of
  12-80 kB (so the choice was not tuned to the questions).
- **Questions:** `questions.json`, 26 questions (21 positive, 5 negative: 3 absent terms, 2 absent
  facts), 2 multi-source, 15 with a qualifier, 3 English cross-language questions, 2 table questions.
  Written 2026-12-05 from the documents before any tuning; phrased as a user would ask, not copied
  from the text. `queries` are first-round queries an agent might write; `expected` phrases are
  verbatim in Doktimoi's converted text (whitespace and case normalized).
  Deviation from the original key: the `answer` of fl-20 (beer tax) was written as 38,05 c/cl from the
  superseded 2021/1179 table (1471-laki-alkoholi-ja-alkoholijuomaverosta.md:766); the statute's tables in force
  (lines 159 and 299, from 1.4.2026 and 1.1.2026) give 36,71, so the answer and the
  `expected` phrase were corrected to the tables in force on 2026-12-10.
