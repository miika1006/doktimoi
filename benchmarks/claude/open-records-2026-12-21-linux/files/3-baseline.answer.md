I answered 16 of the 20 questions from the files and marked 4 as not documented. The folder has only six data files: World Bank GDP, population and top-economies data, two S&P 500 files and a two-sheet spreadsheet of deaths. Some answers are my own calculations from the data, not values stated in the files:
- **Per-capita GDP (or-03, or-04, or-05):** there is no per-capita file, so I divided GDP by population.
- **Death dates (or-11, or-13):** the spreadsheet stores dates as Excel serial numbers, which I converted.
- **Population growth (or-15):** I subtracted the 2023 figure from the 2024 one.

## or-01
Answer: 5,619,911 (2024).
Sources: world-bank/population.csv:5016

## or-02
Answer: About 604.83 billion US dollars (604,827,393,488.58). The file gives no unit; the matching top-economies figures are in trillions, which points to current US dollars.
Sources: world-bank/gdp.csv:12578

## or-03
Answer: About 53,155 US dollars. This is calculated as GDP of 298,729,432,711.72 divided by population of 5,619,911; no per-capita figure is given directly.
Sources: world-bank/gdp.csv:4249; world-bank/population.csv:5016

## or-04
Answer: Norway. It had about 89,889 dollars per person (500.89 billion ÷ 5,572,279), against about 57,223 for Sweden (604.83 billion ÷ 10,569,709). Both figures are calculated from GDP and population.
Sources: world-bank/gdp.csv:10013,12578; world-bank/population.csv:11682,14688

## or-05
Answer: Noin 68 044 dollaria asukasta kohti. Luku on laskettu jakamalla BKT 404 651 706 117,56 väkiluvulla 5 946 952; valmista asukaskohtaista lukua aineistossa ei ole.
Sources: world-bank/gdp.csv:3232; world-bank/population.csv:3893

## or-06
Answer: The United States was the largest economy in 2025 (30.7697 trillion). Its 2025 population was 341,784,857.
Sources: world-bank/top-economies.csv (United States 2025 vs. other 2025 rows); world-bank/gdp.csv:14165; world-bank/population.csv:16537

## or-07
Answer: EQT Corporation (Oil & Gas Exploration & Production, Pittsburgh, Pennsylvania). The Energy sector has 21 companies.
Sources: sp500/constituents.csv:172; sp500/sector-counts.csv:12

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
Answer: 18 March 2017. He was a musician and was 90 years old.
Sources: people/deaths.xlsx, sheet "arts", row 8

## or-12
Answer: She was a scientist and was 88 when she died on 25 December 2016.
Sources: people/deaths.xlsx, sheet "other", row 6

## or-13
Answer: Two people are listed as politicians, so the question has no single answer. Fidel Castro died on 25 November 2016, aged 90. Jo Cox died on 16 June 2016, aged 41. The list does not record gender, so it can't settle which one "he" means.
Sources: people/deaths.xlsx, sheet "other", rows 9 and 11

## or-14
Answer: 21 yritystä.
Sources: sp500/sector-counts.csv:12; sp500/constituents.csv (21 riviä, joiden GICS-sektori on Energy)

## or-15
Answer: It grew by 52,678 people, from 5,519,601 in 2023 to 5,572,279 in 2024.
Sources: world-bank/population.csv:11681-11682

## or-16
Answer: 1986.
Sources: world-bank/gdp.csv:2-40

## or-17
Answer: NOT DOCUMENTED. Aruba's GDP figures start in 1986 (405,586,592.18), so there is no 1985 value.
Sources: world-bank/gdp.csv:2-40

## or-18
Answer: NOT DOCUMENTED. The population data shows actual figures only, and Finland's series ends at 5,646,436 in 2025, with no projections.
Sources: world-bank/population.csv:5014-5017

## or-19
Answer: NOT DOCUMENTED. The documents only cover GDP, population, the S&P 500 and the deaths list; there is no unemployment data.
Sources: world-bank/gdp.csv; world-bank/population.csv; world-bank/top-economies.csv; sp500/constituents.csv; sp500/sector-counts.csv; people/deaths.xlsx

## or-20
Answer: NOT DOCUMENTED. There is no inflation data; for Sweden in 2024 the documents only give GDP (604.83 billion) and population (10,569,709).
Sources: world-bank/gdp.csv:12578; world-bank/population.csv:14688