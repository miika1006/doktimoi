# mixed-notes (held-out corpus)

A mixed Finnish/English documentation collection: the Markdown sources of the Digitraffic
site (Fintraffic's open traffic data service). Most pages exist as a Finnish and an English
version, some only in one language (a few 2017 posts, two script pages, one Swedish page), and
some English pages are shorter than the Finnish ones. Held out: tune only on the development
corpora, report results here.

- **Origin:** https://github.com/tmfg/digitraffic (Fintraffic), folders `_posts`, `pages`, `_developments`.
- **Pin:** commit `d8dac2942200c61c71ec2e353af7c0b80e0680ef`; each file's URL and SHA-256 is in `sources.json`.
- **License:** CC BY 4.0 for the site content; see `NOTICE`.
- **Contents:** 358 `.md` files, about 1.8 MB (217 news and outage posts, 58 documentation pages with
  tables and code, 68 development notes; about half Finnish, half English).
- **Questions:** `questions.json`, 24 questions (20 positive, 4 negative: 2 absent terms, 2 absent
  facts), 2 multi-source, 8 with a qualifier, 3 English cross-language questions about Finnish-only
  posts, 5 table questions. Written 2026-12-05 from the documents before any tuning; paraphrased,
  not copied. `queries` are first-round queries an agent might write; `expected` phrases are
  verbatim in Doktimoi's converted text (whitespace and case normalized).
- Note: the English and Finnish versions repeat each other, so a question may be answerable
  from either; `expected` lists the source that was used to write the answer key.
