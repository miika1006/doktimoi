Nearly done: I've pulled the GDP, population, S&P 500 and deaths figures and am now writing up the answers.

## or-01
Answer: 5,619,911 (Finland, FIN, 2024).
Sources: world-bank/population.csv:csv-lines:5009-5038 (row 5016)

## or-02
Answer: About US$604.8 billion (604,827,393,488.582) for Sweden in 2024. The file doesn't name its currency or price basis, so "current US dollars" is assumed, not stated.
Sources: world-bank/gdp.csv:csv-lines:12570-12582 (row 12578)

## or-03
Answer: About US$53,156. The documents have no GDP-per-capita field, so I worked it out: GDP of 298,729,432,711.719 divided by a population of 5,619,911.
Sources: world-bank/gdp.csv:csv-lines:4237-4261 (row 4249); world-bank/population.csv:csv-lines:5009-5038 (row 5016)

## or-04
Answer: Norway. I worked it out from GDP divided by population, since there is no per-capita field: Norway ≈ US$89,889 (500,886,328,034 / 5,572,279), Sweden ≈ US$57,223 (604,827,393,489 / 10,569,709).
Sources: world-bank/gdp.csv:csv-lines:10008-10016 (row 10013), 12570-12582 (row 12578); world-bank/population.csv:csv-lines:11678-11684 (row 11682), 14684-14690 (row 14688)

## or-05
Answer: Noin 68 044 USD asukasta kohti. Laskin tämän itse, koska aineistossa ei ole asukaskohtaista kenttää: BKT 404 651 706 117,557 jaettuna väkiluvulla 5 946 952 (Tanska, 2023).
Sources: world-bank/gdp.csv:csv-lines:3232-3254 (row 3232); world-bank/population.csv:csv-lines:3890-3897 (row 3893)

## or-06
Answer: 341,784,857. The largest economy in 2025 was the United States, at 30.7697 trillion (China was next at 19.498 trillion), and that is its 2025 population.
Sources: world-bank/top-economies.csv:csv-lines:1-33 (row 27), 34-70 (row 53); world-bank/population.csv:csv-lines:16526-16550 (row 16537)

## or-07
Answer: EQT Corporation (Oil & Gas Exploration & Production, headquartered in Pittsburgh, Pennsylvania). The index has 21 Energy companies.
Sources: sp500/constituents.csv:csv-lines:170-179 (row 172); sp500/sector-counts.csv:csv-lines:1-12 (row 12)

## or-08
Answer: 1957-03-04.
Sources: sp500/constituents.csv:csv-lines:100-109 (row 101)

## or-09
Answer: Information Technology and Financials, with 76 companies each. Industrials is first with 83.
Sources: sp500/sector-counts.csv:csv-lines:1-12

## or-10
Answer: 1997.
Sources: sp500/constituents.csv:csv-lines:275-284 (row 276)

## or-11
Answer: 18 March 2017 (shown as 3/18/17). He was a musician and died aged 90 (cached formula value).
Sources: people/deaths.xlsx:arts!rows:1-14 (row 8)

## or-12
Answer: She was a scientist and was 88 when she died on 25 December 2016 (age is the cached DATEDIF value).
Sources: people/deaths.xlsx:other!rows:1-14 (row 6)

## or-13
Answer: Fidel Castro, a politician, died on 25 November 2016 (11/25/16). The list also has a second politician, Jo Cox, who died on 16 June 2016.
Sources: people/deaths.xlsx:other!rows:1-14 (rows 9, 11)

## or-14
Answer: 21 yritystä.
Sources: sp500/sector-counts.csv:csv-lines:1-12 (row 12)

## or-15
Answer: It grew by 52,678 people, from 5,519,601 in 2023 to 5,572,279 in 2024 (about 0.95%, my calculation).
Sources: world-bank/population.csv:csv-lines:11678-11684 (rows 11681-11682)

## or-16
Answer: 1986.
Sources: world-bank/gdp.csv:csv-lines:1-30 (row 2)

## or-17
Answer: NOT DOCUMENTED. Aruba's GDP data starts in 1986 (405,586,592.18). The only 1985 figure for Aruba is its population, 61,728.
Sources: world-bank/gdp.csv:csv-lines:1-30; world-bank/population.csv:csv-lines:1-31 (row 27)

## or-18
Answer: NOT DOCUMENTED. The population data only goes up to 2025 (no projections are given). The search found no population data for 2030.
Sources: world-bank/population.csv:csv-lines:5009-5038

## or-19
Answer: NOT DOCUMENTED. The documents have only GDP, population, S&P 500 and deaths data, and no unemployment figures.
Sources: none

## or-20
Answer: NOT DOCUMENTED. The documents give Sweden's GDP and population but no inflation figures.
Sources: world-bank/gdp.csv:csv-lines:12570-12582