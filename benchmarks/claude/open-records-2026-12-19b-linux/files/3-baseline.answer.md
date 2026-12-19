I answered 17 of the 20 questions from the CSV files. Questions or-11 to or-13 are unanswered because the only source, `people/deaths.xlsx`, is a compressed Excel file. Every command that could open it (`unzip`, Node scripts) needed permission I didn't have, and the Read and Grep tools can't see inside it. If you allow one of those commands, I can answer them.

Per-capita GDP (or-03, or-04, or-05) is not a column in the files. I worked it out by hand as the `gdp.csv` value divided by the `population.csv` value for the same year, because the calculation commands were blocked too. `gdp.csv` doesn't state its unit or currency.

## or-01
Answer: 5,619,911 (Finland, 2024).
Sources: world-bank/population.csv:5016

## or-02
Answer: About 604.83 billion (604,827,393,488.58). `gdp.csv` doesn't name its unit or currency.
Sources: world-bank/gdp.csv:1, 12578

## or-03
Answer: About 53,156, worked out as GDP 298,729,432,711.72 ÷ population 5,619,911. There is no per-capita column in the documents.
Sources: world-bank/gdp.csv:4249; world-bank/population.csv:5016

## or-04
Answer: Norway. Its 2024 GDP per capita was about 89,889 (500,886,328,034.12 ÷ 5,572,279), against about 57,223 for Sweden (604,827,393,488.58 ÷ 10,569,709). Both figures are worked out from GDP and population.
Sources: world-bank/gdp.csv:10013, 12578; world-bank/population.csv:11682, 14688

## or-05
Answer: Noin 68 044 vuonna 2023, laskettuna BKT 404 651 706 117,56 ÷ väkiluku 5 946 952. Asukaskohtaista arvoa ei ole aineistossa valmiina.
Sources: world-bank/gdp.csv:3232; world-bank/population.csv:3893

## or-06
Answer: The United States was the largest economy in 2025, at 30.7697 trillion GDP. Its 2025 population was 341,784,857.
Sources: world-bank/top-economies.csv:1-261 (US at line 27); world-bank/population.csv:16537

## or-07
Answer: EQT Corporation is headquartered in Pittsburgh, Pennsylvania. The index has 21 energy companies.
Sources: sp500/constituents.csv:172 (and the Energy rows); sp500/sector-counts.csv:12

## or-08
Answer: 1957-03-04 (4 March 1957).
Sources: sp500/constituents.csv:101

## or-09
Answer: Information Technology and Financials, with 76 companies each. Industrials is first with 83.
Sources: sp500/sector-counts.csv:1-12

## or-10
Answer: 1997.
Sources: sp500/constituents.csv:276

## or-11
Answer: NOT DOCUMENTED (not determined). The only likely source, people/deaths.xlsx, is compressed and I didn't have permission to run any command that could open it.
Sources: people/deaths.xlsx (could not be read)

## or-12
Answer: NOT DOCUMENTED (not determined). The only likely source, people/deaths.xlsx, couldn't be opened, for the same reason as or-11.
Sources: people/deaths.xlsx (could not be read)

## or-13
Answer: NOT DOCUMENTED (not determined). The only likely source, people/deaths.xlsx, couldn't be opened, for the same reason as or-11.
Sources: people/deaths.xlsx (could not be read)

## or-14
Answer: 21 yritystä.
Sources: sp500/sector-counts.csv:12; sp500/constituents.csv (Energy-rivit)

## or-15
Answer: It grew by 52,678 people (about 0.95%), from 5,519,601 in 2023 to 5,572,279 in 2024.
Sources: world-bank/population.csv:11681-11682

## or-16
Answer: 1986. The first Aruba GDP row is 1986, while Aruba's population data goes back to at least 1980.
Sources: world-bank/gdp.csv:2; world-bank/population.csv:22-28

## or-17
Answer: NOT DOCUMENTED. Aruba's GDP data starts in 1986 (405,586,592.18), so there is no 1985 value, although Aruba's 1985 population (61,728) is listed.
Sources: world-bank/gdp.csv:2; world-bank/population.csv:27

## or-18
Answer: NOT DOCUMENTED. Finland's population data stops at 2025 (5,646,436) and contains no projections.
Sources: world-bank/population.csv:5015-5017

## or-19
Answer: NOT DOCUMENTED. The documents contain only GDP, population, S&P 500 and deaths data, with no unemployment figures.
Sources: world-bank/population.csv, world-bank/gdp.csv, world-bank/top-economies.csv, sp500/sector-counts.csv (headers/contents checked)

## or-20
Answer: NOT DOCUMENTED. For Sweden the documents have only GDP (604,827,393,488.58 in 2024) and population, with no inflation data.
Sources: world-bank/gdp.csv:12578; world-bank/population.csv:14688; world-bank/top-economies.csv