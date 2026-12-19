Sixteen of the 20 questions are answered from the files below. Four are not documented: or-17, or-18, or-19 and or-20. Three things to keep in mind:
- **No per-capita column:** the documents have no GDP-per-capita field, so for or-03, or-04 and or-05 I divided GDP by population myself.
- **GDP units not stated:** `world-bank/gdp.csv` doesn't label its currency, so for or-02 "current US$" is an assumption.
- **Ages and dates:** the ages in `people/deaths.xlsx` are cached spreadsheet formula results. Dates are shown as m/d/yy, which is why some birth years appear as 2026 or 2028.

## or-01
Answer: Finland's population in 2024 was 5,619,911.
Sources: world-bank/population.csv:csv-lines:5009-5038 (row 5016)

## or-02
Answer: Sweden's GDP in 2024 was 604,827,393,488.582 (about 604.8 billion). The file doesn't name the currency; that this is current US$ is my assumption.
Sources: world-bank/gdp.csv:csv-lines:12572-12595 (row 12578)

## or-03
Answer: About 53,156 per person, calculated from GDP 298,729,432,711.719 ÷ population 5,619,911. There is no GDP-per-capita field in the documents.
Sources: world-bank/gdp.csv:csv-lines:4237-4261 (row 4249); world-bank/population.csv:csv-lines:5009-5038 (row 5016)

## or-04
Answer: Norway was higher, at about 89,889 per person (500,886,328,034.123 ÷ 5,572,279). Sweden was about 57,223 (604,827,393,488.582 ÷ 10,569,709). Both are my calculations.
Sources: world-bank/gdp.csv:csv-lines:10000-10023 (row 10013); world-bank/gdp.csv:csv-lines:12572-12595 (row 12578); world-bank/population.csv:csv-lines:11670-11682 (row 11682); world-bank/population.csv:csv-lines:14685-14695 (row 14688)

## or-05
Answer: Noin 68 044 asukasta kohti vuonna 2023. Luku on laskettu jakamalla BKT 404 651 706 117,557 väkiluvulla 5 946 952; aineistossa ei ole valmista asukaskohtaista sarjaa.
Sources: world-bank/gdp.csv:csv-lines:3160-3240 (row 3232); world-bank/population.csv:csv-lines:3890-3915 (row 3893)

## or-06
Answer: The United States was the largest economy in 2025, with GDP of 30.7697 trillion (China was next at 19.498 trillion). Its 2025 population was 341,784,857.
Sources: world-bank/top-economies.csv:csv-lines:1-40 (row 27), world-bank/top-economies.csv:csv-lines:34-70 (row 53); world-bank/population.csv:csv-lines:16526-16550 (row 16537)

## or-07
Answer: EQT Corporation (Oil & Gas Exploration & Production) is headquartered in Pittsburgh, Pennsylvania. The index has 21 Energy companies.
Sources: sp500/constituents.csv:csv-lines:170-179 (row 172); sp500/sector-counts.csv:csv-lines:1-12 (row 12)

## or-08
Answer: Chevron was added on 1957-03-04.
Sources: sp500/constituents.csv:csv-lines:100-109 (row 101)

## or-09
Answer: Information Technology and Financials tie for second, with 76 companies each. Industrials is first with 83.
Sources: sp500/sector-counts.csv:csv-lines:1-12

## or-10
Answer: Kinder Morgan was founded in 1997.
Sources: sp500/constituents.csv:csv-lines:275-284 (row 276)

## or-11
Answer: Chuck Berry died on 3/18/17, which is 18 March 2017.
Sources: people/deaths.xlsx:arts!rows:1-14 (row 8)

## or-12
Answer: Vera Rubin was a scientist. She was 88 when she died on 12/25/16; the age is a cached formula value.
Sources: people/deaths.xlsx:other!rows:1-14 (row 6)

## or-13
Answer: The list has two politicians. Fidel Castro died on 11/25/16 (25 November 2016). Jo Cox also appears as a politician and died on 6/16/16 (16 June 2016).
Sources: people/deaths.xlsx:other!rows:1-14 (rows 9, 11)

## or-14
Answer: Energiasektorilla on 21 yritystä.
Sources: sp500/sector-counts.csv:csv-lines:1-12 (row 12)

## or-15
Answer: Norway's population grew by 52,678, from 5,519,601 in 2023 to 5,572,279 in 2024.
Sources: world-bank/population.csv:csv-lines:11670-11682 (rows 11681-11682)

## or-16
Answer: Aruba's GDP data starts in 1986, at 405,586,592.178771.
Sources: world-bank/gdp.csv:csv-lines:1-30 (row 2)

## or-17
Answer: NOT DOCUMENTED. Aruba's GDP series starts in 1986, so there is no 1985 value; the documents only give Aruba's 1985 population, which was 61,728.
Sources: world-bank/gdp.csv:csv-lines:1-30; world-bank/population.csv:csv-lines:1-31 (row 27)

## or-18
Answer: NOT DOCUMENTED. The population data only runs to 2025, when Finland had 5,646,436 people; there are no projections.
Sources: world-bank/population.csv:csv-lines:5009-5038

## or-19
Answer: NOT DOCUMENTED. None of the documents contain unemployment data; they only cover GDP, population, S&P 500 companies and deaths.
Sources: none

## or-20
Answer: NOT DOCUMENTED. None of the documents contain inflation data; for Sweden they only give GDP and population.
Sources: none