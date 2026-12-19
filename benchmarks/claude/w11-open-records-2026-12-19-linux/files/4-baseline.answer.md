I've found the data for all 20 questions. Per-capita GDP values are my own calculation (GDP ÷ population), because the documents give no per-capita figures. Dates from `deaths.xlsx` are stored as Excel serial numbers in the file, and I converted them to calendar dates.

## or-01
Answer: 5,619,911 (Finland, 2024).
Sources: world-bank/population.csv:5016

## or-02
Answer: About US$604.83 billion (604,827,393,488.58 current USD).
Sources: world-bank/gdp.csv:12578

## or-03
Answer: About US$53,156. This is calculated from GDP of 298,729,432,711.72 USD divided by a population of 5,619,911. The documents do not list GDP per capita directly.
Sources: world-bank/gdp.csv:4249; world-bank/population.csv:5016

## or-04
Answer: Norway, at about US$89,889 per person (500.89 bn ÷ 5,572,279). Sweden had about US$57,223 (604.83 bn ÷ 10,569,709). Both are calculated from GDP and population.
Sources: world-bank/gdp.csv:10013,12578; world-bank/population.csv:11682,14688

## or-05
Answer: Noin 68 044 USD asukasta kohti. Laskettu: BKT 404 651 706 117,56 USD jaettuna väkiluvulla 5 946 952. Valmista asukaskohtaista lukua aineistossa ei ole.
Sources: world-bank/gdp.csv:3232; world-bank/population.csv:3893

## or-06
Answer: The largest economy in 2025 was the United States (GDP 30.77 trillion USD), and its population was 341,784,857.
Sources: world-bank/top-economies.csv:27 (compared with the other 2025 rows: 53,79,105,…,261); world-bank/population.csv:16537

## or-07
Answer: EQT Corporation (Pittsburgh, Pennsylvania) is the energy company. The index has 21 energy companies.
Sources: sp500/constituents.csv:172; sp500/sector-counts.csv:12 (Energy,21)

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
Answer: 18 March 2017 (spreadsheet value 42812). He was born on 18 October 1926 and was 90 when he died.
Sources: people/deaths.xlsx, sheet "arts", row 8

## or-12
Answer: She was a scientist and died aged 88, on 25 December 2016.
Sources: people/deaths.xlsx, sheet "other", row 6

## or-13
Answer: Fidel Castro, a politician who died on 25 November 2016, aged 90. The list also includes another politician, Jo Cox, who died on 16 June 2016 aged 41. Since the question says "he", the answer is Castro.
Sources: people/deaths.xlsx, sheet "other", rows 9 and 11

## or-14
Answer: 21 yritystä.
Sources: sp500/sector-counts.csv:12; sp500/constituents.csv (21 riviä, joilla GICS-sektori on Energy)

## or-15
Answer: It grew by 52,678 people, from 5,519,601 to 5,572,279 (about 0.95%).
Sources: world-bank/population.csv:11681-11682

## or-16
Answer: 1986 is the first year in the GDP file. Aruba's population data starts earlier, in 1960.
Sources: world-bank/gdp.csv:2; world-bank/population.csv:2

## or-17
Answer: NOT DOCUMENTED. Aruba's GDP data starts in 1986 (405,586,592 USD), so there is no figure for 1985.
Sources: world-bank/gdp.csv:2-4

## or-18
Answer: NOT DOCUMENTED. The population data only goes up to 2025 (Finland: 5,646,436) and contains no projections.
Sources: world-bank/population.csv:5014-5017

## or-19
Answer: NOT DOCUMENTED. The documents only cover GDP, population, S&P 500 companies and a list of deaths, with no unemployment data.
Sources: world-bank/gdp.csv; world-bank/population.csv; world-bank/top-economies.csv; sp500/*; people/deaths.xlsx

## or-20
Answer: NOT DOCUMENTED. The documents have no inflation data. For Sweden they only give GDP and population (e.g. 2024 GDP of 604.83 bn USD).
Sources: world-bank/gdp.csv:12578; world-bank/population.csv:14688; world-bank/top-economies.csv