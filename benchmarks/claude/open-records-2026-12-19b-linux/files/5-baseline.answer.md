I couldn't read the deaths spreadsheet, so questions or-11 to or-13 are unanswered. It's a compressed `.xlsx` file, and every way of opening it (unzip, an inline Node script, or writing a helper script) needed permission I didn't have. The other answers come from the CSV files. Per-capita figures are my own division of GDP by population. The documents don't state them directly.

## or-01
Answer: 5,619,911 people (Finland, 2024).
Sources: world-bank/population.csv:5016

## or-02
Answer: About US$604.83 billion (604,827,393,488.58 USD), Sweden, 2024. The column is just labelled "Value"; it's taken as current US dollars.
Sources: world-bank/gdp.csv:12578

## or-03
Answer: About US$53,156. This is GDP of 298,729,432,711.72 divided by a population of 5,619,911; the documents give no per-capita figure.
Sources: world-bank/gdp.csv:4249; world-bank/population.csv:5016

## or-04
Answer: Norway was higher. Norway: about US$89,889 (500,886,328,034 ÷ 5,572,279). Sweden: about US$57,223 (604,827,393,489 ÷ 10,569,709). Both are calculated from GDP and population.
Sources: world-bank/gdp.csv:10013, 12578; world-bank/population.csv:11682, 14688

## or-05
Answer: Noin 68 044 USD asukasta kohti. Luku on laskettu: BKT 404 651 706 118 USD jaettuna 5 946 952 asukkaalla (Tanska, 2023).
Sources: world-bank/gdp.csv:3232; world-bank/population.csv:3893

## or-06
Answer: 341,784,857 people. The United States was the largest economy in 2025, with GDP of 30.7697 trillion USD.
Sources: world-bank/top-economies.csv:27; world-bank/gdp.csv:14165; world-bank/population.csv:16537

## or-07
Answer: EQT Corporation (Pittsburgh, Pennsylvania). The Energy sector has 21 companies in the index.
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
Answer: NOT DETERMINED. The answer is probably in people/deaths.xlsx, but I couldn't open that file in this session.
Sources: people/deaths.xlsx (not readable)

## or-12
Answer: NOT DETERMINED. The answer is probably in people/deaths.xlsx, but I couldn't open that file in this session.
Sources: people/deaths.xlsx (not readable)

## or-13
Answer: NOT DETERMINED. The answer is probably in people/deaths.xlsx, but I couldn't open that file in this session.
Sources: people/deaths.xlsx (not readable)

## or-14
Answer: 21 yritystä.
Sources: sp500/sector-counts.csv:12; sp500/constituents.csv (21 Energy-riviä)

## or-15
Answer: It grew by 52,678 people (about 0.95%), from 5,519,601 to 5,572,279.
Sources: world-bank/population.csv:11681-11682

## or-16
Answer: 1986. Aruba's GDP figures run from 1986 to 2024.
Sources: world-bank/gdp.csv:2-40

## or-17
Answer: NOT DOCUMENTED. Aruba's GDP figures start in 1986 (405,586,592 USD), so there is no 1985 value. Only population is given for 1985 (61,728).
Sources: world-bank/gdp.csv:2; world-bank/population.csv:27

## or-18
Answer: NOT DOCUMENTED. The population data end in 2025 (Finland: 5,646,436) and contain no projections.
Sources: world-bank/population.csv:5014-5017

## or-19
Answer: NOT DOCUMENTED. The files cover only GDP, population, S&P 500 companies and deaths; none has unemployment data.
Sources: world-bank/gdp.csv, world-bank/population.csv, world-bank/top-economies.csv (headers checked)

## or-20
Answer: NOT DOCUMENTED. No document has inflation data; for Sweden in 2024 there are only GDP (604.83 billion USD) and population (10,569,709).
Sources: world-bank/gdp.csv:12578; world-bank/population.csv:14688

To get or-11 to or-13, allow one `unzip -p` or Node command on `people/deaths.xlsx` and I can fill them in.