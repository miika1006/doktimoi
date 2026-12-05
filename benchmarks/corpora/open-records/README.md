# open-records (held-out corpus)

Tabular records from open data: lookup questions on single rows and join questions that need a
value from each of two tables sharing a key. Held out: tune only on the development corpora,
report results here.

- **Origin and licenses:** see `NOTICE`; per-file URL (pinned to a commit), SHA-256 and license in `sources.json`.
  World Bank population and GDP (CC BY 4.0, via the `datasets` organization), S&P 500
  constituents (CC BY-SA 4.0) and a real XLSX (readxl's `deaths.xlsx`, MIT repository).
- **Contents:** 6 files, about 1.2 MB: `world-bank/population.csv` and `world-bank/gdp.csv` (about 17,000
  rows each, key `Country Code` plus `Year`), `world-bank/top-economies.csv`, `sp500/constituents.csv`
  (503 rows) and `sp500/sector-counts.csv`, and `people/deaths.xlsx` (two sheets, with title text above
  the header and formulas with cached values).
- **Joins:** GDP per capita needs the GDP and population rows of the same country and year;
  the largest-economy question joins `top-economies.csv` to `population.csv` by country name;
  the energy-sector question joins `constituents.csv` to `sector-counts.csv`.
- **Questions:** `questions.json`, 20 questions (16 positive, 4 negative: 2 absent terms, 2 absent
  facts), 5 multi-source, 2 qualifier. Written 2026-12-05 before any tuning. `expected` phrases are
  Doktimoi's converted row text, e.g. `1="Finland" | 2="FIN" | 3="2024" | 4="5619911"`, not the raw CSV line.
  Arithmetic answers (per capita, growth) are computed from the cited rows, so a run is
  accurate only if it finds both rows.
- **Limits:** no Finnish source data (the Finnish-language open-data hosts were not reachable);
  only one XLSX file, a small fixture of real facts rather than a large statistical workbook.
