I answered all 20 questions from the four CSV files and one spreadsheet in the corpus. Four of them are not documented. Per-capita GDP (GDP divided by population) and population growth are not in the files as values. I worked them out by hand from the World Bank figures, because the `node` commands needed approval, so they are rounded to about one US dollar. I read the spreadsheet by unpacking its internal XML with Python, then converted the stored date numbers to calendar dates myself.

## or-01
Answer: 5,619,911 (2024).
Sources: world-bank/population.csv:5016

## or-02
Answer: About US$604.83 billion (604,827,393,488.58, current US$).
Sources: world-bank/gdp.csv:12578

## or-03
Answer: About US$53,155. This is calculated, not stated: GDP of US$298,729,432,711.72 divided by a population of 5,619,911.
Sources: world-bank/gdp.csv:4249; world-bank/population.csv:5016

## or-04
Answer: Norway, at about US$89,889 per person, against about US$57,223 for Sweden. Both are calculated from GDP divided by population for 2024.
Sources: world-bank/gdp.csv:10013, 12578; world-bank/population.csv:11682, 14688

## or-05
Answer: Noin 68 044 USD asukasta kohti. Luku on laskettu jakamalla BKT (404 651 706 117,56 USD) väkiluvulla 5 946 952.
Sources: world-bank/gdp.csv:3232; world-bank/population.csv:3893

## or-06
Answer: The largest economy in 2025 was the United States, with GDP of 30.7697 trillion US$. Its population in 2025 was 341,784,857.
Sources: world-bank/top-economies.csv:27 (United States, 2025); world-bank/gdp.csv:14165; world-bank/population.csv:16537

## or-07
Answer: EQT Corporation (Pittsburgh, Pennsylvania). The index has 21 energy companies.
Sources: sp500/constituents.csv:172 (and the Energy rows); sp500/sector-counts.csv:12

## or-08
Answer: 1957-03-04.
Sources: sp500/constituents.csv:101

## or-09
Answer: Information Technology and Financials, with 76 companies each. Industrials is first with 83.
Sources: sp500/sector-counts.csv:1-4

## or-10
Answer: 1997.
Sources: sp500/constituents.csv:276

## or-11
Answer: 18 March 2017.
Sources: people/deaths.xlsx, sheet1 row 8 (cell F8)

## or-12
Answer: She was a scientist and died aged 88, on 25 December 2016.
Sources: people/deaths.xlsx, sheet2 row 6

## or-13
Answer: Fidel Castro, a politician, died on 25 November 2016. The list also has a second politician, Jo Cox, a woman, who died on 16 June 2016.
Sources: people/deaths.xlsx, sheet2 rows 9 and 11

## or-14
Answer: 21 yritystä.
Sources: sp500/sector-counts.csv:12; sp500/constituents.csv (Energy rows)

## or-15
Answer: It grew by 52,678 people, from 5,519,601 to 5,572,279, which is about 0.95%.
Sources: world-bank/population.csv:11681-11682

## or-16
Answer: 1986.
Sources: world-bank/gdp.csv:2

## or-17
Answer: NOT DOCUMENTED. Aruba's GDP data starts in 1986, at US$405,586,592.18, so there is no 1985 value.
Sources: world-bank/gdp.csv:2-40

## or-18
Answer: NOT DOCUMENTED. The population data covers only actual years, and Finland's runs to 2025 (5,646,436), with no projections.
Sources: world-bank/population.csv:5015-5017

## or-19
Answer: NOT DOCUMENTED. The corpus has only GDP, population, top-economies, S&P 500 and deaths data, and none of it covers unemployment.
Sources: world-bank/gdp.csv; world-bank/population.csv; world-bank/top-economies.csv (checked file contents)

## or-20
Answer: NOT DOCUMENTED. The documents have Sweden's GDP and population for 2024 but no inflation data.
Sources: world-bank/gdp.csv:12578; world-bank/population.csv:14688