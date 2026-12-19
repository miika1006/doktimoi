Lookups are done; I'm writing up the answers now. Eight values come straight from the data files. Several answers are my own calculations: GDP per capita, the US population figure in or-06 and Norway's growth in or-15. No file gives GDP per capita, so I divided the GDP value by the population value for the same country and year. I could not find a currency label in `gdp.csv` itself.

## or-01
Answer: Finland's population in 2024 was 5,619,911.
Sources: world-bank/population.csv:csv-lines:5009-5038 (row 5016)

## or-02
Answer: 604,827,393,488.582, about 604.8 billion. I could not find a currency label in `gdp.csv`; its columns are only Country Name, Country Code, Year and Value.
Sources: world-bank/gdp.csv:csv-lines:12572-12595 (row 12578)

## or-03
Answer: About 53,156 (my calculation). No file lists GDP per capita, so I divided Finland's 2024 GDP of 298,729,432,711.719 by its 2024 population of 5,619,911.
Sources: world-bank/gdp.csv:csv-lines:4237-4261 (row 4249); world-bank/population.csv:csv-lines:5009-5038 (row 5016)

## or-04
Answer: Norway had the higher figure (my calculation). Norway: GDP 500,886,328,034.123 ÷ population 5,572,279 ≈ 89,889. Sweden: GDP 604,827,393,488.582 ÷ population 10,569,709 ≈ 57,223.
Sources: world-bank/gdp.csv:csv-lines:10000-10023 (row 10013), world-bank/gdp.csv:csv-lines:12572-12595 (row 12578); world-bank/population.csv:csv-lines:11662-11689 (row 11682), world-bank/population.csv:csv-lines:14668-14695 (row 14688)

## or-05
Answer: Noin 68 044 (oma laskelmani). Aineistossa ei ole valmista lukua asukasta kohti, joten jaoin Tanskan vuoden 2023 BKT:n 404 651 706 117,557 väkiluvulla 5 946 952.
Sources: world-bank/gdp.csv:csv-lines:3232-3254 (row 3232); world-bank/population.csv:csv-lines:3871-3897 (row 3893)

## or-06
Answer: The United States was the largest economy in 2025, with GDP of 30.7697 trillion. Its 2025 population was 341,784,857. The country is named "United States" in `top-economies.csv`, and I took the population from the "United States" row of `population.csv`.
Sources: world-bank/top-economies.csv:csv-lines:1-33 (row 27); world-bank/population.csv:csv-lines:16526-16550 (row 16537)

## or-07
Answer: EQT Corporation (EQT), an oil & gas exploration and production company, is headquartered in Pittsburgh, Pennsylvania. The index has 21 energy companies.
Sources: sp500/constituents.csv:csv-lines:170-179 (row 172); sp500/sector-counts.csv:csv-lines:1-12 (row 12)

## or-08
Answer: Chevron was added on 1957-03-04.
Sources: sp500/constituents.csv:csv-lines:100-109 (row 101)

## or-09
Answer: Information Technology and Financials tie for second place with 76 companies each. Industrials is first with 83.
Sources: sp500/sector-counts.csv:csv-lines:1-12

## or-10
Answer: Kinder Morgan was founded in 1997.
Sources: sp500/constituents.csv:csv-lines:275-284 (row 276)

## or-11
Answer: Chuck Berry died on 18 March 2017 (shown as 3/18/17).
Sources: people/deaths.xlsx:arts!rows:1-14 (row 8)

## or-12
Answer: Vera Rubin was a scientist. She was 88 when she died; this is a saved formula result, not recalculated. She was born 7/23/28 and died 12/25/16.
Sources: people/deaths.xlsx:other!rows:1-14 (row 6)

## or-13
Answer: Fidel Castro, a politician, died on 25 November 2016 (shown as 11/25/16). The list also has a second politician, Jo Cox, who died on 16 June 2016.
Sources: people/deaths.xlsx:other!rows:1-14 (rows 9, 11)

## or-14
Answer: Energiasektorilla on 21 yritystä.
Sources: sp500/sector-counts.csv:csv-lines:1-12 (row 12)

## or-15
Answer: It grew by 52,678 people, from 5,519,601 in 2023 to 5,572,279 in 2024, about 0.95% (my calculation).
Sources: world-bank/population.csv:csv-lines:11662-11689 (rows 11681-11682)

## or-16
Answer: Aruba's GDP data starts in 1986.
Sources: world-bank/gdp.csv:csv-lines:1-26 (row 2)

## or-17
Answer: NOT DOCUMENTED. Aruba's GDP data starts in 1986 (405,586,592.18); the only 1985 figure for Aruba is its population, 61,728.
Sources: world-bank/gdp.csv:csv-lines:1-26; world-bank/population.csv:csv-lines:1-31 (row 27)

## or-18
Answer: NOT DOCUMENTED. The population data has actual figures only, with Finland's last year being 2025 (5,646,436), and no projections.
Sources: world-bank/population.csv:csv-lines:5009-5038

## or-19
Answer: NOT DOCUMENTED. The documents have only GDP, population, top-economy, S&P 500 and deaths data, with no unemployment figures.
Sources: none (the six indexed files are listed: people/deaths.xlsx, sp500/constituents.csv, sp500/sector-counts.csv, world-bank/gdp.csv, world-bank/population.csv, world-bank/top-economies.csv)

## or-20
Answer: NOT DOCUMENTED. For Sweden the documents give only GDP and population, with no inflation data.
Sources: world-bank/gdp.csv:csv-lines:12572-12595; world-bank/population.csv:csv-lines:14668-14695