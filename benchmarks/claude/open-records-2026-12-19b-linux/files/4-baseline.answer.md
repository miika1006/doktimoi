I answered all 20 questions from the CSV and XLSX files in the corpus. Three things to know first:

- **Calculated values:** no document lists GDP per capita, so for or-03, or-04 and or-05 I divided GDP (current US$) by population.
- **Excel dates:** `people/deaths.xlsx` stores dates as Excel serial numbers. I converted them to calendar dates by hand.
- **or-13:** the list has two politicians, Fidel Castro and Jo Cox. Since the question says "he", the answer is Castro.

## or-01
Answer: 5,619,911 (Finland, 2024).
Sources: world-bank/population.csv:5016

## or-02
Answer: US$604,827,393,488.58, about $604.8 billion (Sweden, 2024).
Sources: world-bank/gdp.csv:12578

## or-03
Answer: About US$53,156. This is calculated as GDP of $298,729,432,711.72 divided by a population of 5,619,911; no document gives a per-capita figure directly.
Sources: world-bank/gdp.csv:4249; world-bank/population.csv:5016

## or-04
Answer: Norway. Its 2024 GDP per capita was about US$89,889 ($500.89 billion ÷ 5,572,279), against about US$57,223 for Sweden ($604.83 billion ÷ 10,569,709).
Sources: world-bank/gdp.csv:10013,12578; world-bank/population.csv:11682,14688

## or-05
Answer: Noin 68 044 Yhdysvaltain dollaria. Luku on laskettu jakamalla BKT (404 651 706 118 $) väkiluvulla (5 946 952); asukaskohtaista lukua ei ole valmiina aineistossa.
Sources: world-bank/gdp.csv:3232; world-bank/population.csv:3893

## or-06
Answer: The largest economy in 2025 was the United States, with GDP of $30.7697 trillion. Its 2025 population was 341,784,857.
Sources: world-bank/top-economies.csv:1-261 (line 27); world-bank/population.csv:16537

## or-07
Answer: EQT Corporation (Pittsburgh, Pennsylvania). The index has 21 energy companies.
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
Answer: 18 March 2017 (stored as Excel serial 42812).
Sources: people/deaths.xlsx, sheet "arts", row 8

## or-12
Answer: She was a scientist and died aged 88. Her date of death is 25 December 2016.
Sources: people/deaths.xlsx, sheet "other", row 6

## or-13
Answer: Fidel Castro, who died on 25 November 2016. The list also includes Jo Cox, a politician who died on 16 June 2016.
Sources: people/deaths.xlsx, sheet "other", rows 9 and 11 (shared strings)

## or-14
Answer: 21 yritystä.
Sources: sp500/sector-counts.csv:12; sp500/constituents.csv (Energy rows)

## or-15
Answer: It grew by 52,678 people, from 5,519,601 to 5,572,279.
Sources: world-bank/population.csv:11681-11682

## or-16
Answer: 1986.
Sources: world-bank/gdp.csv:2

## or-17
Answer: NOT DOCUMENTED. Aruba's GDP data starts in 1986, at $405,586,592, so there is no figure for 1985.
Sources: world-bank/gdp.csv:2-5

## or-18
Answer: NOT DOCUMENTED. Finland's population data ends at 2025 (5,646,436), and the documents have no projections.
Sources: world-bank/population.csv:5014-5017

## or-19
Answer: NOT DOCUMENTED. The corpus covers only GDP, population, S&P 500 and notable-deaths data, with nothing on unemployment.
Sources: world-bank/gdp.csv, world-bank/population.csv, world-bank/top-economies.csv, sp500/*, people/deaths.xlsx

## or-20
Answer: NOT DOCUMENTED. The documents give Sweden's GDP and population but no inflation figures.
Sources: world-bank/gdp.csv:12576-12579; world-bank/population.csv:14686-14689