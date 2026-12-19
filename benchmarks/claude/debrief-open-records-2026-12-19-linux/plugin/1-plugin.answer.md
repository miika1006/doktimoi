I've pulled the data rows and worked out the per-capita figures. Here are the answers.

The documents contain no GDP-per-capita field. The answers to or-03, or-04 and or-05 are my own calculation: World Bank GDP (current US$) divided by the World Bank population for the same year, rounded.

## or-01
Answer: Finland's population in 2024 was 5,619,911.
Sources: world-bank/population.csv:csv-lines:5016

## or-02
Answer: Sweden's GDP in 2024 was about US$604.83 billion (604,827,393,488.58). The file's columns are Country Name, Country Code, Year and Value; it does not state the unit, so "current US dollars" is assumed.
Sources: world-bank/gdp.csv:csv-lines:12578

## or-03
Answer: About US$53,156. This is calculated: 2024 GDP of 298,729,432,711.72 divided by a population of 5,619,911. The documents do not state this figure directly.
Sources: world-bank/gdp.csv:csv-lines:4249; world-bank/population.csv:csv-lines:5016

## or-04
Answer: Norway had the higher figure, about US$89,890 against about US$57,223 for Sweden. Both are calculated:
- Norway: GDP 500,886,328,034.12 ÷ population 5,572,279
- Sweden: GDP 604,827,393,488.58 ÷ population 10,569,709
Sources: world-bank/gdp.csv:csv-lines:10013, 12578; world-bank/population.csv:csv-lines:11682, 14688

## or-05
Answer: Noin 68 040 Yhdysvaltain dollaria. Luku on laskettu: vuoden 2023 BKT 404 651 706 117,56 jaettuna väkiluvulla 5 946 952. Dokumenteissa ei ole valmista asukaskohtaista lukua.
Sources: world-bank/gdp.csv:csv-lines:3232; world-bank/population.csv:csv-lines:3893

## or-06
Answer: The largest economy of 2025 was the United States, with GDP of 30.7697 trillion. Its 2025 population was 341,784,857.
Sources: world-bank/top-economies.csv:csv-lines:27; world-bank/population.csv:csv-lines:16537

## or-07
Answer: EQT Corporation (Oil & Gas Exploration & Production) is headquartered in Pittsburgh, Pennsylvania. The Energy sector has 21 companies.
Sources: sp500/constituents.csv:csv-lines:172; sp500/sector-counts.csv:csv-lines:12

## or-08
Answer: Chevron was added on 1957-03-04.
Sources: sp500/constituents.csv:csv-lines:101

## or-09
Answer: Information Technology and Financials tie for second place with 76 companies each. Industrials is first with 83.
Sources: sp500/sector-counts.csv:csv-lines:2-4

## or-10
Answer: Kinder Morgan was founded in 1997.
Sources: sp500/constituents.csv:csv-lines:276

## or-11
Answer: Chuck Berry died on 18 March 2017 (shown as 3/18/17). He was a musician and was 90 years old; the age is a cached formula value.
Sources: people/deaths.xlsx:arts!rows:1-14 (row 8)

## or-12
Answer: Vera Rubin was a scientist. She died on 25 December 2016, aged 88 (cached formula value).
Sources: people/deaths.xlsx:other!rows:1-14 (row 6)

## or-13
Answer: Fidel Castro, a politician, died on 25 November 2016 (11/25/16). The list also includes Jo Cox, a politician who died on 16 June 2016, so there is more than one politician.
Sources: people/deaths.xlsx:other!rows:1-14 (rows 9, 11)

## or-14
Answer: Energiasektorilla on 21 yritystä.
Sources: sp500/sector-counts.csv:csv-lines:12

## or-15
Answer: Norway's population grew by 52,678, from 5,519,601 in 2023 to 5,572,279 in 2024 (about 0.95%).
Sources: world-bank/population.csv:csv-lines:11681-11682

## or-16
Answer: Aruba's GDP data starts in 1986.
Sources: world-bank/gdp.csv:csv-lines:2

## or-17
Answer: NOT DOCUMENTED. Aruba's GDP series starts in 1986 (405,586,592.18), so there is no 1985 value. Only Aruba's 1985 population (61,728) is given.
Sources: world-bank/gdp.csv:csv-lines:1-30; world-bank/population.csv:csv-lines:27

## or-18
Answer: NOT DOCUMENTED. Finland's population data contains no projections and ends in 2025 (5,646,436).
Sources: world-bank/population.csv:csv-lines:5009-5017

## or-19
Answer: NOT DOCUMENTED. The documents only hold GDP, population, top-economy, S&P 500 and deaths data, with no unemployment figures.
Sources: world-bank/gdp.csv; world-bank/population.csv; world-bank/top-economies.csv

## or-20
Answer: NOT DOCUMENTED. The documents give Sweden's GDP and population but no inflation data.
Sources: world-bank/gdp.csv:csv-lines:12572-12579; world-bank/population.csv:csv-lines:14686-14689