I answered 17 of the 20 questions. I couldn't answer or-11 to or-13 because `people/deaths.xlsx` is a binary spreadsheet: the Read tool can't open it and every command I tried to extract it was blocked without approval. The GDP file has no column saying what currency or price basis its values use. All per-capita figures are my own division of GDP by population, since no document lists GDP per capita.

## or-01
Answer: 5,619,911 (Finland, 2024).
Sources: world-bank/population.csv:5016

## or-02
Answer: 604,827,393,488.58 (about 604.8 billion). The file has no unit column, so it does not say that this is current US dollars.
Sources: world-bank/gdp.csv:1, world-bank/gdp.csv:12578

## or-03
Answer: About 53,156 per person. No document gives GDP per capita, so I divided Finland's 2024 GDP (298,729,432,711.72) by its 2024 population (5,619,911).
Sources: world-bank/gdp.csv:4249, world-bank/population.csv:5016

## or-04
Answer: Norway. Its 2024 GDP per capita works out to about 89,889 (500,886,328,034 / 5,572,279), against about 57,223 for Sweden (604,827,393,489 / 10,569,709). Both figures are my own division.
Sources: world-bank/gdp.csv:10013, world-bank/gdp.csv:12578, world-bank/population.csv:11682, world-bank/population.csv:14688

## or-05
Answer: Noin 68 044 asukasta kohti vuonna 2023. Luku on laskettu: BKT 404 651 706 117,56 jaettuna väkiluvulla 5 946 952. Valmista asukaskohtaista lukua aineistossa ei ole.
Sources: world-bank/gdp.csv:3232, world-bank/population.csv:3893

## or-06
Answer: The United States was the largest economy in 2025 (GDP 30.7697 trillion), and its 2025 population was 341,784,857.
Sources: world-bank/top-economies.csv:27, world-bank/population.csv:16537

## or-07
Answer: EQT Corporation (EQT) is headquartered in Pittsburgh, Pennsylvania. The index has 21 energy companies.
Sources: sp500/constituents.csv:172, sp500/sector-counts.csv:12

## or-08
Answer: 1957-03-04.
Sources: sp500/constituents.csv:101

## or-09
Answer: Information Technology and Financials tie for second place, with 76 companies each. Industrials is first with 83.
Sources: sp500/sector-counts.csv:2-4

## or-10
Answer: 1997.
Sources: sp500/constituents.csv:276

## or-11
Answer: NOT DOCUMENTED (unverified). The answer is probably in `people/deaths.xlsx`, but I could not read that file, so I can't confirm or rule it out.
Sources: people/deaths.xlsx (not readable)

## or-12
Answer: NOT DOCUMENTED (unverified). The answer is probably in `people/deaths.xlsx`, but I could not read that file, so I can't confirm or rule it out.
Sources: people/deaths.xlsx (not readable)

## or-13
Answer: NOT DOCUMENTED (unverified). The answer is probably in `people/deaths.xlsx`, but I could not read that file, so I can't confirm or rule it out.
Sources: people/deaths.xlsx (not readable)

## or-14
Answer: Energiasektorilla on 21 yritystä.
Sources: sp500/sector-counts.csv:12, sp500/constituents.csv (21 Energy-riviä)

## or-15
Answer: It grew by 52,678 people (about 0.95 %), from 5,519,601 in 2023 to 5,572,279 in 2024.
Sources: world-bank/population.csv:11681-11682

## or-16
Answer: 1986. Aruba's population data starts earlier, in 1960.
Sources: world-bank/gdp.csv:2, world-bank/population.csv:2

## or-17
Answer: NOT DOCUMENTED. Aruba's GDP data starts in 1986 (405,586,592.18), so there is no 1985 value; the only 1985 figure is its population, 61,728.
Sources: world-bank/gdp.csv:2, world-bank/population.csv:27

## or-18
Answer: NOT DOCUMENTED. The population data stops at 2025 (5,646,436 for Finland) and has no projections.
Sources: world-bank/population.csv:5014-5017

## or-19
Answer: NOT DOCUMENTED. The World Bank files contain only GDP, population and top-economy GDP, with no unemployment data.
Sources: world-bank/gdp.csv:1, world-bank/population.csv:1, world-bank/top-economies.csv:1

## or-20
Answer: NOT DOCUMENTED. The documents have no inflation data; for Sweden they give only GDP and population.
Sources: world-bank/gdp.csv:1, world-bank/gdp.csv:12578, world-bank/population.csv:14688

To get answers for or-11 to or-13, approve a command that reads the spreadsheet's contents (for example the Node one I tried), or export `deaths.xlsx` to CSV.