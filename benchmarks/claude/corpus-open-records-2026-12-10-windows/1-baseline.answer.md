I couldn't read `people/deaths.xlsx`, so or-11, or-12 and or-13 are unanswered. Every way of opening it (unzip, a Node script, PowerShell Expand-Archive) was blocked or needed approval, and the Read tool won't open binary files. This doesn't mean the documents lack these answers. If you let me extract the file, I can answer those three.

The GDP-per-capita figures are my own calculation of GDP ÷ population from the two CSVs, because the documents have no per-capita column. `gdp.csv` doesn't name its currency unit; I've assumed current US dollars.

## or-01
Answer: 5,619,911 (Finland, 2024).
Sources: world-bank/population.csv:5016

## or-02
Answer: About USD 604.8 billion (604,827,393,488.58) for 2024. The file's header is only `Country Name,Country Code,Year,Value` and doesn't state the unit.
Sources: world-bank/gdp.csv:1, world-bank/gdp.csv:12578

## or-03
Answer: About USD 53,156. I calculated this as GDP 298,729,432,711.72 ÷ population 5,619,911; the documents give no per-capita figure.
Sources: world-bank/gdp.csv:4249, world-bank/population.csv:5016

## or-04
Answer: Norway. By my calculation, Norway had about USD 89,889 per person (500,886,328,034.12 ÷ 5,572,279) and Sweden about USD 57,223 (604,827,393,488.58 ÷ 10,569,709).
Sources: world-bank/gdp.csv:10013, world-bank/gdp.csv:12578, world-bank/population.csv:11682, world-bank/population.csv:14688

## or-05
Answer: Noin 68 044 USD (404 651 706 117,56 ÷ 5 946 952). Laskin luvun itse BKT:sta ja väkiluvusta, koska aineistossa ei ole valmista asukaskohtaista lukua.
Sources: world-bank/gdp.csv:3232, world-bank/population.csv:3893

## or-06
Answer: The United States was the largest economy of 2025 (GDP 30.7697 trillion). It had 341,784,857 people in 2025.
Sources: world-bank/top-economies.csv:1-261 (line 27), world-bank/population.csv:16537

## or-07
Answer: EQT Corporation (Pittsburgh, Pennsylvania). The index has 21 Energy companies.
Sources: sp500/constituents.csv:172, sp500/sector-counts.csv:12

## or-08
Answer: 1957-03-04.
Sources: sp500/constituents.csv:101

## or-09
Answer: Information Technology and Financials, with 76 companies each, tie for second place after Industrials (83).
Sources: sp500/sector-counts.csv:2-4

## or-10
Answer: 1997.
Sources: sp500/constituents.csv:276

## or-11
Answer: NOT VERIFIED. I could not open the file that most likely holds this: every attempt to extract it was blocked or needed approval.
Sources: people/deaths.xlsx (could not be read)

## or-12
Answer: NOT VERIFIED. I could not open the file that most likely holds this: every attempt to extract it was blocked or needed approval.
Sources: people/deaths.xlsx (could not be read)

## or-13
Answer: NOT VERIFIED. I could not open the file that most likely holds this: every attempt to extract it was blocked or needed approval.
Sources: people/deaths.xlsx (could not be read)

## or-14
Answer: 21 yritystä.
Sources: sp500/sector-counts.csv:12, sp500/constituents.csv (21 Energy-riviä)

## or-15
Answer: It grew by 52,678 people, from 5,519,601 in 2023 to 5,572,279 in 2024.
Sources: world-bank/population.csv:11681-11682

## or-16
Answer: 1986.
Sources: world-bank/gdp.csv:2

## or-17
Answer: NOT DOCUMENTED. Aruba's GDP figures start in 1986 (405,586,592.18); the only 1985 figure for Aruba is its population, 61,728.
Sources: world-bank/gdp.csv:2-40, world-bank/population.csv:27

## or-18
Answer: NOT DOCUMENTED. The population data has no projections and ends in 2025, when Finland had 5,646,436 people.
Sources: world-bank/population.csv:5015-5017

## or-19
Answer: NOT DOCUMENTED. The documents cover only GDP, population, S&P 500 companies and a list of deaths; none of them has unemployment data.
Sources: world-bank/gdp.csv, world-bank/population.csv, world-bank/top-economies.csv, sp500/constituents.csv, sp500/sector-counts.csv

## or-20
Answer: NOT DOCUMENTED. No document has inflation data; for Sweden in 2024 they give only GDP (604,827,393,488.58) and population (10,569,709).
Sources: world-bank/gdp.csv:12578, world-bank/population.csv:14688, world-bank/top-economies.csv