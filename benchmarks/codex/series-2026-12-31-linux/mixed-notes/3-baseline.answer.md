## mn-01
Answer: 5 requests per minute per IP address.
Sources: pages/ohjeita-en.md:146-156

## mn-02
Answer: Enintään 60 kyselyä minuutissa IP-osoitetta kohden.
Sources: pages/ohjeita.md:145-155

## mn-03
Answer: HTTP 406. Compression is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Vanha rajapintaversio on käytettävissä vielä kuusi kuukautta uuden version julkaisemisen jälkeen, minkä jälkeen se poistetaan palvelusta.
Sources: pages/ohjeita.md:67-75

## mn-05
Answer: 31 August 2017.
Sources: _posts/2017-08-31-old-api-eol.md:14-16

## mn-06
Answer: The following endpoints stopped providing current travel time data on 29 December 2017:
- `/api/v1/data/fluency-current`
- `/api/v1/data/fluency-current/{id}`
- `/api/v1/data/fluency-history-previous-day`
- `/api/v1/data/fluency-history-previous-day/{id}`
- `/api/v1/data/fluency-history/{id}` (history ends on 29 December)
- `/api/v1/data/free-flow-speeds` (capital region speeds had already stopped updating in 2010, while LAM station data continued updating).

Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-29

## mn-07
Answer: Road traffic added LAM station data in DATEX II format (DPO-188). Marine traffic introduced a dedicated controller for beta APIs (DPO-196).
Sources: _posts/2017-10-03-release.md:14-24

## mn-08
Answer: GTFS-paketti generoidaan päivittäin noin klo 5.00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: Sijaintisyöte `gtfs-rt-locations` päivittyy 10 sekunnin välein ja muutostietosyöte `gtfs-rt-updates` minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 train unit occupies six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerien alkuperäiset alustyyppiarvot 80–89 muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) suodatetaan pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500. To retrieve the entire dataset, append `/all` to the URL (recommended) or use `?limit=ALL`, which returns an HTTP 302 redirect to the snapshot endpoint. Snapshots are generated every minute. This also applies to DATEX II endpoints.
Sources: pages/afir-en.md:87-105

## mn-14
Answer: Port Call v1 -rajapintoihin ei tule enää uutta dataa 1.1.2027 alkaen. Historiatiedot ovat saatavilla, kunnes rajapinnat poistuvat käytöstä 1.7.2027.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer:
- **13.4.2027:** Muut säätietojen v1-rajapinnat kuin jo 3.11.2026 poistuneet ennusterajapinnat, kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`), joihin uuden datan toimitus päättyy 1.1.2027.

Sources: _posts/2026-10-27-road-deprecated-apis.md:15-24, _posts/2026-11-13-port-call-v1.md:15-22

## mn-16
Answer: DATEX II 2.2.3 -rajapinnat poistuvat 13.4.2027. Alkuperäistä poistumispäivää 20.10.2026 siirrettiin.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24, _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15-17

## mn-17
Answer: Ei. SSE-rajapinta `/api/sse/v1/measurements` ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: Anturi 5122 (`KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1`), jonka mittayksikkö on km/h.
Sources: pages/lam.md:50, pages/tieliikenne.md:265-268

## mn-19
Answer: Do not include any personally identifiable information, such as a person's name or email address. Use a nickname if you want to identify yourself as the owner of multiple applications.
Sources: pages/ohjeita-en.md:34-38, pages/ohjeita-en.md:44-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeiden mukaan Digitraffic-User-otsikolla voi tehdä huomattavasti enemmän kyselyitä, mutta tarkkaa minuuttirajaa ei ilmoiteta.
Sources: pages/ohjeita.md:37-41, pages/ohjeita.md:145-155, _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Deprecations are announced through the Digitraffic status service. Deprecated APIs also return `Deprecation` and `Sunset` HTTP headers, and their removal dates are listed on the Support → API changes page.
Sources: pages/ohjeita-en.md:87-98

## mn-21
Answer: Free of charge, including commercial use. No contract with Fintraffic is required. The Creative Commons Attribution 4.0 licensing terms must be followed, including crediting the source, linking to the licence and indicating any changes.
Sources: pages/palvelun-esittely-en.md:46-52, pages/kayttoehdot-en.md:12-21

## mn-22
Answer: NOT DOCUMENTED. Ohjeissa kuvataan käyttäjätahon tai sovelluksen yksilöivä Digitraffic-User-otsikko, ja kehityskohteissa mainitaan API-avaimet, mutta OAuth-tunnuksen hakemista ei kuvata.
Sources: pages/ohjeita.md:37-44, _developments/yleinen-digitraffic-user-management.md:10-15

## mn-23
Answer: NOT DOCUMENTED. The instructions describe the `Digitraffic-User` identification header and warn that using the `Authorization` header causes weather camera requests to fail, but provide no procedure for obtaining a bearer token.
Sources: pages/ohjeita-en.md:44-57, pages/ohjeita-en.md:338-342, _developments/yleinen-digitraffic-user-management-en.md:14