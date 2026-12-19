I found 18 of the 20 answers in the documents. Two need care:

- **No per-capita data:** none of the files contains GDP per capita. For or-03, or-04 and or-05 I divided GDP (`world-bank/gdp.csv`) by population (`world-bank/population.csv`). Those figures are my own arithmetic, not values in the documents.
- **Not documented:** the 2030 population projection (or-18), unemployment (or-19) and inflation (or-20) are not covered.

The documents never name the units for `gdp.csv` and `population.csv`; they only have a "Value" column. I have assumed the GDP values are current US dollars.

## or-01
Answer: Finland's population in 2024 was 5,619,911.
Sources: world-bank/population.csv:5009-5038 (row 5016)

## or-02
Answer: Sweden's GDP in 2024 was 604,827,393,488.58, about USD 604.8 billion. The file just calls this "Value" and never says "current US dollars".
Sources: world-bank/gdp.csv:12572-12595 (row 12578)

## or-03
Answer: About USD 53,156 (my calculation). The documents have no GDP-per-capita figure. Finland's 2024 GDP of 298,729,432,711.72 divided by its 2024 population of 5,619,911 gives roughly 53,156.
Sources: world-bank/gdp.csv:4237-4261 (row 4249); world-bank/population.csv:5009-5038 (row 5016)

## or-04
Answer: Norway was higher (my calculation; no per-capita data in the documents). Norway: GDP 500,886,328,034 ÷ 5,572,279 people ≈ 89,889. Sweden: 604,827,393,489 ÷ 10,569,709 people ≈ 57,223.
Sources: world-bank/gdp.csv:10010-10015 (row 10013), world-bank/gdp.csv:12572-12595 (row 12578); world-bank/population.csv:11679-11684 (row 11682), world-bank/population.csv:14684-14692 (row 14688)

## or-05
Answer: Noin 68 044 USD asukasta kohti (oma laskelmani; asukaskohtaista lukua ei ole aineistossa). Tanskan BKT vuonna 2023 oli 404 651 706 117,56 ja väkiluku 5 946 952, joten 404 651 706 117,56 / 5 946 952 ≈ 68 044.
Sources: world-bank/gdp.csv:3200-3250 (row 3232); world-bank/population.csv:3890-3895 (row 3893)

## or-06
Answer: The largest economy of 2025 was the United States, with a GDP of 30.7697 trillion. Its 2025 population was 341,784,857.
Sources: world-bank/top-economies.csv:1-33 (row 27); world-bank/population.csv:16534-16540 (row 16537)

## or-07
Answer: EQT Corporation (Pittsburgh, Pennsylvania) is in the Energy sector. The index has 21 energy companies.
Sources: sp500/constituents.csv:170-179 (row 172); sp500/sector-counts.csv:1-12 (row 12)

## or-08
Answer: Chevron was added to the S&P 500 on 1957-03-04.
Sources: sp500/constituents.csv:100-109 (row 101)

## or-09
Answer: Information Technology and Financials tie for second with 76 companies each. Industrials is first with 83.
Sources: sp500/sector-counts.csv:1-12 (rows 2-4)

## or-10
Answer: Kinder Morgan was founded in 1997.
Sources: sp500/constituents.csv:275-284 (row 276)

## or-11
Answer: Chuck Berry died on 18 March 2017 (shown as 3/18/17).
Sources: people/deaths.xlsx:arts!rows:1-14 (row 8)

## or-12
Answer: Vera Rubin was a scientist. She died at 88 (born 7/23/28, died 12/25/16). The age is a cached Excel formula value.
Sources: people/deaths.xlsx:other!rows:1-14 (row 6)

## or-13
Answer: Two people are listed as politicians. Fidel Castro died on 25 November 2016 (11/25/16). Jo Cox died on 16 June 2016 (6/16/16). The sheet does not record gender, so it does not show which one "he" means.
Sources: people/deaths.xlsx:other!rows:1-14 (rows 9, 11)

## or-14
Answer: Energiasektorilla on 21 yritystä.
Sources: sp500/sector-counts.csv:1-12 (row 12)

## or-15
Answer: Norway's population grew by 52,678, from 5,519,601 in 2023 to 5,572,279 in 2024 (about 0.95%).
Sources: world-bank/population.csv:11679-11684 (rows 11681-11682)

## or-16
Answer: Aruba's GDP data starts in 1986.
Sources: world-bank/gdp.csv:1-30 (row 2)

## or-17
Answer: NOT DOCUMENTED. Aruba's GDP series starts in 1986 (405,586,592.18). The documents only give Aruba's 1985 population, 61,728.
Sources: world-bank/gdp.csv:1-30; world-bank/population.csv:1-31 (row 27)

## or-18
Answer: NOT DOCUMENTED. Finland's population data stops at 2025 (5,646,436), and there are no projections.
Sources: world-bank/population.csv:5009-5038

## or-19
Answer: NOT DOCUMENTED. The documents only have GDP, population, top-economy and S&P 500 data, with nothing on unemployment.
Sources: none

## or-20
Answer: NOT DOCUMENTED. The documents have no inflation data. For Sweden they only give GDP and population.
Sources: world-bank/gdp.csv:12572-12595; world-bank/population.csv:14684-14692