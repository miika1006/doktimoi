I answered 17 of the 20 questions. I couldn't answer the three about deaths (or-11 to or-13) because I wasn't able to open `people/deaths.xlsx`. The file tools can't read the `.xlsx` format, and every shell or Node attempt to unpack it was blocked waiting for approval. Those three answers are unchecked, not confirmed missing. If you approve one Node command that extracts the spreadsheet, I can answer them.

GDP per capita isn't a column in the data. For or-03, or-04 and or-05 I divided GDP in `gdp.csv` by population in `population.csv`.

## or-01
Answer: 5,619,911 (2024).
Sources: world-bank/population.csv:5016

## or-02
Answer: About US$604.83 billion (604,827,393,488.58 current US$) in 2024.
Sources: world-bank/gdp.csv:12578

## or-03
Answer: About US$53,156. The data has no per-capita figure, so this is GDP (US$298,729,432,712) ÷ population (5,619,911).
Sources: world-bank/gdp.csv:4249; world-bank/population.csv:5016

## or-04
Answer: Norway. Its figure is about US$89,889 (500.89 bn ÷ 5,572,279), against about US$57,223 for Sweden (604.83 bn ÷ 10,569,709). Both are calculated from GDP and population.
Sources: world-bank/gdp.csv:10013,12578; world-bank/population.csv:11682,14688

## or-05
Answer: Noin 68 044 USD. Laskettu jakamalla BKT (404 651 706 118 USD) väkiluvulla (5 946 952), koska aineistossa ei ole valmista asukaskohtaista lukua.
Sources: world-bank/gdp.csv:3232; world-bank/population.csv:3893

## or-06
Answer: The largest economy in 2025 was the United States, with GDP of 30.77 trillion US$. It had 341,784,857 people.
Sources: world-bank/top-economies.csv:2-261 (largest 2025 value at line 27); world-bank/gdp.csv:14165; world-bank/population.csv:16537

## or-07
Answer: EQT Corporation (Pittsburgh, Pennsylvania). The index has 21 Energy-sector companies.
Sources: sp500/constituents.csv:172 (21 Energy rows); sp500/sector-counts.csv:12

## or-08
Answer: 1957-03-04.
Sources: sp500/constituents.csv:101

## or-09
Answer: Information Technology and Financials, with 76 companies each. Industrials is first with 83.
Sources: sp500/sector-counts.csv:2-4

## or-10
Answer: 1997.
Sources: sp500/constituents.csv:276

## or-11
Answer: NOT DOCUMENTED (unchecked). The only possible source, people/deaths.xlsx, could not be opened here, and a text search of it found no match because the file is compressed.
Sources: people/deaths.xlsx (not readable)

## or-12
Answer: NOT DOCUMENTED (unchecked). Same reason as or-11: people/deaths.xlsx could not be opened.
Sources: people/deaths.xlsx (not readable)

## or-13
Answer: NOT DOCUMENTED (unchecked). Same reason as or-11: people/deaths.xlsx could not be opened.
Sources: people/deaths.xlsx (not readable)

## or-14
Answer: 21 yritystä.
Sources: sp500/sector-counts.csv:12; sp500/constituents.csv (21 Energy-riviä)

## or-15
Answer: It grew by 52,678 people, from 5,519,601 to 5,572,279.
Sources: world-bank/population.csv:11681-11682

## or-16
Answer: 1986.
Sources: world-bank/gdp.csv:2

## or-17
Answer: NOT DOCUMENTED. Aruba's GDP data starts in 1986 (US$405,586,592); the only 1985 figure for Aruba is population (61,728).
Sources: world-bank/gdp.csv:2-5; world-bank/population.csv:27

## or-18
Answer: NOT DOCUMENTED. The population data has no projections; the latest Finland figure is 5,646,436 for 2025.
Sources: world-bank/population.csv:5015-5017

## or-19
Answer: NOT DOCUMENTED. The documents only contain GDP, population and S&P 500 data, with no unemployment figures.
Sources: world-bank/gdp.csv; world-bank/population.csv; world-bank/top-economies.csv

## or-20
Answer: NOT DOCUMENTED. The documents only contain GDP and population data for Sweden, with no inflation figures.
Sources: world-bank/gdp.csv:12577-12579; world-bank/population.csv:14687-14689