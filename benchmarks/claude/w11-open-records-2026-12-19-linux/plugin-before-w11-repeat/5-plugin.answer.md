The documents answer 15 of the 20 questions; or-03, or-04 and or-05 are figures I worked out. The corpus has no GDP-per-capita field, so I divided GDP (`world-bank/gdp.csv`) by population (`world-bank/population.csv`). That division is my calculation, not a value in the documents. Neither CSV states the units of its values; "current US$" comes from the question, not the files.

## or-01
Answer: Finland's population in 2024 was 5,619,911.
Sources: world-bank/population.csv:5009-5038 (row 5016)

## or-02
Answer: Sweden's GDP in 2024 was 604,827,393,488.582, about US$604.8 billion. The file doesn't state units; the question assumes current US$.
Sources: world-bank/gdp.csv:12570-12579 (row 12578)

## or-03
Answer: About US$53,155. This is my calculation, not a figure in the documents. It is GDP 298,729,432,711.719 divided by population 5,619,911, both for 2024. There is no per-capita field.
Sources: world-bank/gdp.csv:4237-4261 (row 4249); world-bank/population.csv:5009-5038 (row 5016)

## or-04
Answer: Norway. Calculated from the data, Norway was about US$89,889 per person (GDP 500,886,328,034 ÷ population 5,572,279). Sweden was about US$57,223 (GDP 604,827,393,489 ÷ population 10,569,709). These are my calculations; the documents have no per-capita field.
Sources: world-bank/gdp.csv:10005-10014 (row 10013), 12570-12579 (row 12578); world-bank/population.csv:11680-11683 (row 11682), 14685-14689 (row 14688)

## or-05
Answer: Noin 68 044 USD asukasta kohti. Luku on oma laskelmani: BKT 404 651 706 117,557 jaettuna väkiluvulla 5 946 952 (vuosi 2023). Aineistossa ei ole valmista asukasta kohti -lukua.
Sources: world-bank/gdp.csv:3225-3234 (row 3232); world-bank/population.csv:3885-3895 (row 3893)

## or-06
Answer: The largest economy in 2025 was the United States, with GDP of 30.7697 trillion (China was 19.498 trillion). Its 2025 population was 341,784,857.
Sources: world-bank/top-economies.csv:1-53 (rows 27, 53); world-bank/population.csv:16532-16537 (row 16537)

## or-07
Answer: EQT Corporation (EQT, Oil & Gas Exploration & Production) is headquartered in Pittsburgh, Pennsylvania. The index has 21 energy companies.
Sources: sp500/constituents.csv:170-179 (row 172); sp500/sector-counts.csv:1-12 (row 12)

## or-08
Answer: Chevron was added to the S&P 500 on 1957-03-04.
Sources: sp500/constituents.csv:100-109 (row 101)

## or-09
Answer: Information Technology and Financials tie for second place with 76 companies each. Industrials is first with 83.
Sources: sp500/sector-counts.csv:1-12 (rows 2-4)

## or-10
Answer: Kinder Morgan was founded in 1997.
Sources: sp500/constituents.csv:275-284 (row 276)

## or-11
Answer: Chuck Berry died on 18 March 2017 (the sheet shows 3/18/17). He was a musician and is listed as aged 90.
Sources: people/deaths.xlsx:arts!rows:1-14 (row 8)

## or-12
Answer: Vera Rubin was a scientist. She died on 25 December 2016, aged 88. The age is the sheet's stored formula result, which may not be recalculated.
Sources: people/deaths.xlsx:other!rows:1-14 (row 6)

## or-13
Answer: Fidel Castro, a politician, died on 25 November 2016 (11/25/16), aged 90. The list also includes a second politician, Jo Cox, who died on 16 June 2016, aged 41.
Sources: people/deaths.xlsx:other!rows:1-14 (rows 9, 11)

## or-14
Answer: S&P 500 -indeksin energiasektorilla on 21 yritystä.
Sources: sp500/sector-counts.csv:1-12 (row 12)

## or-15
Answer: Norway's population grew by 52,678, about 0.95%. It went from 5,519,601 in 2023 to 5,572,279 in 2024.
Sources: world-bank/population.csv:11680-11683 (rows 11681-11682)

## or-16
Answer: Aruba's GDP data starts in 1986. Its population data starts earlier, and includes 1985.
Sources: world-bank/gdp.csv:1-12 (row 2); world-bank/population.csv:1-31 (row 27)

## or-17
Answer: NOT DOCUMENTED. Aruba's GDP series starts in 1986 (405,586,592.18). The only 1985 figure is its population, 61,728.
Sources: world-bank/gdp.csv:1-12; world-bank/population.csv:1-31 (row 27)

## or-18
Answer: NOT DOCUMENTED. The population data covers historical years up to 2025 and has no projections; Finland's 2024 population was 5,619,911.
Sources: world-bank/population.csv:5009-5038

## or-19
Answer: NOT DOCUMENTED. The corpus has only GDP, population, S&P 500 and deaths data, with no unemployment figures.
Sources: none (no documents matched; files listing checked)

## or-20
Answer: NOT DOCUMENTED. The corpus has no inflation data; for Sweden it gives only GDP and population, for example 2024 GDP of 604,827,393,488.582.
Sources: world-bank/gdp.csv:12570-12579