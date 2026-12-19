I answered 17 of the 20 questions from the CSV files. I couldn't answer or-11 to or-13 because I wasn't able to open `people/deaths.xlsx`. Its text is compressed, so a text search finds nothing, and every way of unpacking it (including inline Node) needed approval that wasn't given. If you allow one Node command to unzip it, I can answer those three. The per-capita figures (or-03 to or-05) are my own division of GDP by population, because the data has no per-capita column.

## or-01
Answer: 5,619,911 people in 2024.
Sources: world-bank/population.csv:5016

## or-02
Answer: About US$604.83 billion (604,827,393,488.58) in 2024.
Sources: world-bank/gdp.csv:12578

## or-03
Answer: About US$53,155. The data has no per-capita column, so this is 2024 GDP (US$298,729,432,711.72) divided by 2024 population (5,619,911).
Sources: world-bank/gdp.csv:4249; world-bank/population.csv:5016

## or-04
Answer: Norway, at about US$89,890 per person (US$500.89 billion ÷ 5,572,279). Sweden was about US$57,223 (US$604.83 billion ÷ 10,569,709). Both are calculated from GDP and population.
Sources: world-bank/gdp.csv:10013, 12578; world-bank/population.csv:11682, 14688

## or-05
Answer: Noin 68 044 USD asukasta kohti. Luku on laskettu jakamalla vuoden 2023 BKT (404 651 706 117,56 USD) väkiluvulla (5 946 952).
Sources: world-bank/gdp.csv:3232; world-bank/population.csv:3893

## or-06
Answer: The largest economy in 2025 was the United States (US$30.77 trillion), with a population of 341,784,857 in 2025.
Sources: world-bank/top-economies.csv:26-27; world-bank/gdp.csv:14165; world-bank/population.csv:16537

## or-07
Answer: EQT Corporation (Pittsburgh, Pennsylvania) is the Pittsburgh energy company. The index has 21 energy companies.
Sources: sp500/constituents.csv:172 (all Energy rows: 38-495); sp500/sector-counts.csv:12

## or-08
Answer: 1957-03-04 (March 4, 1957).
Sources: sp500/constituents.csv:101

## or-09
Answer: Information Technology and Financials, with 76 companies each. Industrials is first with 83.
Sources: sp500/sector-counts.csv:2-4

## or-10
Answer: 1997.
Sources: sp500/constituents.csv:276

## or-11
Answer: Not answered. The deaths list is in `people/deaths.xlsx`, which I couldn't open, so I can't confirm the date.
Sources: people/deaths.xlsx (not readable in this session)

## or-12
Answer: Not answered. The file that would hold this, `people/deaths.xlsx`, couldn't be opened.
Sources: people/deaths.xlsx (not readable in this session)

## or-13
Answer: Not answered. The file that would hold this, `people/deaths.xlsx`, couldn't be opened.
Sources: people/deaths.xlsx (not readable in this session)

## or-14
Answer: 21 yritystä.
Sources: sp500/sector-counts.csv:12; sp500/constituents.csv (Energy-rivit 38-495)

## or-15
Answer: It grew by 52,678 people (about 0.95%), from 5,519,601 to 5,572,279.
Sources: world-bank/population.csv:11681-11682

## or-16
Answer: 1986 (the data runs from 1986 to 2024).
Sources: world-bank/gdp.csv:2-40

## or-17
Answer: NOT DOCUMENTED. Aruba's GDP data starts in 1986 (US$405,586,592), so there is no 1985 value. Only its 1985 population (61,728) is given.
Sources: world-bank/gdp.csv:2-40; world-bank/population.csv:27

## or-18
Answer: NOT DOCUMENTED. The population data only goes to 2025 (5,646,436 for Finland) and contains no projections.
Sources: world-bank/population.csv:5014-5017

## or-19
Answer: NOT DOCUMENTED. The documents only cover GDP, population, S&P 500 companies and deaths; none of them has unemployment data.
Sources: world-bank/gdp.csv, world-bank/population.csv, world-bank/top-economies.csv, sp500/sector-counts.csv (headers checked)

## or-20
Answer: NOT DOCUMENTED. There is no inflation data; for Sweden in 2024 the documents only give GDP (US$604.83 billion) and population (10,569,709).
Sources: world-bank/gdp.csv:12578; world-bank/population.csv:14688